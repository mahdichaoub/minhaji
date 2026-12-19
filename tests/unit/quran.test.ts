import { describe, expect, it } from 'vitest';
import { allahWords, loadQuran, type QuranData } from '../../src/content';
import {
  bare, emptyKhatma, emptyQuranDay, juzOfPage, khatmaCount, khatmaPercent, khatmaTarget, markRead, markUnread, mushafDigits,
  pageBlocks, pageOf, PAGES, placeOfLink, redWords, resumePlace, searchSurahs, type Khatma,
} from '../../src/core/quran';
import { createStore, memoryBackend } from '../../src/storage/store';
import {
  DEFAULT_QURAN_OPTIONS, KHATMA_KEY, LAST_KEY, loadKhatma, loadLast, loadMark, loadQuranDay, loadQuranOptions, MARK_KEY,
  QURAN_OPTIONS_KEY, quranDayKey, saveKhatma, saveLast, saveMark, saveQuranDay, saveQuranOptions,
} from '../../src/storage/quran';

const Q: QuranData = await loadQuran();

describe('pages and juz (Madani mushaf, 604 pages)', () => {
  it('finds the page of an ayah', () => {
    expect(pageOf(Q, 1, 1)).toBe(1);
    expect(pageOf(Q, 2, 1)).toBe(2);
    expect(pageOf(Q, 2, 5)).toBe(2);
    expect(pageOf(Q, 2, 6)).toBe(3);
    expect(pageOf(Q, 3, 1)).toBe(50);
    expect(pageOf(Q, 9, 1)).toBe(187);
    expect(pageOf(Q, 114, 6)).toBe(PAGES);
  });
  it('finds the juz of a page', () => {
    expect(juzOfPage(Q, 1)).toBe(1);
    expect(juzOfPage(Q, 22)).toBe(2); // 2:142 starts juz 2 on page 22
    expect(juzOfPage(Q, PAGES)).toBe(30);
  });
});

describe('what a page holds', () => {
  it('page 1: Al-Fatiha with its banner and no separate basmala (it is its first ayah)', () => {
    const b = pageBlocks(Q, 1);
    expect(b[0]).toMatchObject({ kind: 'surah', s: 1, name: 'الفاتحة', count: 7 });
    expect(b.some((x) => x.kind === 'basmala')).toBe(false);
    const text = b.find((x) => x.kind === 'text');
    expect(text?.kind === 'text' && text.ayat.map((a) => a.a)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
  it('page 2: Al-Baqara 1–5 with the basmala taken from the data', () => {
    const b = pageBlocks(Q, 2);
    expect(b.map((x) => x.kind)).toEqual(['surah', 'basmala', 'text']);
    expect(b[1]).toEqual({ kind: 'basmala', text: Q.s[0]!.v[0] });
    expect(b[2]!.kind === 'text' && b[2]!.ayat.length).toBe(5);
  });
  it('At-Tawba starts with no basmala', () => {
    const b = pageBlocks(Q, 187);
    const i = b.findIndex((x) => x.kind === 'surah' && x.s === 9);
    expect(i).toBeGreaterThanOrEqual(0);
    expect(b[i + 1]?.kind).toBe('text');
  });
  it('the last page holds the last three surahs, each with its banner and basmala', () => {
    const b = pageBlocks(Q, PAGES);
    expect(b.filter((x) => x.kind === 'surah').map((x) => x.kind === 'surah' && x.s)).toEqual([112, 113, 114]);
    expect(b.filter((x) => x.kind === 'basmala')).toHaveLength(3);
  });
  it('every ayah of the Quran is on exactly one page', () => {
    let n = 0;
    for (let p = 1; p <= PAGES; p++) for (const x of pageBlocks(Q, p)) if (x.kind === 'text') n += x.ayat.length;
    expect(n).toBe(Q.s.reduce((a, s) => a + s.v.length, 0));
  });
});

describe('search, links and the red words', () => {
  it('searches a surah by number or by name, with or without hamza and marks', () => {
    expect(searchSurahs(Q, '')).toHaveLength(114);
    expect(searchSurahs(Q, '18')).toEqual([18]);
    expect(searchSurahs(Q, 'الكهف')).toEqual([18]);
    expect(searchSurahs(Q, 'الانعام')).toEqual([6]);
    expect(searchSurahs(Q, 'zzz')).toEqual([]);
  });
  it('reads a Quran link of a worship card as a surah and ayah', () => {
    expect(placeOfLink('https://quran.com/18')).toEqual({ s: 18, a: 1 });
    expect(placeOfLink('https://quran.com/2/285-286')).toEqual({ s: 2, a: 285 });
    expect(placeOfLink('https://example.com')).toBeNull();
    expect(placeOfLink(undefined)).toBeNull();
  });
  it('colours the forms of «الله» red, with their marks (v23 line 2537)', () => {
    expect(allahWords).toContain('الله');
    const basmala = Q.s[0]!.v[0]!;
    const w = redWords(basmala, allahWords);
    expect(w.map((x) => x.red)).toEqual([false, true, true, false]);
    expect(w.map((x) => x.w).join(' ')).toBe(basmala);
    expect(bare('ٱللَّهِ')).toBe('الله');
  });
  it('writes mushaf numbers in Arabic-Indic digits', () => {
    expect(mushafDigits(286)).toBe('٢٨٦');
  });
});

describe('where the Quran opens again', () => {
  const mark = { pg: 40, s: 2, a: 255, t: 200 };
  const last = { pg: 12, s: 2, a: 75, t: 100 };
  it('at the bookmark when it is newer', () => expect(resumePlace(mark, last)).toEqual({ pg: 40, s: 2, a: 255 }));
  it('at the exact ayah of the last reading when that is newer (must-keep gap)', () =>
    expect(resumePlace({ ...mark, t: 50 }, last)).toEqual({ pg: 12, s: 2, a: 75 }));
  it('on the index when nothing is saved', () => expect(resumePlace(null, null)).toBeNull());
});

describe('khatma and its daily target (new item, acceptance)', () => {
  const read = (pages: number[]): Khatma => {
    let k = emptyKhatma();
    for (const p of pages) k = { ...k, b: k.b.slice(0, p - 1) + '1' + k.b.slice(p) };
    return { ...k, st: '2026-12-01' };
  };
  it('counts pages and the percent', () => {
    const k = read([1, 2, 3]);
    expect(khatmaCount(k)).toBe(3);
    expect(khatmaPercent(read(Array.from({ length: 302 }, (_, i) => i + 1)))).toBe(50);
  });
  it('a fresh khatma of 30 days asks 21 pages a day', () => {
    expect(khatmaTarget(emptyKhatma(), emptyQuranDay(), '2026-12-15', 30)).toBe(21);
  });
  it('shares the pages left over the days left (today’s new pages still count as left)', () => {
    const k = read(Array.from({ length: 100 }, (_, i) => i + 1)); // started 1 Dec, 100 read
    // on 15 Dec: 14 days used, 16 left; 504 left + 0 today → 32
    expect(khatmaTarget(k, emptyQuranDay(), '2026-12-15', 30)).toBe(32);
    // after reading 10 new today the target stays the same
    expect(khatmaTarget(read(Array.from({ length: 110 }, (_, i) => i + 1)), { pg: [], pk: 10 }, '2026-12-15', 30)).toBe(32);
    // past the last day: all that is left, today
    expect(khatmaTarget(k, emptyQuranDay(), '2027-02-01', 30)).toBe(504);
  });
  it('marks a page read and takes it back', () => {
    const r = markRead(emptyKhatma(), emptyQuranDay(), 5, '2026-12-15', 30);
    expect(r.event).toBe('read');
    expect(r.k.st).toBe('2026-12-15');
    expect(khatmaCount(r.k)).toBe(1);
    expect(r.d).toEqual({ pg: [5], pk: 1 });
    expect(markRead(r.k, r.d, 5, '2026-12-15', 30).event).toBe('none');
    const u = markUnread(r.k, r.d, 5);
    expect(khatmaCount(u.k)).toBe(0);
    expect(u.d).toEqual({ pg: [], pk: 0 });
  });
  it('says when today’s target is reached', () => {
    let k = emptyKhatma(), d = emptyQuranDay(), last = '';
    for (let p = 1; p <= 21; p++) ({ k, d, event: last } = markRead(k, d, p, '2026-12-15', 30));
    expect(last).toBe('target');
  });
  it('page 604 of 604 completes the khatma and starts a new one', () => {
    const k = read(Array.from({ length: PAGES - 1 }, (_, i) => i + 1));
    const r = markRead(k, emptyQuranDay(), PAGES, '2026-12-15', 30);
    expect(r.event).toBe('khatma');
    expect(r.k).toEqual({ b: '0'.repeat(PAGES), n: 1, st: null });
  });
});

describe('records (R03) and their defaults', () => {
  it('saves and reads the bookmark, last reading, khatma, day pages and options', () => {
    const store = createStore(memoryBackend());
    expect(loadMark(store)).toBeNull();
    expect(loadLast(store)).toBeNull();
    expect(loadKhatma(store)).toEqual(emptyKhatma());
    expect(loadQuranDay(store, '2026-12-15')).toEqual(emptyQuranDay());
    expect(loadQuranOptions(store)).toEqual({ theme: 'cream', red: true, size: 26, days: 30, speed: 'medium', tafsir: 'muyassar', tafsirSeen: false });
    expect(DEFAULT_QURAN_OPTIONS.days).toBe(30);

    saveMark(store, { s: 2, a: 255, pg: 42, t: 1 });
    saveLast(store, { pg: 12, s: 2, a: 75, n: 'البقرة', t: 2 });
    const k = markRead(emptyKhatma(), emptyQuranDay(), 3, '2026-12-15', 30);
    saveKhatma(store, k.k);
    saveQuranDay(store, '2026-12-15', k.d);
    saveQuranOptions(store, { theme: 'night', red: false, size: 30, days: 60, speed: 'fast', tafsir: 'mukhtasar', tafsirSeen: true });
    expect(store.keys().sort()).toEqual([KHATMA_KEY, LAST_KEY, QURAN_OPTIONS_KEY, MARK_KEY, quranDayKey('2026-12-15')].sort());
    expect(loadMark(store)).toEqual({ s: 2, a: 255, pg: 42, t: 1 });
    expect(loadLast(store)).toEqual({ pg: 12, s: 2, a: 75, n: 'البقرة', t: 2 });
    expect(khatmaCount(loadKhatma(store))).toBe(1);
    expect(loadQuranDay(store, '2026-12-15')).toEqual({ pg: [3], pk: 1 });
    expect(loadQuranOptions(store)).toEqual({ theme: 'night', red: false, size: 30, days: 60, speed: 'fast', tafsir: 'mukhtasar', tafsirSeen: true });
    saveMark(store, null);
    expect(loadMark(store)).toBeNull();
  });
  it('ignores broken values', () => {
    const store = createStore(memoryBackend());
    store.set(KHATMA_KEY, { b: '01', n: 2 });
    store.set(QURAN_OPTIONS_KEY, { theme: 'pink', size: 99, days: 7 });
    store.set(MARK_KEY, { s: 200, a: 1, pg: 1 });
    expect(loadKhatma(store)).toEqual(emptyKhatma(2));
    expect(loadQuranOptions(store)).toEqual(DEFAULT_QURAN_OPTIONS);
    expect(loadMark(store)).toBeNull();
  });
});
