import { describe, expect, it } from 'vitest';
import { createStore, memoryBackend, PREFIX, SCHEMA_VERSION, type Backend } from '../../src/storage/store';

const fixedNow = () => new Date('2026-12-14T10:00:00Z');

describe('R03: saving with a version number', () => {
  it('saves at once and reads back', () => {
    const b = memoryBackend();
    const s = createStore(b, fixedNow);
    expect(s.set('day.2026-12-14.tasbih', { count: 33 })).toEqual({ ok: true });
    expect(s.get('day.2026-12-14.tasbih')).toEqual({ count: 33 });
    const raw = JSON.parse(b.getItem(PREFIX + 'day.2026-12-14.tasbih')!);
    expect(raw).toEqual({ schemaVersion: SCHEMA_VERSION, savedAt: '2026-12-14T10:00:00.000Z', value: { count: 33 } });
  });
  it('small records: one key per thing, listed in order', () => {
    const s = createStore(memoryBackend(), fixedNow);
    s.set('settings', { city: 'marrakech' });
    s.set('day.2026-12-14.fajr', { done: true });
    expect(s.keys()).toEqual(['day.2026-12-14.fajr', 'settings']);
  });
  it('a failed save returns an error and tells the listeners, without throwing', () => {
    const full: Backend = { ...memoryBackend(), setItem: () => { throw new Error('QuotaExceededError'); } };
    const s = createStore(full, fixedNow);
    const seen: string[] = [];
    s.onSaveError((k, e) => seen.push(`${k}: ${e}`));
    expect(s.set('settings', {})).toEqual({ ok: false, error: 'QuotaExceededError' });
    expect(seen).toEqual(['settings: QuotaExceededError']);
  });
  it('broken or unversioned saved text reads as missing, not as a crash', () => {
    const b = memoryBackend();
    b.setItem(PREFIX + 'a', '{not json');
    b.setItem(PREFIX + 'b', JSON.stringify({ value: 1 }));
    const s = createStore(b, fixedNow);
    expect(s.get('a')).toBeUndefined();
    expect(s.get('b')).toBeUndefined();
  });
  it('remove', () => {
    const s = createStore(memoryBackend(), fixedNow);
    s.set('x', 1);
    expect(s.remove('x')).toEqual({ ok: true });
    expect(s.get('x')).toBeUndefined();
  });
});
