// The pure rules of the course (S33): no screen, no storage, no phone. Quran text is only ever cut from quran.json.
import type { QuranData } from '../content';
import type { Inline, Quiz, Run } from './types';

// ---------- quiz order ----------

/** A small seeded generator (mulberry32) from a text seed. */
function seeded(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A permutation of 0..n-1, the same for the same seed (the source lists the right answer first; this hides that). */
export function shuffleOrder(seed: string, n: number): number[] {
  const out = Array.from({ length: n }, (_, i) => i);
  const rnd = seeded(seed);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

// ---------- scores ----------

/** 3 stars for all right, 2 for at least 60 %, 1 otherwise. */
export function stars(correct: number, of: number): 1 | 2 | 3 {
  if (of <= 0) return 1;
  if (correct >= of) return 3;
  return correct / of >= 0.6 ? 2 : 1;
}

export interface PracticeItem { lesson: string; i: number; q: Quiz }

/** Up to 10 questions from the quizzes of the done lessons, the same for the same seed. */
export function practicePick(course: { lessons: { id: string; quiz: Quiz[] }[] }, done: string[], seed: string): PracticeItem[] {
  const pool: PracticeItem[] = [];
  for (const l of course.lessons) if (done.includes(l.id)) l.quiz.forEach((q, i) => pool.push({ lesson: l.id, i, q }));
  return shuffleOrder(seed, pool.length).slice(0, 10).map((k) => pool[k]!);
}

/** The lesson after this one (by order), or null after the last. */
export function nextLesson<L extends { id: string; order: number }>(course: { lessons: L[] }, id: string): L | null {
  const at = course.lessons.find((l) => l.id === id);
  if (!at) return null;
  return course.lessons.find((l) => l.order === at.order + 1) ?? null;
}

// ---------- text ----------

/** Arabic-Indic and Persian digits as Latin digits (display only; the data keeps the source text). */
export function digitsLatin(s: string): string {
  return s.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (c) => {
    const n = c.charCodeAt(0);
    return String(n >= 0x06f0 ? n - 0x06f0 : n - 0x0660);
  });
}

/** **bold** in a plain text as runs (the quiz and a few notes keep the source's own markup). */
export function parseInline(s: string): Run[] {
  const out: Run[] = [];
  s.split('**').forEach((part, i) => {
    if (part !== '') out.push(i % 2 === 1 ? { t: part, b: true } : { t: part });
  });
  return out;
}

export const asRuns = (t: Inline | string): Run[] => (typeof t === 'string' ? parseInline(t) : t);

/** The chip of a rule page: «2 · القاعدة»; a heading that already starts with a number is kept as it is. */
export function pageChip(n: number, h: string): string {
  return /^[\d\u0660-\u0669\u06F0-\u06F9]/.test(h) ? digitsLatin(h) : `${n} · ${h}`;
}

/** A date as YYYY-MM-DD in the phone's own day. */
export function dayKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// ---------- the mushaf paper ----------

export interface PaperParts { ok: boolean; surah: string; parts: { text: string; lit: boolean }[] }

const okRange = (r: readonly number[] | null | undefined, n: number): r is [number, number] =>
  !!r && Number.isInteger(r[0]) && Number.isInteger(r[1]) && r[0]! >= 0 && r[0]! <= r[1]! && r[1]! < n;

/**
 * An ayah cut from quran.json (words split by single spaces) into parts, the lit ranges apart. With `show`, only
 * that range of words is cut out. A bad surah, ayah or range gives ok false and no parts: it never crashes a page.
 */
export function paperParts(q: QuranData, s: number, a: number, lit: [number, number][], show?: [number, number] | null): PaperParts {
  const surah = q.s[s - 1]?.n ?? '';
  const text = q.s[s - 1]?.v[a - 1];
  const bad: PaperParts = { ok: false, surah, parts: [] };
  if (text === undefined) return bad;
  const words = text.split(' ');
  if (show != null && !okRange(show, words.length)) return bad;
  for (const r of lit) if (!okRange(r, words.length)) return bad;
  const [lo, hi] = show ?? [0, words.length - 1];
  const on = new Array<boolean>(words.length).fill(false);
  for (const [from, to] of lit) for (let i = from; i <= to; i++) on[i] = true;
  const parts: { text: string; lit: boolean }[] = [];
  let run: string[] = [];
  let state = on[lo] ?? false;
  for (let i = lo; i <= hi; i++) {
    if (on[i] !== state) {
      parts.push({ text: run.join(' '), lit: state });
      run = [];
      state = on[i]!;
    }
    run.push(words[i]!);
  }
  parts.push({ text: run.join(' '), lit: state });
  return { ok: true, surah, parts };
}

/** «البقرة · 18», Latin digits. */
export function refLabel(q: QuranData, s: number, a: number): string {
  return `${q.s[s - 1]?.n ?? ''} · ${a}`;
}
