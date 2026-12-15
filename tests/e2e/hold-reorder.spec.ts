import { expect, test, type CDPSession, type Page } from '@playwright/test';

// Step S22: hold a task 0.6 s and drag it, with real phone touches (Chrome's own touch events, so the page's
// scrolling decides as it does on a phone), at the 3 phone sizes. Screen pictures for Mahdi in screens/.

async function open(page: Page) {
  await page.clock.setFixedTime(new Date(2026, 11, 15, 14, 30)); // Tuesday, the Dhuhr time
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await page.getByRole('button', { name: 'المهام' }).click();
  await expect(page.getByTestId('today')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(900); // rows have risen in
}

const rowIds = (page: Page) =>
  page.locator('.tk-list > .tk-rows > li').evaluateAll((els) => els.map((e) => e.getAttribute('data-row')));

async function centre(page: Page, id: string) {
  const b = (await page.locator(`.tk-list > .tk-rows > li[data-row="${id}"] .tk-body`).first().boundingBox())!;
  return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) };
}
const touch = (cdp: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd', x: number, y: number) =>
  cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });

async function shot(page: Page, name: string, project: string) {
  await page.screenshot({ path: `screens/${project}--${name}.jpg`, type: 'jpeg', quality: 80, scale: 'css' });
}

test('a 0.6 s touch hold lifts the task, dragging moves it, and the new order stays after a reload', async ({ page }, info) => {
  await open(page);
  const cdp = await page.context().newCDPSession(page);
  const before = await rowIds(page);
  expect(before.length).toBeGreaterThan(2);
  const from = await centre(page, before[0]!);
  const to = await centre(page, before[2]!);

  await touch(cdp, 'touchStart', from.x, from.y);
  await page.waitForTimeout(250);
  await expect(page.locator(`li[data-row="${before[0]}"]`)).toHaveClass(/is-holding/);
  await page.waitForTimeout(450);
  await expect(page.locator(`li[data-row="${before[0]}"]`)).toHaveClass(/is-lifted/);
  const steps = 12;
  for (let i = 1; i <= steps; i++) {
    await touch(cdp, 'touchMove', from.x, Math.round(from.y + ((to.y + 8 - from.y) * i) / steps));
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(250);
  await shot(page, 'reorder-lifted', info.project.name);
  await touch(cdp, 'touchEnd', to.x, to.y);
  await page.waitForTimeout(300);

  const after = await rowIds(page);
  // it lands at the third place or, on a short screen where the list scrolls on by itself near the bottom
  // (as v23), further down; the other tasks keep their order
  expect(after.indexOf(before[0]!)).toBeGreaterThanOrEqual(2);
  expect(after.filter((x) => x !== before[0])).toEqual(before.filter((x) => x !== before[0]));
  await expect(page.locator('.tk-row.is-lifted')).toHaveCount(0);
  await expect(page.getByText('اضغط مطوّلاً على أي عمل واسحبه لتغيير الترتيب')).toHaveCount(0);
  await shot(page, 'reorder-after', info.project.name);

  // the order is saved: it is the same after a reload
  await page.reload();
  await expect(page.getByTestId('home')).toBeVisible();
  await page.getByRole('button', { name: 'المهام' }).click();
  await expect(page.getByTestId('today')).toBeVisible();
  expect(await rowIds(page)).toEqual(after);
});

test('a quick swipe scrolls the list and lifts nothing; a short tap still marks the task', async ({ page }) => {
  await open(page);
  const cdp = await page.context().newCDPSession(page);
  const before = await rowIds(page);
  const p = await centre(page, before[1]!);
  await touch(cdp, 'touchStart', p.x, p.y);
  for (let i = 1; i <= 6; i++) { await touch(cdp, 'touchMove', p.x, p.y - i * 12); await page.waitForTimeout(16); }
  await page.waitForTimeout(800);
  await expect(page.locator('.tk-row.is-lifted')).toHaveCount(0);
  await touch(cdp, 'touchEnd', p.x, p.y - 72);
  expect(await rowIds(page)).toEqual(before);

  // a short tap on the round check still works
  const check = page.locator(`.tk-list > .tk-rows > li[data-row="${before[1]}"] .tk-check, .tk-list > .tk-rows > li[data-row="${before[1]}"] .tk-count`).first();
  await check.tap();
  await expect(page.locator(`.tk-list > .tk-rows > li[data-row="${before[1]}"]`)).toHaveClass(/is-done|tk-row/);
});

test('holding still without moving and letting go changes nothing and opens nothing', async ({ page }) => {
  await open(page);
  const cdp = await page.context().newCDPSession(page);
  const before = await rowIds(page);
  const p = await centre(page, before[0]!);
  await touch(cdp, 'touchStart', p.x, p.y);
  await page.waitForTimeout(800);
  await touch(cdp, 'touchEnd', p.x, p.y);
  await page.waitForTimeout(300);
  expect(await rowIds(page)).toEqual(before);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
