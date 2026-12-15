import { readFileSync } from 'node:fs';
import { test, type Page } from '@playwright/test';

// The v23 half of the virtual-phone self-test (tests/phone/selftest.sh plays the same moves on the test app on an
// Android emulator). v23 (reference/v23, served as it is) at the emulator's size, 412 css px wide. A look check
// for Claude's side-by-side: it never fails on a difference.

const AT = new Date(2026, 11, 15, 13, 30);
const REF = 'reference/v23/';
let n = 0;

async function shot(page: Page, name: string, wait = 600) {
  await page.waitForTimeout(wait);
  n += 1;
  await page.screenshot({ path: `screens/phone-v23--${String(n).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 75, scale: 'css' });
}
async function tryDo(what: () => Promise<unknown>) {
  try { await what(); } catch { /* the picture still shows where it stopped */ }
}

test('v23 plays the phone self-test moves', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-412x915', 'the emulator is 412 css px wide');
  test.setTimeout(180_000);
  await page.clock.setFixedTime(AT);
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
  await page.route('**/v23/**', (route) => {
    const file = new URL(route.request().url()).pathname.split('/').pop() || 'index.html';
    const type = file.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8';
    return route.fulfill({ body: readFileSync(REF + file), contentType: type });
  });
  await tryDo(() => page.goto('/v23/index.html'));
  await page.waitForTimeout(2500);
  await tryDo(() => page.evaluate(() => document.fonts.ready));
  await shot(page, 'home');

  // the side pull tab opens v23's rail
  await tryDo(() => page.locator('.navfab').first().click({ timeout: 4000 }));
  await shot(page, 'menu-open');
  await tryDo(() => page.mouse.click(300, 450));

  // the tasks page and a task's sheet with «تمّ بحمد الله»
  await tryDo(() => page.locator('nav.nav [data-v="today"]').first().click({ timeout: 4000 }));
  await shot(page, 'tasks-list', 1200);
  await tryDo(() => page.locator('[data-a="sheet"]').first().click({ timeout: 4000 }));
  await shot(page, 'task-sheet', 900);
  await tryDo(() => page.locator('[data-a="shdone"]').first().click({ timeout: 4000 }));
  await shot(page, 'task-marked', 900);

  // the Quran: hold a verse (v23 sets the bookmark this way), then the bookmark button
  await tryDo(() => page.locator('[data-a="quran"]').first().click({ timeout: 4000 }));
  await shot(page, 'quran-page', 2500);
  const verse = page.locator('#qBody .ay').nth(2);
  await tryDo(async () => {
    const b = await verse.boundingBox({ timeout: 4000 });
    if (!b) return;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(1200);
    await shot(page, 'quran-verse-holding', 0);
    await page.mouse.up();
  });
  await shot(page, 'quran-verse-held', 1500);
  await tryDo(() => page.locator('#qMk').click({ timeout: 4000 }));
  await shot(page, 'quran-bookmarked', 900);
});
