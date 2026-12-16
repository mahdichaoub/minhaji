import { expect, test, type Page } from '@playwright/test';

// Day and night looks on every screen, and the switch at Maghrib and at Fajr (Mahdi, 16 Dec 2026: "did you take
// into consideration change of the colored between day and night"). Night runs from Maghrib until Fajr, by the clock,
// even with the phone in light mode; an open app changes look by itself at both moments, with no tap.
// Marrakech, 15 Dec 2026: Fajr 05:52, sunrise 07:19, Maghrib 17:35.

const bar = (page: Page) => page.getByRole('navigation', { name: 'الأقسام' });

/** A main page by name: from Home's bar, or from the side menu on the other pages (the bar is Home's only). */
async function go(page: Page, name: string) {
  const back = page.getByRole('button', { name: 'رجوع', exact: true }).first();
  if (await back.isVisible()) await back.click();
  if (await bar(page).isVisible()) return bar(page).getByRole('button', { name }).click();
  await page.getByRole('button', { name: 'القائمة', exact: true }).click();
  const menu = page.getByTestId('pull-menu');
  await expect(menu).toBeVisible();
  await menu.getByRole('button', { name, exact: true }).click();
  await expect(menu).toBeHidden();
}

async function openAt(page: Page, when: Date, install = false) {
  if (install) await page.clock.install({ time: when });
  else await page.clock.setFixedTime(when);
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

async function shot(page: Page, name: string, project: string) {
  await page.screenshot({ path: `screens/${project}--${name}.jpg`, type: 'jpeg', quality: 80, scale: 'css' });
}

const BAR_PAGES: [string, string][] = [['today', 'مهامي'], ['library', 'المكتبة'], ['progress', 'تقدّمي'], ['programme', 'برنامجي']];
const TILE_PAGES = ['quran', 'tasbih', 'calendar'];
const LOOKS = [['light', new Date(2026, 11, 15, 13, 30)], ['night', new Date(2026, 11, 15, 21, 0)]] as const;

for (const [look, when] of LOOKS) {
  test(`${look}: every screen wears the ${look} look, set by the clock alone`, async ({ page }, info) => {
    await openAt(page, when);
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-look', look);
    await expect(page.getByTestId('home-sky').locator('svg')).toHaveAttribute('data-sky', look === 'night' ? 'moon' : 'sun');
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await shot(page, `daynight-${look}-home`, info.project.name);

    for (const [id, name] of BAR_PAGES) {
      await go(page, name);
      await expect(page.getByTestId(id)).toBeVisible();
      await expect(html).toHaveAttribute('data-look', look);
      await shot(page, `daynight-${look}-${id}`, info.project.name);
    }
    for (const id of TILE_PAGES) {
      if (!(await page.getByTestId('home').isVisible())) await go(page, 'الرئيسية');
      await expect(page.getByTestId('home')).toBeVisible();
      await page.locator(`[data-tile="${id}"]`).click();
      await expect(page.getByTestId(id)).toBeVisible();
      await expect(html).toHaveAttribute('data-look', look);
      await shot(page, `daynight-${look}-${id}`, info.project.name);
    }
    // the two looks really differ: the page colour of the night look is darker
    const lum = (c: string) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number).reduce((a, v) => a + v, 0);
    if (look === 'night') expect(lum(bg)).toBeLessThan(300);
    else expect(lum(bg)).toBeGreaterThan(500);
  });
}

test('an open app turns to night at Maghrib by itself, with no tap', async ({ page }) => {
  await openAt(page, new Date(2026, 11, 15, 17, 34, 0), true);
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-look', 'light');
  await expect(page.getByTestId('home-sky').locator('svg')).toHaveAttribute('data-sky', 'sun');
  await page.clock.runFor(2 * 60_000);
  await expect(html).toHaveAttribute('data-look', 'night');
  await expect(page.getByTestId('home-sky').locator('svg')).toHaveAttribute('data-sky', 'moon');
});

test('an open app turns back to day at Fajr by itself, before sunrise', async ({ page }) => {
  await openAt(page, new Date(2026, 11, 16, 5, 52, 0), true);
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-look', 'night');
  await page.clock.runFor(2 * 60_000);
  await expect(html).toHaveAttribute('data-look', 'light');
  await expect(page.getByTestId('home-sky').locator('svg')).toHaveAttribute('data-sky', 'sun');
});
