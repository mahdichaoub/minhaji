// Alerts (step S12), kept from v23 (reference/v23/index.html 1595–1622 «function alerts», 2952–2960 «evToday»).
// Pure rules: what the alerts list says now, and which messages come at a time of the day. The words come from
// src/content/alerts.json (copied from v23 by the extractor); this file only fills in their {names}.
import { alertWords as W, reminderWords as RW } from '../content';
import { isFastingDay } from './day';
import { hijriDate } from './hijri';
import type { PrayerTimes } from './prayer-times';
import { addDays, formatTime } from './time';
import { PRAYER_NAMES, type PrayerName } from './time-words';
import { doneCount, type DayMarks, type Unit } from './today';

/** d: danger, w: watch, ok: good news (v23's levels, in that order). */
export type AlertLevel = 'd' | 'w' | 'ok';
export interface Alert {
  level: AlertLevel;
  text: string;
  /** A prayer not yet logged: the alert offers «سجّلها الآن», which opens that prayer time. */
  go?: PrayerName;
}

const fill = (s: string, v: Record<string, string | number>): string => s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ''));
const PRAYERS: readonly PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const FARD_OF: Record<PrayerName, string> = { fajr: 'ff', dhuhr: 'zf', asr: 'af', maghrib: 'mf', isha: 'if' };
const marked = (m: DayMarks, id: string) => Boolean(m[id]);

export interface AlertInput {
  /** The time now. */
  now: Date;
  /** The worship day (it turns after Isha's night period). */
  day: Date;
  /** The worship day's prayer times. */
  times: PrayerTimes;
  hijriOffset?: number;
  /** Yesterday's marks, or null when yesterday is before your first day. */
  yesterday: DayMarks | null;
  /** Today's marks. */
  today: DayMarks;
  /** The faith score and how many past days it counts. */
  score: { score: number; days: number };
  /** Points up or down against the week before, or null when there are too few days. */
  trend: number | null;
}

/** The eve reminders of a worship day: tomorrow is Friday, or a fasting day (never in Ramadan or a feast). */
export function eveTexts(day: Date, hijriOffset = 0): string[] {
  const out: string[] = [];
  const tomorrow = addDays(day, 1), w = tomorrow.getDay();
  if (w === 5) out.push(W.friday_eve);
  if (isFastingDay(tomorrow, hijriOffset)) {
    const h = hijriDate(tomorrow, hijriOffset);
    const dayWord = w === 1 ? W.fasting_monday : w === 4 ? W.fasting_thursday : W.fasting_white + (h ? fill(W.fasting_white_day, { d: h.d }) : '');
    out.push(fill(W.fasting_eve, { day: dayWord }));
  }
  return out;
}

/** The alerts list, most urgent first (v23 `alerts()`). */
export function alertsFor(a: AlertInput): Alert[] {
  const out: Alert[] = [];
  if (a.yesterday) {
    const missed = PRAYERS.filter((p) => !marked(a.yesterday!, FARD_OF[p]));
    if (missed.length) {
      const prayers = missed.map((p) => fill(W.missed_item, { name: PRAYER_NAMES[p] })).join(W.list_join);
      out.push({ level: 'd', text: fill(W.missed_yesterday, { prayers }) });
    }
  }
  const scored = a.score.days >= 2;
  if (scored && a.score.score < 40) out.push({ level: 'd', text: fill(W.score_danger, { score: a.score.score }) });
  else if (scored && a.score.score < 60) out.push({ level: 'w', text: fill(W.score_low, { score: a.score.score }) });
  if (a.trend != null && a.trend <= -15) out.push({ level: 'w', text: fill(W.trend_down, { points: -a.trend }) });
  // A prayer whose adhan was more than an hour ago and is not logged: only the latest one.
  if (a.now >= a.times.fajr) {
    let live: Alert | null = null;
    for (const p of PRAYERS) {
      if (a.now.getTime() - a.times[p].getTime() > 60 * 60000 && !marked(a.today, FARD_OF[p])) {
        live = { level: 'w', text: fill(W.not_logged, { name: PRAYER_NAMES[p], time: formatTime(a.times[p]) }), go: p };
      }
    }
    if (live) out.push(live);
  }
  // Eve reminders go right after the danger alerts: tomorrow is Friday, or a fasting day (never in Ramadan or a feast).
  const eve: Alert[] = eveTexts(a.day, a.hijriOffset ?? 0).map((text) => ({ level: 'w', text }));
  out.splice(out.filter((x) => x.level === 'd').length, 0, ...eve);
  if (!out.length && scored && a.score.score >= 60) out.push({ level: 'ok', text: fill(W.good, { score: a.score.score }) });
  const rank: Record<AlertLevel, number> = { d: 0, w: 1, ok: 2 };
  return out.sort((x, y) => rank[x.level] - rank[y.level]);
}

/** The alerts that ask something of you (the bell's count and the cards leave out good news). */
export const needsYou = (list: readonly Alert[]): Alert[] => list.filter((x) => x.level !== 'ok');

/** A message shown at a time of the day, while the app is open (v23 `evToday`). */
export interface TimedMessage {
  at: number;
  title: string;
  body: string;
  /** D-ALERTS-1: which alert this is, so each can be switched off on «التنبيهات». */
  kind?: AlertKind;
  /** set on the message at a prayer's adhan (D-ADHAN-1: on the phone it rings the adhan itself) */
  prayer?: PrayerName;
  /** D-ADHKAR-START-1: the page the alert's «اقرأ الأذكار» opens («today:<time>:<act>»). */
  open?: string;
}

/** Your own dhikr set «في ساعة محددة»: its text, count and «HH:MM»; `id` (D-ALERT-GO-1): its id in «برنامجي», so its alert opens it. */
export interface TimedDhikr { t: string; n: number; at: string; id?: string }

/** D-ALERT-GO-1: the page that opens one act on «ورد اليوم», or nothing when the act is not in today's acts. */
const openOf = (u: Unit | undefined): string | undefined => (u ? `today:${u.period}:${u.id}` : undefined);
const withOpen = (open: string | undefined): { open?: string } => (open ? { open } : {});

const withCount = (t: string, n: number) => t + (n > 1 ? fill(W.count_mark, { n }) : '');

/**
 * Today's messages: at each adhan (with your own dhikr still left after that prayer), at each of your own dhikr's
 * hour, and half an hour before Fajr, Dhuhr, Asr and Maghrib end when that prayer is not logged. `adhan` says which
 * prayers' adhan rings (v23 `evToday` skips a prayer whose bell is off, S24); by default all of them.
 * D-REMIND-1 adds (not in v23): your acts after a prayer whose bell is off, as a plain reminder at its time; Isha not
 * logged, two hours after its adhan; morning adhkar or wird not done, an hour after sunrise; evening adhkar or wird
 * not done, 45 minutes before Isha.
 */
export function messagesOn(
  day: Date, times: PrayerTimes, units: readonly Unit[], marks: DayMarks, own: readonly TimedDhikr[],
  adhan: (p: PrayerName) => boolean = () => true,
): TimedMessage[] {
  const out: TimedMessage[] = [];
  for (const p of PRAYERS) {
    const left = units
      .filter((u) => u.period === p && u.id.startsWith('u_') && doneCount(u, marks) < u.target)
      .map((u) => withCount(u.title, u.target));
    if (!adhan(p)) {
      // D-REMIND-1: the bell is off, so no adhan; your own acts after that prayer still get their reminder.
      // D-ALERT-GO-1: its button opens the first of those acts
      const first = units.find((u) => u.period === p && u.id.startsWith('u_') && doneCount(u, marks) < u.target);
      if (left.length) out.push({ at: times[p].getTime(), kind: 'own', title: fill(RW.tasks_title, { name: PRAYER_NAMES[p] }), body: fill(W.adhan_after, { list: left.join(W.list_join) }), ...withOpen(openOf(first)) });
      continue;
    }
    out.push({
      at: times[p].getTime(),
      prayer: p,
      kind: 'adhan',
      title: fill(W.adhan_title, { name: PRAYER_NAMES[p] }),
      body: left.length ? fill(W.adhan_after, { list: left.join(W.list_join) }) : W.adhan_default,
    });
  }
  for (const m of own) {
    const [h, mi] = m.at.split(':').map(Number);
    const d = new Date(day);
    d.setHours(h ?? 0, mi ?? 0, 0, 0);
    // D-ALERT-GO-1: its button opens that dhikr («u_<id>», in the time its hour falls in)
    const unit = m.id ? units.find((u) => u.id === `u_${m.id}` || u.parentId === `u_${m.id}`) : undefined;
    out.push({ at: d.getTime(), kind: 'own', title: W.own_title, body: withCount(m.t, m.n), ...withOpen(openOf(unit)) });
  }
  const ends: [PrayerName, keyof PrayerTimes][] = [['fajr', 'sunrise'], ['dhuhr', 'asr'], ['asr', 'maghrib'], ['maghrib', 'isha']];
  for (const [p, next] of ends) {
    if (!marked(marks, FARD_OF[p])) {
      // D-ALERT-GO-1: its button opens that prayer, to log it
      out.push({ at: times[next].getTime() - 30 * 60000, kind: 'ends', title: fill(W.ends_title, { name: PRAYER_NAMES[p] }), body: W.ends_body, ...withOpen(openOf(units.find((u) => u.id === FARD_OF[p]))) });
    }
  }
  // D-REMIND-1: Isha not logged two hours after its adhan; morning and evening acts not done before their time runs out.
  if (!marked(marks, FARD_OF.isha)) {
    out.push({ at: times.isha.getTime() + ISHA_LEFT_AFTER_MIN * 60000, kind: 'ends', title: fill(W.ends_title, { name: PRAYER_NAMES.isha }), body: RW.isha_body, ...withOpen(openOf(units.find((u) => u.id === FARD_OF.isha))) });
  }
  for (const [ids, at] of [[MORNING_ACTS, times.sunrise.getTime() + MORNING_LEFT_AFTER_SUNRISE_MIN * 60000], [EVENING_ACTS, times.isha.getTime() - EVENING_LEFT_BEFORE_ISHA_MIN * 60000]] as const) {
    const lists = ids
      .map((id) => units.filter((u) => u.id === id || u.parentId === id))
      .filter((us) => us.length && us.some((u) => doneCount(u, marks) < u.target));
    const left = lists.map((us) => us[0]!.parentTitle ?? us[0]!.title);
    // D-ALERT-GO-1: its button opens the first act not done of the first list left
    const first = lists[0]?.find((u) => doneCount(u, marks) < u.target);
    if (left.length) out.push({ at, kind: 'left', title: RW.left_title, body: left.join(W.list_join), ...withOpen(openOf(first)) });
  }
  // D-ADHKAR-START-1: the time of the morning, evening and sleep adhkar has come, while that list is not all read.
  for (const s of START_ACTS) {
    const next = units.find((u) => (u.id === s.id || u.parentId === s.id) && doneCount(u, marks) < u.target);
    if (!next) continue; // all read, or taken out of «برنامجي»
    const name = RW[s.name];
    out.push({
      at: times[s.from].getTime() + s.after * 60000, kind: 'start',
      title: fill(RW.start_title, { name }), body: fill(RW.start_body, { name }), open: `today:${next.period}:${next.id}`,
    });
  }
  return out;
}

/**
 * D-ADHKAR-START-1: when each adhkar's time starts: morning 20 minutes after Fajr's adhan (after the prayer), evening
 * 30 minutes after Asr's (Maghrib to the "not done" alert is only about half an hour in winter), sleep two hours after
 * Isha's, the very minute the quiet night starts (that minute itself is not quiet).
 */
export const START_ACTS: readonly { id: string; from: 'fajr' | 'asr' | 'isha'; after: number; name: 'start_morning' | 'start_evening' | 'start_sleep' }[] = [
  { id: 'adhk_m', from: 'fajr', after: 20, name: 'start_morning' },
  { id: 'adhk_e', from: 'asr', after: 30, name: 'start_evening' },
  { id: 'adhk_n', from: 'isha', after: 120, name: 'start_sleep' },
];

/**
 * D-ADHKAR-START-1: the sleep adhkar alert and "Isha not logged" fall on the same minute; when both come they come as
 * one alert: the sleep one's words and list, asking to log Isha too, kept as an 'ends' alert. Run after the switches
 * are applied.
 */
export function joinSameMinute<T extends Pick<TimedMessage, 'at' | 'kind' | 'body'>>(list: readonly T[]): T[] {
  const out: T[] = [];
  for (const m of list) {
    if (m.kind !== 'ends' && m.kind !== 'start') { out.push(m); continue; }
    const other = m.kind === 'ends' ? 'start' : 'ends';
    const k = out.findIndex((x) => x.at === m.at && x.kind === other);
    if (k < 0) { out.push(m); continue; }
    const start = m.kind === 'start' ? m : out[k]!;
    // it stays an 'ends' alert (a prayer not logged leads), with the sleep adhkar's words and list
    out[k] = { ...start, kind: 'ends', body: start.body + RW.start_and_isha };
  }
  return out;
}

/**
 * D-ALERT-TONE-1 (Mahdi, 21 Dec 2026: change the alerts' sound): the app's own calm tones (res/raw/alert_*): «ندى» one
 * soft bell (the default), «نسيم» two soft notes going down, «إشراق» three notes going up.
 */
export type AlertTone = 'nada' | 'nasim' | 'ishraq';
export const ALERT_TONES: readonly [AlertTone, string][] = [['nada', 'ندى'], ['nasim', 'نسيم'], ['ishraq', 'إشراق']];

/**
 * D-ALERT-GO-1 (Mahdi, 21 Dec 2026: an alert's button takes you straight to the task): the words of the button that
 * opens the alert's task, by the kind of alert.
 */
export function openLabelOf(kind: AlertKind | undefined): string {
  return kind === 'start' ? RW.start_button
    : kind === 'ends' ? RW.go_prayer
      : kind === 'left' ? RW.go_left
        : kind === 'hour' ? RW.go_hour
          : RW.go_own;
}

/** D-REMIND-1: Isha's "not logged" reminder comes this long after its adhan (before sleep). */
export const ISHA_LEFT_AFTER_MIN = 120;
/** D-REMIND-1: the morning acts' reminder comes this long after sunrise. */
export const MORNING_LEFT_AFTER_SUNRISE_MIN = 60;
/** D-REMIND-1: the evening acts' reminder comes this long before Isha (not at the minute of Maghrib's own reminder). */
export const EVENING_LEFT_BEFORE_ISHA_MIN = 45;
/** D-REMIND-1: the morning and evening acts that get a reminder when not done (morning and evening adhkar, Quran wird). */
export const MORNING_ACTS = ['adhk_m', 'wird_m'] as const;
export const EVENING_ACTS = ['adhk_e', 'wird_e'] as const;

/**
 * The message to show for the time between the last check and now: the latest one that came, looking back
 * at most 15 minutes (v23 `checkEvents`), so a phone that slept does not get a pile of old messages.
 */
export function dueMessage(list: readonly TimedMessage[], lastCheck: number, now: number): TimedMessage | null {
  const from = Math.max(lastCheck, now - 15 * 60000);
  let last: TimedMessage | null = null;
  for (const m of list) if (m.at > from && m.at <= now && (!last || m.at > last.at)) last = m;
  return last;
}

/**
 * D-ALERTS-1: the kinds of alert, each with its own switch on «التنبيهات» (the adhan keeps its bells): «لم تسجّل
 * الصلاة», «الأذكار والورد», «ذكرك وأعمالك في وقتها», «ذكر الساعة», «ليلة الجمعة والصيام»; D-ADHKAR-START-1 adds
 * «حان وقت الأذكار».
 */
export type AlertKind = 'adhan' | 'ends' | 'left' | 'own' | 'hour' | 'eve' | 'start';

/** D-ALERTS-1: what «التنبيهات» keeps: a switch for each kind, the reminder tone, and the quiet night. */
export interface AlertSettings {
  ends: boolean;
  left: boolean;
  own: boolean;
  hour: boolean;
  eve: boolean;
  /** D-ADHKAR-START-1: «حان وقت الأذكار» (missing in settings saved before it: on). */
  start: boolean;
  /** «نغمة منهاجي» or «صوت الهاتف» (with «صوت التنبيه» off, reminders only vibrate). */
  tone: 'chime' | 'phone';
  /** No reminder from two hours after Isha until Fajr; the adhan still rings. */
  quiet: boolean;
}

export const DEFAULT_ALERTS: AlertSettings = { ends: true, left: true, own: true, hour: true, eve: true, start: true, tone: 'chime', quiet: true };

/** Cleans a saved value (unknown shape) back to alert settings; anything missing or wrong takes the default. */
export function cleanAlerts(v: unknown): AlertSettings {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  const flag = (k: keyof AlertSettings) => (typeof o[k] === 'boolean' ? (o[k] as boolean) : (DEFAULT_ALERTS[k] as boolean));
  return {
    ends: flag('ends'), left: flag('left'), own: flag('own'), hour: flag('hour'), eve: flag('eve'), start: flag('start'),
    tone: o.tone === 'phone' ? 'phone' : 'chime',
    quiet: flag('quiet'),
  };
}

/** Whether an alert of this kind comes (the adhan is decided by its bells, not here). */
export const alertKindOn = (a: AlertSettings, k: AlertKind | undefined): boolean =>
  k === undefined || k === 'adhan' ? true : a[k];

/** D-ALERTS-1: the quiet night of a worship day: from two hours after Isha until that day's Fajr is over… */
export const QUIET_AFTER_ISHA_MIN = 120;

/** …so a reminder (not the adhan) at `at` is held back when the quiet night is on. */
export function inQuietNight(at: number, times: PrayerTimes, nextFajr: Date): boolean {
  return at > times.isha.getTime() + QUIET_AFTER_ISHA_MIN * 60000 && at < nextFajr.getTime();
}

/**
 * D-ALERTS-2 «جرّب التنبيه»: three sample alerts, worded exactly as the real ones of the day: a prayer not logged,
 * acts left (`acts`: their titles from the schedule), and the plain test line.
 */
export function sampleAlerts(prayer: PrayerName, acts: readonly string[]): { kind: AlertKind; title: string; body: string }[] {
  return [
    { kind: 'ends', title: fill(W.ends_title, { name: PRAYER_NAMES[prayer] }), body: W.ends_body },
    { kind: 'left', title: RW.left_title, body: acts.join(W.list_join) },
    { kind: 'own', title: RW.test_title, body: RW.test_body },
  ];
}
