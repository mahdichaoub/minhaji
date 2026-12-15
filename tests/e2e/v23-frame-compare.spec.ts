import { readFileSync } from 'node:fs';
import { test, type Page } from '@playwright/test';

// A look check, not a rule test: v23 (reference/v23, served as it is) and this build doing the same moves at the
// same phone size, photographed half way through each move and at rest, for Mahdi (15 Dec 2026: "The drop down
// menu the swipe and other effect do everything"). It never fails on a difference.

const AT = new Date(2026, 11, 15, 13, 30);
const REF = 'reference/v23/';

async function shot(page: Page, name: string, wait = 0) {
  if (wait) await page.waitForTimeout(wait);
  await page.screenshot({ path: `screens/frame--${name}.jpg`, type: 'jpeg', quality: 78, scale: 'css' });
}
async function tryDo(what: () => Promise<unknown>) {
  try { await what(); } catch { /* the picture still shows where it stopped */ }
}
async function holdAt(page: Page, ms: number) {
  await tryDo(() => page.evaluate((t) => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = t; } }, ms));
}
async function release(page: Page) {
  await tryDo(() => page.evaluate(() => { for (const a of document.getAnimations()) a.play(); }));
  await page.waitForTimeout(1200);
}

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-412x915', 'one phone size is enough for the side-by-side');
  test.setTimeout(180_000);
  await page.clock.setFixedTime(AT);
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
});

test('v23 moves', async ({ page }) => {
  await page.route('**/v23/**', (route) => {
    const file = new URL(route.request().url()).pathname.split('/').pop() || 'index.html';
    const type = file.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8';
    return route.fulfill({ body: readFileSync(REF + file), contentType: type });
  });
  const home = async () => { await tryDo(() => page.goto('/v23/index.html')); await page.waitForTimeout(2500); await tryDo(() => page.evaluate(() => document.fonts.ready)); };
  const tab = (v: string) => page.locator(`nav.nav [data-v="${v}"]`).first().click({ timeout: 4000 });
  await home();
  await tryDo(() => tab('lib'));
  await holdAt(page, 300);
  await shot(page, 'v23-1-wheel');
  await release(page);
  await shot(page, 'v23-2-tab');
  await tryDo(() => page.locator('.navfab').first().click({ timeout: 4000 }));
  await holdAt(page, 200);
  await shot(page, 'v23-3-menu-moving');
  await release(page);
  await shot(page, 'v23-4-menu');
  await page.waitForTimeout(6500);
  await shot(page, 'v23-5-menu-after-6s');
  const rail = async (v: string) => {
    await tryDo(() => page.locator('.navfab').first().click({ timeout: 4000 }));
    await page.waitForTimeout(700);
    await tryDo(() => tab(v));
  };
  await rail('dash');
  await page.waitForTimeout(1200);
  await shot(page, 'v23-6-progress');
  await rail('set');
  await page.waitForTimeout(1200);
  await shot(page, 'v23-7-programme');
  await home();
  await tryDo(() => page.locator('[data-a=tsb]').first().click({ timeout: 4000 }));
  await holdAt(page, 220);
  await shot(page, 'v23-8-open');
  await home();
  await tryDo(() => page.locator('[data-a=ptopen]').first().click({ timeout: 4000 }));
  await holdAt(page, 250);
  await shot(page, 'v23-9-calendar-open');
});

test('build moves', async ({ page }) => {
  const home = async () => { await page.goto('/'); await page.getByTestId('home').waitFor(); await tryDo(() => page.evaluate(() => document.fonts.ready)); };
  const bar = (name: string) => page.getByRole('navigation', { name: 'الأقسام' }).first().getByRole('button', { name }).click({ timeout: 4000 });
  await home();
  await tryDo(() => bar('المكتبة'));
  await holdAt(page, 300);
  await shot(page, 'app-1-wheel');
  await release(page);
  await shot(page, 'app-2-tab');
  await tryDo(() => page.getByRole('button', { name: 'القائمة' }).first().click({ timeout: 4000 }));
  await holdAt(page, 200);
  await shot(page, 'app-3-menu-moving');
  await release(page);
  await shot(page, 'app-4-menu');
  await page.waitForTimeout(6500);
  await shot(page, 'app-5-menu-after-6s');
  const rail = async (name: string) => {
    await tryDo(() => page.getByRole('button', { name: 'القائمة' }).first().click({ timeout: 4000 }));
    await page.waitForTimeout(600);
    await tryDo(() => page.getByTestId('pull-menu').getByRole('button', { name }).click({ timeout: 4000 }));
    await page.waitForTimeout(1200);
  };
  await rail('تقدّمي');
  await shot(page, 'app-6-progress');
  await rail('برنامجي');
  await shot(page, 'app-7-programme');
  await home();
  await tryDo(() => page.getByRole('button', { name: 'التسبيح', exact: true }).click({ timeout: 4000 }));
  await holdAt(page, 220);
  await shot(page, 'app-8-open');
  await home();
  await tryDo(() => page.getByRole('button', { name: 'التقويم', exact: true }).click({ timeout: 4000 }));
  await holdAt(page, 250);
  await shot(page, 'app-9-calendar-open');
});
