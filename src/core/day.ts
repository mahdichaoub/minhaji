/**
 * The worship day and its special days.
 * - The day runs from Fajr to Fajr: before Fajr still belongs to the day before.
 * - Periods: fajr, dhuhr, asr, maghrib, isha, then «nawm» (night) from 90 minutes after Isha until Fajr.
 * - Friday items only on Friday; fasting on Monday, Thursday and hijri 13–15, never in Ramadan or on feast days.
 * Same results as v23 `clock` and `isFastD` (reference 1427, 1657–1658).
 */
import { hijriDate } from './hijri';
import { prayerTimes, type CityId, type PrayerOffsets, type PrayerTimes } from './prayer-times';
import { addDays } from './time';

export type PeriodId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha' | 'nawm';
export const PERIODS: readonly PeriodId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'nawm'];

/** Minutes after Isha when the night period starts. */
export const NIGHT_AFTER_ISHA_MIN = 90;

export const isFriday = (d: Date): boolean => d.getDay() === 5;
export const isThursday = (d: Date): boolean => d.getDay() === 4;

/** Feast days on which fasting is not allowed: 1 Shawwal and 10–13 Dhu al-Hijja. */
export function isFeastDay(d: Date, hoff = 0): boolean {
  const h = hijriDate(d, hoff);
  return !!h && ((h.m === 10 && h.d === 1) || (h.m === 12 && h.d >= 10 && h.d <= 13));
}

export const isRamadan = (d: Date, hoff = 0): boolean => hijriDate(d, hoff)?.m === 9;

/**
 * Voluntary fasting day: Monday, Thursday, or hijri 13–15 (the white days); never in Ramadan or on a feast day.
 * If the phone has no hijri calendar: Monday and Thursday only.
 */
export function isFastingDay(d: Date, hoff = 0): boolean {
  const w = d.getDay();
  const h = hijriDate(d, hoff);
  if (!h) return w === 1 || w === 4;
  if (h.m === 9 || isFeastDay(d, hoff)) return false;
  return w === 1 || w === 4 || (h.d >= 13 && h.d <= 15);
}

/** Eve reminders: the day before Friday, and the day before each fasting day. */
export const isFridayEve = (d: Date): boolean => isFriday(addDays(d, 1));
export const isFastingEve = (d: Date, hoff = 0): boolean => isFastingDay(addDays(d, 1), hoff);

export interface DayNow {
  /** The worship day (midday of it, local), which starts at Fajr. */
  day: Date;
  period: PeriodId;
  /** Prayer times of the worship day. */
  times: PrayerTimes;
  /** Start of each period of the worship day. */
  starts: Record<PeriodId, Date>;
}

function periodStarts(t: PrayerTimes): Record<PeriodId, Date> {
  return { fajr: t.fajr, dhuhr: t.dhuhr, asr: t.asr, maghrib: t.maghrib, isha: t.isha, nawm: new Date(t.isha.getTime() + NIGHT_AFTER_ISHA_MIN * 60000) };
}

/** Which worship day and period `now` belongs to. */
export function dayAndPeriod(now: Date, city: CityId = 'marrakech', off: PrayerOffsets = {}): DayNow {
  const today = prayerTimes(now, city, off);
  const before = now < today.fajr;
  const day = addDays(now, before ? -1 : 0);
  day.setHours(12, 0, 0, 0);
  const times = before ? prayerTimes(day, city, off) : today;
  const starts = periodStarts(times);
  let period: PeriodId = 'fajr';
  if (before) period = 'nawm';
  else for (const p of PERIODS) if (now >= starts[p]) period = p;
  return { day, period, times, starts };
}

/** Index of the period in the day, for "past / now / upcoming". */
export const periodIndex = (p: PeriodId): number => PERIODS.indexOf(p);
