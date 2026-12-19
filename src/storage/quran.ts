/**
 * Quran records (step S07), saved at once with a version number (R03). Named after v23's parts so the
 * v23 import (S15) maps one to one:
 * - `quran.mark` the bookmark `{ s, a, pg, t }` (v23 `qpos`);
 * - `quran.last` the last reading `{ pg, s, a, n, t }` (v23 `qlast`, `qlt`, `qln`);
 * - `quran.khatma` `{ b, n, st }` (v23 `qk`);
 * - `quran.day.<YYYY-MM-DD>` per worship day `{ pg, pk }` (v23 `qpg`, `qpk`);
 * - `opt.quran` `{ theme, red, size, days, speed, tafsir, tafsirSeen }` (v23 `qth`, `qred`, `qfs`, `cfg.kd`; `speed` = automatic reading,
 *   D-AUTO-1; `tafsir` = the tafsir a tap on an ayah opens and `tafsirSeen` = a tafsir was opened once, so the hint stops, D-TAFSIR-1).
 * Missing or unreadable = nothing saved, and v23's defaults.
 */
import {
  clampPage, emptyKhatma, emptyQuranDay, KHATMA_DAYS, PAGES, SIZE_DEFAULT, SIZE_MAX, SIZE_MIN,
  type Khatma, type KhatmaDays, type QuranDay,
} from '../core/quran';
import { AUTO_SPEED_DEFAULT, isAutoSpeed, type AutoSpeed } from '../core/quran-auto';
import { dayKey } from '../core/time';
import { TAFSIR_IDS, type TafsirId } from '../content';
import type { SaveResult, Store } from './store';

export interface QuranMark { s: number; a: number; pg: number; t: number }
export interface QuranLast { pg: number; s: number; a: number; n: string; t: number }
export interface QuranOptions {
  theme: 'cream' | 'night'; red: boolean; size: number; days: KhatmaDays; speed: AutoSpeed;
  tafsir: TafsirId; tafsirSeen: boolean;
}

export const MARK_KEY = 'quran.mark';
export const LAST_KEY = 'quran.last';
export const KHATMA_KEY = 'quran.khatma';
export const QURAN_OPTIONS_KEY = 'opt.quran';
export const quranDayKey = (day: Date | string): string => `quran.day.${typeof day === 'string' ? day : dayKey(day)}`;
export const DEFAULT_QURAN_OPTIONS: QuranOptions = { theme: 'cream', red: true, size: SIZE_DEFAULT, days: 30, speed: AUTO_SPEED_DEFAULT, tafsir: 'muyassar', tafsirSeen: false };

const int = (x: unknown, min: number, max: number): number | null =>
  typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max ? x : null;

export function loadMark(store: Store): QuranMark | null {
  const v = store.get<Partial<QuranMark>>(MARK_KEY);
  if (!v || typeof v !== 'object') return null;
  const s = int(v.s, 1, 114), a = int(v.a, 1, 286), pg = int(v.pg, 1, PAGES);
  if (s == null || a == null || pg == null) return null;
  return { s, a, pg, t: typeof v.t === 'number' ? v.t : 0 };
}
export const saveMark = (store: Store, m: QuranMark | null): SaveResult => (m ? store.set(MARK_KEY, m) : store.remove(MARK_KEY));

export function loadLast(store: Store): QuranLast | null {
  const v = store.get<Partial<QuranLast>>(LAST_KEY);
  if (!v || typeof v !== 'object') return null;
  const pg = int(v.pg, 1, PAGES);
  if (pg == null) return null;
  return { pg, s: int(v.s, 1, 114) ?? 0, a: int(v.a, 1, 286) ?? 0, n: typeof v.n === 'string' ? v.n : '', t: typeof v.t === 'number' ? v.t : 0 };
}
export const saveLast = (store: Store, l: QuranLast): SaveResult => store.set(LAST_KEY, { ...l, pg: clampPage(l.pg) });

export function loadKhatma(store: Store): Khatma {
  const v = store.get<Partial<Khatma>>(KHATMA_KEY);
  const n = v && typeof v === 'object' ? int(v.n, 0, 100000) ?? 0 : 0;
  if (!v || typeof v.b !== 'string' || v.b.length !== PAGES || /[^01]/.test(v.b)) return emptyKhatma(n);
  return { b: v.b, n, st: typeof v.st === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.st) ? v.st : null };
}
export const saveKhatma = (store: Store, k: Khatma): SaveResult => store.set(KHATMA_KEY, k);

export function loadQuranDay(store: Store, day: Date | string): QuranDay {
  const v = store.get<Partial<QuranDay>>(quranDayKey(day));
  if (!v || typeof v !== 'object') return emptyQuranDay();
  const pg = Array.isArray(v.pg) ? [...new Set(v.pg.filter((x): x is number => int(x, 1, PAGES) != null))] : [];
  return { pg, pk: int(v.pk, 0, PAGES) ?? 0 };
}
export const saveQuranDay = (store: Store, day: Date | string, d: QuranDay): SaveResult => store.set(quranDayKey(day), d);

export function loadQuranOptions(store: Store): QuranOptions {
  const v = store.get<Partial<QuranOptions>>(QURAN_OPTIONS_KEY);
  const d = DEFAULT_QURAN_OPTIONS;
  if (!v || typeof v !== 'object') return { ...d };
  return {
    theme: v.theme === 'night' ? 'night' : 'cream',
    red: typeof v.red === 'boolean' ? v.red : d.red,
    size: int(v.size, SIZE_MIN, SIZE_MAX) ?? d.size,
    days: (KHATMA_DAYS as readonly number[]).includes(v.days as number) ? (v.days as KhatmaDays) : d.days,
    speed: isAutoSpeed(v.speed) ? v.speed : d.speed,
    tafsir: (TAFSIR_IDS as readonly unknown[]).includes(v.tafsir) ? (v.tafsir as TafsirId) : d.tafsir,
    tafsirSeen: v.tafsirSeen === true,
  };
}
export const saveQuranOptions = (store: Store, o: QuranOptions): SaveResult => store.set(QURAN_OPTIONS_KEY, o);
