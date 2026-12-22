// Adhan alerts for each prayer (step S24), copied from v23 (reference/v23/index.html 2971 «adhOn», 2982–2986
// «toggleAdh», 1463 «DEFCFG.rem»). Pure: which prayers ring at their adhan, and what a tap on a prayer's bell does.
import { formatTime } from './time';
import { PRAYER_NAMES, type PrayerName } from './time-words';

const PK: readonly PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

/** v23 `S.cfg.rem` (the adhan part): adhan alerts on at all, each prayer's own bell, and the alert sound. */
export interface AdhanSetting {
  adhan: boolean;
  ap: Record<PrayerName, boolean>;
  sound: boolean;
}

/** v23's default: every bell on, sound on. */
export const DEFAULT_ADHAN: AdhanSetting = {
  adhan: true,
  ap: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
  sound: true,
};

/** v23 `adhOn(k)`: the prayer's adhan rings when adhan alerts are on and its own bell is not off. */
export const adhanOn = (r: AdhanSetting, k: PrayerName): boolean => r.adhan !== false && r.ap[k] !== false;

/**
 * v23 `toggleAdh(k)`: a tap on a prayer's bell. When all adhan alerts are off, the tap turns them on for that prayer
 * only; otherwise it flips that prayer's bell. When the last bell goes off, adhan alerts turn off and the bells
 * all reset to on (so the next tap starts again from one prayer).
 */
export function toggleAdhan(r: AdhanSetting, k: PrayerName): AdhanSetting {
  const ap = { ...r.ap };
  let adhan = r.adhan;
  if (adhan === false) {
    adhan = true;
    for (const x of PK) ap[x] = x === k;
  } else ap[k] = ap[k] === false;
  if (PK.every((x) => ap[x] === false)) {
    adhan = false;
    for (const x of PK) ap[x] = true;
  }
  return { ...r, adhan, ap };
}

/** v23's message after a bell tap («celebrate»). */
export const adhanToggleText = (r: AdhanSetting, k: PrayerName): string =>
  adhanOn(r, k) ? `سينبّهك التطبيق عند أذان ${PRAYER_NAMES[k]}` : `أُوقف تنبيه أذان ${PRAYER_NAMES[k]}`;

/** Cleans a saved value (unknown shape) back to a setting; anything missing takes v23's default. */
export function cleanAdhan(v: unknown): AdhanSetting {
  const o = v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
  const ap0 = o.ap && typeof o.ap === 'object' ? (o.ap as Record<string, unknown>) : {};
  const ap = { ...DEFAULT_ADHAN.ap };
  for (const k of PK) ap[k] = ap0[k] !== false;
  return { adhan: o.adhan !== false, ap, sound: o.sound !== false };
}

/** D-REMIND-1: the next prayer after `at` in the day's times (Fajr when the day's Isha is past), for «جرّب الأذان». */
export function nextPrayer(times: Record<PrayerName, Date>, at: number): PrayerName {
  return PK.find((p) => times[p].getTime() > at) ?? 'fajr';
}

/** D-REMIND-3: what the phone reports about the adhan (see src/native/adhan.ts `AdhanPhoneState`). */
export interface AdhanReport { nextAt?: number; nextPrayer?: string; exact: boolean; last?: string; lastAt?: number }

/**
 * D-REMIND-3: the two lines on «التنبيهات على الهاتف»: when the next adhan is set (or that none is), and what happened
 * at the last one. The words are `reminderWords`; times are the phone's own clock.
 */
export function adhanReportLines(r: AdhanReport, now: Date, words: Record<string, string>): { next: string; last: string | null } {
  const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '');
  let next = words.next_none ?? '';
  if (r.nextAt && r.nextAt > now.getTime() && isPrayerName(r.nextPrayer)) {
    const at = new Date(r.nextAt);
    const today = at.toDateString() === now.toDateString();
    next = fill(words.next_adhan ?? '', { name: PRAYER_NAMES[r.nextPrayer], day: (today ? words.today : words.tomorrow) ?? '', time: formatTime(at) })
      + (r.exact ? '' : words.next_late ?? '');
  }
  const lastWord = r.last ? words['last_' + r.last] : undefined;
  const last = lastWord && r.lastAt ? fill(lastWord, { time: formatTime(new Date(r.lastAt)) }) : null;
  return { next, last };
}

/** D-ALERTS-3: what the phone holds and what happened at the last alert, for «التنبيهات على الهاتف». */
export interface AlertReport { alertCount?: number; alertNextAt?: number; alertNextTitle?: string; alertLast?: string; alertLastAt?: number }

/**
 * D-ALERTS-3: the two alert lines on «التنبيهات على الهاتف»: how many alerts the phone holds and the next one, and what
 * happened at the last one (shown, blocked by the phone, or none yet), so a screenshot tells why an alert did not come.
 */
export function alertReportLines(r: AlertReport, now: Date, words: Record<string, string>): { next: string; last: string } {
  const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '');
  let next = words.alert_none ?? '';
  if (r.alertCount && r.alertNextAt && r.alertNextAt > now.getTime()) {
    const at = new Date(r.alertNextAt);
    const today = at.toDateString() === now.toDateString();
    next = fill(words.alert_next ?? '', { count: String(r.alertCount), title: r.alertNextTitle ?? '', day: (today ? words.today : words.tomorrow) ?? '', time: formatTime(at) });
  }
  const lastWord = r.alertLast ? words['alert_last_' + r.alertLast] : undefined;
  const last = lastWord && r.alertLastAt ? fill(lastWord, { time: formatTime(new Date(r.alertLastAt)) }) : words.alert_last_never ?? '';
  return { next, last };
}

/** D-EASY-2: what on the phone may stop the adhan, the worst first; null when nothing does. */
export type AdhanTrouble = 'off' | 'lock' | 'battery';
export function adhanTrouble(p: { notifications: boolean; fullScreen: boolean; battery: boolean }): AdhanTrouble | null {
  return !p.notifications ? 'off' : !p.fullScreen ? 'lock' : !p.battery ? 'battery' : null;
}

/** D-EASY-2: after this long past its time, an adhan that did not ring counts as missed. */
export const MISSED_AFTER_MS = 2 * 60000;
/**
 * D-EASY-2: when an adhan last went wrong, or 0: the phone blocked it or its sound failed, or the phone still holds an
 * adhan whose time has passed and none rang since (missed). A phone on silent is the person's own choice.
 */
export function troubleAt(r: Pick<AdhanReport, 'nextAt' | 'last' | 'lastAt'>, now: number): number {
  const lastAt = r.lastAt ?? 0;
  const failed = r.last === 'blocked' || r.last === 'error' ? lastAt : 0;
  const missed = r.nextAt && r.nextAt < now - MISSED_AFTER_MS && lastAt < r.nextAt ? r.nextAt : 0;
  return Math.max(failed, missed);
}

/** D-EASY-2 (Mahdi's pick 6A): «لاحقاً» hides the banner this long, or until an adhan goes wrong. */
export const LATER_MS = 3 * 86400000;
export const showBanner = (later: number | undefined, bad: number, now: number): boolean =>
  later === undefined || later > now || now - later >= LATER_MS || bad > later;

const isPrayerName = (p: unknown): p is PrayerName => typeof p === 'string' && (PK as readonly string[]).includes(p);
