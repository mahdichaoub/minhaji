import { expect, test, type Page } from '@playwright/test';
import { nightByChoice } from './look';

// Step 5: «ورد اليوم» checked at each of the 3 phone sizes, day and night: the list, the cards, the flip,
// guided mode and «ما لم أنجزه اليوم», with screen pictures for Mahdi in screens/.

async function open(page: Page, look: 'light' | 'night' = 'light', motion: 'reduce' | 'no-preference' = 'reduce') {
  await page.clock.setFixedTime(new Date(2026, 11, 15, 14, 30)); // Tuesday, the Dhuhr time
  await page.emulateMedia({ reducedMotion: motion, colorScheme: look === 'night' ? 'dark' : 'light' });
  if (look === 'night') await nightByChoice(page);
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-look', look);
  await page.getByRole('button', { name: 'المهام' }).click();
  await expect(page.getByTestId('today')).toBeVisible();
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


const current = (page: Page) => page.locator('.deck-card.is-current article');

/** The card the page calls current is the one in the middle of the screen, not a neighbour. */
async function expectShown(page: Page) {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const track = document.querySelector('.deck-track');
          const card = track?.querySelector('.deck-card.is-current');
          if (!track || !card) return 9999;
          const a = track.getBoundingClientRect(), b = card.getBoundingClientRect();
          return Math.round(Math.abs(b.left + b.width / 2 - (a.left + a.width / 2)));
        }),
      { message: 'the current card is in the middle of the screen', timeout: 3000 },
    )
    .toBeLessThan(4);
}

for (const look of ['light', 'night'] as const) {
  test(`«ورد اليوم»: list, cards and «ما لم أنجزه» pass R04, R05, R06 and R10 (${look})`, async ({ page }, info) => {
    await open(page, look);
    // the header stays on one line at every size: title, ▶ ابدأ, settings and menu side by side
    const head = await page.locator('.page-head').evaluate((h) => {
      const t = h.querySelector('h1')!.getBoundingClientRect();
      const tops = [...h.querySelectorAll('button')].map((b) => b.getBoundingClientRect());
      return { title: t.height, spread: Math.max(...tops.map((r) => r.top)) - Math.min(...tops.map((r) => r.top)) };
    });
    expect(head.title, 'title on one line').toBeLessThan(40);
    expect(head.spread, 'header buttons on one line').toBeLessThan(4);
    expectClean(await audit(page), 'list');
    await shot(page, `today-${look}-list`, info.project.name);

    await page.getByRole('button', { name: 'عرض البطاقات' }).click();
    await expect(page.getByTestId('card-overview')).toBeVisible();
    expectClean(await audit(page), 'cards overview');
    await shot(page, `today-${look}-cards-overview`, info.project.name);
    await page.getByRole('button', { name: 'ابدأ المهام' }).click();
    await expect(current(page)).not.toHaveAttribute('data-testid', 'card-overview');
    await expectShown(page);
    expectClean(await audit(page), 'act card');
    await shot(page, `today-${look}-card-act`, info.project.name);

    // a counted act: the counter card (33 × «سبحان الله» after Asr)
    await page.getByRole('tab', { name: /^العصر/ }).click();
    await page.locator('.tc-chip[data-to="tasb"]').click();
    await expect(current(page)).toHaveAttribute('data-unit', 'tasb');
    await expect(current(page).locator('.counter-orb')).toBeVisible();
    await expectShown(page);
    expectClean(await audit(page), 'counter card');
    if (look === 'light') await shot(page, `today-${look}-card-counter`, info.project.name);

    await page.getByRole('button', { name: /^ما لم أنجزه اليوم: \d+$/ }).click();
    await expect(page.getByTestId('left-today')).toBeVisible();
    expectClean(await audit(page), 'left today');
    await shot(page, `today-${look}-left`, info.project.name);
  });
}

test('MK5.3: a done card turns away and the next turns in (motion on)', async ({ page }, info) => {
  await open(page, 'light', 'no-preference');
  await page.getByRole('button', { name: 'عرض البطاقات' }).click();
  await page.getByRole('button', { name: 'ابدأ المهام' }).click();
  const first = await current(page).getAttribute('data-unit');
  const done = current(page).getByRole('button', { name: 'تمّ بحمد الله', exact: true });
  await done.click();
  // Mahdi 17 Dec: the done card stays gold with «تمّ بحمد الله» about 1.2 s, then turns away softly
  await expect(page.locator('.tc-face.is-glow')).toBeAttached();
  await expect(current(page)).toHaveAttribute('data-unit', first ?? '');
  await shot(page, 'today-light-done-gold', info.project.name);
  await expect(page.locator('.deck-ghost.is-turn')).toBeAttached({ timeout: 2000 });
  await expect(current(page)).not.toHaveAttribute('data-unit', first ?? '', { timeout: 2000 });
  const t0 = Date.now();
  await expect(page.locator('.deck-ghost.is-turn')).toHaveCount(0, { timeout: 3000 });
  await expect(page.locator('.deck.is-turning')).toHaveCount(0, { timeout: 3000 });
  expect(Date.now() - t0).toBeLessThan(1500);
  await expectShown(page);
  expectClean(await audit(page), 'after flip');
  await shot(page, 'today-light-after-flip', info.project.name);
});

test('MK5.1: «▶ ابدأ» guides step by step and ✕ ends it', async ({ page }, info) => {
  await open(page);
  await page.getByRole('button', { name: 'ابدأ الإرشاد خطوة بخطوة' }).click();
  await expect(page.getByTestId('guide-bar')).toContainText('الظهر · 1 من');
  await expectShown(page);
  expectClean(await audit(page), 'guided');
  await shot(page, 'today-light-guided', info.project.name);
  await current(page).getByRole('button', { name: 'تخطَّ' }).click();
  await expect(page.getByTestId('guide-bar')).toBeVisible();
  await page.getByRole('button', { name: 'إنهاء الإرشاد' }).click();
  await expect(page.getByRole('tab')).toHaveCount(6);
});

test('settings: auto-advance can be turned off and stays off after a reload', async ({ page }, info) => {
  await open(page);
  await page.getByRole('button', { name: 'إعدادات الورد' }).click();
  const sw = page.getByRole('switch', { name: 'الانتقال التلقائي إلى العمل التالي' });
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  expectClean(await audit(page), 'settings');
  await shot(page, 'today-light-settings', info.project.name);
  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  await page.reload();
  await page.getByRole('button', { name: 'المهام' }).click();
  await page.getByRole('button', { name: 'إعدادات الورد' }).click();
  await expect(page.getByRole('switch', { name: 'الانتقال التلقائي إلى العمل التالي' })).toHaveAttribute('aria-checked', 'false');
});

test('R03: a tap in the list is saved, and the cards choice is kept, after a reload', async ({ page }) => {
  await open(page);
  const zf = page.locator('[data-row="zf"]').getByRole('checkbox');
  await zf.click();
  await expect(zf).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('button', { name: 'عرض البطاقات' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'المهام' }).click();
  await expect(page.getByRole('button', { name: 'عرض البطاقات' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'عرض القائمة' }).click();
  await expect(page.locator('[data-row="zf"]').getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
});

test('MK8 from Home: «ما لم أنجزه اليوم» opens the list; a row opens its act; ✕ returns Home', async ({ page }, info) => {
  await page.clock.setFixedTime(new Date(2026, 11, 15, 14, 30));
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
  await page.goto('/');
  await page.getByRole('button', { name: 'ما لم أنجزه اليوم' }).click();
  const view = page.getByTestId('left-today');
  await expect(view).toBeVisible();
  await expect(view.locator('.left-sec').first()).toHaveClass(/is-past/);
  await expect(view).toContainText('فات وقته · أتمّه إن استطعت');
  await page.getByTestId('full-view').getByRole('button', { name: 'رجوع' }).click();
  await expect(page.getByTestId('home')).toBeVisible();
  await page.getByRole('button', { name: 'ما لم أنجزه اليوم' }).click();
  await view.locator('.left-sec.is-past .left-row').first().click();
  await expect(page.getByTestId('left-today')).toHaveCount(0);
  await expect(page.getByRole('tab').first()).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.tk-row.is-focus')).toBeInViewport();
  await shot(page, 'today-light-opened-from-left', info.project.name);
});

for (const look of ['light', 'night'] as const) {
  test(`S30: «برنامج الوقت» shows the time's plan under its acts, as v23 (${look})`, async ({ page }, info) => {
    await open(page, look);
    const box = page.locator('[data-testid="plan-box"]:visible').first();
    await box.scrollIntoViewIfNeeded();
    await expect(box.locator('h3')).toContainText('برنامج الوقت');
    await expect(box.locator('.tlb').first()).toBeInViewport();
    expectClean(await audit(page), 'plan box');
    await shot(page, `today-${look}-plan-box`, info.project.name);
    await box.getByRole('button', { name: 'رتّب البرنامج' }).click();
    await expect(page.getByTestId('pg-time')).toBeVisible();
  });
}
test('S25: a task opened from the list has v23\'s «تمّ بحمد الله» in its sheet, which marks it and closes the sheet', async ({ page }, info) => {
  await open(page);
  const body = page.locator('.tk-body').filter({ hasText: 'التحميد' }).first();
  const row = (await body.count()) ? body : page.locator('.tk-body').nth(1);
  await row.click();
  const done = page.getByRole('dialog').getByRole('button', { name: 'تمّ بحمد الله' });
  await expect(done).toBeInViewport();
  expectClean(await audit(page), 'sheet');
  await shot(page, 'today-light-sheet-done', info.project.name);
  // v23 .shdone (lines 665–666, 907): dark green, full width, 54 px high, round ends, 17 px bold white words.
  const look = await done.evaluate((b) => {
    const s = getComputedStyle(b), r = b.getBoundingClientRect(), d = b.closest('.sheet')!.getBoundingClientRect();
    const head = getComputedStyle(document.documentElement).getPropertyValue('--head').trim();
    const probe = document.createElement('i'); probe.style.color = head; document.body.append(probe);
    const headRgb = getComputedStyle(probe).color; probe.remove();
    return { bg: s.backgroundColor, headRgb, h: r.height, radius: s.borderRadius, size: s.fontSize, weight: s.fontWeight, wide: r.width / d.width };
  });
  expect(look.bg).toBe(look.headRgb);
  expect(look.h).toBeGreaterThanOrEqual(53.5);
  expect(look.radius).toBe('27px');
  expect(look.size).toBe('17px');
  expect(look.weight).toBe('700');
  expect(look.wide).toBeGreaterThan(0.85);
  const title = (await page.getByRole('dialog').locator('h2, [id]').first().textContent())?.trim() ?? '';
  await done.click();
  // v23: the sheet closes 450 ms after the tap; 520 ms after it the next act flashes in the list, and its own
  // sheet opens 450 ms after that (a list of adhkar opens in the list instead).
  await expect(page.locator('.tk-row.is-hl')).toHaveCount(1);
  await expect(page.locator('.tk-row.is-focus')).toBeInViewport();
  await page.waitForTimeout(1200);
  const next = page.getByTestId('task-sheet');
  if (await next.count()) await expect(page.getByRole('dialog')).not.toContainText(title === '' ? '\u0000' : title);
  await shot(page, 'today-light-sheet-next', info.project.name);
});
