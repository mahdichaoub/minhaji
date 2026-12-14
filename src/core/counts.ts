/**
 * The one counting function (audit rule R07). Home, calendar, the task list and Progress all count
 * through `countTasks`, so their numbers always agree.
 */
import { periodIndex, type PeriodId } from './day';

export interface CountItem {
  id: string;
  period: PeriodId;
  /** How many times it must be done (1 for a simple task, 100 for «سبحان الله» ×100). */
  target: number;
  /** How many times it was done. */
  done: number;
}

export interface Counts {
  /** Tasks fully done. */
  done: number;
  /** All tasks. */
  total: number;
  /** total − done. */
  left: number;
  /** Whole percent 0–100 of tasks done (0 when there are no tasks). */
  percent: number;
  /** Tasks not done whose period is already over. */
  pastTime: number;
}

export const isDone = (i: CountItem): boolean => i.done >= Math.max(1, i.target);

/** Counts tasks at the current period `now` (pass 'nawm' at night; omit to skip "past their time"). */
export function countTasks(items: readonly CountItem[], now?: PeriodId): Counts {
  const total = items.length;
  const done = items.filter(isDone).length;
  const cur = now === undefined ? -1 : periodIndex(now);
  const pastTime = cur < 0 ? 0 : items.filter((i) => !isDone(i) && periodIndex(i.period) < cur).length;
  return { done, total, left: total - done, percent: total ? Math.round((done / total) * 100) : 0, pastTime };
}

/** Counts per period, same rules, for the bars and the sections of «ما لم أنجزه اليوم». */
export function countByPeriod(items: readonly CountItem[], now?: PeriodId): Record<PeriodId, Counts> {
  const out = {} as Record<PeriodId, Counts>;
  for (const p of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'nawm'] as const) out[p] = countTasks(items.filter((i) => i.period === p), now);
  return out;
}
