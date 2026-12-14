/**
 * Today's acts (step S04): the schedule of the day, cut into units that can be marked done.
 * Pure: no storage, no clock. Home and today's wird (S05) both read the day through here,
 * and every number goes through `core/counts` (audit rule R07).
 * Kept from v23 (`reference/v23/index.html` 1573–1587, 2395–2397): an item with a list is one unit
 * per entry (id `<item>.<i>`); a counted item is done when its count reaches its target;
 * marking the whole item done marks every entry.
 */
import { periods, showsOn, type Period, type ScheduleItem } from '../content';
import { countTasks, type CountItem, type Counts } from './counts';
import { isFastingDay, isFriday, isThursday, type PeriodId } from './day';

/** The day's marks, as in v23: `true` for done, a number for how many times so far. */
export type DayMarks = Record<string, true | number>;

export interface Unit {
  id: string;
  /** The act's title (an entry of a list: its name). */
  title: string;
  /** For an entry of a list, the list's title. */
  parentTitle?: string;
  parentId?: string;
  period: PeriodId;
  /** How many times (1 for a simple act). */
  target: number;
  /** An obligatory prayer. */
  fard: boolean;
}

/** The 5 obligatory prayers and the matching «in the mosque» acts, in prayer order. */
export const FARD_IDS = ['ff', 'zf', 'af', 'mf', 'if'] as const;
export const MOSQUE_IDS = ['fmj', 'zmj', 'amj', 'mmj', 'imj'] as const;

const countOf = (c: unknown): number =>
  typeof c === 'number' ? c : typeof c === 'string' && /^\d+/.test(c) ? parseInt(c, 10) : 0;

const shortTitle = (s: string): string => {
  const w = s.replace(/\n/g, ' ').split(' ');
  return w.length > 5 ? w.slice(0, 5).join(' ') + '…' : s;
};

/** The units of one schedule item. */
export function unitsOf(item: ScheduleItem, period: PeriodId): Unit[] {
  if (!Array.isArray(item.list)) {
    return [{ id: item.id, title: item.t, period, target: Math.max(1, item.n ?? 1), fard: !!item.fard }];
  }
  return (item.list as { nm?: string; t?: string; c?: unknown }[]).map((x, i) => {
    const n = countOf(x.c);
    return {
      id: `${item.id}.${i}`,
      title: x.nm ?? shortTitle(x.t ?? ''),
      parentTitle: item.t,
      parentId: item.id,
      period,
      target: n > 1 ? n : 1,
      fard: false,
    };
  });
}

/** The items shown on `day`, period by period (day rules: Friday, Thursday, fasting days). */
export function itemsOn(day: Date, hijriOffset = 0, schedule: readonly Period[] = periods): { period: Period; items: ScheduleItem[] }[] {
  const rule = { friday: isFriday(day), thursday: isThursday(day), fastingDay: isFastingDay(day, hijriOffset) };
  return schedule.map((p) => ({ period: p, items: p.items.filter((it) => showsOn(it, rule)) }));
}

/** All units of the day, in schedule order. */
export function unitsOn(day: Date, hijriOffset = 0, schedule: readonly Period[] = periods): Unit[] {
  return itemsOn(day, hijriOffset, schedule).flatMap(({ period, items }) => items.flatMap((it) => unitsOf(it, period.id)));
}

/** How many times a unit was done today. */
export function doneCount(u: Unit, marks: DayMarks): number {
  if (u.parentId && marks[u.parentId] === true) return u.target;
  const m = marks[u.id];
  return m === true ? u.target : Math.min(u.target, Number(m) || 0);
}

export const unitDone = (u: Unit, marks: DayMarks): boolean => doneCount(u, marks) >= u.target;

/** The units as counting items, for `core/counts`. */
export const toCountItems = (units: readonly Unit[], marks: DayMarks): CountItem[] =>
  units.map((u) => ({ id: u.id, period: u.period, target: u.target, done: doneCount(u, marks) }));

export interface NowTask {
  /** The first unit not done yet in the period (obligatory prayer first), or null when all are done. */
  first: Unit | null;
  counts: Counts;
}

/** What to do now in `period` (v23 `nowTask`). */
export function nowTask(units: readonly Unit[], period: PeriodId, marks: DayMarks): NowTask {
  const here = units.filter((u) => u.period === period);
  const ordered = here.filter((u) => u.fard).concat(here.filter((u) => !u.fard));
  return { first: ordered.find((u) => !unitDone(u, marks)) ?? null, counts: countTasks(toCountItems(here, marks)) };
}

/** Marks with one unit set done (a simple act) or one more time counted. */
export function markDone(marks: DayMarks, u: Unit): DayMarks {
  return { ...marks, [u.id]: u.target > 1 ? u.target : true };
}

/** Toggles a simple act (a prayer circle). */
export function toggle(marks: DayMarks, id: string): DayMarks {
  const next = { ...marks };
  if (next[id]) delete next[id];
  else next[id] = true;
  return next;
}
