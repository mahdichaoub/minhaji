import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { test, type Page } from '@playwright/test';

// The pictures and measurements of docs/v23-guide (Mahdi, 15 Dec 21:58: "28 pictures of v23 at 412×915, one per
// state" and "for 27 screen states, every visible element's final size, font, colour, background, radius, padding,
// border, shadow"). v23 (reference/v23, served as it is) on Tue 15 Dec 2026 at 13:30 (day) and 20:30 (night),
// touch on. It runs only while docs/v23-guide/.capture exists, so the everyday checks don't pay for it.
// A capture, not a check: it never fails on what v23 shows; a state it can't reach is written down in its notes.

const REF = 'reference/v23/';
const OUT = 'screens/v23-guide';
const DAY = new Date(2026, 11, 15, 13, 30);
const NIGHT = new Date(2026, 11, 15, 20, 30);

const capturing = () => existsSync('docs/v23-guide/.capture');

async function serveV23(page: Page) {
  await page.route('**/v23/**', (route) => {
    const file = new URL(route.request().url()).pathname.split('/').pop() || 'index.html';
    const type = file.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8';
    return route.fulfill({ body: readFileSync(REF + file), contentType: type });
  });
}

async function open(page: Page, at: Date) {
  await page.clock.setFixedTime(at);
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
  await serveV23(page);
  await page.goto('/v23/index.html');
  await page.waitForTimeout(2500);
  await page.evaluate(() => document.fonts.ready).catch(() => undefined);
}

const notes: Record<string, string> = {};

/** Tap the first visible element that matches, and wait for its moves to end. */
async function tap(page: Page, selector: string, state: string) {
  const el = page.locator(selector).filter({ visible: true }).first();
  try {
    await el.scrollIntoViewIfNeeded({ timeout: 3000 });
    await el.click({ timeout: 4000 });
  } catch {
    notes[state] = `${notes[state] ?? ''} could not tap ${selector};`.trim();
  }
  await page.waitForTimeout(1400);
}

/** Every visible element's final look, as Chromium computed it. */
async function measure(page: Page) {
  return page.evaluate(() => {
    const W = innerWidth, H = innerHeight;
    const name = (e: Element) => {
      const id = e.id ? `#${e.id}` : '';
      const cls = typeof e.className === 'string' && e.className.trim() ? `.${e.className.trim().split(/\s+/).slice(0, 2).join('.')}` : '';
      return `${e.tagName.toLowerCase()}${id}${cls}`;
    };
    const path = (e: Element) => {
      const parts: string[] = [];
      for (let x: Element | null = e; x && x !== document.body && parts.length < 3; x = x.parentElement) parts.unshift(name(x));
      return parts.join(' > ');
    };
    const hidden = (e: Element) => {
      for (let x: Element | null = e; x; x = x.parentElement) {
        const s = getComputedStyle(x);
        if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0 || x.getAttribute('aria-hidden') === 'true' && x.classList.contains('page')) return true;
      }
      return false;
    };
    const out: Record<string, string>[] = [];
    for (const e of Array.from(document.body.querySelectorAll('*'))) {
      if (out.length >= 260) break;
      if (['SCRIPT', 'STYLE', 'PATH', 'CIRCLE', 'RECT', 'LINE', 'G', 'POLYLINE', 'POLYGON', 'ELLIPSE', 'DEFS', 'STOP', 'LINEARGRADIENT', 'RADIALGRADIENT', 'USE'].includes(e.tagName.toUpperCase())) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 1 || r.height < 1 || r.right <= 0 || r.bottom <= 0 || r.left >= W || r.top >= H) continue;
      if (hidden(e)) continue;
      const s = getComputedStyle(e);
      const own = Array.from(e.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent ?? '').join(' ').replace(/\s+/g, ' ').trim();
      const boxy = s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none' || parseFloat(s.borderTopWidth) > 0 || s.boxShadow !== 'none';
      const kind = ['BUTTON', 'IMG', 'svg', 'INPUT', 'H1', 'H2', 'H3', 'NAV'].includes(e.tagName);
      if (!own && !boxy && !kind && e.tagName !== 'svg') continue;
      out.push({
        sel: path(e),
        text: own.slice(0, 60) || (e.getAttribute('aria-label') ?? '').slice(0, 60),
        box: `${Math.round(r.x)}, ${Math.round(r.y)}, ${Math.round(r.width)} × ${Math.round(r.height)}`,
        font: `${s.fontSize} / ${s.lineHeight}, ${s.fontWeight}, ${s.fontFamily.split(',')[0]!.replace(/"/g, '')}`,
        color: s.color,
        bg: [s.backgroundColor === 'rgba(0, 0, 0, 0)' ? '' : s.backgroundColor, s.backgroundImage === 'none' ? '' : s.backgroundImage.slice(0, 140)].filter(Boolean).join(' + '),
        radius: s.borderRadius === '0px' ? '' : s.borderRadius,
        padding: s.padding === '0px' ? '' : s.padding,
        border: parseFloat(s.borderTopWidth) > 0 || parseFloat(s.borderBottomWidth) > 0 ? `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}${s.borderBottomWidth !== s.borderTopWidth ? ` (bottom ${s.borderBottomWidth} ${s.borderBottomColor})` : ''}` : '',
        shadow: s.boxShadow === 'none' ? '' : s.boxShadow,
      });
    }
    return out;
  });
}

async function keep(page: Page, state: string, note = '') {
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/${state}.jpg`, type: 'jpeg', quality: 86, scale: 'css' });
  const elements = await measure(page).catch(() => []);
  writeFileSync(`${OUT}/${state}.json`, JSON.stringify({ name: state, note: `${note} ${notes[state] ?? ''}`.trim(), elements }));
}

async function deckCard(page: Page, k: number) {
  await page.locator('#hdeck').evaluate((d, i) => {
    const c = d.children[i] as HTMLElement | undefined;
    if (c) d.scrollTo({ left: c.offsetLeft - (d.clientWidth - c.offsetWidth) / 2, behavior: 'instant' as ScrollBehavior });
  }, k).catch(() => undefined);
  await page.waitForTimeout(900);
}

test.describe('v23 guide pictures', () => {
  test.beforeEach(({}, info) => {
    test.skip(!capturing(), 'only while docs/v23-guide/.capture exists');
    test.skip(info.project.name !== 'phone-412x915', 'the guide is at 412×915');
    test.setTimeout(150_000);
  });

  test('home and its cards', async ({ page }) => {
    await open(page, DAY);
    await keep(page, 'home', 'Home at 13:30, first card.');
    for (let k = 1; k <= 4; k += 1) {
      await deckCard(page, k);
      await keep(page, `home-card${k + 1}`, `Home at 13:30, card ${k + 1} of the deck.`);
    }
    await deckCard(page, 0);
    await tap(page, '.bell', 'bell');
    await keep(page, 'bell', 'The bell pressed: the alerts.');
  });

  test('home at night', async ({ page }) => {
    await open(page, NIGHT);
    await keep(page, 'home-night', 'Home at 20:30.');
  });

  test('today and the menu', async ({ page }) => {
    await open(page, DAY);
    await tap(page, '.nav button[data-v="today"]', 'menu-closed-today');
    await keep(page, 'menu-closed-today', '«مهامي» with the menu folded into its round button.');
    await tap(page, '#navFab', 'menu-open');
    await keep(page, 'menu-open', 'The round button pressed: the menu open.');
    await tap(page, '#navFab', 'today-list');
    await page.locator('#list').evaluate((e) => e.scrollIntoView({ block: 'start' })).catch(() => undefined);
    await page.waitForTimeout(800);
    await keep(page, 'today-list', '«مهامي» as a list, scrolled to the list.');
    await tap(page, '#tvt', 'today-cards');
    await keep(page, 'today-cards', '«مهامي» as cards.');
    await tap(page, '#tvt', 'today-sheet');
    await tap(page, '#vToday [data-a="sheet"]', 'today-sheet');
    await keep(page, 'today-sheet', 'A task pressed: its sheet.');
  });

  test('guided mode and what is not done', async ({ page }) => {
    await open(page, DAY);
    await tap(page, '.nav button[data-v="today"]', 'today-guided');
    await tap(page, '#vToday [data-a="gstart"]', 'today-guided');
    await keep(page, 'today-guided', '«▶ ابدأ» pressed: guided mode.');
  });

  test('not done list', async ({ page }) => {
    await open(page, DAY);
    await tap(page, '[data-a="mlopen"]', 'today-not-done');
    await keep(page, 'today-not-done', '«القائمة» on Home pressed: what is not done today.');
  });

  test('library', async ({ page }) => {
    await open(page, DAY);
    await tap(page, '.nav button[data-v="lib"]', 'lib');
    await keep(page, 'lib', '«المكتبة».');
    await tap(page, '#vLib [data-a="cat"]', 'lib-category');
    await keep(page, 'lib-category', 'The first category pressed.');
    await tap(page, '#vLib [data-a="lopen"]', 'lib-detail');
    await keep(page, 'lib-detail', 'The first item of the category pressed.');
  });

  test('progress and settings', async ({ page }) => {
    await open(page, DAY);
    await tap(page, '.nav button[data-v="dash"]', 'progress');
    await keep(page, 'progress', '«تقدّمي».');
    await open(page, DAY);
    await tap(page, '.nav button[data-v="set"]', 'set-prog');
    await tap(page, '[data-a="stab"][data-k="prog"]', 'set-prog');
    await keep(page, 'set-prog', '«برنامجي», tab «أذكاري وبرنامجي».');
    await tap(page, '[data-a="stab"][data-k="salat"]', 'set-salat');
    await keep(page, 'set-salat', '«برنامجي», tab «الصلاة والتنبيهات».');
    await tap(page, '[data-a="stab"][data-k="time"]', 'set-time');
    await keep(page, 'set-time', '«برنامجي», tab «وقتي».');
  });

  test('quran', async ({ page }) => {
    await open(page, DAY);
    await tap(page, '#qLink', 'quran-read');
    await page.waitForTimeout(1500);
    await keep(page, 'quran-read', 'The Quran shortcut on Home pressed: the reader.');
    await tap(page, '#qTh', 'quran-read-night');
    await keep(page, 'quran-read-night', 'The reader in its night look.');
    await tap(page, '#qTh', 'quran-list');
    await tap(page, '[data-a="qlist"]', 'quran-list');
    await keep(page, 'quran-list', 'The reader\'s list button pressed: the surahs.');
  });

  test('nawawi', async ({ page }) => {
    await open(page, DAY);
    await tap(page, '.qa [data-a="nwopen"]', 'nawawi');
    await page.waitForTimeout(1200);
    await keep(page, 'nawawi', 'The Nawawi shortcut on Home pressed.');
    await tap(page, '[data-a="nwlist"]', 'nawawi-hadith');
    await tap(page, '.qrow[data-a="nwopen"]', 'nawawi-hadith');
    await keep(page, 'nawawi-hadith', 'The list, then hadith 1 pressed.');
  });

  test('tasbih and calendar', async ({ page }) => {
    await open(page, DAY);
    await tap(page, '.qa [data-a="tsb"]', 'tasbih');
    await keep(page, 'tasbih', 'The tasbih shortcut on Home pressed.');
    await open(page, DAY);
    await tap(page, '.qa [data-a="cal"]', 'calendar');
    await keep(page, 'calendar', 'The calendar shortcut on Home pressed.');
  });
});
