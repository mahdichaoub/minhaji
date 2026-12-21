import { expect, test, type Page } from '@playwright/test';
import { nextCard } from './deck';
import { nightByChoice } from './look';

// Step 12: the alerts. The bell on Home and its list, the alerts card on Home and «تقدّمي», and the pop-up message at
// an adhan. Each at the 3 phone sizes, day and night, with screen pictures for Mahdi.

const TUE = new Date(2026, 11, 15, 14, 30); // Tuesday (Marrakech): Dhuhr 12:32, Asr 15:12

/** Two full days, then yesterday with Isha and Asr not marked, and today only Fajr: two kinds of alert. */
function seed() {
  const rec = (value: unknown) => JSON.stringify({ schemaVersion: 1, savedAt: '2026-12-15T12:00:00.000Z', value });
  const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const all = { ff: true, zf: true, af: true, mf: true, if: true };
  localStorage.setItem(`manhaji.day.${key(new Date(2026, 11, 12, 12))}`, rec(all));
  localStorage.setItem(`manhaji.day.${key(new Date(2026, 11, 13, 12))}`, rec(all));
  localStorage.setItem(`manhaji.day.${key(new Date(2026, 11, 14, 12))}`, rec({ ff: true, zf: true, mf: true }));
  localStorage.setItem(`manhaji.day.${key(new Date(2026, 11, 15, 12))}`, rec({ ff: true }));
}

async function open(page: Page, look: 'light' | 'night' = 'light') {
  await page.clock.setFixedTime(TUE);
  await page.addInitScript(seed);
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: look === 'night' ? 'dark' : 'light' });
  if (look === 'night') await nightByChoice(page);
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-look', look);
  await page.evaluate(() => document.fonts.ready);
}

const bar = (page: Page) => page.getByRole('navigation', { name: 'الأقسام' });
const next = (page: Page) => nextCard(page);
async function showCard(page: Page, id: string) {
  for (let i = 0; i < 8; i++) {
    if (await page.locator(`.deck-card.is-current [data-testid="${id}"]`).count()) return;
    await next(page).click();
  }
}

/**
 * Problems on what the user can see now: small taps (R04), small text (R05), low contrast (R06), cut-off (R10).
 * A part that a scrolling box hides can be scrolled to and is not "cut".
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

for (const look of ['light', 'night'] as const) {
  // S27: v23 shows the alerts at the top of the first card («المتبقي اليوم»), not as a card of their own (D-S27-1)
  test(`${look}: Home shows the bell with a count, the alerts inside the first card, and the full list in a sheet`, async ({ page }, info) => {
    await open(page, look);
    const bell = page.getByTestId('alert-bell');
    await expect(bell).toHaveAttribute('aria-label', /^التنبيهات: [1-9]/);
    const box = (await bell.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(47.5);
    expect(box.height).toBeGreaterThanOrEqual(47.5);
    expectClean(await audit(page), 'home with bell');
    await shot(page, `alerts-${look}-home-bell`, info.project.name);

    await page.locator('.home-deck').evaluate((e) => e.scrollIntoView({ block: 'end' }));
    await showCard(page, 'card-remaining');
    const card = page.locator('.deck-card.is-current [data-testid="rem-alerts"]');
    await expect(card).toContainText('لم تُسجَّل أمس');
    expectClean(await audit(page), 'home alert card');
    await shot(page, `alerts-${look}-home-card`, info.project.name);

    await bell.click();
    const sheet = page.getByTestId('sheet');
    await expect(sheet).toBeVisible();
    await expect(sheet.getByTestId('alert').first()).toContainText('صلاة العصر، صلاة العشاء');
    await expect(sheet).toContainText('لم تسجّل صلاة الظهر بعد');
    expectClean(await audit(page), 'alerts sheet');
    await shot(page, `alerts-${look}-sheet`, info.project.name);

    // «سجّلها الآن» opens the day's list at that prayer
    await sheet.getByRole('button', { name: 'سجّلها الآن' }).click();
    await expect(page.getByTestId('today')).toBeVisible();
  });

  test(`${look}: «تقدّمي» keeps the score first and shows the alerts card second`, async ({ page }, info) => {
    await open(page, look);
    await bar(page).getByRole('button', { name: 'تقدّمي' }).click();
    await expect(page.locator('.deck-card.is-current [data-testid="pr-score"]')).toBeVisible();
    await next(page).click();
    await expect(page.locator('.deck-card.is-current [data-testid="alert-card"]')).toBeVisible();
    expectClean(await audit(page), 'progress alert card');
    await shot(page, `alerts-${look}-progress-card`, info.project.name);
  });

  test(`${look}: a message pops up at the Asr adhan, and «حسناً» closes it`, async ({ page }, info) => {
    await page.clock.install({ time: new Date(2026, 11, 15, 15, 11, 30) });
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: look === 'night' ? 'dark' : 'light' });
    if (look === 'night') await nightByChoice(page);
    await page.goto('/');
    await expect(page.getByTestId('home')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByTestId('alert-toast')).toHaveCount(0);
    await page.clock.runFor(60_000);
    const toast = page.getByTestId('alert-toast');
    await expect(toast).toBeVisible();
    await expect(toast).toContainText('حان الآن أذان العصر');
    expectClean(await audit(page), 'adhan message');
    await shot(page, `alerts-${look}-message`, info.project.name);
    await toast.getByRole('button', { name: 'حسناً' }).click();
    await expect(toast).toHaveCount(0);
  });

  // D-ADHKAR-START-1: half an hour after Asr, «حان وقت أذكار المساء»; «اقرأ الأذكار» opens the evening list
  test(`${look}: the time for the evening adhkar pops up, and «اقرأ الأذكار» opens the list`, async ({ page }, info) => {
    await page.clock.install({ time: new Date(2026, 11, 15, 15, 41, 30) });
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: look === 'night' ? 'dark' : 'light' });
    if (look === 'night') await nightByChoice(page);
    await page.goto('/');
    await expect(page.getByTestId('home')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.clock.runFor(60_000);
    const toast = page.getByTestId('alert-toast');
    await expect(toast).toContainText('حان وقت أذكار المساء');
    expectClean(await audit(page), 'adhkar start message');
    await shot(page, `alerts-${look}-adhkar-start`, info.project.name);
    await toast.getByRole('button', { name: 'اقرأ الأذكار' }).click();
    await expect(toast).toHaveCount(0);
    await expect(page.getByTestId('today')).toBeVisible();
    await expect(page.getByTestId('today')).toContainText('أذكار المساء');
  });
}
