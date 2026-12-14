import { describe, expect, it } from 'vitest';
import {
  chooseDay, dayAt, hasDot, moveWeek, nextPrayer, rowState, specialRules, stripOffsets, TODAY,
} from '../../src/core/calendar';
import { DEFAULT_HIJRI_OFFSET } from '../../src/core/hijri';
import { specialDays } from '../../src/content';

const H = DEFAULT_HIJRI_OFFSET;
const on = (y: number, m: number, d: number) => specialRules(new Date(y, m - 1, d, 12), H);

describe('special days (v23 special)', () => {
  it('Ramadan, and no fasting lines inside it, even on a Monday', () => {
    expect(on(2027, 2, 9)).toEqual(['ramadan']);
    expect(on(2027, 2, 15)).toEqual(['ramadan']); // a Monday in Ramadan
    expect(on(2027, 2, 19)).toEqual(['ramadan', 'friday']);
  });
  it('the feasts, with no fasting lines on them', () => {
    expect(on(2027, 3, 10)).toEqual(['eid_fitr']);
    expect(on(2027, 5, 17)).toEqual(['eid_adha']); // a Monday
    expect(on(2027, 5, 18)).toEqual(['tashreeq']);
    expect(on(2027, 5, 20)).toEqual(['tashreeq']); // 13 Dhu al-Hijja, a Thursday: no white day, no Thursday
  });
  it('the ten days of Dhu al-Hijja and Arafah', () => {
    expect(on(2027, 5, 12)).toEqual(['dhul_hijja_ten']);
    expect(on(2027, 5, 16)).toEqual(['dhul_hijja_ten', 'arafah']);
  });
  it('the hijri new year, Tasu\'a and Ashura', () => {
    expect(on(2027, 6, 7)).toEqual(['new_year', 'monday']);
    expect(on(2027, 6, 15)).toEqual(['tasua']);
    expect(on(2027, 6, 16)).toEqual(['ashura']);
  });
  it('the white days, Monday, Thursday and Friday', () => {
    expect(on(2026, 12, 23)).toEqual(['white_days']);
    expect(on(2026, 12, 24)).toEqual(['white_days', 'thursday']);
    expect(on(2026, 12, 18)).toEqual(['friday']);
    expect(on(2026, 12, 21)).toEqual(['monday']);
    expect(on(2026, 12, 15)).toEqual([]);
  });
  it('every rule has its line from the data file, copied from v23', () => {
    for (const r of ['ramadan', 'eid_fitr', 'dhul_hijja_ten', 'arafah', 'eid_adha', 'tashreeq', 'new_year', 'tasua', 'ashura', 'white_days', 'monday', 'thursday', 'friday'])
      expect(specialDays[r]?.t, r).toBeTruthy();
    expect(specialDays.friday!.kind).toBe('w');
    expect(specialDays.ashura!.kind).toBe('f');
  });
  it('a dot only for days other than weekday ones', () => {
    expect(hasDot(new Date(2026, 11, 18, 12), H)).toBe(false); // Friday
    expect(hasDot(new Date(2026, 11, 21, 12), H)).toBe(false); // Monday
    expect(hasDot(new Date(2026, 11, 23, 12), H)).toBe(true); // white day
  });
});

describe('the 7-day strip (v23 renderPT)', () => {
  it('today in the middle, 3 days each side', () => {
    expect(stripOffsets(TODAY)).toEqual([-3, -2, -1, 0, 1, 2, 3]);
  });
  it('a week on chooses the middle of the new week; a week back the same', () => {
    const next = moveWeek(TODAY, 1);
    expect(next).toEqual({ week: 1, sel: 7 });
    expect(stripOffsets(next)).toEqual([4, 5, 6, 7, 8, 9, 10]);
    expect(moveWeek(next, -2)).toEqual({ week: -1, sel: -7 });
  });
  it('tapping a day keeps its week; back to today', () => {
    expect(chooseDay(5)).toEqual({ sel: 5, week: 1 });
    expect(chooseDay(2)).toEqual({ sel: 2, week: 0 });
    expect(chooseDay(0)).toEqual(TODAY);
  });
  it('the chosen day is at midday', () => {
    const d = dayAt(new Date(2026, 11, 15, 3), 3);
    expect([d.getDate(), d.getHours()]).toEqual([18, 12]);
  });
});

describe('next prayer and row states (v23 ptToday)', () => {
  it('after Isha the next prayer is tomorrow\'s Fajr', () => {
    const n = nextPrayer(new Date(2026, 11, 15, 23, 0));
    expect(n.prayer).toBe('fajr');
    expect(n.at.getDate()).toBe(16);
  });
  it('in the afternoon it is the next one today', () => {
    expect(nextPrayer(new Date(2026, 11, 15, 14, 30)).prayer).toBe('asr');
  });
  it('marked, now, not marked after its time, later', () => {
    const now = new Date(2026, 11, 15, 14, 30);
    expect(rowState(true, false, new Date(2026, 11, 15, 6), now)).toBe('ok');
    expect(rowState(false, true, new Date(2026, 11, 15, 13), now)).toBe('now');
    expect(rowState(false, false, new Date(2026, 11, 15, 6), now)).toBe('missed');
    expect(rowState(false, false, new Date(2026, 11, 15, 18), now)).toBe('later');
    expect(rowState(false, false, null, now)).toBe('later');
  });
});
