// «التجويد بالسور» (D-TAJWID-3): the pure parts. Which lessons use an ayah (from the course's own listen examples),
// the words they light, the questions to ask, and how a recitation check (Tilawa's events) reads as a result.
// No UI, no storage, no phone APIs.
import type { Course, Lesson, Quiz } from './types';

/** The surahs offered, in order. Al-Baqara comes next, by pages. */
export const SURAHS = [{ s: 1, ayahs: 7 }] as const;

export interface AyahLesson { id: string; title: string; key: string; rules: string[] }
export interface AyahPlan {
  s: number;
  a: number;
  /** the lessons whose listen examples use this ayah, in course order */
  lessons: AyahLesson[];
  /** word ranges lit by those examples, merged */
  lit: [number, number][];
  /** rule ids named on those examples, first seen first */
  rules: string[];
  /** at most 2 questions from those lessons: the ones about this ayah first */
  quiz: Quiz[];
}

/** Merges overlapping or touching word ranges. */
export function mergeRanges(rs: [number, number][]): [number, number][] {
  const sorted = [...rs].sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  const out: [number, number][] = [];
  for (const [a, b] of sorted) {
    const last = out[out.length - 1];
    if (last && a <= last[1] + 1) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
}

/** The lesson that teaches a rule: the one with the most listen examples naming it (first in course order on a tie). */
export function ruleOwners(course: Pick<Course, 'lessons'>): Map<string, string> {
  const count = new Map<string, Map<string, number>>();
  for (const l of [...course.lessons].sort((x, y) => x.order - y.order)) {
    for (const u of l.listen) {
      for (const r of u.rules ?? (u.rule ? [u.rule] : [])) {
        const m = count.get(r) ?? new Map<string, number>();
        m.set(l.id, (m.get(l.id) ?? 0) + 1);
        count.set(r, m);
      }
    }
  }
  const out = new Map<string, string>();
  for (const [r, m] of count) {
    let best = '';
    let n = 0;
    for (const [id, k] of m) if (k > n) { best = id; n = k; }
    out.set(r, best);
  }
  return out;
}

/**
 * What to teach on one ayah: the rules the course's examples name on it, each taught by the lesson that owns the rule
 * (an intro lesson that only quotes the ayah is left out); the lit words of those examples; up to 2 of their questions.
 */
export function ayahPlan(course: Pick<Course, 'lessons'>, s: number, a: number): AyahPlan {
  const owners = ruleOwners(course);
  const lessons: AyahLesson[] = [];
  const lit: [number, number][] = [];
  const rules: string[] = [];
  const quiz: Quiz[] = [];
  const ordered = [...course.lessons].sort((x, y) => x.order - y.order);
  for (const l of ordered) {
    const uses = l.listen.filter((x) => x.s === s && x.a === a && (x.rules ?? (x.rule ? [x.rule] : [])).some((r) => owners.get(r) === l.id));
    if (uses.length === 0) continue;
    const mine: string[] = [];
    for (const u of uses) {
      for (const r of u.lit) lit.push([r[0], r[1]]);
      for (const id of u.rules ?? (u.rule ? [u.rule] : [])) {
        if (owners.get(id) !== l.id) continue;
        if (!mine.includes(id)) mine.push(id);
        if (!rules.includes(id)) rules.push(id);
      }
    }
    lessons.push({ id: l.id, title: l.title, key: l.key, rules: mine });
  }
  const pool = ordered.filter((l) => lessons.some((x) => x.id === l.id));
  const here = pool.flatMap((l) => l.quiz.filter((q) => q.s === s && q.a === a));
  const first = pool.map((l: Lesson) => l.quiz[0]).filter((q): q is Quiz => !!q);
  for (const q of [...here, ...first]) if (quiz.length < 2 && !quiz.includes(q)) quiz.push(q);
  return { s, a, lessons, lit: mergeRanges(lit), rules, quiz };
}

/** The steps of one ayah: an ayah no lesson uses has only «استمع» and «دورك». */
export function ayahSteps(p: AyahPlan): ('listen' | 'rule' | 'quiz' | 'turn')[] {
  if (p.lessons.length === 0) return ['listen', 'turn'];
  return p.quiz.length > 0 ? ['listen', 'rule', 'quiz', 'turn'] : ['listen', 'rule', 'turn'];
}

// ---------- reading Tilawa's events ----------

/** The parts of Tilawa's events this app reads (a structural copy, so the pure code needs no import of the engine). */
export interface WordRef { surah: number; ayah: number; word: number }
export interface CheckMistake { errorClass: string; location: WordRef }
export interface CheckPosition { state: string; observed?: { word: WordRef; span?: { start: WordRef; end: WordRef } }[] }

export type WordMark = 'ok' | 'wrong' | 'missing' | 'hint' | 'todo';
export interface CheckResult {
  kind: 'ok' | 'mistakes' | 'other' | 'unclear';
  /** the ayah the user read instead, for kind «other» */
  other?: number;
  /** one mark per word of the ayah (its words with letters, in order) */
  marks: WordMark[];
  /** one line per finding, the word number first (1-based) */
  lines: { word: number; text: string; hint: boolean }[];
  /** the reading stopped before the last word */
  short: boolean;
}

const MEMO: Record<string, string> = {
  wrong_word: 'سمعتُ كلمةً مختلفة. أعد قراءتها.',
  omitted_word: 'لم أسمع هذه الكلمة.',
  added_word: 'سمعتُ كلمةً زائدةً بعد هذه الكلمة.',
  skipped_passage: 'تخطّيت من هنا.',
};

const HINT: Record<string, string> = {
  short_vowel: 'انتبه للحركة القصيرة في هذه الكلمة.',
  long_vowel: 'انتبه لحرف المدّ في هذه الكلمة.',
  vowel_length: 'انتبه لطول الحركة في هذه الكلمة.',
  missing_shadda: 'يبدو أن الشدّة لم تظهر.',
  madd_natural: 'انتبه لطول المدّ.',
  tafkheem: 'انتبه للتفخيم والترقيق.',
  ghunna: 'انتبه للغنّة.',
  qalqalah: 'انتبه للقلقلة.',
};

/** A pronunciation class Tilawa may send; the consonant pairs share one line. */
export function hintText(errorClass: string): string {
  if (HINT[errorClass]) return HINT[errorClass]!;
  if (errorClass.startsWith('consonant_')) return 'انتبه لمخرج حرفٍ في هذه الكلمة.';
  return 'تنبيه في النطق.';
}

/**
 * Tilawa's confirmed mistakes and position events for a one-ayah session → what the screen shows.
 * `words` is the number of words of the ayah (words with letters). The memorisation classes are mistakes; the
 * pronunciation classes are hints (shown, but the reading still counts as right when there is nothing else).
 */
export function readCheck(s: number, a: number, words: number, mistakes: CheckMistake[], positions: CheckPosition[]): CheckResult {
  const marks: WordMark[] = new Array<WordMark>(words).fill('ok');
  const lines: CheckResult['lines'] = [];
  let seen = 0;
  let inAyah = false;
  const elsewhere = new Map<number, number>();
  for (const p of positions) {
    if (p.state !== 'locked') continue;
    const o = p.observed?.[0];
    if (!o || o.word.surah !== s) continue;
    if (o.word.ayah === a) {
      inAyah = true;
      seen = Math.max(seen, o.word.word);
    } else elsewhere.set(o.word.ayah, (elsewhere.get(o.word.ayah) ?? 0) + 1);
  }
  if (!inAyah) {
    const [other] = [...elsewhere.entries()].sort((x, y) => y[1] - x[1])[0] ?? [];
    return { kind: other !== undefined ? 'other' : 'unclear', other, marks: marks.fill('todo'), lines: [], short: false };
  }
  let bad = 0;
  const mine = mistakes
    .filter((m) => m.location.surah === s && m.location.ayah === a)
    .sort((x, y) => x.location.word - y.location.word);
  for (const m of mine) {
    const w = m.location.word;
    const memo = MEMO[m.errorClass];
    const i = w - 1;
    if (memo) {
      bad += 1;
      if (i >= 0 && i < words) {
        if (m.errorClass === 'skipped_passage') for (let k = i; k < words; k++) marks[k] = 'missing';
        else marks[i] = m.errorClass === 'omitted_word' ? 'missing' : m.errorClass === 'wrong_word' ? 'wrong' : marks[i]!;
      }
      lines.push({ word: w, text: memo, hint: false });
    } else {
      if (i >= 0 && i < words && marks[i] === 'ok') marks[i] = 'hint';
      lines.push({ word: w, text: hintText(m.errorClass), hint: true });
    }
  }
  const short = seen < words && !mine.some((m) => m.errorClass === 'skipped_passage');
  if (short) for (let k = Math.max(seen, 0); k < words; k++) if (marks[k] === 'ok') marks[k] = 'todo';
  return { kind: bad > 0 || short ? 'mistakes' : 'ok', marks, lines, short };
}

/** The words of an ayah that carry letters (the mushaf's stop signs stand alone between spaces and are not words). */
export function ayahWords(text: string): string[] {
  return text.split(' ').filter((w) => /[\u0621-\u064A\u0671-\u06D3]/.test(w));
}
