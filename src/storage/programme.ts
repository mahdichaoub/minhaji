/**
 * «برنامجي» records (step S10), saved with a version number (R03). Named after v23's so the v23 import (S15)
 * maps one to one:
 * - `prog.v1` `{ hidden, n, added, my }`: acts switched off (v23 `S.hidden`), your counts (v23 `cfg.n`), library adhkar
 *   added to a prayer time (v23 `S.custom`) and your own dhikr (v23 `cfg.my`);
 * - `settings.v1` `{ city, hoff, off, look }`: the city, the hijri correction, the minutes added to each prayer
 *   (v23 `cfg.city`, `cfg.hoff`, `cfg.off`) and the colours (v23 `cfg.look`).
 * Missing or unreadable = v23's defaults. Each part is checked, so one bad entry never loses the rest.
 */
import { PERIODS, type PeriodId } from '../core/day';
import { cleanAdhan, DEFAULT_ADHAN, type AdhanSetting } from '../core/adhan';
import { cleanAlerts, DEFAULT_ALERTS, type AlertSettings } from '../core/alerts';
import { DEFAULT_HIJRI_OFFSET } from '../core/hijri';
import { cleanPlace, type CityId, type PrayerKey, type PrayerOffsets } from '../core/prayer-times';
import { EMPTY_PROGRAMME, LIBRARY, PRAYER_KEYS, type MyDhikr, type MyWhen, type Programme } from '../core/programme';
import type { SaveResult, Store } from './store';

export const PROGRAMME_KEY = 'prog.v1';
export const SETTINGS_KEY = 'settings.v1';
/** The colours: by the sun (v23 «تلقائي»), always light, always night. Same words as the ui's `LookSetting`. */
export type LookSetting = 'auto' | 'light' | 'night';

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const WHENS: readonly MyWhen[] = ['after', 'time', 'morning', 'evening', 'sleep'];

function cleanMy(x: unknown): MyDhikr | null {
  if (!isObj(x) || typeof x.id !== 'string' || typeof x.t !== 'string' || !x.t.trim()) return null;
  const w = WHENS.includes(x.w as MyWhen) ? (x.w as MyWhen) : 'after';
  const p = Array.isArray(x.p) ? PRAYER_KEYS.filter((k) => (x.p as unknown[]).includes(k)) : [];
  const n = typeof x.n === 'number' && Number.isFinite(x.n) ? Math.max(1, Math.min(1000, Math.round(x.n))) : 1;
  return { id: x.id, t: x.t.slice(0, 300), n, w, p: w === 'after' && !p.length ? [...PRAYER_KEYS] : p,
    at: typeof x.at === 'string' && /^\d\d:\d\d$/.test(x.at) ? x.at : '10:00', on: x.on !== false };
}

export function loadProgramme(store: Store): Programme {
  const v = store.get<unknown>(PROGRAMME_KEY);
  if (!isObj(v)) return { ...EMPTY_PROGRAMME };
  const hidden = Array.isArray(v.hidden) ? v.hidden.filter((x): x is string => typeof x === 'string') : [];
  const n: Record<string, number> = {};
  if (isObj(v.n)) for (const [k, x] of Object.entries(v.n)) if (typeof x === 'number' && x >= 1 && x <= 1000) n[k] = Math.round(x);
  const added = Array.isArray(v.added)
    ? v.added.filter((a): a is Programme['added'][number] =>
      isObj(a) && typeof a.lid === 'string' && !!LIBRARY[a.lid] && PERIODS.includes(a.pid as PeriodId) && a.id === `c_${a.lid}_${a.pid}`)
    : [];
  const my = Array.isArray(v.my) ? v.my.map(cleanMy).filter((m): m is MyDhikr => m !== null) : [];
  return { hidden: [...new Set(hidden)], n, added, my };
}
export const saveProgramme = (store: Store, p: Programme): SaveResult => store.set(PROGRAMME_KEY, p);

/**
 * Where the prayer times come from (D-LOC-1): `ask` the user once, `auto` by the phone's location (city then holds the
 * last place found, `geo:<lat>,<lng>`), or `city` from the list.
 */
export type WhereSetting = 'ask' | 'auto' | 'city';
/** `rem`: the adhan alerts (S24, v23 `S.cfg.rem`): on or off, each prayer's bell, and the alert sound. */
/** `alerts` (D-ALERTS-1): «التنبيهات»; settings saved before it load with its defaults. */
export interface Settings { city: CityId; hoff: number; off: PrayerOffsets; look: LookSetting; rem: AdhanSetting; where: WhereSetting; alerts: AlertSettings }
export const DEFAULT_SETTINGS: Settings = { city: 'marrakech', hoff: DEFAULT_HIJRI_OFFSET, off: {}, look: 'auto', rem: DEFAULT_ADHAN, where: 'city', alerts: DEFAULT_ALERTS };
const WHERES: readonly WhereSetting[] = ['ask', 'auto', 'city'];
const OFF_KEYS: readonly PrayerKey[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const LOOKS: readonly LookSetting[] = ['auto', 'light', 'night'];

/** `askFirst`: on the phone app, someone who has not chosen yet is asked once whether to use their location (D-LOC-1). */
export function loadSettings(store: Store, askFirst = false): Settings {
  const v = store.get<unknown>(SETTINGS_KEY);
  const firstWhere: WhereSetting = askFirst ? 'ask' : 'city';
  if (!isObj(v)) return { ...DEFAULT_SETTINGS, off: {}, rem: cleanAdhan(undefined), where: firstWhere, alerts: cleanAlerts(undefined) };
  const city = cleanPlace(v.city) ?? DEFAULT_SETTINGS.city;
  // A saved choice stands; only someone who never chose is asked, and only on the phone app.
  const where: WhereSetting = WHERES.includes(v.where as WhereSetting) ? (v.where as WhereSetting) : firstWhere;
  const off: PrayerOffsets = {};
  if (isObj(v.off)) for (const k of OFF_KEYS) { const x = v.off[k]; if (typeof x === 'number' && Number.isInteger(x) && x !== 0 && Math.abs(x) <= 60) off[k] = x; }
  return {
    city,
    hoff: typeof v.hoff === 'number' && Number.isInteger(v.hoff) && Math.abs(v.hoff) <= 2 ? v.hoff : DEFAULT_SETTINGS.hoff,
    off,
    look: LOOKS.includes(v.look as LookSetting) ? (v.look as LookSetting) : DEFAULT_SETTINGS.look,
    rem: cleanAdhan(v.rem),
    where,
    alerts: cleanAlerts(v.alerts),
  };
}
export const saveSettings = (store: Store, s: Settings): SaveResult => store.set(SETTINGS_KEY, s);

/** D-EASY-8: what someone new starts with, where it differs from the defaults: no reminder at every hour. */
const NEW_USER = { alerts: { hour: false } };
/**
 * D-EASY-8 (pick 3A): the calm start is for new people only. With no record at all, the hour's dhikr is off; the choice
 * is saved together with the first record they make, so the next launch still knows. Nothing is written before that: the
 * phone's safe copy (D-KEEP-1) must never be replaced by an almost empty one. Anyone with a record keeps what they had.
 */
export function openStore(store: Store, askFirst = false): { store: Store; settings: Settings } {
  const settings = loadSettings(store, askFirst);
  if (store.keys().length > 0) return { store, settings };
  let fresh = true;
  return {
    settings: { ...settings, alerts: { ...settings.alerts, ...NEW_USER.alerts } },
    store: {
      ...store,
      set<T>(key: string, value: T): SaveResult {
        if (fresh) {
          fresh = false;
          if (key !== SETTINGS_KEY && store.keys().length === 0) store.set(SETTINGS_KEY, NEW_USER);
        }
        return store.set(key, value);
      },
    },
  };
}
