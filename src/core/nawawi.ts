/**
 * The 40 Nawawi (step S08), pure rules kept from v23 (reference/v23/index.html 2932–2951):
 * today's hadith, the read marks, and how a long hadith is split over cards.
 */
import { dayKey } from './time';

/** v23 has 42 hadiths (the Forty and Ibn Rajab's two). */
export const HADITHS = 42;

const dayNumber = (day: Date): number => Math.floor(new Date(`${dayKey(day)}T12:00:00`).getTime() / 864e5);

/**
 * v23 `nwToday`: the hadith read as today's if there is one, otherwise the first one not read yet;
 * once all are read, one by the date.
 */
export function hadithOfDay(read: readonly number[], day: Date, count = HADITHS, readToday: number | null = null): number {
  if (readToday && readToday >= 1 && readToday <= count) return readToday;
  for (let i = 1; i <= count; i++) if (!read.includes(i)) return i;
  return (dayNumber(day) % count) + 1;
}

export type ReadEvent = 'read' | 'unread' | 'all';

/** v23 `nwToggle`: marks a hadith read, or takes the mark back. `all` = the last of the 42 was just read. */
export function toggleRead(read: readonly number[], n: number, count = HADITHS): { read: number[]; event: ReadEvent } {
  if (read.includes(n)) return { read: read.filter((x) => x !== n), event: 'unread' };
  const next = [...read, n].sort((a, b) => a - b);
  return { read: next, event: next.length >= count ? 'all' : 'read' };
}

/**
 * Splits a text's words over cards, as v23 `nwShow`: each card takes as many words as fit.
 * `fits(from, to, first)` says whether words [from, to) fit one card (`first` = the card also holds the title).
 * Returns the [from, to) range of each card; every card has at least one word.
 */
export function splitWords(count: number, fits: (from: number, to: number, first: boolean) => boolean, max = 40): [number, number][] {
  const out: [number, number][] = [];
  let i = 0;
  while (i < count && out.length < max) {
    const first = out.length === 0;
    let lo = 1, hi = count - i, best = 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (fits(i, i + mid, first)) { best = mid; lo = mid + 1; } else hi = mid - 1;
    }
    out.push([i, i + best]);
    i += best;
  }
  if (i < count && out.length) out[out.length - 1]![1] = count; // never lose words
  return out;
}

export const wordsOf = (text: string): string[] => text.split(/\s+/).filter(Boolean);
