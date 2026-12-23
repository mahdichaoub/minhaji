import { describe, expect, it } from 'vitest';
import courseJson from '../../src/tajwid/data/course.json';
import quran from '../../src/content/quran.json';
import { ayahPlan, ayahSteps, ayahWords, hintText, mergeRanges, readCheck, SURAHS, type CheckPosition } from '../../src/tajwid/surah-logic';
import type { Course } from '../../src/tajwid/types';

// D-TAJWID-3: «التجويد بالسور». The ayah plan comes only from the course's own listen examples; the check result is
// read from Tilawa's events (wrong, missing, added words and skips are mistakes; pronunciation notes are hints).

const course = courseJson as unknown as Course;
const text = (s: number, a: number) => (quran as { s: { v: string[] }[] }).s[s - 1]!.v[a - 1]!;
const at = (ayah: number, word: number, s = 1): CheckPosition => ({ state: 'locked', observed: [{ word: { surah: s, ayah, word } }] });

describe('D-TAJWID-3 ayah plan', () => {
  it('Al-Fatiha is the first surah, 7 ayahs', () => {
    expect(SURAHS[0]).toEqual({ s: 1, ayahs: 7, pages: false });
  });

  it('1:7 is used by the izhar lesson: its lit word and rule come from the course data', () => {
    const p = ayahPlan(course, 1, 7);
    expect(p.lessons.map((l) => l.id)).toContain('izhar-halqi');
    expect(p.rules).toContain('izhar');
    expect(p.lit.length).toBeGreaterThan(0);
    const izhar = course.lessons.find((l) => l.id === 'izhar-halqi')!;
    expect(p.lessons.find((l) => l.id === 'izhar-halqi')!.key).toBe(izhar.key);
  });

  it('questions: at most 2, each one taken as is from a lesson that uses the ayah', () => {
    for (let a = 1; a <= 7; a++) {
      const p = ayahPlan(course, 1, a);
      expect(p.quiz.length).toBeLessThanOrEqual(2);
      for (const q of p.quiz) {
        const from = course.lessons.find((l) => l.quiz.includes(q));
        expect(from && p.lessons.some((l) => l.id === from.id), `1:${a}`).toBe(true);
      }
    }
  });

  it('an ayah no lesson uses gets only listen and your turn', () => {
    const none = ayahPlan({ lessons: [] }, 1, 3);
    expect(none.lessons).toEqual([]);
    expect(ayahSteps(none)).toEqual(['listen', 'turn']);
    expect(ayahSteps(ayahPlan(course, 1, 7))).toEqual(['listen', 'rule', 'quiz', 'turn']);
  });

  it('mergeRanges joins overlapping and touching ranges', () => {
    expect(mergeRanges([[4, 5], [0, 1], [1, 2], [6, 6]])).toEqual([[0, 2], [4, 6]]);
  });

  it('ayahWords drops the stop signs that stand alone', () => {
    expect(ayahWords('أ ۖ ب')).toEqual(['أ', 'ب']);
    expect(ayahWords(text(1, 7))).toHaveLength(9);
  });
});

describe('D-TAJWID-3 reading the check', () => {
  const all = (n: number) => Array.from({ length: n }, (_, i) => at(7, i + 1));

  it('every word followed, no mistake → right', () => {
    const r = readCheck(1, 7, 9, [], all(9));
    expect(r.kind).toBe('ok');
    expect(r.marks.every((m) => m === 'ok')).toBe(true);
  });

  it('a wrong word and a missing word: two mistakes, marked on their words', () => {
    const r = readCheck(1, 7, 9, [
      { errorClass: 'omitted_word', location: { surah: 1, ayah: 7, word: 5 } },
      { errorClass: 'wrong_word', location: { surah: 1, ayah: 7, word: 4 } },
    ], all(9));
    expect(r.kind).toBe('mistakes');
    expect(r.marks[3]).toBe('wrong');
    expect(r.marks[4]).toBe('missing');
    expect(r.lines.map((l) => l.word)).toEqual([4, 5]);
  });

  it('a pronunciation note alone is a hint: the reading still counts as right', () => {
    const r = readCheck(1, 7, 9, [{ errorClass: 'ghunna', location: { surah: 1, ayah: 7, word: 3 } }], all(9));
    expect(r.kind).toBe('ok');
    expect(r.marks[2]).toBe('hint');
    expect(r.lines[0]).toEqual({ word: 3, text: hintText('ghunna'), hint: true });
  });

  it('the reading stopped early → the rest is still to read', () => {
    const r = readCheck(1, 7, 9, [], all(5));
    expect(r.kind).toBe('mistakes');
    expect(r.short).toBe(true);
    expect(r.marks.slice(5).every((m) => m === 'todo')).toBe(true);
  });

  it('another ayah was read (1:6 heard for 1:7) → «other» names it', () => {
    const r = readCheck(1, 7, 9, [], [at(6, 1), at(6, 2), at(6, 3)]);
    expect(r).toMatchObject({ kind: 'other', other: 6 });
  });

  it('nothing followed → unclear', () => {
    expect(readCheck(1, 7, 9, [], [{ state: 'acquiring' }]).kind).toBe('unclear');
  });

  it('a skip marks the words from there as missing', () => {
    const r = readCheck(1, 7, 9, [{ errorClass: 'skipped_passage', location: { surah: 1, ayah: 7, word: 6 } }], all(5));
    expect(r.marks.slice(5).every((m) => m === 'missing')).toBe(true);
    expect(r.short).toBe(false);
  });

  it('every consonant pair shares one hint line', () => {
    expect(hintText('consonant_sad_sin')).toBe(hintText('consonant_qaf_kaf'));
  });
});
