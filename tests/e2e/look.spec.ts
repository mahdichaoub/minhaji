import { expect, test, type Page } from '@playwright/test';

// Step 17: the teal and amber look with the bottom tab bar (D-S17-1, D-S17-2). Home, «المزيد» and each tab's page
// at each of the 3 phone sizes, day and night, with screen pictures for Mahdi. The side menu is gone.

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
async function expectBar(page: Page, current: string) {
  const b = bar(page);
  await expect(b.getByRole('button')).toHaveText(['الرئيسية', 'الورد', 'المسبحة', 'المزيد']);
  await expect(b.getByRole('button', { name: current })).toHaveAttribute('aria-current', 'page');
  const vp = page.viewportSize()!;
  const bb = (await b.boundingBox())!;
  expect(Math.abs(bb.y + bb.height - vp.height), 'the bar sits at the bottom').toBeLessThanOrEqual(1);
  const xs: number[] = [];
  for (const t of await b.getByRole('button').all()) {
    const r = (await t.boundingBox())!;
    expect(r.width).toBeGreaterThanOrEqual(48);
    expect(r.height).toBeGreaterThanOrEqual(48);
    xs.push(r.x);
  }
  expect(xs, 'tabs run right to left').toEqual([...xs].sort((a, c) => c - a));
  await expect(page.getByRole('button', { name: 'القائمة', exact: true })).toHaveCount(0);
}

for (const look of ['light', 'night'] as const) {
  test(`${look}: Home has the teal header, the amber «الآن» card, six tiles and the day's deck`, async ({ page }, info) => {
    await open(page, look);
    await expectBar(page, 'الرئيسية');
    const tiles = page.getByRole('navigation', { name: 'اختصارات' }).getByRole('button');
    await expect(tiles).toHaveText(['الورد', 'الأذكار', 'المصحف', 'المسبحة', 'الأربعون', 'التقويم']);
    for (const t of await tiles.all()) expect((await t.boundingBox())!.height).toBeGreaterThanOrEqual(88);
    // the greeting is on the right of the header
    const greet = (await page.locator('.home-greet').boundingBox())!;
    const salam = (await page.getByText('السلام عليكم ورحمة الله').boundingBox())!;
    expect(salam.x + salam.width).toBeGreaterThan(greet.x + greet.width - 2);
    expectClean(await audit(page), 'Home top');
    await shot(page, `look-${look}-home`, info.project.name);
    await page.locator('.home-deck').evaluate((e) => e.scrollIntoView({ block: 'end' }));
    expectClean(await audit(page), 'Home deck');
    await shot(page, `look-${look}-home-deck`, info.project.name);
  });

  test(`${look}: «المزيد» lists the other pages, and each tab page has the bar`, async ({ page }, info) => {
    await open(page, look);
    await bar(page).getByRole('button', { name: 'المزيد' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('المزيد');
    await expectBar(page, 'المزيد');
    await expect(page.getByTestId('more').getByRole('button')).toHaveText([
      'المصحف', 'الأربعون النووية', 'المكتبة', 'التقويم وأوقات الصلاة', 'تقدّمي', 'برنامجي', 'الصلاة والتنبيهات',
    ]);
    expectClean(await audit(page), 'more');
    await shot(page, `look-${look}-more`, info.project.name);

    await bar(page).getByRole('button', { name: 'الورد' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('ورد اليوم');
    await expectBar(page, 'الورد');
    expectClean(await audit(page), 'wird');
    await shot(page, `look-${look}-wird`, info.project.name);

    await bar(page).getByRole('button', { name: 'المسبحة' }).click();
    await expect(page.getByTestId('tasbih')).toBeVisible();
    await expectBar(page, 'المسبحة');
    expectClean(await audit(page), 'tasbih');
    await shot(page, `look-${look}-tasbih`, info.project.name);

    await bar(page).getByRole('button', { name: 'المزيد' }).click();
    await page.getByTestId('more').getByRole('button', { name: 'التقويم وأوقات الصلاة' }).click();
    await expect(page.getByTestId('calendar')).toBeVisible();
    await expectBar(page, 'المزيد');
    await shot(page, `look-${look}-calendar`, info.project.name);

    await bar(page).getByRole('button', { name: 'الرئيسية' }).click();
    await expect(page.getByTestId('home')).toBeVisible();
  });
}

test('MK1.3: the full-screen «ما لم أنجزه اليوم», opened from Home, reaches every page through «الأقسام»', async ({ page }, info) => {
  await open(page);
  await page.locator('.home-deck').evaluate((e) => e.scrollIntoView({ block: 'end' }));
  await page.locator('.deck-card.is-current').getByRole('button', { name: 'ما لم أنجزه اليوم' }).click();
  const view = page.getByTestId('full-view');
  await expect(view).toBeVisible();
  await view.getByRole('button', { name: 'الأقسام' }).click();
  const sheet = view.getByTestId('sheet');
  await expect(sheet).toBeVisible();
  expectClean(await audit(page), 'sections sheet');
  await shot(page, 'look-light-sections-sheet', info.project.name);
  await sheet.getByRole('button', { name: 'المسبحة' }).click();
  await expect(page.getByTestId('full-view')).toHaveCount(0);
  await expect(page.getByTestId('tasbih')).toBeVisible();
});
