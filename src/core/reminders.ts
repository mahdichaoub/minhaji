// Phone reminders (step S14): the same messages the app shows while it is open (S12, v23 `evToday`), planned for
// the next few days so the phone can show them with the app closed. Pure: it only builds the list; the phone link
// is src/native/reminders.ts.
import { alertWords as W } from '../content';
import { alertKindOn, eveTexts, inQuietNight, joinSameMinute, messagesOn, type AlertKind, type AlertSettings, type TimedDhikr, type TimedMessage } from './alerts';
import { dayAndPeriod } from './day';
import { prayerTimes, type CityId, type PrayerOffsets } from './prayer-times';
import { addDays } from './time';
import { hourDhikrOf, hourSlot, SLOT_MIN } from './tasbih';
import type { PrayerName } from './time-words';
import type { DayMarks, Unit } from './today';

/** One phone reminder. The id is stable for a day and a place in that day, so a new plan replaces the old one. */
export interface Reminder { id: number; at: number; title: string; body: string; prayer?: PrayerName; kind?: AlertKind; open?: string }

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
  /** D-ALERTS-1: the switches of «التنبيهات» and the quiet night; without them every alert comes, as before. */
  alerts?: AlertSettings;
  /** D-ALERTS-1: the hour dhikr texts, taken in turn (with «ذكر الساعة» on, one at each new hour with the app closed). */
  hourTexts?: readonly string[];
}

/** D-ALERTS-1: the hour dhikr of a day at the start of each hour slot after the first (as the app shows it while open). */
export function hourMessages(times: ReturnType<typeof prayerTimes>, texts: readonly string[]): TimedMessage[] {
  const out: TimedMessage[] = [];
  if (!texts.length) return out;
  for (let k = 1; k < 24; k++) {
    const at = times.fajr.getTime() + k * SLOT_MIN * 60000;
    const slot = hourSlot(new Date(at), times);
    if (slot !== k) continue; // inside a prayer's own time, or past bedtime
    const t = hourDhikrOf(k, texts);
    if (t) out.push({ at, kind: 'hour', title: W.hour_title, body: t, open: `tasbih:hour:${k}` }); // D-ALERT-GO-1, D-HOUR-HOLD-1: opens the counter on this very dhikr
  }
  return out;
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
    for (const text of eveTexts(day, p.hijriOffset)) list.push({ at: eveAt, kind: 'eve', title: W.title, body: text });
    if (p.alerts?.hour && p.hourTexts) list.push(...hourMessages(times, p.hourTexts));
    // D-ALERTS-1: the night before this day's Fajr and the night after its Isha
    const before = prayerTimes(addDays(day, -1), p.city, p.offsets), after = prayerTimes(addDays(day, 1), p.city, p.offsets);
    const quiet = (at: number) => inQuietNight(at, times, after.fajr) || inQuietNight(at, before, times.fajr);
    // the id keeps each message's place in the day's full list, so a switch turned off does not move the others
    const kept = list.map((m, k) => ({ ...m, k })).filter((m) => {
      if (m.at <= p.now.getTime()) return false;
      return !(p.alerts && (!alertKindOn(p.alerts, m.kind) || (p.alerts.quiet && m.kind !== 'adhan' && quiet(m.at))));
    });
    for (const m of joinSameMinute(kept)) {
      out.push({
        id: (i + 1) * 100 + m.k, at: m.at, title: m.title, body: m.body,
        ...(m.prayer ? { prayer: m.prayer } : {}), ...(m.kind ? { kind: m.kind } : {}), ...(m.open ? { open: m.open } : {}),
      });
    }
  }
  return out.sort((a, b) => a.at - b.at || a.id - b.id);
}
