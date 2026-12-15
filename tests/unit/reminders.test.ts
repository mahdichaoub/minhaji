// S14 phone reminders: the plan the phone gets (R02), built from the same messages as the in-app pop-up (S12).
import { describe, expect, it } from 'vitest';
import { alertWords } from '../../src/content';
import { DEFAULT_HIJRI_OFFSET } from '../../src/core/hijri';
import { prayerTimes } from '../../src/core/prayer-times';
import { EVE_AFTER_ISHA_MIN, PLAN_DAYS, planReminders, type PlanInput } from '../../src/core/reminders';
import { dayKey } from '../../src/core/time';
import { unitsOn, type DayMarks } from '../../src/core/today';

const TUE = new Date(2026, 11, 15); // Tuesday 15 Dec 2026, Marrakech
const at = (d: Date, h: number, m = 0) => { const x = new Date(d); x.setHours(h, m, 0, 0); return x; };
const plan = (more: Partial<PlanInput> = {}) => planReminders({
  now: at(TUE, 5, 0), city: 'marrakech', offsets: {}, hijriOffset: DEFAULT_HIJRI_OFFSET, own: [],
  unitsOn: (day) => unitsOn(day, DEFAULT_HIJRI_OFFSET), marksOn: () => ({}), ...more,
});
const onDay = (list: ReturnType<typeof plan>, d: Date) => list.filter((r) => dayKey(new Date(r.at)) === dayKey(d));

describe('core/reminders (S14)', () => {
  it('plans the next 7 days, soonest first, nothing in the past, every id different', () => {
    const list = plan();
    expect(PLAN_DAYS).toBe(7);
    expect(list.length).toBeGreaterThan(60);
    expect(list.every((r) => r.at > at(TUE, 5, 0).getTime())).toBe(true);
    expect(list.map((r) => r.at)).toEqual([...list.map((r) => r.at)].sort((a, b) => a - b));
    expect(new Set(list.map((r) => r.id)).size).toBe(list.length);
    expect(Math.max(...list.map((r) => r.at))).toBeLessThan(at(TUE, 0).getTime() + 8 * 86400000);
  });

  it('a day has the 5 adhans and 4 "time ends" reminders, at their minutes', () => {
    const wed = new Date(2026, 11, 16), t = prayerTimes(wed);
    const day = onDay(plan(), wed);
    const adhan = day.filter((r) => r.title.startsWith(alertWords.adhan_title.split('{')[0]!));
    expect(adhan.map((r) => r.at)).toEqual([t.fajr, t.dhuhr, t.asr, t.maghrib, t.isha].map((x) => x.getTime()));
    const ends = day.filter((r) => r.body === alertWords.ends_body);
    expect(ends.map((r) => r.at)).toEqual([t.sunrise, t.asr, t.maghrib, t.isha].map((x) => x.getTime() - 30 * 60000));
  });

  it('a prayer already logged today gets no "time ends" reminder', () => {
    const marked: DayMarks = { ff: true, zf: true };
    const list = plan({ now: at(TUE, 5, 0), marksOn: (d) => (dayKey(d) === dayKey(TUE) ? marked : {}) });
    expect(onDay(list, TUE).filter((r) => r.body === alertWords.ends_body)).toHaveLength(2);
    expect(onDay(list, new Date(2026, 11, 16)).filter((r) => r.body === alertWords.ends_body)).toHaveLength(4);
  });

  it('your own dhikr at a set hour comes every day at that hour', () => {
    const list = plan({ own: [{ t: 'سبحان الله', n: 33, at: '10:30' }] });
    const own = list.filter((r) => r.title === alertWords.own_title);
    expect(own).toHaveLength(7);
    expect(own.every((r) => new Date(r.at).getHours() === 10 && new Date(r.at).getMinutes() === 30)).toBe(true);
    expect(own[0]!.body).toContain('سبحان الله');
  });

  it('MK2.2 and MK2.4 on the phone: the eve of Friday and of a fasting day, half an hour after Isha', () => {
    const list = plan();
    const thu = new Date(2026, 11, 17), sun = new Date(2026, 11, 20);
    const eve = list.filter((r) => r.title === alertWords.title);
    expect(eve.some((r) => r.body === alertWords.friday_eve && r.at === prayerTimes(thu).isha.getTime() + EVE_AFTER_ISHA_MIN * 60000)).toBe(true);
    expect(eve.some((r) => r.body.includes(alertWords.fasting_monday) && dayKey(new Date(r.at)) === dayKey(sun))).toBe(true);
    // MK2.3: no Friday reminder on a Tuesday.
    expect(onDay(eve, TUE).some((r) => r.body === alertWords.friday_eve)).toBe(false);
  });

  it('opened late in the evening, today keeps only what is still to come', () => {
    const list = plan({ now: at(TUE, 21, 0) });
    expect(list.every((r) => r.at > at(TUE, 21, 0).getTime())).toBe(true);
    expect(list[0]!.at).toBe(prayerTimes(new Date(2026, 11, 16)).fajr.getTime());
  });
});
