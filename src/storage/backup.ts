/**
 * The backup file (step S15): one file with every saved record, and the import of a v23 backup file.
 * Kept from v23 (reference/v23/index.html 1931–1933, 2305–2320): one JSON file named by date, a check that the file
 * is the app's before anything is replaced, the date and the number of days shown first, then everything replaced.
 * New: the data in place before a restore is kept as one undo, and a v23 file is turned into the new records.
 *
 * File: `{ app: 'manhaji', format: 1, schemaVersion, at, records: { key: value } }`, the keys and values as saved
 * (`day.<date>`, `quran.*`, `nawawi.*`, `tasbih.*`, `opt.*`, `prog.v1`, `settings.v1`, `v23.rest`).
 * Each screen's loader checks the values it reads, so a damaged entry never breaks a screen.
 */
import type { SaveResult, Store } from './store';
import { SCHEMA_VERSION } from './store';
import { ASK_KEY } from './ask';
import { dayKey } from '../core/time';
import { WEATHER_KEY } from './weather';

export const BACKUP_APP = 'manhaji';
export const BACKUP_FORMAT = 1;
/** The data in place before the last restore, for one undo. Never in a backup file. */
export const UNDO_KEY = 'backup.undo';
/** v23 parts that have no screen yet (time plan, coach notes, own order…), kept as they were. */
export const V23_REST_KEY = 'v23.rest';
/** Bigger than this is not a backup of the app (v23's limit). */
export const MAX_BYTES = 8e6;

export type Records = Record<string, unknown>;
export interface BackupFile {
  app: typeof BACKUP_APP;
  format: typeof BACKUP_FORMAT;
  schemaVersion: number;
  at: string;
  records: Records;
}
export type ReadResult =
  | { ok: true; kind: 'manhaji' | 'v23'; at: string; days: number; records: Records }
  | { ok: false; error: 'too-big' | 'not-backup' };

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const KEY_OK = /^[a-z][a-z0-9]*(\.[a-z0-9-]+)*$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
/** Records about this phone, not about the person: never in a backup, never touched by a restore (D-EASY-2). */
const STAYS = new Set<string>([UNDO_KEY, ASK_KEY]);
const keyOk = (k: string): boolean => k.length <= 64 && KEY_OK.test(k) && !STAYS.has(k) && k !== WEATHER_KEY; // the last forecast is not the person's data either: never in a backup, asked again after a restore (D-WEATHER-1)

/** Every saved record, as it is now. */
export function currentRecords(store: Store): Records {
  const out: Records = {};
  for (const k of store.keys()) {
    if (!keyOk(k)) continue;
    const v = store.get<unknown>(k);
    if (v !== undefined) out[k] = v;
  }
  return out;
}

export const daysIn = (r: Records): number => Object.keys(r).filter((k) => k.startsWith('day.')).length;
/** Anything worth a backup file by itself (D-BRING-1): ticks, the Quran place, the programme… not the settings alone. */
export const hasProgress = (r: Records): boolean => Object.keys(r).some((k) => k !== 'settings.v1' && k !== 'order.hint' && !k.startsWith('opt.'));

export function makeBackup(store: Store, now: Date): BackupFile {
  return { app: BACKUP_APP, format: BACKUP_FORMAT, schemaVersion: SCHEMA_VERSION, at: now.toISOString(), records: currentRecords(store) };
}

export const backupName = (now: Date): string => `manhaji-backup-${dayKey(now)}.json`;
export const backupText = (f: BackupFile): string => JSON.stringify(f);

/** Reads a file: a backup of this app, or a v23 backup (`{ app: 'manhaj', v: 1, S }`). Nothing is saved here. */
export function readBackup(text: string): ReadResult {
  if (text.length > MAX_BYTES) return { ok: false, error: 'too-big' };
  let o: unknown;
  try { o = JSON.parse(text); } catch { return { ok: false, error: 'not-backup' }; }
  if (!isObj(o)) return { ok: false, error: 'not-backup' };
  const at = typeof o.at === 'string' ? o.at.slice(0, 10) : '';
  if (o.app === BACKUP_APP && isObj(o.records) && typeof o.format === 'number' && o.format <= BACKUP_FORMAT) {
    const records: Records = {};
    for (const [k, v] of Object.entries(o.records)) if (keyOk(k) && v !== undefined && v !== null) records[k] = v;
    return { ok: true, kind: 'manhaji', at: DATE.test(at) ? at : '', days: daysIn(records), records };
  }
  if (o.app === 'manhaj' && isObj(o.S) && isObj(o.S.d)) {
    const records = fromV23(o.S);
    return { ok: true, kind: 'v23', at: DATE.test(at) ? at : '', days: daysIn(records), records };
  }
  return { ok: false, error: 'not-backup' };
}

/** The file types the phone's picker offers: Drive and other apps do not always call a backup file JSON (D-BRING-1). */
export const BACKUP_TYPES = '.json,application/json,application/octet-stream,text/plain';

/** Reads a file the person picked; `why` says in plain words why it cannot be used. */
export async function readPicked(f: File): Promise<Extract<ReadResult, { ok: true }> | { ok: false; why: string }> {
  const big = { ok: false as const, why: 'الملف كبير جداً، ليس نسخة من التطبيق.' };
  if (f.size > MAX_BYTES) return big;
  let text: string;
  try { text = await f.text(); } catch { return { ok: false, why: 'تعذّرت قراءة الملف.' }; }
  const r = readBackup(text);
  if (r.ok) return r;
  return r.error === 'too-big' ? big : { ok: false, why: 'هذا الملف ليس نسخة احتياطية من منهاجي.' };
}

const num = (x: unknown): number | null => {
  const n = typeof x === 'number' ? x : typeof x === 'string' && x.trim() ? Number(x) : NaN;
  return Number.isFinite(n) ? n : null;
};
const DAY_PARTS = ['qpg', 'qpk', 'nwn', 'tsb', 'hz', 'hzs'] as const;
/** v23 colours → the new ones: «داكن» is the night look, «Claude» goes back to automatic. */
const LOOK: Record<string, string> = { auto: 'auto', light: 'light', dark: 'night', claude: 'auto' };

/**
 * A v23 state `S` (reference/v23/index.html 1475–1476) as the new records. Each v23 day is split into its marks
 * (`day.`), its Quran pages (`quran.day.`), its hadith (`nawawi.day.`) and its tasbih (`tasbih.`). Parts with no
 * screen yet go to `v23.rest` unchanged.
 */
export function fromV23(S: Record<string, unknown>): Records {
  const out: Records = {};
  const d = isObj(S.d) ? S.d : {};
  const tsbc = isObj(S.tsbc) ? S.tsbc : {};
  for (const [k, day] of Object.entries(d)) {
    if (!DATE.test(k) || !isObj(day)) continue;
    const marks: Record<string, true | number> = {};
    for (const [id, v] of Object.entries(day)) {
      if ((DAY_PARTS as readonly string[]).includes(id)) continue;
      if (v === true) marks[id] = true;
      else if (typeof v === 'number' && Number.isFinite(v) && v > 0) marks[id] = Math.floor(v);
    }
    if (Object.keys(marks).length) out[`day.${k}`] = marks;
    const pg = Array.isArray(day.qpg) ? day.qpg.map(num).filter((n): n is number => n != null) : [];
    const pk = num(day.qpk) ?? 0;
    if (pg.length || pk > 0) out[`quran.day.${k}`] = { pg, pk };
    const nwn = num(day.nwn);
    if (nwn != null) out[`nawawi.day.${k}`] = { n: nwn };
    const off = tsbc.offK === k && isObj(tsbc.off) ? tsbc.off : {};
    const hz = num(day.hz) ?? 0;
    if (isObj(day.tsb) || hz > 0 || isObj(day.hzs) || Object.keys(off).length) {
      out[`tasbih.${k}`] = { tsb: isObj(day.tsb) ? day.tsb : {}, hz, hzs: isObj(day.hzs) ? day.hzs : {}, off };
    }
  }

  // Quran: bookmark, last page read, khatma, options.
  if (isObj(S.qpos) && num(S.qpos.s) != null) {
    out['quran.mark'] = { s: num(S.qpos.s), a: num(S.qpos.a) ?? 1, pg: num(S.qpos.pg) ?? 0, t: 0 };
  }
  const qlast = num(S.qlast);
  if (qlast != null && qlast >= 1) {
    const qla = Array.isArray(S.qla) && S.qla.length === 3 && num(S.qla[2]) === qlast ? S.qla.map(num) : [0, 0];
    out['quran.last'] = { pg: qlast, s: qla[0] ?? 0, a: qla[1] ?? 0, n: typeof S.qln === 'string' ? S.qln.slice(0, 40) : '', t: num(S.qlt) ?? 0 };
  }
  if (isObj(S.qk)) out['quran.khatma'] = { b: S.qk.b, n: num(S.qk.n) ?? 0, st: S.qk.st ?? null };
  const cfg = isObj(S.cfg) ? S.cfg : {};
  out['opt.quran'] = {
    theme: S.qth === 'night' ? 'night' : 'cream',
    red: S.qred !== false,
    size: Math.round(num(S.qfs) ?? 26),
    days: num(cfg.kd) ?? 30,
  };

  // The 40 Nawawi.
  if (isObj(S.nw) && Array.isArray(S.nw.r)) out['nawawi.read'] = { r: S.nw.r.map(num).filter((n): n is number => n != null) };
  const nwl = num(S.nwl);
  if (nwl != null && nwl >= 1) out['nawawi.last'] = { n: nwl, t: 0 };

  // Tasbih options.
  if (Object.keys(tsbc).length) {
    out['opt.tasbih'] = {
      phrase: num(tsbc.dh) ?? 0,
      range: num(tsbc.range) ?? 100,
      vibrate: tsbc.vib !== false,
      goal: num(tsbc.goal) ?? 1000,
    };
  }

  // «برنامجي» and the settings.
  out['prog.v1'] = {
    hidden: Array.isArray(S.hidden) ? S.hidden : [],
    n: isObj(cfg.n) ? cfg.n : {},
    added: Array.isArray(S.custom) ? S.custom : [],
    my: Array.isArray(cfg.my) ? cfg.my : [],
  };
  out['settings.v1'] = {
    city: cfg.city,
    hoff: num(cfg.hoff) ?? undefined,
    off: isObj(cfg.off) ? cfg.off : {},
    look: LOOK[String(cfg.look)] ?? 'auto',
    // v23 «rem»: adhan on/off, each prayer's bell and the sound (S24); the hour dhikr part stays in the rest below.
    rem: isObj(cfg.rem) ? { adhan: cfg.rem.adhan, ap: cfg.rem.ap, sound: cfg.rem.sound } : undefined,
  };

  // «وقتي» (S30): bedtime, work, the parts' minutes and names, and your pieces; checked when read (storage/plan).
  const plan: Record<string, unknown> = {};
  for (const k of ['sleep', 'work', 'tgt', 'lbl', 'pcs'] as const) if (cfg[k] !== undefined) plan[k] = cfg[k];
  if (Object.keys(plan).length) out['plan.v1'] = plan;

  // Kept for the screens to come: time plan, targets and labels, reminders, qada, coach, own order, saved percents.
  const rest: Record<string, unknown> = {};
  for (const k of ['sleep', 'work', 'tgt', 'lbl', 'pcs', 'rem', 'qa', 'nw'] as const) if (cfg[k] !== undefined) rest[`cfg.${k}`] = cfg[k];
  for (const k of ['coach', 'ord', 'dp', 'start'] as const) if (S[k] !== undefined && S[k] !== null) rest[k] = S[k];
  if (Object.keys(rest).length) out[V23_REST_KEY] = rest;
  return out;
}

const failed = (r: SaveResult): r is { ok: false; error: string } => !r.ok;

function replaceAll(store: Store, records: Records): SaveResult {
  for (const k of store.keys()) {
    if (STAYS.has(k)) continue;
    const r = store.remove(k);
    if (failed(r)) return r;
  }
  for (const [k, v] of Object.entries(records)) {
    if (!keyOk(k)) continue;
    const r = store.set(k, v);
    if (failed(r)) return r;
  }
  return { ok: true };
}

/**
 * Replaces all saved data with `records`. The data in place is kept first as the undo; if a save fails half way,
 * the data in place is put back.
 */
export function restoreRecords(store: Store, records: Records, now: Date): SaveResult {
  const before = currentRecords(store);
  const u = store.set(UNDO_KEY, { at: now.toISOString(), records: before });
  if (failed(u)) return u;
  const r = replaceAll(store, records);
  if (failed(r)) { replaceAll(store, before); return r; }
  return { ok: true };
}

/** When the last restore happened, if it can still be undone. */
export function undoAt(store: Store): string | null {
  const u = store.get<unknown>(UNDO_KEY);
  return isObj(u) && isObj(u.records) && typeof u.at === 'string' ? u.at : null;
}

/** Puts back the data in place before the last restore. */
export function undoRestore(store: Store): SaveResult {
  const u = store.get<unknown>(UNDO_KEY);
  if (!isObj(u) || !isObj(u.records)) return { ok: false, error: 'no undo' };
  const r = replaceAll(store, u.records);
  if (failed(r)) return r;
  return store.remove(UNDO_KEY);
}
