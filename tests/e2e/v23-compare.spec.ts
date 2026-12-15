import { readFileSync } from 'node:fs';
import { test, type Page } from '@playwright/test';

// A look check, not a rule test: v23 (reference/v23, served as it is) and this build, the same screens at the
// same phone size and time, as pictures side by side for Mahdi (15 Dec 2026: "No change not similar v23 at all").
// It never fails on a difference; every step is tried and the screen is photographed whatever happens.

const AT = new Date(2026, 11, 15, 13, 30); // Tuesday, the Dhuhr period, day look
const REF = 'reference/v23/';

async function shot(page: Page, name: string) {
  await page.waitForTimeout(700);
  await page.screenshot({ path: `screens/compare--${name}.jpg`, type: 'jpeg', quality: 78, scale: 'css' });
}
async function tryDo(what: () => Promise<unknown>) {
  try { await what(); } catch { /* the picture still shows where it stopped */ }
}

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-412x915', 'one phone size is enough for the side-by-side');
  test.setTimeout(180_000);
  await page.clock.setFixedTime(AT);
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
});

test('v23 screens', async ({ page }) => {
  await page.route('**/v23/**', (route) => {
    const file = new URL(route.request().url()).pathname.split('/').pop() || 'index.html';
    const type = file.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8';
    return route.fulfill({ body: readFileSync(REF + file), contentType: type });
  });
  await page.goto('/v23/index.html');
  await page.waitForTimeout(2500);
  await tryDo(() => page.evaluate(() => document.fonts.ready));
  const tab = (v: string) => page.locator(`nav.nav [data-v="${v}"]`).first().click({ timeout: 4000 });
  await shot(page, 'v23-1-home');
  await tryDo(() => tab('lib'));
  await shot(page, 'v23-6-library');
  await tryDo(() => page.locator('.navfab').first().click({ timeout: 4000 }));
  await shot(page, 'v23-2-menu');
  await tryDo(() => page.keyboard.press('Escape'));
  await tryDo(() => page.goto('/v23/index.html'));
  await page.waitForTimeout(2000);
  await tryDo(() => tab('today'));
  await shot(page, 'v23-4-today');
  await tryDo(() => page.locator('#vToday [data-a=gstart]').first().click({ timeout: 4000 }));
  await shot(page, 'v23-3-guided');
  await tryDo(() => page.goto('/v23/index.html'));
  await page.waitForTimeout(2000);
  await tryDo(() => page.locator('[data-a=ptopen]').first().click({ timeout: 4000 }));
  await shot(page, 'v23-5-calendar');
  await tryDo(() => page.goto('/v23/index.html'));
  await page.waitForTimeout(2000);
  await tryDo(() => page.locator('[data-a=tsb]').first().click({ timeout: 4000 }));
  await shot(page, 'v23-7-tasbih');
  await tryDo(() => page.goto('/v23/index.html'));
  await page.waitForTimeout(2000);
  await tryDo(() => page.locator('[data-a=quran]').first().click({ timeout: 4000 }));
  await page.waitForTimeout(1500);
  await shot(page, 'v23-8-quran');
  await tryDo(() => page.locator('#qv [data-s="1"], #qv [data-a="qs"]').first().click({ timeout: 4000 }));
  await page.waitForTimeout(1500);
  await shot(page, 'v23-9-mushaf');
});

test('build screens', async ({ page }) => {
  const home = async () => { await page.goto('/'); await page.getByTestId('home').waitFor(); await tryDo(() => page.evaluate(() => document.fonts.ready)); };
  const bar = (name: string) => page.getByRole('navigation', { name: 'الأقسام' }).getByRole('button', { name }).click({ timeout: 4000 });
  const menuTo = async (name: string) => {
    await page.getByRole('button', { name: 'القائمة' }).first().click({ timeout: 4000 });
    await page.getByTestId('pull-menu').getByRole('button', { name }).click({ timeout: 4000 });
  };
  await home();
  await shot(page, 'app-1-home');
  await tryDo(() => bar('المكتبة'));
  await shot(page, 'app-6-library');
  await tryDo(() => page.getByRole('button', { name: 'القائمة' }).first().click({ timeout: 4000 }));
  await shot(page, 'app-2-menu');
  await home();
  await tryDo(() => page.getByRole('button', { name: 'المهام' }).first().click({ timeout: 4000 }));
  await shot(page, 'app-4-today');
  await tryDo(() => page.getByRole('button', { name: 'ابدأ الإرشاد خطوة بخطوة' }).click({ timeout: 4000 }));
  await shot(page, 'app-3-guided');
  await home();
  await tryDo(() => bar('المكتبة'));
  await tryDo(() => menuTo('التقويم وأوقات الصلاة'));
  await shot(page, 'app-5-calendar');
  await home();
  await tryDo(() => page.getByRole('button', { name: 'التسبيح', exact: true }).click({ timeout: 4000 }));
  await shot(page, 'app-7-tasbih');
  await home();
  await tryDo(() => page.getByRole('button', { name: 'المصحف', exact: true }).click({ timeout: 4000 }));
  await shot(page, 'app-8-quran');
  await tryDo(() => page.getByRole('button', { name: /ابدأ القراءة/ }).click({ timeout: 4000 }));
  await shot(page, 'app-9-mushaf');
});
