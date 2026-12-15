import { expect, test, type Page } from '@playwright/test';

// S21: v23's frame and motion, copied exactly (Mahdi, 15 Dec 2026: "The drop down menu the swipe and other effect
// do everything"). The page-change wheel, screens opening from the tapped box, the calendar's reveal, the tap
// bounce, and the left edge tab that covers no text on any page. Pictures are taken half way through each move,
// to set beside v23's.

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
    for (const a of all) { a.pause(); a.currentTime = t; }
    return all.length;
  }, ms);
}

async function finishAll(page: Page) {
  await page.evaluate(() => { for (const a of document.getAnimations()) a.finish(); });
  await expect(page.locator('.pg-slot')).toHaveCount(1);
}

test('the page wheel: a main page turns in like v23 (0.6 s, tilted 45°)', async ({ page }, info) => {
  await open(page);
  await bar(page).getByRole('button', { name: 'المكتبة' }).click();
  await expect(page.locator('.stage.is-wheel')).toBeAttached();
  await expect(page.locator('.pg-slot')).toHaveCount(2);
  expect(await holdAt(page, 300)).toBeGreaterThanOrEqual(2);
  const t = await page.locator('.pg-slot.is-leaving').evaluate((e) => getComputedStyle(e).transform);
  expect(t).not.toBe('none');
  await shot(page, 'frame-wheel-mid', info.project.name);
  await finishAll(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('مكتبة الأذكار');
});

test('a screen opens from the box that was tapped, and closes back into it', async ({ page }, info) => {
  await open(page);
  await page.getByRole('button', { name: 'التسبيح', exact: true }).click();
  await expect(page.locator('.stage.is-open')).toBeAttached();
  await holdAt(page, 220);
  const t = await page.locator('.pg-slot:not(.is-leaving)').evaluate((e) => getComputedStyle(e).transform);
  expect(t).toMatch(/matrix/);
  await shot(page, 'frame-open-mid', info.project.name);
  await finishAll(page);
  await expect(page.getByTestId('tasbih')).toBeVisible();
  await page.getByRole('button', { name: 'رجوع' }).first().click();
  await expect(page.locator('.stage.is-close')).toBeAttached();
  await finishAll(page);
  await expect(page.getByTestId('home')).toBeVisible();
});

test('the calendar opens as a widening window from its icon (v23 clip reveal)', async ({ page }, info) => {
  await open(page);
  await page.getByRole('button', { name: 'التقويم', exact: true }).click();
  await expect(page.locator('.stage.is-open')).toBeAttached();
  await holdAt(page, 250);
  const clip = await page.locator('.pg-slot:not(.is-leaving)').evaluate((e) => getComputedStyle(e).clipPath);
  expect(clip).toContain('inset');
  await shot(page, 'frame-calendar-mid', info.project.name);
  await finishAll(page);
  await expect(page.getByTestId('calendar')).toBeVisible();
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
