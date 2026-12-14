import { describe, expect, it } from 'vitest';
import { DEFAULT_HIJRI_OFFSET, hijriDate, hijriLabel } from '../../src/core/hijri';
import { dayAndPeriod, isFastingDay, isFastingEve, isFeastDay, isFriday, isFridayEve, isRamadan } from '../../src/core/day';
import { addDays, dayKey } from '../../src/core/time';
import official from './fixtures/habous-2026-12-14.json';
import { v23Eval, v23Lines } from './reference';

type HJ = { d: number; m: number; y: number; s: string } | null;
const v23Rules = (hoff: number) =>
  v23Eval<{ hj: (d: Date) => HJ; isFastD: (d: Date) => boolean }>(
    v23Lines(1657, 1658) + '\n' + v23Lines(1427, 1427).split(';const isFast=')[0], { S: { cfg: { hoff } } }, ['hj', 'isFastD']);

const days: Date[] = [];
for (let i = 0; i < 800; i++) days.push(new Date(2026, 11, 1 + i, 12));

describe('hijri date and fasting rule give the same results as v23', () => {
  for (const hoff of [0, -1, 2]) {
    it(`every day for 800 days, correction ${hoff}`, () => {
      const L = v23Rules(hoff);
      for (const d of days) {
        expect(hijriDate(d, hoff), d.toDateString()).toEqual(L.hj(d));
        expect(isFastingDay(d, hoff), d.toDateString()).toBe(L.isFastD(d));
      }
    });
  }
});

describe('hijri date', () => {
  it('with the starting correction for Morocco it matches the ministry on 14 Dec 2026 (4 Rajab 1448)', () => {
    expect(DEFAULT_HIJRI_OFFSET).toBe(-1);
    expect(hijriDate(new Date(2026, 11, 14, 12), DEFAULT_HIJRI_OFFSET)).toMatchObject(official.hijri);
  });
  it('the correction moves the date by whole days', () => {
    const base = hijriDate(new Date(2026, 11, 14, 12))!;
    expect(hijriDate(new Date(2026, 11, 14, 12), 1)!.d).toBe(base.d + 1);
    expect(hijriDate(new Date(2026, 11, 14, 12), -1)!.d).toBe(base.d - 1);
  });
  it('label is Arabic', () => {
    expect(hijriLabel(new Date(2027, 0, 10))).toMatch(/شعبان/);
  });
});

describe('Friday and fasting days (MK3.2 to MK3.7)', () => {
  it('known days', () => {
    expect(isFriday(new Date(2027, 0, 15))).toBe(true); // MK3.2
    expect(isFriday(new Date(2027, 0, 14))).toBe(false); // MK3.3
    expect(isFastingDay(new Date(2027, 0, 11))).toBe(true); // Monday, MK3.4
    expect(isFastingDay(new Date(2027, 0, 12))).toBe(false); // Tuesday, MK3.5
    expect(isFastingDay(new Date(2027, 0, 14))).toBe(true); // Thursday
    expect(isFastingDay(new Date(2027, 0, 23))).toBe(true); // Saturday 15 Sha'ban, white day, MK3.6
    expect(isFastingDay(new Date(2027, 1, 15))).toBe(false); // Monday in Ramadan, MK3.7
  });
  it('never in Ramadan or on a feast day (1 Shawwal, 10–13 Dhu al-Hijja)', () => {
    let feasts = 0;
    for (const d of days) {
      if (isFeastDay(d)) feasts++;
      if (isRamadan(d) || isFeastDay(d)) expect(isFastingDay(d), d.toDateString()).toBe(false);
    }
    expect(feasts).toBeGreaterThanOrEqual(10); // two years of feasts were checked
  });
  it('eves: Thursday is Friday eve; the day before a fasting day is a fasting eve', () => {
    expect(isFridayEve(new Date(2027, 0, 14))).toBe(true);
    expect(isFridayEve(new Date(2027, 0, 15))).toBe(false);
    for (const d of days.slice(0, 120)) expect(isFastingEve(d)).toBe(isFastingDay(addDays(d, 1)));
  });
});

describe('the worship day runs from Fajr to Fajr', () => {
  it('before Fajr belongs to the day before, period night', () => {
    const r = dayAndPeriod(new Date(2027, 0, 10, 4, 0));
    expect(r.period).toBe('nawm');
    expect(dayKey(r.day)).toBe('2027-01-09');
    expect(dayKey(r.times.fajr)).toBe('2027-01-09');
  });
  it('from Fajr on is the same day', () => {
    const { times } = dayAndPeriod(new Date(2027, 0, 10, 12));
    const atFajr = dayAndPeriod(new Date(times.fajr.getTime()));
    expect(atFajr.period).toBe('fajr');
    expect(dayKey(atFajr.day)).toBe('2027-01-10');
    expect(dayAndPeriod(new Date(times.fajr.getTime() - 60000)).period).toBe('nawm');
  });
  it('each period starts at its prayer; night starts 90 minutes after Isha', () => {
    const { times } = dayAndPeriod(new Date(2027, 0, 10, 12));
    expect(dayAndPeriod(new Date(times.dhuhr.getTime() - 60000)).period).toBe('fajr');
    expect(dayAndPeriod(times.dhuhr).period).toBe('dhuhr');
    expect(dayAndPeriod(times.asr).period).toBe('asr');
    expect(dayAndPeriod(times.maghrib).period).toBe('maghrib');
    expect(dayAndPeriod(new Date(times.isha.getTime() + 89 * 60000)).period).toBe('isha');
    expect(dayAndPeriod(new Date(times.isha.getTime() + 90 * 60000)).period).toBe('nawm');
    expect(dayKey(dayAndPeriod(new Date(2027, 0, 10, 23, 30)).day)).toBe('2027-01-10');
  });
});
