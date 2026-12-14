/**
 * The calendar page (step S09): special days, the 7-day strip and the next prayer.
 * Same rules as v23 `special`, `renderPT` and `ptToday` (reference/v23/index.html 2569–2594, 2407–2420).
 * The special-day lines themselves are content (src/content/special-days.json), never typed here.
 */
import { hijriDate } from './hijri';
import { prayerTimes, type CityId, type PrayerOffsets } from './prayer-times';
import { addDays } from './time';
import type { PrayerName } from './time-words';

/** The special-day rules, in v23's order. */
export type SpecialRule =
  | 'ramadan' | 'eid_fitr' | 'dhul_hijja_ten' | 'arafah' | 'eid_adha' | 'tashreeq'
  | 'new_year' | 'tasua' | 'ashura' | 'white_days' | 'monday' | 'thursday' | 'friday';

/** Weekday rules: they show a line but no dot in the strip. */
export const WEEKDAY_RULES: readonly SpecialRule[] = ['monday', 'thursday', 'friday'];

/** The special days of `d` (local day), as v23 `special(d)`. Nothing when the phone has no hijri calendar. */
export function specialRules(d: Date, hoff = 0): SpecialRule[] {
  const h = hijriDate(d, hoff);
  const w = d.getDay(), o: SpecialRule[] = [];
  if (!h) return o;
  const m = h.m, x = h.d;
  const feast = (m === 10 && x === 1) || (m === 12 && x >= 10 && x <= 13);
  if (m === 9) o.push('ramadan');
  if (m === 10 && x === 1) o.push('eid_fitr');
  if (m === 12 && x <= 9) o.push('dhul_hijja_ten');
  if (m === 12 && x === 9) o.push('arafah');
  if (m === 12 && x === 10) o.push('eid_adha');
  if (m === 12 && x >= 11 && x <= 13) o.push('tashreeq');
  if (m === 1 && x === 1) o.push('new_year');
  if (m === 1 && x === 9) o.push('tasua');
  if (m === 1 && x === 10) o.push('ashura');
  if (!feast && m !== 9 && x >= 13 && x <= 15) o.push('white_days');
  if (!feast && m !== 9 && (w === 1 || w === 4)) o.push(w === 1 ? 'monday' : 'thursday');
  if (w === 5) o.push('friday');
  return o;
}

/** The strip shows a dot under a day with a special day other than a weekday one. */
export const hasDot = (d: Date, hoff = 0): boolean => specialRules(d, hoff).some((r) => !WEEKDAY_RULES.includes(r));

/**
 * Where the calendar stands: `sel` is the chosen day and `week` the shown week, both counted from today
 * (0 = today, −7 = a week ago). The strip shows week·7 − 3 … week·7 + 3.
 */
export interface CalendarPlace { sel: number; week: number }
export const TODAY: CalendarPlace = { sel: 0, week: 0 };

/** The 7 offsets of the strip. */
export const stripOffsets = (p: CalendarPlace): number[] => Array.from({ length: 7 }, (_, i) => p.week * 7 - 3 + i);

/** «الأسبوع السابق» / «التالي»: the week moves by `by` and the chosen day goes to the middle of it (v23 `ptw`). */
export const moveWeek = (p: CalendarPlace, by: number): CalendarPlace => {
  const week = p.week + by;
  return { week, sel: week * 7 };
};

/** Tapping a day of the strip, or «العودة إلى اليوم» with 0 (v23 `ptday`). */
export const chooseDay = (off: number): CalendarPlace => ({ sel: off, week: Math.round(off / 7) });

/** The chosen day, at midday, from the worship day `today`. */
export const dayAt = (today: Date, off: number): Date => {
  const d = addDays(today, off);
  d.setHours(12, 0, 0, 0);
  return d;
};

const FIVE: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

/** The next of the 5 prayers after `now` (tomorrow's Fajr after Isha). */
export function nextPrayer(now: Date, city: CityId = 'marrakech', off: PrayerOffsets = {}): { prayer: PrayerName; at: Date } {
  const t = prayerTimes(now, city, off);
  for (const p of FIVE) if (t[p] > now) return { prayer: p, at: t[p] };
  return { prayer: 'fajr', at: prayerTimes(addDays(now, 1), city, off).fajr };
}

/** A prayer row's state on today's list (v23 `ptToday`): marked, now, not marked after its time, or later. */
export type RowState = 'ok' | 'now' | 'missed' | 'later';
export function rowState(marked: boolean, isCurrent: boolean, time: Date | null, now: Date): RowState {
  if (marked) return 'ok';
  if (isCurrent) return 'now';
  if (time && now > time) return 'missed';
  return 'later';
}
