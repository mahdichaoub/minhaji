// The Quran wird on «ورد اليوم» (S25, v23 rowHTML 1716, actHTML/ucardHTML 2753, sheetHTML 1843): the morning and
// evening Quran acts show today's pages against the khatma target, and a button that opens the mushaf where the
// reader stopped («أكمل من صفحة N»), not the index.
import { khatmaCount, khatmaTarget } from '../../core/quran';
import { dayKey } from '../../core/time';
import type { Unit } from '../../core/today';
import { loadKhatma, loadLast, loadQuranDay, loadQuranOptions } from '../../storage/quran';
import type { Store } from '../../storage/store';

export interface WirdQuran {
  /** pages read today (v23 `o.qpg.length`) */
  read: number;
  /** today's khatma target (v23 `qkTarget()`) */
  target: number;
  /** pages of this khatma read (v23 `qkCount()`) */
  count: number;
  /** the last page read (v23 `S.qlast || 1`) */
  last: number;
}

export const isWird = (u: Pick<Unit, 'id'>): boolean => u.id === 'wird_m' || u.id === 'wird_e';

export function wirdQuran(store: Store, day: Date): WirdQuran {
  const key = dayKey(day);
  const today = loadQuranDay(store, key);
  const k = loadKhatma(store);
  return {
    read: today.pg.length,
    target: khatmaTarget(k, today, key, loadQuranOptions(store).days),
    count: khatmaCount(k),
    last: loadLast(store)?.pg ?? 1,
  };
}

/** v23's line under the act while it is not done. */
export const wirdLine = (w: WirdQuran): string => `اليوم ${w.read} من ${w.target} صفحة (هدف الختمة)`;
