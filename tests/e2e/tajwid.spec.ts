import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { deckDots, nextCard } from './deck';
import { nightByChoice } from './look';

// S33 (D-TAJWID-2): «دروس التجويد», the stand-alone course, from the Mushaf's index (D-TAJWID-MUSHAF-1; was the Library). Checked at the 3 phone sizes, day and
// night, with reduced motion, offline (no request leaves the phone), and with screen pictures for Mahdi in
// test-results/pictures/. The course data is read from the built JSON, so the lesson names, quiz answers and the
// longest page are the shipped ones.

const TUE = new Date(2026, 11, 15, 14, 30); // Tuesday (Marrakech)

interface Quiz { q: string; options: string[]; answer: number }
interface Listen { s: number; a: number; lit: [number, number][] }
interface Lesson { id: string; title: string; order: number; pages: unknown[]; listen: Listen[]; quiz: Quiz[] }
interface Course { lessons: Lesson[]; units: { title: string }[] }

const course = (): Course => JSON.parse(readFileSync(join(process.cwd(), 'src/tajwid/data/course.json'), 'utf8')) as Course;
const lessonByOrder = (n: number) => course().lessons.find((l) => l.order === n)!;

async function open(page: Page, look: 'light' | 'night' = 'light') {
  await page.clock.setFixedTime(TUE);
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: look === 'night' ? 'dark' : 'light' });
  if (look === 'night') await nightByChoice(page);
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-look', look);
  // D-TAJWID-MUSHAF-1: the course is in «المصحف», on its index (a page already read opens first: its bar goes to the index)
  await page.getByRole('button', { name: 'المصحف', exact: true }).click();
  await expect(page.getByTestId('quran')).toBeVisible();
  await expect(page.locator('.qr-loading')).toHaveCount(0);
  if ((await page.getByTestId('quran').getAttribute('data-view')) === 'read') await page.locator('.qr-info').click();
  await expect(page.getByTestId('quran-index')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** The Library's first view (it has no tajwid entry since D-TAJWID-MUSHAF-1). */
async function openLibrary(page: Page) {
  await page.clock.setFixedTime(TUE);
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  // Home has the bar at the bottom, not the menu (MK1.1).
  await page.getByRole('navigation', { name: 'الأقسام' }).getByRole('button', { name: 'المكتبة' }).click();
  await expect(page.getByTestId('library')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** Every request that leaves the phone (anything but localhost) is recorded; the test expects none. */
function watchOutside(page: Page) {
  const outside: string[] = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.hostname !== 'localhost') outside.push(r.url());
  });
  return outside;
}

/** From the Mushaf's index, opens «دروس التجويد» (the list). */
async function openList(page: Page) {
  await page.getByRole('button', { name: 'دروس التجويد', exact: true }).click();
  await expect(page.getByTestId('tajwid-index')).toBeVisible();
}

/** Opens a lesson from the list by its name. */
async function openLesson(page: Page, name: string) {
  await page.getByRole('button', { name, exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
}

/** The card on show (not aria-hidden) */
const shown = (page: Page) => page.locator('.deck-card:not([aria-hidden])');
const stepBtn = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const nextBtn = (page: Page) => page.getByRole('button', { name: /^(التالي|السؤال التالي|النتيجة)/ });

/** The lit words sit inside the box of the card on show, so a reader sees them without scrolling the card. */
async function litInCard(page: Page) {
  return page.evaluate(() => {
    const card = document.querySelector('.deck-card:not([aria-hidden]) .card');
    const mark = document.querySelector('.deck-card:not([aria-hidden]) mark');
    if (!card || !mark) return false;
    const c = card.getBoundingClientRect();
    const m = mark.getBoundingClientRect();
    return m.width > 0 && m.top >= c.top - 1 && m.bottom <= c.bottom + 1 && m.left >= c.left - 1 && m.right <= c.right + 1;
  });
}

/** Waits until the Quran words of the listen step are on the page. */
async function quranLoaded(page: Page) {
  await page.waitForFunction(() => !document.body.innerText.includes('جارٍ التحميل…'));
}

/**
 * Problems on what the user can see now: small taps (R04), small text (R05), low contrast (R06), cut-off (R10).
 * A part that a scrolling box hides can be scrolled to and is not "cut"; what goes past the screen's sides, or is
 * clipped by a box that cannot scroll, is. Disabled buttons are checked for size only, unless withDisabled is set
 * (the quiz after an answer: the locked options keep their text readable).
 */
async function audit(page: Page, withDisabled = false) {
  return page.evaluate((withDisabled) => {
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
    const small: string[] = [], tiny: string[] = [], faint: string[] = [], cut: string[] = [];
    for (const el of document.querySelectorAll('button, a[href], input, select, [role="button"]')) {
      if (hiddenUp(el)) continue;
      const r = el.getBoundingClientRect();
      if (!onScreen(r)) continue;
      const name = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30);
      if (r.width < 47.5 || r.height < 47.5) small.push(`${name} ${Math.round(r.width)}×${Math.round(r.height)}`);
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
      if (parseFloat(s.fontSize) < 12.9) tiny.push(`${text} ${s.fontSize}`);
      if (!withDisabled && el.closest('button:disabled')) continue;
      const bg = bgOf(el);
      if (!bg) continue;
      const a = lum(rgb(s.color)), b = lum(bg);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (ratio < 4.5) faint.push(`${text} ${ratio.toFixed(2)}`);
      if (s.overflow === 'hidden' && el.scrollWidth > el.clientWidth + 1) cut.push(`text ${text}`);
    }
    // sideways overflow: a visible box that computes overflow-x auto, scroll, hidden or clip, and holds more than its
    // width, is cut or sideways-scrolling. An overflow-y:auto box computes overflow-x:auto too, so it is caught here.
    // Only the deck track (it swipes sideways by design) and the table (.tj-table) are exempt.
    for (const el of document.querySelectorAll('body *')) {
      if (el.matches('.deck-track, .tj-table')) continue;
      const s = getComputedStyle(el);
      if (!/(auto|scroll|hidden|clip)/.test(s.overflowX)) continue;
      if (hiddenUp(el)) continue;
      if (!onScreen(el.getBoundingClientRect())) continue;
      if (el.scrollWidth > el.clientWidth + 1) {
        const id = el.getAttribute('data-testid') ?? el.className;
        cut.push(`sideways ${el.tagName.toLowerCase()} ${String(id).slice(0, 30)} scrollWidth ${el.scrollWidth} > clientWidth ${el.clientWidth}`);
      }
    }
    // every tajwid row lies inside the viewport horizontally (±1px), whatever its scrolling box does
    for (const el of document.querySelectorAll('[data-testid="tajwid-row"]')) {
      if (hiddenUp(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.left < -1 || r.right > W + 1) {
        cut.push(`row ${(el.getAttribute('aria-label') ?? '').slice(0, 30)} x ${Math.round(r.left)}…${Math.round(r.right)} outside ${W}px`);
      }
    }
    if (document.documentElement.scrollWidth > W + 1) cut.push(`page is ${document.documentElement.scrollWidth}px wide`);
    return { small, tiny, faint, cut };
  }, withDisabled);
}

async function shot(page: Page, name: string, project: string, look: string) {
  await page.screenshot({ path: `test-results/pictures/${project}--tajwid-${name}-${look}.jpg`, type: 'jpeg', quality: 80, scale: 'css' });
}

function expectClean(r: Awaited<ReturnType<typeof audit>>, where: string) {
  expect(r.small, `${where}: taps under 48`).toEqual([]);
  expect(r.tiny, `${where}: text under 13 px`).toEqual([]);
  expect(r.faint, `${where}: contrast under 4.5`).toEqual([]);
  expect(r.cut, `${where}: cut off`).toEqual([]);
}

/** Answers the quiz on show: the first question wrong (when asked), the rest right, then the result. */
async function finishQuiz(page: Page, quiz: Quiz[], firstWrong: boolean) {
  for (const [i, q] of quiz.entries()) {
    const pick = i === 0 && firstWrong ? (q.answer + 1) % 4 : q.answer;
    await page.getByRole('button', { name: q.options[pick]!, exact: true }).click();
    await nextBtn(page).click();
  }
}

test('«دروس التجويد»: the Mushaf entry opens the list and a lesson; rule, listen, your turn, quiz and done card; back twice lands on the Mushaf index; the saved done shows after a reload', async ({ page }, info) => {
  const outside = watchOutside(page);
  const lesson = lessonByOrder(12);
  await open(page, 'light');
  const entry = page.getByRole('button', { name: 'دروس التجويد', exact: true });
  await expect(entry).toBeVisible();
  const box = await entry.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(48);
  expect(box!.width).toBeGreaterThanOrEqual(48);
  await entry.click();
  await expect(page.getByTestId('tajwid')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('دروس التجويد');
  await expect(stepBtn(page, 'تدرّب')).toBeDisabled();
  await openLesson(page, 'الإقلاب');
  // the first card of a lesson is its first rule page (R12)
  await expect(page.getByTestId('tajwid-rule').first()).toBeVisible();
  await expect(deckDots(page).first()).toBeVisible();
  await stepBtn(page, 'استمع').click();
  await quranLoaded(page);
  await expect(shown(page).getByTestId('tajwid-paper')).toBeVisible();
  // nothing moves with reduced motion (R17)
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
  await stepBtn(page, 'دورك').click();
  for (let i = 0; i < 5 && (await page.getByRole('button', { name: 'قرأتها ✓', exact: true }).count()) > 0; i++) {
    await page.getByRole('button', { name: 'قرأتها ✓', exact: true }).click();
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('اختبار قصير');
  await finishQuiz(page, lesson.quiz, false);
  await expect(page.getByTestId('tajwid-done')).toBeVisible();
  await shot(page, 'done', info.project.name, 'light');
  // phone back: done → list → the Mushaf's index; it never quits
  await page.goBack();
  await expect(page.getByTestId('tajwid-index')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('quran-index')).toBeVisible();
  await expect(page.getByRole('button', { name: 'دروس التجويد', exact: true })).toContainText('أتممت 1');
  // after a reload the lesson shows its tick, and the course keeps it
  await open(page, 'light');
  await openList(page);
  await expect(page.getByRole('button', { name: 'الإقلاب', exact: true })).toContainText('✓');
  expect(outside, 'no request leaves the phone').toEqual([]);
});

for (const look of ['light', 'night'] as const) {
  test(`«دروس التجويد»: the Mushaf tile, the list, the rule, listen, your turn, quiz, done, practice and about pass R04, R05, R06 and R10 (${look})`, async ({ page }, info) => {
    const project = info.project.name;
    const quiz = lessonByOrder(12).quiz;
    await open(page, look);
    expectClean(await audit(page), 'mushaf index');
    await shot(page, 'mushaf', project, look);

    await openList(page);
    expectClean(await audit(page), 'list');
    await shot(page, 'list', project, look);

    await openLesson(page, 'الإقلاب');
    expectClean(await audit(page), 'rule page');
    await shot(page, 'rule', project, look);

    await stepBtn(page, 'استمع').click();
    await quranLoaded(page);
    expectClean(await audit(page), 'listen card');
    await shot(page, 'listen', project, look);

    await stepBtn(page, 'دورك').click();
    expectClean(await audit(page), 'your turn');
    await shot(page, 'turn', project, look);

    await stepBtn(page, 'اختبار').click();
    const wrong = quiz[0]!.options[(quiz[0]!.answer + 1) % 4]!;
    await page.getByRole('button', { name: wrong, exact: true }).click();
    expectClean(await audit(page, true), 'quiz after a wrong answer');
    await shot(page, 'quiz', project, look);
    await nextBtn(page).click();
    for (const q of quiz.slice(1)) {
      await page.getByRole('button', { name: q.options[q.answer]!, exact: true }).click();
      await nextBtn(page).click();
    }
    await expect(page.getByTestId('tajwid-done')).toBeVisible();
    expectClean(await audit(page), 'done card');
    await shot(page, 'done', project, look);
    await expect(page.locator('html')).toHaveAttribute('data-look', look);

    await page.getByRole('button', { name: 'رجوع', exact: true }).click();
    await expect(page.getByTestId('tajwid-index')).toBeVisible();
    await stepBtn(page, 'تدرّب').click();
    expectClean(await audit(page), 'practice');
    await shot(page, 'practice', project, look);
    await page.getByRole('button', { name: 'رجوع', exact: true }).click();

    await page.getByRole('button', { name: 'عن هذه الدروس', exact: true }).click();
    expectClean(await audit(page), 'about');
    await shot(page, 'about', project, look);
  });
}

test('«دروس التجويد»: the longest rule page and the longest listen ayah scroll inside their card, and «التالي» stays in view (R10, R15)', async ({ page }, info) => {
  await open(page, 'light');
  const c = course();
  // the longest rule page of the course
  let best = { lesson: c.lessons[0]!, page: 0, size: 0 };
  for (const l of c.lessons) l.pages.forEach((p, i) => {
    const size = JSON.stringify(p).length;
    if (size > best.size) best = { lesson: l, page: i, size };
  });
  await openList(page);
  await openLesson(page, best.lesson.title);
  for (let i = 0; i < best.page; i++) await nextCard(page).click();
  await expect(shown(page)).toBeVisible();
  await expect(nextBtn(page)).toBeInViewport();
  expectClean(await audit(page), `longest rule page of ${best.lesson.title}`);
  await shot(page, 'longest-rule', info.project.name, 'light');

  // the longest listen ayah that has lit words
  const quran = JSON.parse(readFileSync(join(process.cwd(), 'src/content/quran.json'), 'utf8')) as { s: { v: string[] }[] };
  let pick = { lesson: c.lessons[0]!, index: -1, words: 0 };
  for (const l of c.lessons) l.listen.forEach((it, i) => {
    if (it.lit.length === 0) return;
    const words = quran.s[it.s - 1]!.v[it.a - 1]!.split(' ').length;
    if (words > pick.words) pick = { lesson: l, index: i, words };
  });
  expect(pick.index).toBeGreaterThanOrEqual(0);
  // back out of the lesson and the list to the Mushaf's index, where openList starts
  await page.goBack();
  await page.goBack();
  await openList(page);
  await openLesson(page, pick.lesson.title);
  await stepBtn(page, 'استمع').click();
  await quranLoaded(page);
  for (let i = 0; i < pick.index; i++) await nextCard(page).click();
  await expect(shown(page).locator('mark').first()).toBeAttached();
  expect(await litInCard(page)).toBe(true);
  await expect(nextBtn(page)).toBeInViewport();
  expectClean(await audit(page), `longest ayah ${pick.words} words`);
  await shot(page, 'longest-ayah', info.project.name, 'light');
});

test('«دروس التجويد»: no request leaves the phone, and there is no iframe or web link on the course screens (R01)', async ({ page }) => {
  const outside = watchOutside(page);
  await open(page, 'light');
  await openList(page);
  await openLesson(page, 'الإقلاب');
  await stepBtn(page, 'استمع').click();
  await quranLoaded(page);
  await page.getByRole('button', { name: 'رجوع', exact: true }).click();
  await page.getByRole('button', { name: 'عن هذه الدروس', exact: true }).click();
  await expect(page.getByTestId('tajwid-about')).toBeVisible();
  expect(await page.locator('iframe').count()).toBe(0);
  expect(await page.locator('a[href^="http"]').count()).toBe(0);
  expect(outside, 'no request leaves the phone').toEqual([]);
});

test('«دروس التجويد»: the list scrolls down to the last lesson and its unit (R15)', async ({ page }) => {
  await open(page, 'light');
  await openList(page);
  const last = lessonByOrder(34);
  const lastUnit = course().units.at(-1)!;
  await page.getByRole('button', { name: last.title, exact: true }).scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: last.title, exact: true })).toBeInViewport();
  await expect(page.getByRole('heading', { level: 2, name: lastUnit.title })).toBeVisible();
});

// Cut-off text inside the Library's first category card (the «دروس التجويد» entry was a tile there until
// D-TAJWID-MUSHAF-1), so every button in the first lib-cats card is checked, not only the category tiles.
test('«دروس التجويد»: on the Library first view every tile of the first category card shows all its text inside its box (R10)', async ({ page }) => {
  await openLibrary(page);
  const card = page.locator('[data-testid="lib-cats"]').first();
  await expect(card).toBeVisible();
  const problems = await page.evaluate(() => {
    const card = document.querySelector('[data-testid="lib-cats"]');
    if (!card) return ['no lib-cats card'];
    const out: string[] = [];
    const tiles = [...card.querySelectorAll('button')].filter((b) => {
      const r = b.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && getComputedStyle(b).visibility !== 'hidden';
    });
    if (tiles.length === 0) return ['no tiles in the first card'];
    for (const tile of tiles) {
      const tb = tile.getBoundingClientRect();
      const name = (tile.getAttribute('aria-label') ?? tile.textContent ?? '').trim().slice(0, 30);
      for (const el of tile.querySelectorAll('*')) {
        const hasText = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
        if (!hasText) continue;
        const label = `${name} > ${el.tagName.toLowerCase()} ${(el.textContent ?? '').trim().slice(0, 20)}`;
        if (el.scrollHeight > el.clientHeight + 1) out.push(`cut ${label}: scrollHeight ${el.scrollHeight} > clientHeight ${el.clientHeight}`);
        const r = el.getBoundingClientRect();
        if (r.top < tb.top - 1 || r.bottom > tb.bottom + 1 || r.left < tb.left - 1 || r.right > tb.right + 1) {
          out.push(`outside its tile ${label}`);
        }
      }
    }
    return out;
  });
  expect(problems, 'text cut off or outside its tile in the first category card').toEqual([]);
});

// D-TAJWID-3: «التجويد بالسور». Al-Fatiha ayah 7 through its 4 steps; nothing leaves the phone until the user asks for
// the checker (the download is not tapped here), every screen stays inside the phone, with pictures for Mahdi.
test('«التجويد بالسور»: Al-Fatiha ayah 7: listen, rule, quiz, your turn, all inside the screen and offline (R01, R10)', async ({ page }, info) => {
  const outside = watchOutside(page);
  await open(page, 'light');
  await openList(page);
  await page.getByTestId('tajwid-surah').click();
  await expect(page.getByTestId('tajwid-s-listen')).toBeVisible();
  await shot(page, 'surah-listen-1', info.project.name, 'light');
  for (let a = 1; a < 7; a++) {
    await page.getByRole('button', { name: 'دورك', exact: true }).click();
    await page.getByRole('button', { name: /^الآية التالية/ }).click();
  }
  await expect(page.getByText('الآية 7 من 7')).toBeVisible();
  await quranLoaded(page);
  expectClean(await audit(page), 'surah listen 7');
  await page.locator('.tj-next').click();
  await expect(page.getByTestId('tajwid-s-rule')).toBeVisible();
  expectClean(await audit(page), 'surah rule 7');
  await shot(page, 'surah-rule-7', info.project.name, 'light');
  await page.locator('.tj-next').click();
  await page.getByTestId('tajwid-option').first().click();
  await shot(page, 'surah-quiz-7', info.project.name, 'light');
  while (await page.getByTestId('tajwid-recite').count() === 0) {
    await page.locator('.tj-next').click();
    const opt = page.getByTestId('tajwid-option').first();
    if (await opt.count() && await opt.isEnabled()) await opt.click();
  }
  await expect(page.getByRole('button', { name: 'ابدأ الفحص' })).toBeVisible();
  expectClean(await audit(page), 'surah your turn 7');
  await shot(page, 'surah-turn-7', info.project.name, 'light');
  expect(outside, 'no request leaves the phone before the user asks for the checker').toEqual([]);
});

// D-TAJWID-4: Al-Baqara by mushaf pages. The page list and ayah 255 (a long ayah with many rules) through its steps,
// inside the phone and offline, with pictures for Mahdi.
test('«التجويد بالسور»: Al-Baqara pages, then Ayat al-Kursi: listen, rule, quiz, your turn, inside the screen and offline (R01, R10)', async ({ page }, info) => {
  const outside = watchOutside(page);
  await open(page, 'light');
  await openList(page);
  await page.getByTestId('tajwid-surah-2').click();
  await expect(page.getByTestId('tajwid-pages')).toBeVisible();
  await expect(page.getByTestId('tajwid-page')).toHaveCount(48);
  expectClean(await audit(page), 'baqara pages');
  await shot(page, 'baqara-pages', info.project.name, 'light');
  await page.getByTestId('tajwid-page').filter({ hasText: 'صفحة 42' }).click(); // 2:253–256
  await expect(page.getByTestId('tajwid-s-listen')).toBeVisible();
  for (let a = 253; a < 255; a++) {
    await page.getByRole('button', { name: 'دورك', exact: true }).click();
    await page.getByRole('button', { name: /^الآية التالية/ }).click();
  }
  await expect(page.getByText(/الآية 255 من 286/)).toBeVisible();
  await quranLoaded(page);
  expectClean(await audit(page), 'baqara listen 255');
  await shot(page, 'baqara-listen-255', info.project.name, 'light');
  await page.locator('.tj-next').click();
  await expect(page.getByTestId('tajwid-s-rule')).toBeVisible();
  await expect(page.getByTestId('tajwid-where').first()).toBeVisible();
  expectClean(await audit(page), 'baqara rule 255');
  await shot(page, 'baqara-rule-255', info.project.name, 'light');
  await page.locator('.tj-next').click();
  await page.getByTestId('tajwid-option').first().click();
  expectClean(await audit(page), 'baqara quiz 255');
  await shot(page, 'baqara-quiz-255', info.project.name, 'light');
  while (await page.getByTestId('tajwid-recite').count() === 0) {
    await page.locator('.tj-next').click();
    const opt = page.getByTestId('tajwid-option').first();
    if (await opt.count() && await opt.isEnabled()) await opt.click();
  }
  await expect(page.getByRole('button', { name: 'ابدأ الفحص' })).toBeVisible();
  expectClean(await audit(page), 'baqara your turn 255');
  expect(outside, 'no request leaves the phone before the user asks for the checker').toEqual([]);
});

// D-TAJWID-5: «تعلّم القواعد بالأمثلة». The rules list, then the first rule through its steps (rule, 3 examples with
// voice, quiz, your turn, done), inside the phone and offline, day and night, with pictures for Mahdi.
for (const look of ['light', 'night'] as const) {
  test(`«تعلّم القواعد بالأمثلة»: rules list, rule, examples, quiz, your turn and done, inside the screen and offline (R01, R10) (${look})`, async ({ page }, info) => {
    const outside = watchOutside(page);
    await open(page, look);
    await openList(page);
    await expect(page.getByTestId('tajwid-rule-next')).toBeVisible();
    await shot(page, 'rules-entry', info.project.name, look);
    await page.getByRole('button', { name: /كل القواعد/ }).click();
    await expect(page.getByTestId('tajwid-rule')).toHaveCount(31);
    await expect(page.locator('.tj-rw')).toHaveCount(31); // an example word on each row once the Quran is in
    expectClean(await audit(page), `rules list ${look}`);
    await shot(page, 'rules-map', info.project.name, look);
    await page.getByTestId('tajwid-rule').first().click();
    await expect(page.getByTestId('tajwid-r-rule')).toBeVisible();
    expectClean(await audit(page), `rule ${look}`);
    await shot(page, 'rule-1', info.project.name, look);
    await page.locator('.tj-next').click();
    await expect(page.getByTestId('tajwid-r-example')).toBeVisible();
    await expect(page.getByTestId('tajwid-r-example').locator('mark')).toHaveCount(1);
    expectClean(await audit(page), `example ${look}`);
    await shot(page, 'rule-example', info.project.name, look);
    await page.locator('.tj-next').click();
    await page.locator('.tj-next').click();
    await page.locator('.tj-next').click();
    await expect(page.getByTestId('tajwid-question')).toBeVisible();
    for (let i = 0; i < 3; i++) {
      await page.getByTestId('tajwid-option').first().click();
      if (i === 0) {
        expectClean(await audit(page, true), `rule quiz ${look}`);
        await shot(page, 'rule-quiz', info.project.name, look);
      }
      await page.locator('.tj-next').click();
    }
    await expect(page.getByTestId('tajwid-recite')).toBeVisible();
    expectClean(await audit(page), `rule your turn ${look}`);
    await shot(page, 'rule-turn', info.project.name, look);
    await page.locator('.tj-next').click();
    await expect(page.getByTestId('tajwid-r-done')).toBeVisible();
    expectClean(await audit(page), `rule done ${look}`);
    await shot(page, 'rule-done', info.project.name, look);
    expect(outside, 'no request leaves the phone').toEqual([]);
  });
}
