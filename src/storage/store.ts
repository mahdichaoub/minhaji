/**
 * Saving (audit rule R03): each change is saved at once, as a small record with a version number.
 * A failed save is reported (the screen shows a warning) and never throws.
 * Backup and the import of v23 data: `backup.ts` (step S15).
 */
export const SCHEMA_VERSION = 1;
export const PREFIX = 'manhaji.';

export interface SavedRecord<T> {
  schemaVersion: number;
  savedAt: string;
  value: T;
}

/** The part of `localStorage` the store needs, so tests can pass a fake. */
export interface Backend {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  readonly length: number;
  key(index: number): string | null;
}

export type SaveResult = { ok: true } | { ok: false; error: string };

export interface Store {
  get<T>(key: string): T | undefined;
  set<T>(key: string, value: T): SaveResult;
  remove(key: string): SaveResult;
  keys(): string[];
  /** Called after every failed save, for the warning. Returns a function that stops listening. */
  onSaveError(fn: (key: string, error: string) => void): () => void;
}

export function createStore(backend: Backend, now: () => Date = () => new Date()): Store {
  const listeners = new Set<(key: string, error: string) => void>();
  const fail = (key: string, e: unknown): SaveResult => {
    const error = e instanceof Error ? e.message : String(e);
    for (const fn of listeners) fn(key, error);
    return { ok: false, error };
  };
  return {
    get<T>(key: string): T | undefined {
      try {
        const raw = backend.getItem(PREFIX + key);
        if (raw == null) return undefined;
        const rec = JSON.parse(raw) as SavedRecord<T>;
        if (typeof rec !== 'object' || rec === null || typeof rec.schemaVersion !== 'number') return undefined;
        return rec.value;
      } catch {
        return undefined;
      }
    },
    set<T>(key: string, value: T): SaveResult {
      const rec: SavedRecord<T> = { schemaVersion: SCHEMA_VERSION, savedAt: now().toISOString(), value };
      try {
        backend.setItem(PREFIX + key, JSON.stringify(rec));
        return { ok: true };
      } catch (e) {
        return fail(key, e);
      }
    },
    remove(key: string): SaveResult {
      try {
        backend.removeItem(PREFIX + key);
        return { ok: true };
      } catch (e) {
        return fail(key, e);
      }
    },
    keys(): string[] {
      const out: string[] = [];
      for (let i = 0; i < backend.length; i++) {
        const k = backend.key(i);
        if (k?.startsWith(PREFIX)) out.push(k.slice(PREFIX.length));
      }
      return out.sort();
    },
    onSaveError(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

/** A store kept in memory, for tests; `refusedBackend` builds on it. */
export function memoryBackend(): Backend {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
    get length() {
      return m.size;
    },
    key: (i) => [...m.keys()][i] ?? null,
  };
}

/**
 * The fallback when the phone gives the app no storage at all (D-SAFE-1): a change stays while the app is open, and
 * every save reports that it failed, so the screens say so instead of losing it in silence.
 */
export function refusedBackend(): Backend {
  const inner = memoryBackend();
  return {
    getItem: (k) => inner.getItem(k),
    setItem: (k, v) => { inner.setItem(k, v); throw new Error('The phone refused its storage'); },
    removeItem: (k) => inner.removeItem(k),
    get length() { return inner.length; },
    key: (i) => inner.key(i),
  };
}
