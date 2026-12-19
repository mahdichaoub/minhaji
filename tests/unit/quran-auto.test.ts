import { describe, expect, it } from 'vitest';
import { loadQuran, type QuranData } from '../../src/content';
import { PAGES, pageBlocks } from '../../src/core/quran';
import {
  AUTO_SPEEDS, autoNext, ayahMs, isAutoSpeed, MIN_AYAH_MS, pageAyat, SPEED_NAMES, startIndex, wordCount, WORDS_PER_MIN,
} from '../../src/core/quran-auto';
import { createStore, memoryBackend } from '../../src/storage/store';
import { DEFAULT_QURAN_OPTIONS, loadQuranOptions, QURAN_OPTIONS_KEY, saveQuranOptions } from '../../src/storage/quran';

const Q: QuranData = await loadQuran();

describe('D-AUTO-1: automatic reading, pure rules', () => {
  // Mahdi, 16 Dec 22:47: "It work but the speed must be faster". Average time for one page, all 604 pages.
  it('reads a page in about 1 min 15 s, 50 s or 35 s (slow, medium, fast)', () => {
    const avg = (sp: (typeof AUTO_SPEEDS)[number]) => {
      let ms = 0;
      for (let n = 1; n <= PAGES; n++) for (const a of pageAyat(Q, n)) ms += ayahMs(a.text, sp);
      return ms / PAGES / 1000;
    };
    const [slow, medium, fast] = AUTO_SPEEDS.map(avg) as [number, number, number];
    console.log(`seconds per page: slow ${slow.toFixed(1)}, medium ${medium.toFixed(1)}, fast ${fast.toFixed(1)}`);
    expect(slow).toBeLessThan(90);
    expect(medium).toBeLessThan(60);
    expect(fast).toBeLessThan(42);
    expect(fast).toBeGreaterThan(20);
  });

  it('has three speeds, slow to fast, each with an Arabic name', () => {
    expect(AUTO_SPEEDS).toEqual(['slow', 'medium', 'fast']);
    expect(WORDS_PER_MIN.slow).toBeLessThan(WORDS_PER_MIN.medium);
    expect(WORDS_PER_MIN.medium).toBeLessThan(WORDS_PER_MIN.fast);
    expect(Object.values(SPEED_NAMES)).toEqual(['بطيء', 'متوسط', 'سريع']);
    expect(isAutoSpeed('fast')).toBe(true);
    expect(isAutoSpeed('turbo')).toBe(false);
  });

  it('keeps an ayah lit by its number of words, never less than 2 seconds', () => {
    expect(wordCount('  a  b\tc\n')).toBe(3);
    const long = Array.from({ length: 40 }, () => 'و').join(' ');
    expect(ayahMs(long, 'medium')).toBe(Math.round((40 * 60000) / WORDS_PER_MIN.medium));
    expect(ayahMs(long, 'slow')).toBeGreaterThan(ayahMs(long, 'medium'));
    expect(ayahMs(long, 'fast')).toBeLessThan(ayahMs(long, 'medium'));
    expect(ayahMs('و', 'fast')).toBe(MIN_AYAH_MS);
  });

  it('reads a page ayah by ayah, in order, from the Quran text itself', () => {
    const p1 = pageAyat(Q, 1);
    expect(p1.map((p) => `${p.s}:${p.a}`)).toEqual(['1:1', '1:2', '1:3', '1:4', '1:5', '1:6', '1:7']);
    expect(p1[0]!.text).toBe(Q.s[0]!.v[0]);
    // a page with a surah start: banners and the basmala are not stops
    const n = pageBlocks(Q, 50).filter((b) => b.kind === 'text').reduce((t, b) => t + (b.kind === 'text' ? b.ayat.length : 0), 0);
    expect(pageAyat(Q, 50)).toHaveLength(n);
    expect(pageAyat(Q, 50).some((p) => p.s === 3 && p.a === 1)).toBe(true);
  });

  it('starts where the reader is on the page, else at its first ayah', () => {
    const p = pageAyat(Q, 1);
    expect(startIndex(p, { s: 1, a: 4 })).toBe(3);
    expect(startIndex(p, { s: 2, a: 10 })).toBe(0);
    expect(startIndex(p, null)).toBe(0);
  });

  it('goes to the next ayah, then the next page, and stops after the last page', () => {
    expect(autoNext(7, 2, 1)).toEqual({ kind: 'ayah', idx: 3 });
    expect(autoNext(7, 6, 1)).toEqual({ kind: 'page', page: 2 });
    expect(autoNext(3, 2, PAGES)).toEqual({ kind: 'end' });
  });
});

describe('D-AUTO-1: the chosen speed is kept with the page options', () => {
  it('defaults to medium, keeps a valid speed and drops an unknown one', () => {
    const store = createStore(memoryBackend());
    expect(DEFAULT_QURAN_OPTIONS.speed).toBe('medium');
    expect(loadQuranOptions(store).speed).toBe('medium');
    saveQuranOptions(store, { ...DEFAULT_QURAN_OPTIONS, speed: 'slow' });
    expect(loadQuranOptions(store).speed).toBe('slow');
    store.set(QURAN_OPTIONS_KEY, { theme: 'night', red: false, size: 30, days: 60, speed: 'turbo' });
    expect(loadQuranOptions(store)).toEqual({ theme: 'night', red: false, size: 30, days: 60, speed: 'medium', tafsir: 'muyassar', tafsirSeen: false });
    // options saved before this step (no speed) still load
    store.set(QURAN_OPTIONS_KEY, { theme: 'cream', red: true, size: 26, days: 30 });
    expect(loadQuranOptions(store).speed).toBe('medium');
  });
});
