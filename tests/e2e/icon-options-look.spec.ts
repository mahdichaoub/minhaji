import { test, type Page } from '@playwright/test';
import { nextCard } from './deck';

// A look check for Mahdi, not a rule test (16 Dec 2026, "work the design to be premium"): today's Home shortcuts
// and prayer times, then the same screens with 3 possible styles laid over them. It never fails on a difference.
// Not to merge: the style he picks is then built properly in the app.

test.use({ deviceScaleFactor: 2 });

const STAR = 'polygon(50% 0%, 65.3% 13%, 85.4% 14.6%, 87% 34.7%, 100% 50%, 87% 65.3%, 85.4% 85.4%, 65.3% 87%, 50% 100%, 34.7% 87%, 14.6% 85.4%, 13% 65.3%, 0% 50%, 13% 34.7%, 14.6% 14.6%, 34.7% 13%)';

const STYLES: Record<string, string> = {
  '0-now': '',
  // A: royal gold line. Deep green tiles, thin gold frame and gold icons; gold rings on the prayer pictures and buttons.
  'A-gold-line': `
    .home-orb { background: radial-gradient(120% 90% at 30% 15%, #2a7065, #123f39 60%, #0b2925) !important; color: #f1d27a !important;
      border: 1.5px solid rgba(241,210,122,.8) !important; border-radius: 18px !important;
      box-shadow: 0 12px 22px -12px rgba(0,0,0,.7), inset 0 0 0 3px #123f39, inset 0 0 0 4px rgba(241,210,122,.35) !important; }
    .home-orb svg { filter: drop-shadow(0 0 5px rgba(241,210,122,.45)) !important; }
    .home-icons button > span:last-child { letter-spacing: .2px; }
    .pi { box-shadow: 0 0 0 1.5px #d9b45a, 0 0 0 4px rgba(217,180,90,.16) !important; }
    .pk::before { border-color: rgba(217,180,90,.55) !important; }
    .prs .pr.cur .pk::before { border-color: #e9c46a !important; }
    .pk[aria-pressed="true"]::before { background: linear-gradient(160deg, #f1d27a, #b8862b) !important; border-color: #f1d27a !important; }
    .pb { color: #c9a24c !important; }
    .pb::before { background: transparent !important; border: 1.5px solid rgba(217,180,90,.5); }
    .pph h2 { color: #c9a24c !important; }
    .pp-card { border: 1px solid rgba(217,180,90,.35) !important; }
  `,
  // B: star tiles. Each shortcut in an 8-point star (the same star as the done check), its own colours kept,
  // with a thin light star inside; the prayer pictures sit in small stars too.
  'B-star-tiles': `
    .home-orb { position: relative; border: 0 !important; border-radius: 0 !important; clip-path: ${STAR};
      width: clamp(56px, 7.4dvh, 64px) !important; height: clamp(56px, 7.4dvh, 64px) !important;
      background: radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--c1) 85%, white), var(--c2) 75%) !important; box-shadow: none !important; }
    .home-orb::after { content: ''; position: absolute; inset: 5px; clip-path: ${STAR}; background: transparent;
      box-shadow: inset 0 0 0 1.5px rgba(255,255,255,.55); border: 1.5px solid rgba(255,255,255,.5); }
    .home-orb svg { width: 50% !important; height: 50% !important; }
    .pi { border-radius: 0 !important; clip-path: ${STAR}; box-shadow: none !important; width: 32px !important; height: 32px !important; }
    .pi .sky, .pi .sky svg { width: 32px !important; height: 32px !important; }
    .pk::before { border-radius: 0 !important; clip-path: ${STAR}; border: 0 !important; background: var(--line); inset: 7px !important; }
    .pk::after { content: ''; position: absolute; inset: 9.5px; clip-path: ${STAR}; background: var(--surface); }
    .pk[aria-pressed="true"]::after { background: var(--accent); }
    .pk svg { z-index: 1; }
    .prs .pr.cur .pk::before { background: var(--gold) !important; box-shadow: none !important; }
  `,
  // C: soft 3D. Bigger glossy tiles with a light top shine and a deeper shadow; raised round buttons for prayers.
  'C-soft-3d': `
    .home-orb { position: relative; overflow: hidden; border-radius: 22px !important; border: 0 !important;
      width: clamp(56px, 7.4dvh, 64px) !important; height: clamp(56px, 7.4dvh, 64px) !important;
      background: linear-gradient(170deg, color-mix(in srgb, var(--c1) 80%, white), var(--c1) 35%, var(--c2)) !important;
      box-shadow: 0 16px 24px -12px color-mix(in srgb, var(--c2) 90%, black), 0 3px 6px -2px rgba(0,0,0,.25),
        inset 0 -4px 8px rgba(0,0,0,.18), inset 0 2px 1px rgba(255,255,255,.55) !important; }
    .home-orb::before { content: ''; position: absolute; inset: 0 0 52% 0; border-radius: 22px 22px 40% 40%;
      background: linear-gradient(180deg, rgba(255,255,255,.45), rgba(255,255,255,0)); }
    .home-orb svg { position: relative; filter: drop-shadow(0 2px 2px rgba(0,0,0,.3)) !important; }
    .pi { box-shadow: 0 4px 10px -3px rgba(0,0,0,.45), 0 0 0 2px rgba(255,255,255,.65) !important; }
    .pk::before { border: 0 !important; background: linear-gradient(180deg, var(--surface), var(--soft));
      box-shadow: 0 4px 8px -3px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.6) !important; }
    .prs .pr.cur .pk::before { box-shadow: 0 0 0 3px var(--gold), 0 6px 12px -4px rgba(0,0,0,.4) !important; }
    .pk[aria-pressed="true"]::before { background: linear-gradient(180deg, color-mix(in srgb, var(--accent) 75%, white), var(--accent)) !important; }
    .pk svg { stroke: var(--line) !important; }
    .pk[aria-pressed="true"] svg { stroke: var(--on-accent) !important; }
    .pb::before { background: linear-gradient(180deg, var(--surface), var(--soft)) !important;
      box-shadow: 0 4px 8px -3px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.6); }
  `,
};

async function open(page: Page, look: 'light' | 'night') {
  await page.clock.setFixedTime(new Date(2026, 11, 15, 13, 30));
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: look === 'night' ? 'dark' : 'light' });
  await page.goto('/');
  await page.getByTestId('home').waitFor();
  await page.evaluate(() => document.fonts.ready);
}

for (const look of ['night', 'light'] as const) {
  test(`premium icon options (${look})`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone-412x915', 'one phone size is enough for the options');
    test.setTimeout(120_000);
    await open(page, look);
    // the prayer times card, with one prayer marked done so the filled button shows too
    for (let i = 0; i < 5 && !(await page.locator('.deck-card.is-current [data-testid="card-prayers"]').count()); i++) await nextCard(page).click();
    await page.locator('.deck-card.is-current [data-testid="pr-fajr"] .pk').click().catch(() => {});
    let tag: Awaited<ReturnType<Page['addStyleTag']>> | null = null;
    for (const [name, css] of Object.entries(STYLES)) {
      if (tag) await tag.evaluate((e) => (e as Element).remove());
      tag = css ? await page.addStyleTag({ content: css }) : null;
      await page.getByTestId('home').evaluate((e) => { e.scrollTop = 0; });
      await page.waitForTimeout(250);
      await page.screenshot({ path: `screens/icons--${look}-${name}-1top.jpg`, type: 'jpeg', quality: 80, scale: 'device' });
      await page.locator('.deck-card.is-current').evaluate((e) => e.scrollIntoView({ block: 'end' }));
      await page.waitForTimeout(250);
      await page.screenshot({ path: `screens/icons--${look}-${name}-2prayers.jpg`, type: 'jpeg', quality: 80, scale: 'device' });
    }
  });
}
