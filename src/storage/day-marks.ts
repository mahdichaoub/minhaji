/**
 * The day's marks (step S04), one small record per day: `day.<YYYY-MM-DD>` (audit rule R03).
 * The shape is v23's day record, so the v23 import (S15) maps one to one.
 */
import type { DayMarks } from '../core/today';
import { dayKey } from '../core/time';
import type { SaveResult, Store } from './store';

export const dayMarksKey = (day: Date): string => `day.${dayKey(day)}`;

export function loadMarks(store: Store, day: Date): DayMarks {
  const v = store.get<DayMarks>(dayMarksKey(day));
  return v && typeof v === 'object' ? v : {};
}

export const saveMarks = (store: Store, day: Date, marks: DayMarks): SaveResult => store.set(dayMarksKey(day), marks);
