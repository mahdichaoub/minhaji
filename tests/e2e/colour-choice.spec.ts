import { test, type Page } from '@playwright/test';

// A picture check, not a rule test (never to merge): the same five screens in today's v23 green and saffron and in
// the earlier teal and amber (S17 tokens, before PR 24), for Mahdi to choose (15 Dec 2026: "before give me screen
// shot to shoose"). The teal set is laid over the page's colour variables only for the picture.

const TEAL: Record<string, string> = {
  '--bg': '#f6f7f4', '--surface': '#ffffff', '--soft': '#eef3f1', '--ink': '#10302d', '--mute': '#5b6f6b',
  '--accent': '#0f6b5f', '--on-accent': '#ffffff', '--gold': '#f5a93a', '--gold-ink': '#a35f0a', '--on-gold': '#10302d',
  '--danger': '#c0392b', '--line': '#dfe7e4', '--scrim': 'rgba(10, 40, 38, 0.45)', '--shadow': '0 3px 10px rgba(16, 48, 45, 0.07)',
  '--head': '#0e3533', '--head-hi': '#134542', '--head-lo': '#0a2826', '--head-card': '#134542', '--head-ink': '#eef5f3',
  '--head-mute': '#b9d3ce', '--head-gold': '#ffc65c', '--head-line': '#2a5c57', '--head-mint': '#7fd6c6',
  '--gold-hi': '#ffc65c', '--gold-lo': '#f5a93a', '--head-ok': '#7fd6c6',
};

async function shot(page: Page, set: string, name: string) {
  await page.waitForTimeout(900);
  await page.screenshot({ path: `screens/colours--${name}-${set}.jpg`, type: 'jpeg', quality: 80, scale: 'css' });
}
async function tryDo(what: () => Promise<unknown>) {
  try { await what(); } catch { /* the picture still shows where it stopped */ }
}

for (const set of ['green', 'teal'] as const) {
  test(`five screens in ${set}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone-412x915', 'one phone size is enough');
    test.setTimeout(120_000);
    await page.clock.setFixedTime(new Date(2026, 11, 15, 13, 30));
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
    if (set === 'teal') {
      await page.addInitScript((vars: Record<string, string>) => {
        const put = () => {
          const s = document.documentElement.style;
          for (const [k, v] of Object.entries(vars)) if (s.getPropertyValue(k) !== v) s.setProperty(k, v);
        };
        new MutationObserver(put).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
        put();
      }, TEAL);
    }
    await page.goto('/');
    await page.getByTestId('home').waitFor();
    await tryDo(() => page.evaluate(() => document.fonts.ready));
    await shot(page, set, '1-home');
    await page.getByRole('button', { name: 'المهام' }).first().click();
    await page.getByTestId('today').waitFor();
    await tryDo(() => page.getByRole('button', { name: 'عرض القائمة' }).click({ timeout: 3000 }));
    await shot(page, set, '2-today-list');
    await tryDo(() => page.getByRole('button', { name: 'القائمة', exact: true }).click({ timeout: 3000 }));
    await shot(page, set, '5-menu');
    await tryDo(() => page.keyboard.press('Escape'));
    await page.waitForTimeout(600);
    await tryDo(() => page.getByRole('button', { name: 'ابدأ الإرشاد خطوة بخطوة' }).click({ timeout: 3000 }));
    await shot(page, set, '3-guided');
    await page.goto('/');
    await page.getByTestId('home').waitFor();
    await tryDo(() => page.getByRole('button', { name: 'التسبيح', exact: true }).click({ timeout: 3000 }));
    await shot(page, set, '4-tasbih');
  });
}
