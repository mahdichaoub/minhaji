import { expect, test, type Page } from '@playwright/test';
import { asPhone } from './as-phone';

// S35 step 12 (D-EASY-12): the goal of the easy settings, counted: from Home, each common change takes 3 taps or fewer.
// Every tap is a real one on the page, counted by the page itself; scrolling is not a tap.

const TUE = new Date(2026, 11, 15, 14, 30);
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('manhaji.settings.v1')!).value);
const btn = (page: Page, name: string | RegExp) => page.getByTestId('settings').getByRole('button', { name, exact: typeof name === 'string' });
const sw = (page: Page, name: string) => page.getByTestId('settings').getByRole('switch', { name, exact: true });
const go = async (page: Page, part?: string) => { await page.getByTestId('home-gear').click(); if (part) await page.getByTestId(`st-go-${part}`).click(); };

const CHANGES: [string, number, (page: Page) => Promise<void>, (page: Page) => Promise<void>][] = [
  ['one prayer\'s adhan off', 2, async (p) => { await go(p); await sw(p, 'أذان الفجر').click(); }, async (p) => { expect((await saved(p)).rem.ap.fajr).toBe(false); }],
  ['every adhan off', 2, async (p) => { await go(p); await sw(p, 'تنبيه عند الأذان').click(); }, async (p) => { expect((await saved(p)).rem.adhan).toBe(false); }],
  ['hear an adhan voice', 2, async (p) => { await go(p); await btn(p, 'اسمع عاقب عزيز').click(); }, async (p) => { await expect(btn(p, 'أوقف عاقب عزيز')).toBeVisible(); }],
  ['the reminders\' sound', 3, async (p) => { await go(p, 'reminders'); await btn(p, 'اهتزاز فقط').click(); }, async (p) => { expect((await saved(p)).rem.sound).toBe(false); }],
  ['one kind of reminder off', 3, async (p) => { await go(p, 'reminders'); await sw(p, 'ذكر الساعة').click(); }, async (p) => { expect((await saved(p)).alerts.hour).toBe(false); }],
  ['reminders at night', 3, async (p) => { await go(p, 'reminders'); await sw(p, 'لا تذكيرات ليلاً').click(); }, async (p) => { expect((await saved(p)).alerts.quiet).toBe(false); }],
  ['a phone setting fixed', 3, async (p) => { await go(p, 'phone'); await btn(p, 'أصلح: البطارية بلا قيود').click(); },
    async (p) => { expect(await p.evaluate(() => (window as unknown as { phoneCalls: string[] }).phoneCalls)).toContain('Adhan.openBatterySetting'); }],
  ['the hijri day', 3, async (p) => { await go(p, 'place'); await btn(p, 'يوم بعد').click(); }, async (p) => { expect((await saved(p)).hoff).toBe(0); }],
  ['night look', 3, async (p) => { await go(p, 'look'); await btn(p, 'ليلي دائماً').click(); }, async (p) => { await expect(p.locator('html')).toHaveAttribute('data-look', 'night'); }],
];

for (const [name, most, change, check] of CHANGES) {
  test(`${name}: ${most} taps from Home`, async ({ page }) => {
    await asPhone(page, { location: true, allowed: true });
    await page.addInitScript(() => {
      localStorage.setItem('manhaji.settings.v1', JSON.stringify({ schemaVersion: 1, savedAt: '2026-12-15T10:00:00.000Z', value: { city: 'marrakech', where: 'city' } }));
      const w = window as unknown as { taps: number };
      w.taps = 0;
      addEventListener('click', () => { w.taps++; }, true);
    });
    await page.clock.setFixedTime(TUE);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await change(page);
    await check(page);
    expect(await page.evaluate(() => (window as unknown as { taps: number }).taps)).toBe(most);
    expect(most).toBeLessThanOrEqual(3);
  });
}

test('the city: its list is 2 taps from Home', async ({ page }) => {
  await page.clock.setFixedTime(TUE);
  await page.goto('/');
  await go(page, 'place');
  await expect(page.getByRole('combobox', { name: 'المدينة' })).toBeInViewport();
});
