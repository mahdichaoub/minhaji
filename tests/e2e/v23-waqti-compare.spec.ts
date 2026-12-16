import { readFileSync } from 'node:fs';
import { test, type Page } from '@playwright/test';

// A look check, not a rule test: v23 (reference/v23, served as it is) and this build for «وقتي» (my day, the 6
// parts, the plan minute by minute, a split piece, the whole day), same phone size, for Mahdi. It never fails on a
// difference. Not to merge.

const AT = new Date(2026, 11, 15, 14, 30);
const REF = 'reference/v23/';

async function shot(page: Page, name: string, wait = 0) {
  if (wait) await page.waitForTimeout(wait);
  await page.screenshot({ path: `screens/waqti--${name}.jpg`, type: 'jpeg', quality: 78, scale: 'css' });
}
async function tryDo(what: () => Promise<unknown>) {
  try { await what(); } catch { /* the picture still shows where it stopped */ }
}
async function into(page: Page, css: string) {
  await tryDo(() => page.locator(css).first().evaluate((e) => e.scrollIntoView({ block: 'start' })));
}

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-412x915', 'one phone size is enough for the side-by-side');
  test.setTimeout(180_000);
  await page.clock.setFixedTime(AT);
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
});

test('v23 waqti', async ({ page }) => {
  await page.route('**/v23/**', (route) => {
    const file = new URL(route.request().url()).pathname.split('/').pop() || 'index.html';
    const type = file.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8';
    return route.fulfill({ body: readFileSync(REF + file), contentType: type });
  });
  await tryDo(() => page.goto('/v23/index.html'));
  await page.waitForTimeout(2500);
  await tryDo(() => page.evaluate(() => document.fonts.ready));
  await tryDo(() => page.locator('nav.nav [data-v="set"]').first().click({ timeout: 4000 }));
  await page.waitForTimeout(1200);
  await tryDo(() => page.locator('#stabs [data-k="time"]').click({ timeout: 4000 }));
  await shot(page, 'v23-1-day', 900);
  await into(page, '#set input[type="range"]');
  await shot(page, 'v23-2-parts', 500);
  await into(page, '#set .pled');
  await shot(page, 'v23-3-plan', 500);
  await tryDo(() => page.locator('#set [aria-label^="قسّم "]').first().click({ timeout: 4000 }));
  await shot(page, 'v23-4-split', 300);
  await tryDo(() => page.locator('#set details.plfull summary').click({ timeout: 4000 }));
  await into(page, '#set details.plfull');
  await shot(page, 'v23-5-whole-day', 500);
});

test('app waqti', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await page.getByRole('navigation', { name: 'الأقسام' }).getByRole('button', { name: 'برنامجي' }).click();
  await page.getByRole('tab', { name: 'وقتي' }).click();
  await shot(page, 'app-1-day', 900);
  await into(page, '[data-testid="pg-parts"] input[type="range"]');
  await shot(page, 'app-2-parts', 500);
  await into(page, '[data-testid="pg-plan"]');
  await shot(page, 'app-3-plan', 500);
  await tryDo(() => page.getByTestId('pg-plan').getByRole('button', { name: /^قسّم / }).first().click({ timeout: 4000 }));
  await shot(page, 'app-4-split', 300);
  await tryDo(() => page.locator('details.plfull summary').click({ timeout: 4000 }));
  await into(page, 'details.plfull');
  await shot(page, 'app-5-whole-day', 500);
});
