import { readFileSync } from 'node:fs';
import { test, type Page } from '@playwright/test';
import { nextCard } from './deck';

// A look check, not a rule test: v23 (reference/v23, served as it is) and this build for item 1 (adhan bells and
// the alerts settings), same phone size, for Mahdi. It never fails on a difference.

const AT = new Date(2026, 11, 15, 13, 30);
const REF = 'reference/v23/';

async function shot(page: Page, name: string, wait = 0, full = false) {
  if (wait) await page.waitForTimeout(wait);
  await page.screenshot({ path: `screens/adhan--${name}.jpg`, type: 'jpeg', quality: 78, scale: 'css', fullPage: full });
}
async function tryDo(what: () => Promise<unknown>) {
  try { await what(); } catch { /* the picture still shows where it stopped */ }
}

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-412x915', 'one phone size is enough for the side-by-side');
  test.setTimeout(180_000);
  await page.clock.setFixedTime(AT);
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
});

test('v23 adhan', async ({ page }) => {
  await page.route('**/v23/**', (route) => {
    const file = new URL(route.request().url()).pathname.split('/').pop() || 'index.html';
    const type = file.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8';
    return route.fulfill({ body: readFileSync(REF + file), contentType: type });
  });
  await tryDo(() => page.goto('/v23/index.html'));
  await page.waitForTimeout(2500);
  await tryDo(() => page.evaluate(() => document.fonts.ready));
  // v23's prayer panel is the second card of Home's deck: bring it in, as a swipe would.
  await tryDo(() => page.evaluate(() => document.getElementById('ppBox')?.scrollIntoView({ inline: 'center', block: 'center' })));
  await shot(page, 'v23-01-prayers', 400);
  await tryDo(() => page.locator('#ppBox [data-a="adhp"][data-k="asr"]').click({ timeout: 4000 }));
  await shot(page, 'v23-02-asr-off', 600);
  await tryDo(() => page.locator('nav.nav [data-v="set"]').first().click({ timeout: 4000 }));
  await page.waitForTimeout(1500);
  await tryDo(() => page.getByText('تنبيه عند الأذان').first().scrollIntoViewIfNeeded({ timeout: 4000 }));
  await shot(page, 'v23-03-settings', 400);
});

test('app adhan', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  for (let i = 0; i < 5; i++) {
    if (await page.locator('.deck-card.is-current [data-testid="card-prayers"]').count()) break;
    await nextCard(page).click();
  }
  await page.waitForTimeout(800);
  await page.locator('.home-deck').evaluate((e) => e.scrollIntoView({ block: 'end' }));
  await shot(page, 'app-01-prayers', 400);
  await tryDo(() => page.getByRole('button', { name: 'تنبيه أذان العصر' }).click({ timeout: 4000 }));
  await shot(page, 'app-02-asr-off', 600);
  await page.getByRole('navigation', { name: 'الأقسام' }).getByRole('button', { name: 'برنامجي' }).click();
  await page.getByRole('tab', { name: 'الصلاة والتنبيهات' }).click();
  for (let i = 0; i < 3; i++) await nextCard(page).click();
  await shot(page, 'app-03-settings', 900);
});
