import { expect, test, type Page } from '@playwright/test';
import { nextCard } from './deck';
import { nightByChoice } from './look';

// Step 8: «الأربعون النووية» — the index with today's hadith, a long hadith spread over cards that each fit
// the screen, the read mark kept after a reload. Checked at each of the 3 phone sizes, with screen pictures for Mahdi.

const TUE = new Date(2026, 11, 15, 14, 30); // Tuesday (Marrakech)

async function open(page: Page, look: 'light' | 'night' = 'light') {
  await page.clock.setFixedTime(TUE);
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: look === 'night' ? 'dark' : 'light' });
  if (look === 'night') await nightByChoice(page);
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-look', look);
  await page.getByRole('button', { name: 'الأربعون', exact: true }).click();
  await expect(page.getByTestId('nawawi')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/**
 * Problems on what the user can see now: small taps (R04), small text (R05), low contrast (R06), cut-off (R10).
 * Home scrolls down (R15), so a part that a scrolling box hides can be scrolled to and is not "cut";
 * what goes past the screen's sides, or is clipped by a box that cannot scroll, is.
 */
async function audit(page: Page) {
  return page.evaluate(() => {
    const W = innerWidth, H = innerHeight;
    const hiddenUp = (el: Element | null): boolean => {
      for (let e = el; e; e = e.parentElement) {
        if (e.hasAttribute('hidden') || e.hasAttribute('inert') || e.getAttribute('aria-hidden') === 'true') return true;
        const s = getComputedStyle(e);
        if (s.display === 'none' || s.visibility === 'hidden') return true;
      }
      return false;
    };
    const onScreen = (r: DOMRect) => r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < W && r.top < H;
    const inside = (r: DOMRect, b: DOMRect) => r.left >= b.left - 1 && r.right <= b.right + 1 && r.top >= b.top - 1 && r.bottom <= b.bottom + 1;
    const scrolledAway = (el: Element, r: DOMRect): boolean => {
      for (let e = el.parentElement; e; e = e.parentElement) {
        const s = getComputedStyle(e);
        if (/(auto|scroll)/.test(s.overflowY + s.overflowX) && !inside(r, e.getBoundingClientRect())) return true;
      }
      return false;
    };
    // a colour-mix() background is reported as color(srgb r g b) with 0–1 values: scale those to 0–255
    const rgb = (c: string) => { const n = (c.match(/[\d.]+/g) ?? []).map(Number); return c.startsWith('color(') ? n.map((v, i) => (i < 3 ? v * 255 : v)) : n; };
    const lum = ([r = 0, g = 0, b = 0]: number[]) =>
      [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
        .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i]!, 0);
    const bgOf = (el: Element): number[] | null => {
      for (let e: Element | null = el; e; e = e.parentElement) {
        const s = getComputedStyle(e);
        if (s.backgroundImage !== 'none') return null;
        const c = rgb(s.backgroundColor);
        if (c.length >= 3 && (c.length < 4 || c[3]! >= 0.99)) return c;
      }
      return [255, 255, 255];
    };

    // Mahdi, 15 Dec 2026 22:59: "Just copy v23 as it is". The «وقتي» tab, the day plan and the settings tabs keep
    // v23's own sizes (reference/v23/index.html 318, 572, 617, 627–629, 771, 778–781, 3415–3441), so they are checked
    // against those, not 48 px and 13 px. The split button's white on green is v23's own (3430).
    const V23_TAP: [string, number][] = [['.rmp', 40], ['.rmr', 44], ['.rmm', 36], ['.pg-tabs button', 44], ['.tl-ck', 40], ['.pledit', 30], ['.tb', 28], ['.plc .mini', 34],
      ['.plc input', 34], ['.plsp', 34], ['.plx', 32], ['.edb', 40], ['.days button', 40], ['.cr input[type="text"]', 40], ['.cr input[type="range"]', 32]];
    const V23_TEXT = '.fchip, .pledit, .plh small, .pli small, .pli em, .plc label, .plempty';
    const v23Tap = (el: Element) => V23_TAP.find(([q]) => el.matches(q))?.[1] ?? 48;
    const small: string[] = [], tiny: string[] = [], faint: string[] = [], cut: string[] = [];
    for (const el of document.querySelectorAll('button, a[href], input, select, [role="button"]')) {
      if (hiddenUp(el)) continue;
      const r = el.getBoundingClientRect();
      if (!onScreen(r)) continue;
      const name = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30);
      // Mahdi, 15 Dec 2026 22:59: "Just copy v23 as it is". The remaining-tasks card keeps v23's own row sizes
      // (.rmp 40 px, .rmr 44 px, .rmm 36 px, lines 3361–3369), so its rows are checked against those, not 48 px.
      const need = v23Tap(el);
      if (need < 48 ? r.height < need - 0.5 : r.width < 47.5 || r.height < 47.5) small.push(`${name} ${Math.round(r.width)}×${Math.round(r.height)}${need < 48 ? ` (v23 ${need})` : ''}`);
      if ((r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1) && !scrolledAway(el, r)) cut.push(`button ${name}`);
    }
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      if (!el || !n.textContent?.trim() || hiddenUp(el)) continue;
      const r = el.getBoundingClientRect();
      if (!onScreen(r)) continue;
      const s = getComputedStyle(el);
      const text = n.textContent.trim().slice(0, 24);
      if (parseFloat(s.fontSize) < (el.matches(V23_TEXT) ? 11.9 : 12.9)) tiny.push(`${text} ${s.fontSize}`);
      if (el.closest('button:disabled')) continue;
      const bg = bgOf(el);
      if (!bg) continue;
      const fg = rgb(s.color);
      const a = lum(fg), b = lum(bg);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (ratio < 4.5 && !el.closest('.plsp')) faint.push(`${text} ${ratio.toFixed(2)}`);
      if (s.overflow === 'hidden' && el.scrollWidth > el.clientWidth + 1) cut.push(`text ${text}`);
    }
    if (document.documentElement.scrollWidth > W + 1) cut.push(`page is ${document.documentElement.scrollWidth}px wide`);
    return { small, tiny, faint, cut };
  });
}

async function shot(page: Page, name: string, project: string) {
  await page.screenshot({ path: `screens/${project}--${name}.jpg`, type: 'jpeg', quality: 80, scale: 'css' });
}

function expectClean(r: Awaited<ReturnType<typeof audit>>, where: string) {
  expect(r.small, `${where}: taps under 48`).toEqual([]);
  expect(r.tiny, `${where}: text under 13 px`).toEqual([]);
  expect(r.faint, `${where}: contrast under 4.5`).toEqual([]);
  expect(r.cut, `${where}: cut off`).toEqual([]);
}

/** Every card of the hadith shows whole: nothing inside a card needs scrolling. */
async function cardsFit(page: Page) {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>('[data-testid="nw-card"]')).map((c) => c.scrollHeight - c.clientHeight));
}
const row = (page: Page, n: number) => page.getByRole('list', { name: 'الأحاديث' }).getByRole('button').nth(n - 1);

for (const look of ['light', 'night'] as const) {
  test(`«الأربعون النووية»: the index and a long hadith over cards pass R04, R05, R06 and R10 (${look})`, async ({ page }, info) => {
    await open(page, look);
    await expect(page.getByTestId('nawawi-today')).toContainText('1. إنما الأعمال بالنيات');
    expectClean(await audit(page), 'index');
    await shot(page, `nawawi-${look}-index`, info.project.name);

    // Hadith 2 (Jibril) is the longest: it must spread over cards, each one whole.
    await row(page, 2).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('الحديث 2');
    const cards = page.getByTestId('nw-card');
    await expect.poll(() => cards.count()).toBeGreaterThan(1);
    const n = await cards.count();
    for (const over of await cardsFit(page)) expect(over, 'a card needs scrolling').toBeLessThanOrEqual(1);
    await expect(page.locator('.nw-pg').first()).toHaveText(`1/${n}`);
    expectClean(await audit(page), 'hadith 2, card 1');
    await shot(page, `nawawi-${look}-hadith2-card1`, info.project.name);
    for (let i = 1; i < n; i++) await nextCard(page).click();
    await expect(page.getByRole('button', { name: 'قرأتُ هذا الحديث' })).toBeInViewport();
    expectClean(await audit(page), 'hadith 2, last card');
    await shot(page, `nawawi-${look}-hadith2-last`, info.project.name);
  });
}

test('MK9.2: today’s hadith opens with hadith 1; reading it is kept after a reload and shown on Home', async ({ page }, info) => {
  await open(page);
  await page.getByTestId('nawawi-today').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('الحديث 1');
  const cards = page.getByTestId('nw-card');
  for (let i = 1; i < (await cards.count()); i++) await nextCard(page).click();
  await page.getByRole('button', { name: 'قرأتُ هذا الحديث' }).click();
  await expect(page.getByRole('button', { name: '✓ قرأته، بارك الله فيك، اضغط للتراجع' })).toBeVisible();
  await shot(page, 'nawawi-light-read', info.project.name);

  await page.reload();
  await expect(page.getByTestId('card-hadith')).toContainText('قرأت حديث اليوم ✓');
  await page.getByRole('button', { name: 'الأربعون', exact: true }).click();
  await expect(page.getByTestId('nawawi-count')).toHaveText('1 / 42');
  await expect(row(page, 1)).toContainText('✓ قرأته');
  expectClean(await audit(page), 'index after reading');
  await shot(page, 'nawawi-light-index-after', info.project.name);
});
