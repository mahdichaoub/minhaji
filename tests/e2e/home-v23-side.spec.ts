import { readFileSync, writeFileSync } from 'node:fs';
import { test, type Page } from '@playwright/test';

// S27 review: Home side by side with v23 (Mahdi, 15 Dec 21:16, his phone picture at 21:15: "this page is not as
// in v23 ... the icons, the effects, work on the UX and UI"). v23 (reference/v23, served as it is) and the app at
// the same size and the same times, every Home card, the top and the bottom, and what each page says, for the
// review agent. A look check: it never fails on a difference.

const REF = 'reference/v23/';
const TIMES: [string, Date][] = [['night', new Date(2026, 11, 15, 21, 15)], ['day', new Date(2026, 11, 15, 13, 30)]];

async function shot(page: Page, name: string, full = false) {
  await page.waitForTimeout(500);
  await page.screenshot({ path: `screens/home-side--${name}.jpg`, type: 'jpeg', quality: 72, scale: 'css', fullPage: full });
}
async function tryDo(what: () => Promise<unknown>) {
  try { await what(); } catch { /* the picture still shows where it stopped */ }
}
async function serveV23(page: Page) {
  await page.route('**/v23/**', (route) => {
    const file = new URL(route.request().url()).pathname.split('/').pop() || 'index.html';
    const type = file.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8';
    return route.fulfill({ body: readFileSync(REF + file), contentType: type });
  });
}

/** Every card of a sideways deck: scroll it card by card and take each. */
async function cards(page: Page, deck: string, name: string) {
  const count = await page.locator(deck).evaluate((d) => d.children.length).catch(() => 0);
  for (let i = 0; i < Math.min(count, 8); i += 1) {
    await tryDo(() => page.locator(deck).evaluate((d, k) => {
      const c = d.children[k] as HTMLElement | undefined;
      if (c) d.scrollTo({ left: c.offsetLeft - (d.clientWidth - c.offsetWidth) / 2, behavior: 'instant' as ScrollBehavior });
    }, i));
    await shot(page, `${name}-card${i + 1}`);
  }
  return count;
}

/** What the page says, its look, and the size and colour of the main parts, for the review notes. */
async function notes(page: Page, root: string) {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel) as HTMLElement | null;
    const parts = el ? Array.from(el.querySelectorAll('button, h1, h2, h3, img, svg, [class*="card"], .dc')).slice(0, 120) : [];
    return {
      theme: document.documentElement.getAttribute('data-theme') ?? document.documentElement.getAttribute('data-look'),
      text: (el?.innerText ?? '').slice(0, 4000),
      parts: parts.map((p) => {
        const s = getComputedStyle(p);
        const r = p.getBoundingClientRect();
        return {
          tag: p.tagName.toLowerCase(), cls: (p.getAttribute('class') ?? '').slice(0, 60),
          label: (p.getAttribute('aria-label') ?? (p as HTMLElement).innerText ?? '').trim().slice(0, 40),
          box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
          bg: s.backgroundColor, bgi: s.backgroundImage.slice(0, 80), color: s.color, radius: s.borderRadius,
        };
      }),
    };
  }, root);
}

for (const [when, at] of TIMES) {
  test(`v23 Home at ${when}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone-412x915', 'one phone size is enough for the side by side');
    test.setTimeout(120_000);
    await page.clock.setFixedTime(at);
    await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
    await serveV23(page);
    await tryDo(() => page.goto('/v23/index.html'));
    await page.waitForTimeout(3000);
    await tryDo(() => page.evaluate(() => document.fonts.ready));
    await shot(page, `${when}-v23-top`);
    await shot(page, `${when}-v23-full`, true);
    const n = await cards(page, '#hdeck', `${when}-v23`);
    writeFileSync(`screens/home-side--${when}-v23.json`, JSON.stringify({ cards: n, ...(await notes(page, '#vHome')) }, null, 1));
    // the look button and the menu
    await tryDo(() => page.locator('#vHome [data-a="look"], #vHome .lsky').first().click({ timeout: 3000 }));
    await shot(page, `${when}-v23-look-pressed`);
    await tryDo(() => page.locator('.navfab').first().click({ timeout: 3000 }));
    await shot(page, `${when}-v23-menu`);
  });

  test(`the app's Home at ${when}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone-412x915', 'one phone size is enough for the side by side');
    test.setTimeout(120_000);
    await page.clock.setFixedTime(at);
    await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
    await tryDo(() => page.goto('/'));
    await tryDo(() => page.getByTestId('home').waitFor({ timeout: 15000 }));
    await page.waitForTimeout(2500);
    await tryDo(() => page.evaluate(() => document.fonts.ready));
    await shot(page, `${when}-app-top`);
    await shot(page, `${when}-app-full`, true);
    const n = await cards(page, '[data-testid="home"] .deck-track', `${when}-app`);
    writeFileSync(`screens/home-side--${when}-app.json`, JSON.stringify({ cards: n, ...(await notes(page, '[data-testid="home"]')) }, null, 1));
    await tryDo(() => page.locator('.navfab, [aria-label="القائمة"]').first().click({ timeout: 3000 }));
    await shot(page, `${when}-app-menu`);
  });
}
