/**
 * The Quran reader's rules (step S07), pure: pages and juz, what a page holds, surah search,
 * «الله» in red, and the khatma (reference/v23/index.html 2442–2495, 2537, 2913–2931).
 */
import type { QuranData } from '../content';

export const PAGES = 604;
export const SIZE_MIN = 18;
export const SIZE_MAX = 40;
export const SIZE_DEFAULT = 26;
/** Khatma lengths in days (v23 `qkd`). */
export const KHATMA_DAYS = [15, 30, 60, 90, 180, 365] as const;
export type KhatmaDays = (typeof KHATMA_DAYS)[number];
/** Seconds on a page, screen on, before it counts as read (v23 `qDwell`). */
export const DWELL_MS = 25000;
/** How long a press on an ayah holds before the bookmark is set (v23 HOLD). */
export const HOLD_MS = 2000;

export interface Place { s: number; a: number }

/** Is [s1, a1] at or before [s2, a2]? */
const atOrBefore = (s1: number, a1: number, s2: number, a2: number) => s1 < s2 || (s1 === s2 && a1 <= a2);

/** The page an ayah is on (1–604). */
export function pageOf(q: QuranData, s: number, a = 1): number {
  let lo = 0, hi = q.p.length - 1, ans = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const [ps, pa] = q.p[mid]!;
    if (atOrBefore(ps, pa, s, a)) { ans = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return ans + 1;
}

/** The ayah after (d = 1) or before (d = -1) this one, across surahs; null past the first or last ayah (D-TAFSIR-1). */
export function stepAyah(q: QuranData, p: Place, d: 1 | -1): Place | null {
  if (d === 1) {
    if (p.a < q.s[p.s - 1]!.v.length) return { s: p.s, a: p.a + 1 };
    return p.s < q.s.length ? { s: p.s + 1, a: 1 } : null;
  }
  if (p.a > 1) return { s: p.s, a: p.a - 1 };
  return p.s > 1 ? { s: p.s - 1, a: q.s[p.s - 2]!.v.length } : null;
}

/** The juz (1–30) a page starts in. */
export function juzOfPage(q: QuranData, n: number): number {
  const [s, a] = q.p[clampPage(n) - 1]!;
  let j = 1;
  for (let i = 0; i < q.j.length; i++) {
    const [js, ja] = q.j[i]!;
    if (atOrBefore(js, ja, s, a)) j = i + 1;
    else break;
  }
  return j;
}

export const clampPage = (n: number): number => Math.max(1, Math.min(PAGES, Math.round(Number(n)) || 1));

export interface PageAyah { s: number; a: number; text: string }
export type PageBlock =
  | { kind: 'surah'; s: number; name: string; count: number }
  | { kind: 'basmala'; text: string }
  | { kind: 'text'; ayat: PageAyah[] };

/**
 * What a page holds, in order: a surah banner where a surah starts (with the basmala, except
 * surahs 1 and 9: in Al-Fatiha it is the first ayah), then the ayat in runs of text.
 * The basmala's words are taken from the data (Al-Fatiha's first ayah), never typed.
 */
export function pageBlocks(q: QuranData, n: number): PageBlock[] {
  const page = clampPage(n);
  const [s0, a0] = q.p[page - 1]!;
  const [es, ea] = page < PAGES ? q.p[page]! : [q.s.length + 1, 1];
  const basmala = q.s[0]!.v[0]!;
  const out: PageBlock[] = [];
  let run: PageAyah[] | null = null;
  const close = () => { if (run) { out.push({ kind: 'text', ayat: run }); run = null; } };
  let s = s0, a = a0;
  while (s < es || (s === es && a < ea)) {
    const su = q.s[s - 1];
    if (!su) break;
    if (a === 1) {
      close();
      out.push({ kind: 'surah', s, name: su.n, count: su.v.length });
      if (s !== 1 && s !== 9) out.push({ kind: 'basmala', text: basmala });
    }
    (run ??= []).push({ s, a, text: su.v[a - 1]! });
    a++;
    if (a > su.v.length) { s++; a = 1; close(); }
  }
  close();
  return out;
}

/** The first ayah of a page. */
export const firstOfPage = (q: QuranData, n: number): Place => {
  const [s, a] = q.p[clampPage(n) - 1]!;
  return { s, a };
};

/** The surah a page starts in. */
export const surahOfPage = (q: QuranData, n: number): number => q.p[clampPage(n) - 1]![0];

const TASHKEEL = /[ؐ-ؚـً-ٰۖ-ۭ࣓-ࣿ]/g;
/** Letters without their marks, and every alif written as «ا» (v23 `jlw` and `qRows`). */
export const bare = (w: string): string => w.replace(TASHKEEL, '').replace(/[ٱآأإ]/g, 'ا');

/** Surah numbers (1–114) matching a search: its number, or part of its name. Empty = all. */
export function searchSurahs(q: QuranData, query: string): number[] {
  const n = bare(query.trim());
  const all = q.s.map((_, i) => i + 1);
  if (!n) return all;
  return all.filter((i) => String(i) === n || bare(q.s[i - 1]!.n).includes(n));
}

/** Words of an ayah, each marked when it is a form of «الله» to colour red (v23 `jlw`). */
export function redWords(text: string, words: readonly string[]): { w: string; red: boolean }[] {
  const set = new Set(words.map(bare));
  return text.split(' ').map((w) => ({ w, red: set.has(bare(w)) }));
}

/** A Quran link on a worship card (quran.com/18, quran.com/2/285-286) as a surah and ayah. */
export function placeOfLink(url: string | undefined): Place | null {
  const m = /quran\.com\/(\d{1,3})(?:\/(\d{1,3}))?/.exec(url ?? '');
  if (!m) return null;
  const s = Number(m[1]), a = Number(m[2] ?? 1);
  return s >= 1 && s <= 114 && a >= 1 ? { s, a } : null;
}

/** Where the Quran opens: the bookmark when it is newer than the last reading (v23 `openQ`), else the last reading. */
export function resumePlace(
  mark: { pg: number; s: number; a: number; t: number } | null,
  last: { pg: number; s?: number; a?: number; t: number } | null,
): { pg: number; s?: number; a?: number } | null {
  if (mark && (!last || mark.t >= last.t)) return { pg: mark.pg, s: mark.s, a: mark.a };
  if (last) return { pg: last.pg, ...(last.s && last.a ? { s: last.s, a: last.a } : {}) };
  return null;
}

/* ---------- khatma ---------- */

/** `b`: one character per page, «1» when read in this khatma; `n` khatmas completed; `st` the day it started. */
export interface Khatma { b: string; n: number; st: string | null }
/** Pages read on one worship day, and how many of them were new to the khatma. */
export interface QuranDay { pg: number[]; pk: number }

export const emptyKhatma = (n = 0): Khatma => ({ b: '0'.repeat(PAGES), n, st: null });
export const emptyQuranDay = (): QuranDay => ({ pg: [], pk: 0 });

export const khatmaCount = (k: Khatma): number => {
  let c = 0;
  for (let i = 0; i < PAGES; i++) if (k.b.charCodeAt(i) === 49) c++;
  return c;
};
export const isRead = (k: Khatma, n: number): boolean => k.b[n - 1] === '1';
/** Percent of the khatma, rounded (v23 shows `qkCount / 6.04`). */
export const khatmaPercent = (k: Khatma): number => Math.round(khatmaCount(k) / (PAGES / 100));

const dayNumber = (key: string): number => {
  const [y, m, d] = key.split('-').map(Number);
  return Math.round(Date.UTC(y!, m! - 1, d!) / 864e5);
};

/**
 * Pages to read today to finish in `days` (v23 `qkTarget`): the pages left this morning
 * (today's new pages count as still left), shared over the days left since the khatma began.
 */
export function khatmaTarget(k: Khatma, today: QuranDay, todayKey: string, days: number): number {
  const left = PAGES - khatmaCount(k) + today.pk;
  if (left <= 0) return 0;
  const used = Math.max(0, dayNumber(todayKey) - dayNumber(k.st ?? todayKey));
  return Math.ceil(left / Math.max(1, days - used));
}

const setBit = (b: string, n: number, v: '0' | '1') => b.slice(0, n - 1) + v + b.slice(n);

export type ReadEvent = 'none' | 'read' | 'target' | 'khatma';

/**
 * A page read (v23 `qMarkRead`): added to today's pages, and to the khatma when new.
 * At 604 pages the khatma is complete: its count goes up and a new one starts.
 * `target` = today's pages just reached today's target.
 */
export function markRead(k: Khatma, d: QuranDay, n: number, todayKey: string, days: number): { k: Khatma; d: QuranDay; event: ReadEvent } {
  let nd = d, nk = k, event: ReadEvent = 'none';
  if (!d.pg.includes(n)) { nd = { ...d, pg: [...d.pg, n] }; event = 'read'; }
  if (!isRead(k, n)) {
    nk = { ...k, st: k.st ?? todayKey, b: setBit(k.b, n, '1') };
    nd = { ...nd, pk: nd.pk + 1 };
    event = 'read';
    if (khatmaCount(nk) === PAGES) return { k: emptyKhatma(k.n + 1), d: nd, event: 'khatma' };
    const tg = khatmaTarget(nk, nd, todayKey, days);
    if (tg > 0 && nd.pg.length === tg) event = 'target';
  }
  return { k: nk, d: nd, event };
}

/** Takes a page back (v23 `qUnread`). */
export function markUnread(k: Khatma, d: QuranDay, n: number): { k: Khatma; d: QuranDay } {
  if (!isRead(k, n)) return { k, d };
  const nk = { ...k, b: setBit(k.b, n, '0') };
  const nd = d.pg.includes(n) ? { pg: d.pg.filter((x) => x !== n), pk: Math.max(0, d.pk - 1) } : d;
  return { k: nk, d: nd };
}

/** Arabic-Indic digits, used only inside the mushaf page (ayah medallions, page number), as a printed mushaf. */
export const mushafDigits = (n: number): string => String(n).replace(/\d/g, (x) => '٠١٢٣٤٥٦٧٨٩'[Number(x)]!);
