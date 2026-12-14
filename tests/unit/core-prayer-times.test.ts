import { describe, expect, it } from 'vitest';
import { CITIES, prayerTimes, type CityId, type PrayerKey, type PrayerOffsets } from '../../src/core/prayer-times';
import { formatTime, hmToMinutes, toMinutes } from '../../src/core/time';
import official from './fixtures/habous-2026-12-14.json';
import { v23Eval, v23Lines } from './reference';

type V23PT = (d: Date) => Record<string, Date>;
// v23 `PT` reads the city and offsets from S.cfg; give it its own S per call.
const v23PT = (city: CityId, off: PrayerOffsets): V23PT =>
  v23Eval<{ PT: V23PT }>(v23Lines(1455, 1455) + '\n' + v23Lines(1500, 1516), { S: { cfg: { city, off } } }, ['PT']).PT;

const KEYS: PrayerKey[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const weeks: Date[] = [];
for (let i = 0; i < 400; i += 7) weeks.push(new Date(2026, 11, 1 + i, 12));
// D-S01-1 (Mahdi, 14 Dec 2026): sunrise is 5 minutes earlier than v23; every other time is exactly v23.
const SHIFT: Partial<Record<PrayerKey, number>> = { sunrise: -5 * 60000 };

describe('prayer times give the same results as v23', () => {
  it('every city, every week for a year', () => {
    for (const city of Object.keys(CITIES) as CityId[]) {
      const L = v23PT(city, {});
      for (const d of weeks) {
        const a = prayerTimes(d, city), b = L(d);
        for (const k of KEYS) expect(a[k].getTime(), `${city} ${d.toDateString()} ${k}`).toBe(b[k]!.getTime() + (SHIFT[k] ?? 0));
      }
    }
  });
  it('the user minutes per prayer are added the same way', () => {
    const off = { fajr: -3, dhuhr: 2, asr: 0, maghrib: 4, isha: -30 };
    const L = v23PT('marrakech', off);
    for (const d of weeks.slice(0, 10)) {
      const a = prayerTimes(d, 'marrakech', off), b = L(d);
      for (const k of KEYS) expect(a[k].getTime()).toBe(b[k]!.getTime() + (SHIFT[k] ?? 0));
    }
  });
  it('times are in order', () => {
    for (const d of weeks) {
      const t = prayerTimes(d);
      const order = KEYS.map((k) => t[k].getTime());
      expect([...order].sort((x, y) => x - y)).toEqual(order);
    }
  });
});

describe('R20: checked against the Ministry of Habous timetable (14 Dec 2026)', () => {
  const day = new Date(2026, 11, 14, 12);
  for (const [city, times] of Object.entries(official.cities)) {
    it(`${city}: the 5 prayers within 1 minute`, () => {
      const t = prayerTimes(day, city as CityId);
      for (const k of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const) {
        const diff = Math.abs(toMinutes(t[k]) - hmToMinutes(times[k]));
        expect(diff, `${city} ${k}: app ${formatTime(t[k])}, ministry ${times[k]}`).toBeLessThanOrEqual(1);
      }
    });
    it(`${city}: sunrise is never later than the ministry and at most 3 minutes earlier (D-S01-1: 5 min earlier)`, () => {
      const t = prayerTimes(day, city as CityId);
      const diff = toMinutes(t.sunrise) - hmToMinutes(times.sunrise);
      expect(diff, `${city} sunrise: app ${formatTime(t.sunrise)}, ministry ${times.sunrise}`).toBeLessThanOrEqual(0.5);
      expect(diff).toBeGreaterThanOrEqual(-3);
    });
  }
});
