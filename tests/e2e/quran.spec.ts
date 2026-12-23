import { expect, test, type Page } from '@playwright/test';
import { nightByChoice } from './look';

// Step 7: «المصحف» — the index with the khatma, a mushaf page in both page looks, the 2-second hold that saves
// the place, and the place kept after a reload. Checked at each of the 3 phone sizes, with screen pictures for Mahdi.

const TUE = new Date(2026, 11, 15, 14, 30); // Tuesday (Marrakech)

async function open(page: Page, look: 'light' | 'night' = 'light') {
  await page.clock.setFixedTime(TUE);
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: look === 'night' ? 'dark' : 'light' });
  if (look === 'night') await nightByChoice(page);
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-look', look);
  await page.getByRole('button', { name: 'المصحف', exact: true }).click();
  await expect(page.getByTestId('quran')).toBeVisible();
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

const surah = (page: Page, name: RegExp) => page.getByRole('list', { name: 'السور' }).getByRole('button', { name });
const ayah = (page: Page, s: number, a: number) => page.locator(`.qp-ay[data-s="${s}"][data-a="${a}"]`);

for (const look of ['light', 'night'] as const) {
  test(`«المصحف»: the index and a page pass R04, R05, R06 and R10 (${look})`, async ({ page }, info) => {
    await open(page, look);
    await expect(page.getByTestId('quran-index')).toBeVisible();
    await expect(page.getByTestId('quran-target')).toContainText('قرأت اليوم 0 صفحة من 21');
    expectClean(await audit(page), 'index');
    await shot(page, `quran-${look}-index`, info.project.name);

    await page.getByRole('button', { name: /ابدأ القراءة/ }).click();
    await expect(page.getByTestId('quran-page')).toHaveAttribute('data-page', '1');
    expectClean(await audit(page), 'page 1');
    await shot(page, `quran-${look}-page1`, info.project.name);

    await page.getByRole('button', { name: 'الصفحة التالية' }).click();
    await expect(page.getByTestId('quran-page')).toHaveAttribute('data-page', '2');
    expectClean(await audit(page), 'page 2');
    await shot(page, `quran-${look}-page2`, info.project.name);
  });
}

test('the night page look and «الله» in red: both pass contrast', async ({ page }, info) => {
  await open(page);
  await page.getByRole('button', { name: 'ليلي', exact: true }).click();
  await surah(page, /الكهف/).click();
  await expect(page.getByTestId('quran-page')).toHaveAttribute('data-page', '293');
  await expect(page.locator('.qr-read')).toHaveAttribute('data-theme', 'night');
  expect(await page.locator('.qp-red').count()).toBeGreaterThan(0);
  expectClean(await audit(page), 'night page');
  await shot(page, 'quran-light-page-night-look', info.project.name);
});

test('MK9.1: a 2-second hold saves the place; after a reload the Quran opens there', async ({ page }, info) => {
  await open(page);
  await surah(page, /البقرة/).click();
  await expect(page.getByTestId('quran-page')).toHaveAttribute('data-page', '2');
  const box = (await ayah(page, 2, 3).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  // v23's ring above the finger (2085–2096)
  await expect(page.getByTestId('hold-ring')).toBeVisible();
  await expect(page.getByTestId('hold-ring')).toHaveAttribute('aria-label', 'استمرّ بالضغط لحفظ موضعك هنا');
  await page.waitForTimeout(2300);
  await page.mouse.up();
  await expect(page.getByTestId('celebrate')).toHaveText('حُفظ موضعك: سورة البقرة، الآية 3. ستفتح هنا في المرة القادمة');
  await expect(ayah(page, 2, 3)).toHaveClass(/is-mark/);
  await shot(page, 'quran-light-hold-saved', info.project.name);

  await page.getByRole('button', { name: 'قرأتُ هذه الصفحة', exact: true }).click();
  await expect(page.getByRole('button', { name: /قرأتُ هذه الصفحة ✓/ })).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'المصحف', exact: true }).click();
  await expect(page.getByTestId('quran-page')).toHaveAttribute('data-page', '2');
  await expect(ayah(page, 2, 3)).toHaveClass(/is-mark/);
  await page.getByRole('button', { name: /^صفحة 2، الجزء 1/ }).click();
  await expect(page.getByTestId('quran-khatma')).toContainText('1');
  await expect(page.getByTestId('quran-target')).toContainText('قرأت اليوم 1 صفحة من 21');
  expectClean(await audit(page), 'index after reading');
  await shot(page, 'quran-light-index-after', info.project.name);
});

test('the Quran card on Home shows the last reading after a page is opened', async ({ page }) => {
  await open(page);
  await surah(page, /الكهف/).click();
  await expect(page.getByTestId('quran-page')).toHaveAttribute('data-page', '293');
  await page.reload();
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.getByTestId('card-quran')).toContainText('سورة الكهف');
});

test('S25: the bookmark button hangs v23\'s saffron ribbon on the page', async ({ page }, info) => {
  await open(page);
  await surah(page, /البقرة/).click();
  await expect(page.getByTestId('quran-page')).toHaveAttribute('data-page', '2');
  await page.getByRole('button', { name: 'ضع علامة على هذه الصفحة' }).click();
  await expect(page.getByTestId('quran-page')).toHaveClass(/is-mk/);
  // the ribbon is drawn: a 22 × 46 px saffron band at the top middle of the page
  const rib = await page.getByTestId('quran-page').evaluate((el) => {
    const s = getComputedStyle(el, '::after');
    return { w: s.width, h: s.height, bg: s.backgroundImage };
  });
  expect(rib).toMatchObject({ w: '22px', h: '46px' });
  expect(rib.bg).toContain('gradient');
  await expect(page.getByRole('button', { name: 'إزالة العلامة من هذه الصفحة' })).toHaveAttribute('aria-pressed', 'true');
  expectClean(await audit(page), 'page with the ribbon');
  await shot(page, 'quran-light-ribbon', info.project.name);
});

for (const look of ['light', 'night'] as const) {
  test(`D-AUTO-1: speed on the Quran main page, only the play button while reading, R04–R10 (${look})`, async ({ page }, info) => {
    await open(page, look);
    const speed = page.getByTestId('quran-auto-speed');
    await expect(speed).toBeVisible();
    await expect(speed.getByRole('button', { name: 'متوسط' })).toHaveAttribute('aria-pressed', 'true');
    await speed.getByRole('button', { name: 'سريع' }).click();
    await expect(speed.getByRole('button', { name: 'سريع' })).toHaveAttribute('aria-pressed', 'true');
    await speed.scrollIntoViewIfNeeded();
    expectClean(await audit(page), 'index with the speed');
    await shot(page, `quran-${look}-auto-speed`, info.project.name);

    await surah(page, /البقرة/).click();
    await expect(page.getByTestId('quran-page')).toHaveAttribute('data-page', '2');
    await page.getByRole('button', { name: 'قراءة تلقائية' }).click();
    await expect(page.locator('[data-testid="quran-page"] .qp-ay.is-reading')).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'إيقاف مؤقت' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('group', { name: /سرعة/ })).toHaveCount(0);
    expectClean(await audit(page), 'auto reading');
    await shot(page, `quran-${look}-auto-reading`, info.project.name);

    await page.getByRole('button', { name: 'إيقاف مؤقت' }).click();
    await expect(page.getByRole('button', { name: 'متابعة القراءة' })).toBeVisible();
    expectClean(await audit(page), 'auto paused');
  });
}

// Mahdi, 16 Dec 22:44: the reading "did not work" on his phone. This runs it in a real browser with real time (no fake
// timers): the gold band must move from ayah to ayah on its own, and the saved place must follow it.
test('D-AUTO-1: in a real browser the reading moves on by itself', async ({ page }) => {
  await open(page);
  await surah(page, /البقرة/).click();
  await expect(page.getByTestId('quran-page')).toHaveAttribute('data-page', '2');
  await page.getByRole('button', { name: 'قراءة تلقائية' }).click();
  const lit = () => page.locator('[data-testid="quran-page"] .qp-ay.is-reading').evaluateAll((els) => els.map((e) => `${(e as HTMLElement).dataset.s}:${(e as HTMLElement).dataset.a}`));
  await expect.poll(lit).toEqual(['2:1']);
  await expect.poll(lit, { timeout: 8000 }).toEqual(['2:2']);
  await expect.poll(lit, { timeout: 15000 }).toEqual(['2:3']);
});

// D-TAFSIR-1: a tap on an ayah opens its tafsir in a sheet; the sheet, the chips and the page under it pass R04, R05,
// R06 and R10 in both looks, at each phone size. Pictures for Mahdi.
for (const look of ['light', 'night'] as const) {
  test(`tafsir: a tap on an ayah opens its tafsir, the chips switch it, Next follows the ayat (${look})`, async ({ page }, info) => {
    await open(page, look);
    if (look === 'night') await page.getByRole('button', { name: 'ليلي', exact: true }).click();
    await expect(page.getByTestId('quran-tafsir')).toBeVisible();
    await page.getByRole('button', { name: /ابدأ القراءة/ }).click();
    await expect(page.getByTestId('quran-page')).toHaveAttribute('data-page', '1');
    await expect(page.getByTestId('tafsir-tip')).toBeVisible();
    expectClean(await audit(page), 'page 1 with the hint');
    await shot(page, `tafsir-${look}-hint`, info.project.name);

    // a real finger tap (touch events, as on Mahdi's Android phone, 19 Dec 04:43: "nothing happened"); the phone's
    // own click after the touch must not land on the new sheet's dimmed area and close it
    await ayah(page, 1, 2).tap();
    const sheet = page.getByRole('dialog', { name: 'تفسير الآية 2 · سورة الفاتحة' });
    await page.waitForTimeout(500);
    await expect(sheet).toBeVisible();
    await expect(sheet.getByTestId('tafsir-text')).toContainText('الثناء على الله بصفاته');
    await expect(sheet).toContainText('QuranEnc.com');
    await expect(page.getByTestId('tafsir-tip')).toHaveCount(0);
    await page.waitForTimeout(450); // the sheet's slide (0.36 s) is done
    expectClean(await audit(page), 'tafsir sheet');
    await shot(page, `tafsir-${look}-sheet`, info.project.name);

    await sheet.getByRole('button', { name: 'المختصر' }).click();
    await expect(sheet.getByTestId('tafsir-text')).toContainText('الثناء الكامل');
    await sheet.getByRole('button', { name: 'الآية التالية' }).click();
    await expect(page.getByRole('dialog', { name: 'تفسير الآية 3 · سورة الفاتحة' })).toBeVisible();
    expectClean(await audit(page), 'tafsir sheet, Al-Mukhtasar');
    await shot(page, `tafsir-${look}-mukhtasar`, info.project.name);

    // back closes the sheet first, the page stays
    await page.goBack();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByTestId('quran-page')).toHaveAttribute('data-page', '1');
  });
}

// Mahdi, 19 Dec 10:22: "tafssir with tap won't work". A real finger rests longer than a quick test tap, and after a
// long press Android sends no click. Real touch presses of different lengths, sent as the phone sends them.
test('tafsir: a finger press of 0.1 s or 0.7 s on an ayah opens its tafsir; 1.5 s opens nothing; 2.3 s sets the bookmark', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'phone-412x915', 'touch timing, once');
  // the real clock (no fixed time), so a press really lasts as long as it says
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await page.getByRole('button', { name: 'المصحف', exact: true }).click();
  await expect(page.getByTestId('quran')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.getByRole('button', { name: /ابدأ القراءة/ }).click();
  await expect(page.getByTestId('quran-page')).toHaveAttribute('data-page', '1');
  await page.waitForTimeout(800); // the page has fitted its text size
  const cdp = await context.newCDPSession(page);
  const press = async (s: number, a: number, ms: number) => {
    // the middle of the ayah's first line (an ayah that wraps has a box that also covers its neighbours)
    const pt = [await ayah(page, s, a).evaluate((el) => { const r = el.getClientRects()[0]!; return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt });
    await page.waitForTimeout(ms);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  for (const ms of [100, 700]) {
    await press(1, 2, ms);
    await page.waitForTimeout(600);
    await expect(page.getByRole('dialog', { name: 'تفسير الآية 2 · سورة الفاتحة' }), `${ms} ms`).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  await press(1, 3, 1500);
  await page.waitForTimeout(600);
  await expect(page.getByRole('dialog'), 'a hold let go early').toHaveCount(0);
  await press(1, 4, 2300);
  await expect(page.getByTestId('celebrate')).toContainText('حُفظ موضعك: سورة الفاتحة، الآية 4');
  await page.waitForTimeout(600);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

// Mahdi, 20 Dec 2026: «سورة الملك» on the tasks opened Al-Baqara. With the screen's opening animation running, the
// pager's jump landed on page 2 (or 1), not the asked page. Checked with the animation on, as on his phone.
test('D-PAGER-1: «افتح سورة الملك» on the tasks opens Al-Mulk (page 562), with the opening animation on', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 15, 23, 0)); // bedtime: Al-Mulk is on the list
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await page.getByRole('button', { name: 'المهام' }).click();
  await expect(page.getByTestId('today')).toBeVisible();
  await page.getByRole('button', { name: /^سورة الملك/ }).click();
  await page.getByRole('button', { name: /افتح سورة الملك/ }).click();
  await expect(page.getByTestId('quran-page')).toHaveAttribute('data-page', '562');
  await page.waitForTimeout(1200); // the animation is over; the page must not have moved
  await expect(page.getByTestId('quran-page')).toHaveAttribute('data-page', '562');
  await expect(page.getByRole('button', { name: /^صفحة 562، الجزء 29/ })).toBeVisible();
  await expect(ayah(page, 67, 1)).toBeInViewport();
});

// Mahdi, 23 Dec 2026: «ترتيب الآيات». The text was in order; turning the pages was not (D-PAGE-ORDER-1). Motion on, as on his phone.
async function openPage(page: Page, n: number) {
  await page.clock.install({ time: TUE });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.getByRole('button', { name: 'المصحف', exact: true }).click();
  await page.getByLabel('رقم الصفحة').fill(String(n));
  await page.getByRole('button', { name: 'اذهب', exact: true }).click();
  await expect(page.getByTestId('quran-page')).toHaveAttribute('data-page', String(n));
  await page.waitForTimeout(800); // the opening animation is over
}
const bodyTop = (page: Page) => page.locator('[data-testid="quran-page"] .qp-body').evaluate((e) => e.scrollTop);

test('D-PAGE-ORDER-1: quick page turns never fall back a page', async ({ page }) => {
  await openPage(page, 100);
  await page.getByRole('button', { name: 'الصفحة التالية' }).evaluate(async (b: HTMLElement) => {
    for (let i = 0; i < 5; i++) { b.click(); await new Promise((r) => setTimeout(r, 100)); }
  });
  await page.waitForTimeout(1500);
  await expect(page.getByTestId('quran-page')).toHaveAttribute('data-page', '105');
  expect(await page.locator('.qp-track').evaluate((t) => Math.round(Math.abs(t.scrollLeft) / t.clientWidth) + 1)).toBe(105);
});

test('D-PAGE-ORDER-1: a page comes back at its first ayah, not where it was scrolled to', async ({ page }) => {
  await openPage(page, 50);
  await page.locator('[data-testid="quran-page"] .qp-body').evaluate((e) => { e.scrollTop = e.scrollHeight; });
  expect(await bodyTop(page)).toBeGreaterThan(50);
  await page.getByRole('button', { name: 'الصفحة التالية' }).click();
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: 'الصفحة السابقة' }).click();
  await expect(page.getByTestId('quran-page')).toHaveAttribute('data-page', '50');
  expect(await bodyTop(page)).toBe(0);
  await expect(ayah(page, 3, 1)).toBeInViewport();
});

test('D-PAGE-ORDER-1: a page longer than the screen says there are more ayat below, until its end', async ({ page }, info) => {
  await openPage(page, 50);
  const more = page.getByTestId('quran-page').getByTestId('quran-more');
  await expect(more).toBeVisible();
  await page.screenshot({ path: info.outputPath('more.png') });
  await page.locator('[data-testid="quran-page"] .qp-body').evaluate((e) => { e.scrollTop = e.scrollHeight; });
  await expect(more).toBeHidden();
});
