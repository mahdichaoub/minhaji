/**
 * The 40 Nawawi records (step S08), saved at once with a version number (R03). Named after v23's so the
 * v23 import (S15) maps one to one:
 * - `nawawi.read` `{ r }` the hadiths read (v23 `nw.r`);
 * - `nawawi.last` `{ n, t }` the last hadith opened (v23 `nwl`);
 * - `nawawi.day.<YYYY-MM-DD>` `{ n }` the hadith read as today's on that worship day (v23 `nw_day`, `nwn`).
 * Missing or unreadable = nothing saved.
 */
import { HADITHS } from '../core/nawawi';
import { dayKey } from '../core/time';
import type { SaveResult, Store } from './store';

export const READ_KEY = 'nawawi.read';
export const NAWAWI_LAST_KEY = 'nawawi.last';
export const nawawiDayKey = (day: Date | string): string => `nawawi.day.${typeof day === 'string' ? day : dayKey(day)}`;

const ok = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 1 && x <= HADITHS;

export function loadRead(store: Store): number[] {
  const v = store.get<{ r?: unknown }>(READ_KEY);
  if (!v || typeof v !== 'object' || !Array.isArray(v.r)) return [];
  return [...new Set(v.r.filter(ok))].sort((a, b) => a - b);
}
export const saveRead = (store: Store, r: number[]): SaveResult => store.set(READ_KEY, { r });

export function loadNawawiLast(store: Store): { n: number; t: number } | null {
  const v = store.get<{ n?: unknown; t?: unknown }>(NAWAWI_LAST_KEY);
  if (!v || typeof v !== 'object' || !ok(v.n)) return null;
  return { n: v.n, t: typeof v.t === 'number' ? v.t : 0 };
}
export const saveNawawiLast = (store: Store, n: number, t = Date.now()): SaveResult => store.set(NAWAWI_LAST_KEY, { n, t });

export function loadNawawiDay(store: Store, day: Date | string): number | null {
  const v = store.get<{ n?: unknown }>(nawawiDayKey(day));
  return v && typeof v === 'object' && ok(v.n) ? v.n : null;
}
export const saveNawawiDay = (store: Store, day: Date | string, n: number | null): SaveResult =>
  n == null ? store.remove(nawawiDayKey(day)) : store.set(nawawiDayKey(day), { n });
