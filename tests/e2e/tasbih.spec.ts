import { expect, test, type Page } from '@playwright/test';
import { nightByChoice } from './look';

// Step 6: «عدّاد التسبيح» and the hour dhikr, checked at each of the 3 phone sizes, day and night,
// with screen pictures for Mahdi in screens/.

const TUE = new Date(2026, 11, 15, 14, 30); // Tuesday, hour 8 after Fajr (Marrakech)

async function open(page: Page, look: 'light' | 'night' = 'light') {
  await page.clock.setFixedTime(TUE);
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: look === 'night' ? 'dark' : 'light' });
  if (look === 'night') await nightByChoice(page);
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-look', look);
  await page.getByRole('button', { name: 'التسبيح', exact: true }).click();
  await expect(page.getByTestId('tasbih')).toBeVisible();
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

/** The page fits the phone's screen: nothing scrolls and the last row of buttons is on screen (R12). */
async function fits(page: Page) {
  return page.evaluate(() => {
    const tb = document.querySelector('.tb') as HTMLElement;
    const bar = document.querySelector('.tb-bar')!.getBoundingClientRect();
    const doc = document.documentElement;
    return { scrolls: tb.scrollHeight > tb.clientHeight + 1 || doc.scrollHeight > innerHeight + 1, barBottom: bar.bottom, h: innerHeight };
  });
}

for (const look of ['light', 'night'] as const) {
  test(`«عدّاد التسبيح» fits one screen and passes R04, R05, R06 and R10 (${look})`, async ({ page }, info) => {
    await open(page, look);
    const f = await fits(page);
    expect(f.scrolls, 'the counter page does not scroll').toBe(false);
    expect(f.barBottom, 'the buttons row is on screen').toBeLessThanOrEqual(f.h + 1);
    expectClean(await audit(page), 'tasbih');
    await shot(page, `tasbih-${look}`, info.project.name);

    // v23's phrase chips: the hour dhikr chip comes first while its hour runs.
    await page.getByRole('group', { name: 'اختر الذكر' }).locator('.tb-chip-hour').click();
    await expect(page.locator('.tb.is-hour')).toBeVisible();
    expect((await fits(page)).scrolls, 'hour mode does not scroll').toBe(false);
    expectClean(await audit(page), 'hour mode');
    await shot(page, `tasbih-${look}-hour`, info.project.name);
  });
}

// Mahdi, 15 Dec 2026: "tasbih button are not as v23". v23 does: a dark sunken pill 300 px wide at most
// (rgba(0,0,0,.22) with an inner shadow, .tstrack line 1114) and on it a saffron orb min(120px, 13dvh) wide
// (.tsorb lines 1115 and 353) that spills over the pill's top and bottom, its word «اضغط» 16 px bold in dark
// green. The app now does the same.
test('v23 tasbih press button: the dark pill and the saffron orb that spills over it', async ({ page }, info) => {
  await open(page);
  const m = await page.evaluate(() => {
    const orb = document.querySelector('[data-testid="tb-orb"]') as HTMLElement;
    const track = orb.parentElement as HTMLElement;
    const o = orb.getBoundingClientRect(), t = track.getBoundingClientRect();
    const os = getComputedStyle(orb), ts = getComputedStyle(track);
    return {
      orbW: o.width, orbH: o.height, trackW: t.width, trackH: t.height, h: innerHeight, w: innerWidth,
      spillTop: t.top - o.top, spillBottom: o.bottom - t.bottom, orbCentre: o.left + o.width / 2, trackCentre: t.left + t.width / 2,
      trackBg: ts.backgroundColor, trackShadow: ts.boxShadow, trackRadius: ts.borderRadius,
      orbBg: os.backgroundImage, orbShadow: os.boxShadow, orbColor: os.color, orbFont: os.fontSize, orbWeight: os.fontWeight,
    };
  });
  const want = Math.min(120, 0.13 * m.h);
  expect(m.orbW).toBeCloseTo(want, 0);
  expect(m.orbH).toBeCloseTo(want, 0);
  expect(m.trackH).toBeCloseTo(Math.min(88, 0.1 * m.h), 0);
  expect(m.trackW).toBeLessThanOrEqual(300.5);
  expect(m.orbW, 'the orb is taller than the pill').toBeGreaterThan(m.trackH);
  expect(m.spillTop, 'the orb spills over the pill top').toBeGreaterThan(0);
  expect(m.spillBottom, 'and over its bottom').toBeGreaterThan(0);
  expect(Math.abs(m.orbCentre - m.trackCentre)).toBeLessThan(1);
  expect(m.trackBg).toMatch(/^rgba\(0, 0, 0, 0\.22\)$/);
  expect(m.trackShadow).toContain('inset');
  expect(m.trackRadius).toBe('48px');
  expect(m.orbBg).toMatch(/^radial-gradient\((circle )?at 36% 30%, rgb\(246, 232, 198\), rgb\(214, 187, 133\) 45%, rgb\(168, 132, 63\) 100%\)$/);
  expect(m.orbShadow).toContain('rgba(198, 166, 106, 0.7) 0px 14px 34px -6px');
  expect(m.orbShadow).toContain('rgba(198, 166, 106, 0.14) 0px 0px 0px 8px');
  expect(m.orbColor).toBe('rgb(6, 63, 53)'); // premium gold orb, deep emerald word (D-PREM-1)
  expect(m.orbFont).toBe('16px');
  expect(m.orbWeight).toBe('700');
  await page.locator('[data-testid="tb-orb"]').screenshot({ path: `screens/${info.project.name}--tasbih-orb.png` });
});

test('R03: 50 fast taps count 50, a set of 33 ends, and all stays after a reload', async ({ page }, info) => {
  await open(page);
  const orb = page.getByTestId('tb-orb');
  for (let i = 0; i < 50; i++) await orb.click({ delay: 0 });
  await expect(page.getByTestId('tb-count')).toHaveText('050');
  await page.getByRole('button', { name: /^المدى \d+، اضغط للتغيير$/ }).click(); // 100 → 1000
  await page.getByRole('button', { name: /^المدى \d+، اضغط للتغيير$/ }).click(); // 1000 → 33
  await expect(page.getByTestId('tb-count')).toHaveText('017'); // 50 = one set of 33 and 17
  await expect(page.getByTestId('tb-set')).toHaveText('2');
  await shot(page, 'tasbih-light-counting', info.project.name);
  await page.reload();
  await page.getByRole('button', { name: 'التسبيح', exact: true }).click();
  await expect(page.getByTestId('tb-count')).toHaveText('017');
  await expect(page.getByTestId('tb-total')).toContainText('اليوم: 50');
});

test('the hour dhikr: first in «ورد اليوم», counted there and on the counter, and in «ما لم أنجزه»', async ({ page }, info) => {
  await page.clock.setFixedTime(TUE);
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
  await page.goto('/');
  await page.getByRole('button', { name: 'المهام' }).click();
  const card = page.getByTestId('hour-card');
  await expect(card).toBeInViewport();
  for (let i = 0; i < 3; i++) await page.getByTestId('hour-bead').click();
  await expect(page.getByTestId('hour-bead')).toHaveAttribute('aria-label', 'ذكر هذه الساعة: اضغط مع كل ذكر، 3 من 100');
  expectClean(await audit(page), 'hour card');
  await shot(page, 'today-light-hour-card', info.project.name);

  await page.getByRole('button', { name: /^ما لم أنجزه اليوم: \d+$/ }).click();
  const row = page.getByTestId('left-hour');
  await expect(row).toContainText('3 من 100');
  await row.scrollIntoViewIfNeeded();
  await shot(page, 'today-light-left-hour', info.project.name);
  await row.click();
  await expect(page.locator('.tb.is-hour')).toBeVisible();
  await expect(page.getByTestId('tb-count')).toHaveText('003');
  await page.getByTestId('tb-orb').click();
  await expect(page.getByTestId('tb-count')).toHaveText('004');
});
