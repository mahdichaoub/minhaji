/**
 * Options of «ورد اليوم» (step S05): `opt.today`, saved with a version number (R03).
 * Missing or unreadable = v23's defaults: auto-advance on, list view.
 */
import type { SaveResult, Store } from './store';

export interface TodayOptions {
  /** After an act is done, go to the next open act (v21). */
  autoAdvance: boolean;
  view: 'list' | 'cards';
}

export const TODAY_OPTIONS_KEY = 'opt.today';
export const DEFAULT_TODAY_OPTIONS: TodayOptions = { autoAdvance: true, view: 'list' };

export function loadTodayOptions(store: Store): TodayOptions {
  const v = store.get<Partial<TodayOptions>>(TODAY_OPTIONS_KEY);
  if (!v || typeof v !== 'object') return { ...DEFAULT_TODAY_OPTIONS };
  return {
    autoAdvance: typeof v.autoAdvance === 'boolean' ? v.autoAdvance : DEFAULT_TODAY_OPTIONS.autoAdvance,
    view: v.view === 'cards' || v.view === 'list' ? v.view : DEFAULT_TODAY_OPTIONS.view,
  };
}

export const saveTodayOptions = (store: Store, o: TodayOptions): SaveResult => store.set(TODAY_OPTIONS_KEY, o);
