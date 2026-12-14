/**
 * «تقدّمي» (step S11): the faith score, the streak, a day's percent, the week or month and «أرقامي». Pure: the
 * screen reads the saved days and passes them in. Kept from v23 (reference/v23/index.html 1586–1600 `pctOf`, `full`,
 * `streak`, `stats`; 1626–1640 `iman`; 2817–2840 `renderDash`). Every percent goes through `core/counts` (R07).
 */
import { countTasks } from './counts';
import { FARD_IDS, MOSQUE_IDS, doneCount, toCountItems, type DayMarks, type Unit } from './today';
import type { TasbihDay } from './tasbih';

/** One worship day, as the screen read it. */
export interface DayData {
  key: string;
  marks: DayMarks;
  /** The day's acts (with «برنامجي»). */
  units: readonly Unit[];
  /** Mushaf pages read that day. */
  quranPages: number;
  tasbih: TasbihDay;
}

/** v23's qada acts (`qd` in the schedule). */
export const QADA_IDS = ['fqd', 'zqd', 'aqd', 'mqd', 'iqd'] as const;
/** v23's Quran acts (`QI`): a day «with Quran» has one of them, or a page read in the mushaf. */
export const QURAN_IDS = ['wird_m', 'wird_e', 'page', 'mulk'] as const;

const marked = (m: DayMarks, id: string): boolean => !!m[id];

/** The day's percent of acts done (v23 `pctOf`), through the one counting function. */
export const dayPercent = (d: DayData): number => countTasks(toCountItems(d.units, d.marks)).percent;

/** All five obligatory prayers marked (v23 `full`). */
export const fullDay = (m: DayMarks): boolean => FARD_IDS.every((id) => marked(m, id));

/**
 * Days in a row with all five prayers (v23 `streak`): today counts once it is full, otherwise the count starts
 * yesterday. `fullOn(n)` says whether the day n days back was full (null before the first day).
 */
export function streak(fullOn: (back: number) => boolean | null): number {
  let back = fullOn(0) ? 0 : 1;
  let c = 0;
  while (c < 2000 && fullOn(back)) { c++; back++; }
  return c;
}

const fardDone = (m: DayMarks) => FARD_IDS.filter((id) => marked(m, id)).length;
const mosqueDone = (m: DayMarks) => MOSQUE_IDS.filter((id) => marked(m, id)).length;
const qadaUnits = (d: DayData) => d.units.filter((u) => (QADA_IDS as readonly string[]).includes(u.id));
const qadaDone = (d: DayData) => qadaUnits(d).reduce((s, u) => s + Math.min(u.target, doneCount(u, d.marks)), 0);
const withQuran = (d: DayData) => d.quranPages > 0 || QURAN_IDS.some((id) => marked(d.marks, id));

export type PartId = 'fard' | 'mosque' | 'sunnah' | 'quran' | 'qada' | 'steady';
export interface Part { id: PartId; name: string; weight: number; /** 0–1, or null when there is nothing to count yet. */ value: number | null }
export interface Score { score: number; parts: Part[]; /** Past days counted (at most 7). */ days: number }

/** v23's parts and weights, in its order. */
const PARTS: [PartId, string, number][] = [
  ['fard', 'الفرائض في وقتها', 35], ['mosque', 'الجماعة في المسجد', 10], ['sunnah', 'السنن والأذكار', 20],
  ['quran', 'القرآن', 10], ['qada', 'قضاء الفوائت', 10], ['steady', 'الاستمرار', 15],
];

/**
 * «مقياس الإيمان» (v23 `iman`): the last 7 days (yesterday back, never before the first day) and today.
 * Today counts only the prayers whose time has come (`duePrayers`, 0–5, in prayer order).
 */
export function faithScore(today: DayData, past: readonly DayData[], duePrayers: number, streakDays: number): Score {
  const due = FARD_IDS.slice(0, Math.max(0, Math.min(5, duePrayers)));
  let fd = 0, md = 0, fdue = 0;
  for (const d of past) { fd += fardDone(d.marks); md += mosqueDone(d.marks); fdue += 5; }
  due.forEach((id, i) => { if (marked(today.marks, id)) fd++; if (marked(today.marks, MOSQUE_IDS[i]!)) md++; });
  fdue += due.length;
  const all = [...past, today];
  const sunnah = all.reduce((s, d) => s + dayPercent(d), 0) / all.length / 100;
  const quran = all.filter(withQuran).length / all.length;
  let qd = 0, qt = 0;
  for (const d of all) { qd += qadaDone(d); qt += qadaUnits(d).reduce((s, u) => s + u.target, 0); }
  const values: Record<PartId, number | null> = {
    fard: fdue ? fd / fdue : null, mosque: fdue ? md / fdue : null, sunnah, quran, qada: qt ? qd / qt : null,
    steady: Math.min(1, streakDays / 14),
  };
  const parts = PARTS.map(([id, name, weight]) => ({ id, name, weight, value: values[id] }));
  let sw = 0, sv = 0;
  for (const p of parts) if (p.value != null) { sw += p.weight; sv += p.value * p.weight; }
  return { score: sw ? Math.round((sv / sw) * 100) : 0, parts, days: past.length };
}

/** v23 `ILV`: which level word goes with a score. */
export const levelOf = (s: number): 'from80' | 'from60' | 'from40' | 'below40' =>
  s >= 80 ? 'from80' : s >= 60 ? 'from60' : s >= 40 ? 'from40' : 'below40';

/** «أرقامي» over the past full days (v23 `stats`): prayers, in the mosque, qada prayers. */
export function myNumbers(past: readonly DayData[]): { days: number; fard: number; mosque: number; qada: number } {
  return {
    days: past.length,
    fard: past.reduce((s, d) => s + fardDone(d.marks), 0),
    mosque: past.reduce((s, d) => s + mosqueDone(d.marks), 0),
    qada: past.reduce((s, d) => s + qadaDone(d), 0),
  };
}

const avg = (xs: readonly number[]): number | null => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);

/** Points up or down against the week before (v23 `stats().trend`): null until there are 3 days of the week before. */
export function trend(last7: readonly DayData[], prev7: readonly DayData[]): number | null {
  const a = avg(last7.map(dayPercent)), b = avg(prev7.map(dayPercent));
  return prev7.length >= 3 && a != null && b != null ? a - b : null;
}

/** The tasbih of some days: the total and each phrase's count (`hz` is the hour dhikr), biggest first. */
export function tasbihOf(days: readonly DayData[]): { total: number; by: [string, number][] } {
  const by: Record<string, number> = {};
  for (const d of days) {
    for (const [k, n] of Object.entries(d.tasbih.tsb)) by[k] = (by[k] ?? 0) + n;
    if (d.tasbih.hz) by.hz = (by.hz ?? 0) + d.tasbih.hz;
  }
  const list = Object.entries(by).filter(([, n]) => n > 0).sort((x, y) => y[1] - x[1]);
  return { total: list.reduce((s, [, n]) => s + n, 0), by: list };
}
