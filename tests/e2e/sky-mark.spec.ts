import { expect, test, type Page } from '@playwright/test';

// Mahdi's pick «Glowing sun and moon» (16 Dec 2026, D-SKY-1): the bigger glowing sun at noon and the crescent with
// two stars at night, beside the bell. Checked on the 3 phone sizes, with pictures of Home's top for Mahdi.

async function open(page: Page, at: Date) {
  await page.clock.setFixedTime(at);
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

for (const [name, at, sky, look] of [
  ['noon', new Date(2026, 11, 16, 12, 30), 'sun', 'light'],
  ['night', new Date(2026, 11, 16, 21, 0), 'moon', 'night'],
] as const) {
  test(`the ${sky} at ${name}: bigger, glowing, and clear of the bell and the city`, async ({ page }, info) => {
    await open(page, at);
    await expect(page.locator('html')).toHaveAttribute('data-look', look);
    const mark = page.getByTestId('home-sky');
    await expect(mark.locator('svg')).toHaveAttribute('data-sky', sky);
    const box = (await mark.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(39);
    // the sun or moon sits between the bell and the city and overlaps neither
    const bell = (await page.locator('.home-bell').first().boundingBox())!;
    const where = (await page.locator('.home-where').boundingBox())!;
    const apart = (a: typeof box, b: typeof box) => a.x + a.width <= b.x + 0.5 || b.x + b.width <= a.x + 0.5;
    expect(apart(box, bell), 'apart from the bell').toBe(true);
    expect(apart(box, where), 'apart from the city and date').toBe(true);
    // the city name still shows whole
    const city = page.locator('.home-city');
    expect(await city.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
    await page.screenshot({ path: `screens/${info.project.name}--sky-${name}.jpg`, type: 'jpeg', quality: 85, scale: 'css' });
    await page.screenshot({
      path: `screens/${info.project.name}--sky-${name}-top.jpg`,
      type: 'jpeg',
      quality: 90,
      scale: 'css',
      clip: { x: 0, y: 0, width: page.viewportSize()!.width, height: 110 },
    });
  });
}
