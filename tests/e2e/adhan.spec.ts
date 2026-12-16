import { expect, test } from '@playwright/test';
import { nightByChoice } from './look';

// D-ADHAN-1: the adhan page, as it fills the screen when a prayer's adhan rings. On the phone the Android part opens it;
// here the address ?adhan=<prayer> shows the same page (nothing rings in a browser). Checked at the 3 phone sizes.
for (const look of ['light', 'night'] as const) {
  test(`the adhan page fills the screen and «إيقاف» closes it (${look})`, async ({ page }, info) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.clock.setFixedTime(new Date(2026, 11, 16, 17, 30));
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: look === 'night' ? 'dark' : 'light' });
    if (look === 'night') await nightByChoice(page);
    await page.goto('/?adhan=maghrib');
    const adhan = page.getByTestId('adhan-page');
    await expect(adhan).toBeVisible();
    await expect(adhan).toHaveAttribute('data-prayer', 'maghrib');
    await expect(adhan.getByRole('heading', { level: 1 })).toContainText('المغرب');
    await expect(page.getByTestId('adhan-time')).toHaveText(/\d/);
    await page.evaluate(() => document.fonts.ready);
    const view = page.viewportSize()!;
    // it covers the whole screen, and the stop button is big and fully on screen
    const box = (await adhan.boundingBox())!;
    expect(box.x).toBeLessThanOrEqual(0);
    expect(box.y).toBeLessThanOrEqual(0);
    expect(box.width).toBeGreaterThanOrEqual(view.width);
    expect(box.height).toBeGreaterThanOrEqual(view.height);
    const stop = (await page.getByTestId('adhan-stop').boundingBox())!;
    expect(stop.height).toBeGreaterThanOrEqual(48);
    expect(stop.y + stop.height).toBeLessThanOrEqual(view.height);
    await page.screenshot({ path: `screens/${info.project.name}--adhan-${look}.jpg`, type: 'jpeg', quality: 80, scale: 'css' });
    await page.getByTestId('adhan-stop').click();
    await expect(adhan).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}
