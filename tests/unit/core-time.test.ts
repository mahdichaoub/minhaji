import { describe, expect, it } from 'vitest';
import { addDays, dayKey, formatTime, hmToMinutes, minutesToHM, toMinutes } from '../../src/core/time';
import { v23Eval, v23Lines } from './reference';

const L = v23Eval<{ key: (d: Date) => string; toM: (d: Date) => number; hm: (m: number) => string; pm: (s: string) => number }>(
  v23Lines(1518, 1521), {}, ['key', 'toM', 'hm', 'pm']);

describe('core/time gives the same results as v23', () => {
  const dates = [new Date(2027, 0, 10, 5, 3), new Date(2027, 11, 31, 23, 59), new Date(2026, 1, 28, 0, 0)];
  it('dayKey and toMinutes', () => {
    for (const d of dates) { expect(dayKey(d)).toBe(L.key(d)); expect(toMinutes(d)).toBe(L.toM(d)); }
    expect(dayKey(new Date(2027, 0, 9))).toBe('2027-01-09');
  });
  it('minutesToHM wraps around the day', () => {
    for (const m of [0, 59, 61, 1439, 1440, 1500, -10, -1500, 90.4, 90.6]) expect(minutesToHM(m)).toBe(L.hm(m));
    expect(minutesToHM(-10)).toBe('23:50');
  });
  it('hmToMinutes', () => {
    for (const s of ['00:00', '09:30', '22:30', '23:59']) expect(hmToMinutes(s)).toBe(L.pm(s));
  });
});

describe('new helpers', () => {
  it('formatTime is 24 h with Latin digits', () => {
    expect(formatTime(new Date(2027, 0, 10, 5, 3))).toBe('05:03');
    expect(formatTime(new Date(2027, 0, 10, 18, 52))).toBe('18:52');
  });
  it('addDays crosses months and years', () => {
    expect(dayKey(addDays(new Date(2026, 11, 31, 12), 1))).toBe('2027-01-01');
    expect(dayKey(addDays(new Date(2027, 2, 1, 12), -1))).toBe('2027-02-28');
  });
});
