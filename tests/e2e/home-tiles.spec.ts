import { expect, test } from '@playwright/test';
import { nightByChoice } from './look';

// D-TILES-1: Home's four squares show their own 3D pictures, loaded from the app itself, filling the square.
for (const look of ['light', 'night'] as const) {
  test(`D-TILES-1: the four squares show their pictures (${look})`, async ({ page }, info) => {
    await page.clock.setFixedTime(new Date(2026, 11, 22, 13, 0));
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: look === 'night' ? 'dark' : 'light' });
    if (look === 'night') await nightByChoice(page);
    await page.goto('/');
    await expect(page.getByTestId('home')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-look', look);
    const pics = page.locator('.home-orb img');
    await expect(pics).toHaveCount(4);
    for (const pic of await pics.all()) {
      await expect.poll(() => pic.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth)).toBe(232);
      const gap = await pic.evaluate((e) => {
        const a = e.getBoundingClientRect(), b = e.parentElement!.getBoundingClientRect();
        return Math.max(b.width - a.width, b.height - a.height);
      });
      expect(gap).toBeLessThanOrEqual(3.1); // only the thin gold frame around it
    }
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `screens/${info.project.name}--home-tiles-${look}.jpg`, type: 'jpeg', quality: 88 });
  });
}
