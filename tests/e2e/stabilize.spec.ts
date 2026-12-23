import { expect, test, type Page } from '@playwright/test';

// S36 (D-SAFE-1, D-SAFE-2), in a real browser at the 3 phone sizes.

const NOT_SAVED = 'لم يُحفظ آخر تغيير. تأكّد من مساحة الهاتف.';

async function open(page: Page) {
  await page.clock.setFixedTime(new Date(2026, 11, 23, 14, 0)); // Wednesday, the Dhuhr period
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

test('a full phone storage: what was saved still shows, and a new tick says it was not saved', async ({ page }) => {
  await open(page);
  await page.evaluate(() => localStorage.setItem('manhaji.day.2026-12-23', JSON.stringify({ schemaVersion: 1, savedAt: '', value: { ff: true } })));
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
  await open(page);
  await expect(page.locator('[data-testid="pr-fajr"] .pk')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(NOT_SAVED)).toHaveCount(0);
  await page.getByTestId('now-card').getByRole('button').first().click();
  await expect(page.getByText(NOT_SAVED)).toBeVisible();
  await page.screenshot({ path: `screens/${test.info().project.name}--stabilize-not-saved.png` });
});

test('Home shows the whole date, the month too', async ({ page }) => {
  await open(page);
  const date = page.locator('.home-date');
  await expect(date).toContainText('23');
  const cut = await date.evaluate((d) => {
    const box = d.getBoundingClientRect();
    return [...d.querySelectorAll('span')].some((s) => { const r = s.getBoundingClientRect(); return r.left < box.left - 1 || r.right > box.right + 1; });
  });
  expect(cut).toBe(false);
  await page.screenshot({ path: `screens/${test.info().project.name}--stabilize-home.png` });
});

test('«رتّب البرنامج» is big enough to tap and read (R04, R05)', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'المهام', exact: true }).click();
  const b = page.getByRole('button', { name: 'رتّب البرنامج' });
  await b.scrollIntoViewIfNeeded();
  const box = (await b.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(48);
  expect(box.width).toBeGreaterThanOrEqual(48);
  expect(await b.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(13);
  await page.screenshot({ path: `screens/${test.info().project.name}--stabilize-tasks.png` });
});
