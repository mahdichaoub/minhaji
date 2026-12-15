import { expect, test, type Page } from '@playwright/test';

// Step 3: the design file «Nour» (#gallery) checked at each of the 3 phone sizes (one project per size),
// and the screen pictures for Mahdi, saved in screens/ (uploaded by GitHub Actions as "screen-pictures").

const CARDS = ['card-colours', 'card-fonts', 'card-icons', 'card-buttons', 'card-counter', 'card-list'];

async function open(page: Page, look: 'light' | 'night' = 'light') {
  await page.clock.setFixedTime(new Date(2026, 11, 14, 11, 0)); // a Monday late morning: the day look
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: look === 'night' ? 'dark' : 'light' });
  await page.goto('/#gallery');
  await expect(page.locator('.deck-card.is-current [data-testid="card-colours"]')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-look', look);
  await page.evaluate(() => document.fonts.ready);
}

async function toCard(page: Page, id: string) {
  for (let i = 0; i < CARDS.length; i++) {
    if (await page.locator(`.deck-card.is-current [data-testid="${id}"]`).count()) return;
    await page.getByRole('button', { name: 'البطاقة التالية' }).click();
  }
  await expect(page.locator(`.deck-card.is-current [data-testid="${id}"]`)).toBeVisible();
}

/** Problems on what the user can see now: small taps (R04), small text (R05), low contrast (R06), cut-off (R10). */
async function audit(page: Page) {
  return page.evaluate(() => {
    const W = innerWidth, H = innerHeight;
    const hiddenUp = (el: Element | null): boolean => {
      for (let e = el; e; e = e.parentElement) {
        if (e.hasAttribute('hidden') || e.hasAttribute('inert') || e.getAttribute('aria-hidden') === 'true') return true;
        const s = getComputedStyle(e);
        if (s.display === 'none' || s.visibility === 'hidden') return true;
      }
      return false;
    };
    const onScreen = (r: DOMRect) => r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < W && r.top < H;
    const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
    const lum = ([r = 0, g = 0, b = 0]: number[]) =>
      [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
        .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i]!, 0);
    const bgOf = (el: Element): number[] | null => {
      for (let e: Element | null = el; e; e = e.parentElement) {
        const s = getComputedStyle(e);
        if (s.backgroundImage !== 'none' && !e.classList.contains('counter-orb')) return null;
        const c = rgb(s.backgroundColor);
        if (c.length >= 3 && (c.length < 4 || c[3]! >= 0.99)) return c;
      }
      return [255, 255, 255];
    };

    const small: string[] = [], tiny: string[] = [], faint: string[] = [], cut: string[] = [];
    for (const el of document.querySelectorAll('button, a[href], input, select, [role="button"]')) {
      if (hiddenUp(el)) continue;
      const r = el.getBoundingClientRect();
      if (!onScreen(r)) continue;
      const name = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30);
      if (r.width < 47.5 || r.height < 47.5) small.push(`${name} ${Math.round(r.width)}×${Math.round(r.height)}`);
      if (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1) cut.push(`button ${name}`);
    }
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      if (!el || !n.textContent?.trim() || hiddenUp(el)) continue;
      const r = el.getBoundingClientRect();
      if (!onScreen(r)) continue;
      const s = getComputedStyle(el);
      const text = n.textContent.trim().slice(0, 24);
      if (parseFloat(s.fontSize) < 12.9) tiny.push(`${text} ${s.fontSize}`);
      if (el.closest('button:disabled')) continue;
      const bg = bgOf(el);
      if (!bg) continue;
      const fg = rgb(s.color);
      const a = lum(fg), b = lum(bg);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (ratio < 4.5) faint.push(`${text} ${ratio.toFixed(2)}`);
    }
    if (document.documentElement.scrollWidth > W + 1) cut.push(`page is ${document.documentElement.scrollWidth}px wide`);
    return { small, tiny, faint, cut };
  });
}

async function shot(page: Page, name: string, project: string) {
  // CSS-size JPEG keeps the set small enough to pass on to Mahdi as one PDF.
  await page.screenshot({ path: `screens/${project}--${name}.jpg`, type: 'jpeg', quality: 80, scale: 'css' });
}

for (const look of ['light', 'night'] as const) {
  test(`every card of the design file passes R04, R05, R06 and R10 (${look})`, async ({ page }, info) => {
    await open(page, look);
    for (const id of CARDS) {
      await toCard(page, id);
      const r = await audit(page);
      expect(r.small, `${id}: taps under 48`).toEqual([]);
      expect(r.tiny, `${id}: text under 13 px`).toEqual([]);
      expect(r.faint, `${id}: contrast under 4.5`).toEqual([]);
      expect(r.cut, `${id}: cut off`).toEqual([]);
      if (look === 'light' || ['card-colours', 'card-counter'].includes(id)) await shot(page, `${look}-${id}`, info.project.name);
    }
  });
}

test('R01: the 5 fonts load from the app itself', async ({ page }) => {
  const outside: string[] = [];
  page.on('request', (r) => { if (new URL(r.url()).hostname !== 'localhost') outside.push(r.url()); });
  await open(page);
  const loaded = await page.evaluate(async () => {
    const out: Record<string, number> = {};
    for (const fam of ['Amiri', 'Amiri Quran', 'IBM Plex Sans Arabic', 'Reem Kufi', 'Oswald'])
      out[fam] = (await document.fonts.load(`16px "${fam}"`, fam === 'Oswald' ? '0123' : 'بسم')).length;
    return out;
  });
  for (const [fam, n] of Object.entries(loaded)) expect(n, fam).toBeGreaterThan(0);
  expect(outside).toEqual([]);
});

test('D-S17-1: the tab bar sits under the page, covers no text, and passes the checks', async ({ page }, info) => {
  await open(page);
  const bar = page.getByRole('navigation', { name: 'الأقسام' });
  await expect(bar).toBeVisible();
  await expect(page.getByRole('button', { name: 'القائمة', exact: true })).toHaveCount(0);
  const bb = (await bar.boundingBox())!;
  const vp = page.viewportSize()!;
  expect(Math.abs(bb.y + bb.height - vp.height)).toBeLessThanOrEqual(1);
  const main = (await page.locator('main.page-body').boundingBox())!;
  expect(main.y + main.height).toBeLessThanOrEqual(bb.y + 1);
  for (const b of await bar.getByRole('button').all()) {
    const r = (await b.boundingBox())!;
    expect(r.width).toBeGreaterThanOrEqual(48);
    expect(r.height).toBeGreaterThanOrEqual(48);
  }
  const r = await audit(page);
  expect(r.small).toEqual([]);
  expect(r.tiny).toEqual([]);
  expect(r.faint).toEqual([]);
  await shot(page, 'light-tab-bar', info.project.name);
});

test('R14: back closes the sheet first, then the «الأقسام» sheet of a full view, and stays in the app', async ({ page }, info) => {
  await open(page);
  await toCard(page, 'card-buttons');
  await page.getByTestId('open-sheet').click();
  await expect(page.getByTestId('sheet')).toBeVisible();
  await shot(page, 'light-sheet-open', info.project.name);
  await page.evaluate(() => history.back());
  await expect(page.getByTestId('sheet')).toHaveCount(0);
  await expect(page).toHaveURL(/#gallery$/);

  await page.getByTestId('open-view').click();
  const view = page.getByTestId('full-view');
  await expect(view).toBeVisible();
  await view.getByRole('button', { name: 'الأقسام' }).click();
  await expect(view.getByTestId('sheet')).toBeVisible();
  await shot(page, 'light-sections-sheet', info.project.name);
  await page.evaluate(() => history.back());
  await expect(view.getByTestId('sheet')).toHaveCount(0);
  await expect(view).toBeVisible();
  await page.evaluate(() => history.back());
  await expect(page.getByTestId('full-view')).toHaveCount(0);
  await expect(page.getByTestId('app')).toBeVisible();

  // closing with ✕ leaves no extra back step behind
  await page.getByTestId('open-sheet').click();
  await page.getByTestId('sheet').getByRole('button', { name: 'إغلاق' }).click();
  await expect(page.getByTestId('sheet')).toHaveCount(0);
  await page.waitForTimeout(300);
  await expect(page).toHaveURL(/#gallery$/);
});

test('R17: with reduced motion nothing moves; R16: dark mode gives the night look', async ({ page }) => {
  await open(page, 'night');
  const t = await page.locator('.deck-card').first().evaluate((e) => getComputedStyle(e).transitionDuration);
  expect(t.split(',').every((d) => parseFloat(d) === 0)).toBe(true);
});

test('the counter counts every quick tap', async ({ page }) => {
  await open(page);
  await toCard(page, 'card-counter');
  const orb = page.getByRole('button', { name: /عدّاد التجربة/ });
  for (let i = 0; i < 25; i++) await orb.tap();
  await expect(orb).toHaveAttribute('aria-label', /25 من 33/);
});
