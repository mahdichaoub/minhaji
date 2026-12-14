/**
 * Tasbih records (step S06), saved at once with a version number (R03):
 * - `tasbih.<YYYY-MM-DD>` per worship day: v23's day parts `tsb`, `hz`, `hzs` and the set reset points `off`;
 * - `opt.tasbih`: the phrase, range, vibration and daily goal (v23 `tsbc`).
 * Missing or unreadable = an empty day, and v23's defaults.
 */
import { emptyTasbihDay, GOALS, RANGES, type Goal, type Range, type TasbihDay } from '../core/tasbih';
import { dayKey } from '../core/time';
import type { SaveResult, Store } from './store';

export const tasbihDayKey = (day: Date | string): string => `tasbih.${typeof day === 'string' ? day : dayKey(day)}`;

const counts = (x: unknown): Record<string, number> => {
  const o: Record<string, number> = {};
  if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) if (typeof v === 'number' && Number.isFinite(v) && v > 0) o[k] = Math.floor(v);
  return o;
};

export function loadTasbihDay(store: Store, day: Date | string): TasbihDay {
  const v = store.get<Partial<TasbihDay>>(tasbihDayKey(day));
  if (!v || typeof v !== 'object') return emptyTasbihDay();
  return { tsb: counts(v.tsb), hz: typeof v.hz === 'number' && v.hz > 0 ? Math.floor(v.hz) : 0, hzs: counts(v.hzs), off: counts(v.off) };
}

export const saveTasbihDay = (store: Store, day: Date, d: TasbihDay): SaveResult => store.set(tasbihDayKey(day), d);

/** Every saved day, by its key, for «كل الأيام» and the week. */
export function tasbihDayKeys(store: Store): string[] {
  return store.keys().filter((k) => k.startsWith('tasbih.')).map((k) => k.slice('tasbih.'.length));
}

export interface TasbihOptions {
  /** Which of the phrases is counted (index in `adhkar.json` `tasbih`). */
  phrase: number;
  range: Range;
  vibrate: boolean;
  goal: Goal;
}

export const TASBIH_OPTIONS_KEY = 'opt.tasbih';
export const DEFAULT_TASBIH_OPTIONS: TasbihOptions = { phrase: 0, range: 100, vibrate: true, goal: 1000 };

export function loadTasbihOptions(store: Store, phrases: number): TasbihOptions {
  const v = store.get<Partial<TasbihOptions>>(TASBIH_OPTIONS_KEY);
  const d = DEFAULT_TASBIH_OPTIONS;
  if (!v || typeof v !== 'object') return { ...d };
  return {
    phrase: Number.isInteger(v.phrase) && v.phrase! >= 0 && v.phrase! < phrases ? v.phrase! : d.phrase,
    range: (RANGES as readonly number[]).includes(v.range as number) ? (v.range as Range) : d.range,
    vibrate: typeof v.vibrate === 'boolean' ? v.vibrate : d.vibrate,
    goal: (GOALS as readonly number[]).includes(v.goal as number) ? (v.goal as Goal) : d.goal,
  };
}

export const saveTasbihOptions = (store: Store, o: TasbihOptions): SaveResult => store.set(TASBIH_OPTIONS_KEY, o);
