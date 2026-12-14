import { expect, test } from '@playwright/test';

// Step 0 smoke test: the built app opens right-to-left with no script errors,
// at each of the 3 phone sizes (one Playwright project per size).
test('app opens right-to-left with no errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/');
  await expect(page.getByTestId('app')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  expect(errors).toEqual([]);
});

test('no request leaves the phone (offline-first)', async ({ page }) => {
  const outside: string[] = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (u.hostname !== 'localhost') outside.push(r.url()); });
  await page.goto('/');
  await expect(page.getByTestId('app')).toBeVisible();
  expect(outside).toEqual([]);
});
