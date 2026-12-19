/**
 * Tajwid lessons, pure helpers (S32, D-TAJWID-1): the lessons numbered through all units, and an example's words cut
 * from quran.json (never typed). A bad entry gives ok false and nothing lit, so it never crashes a page.
 */
import type { QuranData, TajwidExample, TajwidLesson, TajwidUnit } from '../content';

export interface NumberedLesson extends TajwidLesson { n: number; unit: TajwidUnit }

/** Every lesson in order, with its number (1-based, through all units) and its unit. */
export function tajwidLessons(units: TajwidUnit[]): NumberedLesson[] {
  let n = 0;
  return units.flatMap((unit) => unit.lessons.map((l) => ({ ...l, n: ++n, unit })));
}

export interface ExampleWords { before: string; lit: string; after: string; surah: string; ok: boolean }

const ayahOf = (q: QuranData, ex: TajwidExample) => q.s[ex.s - 1]?.v[ex.a - 1];

/** The ayah split by single spaces, joined back with the lit range cut out. */
export function exampleWords(q: QuranData, ex: TajwidExample): ExampleWords {
  const surah = q.s[ex.s - 1]?.n ?? '';
  const ayah = ayahOf(q, ex);
  const [from, to] = ex.w;
  if (ayah === undefined || !Number.isInteger(from) || !Number.isInteger(to)) return { before: '', lit: '', after: '', surah, ok: false };
  const words = ayah.split(' ');
  if (from < 0 || from > to || to >= words.length) return { before: '', lit: '', after: '', surah, ok: false };
  return {
    before: words.slice(0, from).join(' '),
    lit: words.slice(from, to + 1).join(' '),
    after: words.slice(to + 1).join(' '),
    surah,
    ok: true,
  };
}

/** «البقرة · 18» */
export function exampleRef(q: QuranData, ex: TajwidExample): string {
  return `${q.s[ex.s - 1]?.n ?? ''} · ${ex.a}`;
}
