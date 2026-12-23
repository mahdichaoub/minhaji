import { expect, test, type Page } from '@playwright/test';
import { nextCard } from './deck';
import { nightByChoice } from './look';

// Step 4: Home checked at each of the 3 phone sizes (one project per size), day and night,
// with screen pictures for Mahdi in screens/ (uploaded and printed by GitHub Actions).

/** The deck's cards; the acts of the time now stand above it (D-HOME-3). */
const CARDS = ['card-prayers', 'card-quran', 'card-hadith', 'card-dua'];

async function open(page: Page, look: 'light' | 'night' = 'light') {
  await page.clock.setFixedTime(new Date(2026, 11, 15, 13, 30)); // Tuesday, the Dhuhr period, day look
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: look === 'night' ? 'dark' : 'light' });
  if (look === 'night') await nightByChoice(page);
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-look', look);
  await page.evaluate(() => document.fonts.ready);
}

async function toCard(page: Page, id: string) {
  for (let i = 0; i < CARDS.length; i++) {
    if (await page.locator(`.deck-card.is-current [data-testid="${id}"]`).count()) break;
    await nextCard(page).click();
  }
  await expect(page.locator(`.deck-card.is-current [data-testid="${id}"]`)).toBeVisible();
  await page.locator('.home-deck').evaluate((e) => e.scrollIntoView({ block: 'end' }));
}

/**
 * Problems on what the user can see now: small taps (R04), small text (R05), low contrast (R06), cut-off (R10).
 * Home scrolls down (R15), so a part that a scrolling box hides can be scrolled to and is not "cut";
 * what goes past the screen's sides, or is clipped by a box that cannot scroll, is.
 */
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
    const inside = (r: DOMRect, b: DOMRect) => r.left >= b.left - 1 && r.right <= b.right + 1 && r.top >= b.top - 1 && r.bottom <= b.bottom + 1;
    const scrolledAway = (el: Element, r: DOMRect): boolean => {
      for (let e = el.parentElement; e; e = e.parentElement) {
        const s = getComputedStyle(e);
        if (/(auto|scroll)/.test(s.overflowY + s.overflowX) && !inside(r, e.getBoundingClientRect())) return true;
      }
      return false;
    };
    // a colour-mix() background is reported as color(srgb r g b) with 0–1 values: scale those to 0–255
    const rgb = (c: string) => { const n = (c.match(/[\d.]+/g) ?? []).map(Number); return c.startsWith('color(') ? n.map((v, i) => (i < 3 ? v * 255 : v)) : n; };
    const lum = ([r = 0, g = 0, b = 0]: number[]) =>
      [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
        .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i]!, 0);
    const bgOf = (el: Element): number[] | null => {
      for (let e: Element | null = el; e; e = e.parentElement) {
        const s = getComputedStyle(e);
        if (s.backgroundImage !== 'none') return null;
        const c = rgb(s.backgroundColor);
        if (c.length >= 3 && (c.length < 4 || c[3]! >= 0.99)) return c;
      }
      return [255, 255, 255];
    };

    // Mahdi, 15 Dec 2026 22:59: "Just copy v23 as it is". The «وقتي» tab, the day plan and the settings tabs keep
    // v23's own sizes (reference/v23/index.html 318, 572, 617, 627–629, 771, 778–781, 3415–3441), so they are checked
    // against those, not 48 px and 13 px. The split button's white on green is v23's own (3430).
    const V23_TAP: [string, number][] = [['.pg-tabs button', 44], ['.tl-ck', 40], ['.pledit', 30], ['.tb', 28], ['.plc .mini', 34],
      ['.plc input', 34], ['.plsp', 34], ['.plx', 32], ['.edb', 40], ['.days button', 40], ['.cr input[type="text"]', 40], ['.cr input[type="range"]', 32]];
    const V23_TEXT = '.fchip, .pledit, .plh small, .pli small, .pli em, .plc label, .plempty';
    const v23Tap = (el: Element) => V23_TAP.find(([q]) => el.matches(q))?.[1] ?? 48;
    const small: string[] = [], tiny: string[] = [], faint: string[] = [], cut: string[] = [];
    for (const el of document.querySelectorAll('button, a[href], input, select, [role="button"]')) {
      if (hiddenUp(el)) continue;
      const r = el.getBoundingClientRect();
      if (!onScreen(r)) continue;
      const name = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30);
      const need = v23Tap(el);
      if (need < 48 ? r.height < need - 0.5 : r.width < 47.5 || r.height < 47.5) small.push(`${name} ${Math.round(r.width)}×${Math.round(r.height)}${need < 48 ? ` (v23 ${need})` : ''}`);
      if ((r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1) && !scrolledAway(el, r)) cut.push(`button ${name}`);
    }
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      if (!el || !n.textContent?.trim() || hiddenUp(el)) continue;
      const r = el.getBoundingClientRect();
      if (!onScreen(r)) continue;
      const s = getComputedStyle(el);
      const text = n.textContent.trim().slice(0, 24);
      if (parseFloat(s.fontSize) < (el.matches(V23_TEXT) ? 11.9 : 12.9)) tiny.push(`${text} ${s.fontSize}`);
      if (el.closest('button:disabled')) continue;
      const bg = bgOf(el);
      if (!bg) continue;
      const fg = rgb(s.color);
      const a = lum(fg), b = lum(bg);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (ratio < 4.5 && !el.closest('.plsp')) faint.push(`${text} ${ratio.toFixed(2)}`);
      if (s.overflow === 'hidden' && el.scrollWidth > el.clientWidth + 1) cut.push(`text ${text}`);
    }
    if (document.documentElement.scrollWidth > W + 1) cut.push(`page is ${document.documentElement.scrollWidth}px wide`);
    return { small, tiny, faint, cut };
  });
}

async function shot(page: Page, name: string, project: string) {
  await page.screenshot({ path: `screens/${project}--${name}.jpg`, type: 'jpeg', quality: 80, scale: 'css' });
}

function expectClean(r: Awaited<ReturnType<typeof audit>>, where: string) {
  expect(r.small, `${where}: taps under 48`).toEqual([]);
  expect(r.tiny, `${where}: text under 13 px`).toEqual([]);
  expect(r.faint, `${where}: contrast under 4.5`).toEqual([]);
  expect(r.cut, `${where}: cut off`).toEqual([]);
}

for (const look of ['light', 'night'] as const) {
  test(`Home and each day card pass R04, R05, R06 and R10 (${look})`, async ({ page }, info) => {
    await open(page, look);
    // R12: the first view shows the «الآن» card with a real act, not an empty space
    await expect(page.getByTestId('now-card').getByRole('heading', { level: 2 })).not.toHaveText('');
    // and Home opens at its top: the greeting is in view, not scrolled away by the deck
    expect(await page.getByTestId('home').evaluate((e) => e.scrollTop)).toBe(0);
    await expect(page.getByText('السلام عليكم ورحمة الله')).toBeInViewport();
    expectClean(await audit(page), 'home top');
    await shot(page, `home-${look}-top`, info.project.name);
    // D-HOME-3: the acts of the time now and the earlier line, closed and open; nothing scrolls inside the card
    const acts = page.getByTestId('card-remaining');
    await acts.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await expect(acts.locator('.rmr')).toHaveCount(3);
    expect(await acts.evaluate((e) => e.scrollHeight - e.clientHeight), 'the acts card scrolls inside').toBeLessThanOrEqual(1);
    expectClean(await audit(page), 'acts');
    await shot(page, `home-${look}-card-remaining`, info.project.name);
    const line = page.getByTestId('home-earlier');
    await line.getByRole('button').click();
    await line.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await expect(page.getByTestId('rem-fajr')).toBeInViewport({ ratio: 1 });
    expectClean(await audit(page), 'earlier times');
    await shot(page, `home-${look}-earlier`, info.project.name);
    for (const id of CARDS) {
      await toCard(page, id);
      expectClean(await audit(page), id);
      // R10: each card's buttons show whole, without scrolling inside the card
      const hiddenButtons = await page.locator(`.deck-card.is-current [data-testid="${id}"]`).evaluate((card) => {
        const c = card.getBoundingClientRect();
        return [...card.querySelectorAll('button')].filter((b) => {
          const r = b.getBoundingClientRect();
          return r.top < c.top - 1 || r.bottom > c.bottom + 1;
        }).map((b) => b.textContent);
      });
      expect(hiddenButtons, `${id}: buttons hidden inside the card`).toEqual([]);
      if (look === 'light' || id === 'card-dua') await shot(page, `home-${look}-${id}`, info.project.name);
    }
  });
}

test('R15: Home scrolls down only; nothing makes the page wider than the phone', async ({ page }) => {
  await open(page);
  const w = await page.evaluate(() => ({ page: document.documentElement.scrollWidth, screen: innerWidth }));
  expect(w.page).toBeLessThanOrEqual(w.screen + 1);
  const overflowX = await page.getByTestId('home').evaluate((e) => getComputedStyle(e).overflowX);
  expect(['hidden', 'auto', 'clip']).toContain(overflowX);
});

test('«تمّ» and a prayer circle are saved and still there after a reload (R03)', async ({ page }, info) => {
  await open(page);
  const card = page.getByTestId('now-card');
  const first = await card.getByRole('heading', { level: 2 }).textContent();
  await card.getByRole('button', { name: 'تمّ بحمد الله' }).click();
  await expect(card.getByRole('heading', { level: 2 })).not.toHaveText(first ?? '');
  await toCard(page, 'card-prayers');
  await page.getByRole('button', { name: 'صلاة الفجر، اضغط إذا صلّيتها' }).click();
  await expect(page.getByRole('button', { name: 'صلاة الفجر، تمّت' })).toHaveAttribute('aria-pressed', 'true');
  await shot(page, 'home-light-prayers-marked', info.project.name);
  await page.reload();
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.getByTestId('card-prayers')).toContainText('2/5');
});

test('D-HOME-3: a tick in the acts card can be taken back, and what stays is there after a reload', async ({ page }) => {
  await open(page);
  const card = page.getByTestId('card-remaining');
  const circle = card.getByRole('button', { name: /^تمّ: / }).first();
  const name = await circle.getAttribute('aria-label');
  const [done0, all] = (await card.locator('.day-count').innerText()).match(/\d+/g)!.map(Number);
  await circle.click();
  await expect(card.locator('.day-count')).toHaveText(`${done0! + 1} من ${all}`);
  await expect(circle).toHaveAttribute('aria-pressed', 'true');
  await circle.click();
  await expect(card.locator('.day-count')).toHaveText(`${done0} من ${all}`);
  await circle.click();
  await page.reload();
  await expect(card.locator('.day-count')).toHaveText(`${done0! + 1} من ${all}`);
  await expect(card.getByRole('button', { name: name!, exact: true })).toHaveCount(0);
});

for (const look of ['light', 'night'] as const) {
  test(`D-HOME-3: «تابع القراءة» goes back to the ayah in one tap (${look})`, async ({ page }, info) => {
    await page.addInitScript(() => localStorage.setItem('manhaji.quran.last', JSON.stringify({ schemaVersion: 1, savedAt: '2026-12-15T10:00:00Z', value: { pg: 12, s: 2, a: 77, n: 'البقرة', t: 1 } })));
    await open(page, look);
    const row = page.getByTestId('home-resume');
    await expect(row).toContainText('سورة البقرة · الآية 77');
    expect((await row.boundingBox())!.height, 'one row, not a card').toBeLessThan(90);
    await row.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    expectClean(await audit(page), 'resume row');
    await shot(page, `home-${look}-resume`, info.project.name);
    await row.click();
    await expect(page.locator('[data-s="2"][data-a="77"]').first()).toBeInViewport();
  });
}

test('MK1.1: Home has the bar and no menu; a page from the bar has the menu, and back returns Home', async ({ page }, info) => {
  await open(page);
  await expect(page.getByRole('button', { name: 'القائمة' })).toHaveCount(0);
  await page.getByRole('navigation', { name: 'الأقسام' }).getByRole('button', { name: 'المكتبة' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('مكتبة الأذكار');
  await expect(page.getByRole('button', { name: 'القائمة' })).toBeVisible();
  await shot(page, 'home-light-later-page', info.project.name);
  await page.evaluate(() => history.back());
  await expect(page.getByTestId('home')).toBeVisible();
});

test('S24: a bell per prayer (v23 toggleAdh): tap turns Asr off with v23’s message, kept after a reload', async ({ page }, info) => {
  await open(page);
  await toCard(page, 'card-prayers');
  const bell = page.getByRole('button', { name: 'تنبيه أذان العصر' });
  await expect(bell).toHaveAttribute('aria-pressed', 'true');
  expectClean(await audit(page), 'prayer rows with bells');
  await bell.click();
  await expect(page.getByTestId('celebrate')).toHaveText('أُوقف تنبيه أذان العصر');
  await expect(bell).toHaveAttribute('aria-pressed', 'false');
  await shot(page, 'home-light-adhan-bell-off', info.project.name);
  await page.reload();
  await expect(page.getByTestId('home')).toBeVisible();
  await toCard(page, 'card-prayers');
  await expect(page.getByRole('button', { name: 'تنبيه أذان العصر' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('button', { name: 'تنبيه أذان المغرب' })).toHaveAttribute('aria-pressed', 'true');
});

for (const look of ['light', 'night'] as const) {
  test(`D-GOLD-1: Home shortcuts and prayer times use the gold line style (${look})`, async ({ page }, info) => {
    await open(page, look);
    const tile = page.locator('.home-orb').first();
    const t = await tile.evaluate((e) => { const s = getComputedStyle(e); return { bg: s.backgroundImage, ink: s.color, edge: s.borderTopColor }; });
    expect(t.bg).toContain('radial-gradient');
    expect(t.ink).toBe('rgb(230, 209, 160)'); // gold icons (premium gold, D-PREM-1)
    expect(t.edge).toMatch(/230, 209, 160|0\.901961 0\.819608 0\.627451/); // thin gold frame (color-mix gives a color(srgb …) value)
    await toCard(page, 'card-prayers');
    const ring = await page.locator('.deck-card.is-current .pi').first().evaluate((e) => getComputedStyle(e).boxShadow);
    expect(ring).toContain('rgb(198, 166, 106)'); // champagne gold in both looks (D-PREM-1)
    const done = page.locator('.deck-card.is-current [data-testid="pr-fajr"] .pk');
    await done.click();
    await expect(done).toHaveAttribute('aria-pressed', 'true');
    const fill = await done.evaluate((e) => getComputedStyle(e, '::before').backgroundImage);
    expect(fill).toContain('linear-gradient');
    await page.screenshot({ path: `screens/gold-line--${look}--${info.project.name}.jpg`, type: 'jpeg', quality: 80 });
  });
}

// D-MINI-1 (Mahdi, 18 Dec 2026): "when I scroll to the bottom, instead of hiding the first square of salat and task,
// I need it to be seen, smaller, with just the important info". Scrolled down, a small bar stays at the top.
for (const look of ['light', 'night'] as const) {
  test(`D-MINI-1: scrolled down, Home keeps a small bar with the act now and the next adhan (${look})`, async ({ page }, info) => {
    await open(page, look);
    await expect(page.locator('.home-mini-bar')).toHaveCount(0);
    const title = (await page.getByTestId('now-card').getByRole('heading', { level: 2 }).textContent())!;
    // 18 Dec: on a tall phone Home scrolls only a little, so the bar must come as soon as the card starts to go
    const room = await page.getByTestId('home').evaluate((e) => e.scrollHeight - e.clientHeight);
    test.skip(room < 40, 'Home fits this screen whole: nothing scrolls, so no bar is needed');
    await page.getByTestId('home').evaluate((e) => e.scrollTo({ top: e.scrollHeight }));
    const bar = page.locator('.home-mini-bar');
    await expect(bar).toBeVisible();
    await expect(bar.locator('.home-mini-t')).toHaveText(title);
    await expect(bar.locator('.home-mini-s')).toContainText('الأذان');
    const W = page.viewportSize()!.width;
    const b = (await bar.boundingBox())!;
    expect(b.y, 'bar at the very top').toBeLessThanOrEqual(1);
    expect(b.x).toBeGreaterThanOrEqual(-1);
    expect(b.x + b.width).toBeLessThanOrEqual(W + 1);
    expect(b.height, 'a small bar, not the whole card').toBeLessThan(110);
    expectClean(await audit(page), `small bar (${look})`);
    await shot(page, `home-mini-${look}`, info.project.name);
    if (look === 'light') {
      await bar.getByRole('button', { name: 'تمّ بحمد الله' }).click();
      await expect(bar.locator('.home-mini-t')).not.toHaveText(title);
      // back to the top: the big card is there again and the bar goes
      await page.getByTestId('home').evaluate((e) => e.scrollTo({ top: 0 }));
      await expect(page.locator('.home-mini-bar')).toHaveCount(0);
    }
  });
}
