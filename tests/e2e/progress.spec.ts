import { expect, test, type Page } from '@playwright/test';
import { nextCard, prevCard } from './deck';
import { nightByChoice } from './look';

// Step 11: «تقدّمي» — the faith score, today, the week or month, «أرقامي», the score's parts and the tasbih.
// A user with ten saved days, and a new user. Each card shows whole at each of the 3 phone sizes, day and night,
// with screen pictures for Mahdi.

const TUE = new Date(2026, 11, 15, 14, 30); // Tuesday (Marrakech), 5 Rajab 1448

/** Ten saved days before today: all five prayers on most, some in the mosque, a morning wird, and some tasbih. */
function seed() {
  const rec = (value: unknown) => JSON.stringify({ schemaVersion: 1, savedAt: '2026-12-15T12:00:00.000Z', value });
  const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  for (let b = 10; b >= 0; b--) {
    const d = new Date(2026, 11, 15 - b, 12);
    const marks: Record<string, true> = b === 0 ? { ff: true, zf: true, fmj: true, wird_m: true }
      : { ff: true, zf: true, af: true, mf: true, ...(b % 4 === 0 ? {} : { if: true }), ...(b % 2 ? { fmj: true, mmj: true } : {}), ...(b % 3 ? { wird_m: true } : {}) };
    localStorage.setItem(`manhaji.day.${key(d)}`, rec(marks));
    if (b < 5) localStorage.setItem(`manhaji.tasbih.${key(d)}`, rec({ tsb: { 0: 33 * (b + 1), 1: 33, 2: 34 }, hz: 100, hzs: {}, off: {} }));
  }
}

async function open(page: Page, look: 'light' | 'night' = 'light', withDays = true) {
  await page.clock.setFixedTime(TUE);
  if (withDays) await page.addInitScript(seed);
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: look === 'night' ? 'dark' : 'light' });
  if (look === 'night') await nightByChoice(page);
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-look', look);
  // Home has the bar at the bottom, not the menu (MK1.1).
  await page.getByRole('navigation', { name: 'الأقسام' }).getByRole('button', { name: 'تقدّمي' }).click();
  await expect(page.getByTestId('progress')).toBeVisible();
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

/** The card on show fits whole: nothing inside it needs scrolling. */
async function shownCardFits(page: Page) {
  return page.evaluate(() => {
    const c = document.querySelector<HTMLElement>('.deck-card:not([aria-hidden]) .card');
    return c ? c.scrollHeight - c.clientHeight : 999;
  });
}
const next = (page: Page) => nextCard(page);
/** Turn the cards until the one with this test id is on show (an alerts card can sit second, S12). */
async function showCard(page: Page, id: string) {
  for (let i = 0; i < 8; i++) {
    if (await page.locator(`.deck-card.is-current [data-testid="${id}"]`).count()) return;
    await next(page).click();
  }
}

const CARDS = ['score', 'today', 'range', 'numbers', 'parts', 'tasbih'];

for (const look of ['light', 'night'] as const) {
  test(`«تقدّمي»: its six cards pass R04, R05, R06 and R10 (${look})`, async ({ page }, info) => {
    await open(page, look);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('تقدّمي');
    for (let i = 0; i < CARDS.length; i++) {
      await showCard(page, `pr-${CARDS[i]}`);
      await expect(page.locator(`.deck-card.is-current [data-testid="pr-${CARDS[i]}"]`)).toBeVisible();
      expect(await shownCardFits(page), `card ${CARDS[i]} needs scrolling`).toBeLessThanOrEqual(1);
      expectClean(await audit(page), `card ${CARDS[i]}`);
      await shot(page, `progress-${look}-${i + 1}-${CARDS[i]}`, info.project.name);
    }
    // The month: thirty bars.
    for (let i = 0; i < 8; i++) {
      if (await page.locator('.deck-card.is-current [data-testid="pr-range"]').count()) break;
      await prevCard(page).click();
    }
    await page.getByRole('button', { name: 'شهر' }).click();
    await expect(page.locator('.deck-card:not([aria-hidden]) .pr-chart > div')).toHaveCount(30);
    expect(await shownCardFits(page), 'month card needs scrolling').toBeLessThanOrEqual(1);
    expectClean(await audit(page), 'month');
    await shot(page, `progress-${look}-month`, info.project.name);
  });
}

test('a new user: the score is 0 and the tasbih card says it has not started', async ({ page }, info) => {
  await open(page, 'light', false);
  await expect(page.getByRole('img', { name: /مقياس الإيمان 0 من 100/ })).toBeVisible();
  await showCard(page, 'pr-tasbih');
  await expect(page.getByTestId('pr-tasbih')).toContainText('لم تبدأ التسبيح في هذه المدة بعد.');
  expectClean(await audit(page), 'new user tasbih');
  await shot(page, 'progress-light-new-user-tasbih', info.project.name);
  await page.getByRole('button', { name: 'افتح العدّاد' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('عدّاد التسبيح');
});
