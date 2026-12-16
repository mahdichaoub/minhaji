import { expect, test, type Page } from '@playwright/test';
import { nextCard } from './deck';
import { nightByChoice } from './look';

// S20: v23's look part 2. The v23 pictures (the book and the lamp on Home, a sky for each prayer on the
// calendar), the dark beaded tasbih ring with its big press button, the cream mushaf page with medallions
// and framed surah headers, and the dark green calendar (Mahdi, 15 Dec 2026: "Bring back the v23 look too").

async function open(page: Page, look: 'light' | 'night' = 'light') {
  await page.clock.setFixedTime(new Date(2026, 11, 15, 13, 30)); // Tuesday, the Dhuhr period, day look
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: look === 'night' ? 'dark' : 'light' });
  if (look === 'night') await nightByChoice(page);
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-look', look);
  await page.evaluate(() => document.fonts.ready);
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

const greenBody = (page: Page) => page.locator('.page-body').first();

for (const look of ['light', 'night'] as const) {
  test(`${look}: Home's Quran and hadith cards show v23's book and lamp pictures`, async ({ page }, info) => {
    await open(page, look);
    const art = page.locator('.day-art');
    await expect(art.first()).toBeAttached();
    const names = await art.evaluateAll((els) => els.map((e) => e.getAttribute('data-art')));
    expect(names).toEqual(expect.arrayContaining(['book', 'lamp']));
    for (const svg of await page.locator('.day-art svg').all()) expect(await svg.locator('path, circle, ellipse, rect').count()).toBeGreaterThan(3);
    // each picture keeps its own gradient ids, so two pictures never share one
    const ids = await page.locator('.day-art [id]').evaluateAll((els) => els.map((e) => e.id));
    expect(new Set(ids).size).toBe(ids.length);
    expectClean(await audit(page), `home ${look}`);
    for (let i = 0; i < 8 && !(await page.locator('.deck-card.is-current .day-art').count()); i++) {
      await nextCard(page).click();
    }
    await page.locator('.deck-card.is-current .day-art').first().scrollIntoViewIfNeeded();
    await shot(page, `v23-${look}-home-picture`, info.project.name);
  });

  test(`${look}: the calendar is dark green with a sky picture beside each prayer`, async ({ page }, info) => {
    await open(page, look);
    // Home has no menu (MK1.1): the calendar opens from its icon on Home, as the tasbih does below.
    await page.getByRole('button', { name: 'التقويم', exact: true }).click();
    await expect(page.getByTestId('calendar')).toBeVisible();
    const skies = page.locator('.cal-sky');
    expect(await skies.count()).toBeGreaterThanOrEqual(6);
    const kinds = await skies.evaluateAll((els) => els.map((e) => e.getAttribute('data-sky')));
    expect(kinds).toEqual(expect.arrayContaining(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']));
    expect(await greenBody(page).evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('radial-gradient');
    expectClean(await audit(page), `calendar ${look}`);
    await shot(page, `v23-${look}-calendar`, info.project.name);
  });

  test(`${look}: the tasbih has v23's 33 beads that turn with each press of the big button`, async ({ page }, info) => {
    await open(page, look);
    await page.getByRole('button', { name: 'التسبيح', exact: true }).click();
    await expect(page.getByTestId('tasbih')).toBeVisible();
    await expect(page.getByTestId('tb-beads').locator('circle')).toHaveCount(33);
    expect(await greenBody(page).evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('radial-gradient');
    const turn = () => page.getByTestId('tb-beads').evaluate((e) => (e as SVGGElement).style.transform);
    const before = await turn();
    const press = page.getByTestId('tb-orb');
    await expect(press).toHaveText('اضغط');
    await press.click();
    await press.click();
    await expect(page.getByTestId('tb-count')).toHaveText('002');
    expect(await turn()).not.toBe(before);
    // nothing scrolls: the whole counter fits the phone (R12)
    expect(await page.evaluate(() => [...document.querySelectorAll('.tb')].every((e) => e.scrollHeight <= e.clientHeight + 1))).toBe(true);
    const box = (await press.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height);
    expectClean(await audit(page), `tasbih ${look}`);
    await shot(page, `v23-${look}-tasbih`, info.project.name);
  });

  test(`${look}: the mushaf page is v23's framed cream paper with medallion ayah numbers`, async ({ page }, info) => {
    await open(page, look);
    await page.getByRole('button', { name: 'المصحف', exact: true }).click();
    await expect(page.getByTestId('quran')).toBeVisible();
    await page.getByRole('button', { name: /ابدأ القراءة/ }).click();
    await expect(page.getByTestId('quran-page')).toHaveAttribute('data-page', '1');
    const paper = page.locator('.qp').first();
    expect(await paper.evaluate((e) => getComputedStyle(e).boxShadow.split('px').length)).toBeGreaterThan(8);
    expect(await page.locator('.qp-num').first().evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('data:image/svg+xml');
    expect(await page.locator('.qp-surah').first().evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('data:image/svg+xml');
    expectClean(await audit(page), `mushaf ${look}`);
    await shot(page, `v23-${look}-mushaf`, info.project.name);
  });
}
