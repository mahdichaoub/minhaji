import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createStore, memoryBackend, type Store } from '../../src/storage/store';
import { currentRecords, makeBackup, readBackup, restoreRecords } from '../../src/storage/backup';
import { readTajwid, recordResult, setLast, TAJWID_KEY } from '../../src/tajwid/progress';

// S33 (R03, rule 5, D-TAJWID-2): the saved record «tajwid.v1» through the app's Store. Its value is
// { done: { [lessonId]: { best, of, at } }, last: string | null }. Unknown ids are kept; a bad entry is dropped.

const NOW = new Date('2026-12-19T12:00:00Z');
const OLD_BACKUP = 'tests/unit/fixtures/tajwid-old-backup.json';

/** A store whose every save fails, as a full phone storage does. */
function failingStore(): Store {
  return { ...createStore(memoryBackend()), set: () => ({ ok: false, error: 'quota' }) };
}

describe('S33 tajwid progress (tajwid.v1)', () => {
  it('an empty store has nothing done and no last lesson', () => {
    const s = createStore(memoryBackend());
    expect(readTajwid(s)).toEqual({ done: {}, last: null });
  });

  it('a saved result reads back: best, of and the date', () => {
    const s = createStore(memoryBackend());
    expect(recordResult(s, { lesson: 'iqlab', correct: 2, of: 3, at: '2026-12-19' }).ok).toBe(true);
    expect(readTajwid(s).done.iqlab).toEqual({ best: 2, of: 3, at: '2026-12-19' });
  });

  it('the best score is never lowered by a later, worse try', () => {
    const s = createStore(memoryBackend());
    recordResult(s, { lesson: 'iqlab', correct: 3, of: 3, at: '2026-12-19' });
    recordResult(s, { lesson: 'iqlab', correct: 1, of: 3, at: '2026-12-20' });
    const r = readTajwid(s).done.iqlab!;
    expect(r.best).toBe(3);
    expect(r.of).toBe(3);
  });

  it('the last lesson is saved with setLast and read back', () => {
    const s = createStore(memoryBackend());
    expect(setLast(s, 'ikhfa-haqiqi').ok).toBe(true);
    expect(readTajwid(s).last).toBe('ikhfa-haqiqi');
  });

  it('a bad entry is dropped, never a crash; an id that is not in the course is kept', () => {
    const s = createStore(memoryBackend());
    s.set(TAJWID_KEY, {
      done: {
        iqlab: { best: 2, of: 3, at: '2026-12-01' },
        broken: { best: 'x', of: 3, at: '2026-12-01' },
        ghost: { best: 1, of: 1, at: '2026-01-01' },
      },
      last: 'nonexistent',
    });
    const r = readTajwid(s);
    expect(r.done.iqlab).toEqual({ best: 2, of: 3, at: '2026-12-01' });
    expect(r.done.broken).toBeUndefined();
    expect(r.done.ghost).toBeDefined();
    expect(r.last).toBe('nonexistent');
  });

  it('a record of the wrong shape reads as empty and does not throw', () => {
    const s = createStore(memoryBackend());
    s.set(TAJWID_KEY, 'garbage');
    expect(readTajwid(s)).toEqual({ done: {}, last: null });
  });

  it('a failed save is reported (ok false), the record is left as it was (R03)', () => {
    const bad = failingStore();
    expect(recordResult(bad, { lesson: 'iqlab', correct: 3, of: 3, at: '2026-12-19' }).ok).toBe(false);
    expect(setLast(bad, 'iqlab').ok).toBe(false);
    expect(readTajwid(bad)).toEqual({ done: {}, last: null });
  });

  it('the record goes into the backup under «tajwid.v1» with no code of its own', () => {
    const s = createStore(memoryBackend());
    recordResult(s, { lesson: 'iqlab', correct: 3, of: 3, at: '2026-12-19' });
    setLast(s, 'iqlab');
    expect(currentRecords(s)[TAJWID_KEY]).toBeDefined();
    const file = makeBackup(s, NOW);
    expect(file.records[TAJWID_KEY]).toBeDefined();
  });

  it('a backup with the record restores it into an empty phone', () => {
    const s = createStore(memoryBackend());
    recordResult(s, { lesson: 'iqlab', correct: 3, of: 3, at: '2026-12-19' });
    const text = JSON.stringify(makeBackup(s, NOW));
    const read = readBackup(text);
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    const phone = createStore(memoryBackend());
    expect(restoreRecords(phone, read.records, NOW).ok).toBe(true);
    expect(readTajwid(phone).done.iqlab).toEqual({ best: 3, of: 3, at: '2026-12-19' });
  });

  it('an old backup made before S33 (no tajwid.v1) restores fine and the course shows 0 done (rule 5)', () => {
    const text = readFileSync(OLD_BACKUP, 'utf8');
    expect(JSON.parse(text).records[TAJWID_KEY]).toBeUndefined();
    const read = readBackup(text);
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    const phone = createStore(memoryBackend());
    expect(restoreRecords(phone, read.records, NOW).ok).toBe(true);
    expect(readTajwid(phone)).toEqual({ done: {}, last: null });
  });
});
