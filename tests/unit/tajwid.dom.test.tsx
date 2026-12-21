// @vitest-environment jsdom
import { Suspense } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Library } from '../../src/screens/library/Library';
import { Quran } from '../../src/screens/quran/Quran';
import { tajwid } from '../../src/tajwid';
import { readTajwid, TAJWID_KEY } from '../../src/tajwid/progress';
import { BackProvider } from '../../src/ui';
import { createStore, memoryBackend, type Store } from '../../src/storage/store';
import { libraryCategories, loadQuran } from '../../src/content';
import { esc, lessonById, readCourse, readQuran, type Lesson } from './tajwid-course';

// The course chunk loads lazily and cold on the first test (the page waits up to 10 s for it): give each test 15 s.
vi.setConfig({ testTimeout: 15000 });

// S33 (D-TAJWID-2): «دروس التجويد», the stand-alone course. S32's screen checks are kept where they still apply
// (the Library entry, the back way, the labels, the Latin digits, the lit words, «افتح في المصحف»); the page now
// has 11 units and 34 lessons, 4 steps per lesson, a player, a quiz, progress, practice and an about card.
// The Quran loads when a listen step opens; the failure test makes loadQuran reject once. Audio: clipUrl is
// replaced for the player tests; `fake.none` hides the real clips for the no-clip test.

const fake = vi.hoisted(() => ({ clips: {} as Record<string, string>, none: false }));

vi.mock('../../src/content', async (importOriginal) => {
  const m = await importOriginal<typeof import('../../src/content')>();
  return { ...m, loadQuran: vi.fn(m.loadQuran) };
});

vi.mock('../../src/tajwid/audio', async (importOriginal) => {
  const m = await importOriginal<typeof import('../../src/tajwid/audio')>();
  return { ...m, clipUrl: (ref: string) => fake.clips[ref] ?? (fake.none ? undefined : m.clipUrl(ref)) };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.restoreAllMocks();
  fake.clips = {};
  fake.none = false;
});

const course = () => readCourse();
const iq = (): Lesson => lessonById(course(), 'iqlab');
const byOrder = (n: number): Lesson => course().lessons.find((l) => l.order === n)!;
const first = libraryCategories[0]!;

const title = () => screen.getByRole('heading', { level: 1 }).textContent;
const shownCard = () => document.querySelector('.deck-card:not([aria-hidden])') as HTMLElement | null;
const listenCards = () => Array.from(document.querySelectorAll<HTMLElement>('[data-testid="tajwid-listen"]'));
const refOf = (card: HTMLElement) => within(card).getByTestId('tajwid-ref').textContent;

/** The card of the listen item for surah:ayah, found by its reference line (hidden deck cards included). */
function listenCard(ref: string): HTMLElement {
  const card = listenCards().find((c) => refOf(c) === ref);
  if (!card) throw new Error(`no listen card for ${ref}`);
  return card;
}

/** Waits until the Quran has loaded and the first lit word is on the page. */
async function quranShown() {
  await waitFor(() => expect(document.querySelector('mark')).not.toBeNull());
}

async function openPage(store: Store = createStore(memoryBackend())) {
  const onBack = vi.fn();
  const onNavigate = vi.fn();
  const Page = tajwid.Page;
  render(
    <BackProvider browserHistory={false}>
      <Suspense fallback={null}>
        <Page store={store} onNavigate={onNavigate} onBack={onBack} />
      </Suspense>
    </BackProvider>,
  );
  await screen.findByTestId('tajwid-index', {}, { timeout: 10000 });
  return { onBack, onNavigate, store };
}

function openLibrary(store: Store = createStore(memoryBackend())) {
  const go = vi.fn();
  render(
    <BackProvider browserHistory={false}>
      <Library store={store} onNavigate={go} onBack={vi.fn()} />
    </BackProvider>,
  );
  return { go, store };
}

/** «المصحف» on its index (nothing read yet, so it does not open a page). */
async function openMushaf(store: Store = createStore(memoryBackend())) {
  const go = vi.fn();
  render(
    <BackProvider browserHistory={false}>
      <Quran store={store} onNavigate={go} onBack={vi.fn()} />
    </BackProvider>,
  );
  await screen.findByTestId('quran-index', {}, { timeout: 10000 });
  return { go, store };
}

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const next = () => fireEvent.click(screen.getByRole('button', { name: /^التالي/ }));
const openLesson = (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }));
  expect(title()).toBe(name);
};

describe('D-TAJWID-MUSHAF-1: «دروس التجويد» lives in the Mushaf (no longer in the Library)', () => {
  it('the Mushaf index has one entry, «34 درساً» on it, and tapping it opens the page tajwid', async () => {
    const { go } = await openMushaf();
    const entry = screen.getByRole('button', { name: 'دروس التجويد' });
    expect(entry.textContent).toContain('34 درساً');
    fireEvent.click(entry);
    expect(go).toHaveBeenCalledWith('tajwid');
  });

  it('it counts the lessons done («أتممت 1») and hides «أتممت» when none is done', async () => {
    const store = createStore(memoryBackend());
    store.set(TAJWID_KEY, { done: { iqlab: { best: 3, of: 3, at: '2026-12-19' } }, last: null });
    await openMushaf(store);
    expect(screen.getByRole('button', { name: 'دروس التجويد' }).textContent).toContain('أتممت 1');
    cleanup();
    await openMushaf();
    expect(screen.getByRole('button', { name: 'دروس التجويد' }).textContent).not.toContain('أتممت');
  });

  it('the Library has no tajwid entry, on its first view, a category or a search', () => {
    openLibrary();
    expect(screen.queryByRole('button', { name: 'دروس التجويد' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(first.nm) }));
    expect(screen.queryByRole('button', { name: 'دروس التجويد' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'كل الفئات' }));
    fireEvent.change(screen.getByRole('searchbox', { name: 'بحث في الأذكار' }), { target: { value: 'الهم' } });
    expect(screen.queryByRole('button', { name: 'دروس التجويد' })).toBeNull();
  });
});

describe('S33: the course list', () => {
  it('title, the riwaya line, the review chip and its line, 11 unit headings and 34 numbered rows', async () => {
    await openPage();
    expect(title()).toBe('دروس التجويد');
    expect(screen.getByText('رواية حفص · 34 درساً')).toBeTruthy();
    expect(screen.getByText('قيد مراجعة معلّم')).toBeTruthy();
    expect(screen.getByText('من دورة «تعلَّم التجويد» المجّانية')).toBeTruthy();
    // D-TAJWID-5: «تعلّم القواعد بالأمثلة» first, D-TAJWID-3: «التجويد بالسور» next, then the 11 units
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['تعلّم القواعد بالأمثلة', 'التجويد بالسور', ...course().units.map((u) => u.title)]);
    const rows = screen.getAllByTestId('tajwid-row');
    expect(rows).toHaveLength(34);
    const lessons = [...course().lessons].sort((a, b) => a.order - b.order);
    rows.forEach((row, i) => {
      const L = lessons[i]!;
      expect(row.tagName).toBe('BUTTON');
      expect(row.getAttribute('aria-label')).toBe(L.title);
      expect(row.getAttribute('data-lesson')).toBe(L.id);
      expect(within(row).getByTestId('tajwid-num').textContent).toBe(String(L.order));
    });
  });

  it('practice is disabled with its note while no lesson is done; the continue card starts lesson 1; about is there', async () => {
    await openPage();
    expect(screen.getByRole('button', { name: 'تدرّب' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByText('أتمم درساً واحداً لتتدرّب')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'عن هذه الدروس' })).toBeTruthy();
    expect(screen.getByText(new RegExp(esc('ابدأ: ' + byOrder(1).title)))).toBeTruthy();
  });

  it('with a saved last lesson that is not done, the card says «تابع» with that lesson', async () => {
    const store = createStore(memoryBackend());
    store.set(TAJWID_KEY, { done: {}, last: 'iqlab' });
    await openPage(store);
    expect(screen.getByText(new RegExp(esc('تابع: ' + iq().title)))).toBeTruthy();
  });

  it('the page has the pull-out menu (MK1.2), not the Home bar', async () => {
    await openPage();
    expect(screen.getByRole('button', { name: 'القائمة' })).toBeTruthy();
  });
});

describe('S33: a lesson, its steps and its pages', () => {
  it('opens on the first rule page: the key line, the rule box text, 4 steps, the dots match the pages (R09)', async () => {
    await openPage();
    openLesson('الإقلاب');
    const L = iq();
    expect(screen.getByText(`الدرس ${L.order} · ${L.minutes} دقائق`)).toBeTruthy();
    for (const name of ['القاعدة', 'استمع', 'دورك', 'اختبار']) expect(screen.getByRole('button', { name })).toBeTruthy();
    expect(document.body.textContent).toContain(L.key);
    expect(screen.getAllByTestId('tajwid-rule')[0]!.textContent).toContain('قلب النون الساكنة أو التنوين');
    expect(screen.getByRole('slider', { name: `البطاقة 1 من ${L.pages.length}` })).toBeTruthy();
  });

  it('«التالي» walks the rule pages one by one, then reads «التالي: استمع» on the last one', async () => {
    await openPage();
    openLesson('الإقلاب');
    const L = iq();
    let clicks = 0;
    while (!screen.queryByRole('button', { name: 'التالي: استمع' }) && clicks < 60) {
      next();
      clicks++;
    }
    expect(screen.getByRole('button', { name: 'التالي: استمع' })).toBeTruthy();
    expect(clicks).toBe(L.pages.length - 1);
  });

  it('the Quran loads when the listen step opens: «جارٍ التحميل…» first, then the lit words in a mark', async () => {
    await openPage();
    openLesson('الإقلاب');
    click('استمع');
    expect(screen.getAllByText('جارٍ التحميل…').length).toBeGreaterThan(0);
    await quranShown();
    expect(screen.queryByText('جارٍ التحميل…')).toBeNull();
  });

  it('if the Quran cannot load, the listen cards say so in words and the rule page still shows', async () => {
    vi.mocked(loadQuran).mockRejectedValueOnce(new Error('offline'));
    await openPage();
    openLesson('الإقلاب');
    expect(screen.getAllByTestId('tajwid-rule')[0]!.textContent).toContain('قلب النون الساكنة أو التنوين');
    click('استمع');
    expect(await screen.findAllByText('تعذّر فتح الأمثلة الآن. ارجع وافتح الدرس مرة أخرى.')).not.toHaveLength(0);
    expect(document.querySelectorAll('mark')).toHaveLength(0);
  });

  it('the 2:27 listen card («من بعد») has one mark with the words 4 and 5 of our 2:27, and the reference «البقرة · 27»', async () => {
    await openPage();
    openLesson('الإقلاب');
    click('استمع');
    await quranShown();
    const card = listenCard('البقرة · 27');
    const marks = card.querySelectorAll('mark');
    expect(marks).toHaveLength(1);
    const words = readQuran().s[1]!.v[26]!.split(' ');
    expect(marks[0]!.textContent).toBe(words.slice(4, 6).join(' '));
    const item = iq().listen.find((i) => i.s === 2 && i.a === 27)!;
    expect(item.lit).toEqual([[4, 5]]);
    expect(within(card).getByTestId('tajwid-paper')).toBeTruthy();
    expect(card.textContent).toContain('البقرة · 27');
  });

  it('«افتح في المصحف» on a listen card asks the mushaf for that ayah (quran:2:27, D-S07-6)', async () => {
    const { onNavigate } = await openPage();
    openLesson('الإقلاب');
    click('استمع');
    await quranShown();
    const card = listenCard('البقرة · 27');
    fireEvent.click(within(card).getByRole('button', { name: 'افتح في المصحف', hidden: true }));
    expect(onNavigate).toHaveBeenCalledWith('quran:2:27');
  });

  it('with a clip for the ayah the player shows: play, repeat ×3, slower ×0.75 and the credit line', async () => {
    fake.clips['2:27'] = 'fake/002027.ogg';
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
    await openPage();
    openLesson('الإقلاب');
    click('استمع');
    await quranShown();
    const card = listenCard('البقرة · 27');
    const audio = card.querySelector('audio') as HTMLAudioElement;
    expect(audio, 'an audio element on the card').not.toBeNull();
    expect(audio.getAttribute('src')).toBe('fake/002027.ogg');
    expect(card.textContent).toContain('التلاوة: عاقب عزيز · حفص');
    expect(within(card).getByRole('button', { name: 'تشغيل', hidden: true })).toBeTruthy();
    expect(within(card).getByRole('button', { name: 'كرّر ثلاث مرات', hidden: true })).toBeTruthy();
    fireEvent.click(within(card).getByRole('button', { name: 'أبطأ', hidden: true }));
    expect(audio.playbackRate).toBe(0.75);
    play.mockClear();
    fireEvent.click(within(card).getByRole('button', { name: 'كرّر ثلاث مرات', hidden: true }));
    fireEvent.click(within(card).getByRole('button', { name: 'تشغيل', hidden: true }));
    expect(play).toHaveBeenCalledTimes(1);
    fireEvent(audio, new Event('ended'));
    expect(play).toHaveBeenCalledTimes(2);
    fireEvent(audio, new Event('ended'));
    expect(play).toHaveBeenCalledTimes(3);
    fireEvent(audio, new Event('ended'));
    expect(play).toHaveBeenCalledTimes(3);
  });

  it('with no clip (the empty manifest) there is no player and the line «لا يوجد تسجيل صوتي لهذه الآية بعد.»', async () => {
    fake.none = true;
    await openPage();
    openLesson('الإقلاب');
    click('استمع');
    await quranShown();
    const n = iq().listen.length;
    expect(screen.getAllByText('لا يوجد تسجيل صوتي لهذه الآية بعد.')).toHaveLength(n);
    expect(document.querySelectorAll('audio')).toHaveLength(0);
  });

  it('your turn: «قرأتها ✓» moves on to the next item; after the last one (at most 3) the quiz opens', async () => {
    await openPage();
    openLesson('الإقلاب');
    click('دورك');
    expect(screen.getAllByText('اقرأها أنت بصوتٍ مسموع').length).toBeGreaterThan(0);
    const turns = Math.min(3, iq().listen.length);
    for (let i = 0; i < turns - 1; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'قرأتها ✓' }));
      expect(screen.queryByRole('heading', { name: 'اختبار قصير' })).toBeNull();
    }
    fireEvent.click(screen.getByRole('button', { name: 'قرأتها ✓' }));
    expect(screen.getByRole('heading', { name: 'اختبار قصير' })).toBeTruthy();
    expect(screen.getByText(`${iq().title} · سؤال 1 من ${iq().quiz.length}`)).toBeTruthy();
  });
});

describe('S33: the quiz and the done card', () => {
  it('a wrong pick shows ✗ on it and ✓ on the right one, locks the four options, and shows the source «why»', async () => {
    await openPage();
    openLesson('الإقلاب');
    click('اختبار');
    const q = iq().quiz[0]!;
    const opts = screen.getAllByTestId('tajwid-option');
    const texts = opts.map((o) => o.textContent);
    const right = opts[texts.indexOf(q.options[q.answer]!)]!;
    const wrong = opts[texts.indexOf(q.options[(q.answer + 1) % 4]!)]!;
    fireEvent.click(wrong);
    expect(wrong.textContent).toContain('✗');
    expect(right.textContent).toContain('✓');
    for (const o of opts) expect(o.hasAttribute('disabled')).toBe(true);
    expect(document.body.textContent).toContain(q.why);
  });

  it('finishing with every answer right: «أحسنت!», 3 of 3, the record is saved, and «ابدأ الدرس التالي» opens lesson 13', async () => {
    const store = createStore(memoryBackend());
    await openPage(store);
    openLesson('الإقلاب');
    click('اختبار');
    const L = iq();
    for (let i = 0; i < L.quiz.length; i++) {
      const q = L.quiz[i]!;
      const opts = screen.getAllByTestId('tajwid-option');
      const texts = opts.map((o) => o.textContent);
      fireEvent.click(opts[texts.indexOf(q.options[q.answer]!)]!);
      fireEvent.click(screen.getByRole('button', { name: /^(السؤال التالي|النتيجة)$/ }));
    }
    expect(screen.getByRole('heading', { name: 'أحسنت!' })).toBeTruthy();
    expect(screen.getByText(`${L.quiz.length} من ${L.quiz.length} إجابات صحيحة`)).toBeTruthy();
    expect(screen.getByText(`أتممت درس ${L.title}`)).toBeTruthy();
    expect(readTajwid(store).done.iqlab).toEqual({ best: L.quiz.length, of: L.quiz.length, at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });
    fireEvent.click(screen.getByRole('button', { name: 'ابدأ الدرس التالي' }));
    expect(title()).toBe(byOrder(13).title);
  });
});

describe('S33: practice, about and the back way', () => {
  it('practice after one done lesson: questions only from that lesson, the result line, and the record is not changed', async () => {
    const store = createStore(memoryBackend());
    store.set(TAJWID_KEY, { done: { iqlab: { best: 3, of: 3, at: '2026-12-18' } }, last: 'iqlab' });
    await openPage(store);
    fireEvent.click(screen.getByRole('button', { name: 'تدرّب' }));
    const total = Math.min(10, iq().quiz.length);
    expect(screen.getAllByText('الإقلاب').length).toBeGreaterThan(0);
    for (let i = 0; i < total; i++) {
      // the question on show is the one whose text is on the page (practice order is seeded, not the source order)
      const q = iq().quiz.find((x) => (document.body.textContent ?? '').includes(x.q));
      expect(q, `question ${i + 1} is from the done lesson`).toBeTruthy();
      const opts = screen.getAllByTestId('tajwid-option');
      const texts = opts.map((o) => o.textContent);
      fireEvent.click(opts[texts.indexOf(q!.options[q!.answer]!)]!);
      fireEvent.click(screen.getByRole('button', { name: /^(السؤال التالي|النتيجة)$/ }));
    }
    expect(screen.getByText(new RegExp(`${total} من ${total}`))).toBeTruthy();
    expect(screen.getByRole('button', { name: 'تمارين جديدة' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'عُد إلى الدروس' })).toBeTruthy();
    expect(readTajwid(store).done.iqlab).toEqual({ best: 3, of: 3, at: '2026-12-18' });
    fireEvent.click(screen.getByRole('button', { name: 'رجوع' }));
    expect(title()).toBe('دروس التجويد');
  });

  it('the about card: the course, Mohamed Idris, dartajweed.com, 0BSD, Tanzil, the reciter, CC0 and the clip count; no link', async () => {
    const { onBack } = await openPage();
    fireEvent.click(screen.getByRole('button', { name: 'عن هذه الدروس' }));
    const text = document.body.textContent ?? '';
    for (const part of [/تعلَّم التجويد/, /Mohamed Idris/, /dartajweed\.com/, /0BSD/, /Tanzil/, /tanzil\.net/, /عاقب عزيز/, /CC0/, /\d+ \/ 139/]) {
      expect(text, String(part)).toMatch(part);
    }
    expect(document.querySelectorAll('a[href]')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'رجوع' }));
    expect(title()).toBe('دروس التجويد');
    expect(onBack).not.toHaveBeenCalled();
  });

  it('back goes lesson → list, then list → onBack; the list never quits by itself (R14)', async () => {
    const { onBack } = await openPage();
    openLesson('الإقلاب');
    fireEvent.click(screen.getByRole('button', { name: 'رجوع' }));
    expect(title()).toBe('دروس التجويد');
    expect(screen.getAllByTestId('tajwid-row')).toHaveLength(34);
    expect(onBack).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'رجوع' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('every button has a label, and no digit outside the paper is Arabic-Indic (R21)', async () => {
    await openPage();
    openLesson('الإقلاب');
    click('استمع');
    await quranShown();
    for (const b of Array.from(document.querySelectorAll('button'))) {
      const name = (b.getAttribute('aria-label') || b.textContent || '').trim();
      expect(name, b.outerHTML.slice(0, 120)).not.toBe('');
    }
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const bad: string[] = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = n.textContent ?? '';
      if (/[\u0660-\u0669\u06F0-\u06F9]/.test(t) && !n.parentElement?.closest('[data-testid="tajwid-paper"]')) bad.push(t.trim());
    }
    expect(bad).toEqual([]);
  });
});
