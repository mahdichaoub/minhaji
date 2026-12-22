import { expect, test, type Page } from '@playwright/test';
import type { CDPSession } from '@playwright/test';
import { nightByChoice } from './look';

// S19: v23's look part 1. The dark green patterned headers, the saffron «الآن» card, v23's floating bar on Home,
// the side rail menu that slides in from the left, and a finger swipe on a card deck (Mahdi, 15 Dec 2026:
// "the card don't switch or slide just by my fingers").

async function open(page: Page, look: 'light' | 'night' = 'light', motion: 'reduce' | 'no-preference' = 'reduce') {
  await page.clock.setFixedTime(new Date(2026, 11, 15, 13, 30)); // Tuesday, the Dhuhr period, day look
  await page.emulateMedia({ reducedMotion: motion, colorScheme: look === 'night' ? 'dark' : 'light' });
  if (look === 'night') await nightByChoice(page);
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-look', look);
  await page.evaluate(() => document.fonts.ready);
}

const bar = (page: Page) => page.getByRole('navigation', { name: 'الأقسام' });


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
    const V23_TAP: [string, number][] = [['.rmp', 40], ['.rmr', 44], ['.rmm', 36], ['.pg-tabs button', 44], ['.tl-ck', 40], ['.pledit', 30], ['.tb', 28], ['.plc .mini', 34],
      ['.plc input', 34], ['.plsp', 34], ['.plx', 32], ['.edb', 40], ['.days button', 40], ['.cr input[type="text"]', 40], ['.cr input[type="range"]', 32]];
    const V23_TEXT = '.fchip, .pledit, .plh small, .pli small, .pli em, .plc label, .plempty';
    const v23Tap = (el: Element) => V23_TAP.find(([q]) => el.matches(q))?.[1] ?? 48;
    const small: string[] = [], tiny: string[] = [], faint: string[] = [], cut: string[] = [];
    for (const el of document.querySelectorAll('button, a[href], input, select, [role="button"]')) {
      if (hiddenUp(el)) continue;
      const r = el.getBoundingClientRect();
      if (!onScreen(r)) continue;
      const name = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30);
      // Mahdi, 15 Dec 2026 22:59: "Just copy v23 as it is". The remaining-tasks card keeps v23's own row sizes
      // (.rmp 40 px, .rmr 44 px, .rmm 36 px, lines 3361–3369), so its rows are checked against those, not 48 px.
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
  test(`${look}: Home has v23's green header, saffron «الآن» card and floating bar`, async ({ page }, info) => {
    await open(page, look);
    const hero = page.locator('.home-hero');
    await expect(hero).toBeVisible();
    expect(await hero.evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('radial-gradient');
    expect(await page.getByTestId('now-card').evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('linear-gradient');
    const home = bar(page).getByRole('button', { name: 'الرئيسية' });
    await expect(home).toHaveAttribute('aria-current', 'page');
    expect(await home.evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('linear-gradient');
    await expect(bar(page).getByRole('button')).toHaveCount(5);
    expectClean(await audit(page), `home ${look}`);
    await shot(page, `v23-${look}-home`, info.project.name);
  });

  test(`${look}: a page has the green header, and the menu opens as v23's side rail`, async ({ page }, info) => {
    await open(page, look);
    await bar(page).getByRole('button', { name: 'المكتبة' }).click();
    const head = page.locator('.page-head').first();
    expect(await head.evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('radial-gradient');
    expectClean(await audit(page), `library ${look}`);
    await shot(page, `v23-${look}-library`, info.project.name);

    await page.getByRole('button', { name: 'القائمة' }).click();
    const menu = page.getByTestId('pull-menu');
    await expect(menu).toBeVisible();
    const rail = menu.locator('.menu-panel');
    const box = (await rail.boundingBox())!;
    expect(box.width).toBeLessThan(120);
    expect(box.x).toBeLessThan(20);
    await expect(menu.getByRole('button', { name: 'المكتبة' })).toHaveAttribute('aria-current', 'page');
    // v23's rail: the five main pages, the same as the Home bar, then the gear (D-EASY-1)
    await expect(menu.getByRole('button')).toHaveCount(6);
    for (const name of ['الرئيسية', 'مهامي', 'المكتبة', 'تقدّمي', 'برنامجي', 'الإعدادات'])
      await expect(menu.getByRole('button', { name })).toBeVisible();
    expectClean(await audit(page), `menu ${look}`);
    await shot(page, `v23-${look}-menu`, info.project.name);
    // as v23: a tap anywhere else closes it
    await page.locator('.page-head .page-title').first().click();
    await expect(menu).toBeHidden();
  });
}

test('the menu slides in from the left edge with motion on, and opens from an edge swipe', async ({ page }) => {
  await open(page, 'light', 'no-preference');
  await bar(page).getByRole('button', { name: 'برنامجي' }).click();
  await expect(page.locator('.pg-slot')).toHaveCount(1);
  await page.mouse.move(4, 300);
  await page.mouse.down();
  await page.mouse.move(40, 300, { steps: 4 });
  await page.mouse.move(90, 300, { steps: 4 });
  await page.mouse.up();
  const rail = page.getByTestId('pull-menu').locator('.menu-panel');
  await expect(rail).toBeVisible();
  expect(await rail.evaluate((e) => getComputedStyle(e).animationName)).toBe('menu-in');
  // reduced motion stops it (R17)
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await rail.evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
});

// A finger drag made of real touch events: press, move in small steps, lift.
async function fingerDrag(cdp: CDPSession, x: number, y: number, dx: number) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= 15; i += 1) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: Math.round(x + (dx * i) / 15), y }] });
    await new Promise((r) => setTimeout(r, 16));
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

test('a finger swipe on a Home card moves the deck to the next card', async ({ page }) => {
  await open(page);
  const track = page.locator('.home-deck .deck-track');
  const dots = page.locator('.home-deck [data-testid="deck-dots"]');
  await track.scrollIntoViewIfNeeded();
  await expect(dots).toHaveAttribute('aria-label', /البطاقة 1 من/);
  const b = (await page.locator('.home-deck .deck-card.is-current .card').first().boundingBox())!;
  const x = Math.round(b.x + b.width / 2), y = Math.round(b.y + Math.min(b.height / 2, 120));
  const cdp = await page.context().newCDPSession(page);
  // The deck runs right to left, so one of the two directions leads to the next card.
  const before = await track.evaluate((e) => e.scrollLeft);
  await fingerDrag(cdp, x, y, Math.round(b.width * 0.6));
  await page.waitForTimeout(700);
  if (/البطاقة 1 من/.test((await dots.getAttribute('aria-label')) ?? '')) {
    await fingerDrag(cdp, x, y, -Math.round(b.width * 0.6));
    await page.waitForTimeout(700);
  }
  const after = await track.evaluate((e) => e.scrollLeft);
  await expect(dots, `the deck did not move with the finger (scrollLeft ${before} → ${after})`)
    .toHaveAttribute('aria-label', /البطاقة 2 من/);
});

test('the finger drag moves a plain sideways box (control for the swipe test)', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    const box = document.createElement('div');
    box.id = 'ctl';
    box.dir = 'ltr';
    box.style.cssText = 'position:fixed;left:0;top:100px;width:300px;height:200px;overflow-x:auto;z-index:99;background:white';
    box.innerHTML = '<div style="width:1200px;height:200px"></div>';
    document.body.appendChild(box);
  });
  const cdp = await page.context().newCDPSession(page);
  await fingerDrag(cdp, 250, 200, -200);
  await page.waitForTimeout(300);
  const moved = await page.evaluate(() => document.getElementById('ctl')!.scrollLeft);
  expect(moved, 'a finger drag did not scroll a plain box').toBeGreaterThan(0);
});
