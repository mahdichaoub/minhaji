// Phone reminders (step S14): the same messages the app shows while it is open (S12, v23 `evToday`), planned for
// the next few days so the phone can show them with the app closed. Pure: it only builds the list; the phone link
// is src/native/reminders.ts.
import { alertWords as W } from '../content';
import { eveTexts, messagesOn, type TimedDhikr } from './alerts';
import { dayAndPeriod } from './day';
import { prayerTimes, type CityId, type PrayerOffsets } from './prayer-times';
import { addDays } from './time';
import type { PrayerName } from './time-words';
import type { DayMarks, Unit } from './today';

/** One phone reminder. The id is stable for a day and a place in that day, so a new plan replaces the old one. */
export interface Reminder { id: number; at: number; title: string; body: string; prayer?: PrayerName }

/** Days planned after the current worship day. Each time the app opens, the plan starts again from now (D-S14-2). */
export const PLAN_DAYS = 7;
/** The eve reminder (tomorrow is Friday or a fasting day) comes this long after Isha's adhan (D-S14-3). */
export const EVE_AFTER_ISHA_MIN = 30;

export interface PlanInput {
  now: Date;
  city: CityId;
  offsets: PrayerOffsets;
  hijriOffset: number;
  /** The day's acts, as «برنامجي» sets them. */
  unitsOn: (day: Date) => Unit[];
  /** The day's marks (empty for days still to come). */
  marksOn: (day: Date) => DayMarks;
  /** Your own dhikr at a set hour. */
  own: readonly TimedDhikr[];
  /** Which prayers' adhan rings (S24); by default all of them. */
  adhan?: (p: PrayerName) => boolean;
  days?: number;
}

/** Every reminder from now on for the next days, soonest first. Nothing in the past. */
export function planReminders(p: PlanInput): Reminder[] {
  const start = dayAndPeriod(p.now, p.city, p.offsets).day;
  const out: Reminder[] = [];
  const days = p.days ?? PLAN_DAYS;
  // The worship day turns at Fajr, so before Fajr the current day is still yesterday's: plan it and `days` more.
  for (let i = 0; i <= days; i++) {
    const day = addDays(start, i);
    const times = prayerTimes(day, p.city, p.offsets);
    const list = messagesOn(day, times, p.unitsOn(day), p.marksOn(day), p.own, p.adhan);
    const eveAt = times.isha.getTime() + EVE_AFTER_ISHA_MIN * 60000;
    for (const text of eveTexts(day, p.hijriOffset)) list.push({ at: eveAt, title: W.title, body: text });
    list.forEach((m, k) => {
      if (m.at > p.now.getTime()) out.push({ id: (i + 1) * 100 + k, at: m.at, title: m.title, body: m.body, ...(m.prayer ? { prayer: m.prayer } : {}) });
    });
  }
  return out.sort((a, b) => a.at - b.at || a.id - b.id);
}
