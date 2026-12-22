/**
 * Automatic reading in the mushaf (Mahdi's ask, 16 Dec 2026): the reader moves through the page by itself,
 * one ayah after another, at one of three speeds, and turns to the next page at the end. Pure: what a page
 * holds in reading order, how long an ayah stays lit, and what comes after it.
 */
import type { QuranData } from '../content';
import { PAGES, pageBlocks, type Place } from './quran';

export const AUTO_SPEEDS = ['slow', 'medium', 'fast'] as const;
export type AutoSpeed = (typeof AUTO_SPEEDS)[number];
export const AUTO_SPEED_DEFAULT: AutoSpeed = 'medium';
/** Words read in a minute at each speed: calm, steady and quick reading. */
export const WORDS_PER_MIN: Record<AutoSpeed, number> = { slow: 100, medium: 150, fast: 220 };
/** A short ayah still stays lit long enough to read. */
export const MIN_AYAH_MS = 1200;
export const SPEED_NAMES: Record<AutoSpeed, string> = { slow: 'بطيء', medium: 'متوسط', fast: 'سريع' };

/** D-EASY-11: one button goes round the speeds: slow, medium, fast, slow. */
export const nextSpeed = (s: AutoSpeed): AutoSpeed => AUTO_SPEEDS[(AUTO_SPEEDS.indexOf(s) + 1) % AUTO_SPEEDS.length]!;

export const isAutoSpeed = (x: unknown): x is AutoSpeed => (AUTO_SPEEDS as readonly unknown[]).includes(x);

export const wordCount = (text: string): number => text.split(/\s+/).filter(Boolean).length;

/** How long one ayah stays lit before the next. */
export const ayahMs = (text: string, speed: AutoSpeed): number =>
  Math.max(MIN_AYAH_MS, Math.round((wordCount(text) * 60000) / WORDS_PER_MIN[speed]));

export interface PageAyahText extends Place { text: string }

/** The ayat of a page in reading order (surah banners and the basmala are not stops). */
export const pageAyat = (q: QuranData, n: number): PageAyahText[] =>
  pageBlocks(q, n).flatMap((b) => (b.kind === 'text' ? b.ayat.map(({ s, a, text }) => ({ s, a, text })) : []));

/** Where to start on a page: at the given ayah if it is on the page, else at its first ayah. */
export const startIndex = (ayat: readonly Place[], at: Place | null): number => {
  if (!at) return 0;
  const i = ayat.findIndex((p) => p.s === at.s && p.a === at.a);
  return i < 0 ? 0 : i;
};

export type AutoNext = { kind: 'ayah'; idx: number } | { kind: 'page'; page: number } | { kind: 'end' };

/** What comes after ayah `idx` of a page that holds `count` ayat. */
export function autoNext(count: number, idx: number, page: number): AutoNext {
  if (idx + 1 < count) return { kind: 'ayah', idx: idx + 1 };
  if (page < PAGES) return { kind: 'page', page: page + 1 };
  return { kind: 'end' };
}
