import { expect, test, type Page } from '@playwright/test';

// S21: v23's frame and motion, copied exactly (Mahdi, 15 Dec 2026: "The drop down menu the swipe and other effect
// do everything"). Every page change turns like the Home cards (Mahdi, 16 Dec 2026: "Card flip everywhere", in
// place of v23's wheel, tapped-box opening and calendar window), the tap bounce, and the left edge tab that covers
// no text on any page. Pictures are taken during each move.

async function open(page: Page, motion: 'reduce' | 'no-preference' = 'no-preference') {
  await page.clock.setFixedTime(new Date(2026, 11, 15, 13, 30)); // Tuesday, the Dhuhr period, day look
  await page.emulateMedia({ reducedMotion: motion, colorScheme: 'light' });
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

const bar = (page: Page) => page.getByRole('navigation', { name: 'الأقسام' });

async function shot(page: Page, name: string, project: string) {
  await page.screenshot({ path: `screens/${project}--${name}.jpg`, type: 'jpeg', quality: 80, scale: 'css' });
}

/** Holds every running move at `ms` from its start, for a picture half way through. */
async function holdAt(page: Page, ms: number) {
  return page.evaluate((t) => {
    const all = document.getAnimations();
    // a scroll-linked move (Home's depth on scroll, D-PREM-4) follows the finger, not the clock, so it is left alone
    const timed = all.filter((a) => a.timeline instanceof DocumentTimeline);
    for (const a of timed) { a.pause(); a.currentTime = t; }
    return timed.length;
  }, ms);
}

async function finishAll(page: Page) {
  // ends every page move; the endless decor (the sun's turning rays, the twinkling stars, D-SKY-1) has no end to jump to
  await page.evaluate(() => {
    for (const a of document.getAnimations()) if (a.timeline instanceof DocumentTimeline && a.effect?.getComputedTiming().endTime !== Infinity) a.finish();
  });
  await expect(page.locator('.pg-slot')).toHaveCount(1);
}

/** The turn about the upright axis of a slot, in degrees, read from its computed 3D matrix. */
async function turnOf(page: Page, sel: string) {
  return page.locator(sel).evaluate((e) => {
    const m = new DOMMatrix(getComputedStyle(e).transform);
    return Math.round((Math.atan2(-m.m13, m.m11) * 180) / Math.PI);
  });
}

test('card flip: a main page turns in like the Home cards (D-FLIP-1)', async ({ page }, info) => {
  await open(page);
  await bar(page).getByRole('button', { name: 'المكتبة' }).click();
  await expect(page.locator('.stage.is-flip.is-fwd')).toBeAttached();
  await expect(page.locator('.pg-slot')).toHaveCount(2);
  expect(await holdAt(page, 320)).toBeGreaterThanOrEqual(2);
  // the old page is half turned away, on top; the new one is already settling behind it
  expect(await turnOf(page, '.pg-slot.is-leaving')).toBeLessThan(-20);
  expect(Math.abs(await turnOf(page, '.pg-slot:not(.is-leaving)'))).toBeLessThan(20);
  await shot(page, 'flip-tab-mid', info.project.name);
  await finishAll(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('مكتبة الأذكار');
});

test('card flip: a screen turns in when opened, and turns back out when closed', async ({ page }, info) => {
  await open(page);
  await page.getByRole('button', { name: 'التسبيح', exact: true }).click();
  await expect(page.locator('.stage.is-flip.is-fwd')).toBeAttached();
  await holdAt(page, 320);
  expect(await turnOf(page, '.pg-slot.is-leaving')).toBeLessThan(-20);
  await shot(page, 'flip-open-mid', info.project.name);
  await finishAll(page);
  await expect(page.getByTestId('tasbih')).toBeVisible();
  await page.getByRole('button', { name: 'رجوع' }).first().click();
  await expect(page.locator('.stage.is-flip.is-back')).toBeAttached();
  await holdAt(page, 320);
  expect(await turnOf(page, '.pg-slot.is-leaving')).toBeGreaterThan(20);
  await shot(page, 'flip-close-mid', info.project.name);
  await finishAll(page);
  await expect(page.getByTestId('home')).toBeVisible();
});

test('card flip: the calendar turns in too, with no window reveal', async ({ page }, info) => {
  await open(page);
  await page.getByRole('button', { name: 'التقويم', exact: true }).click();
  await expect(page.locator('.stage.is-flip')).toBeAttached();
  await holdAt(page, 320);
  expect(await turnOf(page, '.pg-slot.is-leaving')).toBeLessThan(-20);
  const slot = page.locator('.pg-slot:not(.is-leaving)');
  expect(await slot.evaluate((e) => getComputedStyle(e).clipPath)).toBe('none');
  expect(await slot.evaluate((e) => getComputedStyle(e).transform)).toMatch(/matrix3d/);
  await shot(page, 'flip-calendar-mid', info.project.name);
  await finishAll(page);
  await expect(page.getByTestId('calendar')).toBeVisible();
});

test('card flip: nothing turns with reduced motion', async ({ page }) => {
  await open(page, 'reduce');
  await bar(page).getByRole('button', { name: 'المكتبة' }).click();
  await expect(page.locator('.pg-slot')).toHaveCount(1);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('مكتبة الأذكار');
});

test('a pressed button gives v23 tap bounce', async ({ page }) => {
  await open(page);
  await bar(page).getByRole('button', { name: 'برنامجي' }).click();
  await finishAll(page);
  const tab = page.getByRole('tab').first();
  const b = (await tab.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await expect(tab).toHaveClass(/tapfx/);
  await page.mouse.up();
});

test('the edge tab is on every page but Home, and covers no text (R11)', async ({ page }, info) => {
  await open(page, 'reduce');
  await expect(page.locator('.menu-tab')).toHaveCount(0);
  const check = async (where: string) => {
    const tab = page.locator('.menu-tab-bar');
    await expect(tab, where).toBeVisible();
    const over = await page.evaluate(() => {
      const r = document.querySelector('.menu-tab-bar')!.getBoundingClientRect();
      const hit: string[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.textContent?.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const t of range.getClientRects()) {
          if (t.right > r.left && t.left < r.right && t.bottom > r.top && t.top < r.bottom) hit.push(n.textContent.trim().slice(0, 20));
        }
      }
      return hit;
    });
    expect(over, `${where}: text under the tab`).toEqual([]);
  };
  for (const name of ['مهامي', 'المكتبة', 'تقدّمي', 'برنامجي']) {
    await page.goto('/');
    await bar(page).getByRole('button', { name }).click();
    await check(name);
  }
  await shot(page, 'frame-tab-programme', info.project.name);
  for (const [name, id] of [['التقويم', 'calendar'], ['التسبيح', 'tasbih']] as const) {
    await page.goto('/');
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.getByTestId(id)).toBeVisible();
    await check(name);
  }
});
