/**
 * Tasbih and the hour dhikr (step S06). Pure rules, same results as v23
 * (reference/v23/index.html 1451–1454 hour dhikr, 1689–1694 hour slot, 2497–2520 tasbih, 2563–2567 week).
 */
import type { PrayerTimes } from './prayer-times';
import { addDays, dayKey } from './time';

/** How many times the hour dhikr is said in its hour (v23 HZN). */
export const HOUR_TARGET = 100;
/** Length of one hour slot, in minutes (v23 `cfg.rem.every`, default 60). */
export const SLOT_MIN = 60;
/** Bedtime: no hour slot after it (v23 `cfg.sleep`, default 22:30). */
export const BEDTIME = '22:30';
/** Minutes of each prayer block, when no hour slot runs (v23 PDUR; Friday's Dhuhr is 60). */
export const PRAYER_BLOCK_MIN = { fajr: 40, dhuhr: 30, asr: 20, maghrib: 25, isha: 30 } as const;
export const RANGES = [33, 100, 1000] as const;
export const GOALS = [100, 300, 500, 1000, 3000] as const;
export type Range = (typeof RANGES)[number];
export type Goal = (typeof GOALS)[number];

/** One worship day of tasbih, v23's day parts: counts per phrase, hour dhikr in all and per slot, and set reset points. */
export interface TasbihDay {
  tsb: Record<string, number>;
  hz: number;
  hzs: Record<string, number>;
  off: Record<string, number>;
}
export const emptyTasbihDay = (): TasbihDay => ({ tsb: {}, hz: 0, hzs: {}, off: {} });

const num = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);

/** The hour slot of `now` (0, 1, 2 … from Fajr), or null before Fajr, after bedtime or inside a prayer block. */
export function hourSlot(now: Date, times: PrayerTimes, bedtime = BEDTIME): number | null {
  const fajr = times.fajr;
  const [h = 22, m = 30] = bedtime.split(':').map(Number);
  const bed = new Date(fajr);
  bed.setHours(h, m, 0, 0);
  if (bed <= fajr) bed.setDate(bed.getDate() + 1);
  if (now < fajr || now >= bed) return null;
  const friday = fajr.getDay() === 5;
  for (const k of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const) {
    const s = times[k].getTime();
    const len = (k === 'dhuhr' && friday ? 60 : PRAYER_BLOCK_MIN[k]) * 60000;
    if (now.getTime() >= s && now.getTime() < s + len) return null;
  }
  return Math.floor((now.getTime() - fajr.getTime()) / (SLOT_MIN * 60000));
}

/**
 * D-HOUR-HOLD-1: the hour slot an alert asks for, when that hour has come in this worship day (it may be over by now, or
 * a prayer may be on); otherwise the slot of `now`.
 */
export function askedSlot(asked: number | null, now: Date, times: PrayerTimes): number | null {
  const come = asked != null && now.getTime() >= times.fajr.getTime() + asked * SLOT_MIN * 60000;
  return come ? asked : hourSlot(now, times);
}

/** The dhikr of a slot: the hour list taken in turn. */
export const hourDhikrOf = <T>(slot: number, list: readonly T[]): T | undefined =>
  list.length ? list[((slot % list.length) + list.length) % list.length] : undefined;

/** Count of the hour dhikr in this slot. */
export const hourCount = (d: TasbihDay, slot: number | null): number => (slot == null ? 0 : num(d.hzs[String(slot)]));

/** One more hour dhikr; `reached` is true on the tap that makes 100. */
export function addHour(d: TasbihDay, slot: number): { day: TasbihDay; reached: boolean } {
  const k = String(slot);
  const n = num(d.hzs[k]) + 1;
  return { day: { ...d, hz: num(d.hz) + 1, hzs: { ...d.hzs, [k]: n } }, reached: n === HOUR_TARGET };
}

/** One more of a phrase. */
export function addPhrase(d: TasbihDay, phrase: number): TasbihDay {
  const k = String(phrase);
  return { ...d, tsb: { ...d.tsb, [k]: num(d.tsb[k]) + 1 } };
}

/** All tasbih and hour dhikr of a day. */
export function dayTotal(d: TasbihDay | undefined): number {
  if (!d) return 0;
  let n = num(d.hz);
  for (const v of Object.values(d.tsb ?? {})) n += num(v);
  return n;
}

/** The key a set counts on: the hour dhikr of one slot, or a phrase. */
export const setKey = (mode: 'hour' | number, slot?: number | null): string => (mode === 'hour' ? `hz${slot ?? ''}` : String(mode));

/** Where the current set stands: the count inside it and the set's number (from 1). */
export function setOf(count: number, resetAt: number, range: number): { inSet: number; set: number } {
  const c = Math.max(0, count - Math.max(0, resetAt));
  return { inSet: c % range, set: Math.floor(c / range) + 1 };
}

/** True when this count just finished a set. */
export const setDone = (count: number, resetAt: number, range: number): boolean => {
  const c = count - Math.max(0, resetAt);
  return c > 0 && c % range === 0;
};

/** The next value in a cycle (range or goal buttons). */
export function nextOf<T>(list: readonly T[], cur: T): T {
  const i = list.indexOf(cur);
  return list[(i + 1) % list.length]!;
}

const WEEK_LETTERS = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];

export interface WeekDay {
  key: string;
  letter: string;
  met: boolean;
  today: boolean;
}

/** The last 7 worship days (oldest first) with a ✓ where the goal was met, and the streak of days in a row. */
export function weekOf(today: Date, totalOf: (key: string) => number, goal: number): { days: WeekDay[]; streak: number } {
  const todayKey = dayKey(today);
  const days: WeekDay[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDays(today, -i);
    const key = dayKey(d);
    days.push({ key, letter: WEEK_LETTERS[d.getDay()]!, met: totalOf(key) >= goal, today: key === todayKey });
  }
  let streak = 0;
  let d = totalOf(todayKey) >= goal ? today : addDays(today, -1);
  while (streak < 400 && totalOf(dayKey(d)) >= goal) {
    streak++;
    d = addDays(d, -1);
  }
  return { days, streak };
}
