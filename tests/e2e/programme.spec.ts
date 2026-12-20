import { expect, test, type Page } from '@playwright/test';
import { nextCard } from './deck';
import { nightByChoice } from './look';

// Step 10: «برنامجي» — your own dhikr in two cards, each prayer time's acts with switches and counts, and
// «الصلاة والتنبيهات» (city, hijri correction, minutes, colours, and the backup file of step 15).
// Checked at each of the 3 phone sizes, day and night, with screen pictures for Mahdi.

const TUE = new Date(2026, 11, 15, 14, 30); // Tuesday (Marrakech), 5 Rajab 1448

async function open(page: Page, look: 'light' | 'night' = 'light') {
  await page.clock.setFixedTime(TUE);
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: look === 'night' ? 'dark' : 'light' });
  if (look === 'night') await nightByChoice(page);
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-look', look);
  // Home has the bar at the bottom, not the menu (MK1.1).
  await page.getByRole('navigation', { name: 'الأقسام' }).getByRole('button', { name: 'برنامجي' }).click();
  await expect(page.getByTestId('programme')).toBeVisible();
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
    // v23's own sizes (reference/v23/index.html 318, 572, 617, 760, 627–629, 771, 778–781, 3415–3441), so they are checked
    // against those, not 48 px and 13 px. The split button's white on green is v23's own (3430), and so is
    // each part's minutes in that part's own colour (v23 index.html line 780: .cr .v{color:var(--c)}).
    const V23_TAP: [string, number][] = [['.rmp', 40], ['.rmr', 44], ['.rmm', 36], ['.pg-tabs button', 44], ['.pg-fs input[type="time"]', 44], ['.tl-ck', 40], ['.pledit', 30], ['.tb', 28], ['.plc .mini', 34],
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
      if (parseFloat(s.fontSize) < (el.closest(V23_TEXT) ? 11.9 : 12.9)) tiny.push(`${text} ${s.fontSize}`);
      if (el.closest('button:disabled')) continue;
      const bg = bgOf(el);
      if (!bg) continue;
      const fg = rgb(s.color);
      const a = lum(fg), b = lum(bg);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      // v23's own: the minutes in its part colour (index.html 780) and grey times on a tinted plan box (614).
      if (ratio < 4.5 && !el.closest('.plsp, .cr .v, .tlb .bx small')) faint.push(`${text} ${ratio.toFixed(2)}`);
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

/** The card on show fits whole: nothing inside it needs scrolling. */
async function shownCardFits(page: Page) {
  return page.evaluate(() => {
    const c = document.querySelector<HTMLElement>('.deck-card:not([aria-hidden]) .card');
    return c ? c.scrollHeight - c.clientHeight : 999;
  });
}
const next = (page: Page) => nextCard(page);
const shown = (page: Page) => page.locator('.deck-card:not([aria-hidden])');

for (const look of ['light', 'night'] as const) {
  test(`«برنامجي»: your dhikr, a prayer time and the settings pass R04, R05, R06 and R10 (${look})`, async ({ page }, info) => {
    await open(page, look);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('برنامجي');
    expectClean(await audit(page), 'my dhikr');
    await shot(page, `programme-${look}-my`, info.project.name);

    await page.getByRole('button', { name: 'أضف ذكراً' }).click();
    await expect(page.getByTestId('pg-form-1')).toBeVisible();
    expectClean(await audit(page), 'new dhikr 1');
    await shot(page, `programme-${look}-new-1`, info.project.name);
    await shown(page).locator('.pg-pre button').first().click();
    await shown(page).getByRole('button', { name: 'التالي ‹' }).click();
    await expect(page.getByTestId('pg-form-2')).toBeVisible();
    await shown(page).getByRole('button', { name: 'العصر' }).click();
    expectClean(await audit(page), 'new dhikr 2');
    await shot(page, `programme-${look}-new-2`, info.project.name);
    await shown(page).getByRole('button', { name: 'حفظ' }).click();
    await expect(page.getByTestId('pg-my')).toContainText('بعد العصر');

    await next(page).click();
    expectClean(await audit(page), 'dawn acts');
    await shot(page, `programme-${look}-fajr`, info.project.name);

    await page.getByRole('tab', { name: 'الصلاة والتنبيهات' }).click();
    // city, times 1, times 2, alerts (S24), alert kinds (D-ALERTS-1), look, backup
    for (let i = 0; i < 7; i++) {
      if (i) await next(page).click();
      expectClean(await audit(page), `settings card ${i + 1}`);
      await shot(page, `programme-${look}-salat-${i + 1}`, info.project.name);
    }
  });
}

test('the hijri correction set in «الصلاة والتنبيهات» moves the calendar by a day', async ({ page }) => {
  await open(page);
  await page.getByRole('tab', { name: 'الصلاة والتنبيهات' }).click();
  await shown(page).getByRole('button', { name: 'يوم بعد' }).click();
  // as v23, the calendar opens from Home (the side rail holds the five main pages only)
  await page.getByRole('button', { name: 'القائمة' }).click();
  await page.getByTestId('pull-menu').getByRole('button', { name: 'الرئيسية' }).click();
  await page.getByRole('button', { name: 'التقويم', exact: true }).click();
  await expect(page.getByTestId('cal-hijri')).toContainText('6 رجب');
});

test('S15: a backup file downloads in the browser, and a v23 backup file is read back after its date and days', async ({ page }, info) => {
  await open(page);
  await page.getByRole('tab', { name: 'الصلاة والتنبيهات' }).click();
  for (let i = 0; i < 6; i++) await next(page).click(); // the backup card is seventh since D-ALERTS-1 added «أنواع التنبيهات»
  const card = page.getByTestId('pg-backup');
  await expect(card).toBeVisible();

  const download = page.waitForEvent('download');
  await card.getByRole('button', { name: 'احفظ نسخة في ملف' }).click();
  expect((await download).suggestedFilename()).toBe('manhaji-backup-2026-12-15.json');

  const S = {
    d: { '2026-12-14': { fajr_fard: true } },
    cfg: { city: 'rabat', hoff: 0, off: {}, look: 'light' },
  };
  // The file a person picks, given to the file box as the phone's file chooser would.
  await page.getByTestId('pg-backup-file').evaluate((el, text) => {
    const dt = new DataTransfer();
    dt.items.add(new File([text], 'manhaj-backup-2026-12-14.json', { type: 'application/json' }));
    (el as HTMLInputElement).files = dt.files;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, JSON.stringify({ app: 'manhaj', v: 1, at: '2026-12-14T20:00:00.000Z', S }));
  const ask = page.getByTestId('pg-backup-ask');
  await expect(ask).toContainText('من منهاجي القديم');
  await expect(ask).toContainText('أيام مسجّلة: 1');
  expectClean(await audit(page), 'backup restore question');
  await shot(page, 'programme-light-backup-ask', info.project.name);

  await ask.getByRole('button', { name: 'استرجع' }).click();
  await expect(page.getByTestId('home')).toBeVisible();
  await page.getByRole('navigation', { name: 'الأقسام' }).getByRole('button', { name: 'برنامجي' }).click();
  await page.getByRole('tab', { name: 'الصلاة والتنبيهات' }).click();
  await expect(page.getByRole('combobox', { name: 'المدينة' })).toHaveValue('rabat');
  for (let i = 0; i < 6; i++) await next(page).click();
  await expect(page.getByRole('button', { name: 'تراجع عن آخر استرجاع' })).toBeVisible();
});

test('S24: «التنبيهات» turns adhan alerts and the sound off, and they stay off after a reload (v23 1939–1946)', async ({ page }) => {
  await open(page);
  await page.getByRole('tab', { name: 'الصلاة والتنبيهات' }).click();
  for (let i = 0; i < 3; i++) await next(page).click();
  const card = page.getByTestId('pg-alerts');
  await expect(card).toBeVisible();
  await card.getByRole('switch', { name: 'تنبيه عند الأذان' }).click();
  await card.getByRole('switch', { name: 'صوت التنبيه' }).click();
  await page.reload();
  await page.getByRole('navigation', { name: 'الأقسام' }).getByRole('button', { name: 'برنامجي' }).click();
  await page.getByRole('tab', { name: 'الصلاة والتنبيهات' }).click();
  for (let i = 0; i < 3; i++) await next(page).click();
  await expect(page.getByTestId('pg-alerts').getByRole('switch', { name: 'تنبيه عند الأذان' })).toHaveAttribute('aria-checked', 'false');
  await expect(page.getByTestId('pg-alerts').getByRole('switch', { name: 'صوت التنبيه' })).toHaveAttribute('aria-checked', 'false');
});

for (const look of ['light', 'night'] as const) {
  test(`S30: «وقتي» is v23's flat page: my day, the 6 parts, and the plan minute by minute (${look})`, async ({ page }, info) => {
    await open(page, look);
    await expect(page.getByRole('tab')).toHaveCount(3);
    await page.getByRole('tab', { name: 'وقتي' }).click();
    const flat = page.getByTestId('pg-time');
    await expect(flat).toBeVisible();
    // one page that scrolls (v23 .vflat), never sideways
    expect(await flat.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
    expectClean(await audit(page), 'time: my day');
    await shot(page, `programme-${look}-time-1-day`, info.project.name);

    // the parts card can be taller than a small phone: bring its total (the last line) into view
    await page.getByTestId('pg-tot').scrollIntoViewIfNeeded();
    await expect(page.getByTestId('pg-tot')).toBeInViewport();
    await expect(page.getByTestId('pg-parts').locator('input[type="range"]')).toHaveCount(6);
    expectClean(await audit(page), 'time: parts');
    await shot(page, `programme-${look}-time-2-parts`, info.project.name);

    const plan = page.getByTestId('pg-plan');
    await plan.locator('.plr').first().scrollIntoViewIfNeeded();
    const rows = await plan.locator('.plr').count();
    await plan.getByRole('button', { name: /^قسّم / }).first().click();
    await expect(plan.locator('.plr')).toHaveCount(rows + 1);
    await expect(plan.locator('.plr.plnew')).toHaveCount(1);
    await expect(plan.locator('.plr.plnew')).toBeInViewport();
    expectClean(await audit(page), 'time: plan');
    await shot(page, `programme-${look}-time-3-plan`, info.project.name);

    await page.locator('details.plfull summary').click();
    await page.locator('details.plfull .tlb').first().scrollIntoViewIfNeeded();
    expectClean(await audit(page), 'time: whole day');
    await shot(page, `programme-${look}-time-4-whole-day`, info.project.name);
  });
}
