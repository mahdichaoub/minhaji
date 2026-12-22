import { expect, test } from '@playwright/test';
import { asPhone } from './as-phone';
import { nightByChoice } from './look';

// S35 step 3 (D-EASY-3): first opening, with the page playing the Android app: the location question, then why, then
// Android's own question, and nothing over the settings page.
const open = async (page: import('@playwright/test').Page, look: 'light' | 'night', where: 'ask' | 'city') => {
  await page.clock.setFixedTime(new Date(2026, 11, 15, 14, 30));
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
  await page.addInitScript((w) => {
    if (!localStorage.getItem('manhaji.settings.v1')) localStorage.setItem('manhaji.settings.v1', JSON.stringify({ schemaVersion: 1, savedAt: '2026-12-15T10:00:00.000Z', value: { city: 'marrakech', where: w } }));
  }, where);
  if (look === 'night') await nightByChoice(page);
  await asPhone(page, { location: false, allowed: false, ask: true });
  await page.goto('/');
};
const asked = (page: import('@playwright/test').Page) => page.evaluate(() => (window as unknown as { phoneCalls: string[] }).phoneCalls.filter((c) => c.endsWith('requestPermissions')).length);

for (const look of ['light', 'night'] as const) {
  test(`the sheet says why, then Android asks (${look})`, async ({ page }, info) => {
    await open(page, look, 'city');
    const s = page.getByTestId('notify-ask');
    await expect(s).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    for (const b of await s.getByRole('button').all()) {
      await expect(b).toBeInViewport({ ratio: 1 });
      expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(47.5);
    }
    await page.screenshot({ path: `screens/${info.project.name}--easy-notify-${look}.jpg`, type: 'jpeg', quality: 85, scale: 'css' });
    expect(await asked(page)).toBe(0);
    await s.getByRole('button', { name: 'فعّل الأذان والتنبيهات' }).click();
    await expect(s).toHaveCount(0);
    expect(await asked(page)).toBe(1);
  });
}

test('after «اختيار المدينة» it waits until Home, and «لاحقاً» keeps it away', async ({ page }) => {
  await open(page, 'light', 'ask');
  await page.getByRole('button', { name: 'اختيار المدينة' }).click();
  await expect(page.getByTestId('settings')).toBeVisible();
  await page.waitForTimeout(300);
  await expect(page.getByTestId('notify-ask')).toHaveCount(0);
  await page.getByRole('button', { name: 'رجوع' }).click();
  await page.getByTestId('notify-ask').getByRole('button', { name: 'لاحقاً' }).click();
  await expect(page.getByTestId('notify-ask')).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId('home')).toBeVisible();
  await page.waitForTimeout(300);
  await expect(page.getByTestId('notify-ask')).toHaveCount(0);
  expect(await asked(page)).toBe(0);
});
