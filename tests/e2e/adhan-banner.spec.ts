import { expect, test } from '@playwright/test';
import { asPhone } from './as-phone';
import { nightByChoice } from './look';

// S35 step 2 (D-EASY-2): the banner on Home, with the page playing the Android app: whole, readable and tappable at the
// 3 sizes, day and night; «أصلحها» lands on the phone's card; «لاحقاً» is kept after the app opens again.
for (const look of ['light', 'night'] as const) {
  test(`the adhan may not ring: Home says so calmly (${look})`, async ({ page }, info) => {
    await page.clock.setFixedTime(new Date(2026, 11, 15, 14, 30));
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
    await page.addInitScript(() => localStorage.getItem('manhaji.settings.v1') ?? localStorage.setItem('manhaji.settings.v1', JSON.stringify({ schemaVersion: 1, savedAt: '2026-12-15T10:00:00.000Z', value: { city: 'marrakech', where: 'city' } })));
    if (look === 'night') await nightByChoice(page);
    await asPhone(page, { location: false, allowed: true });
    await page.goto('/');
    const b = page.getByTestId('adhan-banner');
    await expect(b).toHaveAttribute('data-why', 'battery');
    await page.evaluate(() => document.fonts.ready);
    const W = page.viewportSize()!.width;
    const box = (await b.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(W);
    for (const x of await b.getByRole('button').all()) {
      const r = (await x.boundingBox())!;
      expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(47.5);
    }
    expect(await b.evaluate((e) => [...e.querySelectorAll('h2, p')].every((x) => x.scrollWidth <= x.clientWidth + 1))).toBe(true);
    await page.screenshot({ path: `screens/${info.project.name}--easy-banner-${look}.jpg`, type: 'jpeg', quality: 85, scale: 'css' });
    await b.getByRole('button', { name: 'أصلحها' }).click();
    await expect(page.getByTestId('pg-phone-battery')).toBeInViewport();
    await page.getByRole('button', { name: 'رجوع' }).click();
    await b.getByRole('button', { name: 'لاحقاً' }).click();
    await expect(b).toHaveCount(0);
    await page.reload();
    await expect(page.getByTestId('home')).toBeVisible();
    await page.waitForTimeout(300);
    await expect(b).toHaveCount(0);
  });
}
