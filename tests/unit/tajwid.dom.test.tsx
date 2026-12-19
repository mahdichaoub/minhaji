// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Library } from '../../src/screens/library/Library';
import { Tajwid } from '../../src/screens/tajwid/Tajwid';
import { BackProvider } from '../../src/ui';
import { createStore, memoryBackend } from '../../src/storage/store';
import { loadQuran, libraryCategories, tajwid } from '../../src/content';
import { exampleWords, tajwidLessons } from '../../src/core/tajwid';

// S32 (D-TAJWID-1): «دروس التجويد». The Library's first view has one entry; the page lists 23 lessons in 6 units; a
// lesson is a deck of its rule card and its examples; the back arrow goes lesson → list → Library; never quits.
// The Quran is loaded only when a lesson opens (the failure test makes loadQuran reject, once).

vi.mock('../../src/content', async (importOriginal) => {
  const m = await importOriginal<typeof import('../../src/content')>();
  return { ...m, loadQuran: vi.fn(m.loadQuran) };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const Q = await loadQuran();
const LESSONS = tajwidLessons(tajwid.units);
const byId = (id: string) => LESSONS.find((l) => l.id === id)!;
const IQLAB_FIRST = exampleWords(Q, byId('iqlab').ex[0]!); // 2:18 [0,1] as the draft gives it
const first = libraryCategories[0]!;

const title = () => screen.getByRole('heading', { level: 1 }).textContent;
const cards = () => Array.from(document.querySelectorAll('.deck-card'));

function openTajwid() {
  const onBack = vi.fn();
  const onNavigate = vi.fn();
  render(
    <BackProvider browserHistory={false}>
      <Tajwid onNavigate={onNavigate} onBack={onBack} />
    </BackProvider>,
  );
  return { onBack, onNavigate };
}

function openLibrary() {
  const go = vi.fn();
  render(
    <BackProvider browserHistory={false}>
      <Library store={createStore(memoryBackend())} onNavigate={go} onBack={vi.fn()} />
    </BackProvider>,
  );
  return { go };
}

describe('S32: the Library entry «دروس التجويد»', () => {
  it('the first view has one entry with the riwaya line, and tapping it opens the page tajwid', () => {
    const { go } = openLibrary();
    const entry = screen.getByRole('button', { name: 'دروس التجويد' });
    expect(entry.textContent).toContain('رواية حفص · 23 درساً');
    fireEvent.click(entry);
    expect(go).toHaveBeenCalledWith('tajwid');
  });

  it('the entry is gone when a category is open, and when a search is typed', () => {
    openLibrary();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(first.nm) }));
    expect(screen.queryByRole('button', { name: 'دروس التجويد' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'كل الفئات' }));
    expect(screen.getByRole('button', { name: 'دروس التجويد' })).toBeTruthy();
    fireEvent.change(screen.getByRole('searchbox', { name: 'بحث في الأذكار' }), { target: { value: 'الهم' } });
    expect(screen.queryByRole('button', { name: 'دروس التجويد' })).toBeNull();
  });
});

describe('S32: «دروس التجويد», the lesson list', () => {
  it('title, the riwaya line, the review note, 6 unit headings and 23 numbered rows, each a labelled button', () => {
    openTajwid();
    expect(title()).toBe('دروس التجويد');
    expect(screen.getByText('رواية حفص · 23 درساً')).toBeTruthy();
    expect(screen.getByText('الدروس قيد المراجعة من معلّم تجويد مؤهَّل.')).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(tajwid.units.map((u) => u.nm));
    const rows = screen.getAllByTestId('tajwid-row');
    expect(rows).toHaveLength(23);
    rows.forEach((row, i) => {
      const L = LESSONS[i]!;
      expect(row.tagName).toBe('BUTTON');
      expect(row.getAttribute('aria-label')).toBe(L.nm);
      expect(row.getAttribute('data-lesson')).toBe(L.id);
      expect(within(row).getByTestId('tajwid-num').textContent).toBe(String(L.n));
    });
  });
});

describe('S32: a lesson in the page', () => {
  it('title is the lesson name, the unit and number lines show, and the deck is the rule card then the examples', async () => {
    openTajwid();
    fireEvent.click(screen.getByRole('button', { name: 'الإقلاب' }));
    expect(title()).toBe('الإقلاب');
    expect(screen.getByText('الوحدة: النون الساكنة والتنوين')).toBeTruthy();
    expect(screen.getByText('الدرس 8 من 23')).toBeTruthy();
    expect(screen.queryByTestId('tajwid-index')).toBeNull();
    expect(cards()).toHaveLength(4); // rule + 3 examples
    const rule = screen.getByTestId('tajwid-rule');
    expect(within(rule).getByRole('heading', { name: 'القاعدة' })).toBeTruthy();
    expect(rule.textContent).toContain('نصّ القاعدة يُضاف بعد مراجعته من معلّم تجويد مؤهَّل.');
    // the Quran loads only now: while it loads, the example card says so
    expect(screen.getAllByText('جارٍ التحميل…').length).toBeGreaterThan(0);
    const ex1 = screen.getAllByTestId('tajwid-example')[0]!;
    await waitFor(() => expect(ex1.querySelectorAll('mark')).toHaveLength(1));
    expect(ex1.querySelector('mark')!.textContent).toBe(IQLAB_FIRST.lit);
    expect(ex1.querySelector('[data-testid="tajwid-paper"]')!.textContent).toBe(Q.s[1]!.v[17]);
    expect(within(ex1).getByTestId('tajwid-ref').textContent).toBe('البقرة · 18');
    expect(ex1.textContent).toContain('مثال قيد المراجعة');
    expect(screen.queryByText('جارٍ التحميل…')).toBeNull();
  });

  it('a lesson with no examples (intro) is a deck of one: the rule card only', () => {
    openTajwid();
    fireEvent.click(screen.getByRole('button', { name: 'تعريف التجويد' }));
    expect(cards()).toHaveLength(1);
    expect(screen.getAllByTestId('tajwid-rule')).toHaveLength(1);
    expect(screen.queryByTestId('tajwid-example')).toBeNull();
  });

  it('if the Quran cannot load, the examples say so in words and the rule card still shows', async () => {
    vi.mocked(loadQuran).mockRejectedValueOnce(new Error('offline'));
    openTajwid();
    fireEvent.click(screen.getByRole('button', { name: 'الإقلاب' }));
    expect(await screen.findAllByText('تعذّر فتح الأمثلة الآن. ارجع وافتح الدرس مرة أخرى.')).not.toHaveLength(0);
    expect(screen.getByTestId('tajwid-rule')).toBeTruthy();
    expect(document.querySelectorAll('mark')).toHaveLength(0);
  });

  it('«افتح في المصحف» asks the mushaf for the ayah (quran:2:18)', () => {
    const { onNavigate } = openTajwid();
    fireEvent.click(screen.getByRole('button', { name: 'الإقلاب' }));
    // The deck shows the rule card first and hides the others from screen readers, so move to example 1 first.
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowLeft' });
    const ex1 = screen.getAllByTestId('tajwid-example')[0]!;
    fireEvent.click(within(ex1).getByRole('button', { name: 'افتح في المصحف' }));
    expect(onNavigate).toHaveBeenCalledWith('quran:2:18');
  });

  it('back goes lesson → list, then list → Library (onBack); the list never quits by itself (R14)', () => {
    const { onBack } = openTajwid();
    fireEvent.click(screen.getByRole('button', { name: 'الإقلاب' }));
    fireEvent.click(screen.getByRole('button', { name: 'رجوع' }));
    expect(title()).toBe('دروس التجويد');
    expect(screen.getAllByTestId('tajwid-row')).toHaveLength(23);
    expect(onBack).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'رجوع' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('every button has a label, and no digit outside the paper is Arabic-Indic (R21)', async () => {
    openTajwid();
    fireEvent.click(screen.getByRole('button', { name: 'الإقلاب' }));
    await waitFor(() => expect(document.querySelector('mark')).not.toBeNull());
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
