/**
 * A second copy of every saved record (D-KEEP-1, Mahdi 19 Dec 2026: "find a solution about saving the progress").
 * The app saves in the web view's own storage (store.ts), which Android may clear. So after each change the
 * phone also keeps one copy of all the app's records, as they are saved, in the app's own files (src/native/keep.ts).
 * At launch, when the web view's storage has lost every record, they are put back from that copy.
 * Nothing here changes the shape of a record: the copy holds each record's saved text exactly.
 */
import type { Backend } from './store';
import { PREFIX } from './store';
import { dayKey } from '../core/time';

export const KEEP_FORMAT = 1;

export interface KeepCopy {
  app: 'manhaji';
  kind: 'keep';
  format: typeof KEEP_FORMAT;
  at: string;
  /** Each saved record by its full key (`manhaji.day.2026-12-19`…), as the text that was saved. */
  items: Record<string, string>;
}

/** The app's own keys in this storage (`manhaji.…`). */
export function appKeys(backend: Backend): string[] {
  const out: string[] = [];
  for (let i = 0; i < backend.length; i++) {
    const k = backend.key(i);
    if (k?.startsWith(PREFIX)) out.push(k);
  }
  return out.sort();
}

export const hasData = (backend: Backend): boolean => appKeys(backend).length > 0;

/** The copy of every record now. */
export function copyOf(backend: Backend, now: Date): KeepCopy {
  const items: Record<string, string> = {};
  for (const k of appKeys(backend)) {
    const v = backend.getItem(k);
    if (v != null) items[k] = v;
  }
  return { app: 'manhaji', kind: 'keep', format: KEEP_FORMAT, at: now.toISOString(), items };
}

/** Reads a kept copy; anything else (empty, damaged, another file) → null. */
export function readCopy(text: string | null | undefined): KeepCopy | null {
  if (!text) return null;
  let o: unknown;
  try { o = JSON.parse(text); } catch { return null; }
  if (!o || typeof o !== 'object') return null;
  const c = o as Partial<KeepCopy>;
  if (c.app !== 'manhaji' || c.kind !== 'keep' || typeof c.format !== 'number' || c.format > KEEP_FORMAT) return null;
  if (!c.items || typeof c.items !== 'object' || Array.isArray(c.items)) return null;
  const items: Record<string, string> = {};
  for (const [k, v] of Object.entries(c.items)) if (k.startsWith(PREFIX) && typeof v === 'string') items[k] = v;
  return { app: 'manhaji', kind: 'keep', format: KEEP_FORMAT, at: typeof c.at === 'string' ? c.at : '', items };
}

/**
 * Puts the records back, only when the storage has none of the app's records left (so nothing saved is ever
 * written over). Returns how many records came back.
 */
export function restoreCopy(backend: Backend, copy: KeepCopy | null): number {
  if (!copy || hasData(backend)) return 0;
  let n = 0;
  for (const [k, v] of Object.entries(copy.items)) {
    try { backend.setItem(k, v); n++; } catch { /* the phone refused: keep what came back */ }
  }
  return n;
}

/** The same storage, telling `onChange` after each save or removal of one of the app's records. */
export function watchedBackend(inner: Backend, onChange: () => void): Backend {
  return {
    getItem: (k) => inner.getItem(k),
    setItem: (k, v) => { inner.setItem(k, v); if (k.startsWith(PREFIX)) onChange(); },
    removeItem: (k) => { inner.removeItem(k); if (k.startsWith(PREFIX)) onChange(); },
    get length() { return inner.length; },
    key: (i) => inner.key(i),
  };
}

/** The day's automatic backup file (same content as «احفظ نسخة في ملف», so «استرجع من ملف» reads it). */
export const autoBackupName = (now: Date): string => `manhaji-auto-${dayKey(now)}.json`;
/** How many automatic backup files the phone keeps (the newest ones). */
export const AUTO_BACKUPS_KEPT = 7;
