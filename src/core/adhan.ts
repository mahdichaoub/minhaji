// Adhan alerts for each prayer (step S24), copied from v23 (reference/v23/index.html 2971 «adhOn», 2982–2986
// «toggleAdh», 1463 «DEFCFG.rem»). Pure: which prayers ring at their adhan, and what a tap on a prayer's bell does.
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
