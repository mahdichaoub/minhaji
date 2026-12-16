import type { Page } from '@playwright/test';

/**
 * «تلقائي» follows the clock alone (v23 wantTheme, D-LOOK-2), so a test that wants the night look at a daytime
 * hour picks «ليلي دائماً», as the user would in «برنامجي» › «المظهر». It is saved once per tab, before the app
 * starts, on top of whatever the test seeded; a later choice in the app or a reload keeps the user's own choice.
 */
export async function nightByChoice(page: Page) {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e.look-set')) return;
    sessionStorage.setItem('e2e.look-set', '1');
    const KEY = 'manhaji.settings.v1';
    let value: Record<string, unknown> = {};
    try {
      const old = JSON.parse(localStorage.getItem(KEY) ?? 'null');
      if (old && typeof old === 'object' && old.value && typeof old.value === 'object') value = old.value;
    } catch {
      /* a broken record is replaced */
    }
    localStorage.setItem(KEY, JSON.stringify({ schemaVersion: 1, savedAt: new Date().toISOString(), value: { ...value, look: 'night' } }));
  });
}
