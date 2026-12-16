import { expect, test } from '@playwright/test';

// D-SPLASH-1: the opening animation, at the 3 phone sizes. Automated browsers skip it unless the address
// asks for it with ?splash, so every other screen test reaches the app at once.
const TITLE = 'منهاجي الإيماني';

test('the full opening: emblem above the name, tagline, then Home with no blank frame and no error', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // The browser asks for /favicon.ico by itself after a few seconds (the app has none; not ours to judge here).
  page.on('console', (m) => { if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico')) errors.push(m.text() + ' ' + m.location().url); });
  await page.goto('/?splash');
  const splash = page.getByTestId('splash');
  await expect(splash).toBeVisible();
  // Home is drawn underneath from the first moment, so the fade goes straight into it.
  await expect(page.getByTestId('app')).toBeAttached();
  // the still moment before the fade (D-PREM-3: the tagline is in place at 1.4 s, the fade starts at 1.65 s)
  await page.locator('.splash-tagline').evaluate((e) => Promise.all(e.getAnimations().map((a) => a.finished)));
  const view = page.viewportSize()!;
  const emblem = (await splash.locator('.splash-emblem').boundingBox())!;
  const title = (await splash.getByText(TITLE).boundingBox())!;
  const tag = (await splash.getByText('تعلم • تقرب • اطمئنان').boundingBox())!;
  // A picture of the still moment, for Mahdi's report (D-SPLASH-3: the words under the name)
  await page.screenshot({ path: `screens/${info.project.name}--splash-words.jpg`, type: 'jpeg', quality: 80, scale: 'css' });
  expect(emblem.y + emblem.height).toBeLessThanOrEqual(title.y + 4);
  expect(title.y + title.height).toBeLessThanOrEqual(tag.y + 4);
  // R10: nothing cut off at any size
  for (const b of [emblem, title, tag]) {
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(view.width);
    expect(b.y + b.height).toBeLessThanOrEqual(view.height);
  }
  // the emblem, Mahdi's picture, keeps its proportions (480 × 350): never stretched
  expect(emblem.width / emblem.height).toBeCloseTo(480 / 350, 1);
  await expect(splash).toHaveCount(0, { timeout: 2500 });
  await expect(page.locator('.home-city')).toBeVisible();
  expect(errors).toEqual([]);
});

test('a tap skips straight to Home', async ({ page }) => {
  await page.goto('/?splash');
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'تخطّي البداية' }).click();
  await expect(page.getByTestId('splash')).toHaveCount(0, { timeout: 1000 });
  await expect(page.locator('.home-city')).toBeVisible();
});

test('R17: with reduced motion only the still last frame shows, briefly', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?splash');
  const splash = page.getByTestId('splash');
  await expect(splash).toHaveClass(/is-still/);
  await expect(splash.getByText(TITLE)).toBeVisible();
  const anim = await splash.locator('.splash-emblem').evaluate((e) => getComputedStyle(e).animationName);
  expect(anim).toBe('none');
  await expect(splash).toHaveCount(0, { timeout: 2000 });
});

test('a normal start of the screen tests shows no opening', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('app')).toBeVisible();
  await expect(page.getByTestId('splash')).toHaveCount(0);
});
