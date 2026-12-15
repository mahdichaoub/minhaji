import { expect, test, type Page } from '@playwright/test';

// Step 18: the second part of the teal and amber look (D-S18-1): the tasbih counter's knob track and dock, the
// progress range card with chips and arch bars, the two-colour section icons and the page turn. Each at the 3 phone
// sizes, day and night, with screen pictures for Mahdi.

const TUE = new Date(2026, 11, 15, 13, 30); // Tuesday, the Dhuhr period

async function open(page: Page, look: 'light' | 'night' = 'light') {
  await page.clock.setFixedTime(TUE);
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: look === 'night' ? 'dark' : 'light' });
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-look', look);
  await page.evaluate(() => document.fonts.ready);
}

const bar = (page: Page) => page.getByRole('navigation', { name: 'الأقسام' });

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
    const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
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

    const small: string[] = [], tiny: string[] = [], faint: string[] = [], cut: string[] = [];
    for (const el of document.querySelectorAll('button, a[href], input, select, [role="button"]')) {
      if (hiddenUp(el)) continue;
      const r = el.getBoundingClientRect();
      if (!onScreen(r)) continue;
      const name = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30);
      if (r.width < 47.5 || r.height < 47.5) small.push(`${name} ${Math.round(r.width)}×${Math.round(r.height)}`);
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
      if (parseFloat(s.fontSize) < 12.9) tiny.push(`${text} ${s.fontSize}`);
      if (el.closest('button:disabled')) continue;
      const bg = bgOf(el);
      if (!bg) continue;
      const fg = rgb(s.color);
      const a = lum(fg), b = lum(bg);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (ratio < 4.5) faint.push(`${text} ${ratio.toFixed(2)}`);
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

/** The tab bar: four tabs right to left, each 48 × 48 or more, at the very bottom, the given one lit. */
const knobX = (page: Page) =>
  page.locator('.tb-knob').evaluate((e) => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; });

for (const look of ['light', 'night'] as const) {
  test(`${look}: the tasbih counter at 0, mid-set and 33: the knob moves right to left, the dock holds the tools`, async ({ page }, info) => {
    await open(page, look);
    await bar(page).getByRole('button', { name: 'المسبحة' }).click();
    await expect(page.getByTestId('tasbih')).toBeVisible();
    await expect(page.getByTestId('tb-count')).toHaveText('0');
    // the set size starts at 100: switch it to 33 (100 → 1000 → 33), as tasbih.spec does
    const rangeBtn = page.getByRole('button', { name: /^المدى \d+، اضغط للتغيير$/ });
    await rangeBtn.click();
    await rangeBtn.click();
    await expect(page.getByRole('button', { name: 'المدى 33، اضغط للتغيير' })).toBeVisible();
    const track = (await page.getByTestId('tb-track').boundingBox())!;
    const x0 = await knobX(page);
    expect(x0, 'the knob starts at the right').toBeGreaterThan(track.x + track.width / 2);
    expectClean(await audit(page), 'counter 0');
    await shot(page, `look-${look}-counter-0`, info.project.name);

    const orb = page.getByTestId('tb-orb');
    for (let i = 0; i < 16; i++) await orb.click({ delay: 0 });
    await expect(page.getByTestId('tb-count')).toHaveText('16');
    const x16 = await knobX(page);
    expect(x16, 'the knob moved left').toBeLessThan(x0 - 20);
    expectClean(await audit(page), 'counter 16');
    await shot(page, `look-${look}-counter-16`, info.project.name);

    for (let i = 0; i < 16; i++) await orb.click({ delay: 0 });
    await expect(page.getByTestId('tb-count')).toHaveText('32');
    const x32 = await knobX(page);
    expect(x32, 'near the left end').toBeLessThan(track.x + track.width / 2);
    await orb.click();
    await expect(page.getByTestId('tb-count')).toHaveText('0'); // 33 done: the set is full and starts again
    await expect(orb).toHaveClass(/is-full/);
    expectClean(await audit(page), 'counter 33');
    await shot(page, `look-${look}-counter-33`, info.project.name);

    // the dock: every tool is at least 48 × 48 (R04) and sits inside the teal pill
    const dock = (await page.locator('.tb-bar').boundingBox())!;
    for (const b of await page.locator('.tb-bar > button').all()) {
      const r = (await b.boundingBox())!;
      expect(r.height).toBeGreaterThanOrEqual(47.5);
      expect(r.y).toBeGreaterThanOrEqual(dock.y - 1);
    }
  });

  test(`${look}: «تقدّمي» range card is teal with amber chips and arch-topped bars`, async ({ page }, info) => {
    await open(page, look);
    await bar(page).getByRole('button', { name: 'المزيد' }).click();
    await page.getByTestId('more').getByRole('button', { name: 'تقدّمي' }).click();
    await expect(page.getByTestId('progress')).toBeVisible();
    // turn to the range card (an alerts card can come before it, S12)
    for (let i = 0; i < 7; i++) {
      if (await page.locator('.deck-card.is-current [data-testid="pr-range"]').count()) break;
      await page.getByRole('button', { name: 'البطاقة التالية' }).click();
    }
    const card = page.getByTestId('pr-range');
    await expect(card.getByRole('button', { name: 'أسبوع' })).toHaveAttribute('aria-pressed', 'true');
    const radius = await card.locator('.pr-chart i').first().evaluate((e) => getComputedStyle(e).borderTopLeftRadius);
    expect(parseFloat(radius), 'arch-shaped tops').toBeGreaterThan(3);
    expectClean(await audit(page), 'range week');
    await shot(page, `look-${look}-progress-week`, info.project.name);
    await card.getByRole('button', { name: 'شهر' }).click();
    await expect(card.getByRole('button', { name: 'شهر' })).toHaveAttribute('aria-pressed', 'true');
    expectClean(await audit(page), 'range month');
    await shot(page, `look-${look}-progress-month`, info.project.name);
  });
}

test('Home tiles use the two-colour icons: emerald shapes with one amber detail each', async ({ page }) => {
  await open(page);
  const tiles = page.getByRole('navigation', { name: 'اختصارات' });
  await expect(tiles.locator('svg.duo')).toHaveCount(6);
  for (const svg of await tiles.locator('svg.duo').all()) {
    await expect(svg.locator('.duo-a').first()).toBeVisible();
    await expect(svg.locator('.duo-b')).toHaveCount(1);
  }
});
