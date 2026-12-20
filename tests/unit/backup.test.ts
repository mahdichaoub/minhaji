// S15: the backup file, restore with one undo, and the import of a v23 backup file into the new records.
import { DEFAULT_ALERTS } from '../../src/core/alerts';
import { describe, expect, it } from 'vitest';
import {
  backupName, backupText, currentRecords, fromV23, makeBackup, MAX_BYTES, readBackup, restoreRecords, UNDO_KEY,
  undoAt, undoRestore, V23_REST_KEY,
} from '../../src/storage/backup';
import { createStore, memoryBackend, type Backend } from '../../src/storage/store';
import { loadMarks, saveMarks } from '../../src/storage/day-marks';
import { loadKhatma, loadLast, loadMark, loadQuranDay, loadQuranOptions } from '../../src/storage/quran';
import { loadNawawiDay, loadNawawiLast, loadRead } from '../../src/storage/nawawi';
import { loadTasbihDay, loadTasbihOptions } from '../../src/storage/tasbih';
import { loadProgramme, loadSettings } from '../../src/storage/programme';

const NOW = new Date(2026, 11, 15, 9, 0);
const MON = new Date(2026, 11, 14, 12, 0);

function filled() {
  const store = createStore(memoryBackend(), () => NOW);
  saveMarks(store, MON, { fajr_fard: true, sabah: 3 });
  store.set('quran.day.2026-12-14', { pg: [1, 2], pk: 2 });
  store.set('settings.v1', { city: 'fes', hoff: 1, off: {}, look: 'night' });
  return store;
}

/** A v23 state, as v23's «تنزيل» writes it (reference/v23/index.html 2312). */
const V23 = {
  d: {
    '2026-12-13': { fajr_fard: true, sabah: 2, nw_day: true, nwn: 7, qpg: [10, 11, 12], qpk: 3, tsb: { 0: 33, 2: 100 }, hz: 40, hzs: { 1: 40 } },
    '2026-12-14': { isha_fard: true, junk: 'x', neg: -2 },
    'not-a-day': { fajr_fard: true },
  },
  hidden: ['duha'],
  custom: [{ id: 'c_s1_fajr', lid: 's1', pid: 'fajr' }],
  qpos: { s: 2, a: 255, pg: 42 },
  qlast: 50, qlt: 1765000000000, qln: 'البقرة', qla: [2, 233, 50],
  qk: { b: '1'.repeat(20) + '0'.repeat(584), n: 1, st: '2026-12-01' },
  qth: 'night', qred: false, qfs: 30,
  nw: { r: [1, 2, 7] }, nwl: 7,
  tsbc: { dh: 2, range: 33, vib: false, goal: 300, off: { 2: 66 }, offK: '2026-12-13' },
  cfg: {
    city: 'rabat', hoff: -1, off: { fajr: 2, isha: -3 }, look: 'dark', kd: 60,
    n: { sabah_x: 7 }, my: [{ id: 'm1', t: 'سبحان الله', n: 33, w: 'after', p: ['asr'], on: true }],
    sleep: '23:00', work: { on: true, from: '08:00', to: '16:00' }, tgt: { quran: 20 }, rem: { on: true, every: 60 },
  },
  coach: { k: '2026-12-14', text: 'ملاحظة' },
  ord: { fajr: ['a', 'b'] },
  su: 5, du: {}, page: 2,
};
const v23File = (S: unknown = V23) => JSON.stringify({ app: 'manhaj', v: 1, at: '2026-12-14T20:00:00.000Z', S });

describe('backup file (S15)', () => {
  it('holds every saved record, named by the day', () => {
    const store = filled();
    const f = makeBackup(store, NOW);
    expect(f.app).toBe('manhaji');
    expect(f.format).toBe(1);
    expect(f.schemaVersion).toBe(1);
    expect(Object.keys(f.records).sort()).toEqual(['day.2026-12-14', 'quran.day.2026-12-14', 'settings.v1']);
    expect(f.records['day.2026-12-14']).toEqual({ fajr_fard: true, sabah: 3 });
    expect(backupName(NOW)).toBe('manhaji-backup-2026-12-15.json');
  });

  it('reads its own file back: date, days and the same records', () => {
    const store = filled();
    const r = readBackup(backupText(makeBackup(store, NOW)));
    expect(r.ok && r.kind).toBe('manhaji');
    if (!r.ok) return;
    expect(r.at).toBe(NOW.toISOString().slice(0, 10));
    expect(r.days).toBe(1);
    expect(r.records).toEqual(currentRecords(store));
  });

  it('turns away a file that is not a backup, or too big, and drops bad keys', () => {
    expect(readBackup('not json')).toEqual({ ok: false, error: 'not-backup' });
    expect(readBackup('{"app":"other","records":{}}')).toEqual({ ok: false, error: 'not-backup' });
    expect(readBackup('[1,2]')).toEqual({ ok: false, error: 'not-backup' });
    expect(readBackup(JSON.stringify({ app: 'manhaji', format: 2, records: {} }))).toEqual({ ok: false, error: 'not-backup' });
    expect(readBackup('x'.repeat(MAX_BYTES + 1))).toEqual({ ok: false, error: 'too-big' });
    const r = readBackup(JSON.stringify({ app: 'manhaji', format: 1, at: 'x', records: { 'day.2026-12-14': {}, [UNDO_KEY]: {}, '../x': 1, 'a b': 1 } }));
    expect(r.ok && Object.keys(r.records)).toEqual(['day.2026-12-14']);
    expect(r.ok && r.at).toBe('');
  });

  it('a restore replaces everything and keeps the data before it for one undo', () => {
    const store = filled();
    const before = currentRecords(store);
    expect(undoAt(store)).toBeNull();
    expect(restoreRecords(store, { 'day.2026-12-01': { isha_fard: true } }, NOW)).toEqual({ ok: true });
    expect(currentRecords(store)).toEqual({ 'day.2026-12-01': { isha_fard: true } });
    expect(undoAt(store)).toBe(NOW.toISOString());
    // The undo copy never goes into a backup file.
    expect(Object.keys(makeBackup(store, NOW).records)).toEqual(['day.2026-12-01']);
    expect(undoRestore(store)).toEqual({ ok: true });
    expect(currentRecords(store)).toEqual(before);
    expect(undoAt(store)).toBeNull();
    expect(undoRestore(store).ok).toBe(false);
  });

  it('a save that fails half way (phone full) puts the data back as it was', () => {
    const mem = new Map<string, string>();
    let quota = Infinity;
    const used = () => [...mem.values()].reduce((n, v) => n + v.length, 0);
    const backend: Backend = {
      getItem: (k) => mem.get(k) ?? null,
      setItem: (k, v) => { if (used() - (mem.get(k)?.length ?? 0) + v.length > quota) throw new Error('QuotaExceededError'); mem.set(k, v); },
      removeItem: (k) => void mem.delete(k),
      get length() { return mem.size; },
      key: (i) => [...mem.keys()][i] ?? null,
    };
    const store = createStore(backend, () => NOW);
    saveMarks(store, MON, { fajr_fard: true });
    const before = currentRecords(store);
    quota = used() * 3; // room for the data and its undo copy, not for a big restore
    const big: Record<string, unknown> = Object.fromEntries(Array.from({ length: 28 }, (_, i) => [`day.2026-11-${String(i + 1).padStart(2, '0')}`, { a: true }]));
    big['opt.today'] = { note: 'x'.repeat(5000) };
    const r = restoreRecords(store, big, NOW);
    expect(r.ok).toBe(false);
    expect(currentRecords(store)).toEqual(before);
  });
});

describe('v23 import (S15)', () => {
  it('reads a v23 backup: its date, its days and the new records', () => {
    const r = readBackup(v23File());
    expect(r.ok && r.kind).toBe('v23');
    if (!r.ok) return;
    expect(r.at).toBe('2026-12-14');
    expect(r.days).toBe(2);
  });

  it('turns away a v23 file without days', () => {
    expect(readBackup(JSON.stringify({ app: 'manhaj', v: 1, S: { cfg: {} } })).ok).toBe(false);
  });

  it('every screen reads the imported data as in v23', () => {
    const store = createStore(memoryBackend(), () => NOW);
    const r = readBackup(v23File());
    if (!r.ok) throw new Error('not read');
    expect(restoreRecords(store, r.records, NOW).ok).toBe(true);
    const sat = '2026-12-13';
    // The day's marks, without the Quran, hadith and tasbih parts; numbers kept, bad entries dropped.
    expect(loadMarks(store, new Date(2026, 11, 13, 12))).toEqual({ fajr_fard: true, sabah: 2, nw_day: true });
    expect(loadMarks(store, MON)).toEqual({ isha_fard: true });
    expect(store.keys().some((k) => k.includes('not-a-day'))).toBe(false);
    // Quran.
    expect(loadQuranDay(store, sat)).toEqual({ pg: [10, 11, 12], pk: 3 });
    expect(loadMark(store)).toEqual({ s: 2, a: 255, pg: 42, t: 0 });
    expect(loadLast(store)).toEqual({ pg: 50, s: 2, a: 233, n: 'البقرة', t: 1765000000000 });
    expect(loadKhatma(store)).toEqual(V23.qk);
    expect(loadQuranOptions(store)).toEqual({ theme: 'night', red: false, size: 30, days: 60, speed: 'medium', tafsir: 'muyassar', tafsirSeen: false });
    // The 40 Nawawi.
    expect(loadRead(store)).toEqual([1, 2, 7]);
    expect(loadNawawiLast(store)).toEqual({ n: 7, t: 0 });
    expect(loadNawawiDay(store, sat)).toBe(7);
    // Tasbih: the day's counts, the hour dhikr and the reset point of that day; the options.
    expect(loadTasbihDay(store, sat)).toEqual({ tsb: { 0: 33, 2: 100 }, hz: 40, hzs: { 1: 40 }, off: { 2: 66 } });
    expect(loadTasbihOptions(store, 8)).toEqual({ phrase: 2, range: 33, vibrate: false, goal: 300 });
    // «برنامجي» and the settings: v23's «داكن» is the night look.
    const prog = loadProgramme(store);
    expect(prog.hidden).toEqual(['duha']);
    expect(prog.n).toEqual({ sabah_x: 7 });
    expect(prog.added).toEqual([{ id: 'c_s1_fajr', lid: 's1', pid: 'fajr' }]);
    expect(prog.my.map((m) => [m.t, m.n, m.w, m.p])).toEqual([['سبحان الله', 33, 'after', ['asr']]]);
    expect(loadSettings(store)).toEqual({ city: 'rabat', hoff: -1, off: { fajr: 2, isha: -3 }, look: 'night', rem: { adhan: true, ap: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true }, sound: true }, where: 'city', alerts: DEFAULT_ALERTS });
    // Parts with no screen yet are kept, unchanged.
    expect(store.get(V23_REST_KEY)).toEqual({
      'cfg.sleep': '23:00', 'cfg.work': V23.cfg.work, 'cfg.tgt': { quran: 20 }, 'cfg.rem': { on: true, every: 60 },
      coach: V23.coach, ord: V23.ord,
    });
  });

  it('v23’s «Claude» colours become automatic, and a bare v23 file still gives clean defaults', () => {
    expect((fromV23({ d: {}, cfg: { look: 'claude' } })['settings.v1'] as { look: string }).look).toBe('auto');
    const store = createStore(memoryBackend(), () => NOW);
    restoreRecords(store, fromV23({ d: {} }), NOW);
    expect(loadSettings(store)).toEqual({ city: 'marrakech', hoff: loadSettings(createStore(memoryBackend())).hoff, off: {}, look: 'auto', rem: { adhan: true, ap: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true }, sound: true }, where: 'city', alerts: DEFAULT_ALERTS });
    expect(loadProgramme(store)).toEqual({ hidden: [], n: {}, added: [], my: [] });
    expect(store.get(V23_REST_KEY)).toBeUndefined();
  });

  it('keeps v23’s adhan bells and sound (S24)', () => {
    const store = createStore(memoryBackend(), () => NOW);
    restoreRecords(store, fromV23({ d: {}, cfg: { rem: { on: false, every: 90, sound: false, adhan: true, ap: { fajr: true, dhuhr: false, asr: true, maghrib: true, isha: true } } } }), NOW);
    expect(loadSettings(store).rem).toEqual({ adhan: true, ap: { fajr: true, dhuhr: false, asr: true, maghrib: true, isha: true }, sound: false });
  });
});
