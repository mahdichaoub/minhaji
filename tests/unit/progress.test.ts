import { describe, expect, it } from 'vitest';
import {
  dayPercent, faithScore, fullDay, levelOf, myNumbers, streak, tasbihOf, trend, type DayData,
} from '../../src/core/progress';
import { emptyTasbihDay } from '../../src/core/tasbih';
import { FARD_IDS, MOSQUE_IDS, unitsOn, type DayMarks } from '../../src/core/today';
import { progressWords } from '../../src/content';

const TUE = new Date(2026, 11, 15, 12);
const units = unitsOn(TUE, -1);
const day = (marks: DayMarks = {}, more: Partial<DayData> = {}): DayData =>
  ({ key: '2026-12-15', marks, units, quranPages: 0, tasbih: emptyTasbihDay(), ...more });
const all5 = Object.fromEntries(FARD_IDS.map((id) => [id, true])) as DayMarks;
const mosque5 = Object.fromEntries(MOSQUE_IDS.map((id) => [id, true])) as DayMarks;

describe('core/progress (S11)', () => {
  it('a full day has all five obligatory prayers (v23 `full`)', () => {
    expect(fullDay(all5)).toBe(true);
    expect(fullDay({ ff: true, zf: true, af: true, mf: true })).toBe(false);
  });

  it('the streak counts full days in a row, today once it is full, and stops at the first day', () => {
    expect(streak((b) => (b < 3 ? true : null))).toBe(3);
    expect(streak((b) => (b === 0 ? false : b <= 4))).toBe(4);
    expect(streak((b) => (b === 0 ? false : b === 1 ? false : true))).toBe(0);
    expect(streak(() => null)).toBe(0);
  });

  it('a day’s percent comes from the one counting function (R07)', () => {
    expect(dayPercent(day())).toBe(0);
    const full = day(Object.fromEntries(units.map((u) => [u.id, u.target > 1 ? u.target : true])) as DayMarks);
    expect(dayPercent(full)).toBe(100);
  });

  it('a new user with nothing marked scores 0, and the parts with nothing to count are left out', () => {
    const s = faithScore(day(), [], 0, 0);
    expect(s.score).toBe(0);
    expect(s.days).toBe(0);
    expect(s.parts.map((p) => [p.id, p.weight])).toEqual([
      ['fard', 35], ['mosque', 10], ['sunnah', 20], ['quran', 10], ['qada', 10], ['steady', 15],
    ]);
    expect(s.parts.find((p) => p.id === 'fard')!.value).toBeNull();
    expect(s.parts.find((p) => p.id === 'steady')!.value).toBe(0);
  });

  it('today counts only the prayers whose time has come', () => {
    const s = faithScore(day({ ff: true, zf: true }), [], 2, 0);
    expect(s.parts.find((p) => p.id === 'fard')!.value).toBe(1);
    const later = faithScore(day({ ff: true, zf: true }), [], 4, 0);
    expect(later.parts.find((p) => p.id === 'fard')!.value).toBe(0.5);
  });

  it('seven full weeks of prayers in the mosque, Quran and a 14-day streak give a high score', () => {
    const good = day({ ...all5, ...mosque5, wird_m: true });
    const s = faithScore(good, Array(7).fill(good), 5, 14);
    const v = Object.fromEntries(s.parts.map((p) => [p.id, p.value]));
    expect(v.fard).toBe(1);
    expect(v.mosque).toBe(1);
    expect(v.quran).toBe(1);
    expect(v.steady).toBe(1);
    expect(s.score).toBeGreaterThanOrEqual(60);
    expect(s.days).toBe(7);
  });

  it('a page read in the mushaf counts as a day with Quran', () => {
    const s = faithScore(day({}, { quranPages: 2 }), [], 0, 0);
    expect(s.parts.find((p) => p.id === 'quran')!.value).toBe(1);
  });

  it('the level words come from v23 (ILV)', () => {
    expect(levelOf(80)).toBe('from80');
    expect(levelOf(79)).toBe('from60');
    expect(levelOf(40)).toBe('from40');
    expect(levelOf(39)).toBe('below40');
    expect(progressWords.levels.from80).toBe('ممتاز');
    expect(progressWords.score_note.length).toBeGreaterThan(20);
  });

  it('«أرقامي» adds the past days’ prayers, mosque prayers and qada', () => {
    const n = myNumbers([day(all5), day({ ff: true, fmj: true })]);
    expect(n).toMatchObject({ days: 2, fard: 6, mosque: 1 });
  });

  it('the trend needs 3 days of the week before', () => {
    const full = day(Object.fromEntries(units.map((u) => [u.id, u.target > 1 ? u.target : true])) as DayMarks);
    expect(trend([full], [day(), day()])).toBeNull();
    expect(trend([full, full], [day(), day(), day()])).toBe(100);
    expect(trend([day()], [full, full, full])).toBe(-100);
  });

  it('the tasbih adds every phrase and the hour dhikr, biggest first', () => {
    const t = (tsb: Record<string, number>, hz = 0) => day({}, { tasbih: { ...emptyTasbihDay(), tsb, hz } });
    const r = tasbihOf([t({ 0: 33, 2: 10 }, 100), t({ 0: 67 })]);
    expect(r.total).toBe(210);
    expect(r.by).toEqual([['0', 100], ['hz', 100], ['2', 10]]);
  });
});
