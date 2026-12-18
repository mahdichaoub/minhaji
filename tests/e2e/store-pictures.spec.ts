import { expect, test, type Browser, type Page } from '@playwright/test';
import { nightByChoice } from './look';

// Google Play phone screenshots (D-PLAY-2): 1080 x 1920 (9:16, inside Play's 2:1 limit), made from the real app
// at a 360 x 640 phone drawn three times sharper. Once only, at the large phone's run, into screens/ for Mahdi.

const DAY = new Date(2026, 11, 15, 13, 30); // Tuesday, the Dhuhr period, day look
const NIGHT = new Date(2026, 11, 15, 21, 0); // the same day after Isha, night look

async function phone(browser: Browser, when: Date, look: 'light' | 'night'): Promise<Page> {
  const ctx = await browser.newContext({
    viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    locale: 'ar-MA', timezoneId: 'Africa/Casablanca', reducedMotion: 'reduce', colorScheme: look === 'night' ? 'dark' : 'light',
  });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(when);
  if (look === 'night') await nightByChoice(page);
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-look', look);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function storeShot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  const buf = await page.screenshot({ path: `screens/store--${name}.jpg`, type: 'jpeg', quality: 90, scale: 'device' });
  expect(buf.length).toBeGreaterThan(20_000);
}

const bar = (page: Page) => page.getByRole('navigation', { name: 'الأقسام' });

test('D-PLAY-2: the store screenshots, 1080 x 1920', async ({ browser }, info) => {
  test.skip(info.project.name !== 'phone-412x915', 'made once, at the large phone run');
  test.setTimeout(120_000);

  const day = await phone(browser, DAY, 'light');
  await storeShot(day, '1-home');

  await bar(day).getByRole('button', { name: 'مهامي' }).click();
  await expect(day.getByTestId('today')).toBeVisible();
  await day.getByRole('button', { name: 'عرض البطاقات' }).click();
  await day.getByRole('button', { name: 'ابدأ المهام' }).click();
  await storeShot(day, '2-today-card');

  await day.goto('/');
  await expect(day.getByTestId('home')).toBeVisible();
  await day.locator('[data-tile="quran"]').click();
  await expect(day.getByTestId('quran')).toBeVisible();
  await day.getByRole('button', { name: /ابدأ القراءة/ }).click();
  await expect(day.getByTestId('quran-page')).toHaveAttribute('data-page', '1');
  await storeShot(day, '3-quran');

  await day.goto('/');
  await expect(day.getByTestId('home')).toBeVisible();
  await day.locator('[data-tile="tasbih"]').click();
  await expect(day.getByTestId('tasbih')).toBeVisible();
  await storeShot(day, '4-tasbih');

  await day.goto('/');
  await expect(day.getByTestId('home')).toBeVisible();
  await day.locator('[data-tile="calendar"]').click();
  await expect(day.getByTestId('calendar')).toBeVisible();
  await storeShot(day, '5-calendar');
  await day.context().close();

  const night = await phone(browser, NIGHT, 'night');
  await storeShot(night, '6-home-night');
  await night.context().close();
});
