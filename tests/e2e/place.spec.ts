import { expect, test, type Page } from '@playwright/test';

// Prayer times by location (D-LOC-1): the one-time question, the times moving to where the phone is, and the switch
// in «برنامجي». The browser stands in for the phone: it grants location and says it is in Agadir. Pictures on the 3
// phone sizes for Mahdi.

const AGADIR = { latitude: 30.4278, longitude: -9.5981 };
const shot = (page: Page, name: string, project: string) =>
  page.screenshot({ path: `screens/${project}--${name}.jpg`, type: 'jpeg', quality: 85, scale: 'css' });

async function open(page: Page, where: 'ask' | 'city', at = new Date(2026, 11, 16, 12, 30)) {
  await page.context().grantPermissions(['geolocation']);
  await page.context().setGeolocation(AGADIR);
  await page.clock.setFixedTime(at);
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
  // as on the phone app's first opening: nobody has chosen yet (once per tab, so the app's own choice then stays)
  await page.addInitScript((w) => {
    if (sessionStorage.getItem('e2e.where-set')) return;
    sessionStorage.setItem('e2e.where-set', '1');
    localStorage.setItem('manhaji.settings.v1', JSON.stringify({ schemaVersion: 1, savedAt: new Date().toISOString(), value: { city: 'marrakech', where: w } }));
  }, where);
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** D-LOC-2: the question never covers the first page; it comes once you open another page (here «تقدّمي»). */
async function enter(page: Page) {
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.getByTestId('place-ask')).toHaveCount(0);
  await page.getByRole('navigation', { name: 'الأقسام' }).getByRole('button', { name: 'تقدّمي' }).click();
}
/** Back to Home from the pull-out menu. */
async function backHome(page: Page) {
  await page.getByRole('button', { name: 'القائمة' }).click();
  await page.getByTestId('pull-menu').getByRole('button', { name: 'الرئيسية' }).click();
  await expect(page.getByTestId('home')).toBeVisible();
}

test('asked once: «استعمل موقعي» moves the times to Agadir and says so', async ({ page }, info) => {
  await open(page, 'ask');
  await expect(page.locator('.home-city')).toHaveText('مراكش');
  const fajrBefore = await page.getByTestId('home').textContent();
  await shot(page, 'place-first-page-free', info.project.name);
  await enter(page);
  const ask = page.getByTestId('place-ask');
  await expect(ask).toBeVisible();
  for (const b of await ask.getByRole('button').all()) {
    const box = (await b.boundingBox())!;
    expect(box.height, 'tap at least 48 px').toBeGreaterThanOrEqual(48);
  }
  await shot(page, 'place-ask', info.project.name);

  await ask.getByRole('button', { name: 'استعمل موقعي' }).click();
  await expect(ask).toBeHidden();
  const toast = page.getByTestId('place-toast');
  await expect(toast).toContainText('أوقات الصلاة الآن حسب موقعك: أكادير');
  await backHome(page);
  await expect(page.locator('.home-city')).toHaveText('أكادير · حسب موقعك');
  await expect(page.getByTestId('home-byloc')).toBeVisible();
  // the city and «حسب موقعك» show whole on the smallest phone
  expect(await page.locator('.home-city').evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  expect(await page.getByTestId('home').textContent()).not.toBe(fajrBefore);
  await shot(page, 'place-home-agadir', info.project.name);

  // the choice stays: reopening asks nothing and keeps Agadir
  await page.reload();
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.locator('.home-city')).toHaveText('أكادير · حسب موقعك');
  await enter(page);
  await expect(page.getByTestId('place-ask')).toHaveCount(0);
});

test('«برنامجي»: the switch «حسب موقعي تلقائياً» finds the place and locks the city list', async ({ page }, info) => {
  await open(page, 'city');
  await expect(page.getByTestId('place-ask')).toHaveCount(0);
  await page.getByRole('navigation', { name: 'الأقسام' }).getByRole('button', { name: 'برنامجي' }).click();
  await page.getByRole('tab', { name: 'الصلاة والتنبيهات' }).click();
  const card = page.getByTestId('pg-city');
  await expect(card).toBeVisible();
  await shot(page, 'place-switch-off', info.project.name);
  const sw = card.getByRole('switch', { name: 'حسب موقعي تلقائياً' });
  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  await expect(card.getByTestId('pg-where')).toHaveText('أكادير');
  await expect(card.getByRole('combobox')).toBeDisabled();
  // the whole card still fits on the smallest phone
  const box = (await card.boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height + 1);
  await shot(page, 'place-switch-on', info.project.name);
});

// D-EDGE-1 (Mahdi's picture, 17 Dec 2026 22:21): with the longest header (a Thursday in December, «حسب موقعك»)
// at night with every task done, the bell, the done ring and the whole «الآن» card stay inside the screen.
test('the longest Home header keeps the bell and the done ring on screen', async ({ page }, info) => {
  await open(page, 'ask', new Date(2026, 11, 17, 22, 21));
  await enter(page);
  await page.getByTestId('place-ask').getByRole('button', { name: 'استعمل موقعي' }).click();
  await expect(page.getByTestId('place-ask')).toBeHidden();
  await backHome(page);
  await expect(page.getByTestId('home-byloc')).toBeVisible();
  await expect(page.getByTestId('place-toast')).toBeHidden({ timeout: 10_000 });
  const W = page.viewportSize()!.width;
  const hero = page.locator('.home-hero');
  expect(await hero.evaluate((e) => e.scrollWidth <= e.clientWidth + 1), 'header wider than the screen').toBe(true);
  for (const [what, loc] of [
    ['bell', page.locator('.home-bell button').first()],
    ['place pin', page.locator('.home-pin')],
    ['«الآن» card', page.getByTestId('now-card')],
    ['done ring', page.locator('.now-ring')],
  ] as const) {
    const b = (await loc.boundingBox())!;
    expect(b.x, `${what} past the left edge`).toBeGreaterThanOrEqual(-1);
    expect(b.x + b.width, `${what} past the right edge`).toBeLessThanOrEqual(W + 1);
  }
  await shot(page, 'home-edge-thursday', info.project.name);
});
