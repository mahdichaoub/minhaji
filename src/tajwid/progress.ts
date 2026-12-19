// The saved record «tajwid.v1» (S33, R03, rule 5): { done: { [lessonId]: { best, of, at } }, last }.
// The Store wraps it in the envelope with schemaVersion. A bad entry is dropped; ids the course does not know are kept.
import type { SaveResult, Store } from '../storage/store';

export const TAJWID_KEY = 'tajwid.v1';

export interface DoneEntry { best: number; of: number; at: string }
export interface TajwidRecord { done: Record<string, DoneEntry>; last: string | null }

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;

/** The record, checked field by field; anything that is not as expected is left out, and nothing throws. */
export function readTajwid(store: Store): TajwidRecord {
  const raw = store.get<unknown>(TAJWID_KEY);
  const out: TajwidRecord = { done: {}, last: null };
  if (!isObj(raw)) return out;
  if (isObj(raw['done'])) {
    for (const [id, e] of Object.entries(raw['done'])) {
      if (!isObj(e)) continue;
      const { best, of, at } = e;
      if (isCount(best) && isCount(of) && of > 0 && best <= of && typeof at === 'string' && at !== '') out.done[id] = { best, of, at };
    }
  }
  if (typeof raw['last'] === 'string') out.last = raw['last'];
  return out;
}

/** Saves a finished quiz: the best score is kept and never lowered. */
export function recordResult(store: Store, r: { lesson: string; correct: number; of: number; at: string }): SaveResult {
  const cur = readTajwid(store);
  const old = cur.done[r.lesson];
  const better = !old || r.correct / r.of > old.best / old.of;
  cur.done[r.lesson] = better ? { best: r.correct, of: r.of, at: r.at } : { ...old, at: r.at };
  return store.set(TAJWID_KEY, cur);
}

/** Remembers the lesson the user opened last. */
export function setLast(store: Store, id: string): SaveResult {
  const cur = readTajwid(store);
  cur.last = id;
  return store.set(TAJWID_KEY, cur);
}
