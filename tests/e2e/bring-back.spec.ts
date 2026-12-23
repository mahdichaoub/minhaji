import { writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { asPhone } from './as-phone';

// D-BRING-1: a phone with nothing saved, as after a reinstall. The page plays the Android app; the backup file is one
// the app writes in Documents/Manhaji.
const FILE = JSON.stringify({ app: 'manhaji', format: 1, schemaVersion: 1, at: '2026-12-22T20:00:00.000Z', records: {
  'settings.v1': { city: 'agadir', where: 'city' }, 'day.2026-12-22': { ff: true }, 'quran.last': { pg: 5, s: 2, a: 30, n: 'البقرة', t: 0 },
} });

for (const look of ['light', 'night'] as const) {
  test(`a new install brings the data back from a file (${look})`, async ({ page }, info) => {
    const shot = (name: string) => page.screenshot({ path: `screens/${info.project.name}--bring-${name}-${look}.jpg`, type: 'jpeg', quality: 85, scale: 'css' });
    await page.clock.setFixedTime(look === 'light' ? new Date(2026, 11, 23, 14, 30) : new Date(2026, 11, 23, 20, 30));
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
    await asPhone(page, { location: false, allowed: true });
    await page.goto('/');
    const s = page.getByTestId('bring-back');
    await expect(s).toBeVisible();
    await expect(page.getByTestId('place-ask')).toHaveCount(0);
    await page.evaluate(() => document.fonts.ready);
    for (const b of await s.getByRole('button').all()) {
      await expect(b).toBeInViewport({ ratio: 1 });
      expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(47.5);
    }
    await shot('ask');

    const path = info.outputPath('manhaji-auto-2026-12-22.json');
    writeFileSync(path, FILE);
    const chooser = page.waitForEvent('filechooser');
    await s.getByRole('button', { name: 'استرجع بياناتي' }).click();
    await (await chooser).setFiles(path);
    await expect(page.getByTestId('bring-found')).toContainText('2026-12-22');
    await shot('found');
    await s.getByRole('button', { name: 'استرجع', exact: true }).click();

    await expect(page.locator('.home-city')).toContainText('أكادير');
    await expect(page.getByTestId('bring-back')).toHaveCount(0);
    await expect(page.getByTestId('place-ask')).toHaveCount(0);
    const saved = await page.evaluate(() => [localStorage.getItem('manhaji.day.2026-12-22'), localStorage.getItem('manhaji.quran.last')]);
    expect(saved[0]).toContain('"ff":true');
    expect(saved[1]).toContain('"pg":5');
  });
}
