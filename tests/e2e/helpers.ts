import { expect, type Page } from '@playwright/test';

export interface OpenOptions {
  /** Local Marrakech date, YYYY-MM-DD. Default: Thursday 14 Jan 2027 (8 Sha'ban 1448). */
  date?: string;
  /** Local time HH:MM. Default 10:30 (Fajr period, an hour-dhikr slot is open). */
  time?: string;
  /** Stored data to put in localStorage under manhaj.v1 before the app starts. */
  state?: Record<string, unknown>;
  /** Fake the Claude coach (window.claude.use('sample')) with this reply. */
  coach?: string;
}

export const DAY = {
  sunBeforeMonday: '2027-01-10',
  monday: '2027-01-11',
  tuesday: '2027-01-12',
  thursday: '2027-01-14',
  friday: '2027-01-15',
  whiteDaySaturday: '2027-01-23', // 15 Sha'ban 1448
  ramadanSunday: '2027-02-14', // 7 Ramadan 1448
  ramadanMonday: '2027-02-15', // 8 Ramadan 1448
} as const;

export function dayBefore(date: string): string {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export async function openApp(page: Page, o: OpenOptions = {}): Promise<string[]> {
  const date = o.date ?? DAY.thursday;
  const time = o.time ?? '10:30';
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // Offline-first: the app must work without Google Fonts.
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.clock.setFixedTime(new Date(`${date}T${time}:00`));
  await page.addInitScript(
    ([state, coach]) => {
      if (state) localStorage.setItem('manhaj.v1', JSON.stringify(state));
      if (coach != null) {
        const sample = async (_p: string, opt?: { onText?: (x: { text: string }) => void }) => {
          opt?.onText?.({ text: coach });
          return { text: coach };
        };
        (window as unknown as { claude: unknown }).claude = {
          use: async (n: string) => (n === 'sample' ? sample : null),
        };
      }
    },
    [o.state ?? null, o.coach ?? null] as const,
  );
  await page.goto('/');
  await expect(page.locator('#cityH')).not.toHaveText('—');
  return errors;
}

const body = (page: Page) => page.locator('body');

/** Go to a main page the way a user does: Home bar, or the pull-out menu elsewhere. */
export async function goTo(page: Page, v: 'home' | 'today' | 'lib' | 'dash' | 'set') {
  const cls = (await body(page).getAttribute('class')) ?? '';
  if (/\bnavmin\b/.test(cls) && !/\bnavopen\b/.test(cls)) await page.locator('#navFab').click();
  await page.locator(`.nav button[data-v="${v}"]`).click();
  await expect(page.locator(`.page[data-v="${v}"]`)).toHaveAttribute('aria-hidden', 'false');
}

/** Index of the card nearest the centre of a horizontal deck (same rule as the app). */
export function deckIndex(page: Page, sel: string) {
  return page.evaluate((s) => {
    const d = document.querySelector(s);
    if (!d || !d.children.length) return -1;
    const dr = d.getBoundingClientRect();
    const cx = dr.left + dr.width / 2;
    let bi = 0;
    let bd = 1e9;
    [...d.children].forEach((c, i) => {
      const r = c.getBoundingClientRect();
      const dd = Math.abs(r.left + r.width / 2 - cx);
      if (dd < bd) { bd = dd; bi = i; }
    });
    return bi;
  }, sel);
}
