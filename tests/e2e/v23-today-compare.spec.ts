import { readFileSync } from 'node:fs';
import { test, type Page } from '@playwright/test';

// A look check, not a rule test: v23 (reference/v23, served as it is) and this build on Home and «المهام» at the
// same phone size, at rest and half way through each move, for Mahdi (15 Dec 2026: "please do it as v23 even the
// design and the transition"). It never fails on a difference.

const AT = new Date(2026, 11, 15, 13, 30);
const REF = 'reference/v23/';

async function shot(page: Page, name: string, wait = 0, full = false) {
  if (wait) await page.waitForTimeout(wait);
  await page.screenshot({ path: `screens/today--${name}.jpg`, type: 'jpeg', quality: 78, scale: 'css', fullPage: full });
}
async function tryDo(what: () => Promise<unknown>) {
  try { await what(); } catch { /* the picture still shows where it stopped */ }
}
async function holdAt(page: Page, ms: number) {
  await tryDo(() => page.evaluate((t) => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = t; } }, ms));
}
async function release(page: Page) {
  await tryDo(() => page.evaluate(() => { for (const a of document.getAnimations()) a.play(); }));
  await page.waitForTimeout(1300);
}

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-412x915', 'one phone size is enough for the side-by-side');
  test.setTimeout(180_000);
  await page.clock.setFixedTime(AT);
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
});

test('v23 today', async ({ page }) => {
  await page.route('**/v23/**', (route) => {
    const file = new URL(route.request().url()).pathname.split('/').pop() || 'index.html';
    const type = file.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8';
    return route.fulfill({ body: readFileSync(REF + file), contentType: type });
  });
  const home = async () => { await tryDo(() => page.goto('/v23/index.html')); await page.waitForTimeout(2500); await tryDo(() => page.evaluate(() => document.fonts.ready)); };
  const tab = (v: string) => page.locator(`nav.nav [data-v="${v}"]`).first().click({ timeout: 4000 });
  await home();
  await shot(page, 'v23-01-home');
  await shot(page, 'v23-02-home-full', 0, true);
  await tryDo(() => tab('today'));
  await page.waitForTimeout(1500);
  await shot(page, 'v23-03-tasks');
  await shot(page, 'v23-04-tasks-full', 0, true);
  await tryDo(() => page.locator('#tvt').click({ timeout: 4000 }));
  await page.waitForTimeout(1500);
  await shot(page, 'v23-05-cards');
  await tryDo(() => page.locator('#list').focus());
  await tryDo(() => page.keyboard.press('ArrowLeft'));
  await holdAt(page, 220);
  await shot(page, 'v23-06-card-roll');
  await release(page);
  await shot(page, 'v23-07-card-2');
  await tryDo(() => page.locator('[data-a="gstart"]').first().click({ timeout: 4000 }));
  await page.waitForTimeout(1500);
  await shot(page, 'v23-08-guided');
  await tryDo(() => page.locator('#list .bigc:visible, #list .dok:visible').first().click({ timeout: 4000 }));
  await holdAt(page, 200);
  await shot(page, 'v23-09-done-glow');
  await release(page);
  await shot(page, 'v23-10-after-done');
});

test('build today', async ({ page }) => {
  const home = async () => { await page.goto('/'); await page.getByTestId('home').waitFor(); await tryDo(() => page.evaluate(() => document.fonts.ready)); await page.waitForTimeout(1500); };
  await home();
  await shot(page, 'app-01-home');
  await shot(page, 'app-02-home-full', 0, true);
  await tryDo(() => page.getByRole('button', { name: 'المهام' }).first().click({ timeout: 4000 }));
  await page.waitForTimeout(1500);
  await tryDo(() => page.getByRole('button', { name: 'عرض القائمة' }).click({ timeout: 4000 }));
  await page.waitForTimeout(800);
  await shot(page, 'app-03-tasks');
  await shot(page, 'app-04-tasks-full', 0, true);
  await tryDo(() => page.getByRole('button', { name: 'عرض البطاقات' }).click({ timeout: 4000 }));
  await page.waitForTimeout(1500);
  await shot(page, 'app-05-cards');
  await tryDo(() => page.getByRole('slider', { name: /^البطاقة \d+ من \d+$/ }).first().press('ArrowLeft'));
  await holdAt(page, 220);
  await shot(page, 'app-06-card-roll');
  await release(page);
  await shot(page, 'app-07-card-2');
  await tryDo(() => page.getByRole('button', { name: 'ابدأ الإرشاد خطوة بخطوة' }).click({ timeout: 4000 }));
  await page.waitForTimeout(1500);
  await shot(page, 'app-08-guided');
  await tryDo(() => page.locator('.deck-card.is-current .tc-do .btn').first().click({ timeout: 4000 }));
  await holdAt(page, 200);
  await shot(page, 'app-09-done-glow');
  await release(page);
  await shot(page, 'app-10-after-done');
});
