// S12 alerts (MK2.1–MK2.5), kept from v23 «function alerts» and «evToday».
import { describe, expect, it } from 'vitest';
import { alertsFor, dueMessage, messagesOn, needsYou, type AlertInput } from '../../src/core/alerts';
import { alertWords } from '../../src/content';
import { DEFAULT_HIJRI_OFFSET, hijriDate } from '../../src/core/hijri';
import { prayerTimes } from '../../src/core/prayer-times';
import { addDays } from '../../src/core/time';
import { FARD_IDS, unitsOn, type DayMarks, type Unit } from '../../src/core/today';

const all5 = Object.fromEntries(FARD_IDS.map((id) => [id, true])) as DayMarks;
const TUE = new Date(2026, 11, 15); // Tuesday 15 Dec 2026
const THU = new Date(2026, 11, 17);
const SUN = new Date(2026, 11, 20);
const at = (d: Date, h: number, m = 0) => { const x = new Date(d); x.setHours(h, m, 0, 0); return x; };
const input = (day: Date, more: Partial<AlertInput> = {}): AlertInput => ({
  now: at(day, 6, 0), day, times: prayerTimes(day), hijriOffset: DEFAULT_HIJRI_OFFSET,
  yesterday: all5, today: {}, score: { score: 70, days: 5 }, trend: null, ...more,
});
const texts = (a: AlertInput) => alertsFor(a).map((x) => x.text);

describe('core/alerts (S12)', () => {
  it('MK2.1: prayers not logged yesterday raise a danger alert that names them', () => {
    const list = alertsFor(input(TUE, { yesterday: { ff: true, af: true, mf: true, if: true } }));
    expect(list[0]!.level).toBe('d');
    expect(list[0]!.text).toContain('صلاة الظهر');
    expect(list[0]!.text).not.toContain('صلاة الفجر');
    expect(alertsFor(input(TUE)).some((x) => x.level === 'd')).toBe(false);
    // Before your first day there is no yesterday to count.
    expect(alertsFor(input(TUE, { yesterday: null })).some((x) => x.level === 'd')).toBe(false);
  });

  it('MK2.2: on Thursday the eve-of-Friday reminder shows', () => {
    expect(texts(input(THU))).toContain(alertWords.friday_eve);
  });

  it('MK2.3: no Friday reminder on Tuesday', () => {
    expect(texts(input(TUE))).not.toContain(alertWords.friday_eve);
  });

  it('MK2.4: on Sunday the eve-of-fasting reminder names Monday', () => {
    const t = texts(input(SUN)).find((x) => x.includes(alertWords.fasting_monday));
    expect(t).toBe(alertWords.fasting_eve.replace('{day}', alertWords.fasting_monday));
  });

  it('MK2.5: no fasting reminder when tomorrow is in Ramadan', () => {
    let sun = new Date(2027, 0, 3);
    while (hijriDate(addDays(sun, 1), DEFAULT_HIJRI_OFFSET)?.m !== 9) sun = addDays(sun, 7);
    expect(sun.getDay()).toBe(0);
    expect(texts(input(sun)).some((x) => x.includes(alertWords.fasting_monday))).toBe(false);
  });

  it('a prayer more than an hour after its adhan and not logged: the latest one, with «سجّلها الآن»', () => {
    const day = TUE, times = prayerTimes(day);
    const now = new Date(times.asr.getTime() + 61 * 60000);
    const list = alertsFor(input(day, { now, today: { ff: true } }));
    const live = list.filter((x) => x.go);
    expect(live).toHaveLength(1);
    expect(live[0]!.go).toBe('asr');
    expect(live[0]!.text).toContain('العصر');
    expect(alertsFor(input(day, { now, today: all5 })).some((x) => x.go)).toBe(false);
  });

  it('the score: below 40 is danger, below 60 a watch, 60 and up with nothing else is good news', () => {
    expect(alertsFor(input(TUE, { score: { score: 30, days: 3 } }))[0]!.level).toBe('d');
    expect(texts(input(TUE, { score: { score: 50, days: 3 } }))).toContain(alertWords.score_low.replace('{score}', '50'));
    const good = alertsFor(input(TUE, { score: { score: 80, days: 3 } }));
    expect(good).toEqual([{ level: 'ok', text: alertWords.good.replace('{score}', '80') }]);
    expect(needsYou(good)).toEqual([]);
    // One past day is too few to judge.
    expect(alertsFor(input(TUE, { score: { score: 10, days: 1 } }))).toEqual([]);
  });

  it('a drop of 15 points or more against last week is a watch alert', () => {
    expect(texts(input(TUE, { trend: -20 }))).toContain(alertWords.trend_down.replace('{points}', '20'));
    expect(texts(input(TUE, { trend: -10 })).some((x) => x.includes('نزل'))).toBe(false);
  });

  it('danger alerts come first, then the eve reminders, then the rest', () => {
    const list = alertsFor(input(THU, { yesterday: {}, trend: -30, score: { score: 50, days: 3 } }));
    expect(list.map((x) => x.level)).toEqual(['d', 'w', 'w', 'w']);
    expect(list[1]!.text).toBe(alertWords.friday_eve);
  });
});

describe('timed messages (S12)', () => {
  const day = TUE, times = prayerTimes(day);
  const units = unitsOn(day, DEFAULT_HIJRI_OFFSET);
  const own: Unit = { id: 'u_x_dhuhr', title: 'أستغفر الله', period: 'dhuhr', target: 3, fard: false };

  it('at each adhan; with your own dhikr still left after that prayer, it names them', () => {
    const list = messagesOn(day, times, [...units, own], {}, []);
    const dhuhr = list.find((m) => m.at === times.dhuhr.getTime())!;
    expect(dhuhr.title).toBe(alertWords.adhan_title.replace('{name}', 'الظهر'));
    expect(dhuhr.body).toBe(alertWords.adhan_after.replace('{list}', 'أستغفر الله ×3'));
    const fajr = list.find((m) => m.at === times.fajr.getTime())!;
    expect(fajr.body).toBe(alertWords.adhan_default);
    expect(messagesOn(day, times, [...units, own], { u_x_dhuhr: 3 }, []).find((m) => m.at === times.dhuhr.getTime())!.body)
      .toBe(alertWords.adhan_default);
  });

  it('at your own dhikr\'s hour, and half an hour before a prayer ends when not logged', () => {
    const list = messagesOn(day, times, units, { ff: true }, [{ t: 'سبحان الله', n: 1, at: '10:30' }]);
    expect(list.find((m) => m.at === at(day, 10, 30).getTime())).toEqual({ at: at(day, 10, 30).getTime(), kind: 'own', title: alertWords.own_title, body: 'سبحان الله' });
    expect(list.some((m) => m.at === times.sunrise.getTime() - 30 * 60000)).toBe(false); // Fajr logged
    expect(list.find((m) => m.at === times.asr.getTime() - 30 * 60000)?.body).toBe(alertWords.ends_body);
  });

  it('only the latest message since the last check shows, looking back 15 minutes at most', () => {
    const list = messagesOn(day, times, units, {}, []);
    const t = times.dhuhr.getTime();
    expect(dueMessage(list, t - 60000, t + 60000)?.at).toBe(t);
    expect(dueMessage(list, t + 60000, t + 120000)).toBeNull();
    expect(dueMessage(list, t - 60 * 60000, t + 20 * 60000)).toBeNull(); // the phone slept past it
  });
});
