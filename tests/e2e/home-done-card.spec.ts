import { expect, test, type Page } from '@playwright/test';

// Home's «الآن» card when every task of the time is done (Mahdi's phone picture, 16 Dec 2026 12:04): the text stayed
// dark brown on a card that turns dark at night, so it could not be read. The done card now takes the page's own
// colours, so its title, lines, pills and tick stay readable in the day look and the night look.

const NOW = new Date(2026, 11, 16, 11, 0); // Wednesday, the Fajr-and-morning time, before Dhuhr (12:33)
/** Every task of 16 Dec's Fajr-and-morning time, done (the ids and counts of src/content/schedule.json that day). */
const FAJR_DONE = {
  wudu: true, fs: true, ff: true, fmj: true, 'ba_fajr.0': true, 'ba_fajr.1': 10, 'ba_fajr.2': true, 'ba_fajr.3': true,
  'ba_fajr.4': 99, 'ba_fajr.5': true, 'ba_fajr.6': 3, 'ba_fajr.7': true, fqd: 3, 'adhk_m.0': true, 'adhk_m.1': 3,
  'adhk_m.2': true, 'adhk_m.3': true, 'adhk_m.4': true, 'adhk_m.5': 3, 'adhk_m.6': true, 'adhk_m.7': true, 'adhk_m.8': 3,
  'adhk_m.9': 3, 'adhk_m.10': 100, 'adhk_m.11': 10, 'adhk_m.12': 100, 'adhk_m.13': 10, wird_m: true, duha: true,
};

async function open(page: Page, look: 'light' | 'night') {
  await page.addInitScript(
    ({ marks, night }) => {
      const rec = (value: unknown) => JSON.stringify({ schemaVersion: 1, savedAt: '2026-12-16T10:00:00.000Z', value });
      localStorage.setItem('manhaji.day.2026-12-16', rec(marks));
      // the night look at 11:00 is the user's own choice «ليلي دائماً», as a phone's dark mode no longer gives it by day
      if (night) localStorage.setItem('manhaji.settings.v1', rec({ look: 'night' }));
    },
    { marks: FAJR_DONE, night: look === 'night' },
  );
  await page.clock.setFixedTime(NOW);
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: look === 'night' ? 'dark' : 'light' });
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-look', look);
  await page.evaluate(() => document.fonts.ready);
}

/** Contrast of each text part of the card against the card's own ground (the page's --surface inside it). */
async function contrasts(page: Page) {
  return page.getByTestId('now-card').evaluate((card) => {
    const probe = document.createElement('span');
    card.appendChild(probe);
    const rgbOf = (css: string) => { probe.style.color = css; const c = getComputedStyle(probe).color; const n = (c.match(/[\d.]+/g) ?? []).map(Number); return c.startsWith('color(') ? n.slice(0, 3).map((v) => v * 255) : n.slice(0, 3); };
    const lum = ([r = 0, g = 0, b = 0]: number[]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
      .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i]!, 0);
    const ratio = (a: number[], b: number[]) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number]; return (x + 0.05) / (y + 0.05); };
    const ground = rgbOf('var(--surface)');
    const out: Record<string, number> = {};
    for (const q of ['.now-k', '.now-t', '.now-s', '.now-next', '.pbtn.gh']) {
      const el = card.querySelector(q);
      if (el) out[q] = Math.round(ratio(rgbOf(getComputedStyle(el).color), ground) * 10) / 10;
    }
    const main = card.querySelector('.pbtn:not(.gh)');
    if (main) out['.pbtn'] = Math.round(ratio(rgbOf(getComputedStyle(main).color), rgbOf(getComputedStyle(main).backgroundColor)) * 10) / 10;
    probe.remove();
    return out;
  });
}

for (const look of ['light', 'night'] as const) {
  test(`${look}: the «الآن» card with every task done reads clearly`, async ({ page }, info) => {
    await open(page, look);
    const card = page.getByTestId('now-card');
    await expect(card).toHaveClass(/all-done/);
    await expect(card.locator('.now-t')).toContainText('أتممت مهام');
    const c = await contrasts(page);
    expect(Object.keys(c).length, JSON.stringify(c)).toBeGreaterThanOrEqual(4);
    for (const [part, r] of Object.entries(c)) expect(r, `${look} ${part}: contrast ${r}`).toBeGreaterThanOrEqual(4.5);
    await card.screenshot({ path: `screens/${info.project.name}--home-done-card-${look}.jpg`, type: 'jpeg', quality: 85 });
    await page.screenshot({ path: `screens/${info.project.name}--home-done-${look}.jpg`, type: 'jpeg', quality: 80, scale: 'css' });
  });
}
