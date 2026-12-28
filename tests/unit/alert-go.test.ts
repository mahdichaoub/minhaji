// D-ALERT-GO-1 (Mahdi, 21 Dec 2026): when an alert comes and its button is pressed, the app opens straight on the task
// the alert is about: the prayer to log, the adhkar or wird left, your own dhikr, the hour dhikr. The button names it.
import { describe, expect, it } from 'vitest';
import { adhkarLists, reminderWords as RW } from '../../src/content';
import { DEFAULT_ALERTS, messagesOn, openLabelOf } from '../../src/core/alerts';
import { DEFAULT_HIJRI_OFFSET } from '../../src/core/hijri';
import { prayerTimes } from '../../src/core/prayer-times';
import { hourDhikrOf } from '../../src/core/tasbih';
import { planReminders } from '../../src/core/reminders';
import { unitsOn, type DayMarks, type Unit } from '../../src/core/today';
import { alertAlarms } from '../../src/native/adhan';
import { parsePage } from '../../src/App';

const TUE = new Date(2026, 11, 15);
const times = prayerTimes(TUE);
const base = unitsOn(TUE, DEFAULT_HIJRI_OFFSET);
const mine: Unit[] = [
  { id: 'u_d1', title: 'أستغفر الله', period: 'dhuhr', target: 100, fard: false },
  { id: 'u_d2_asr', title: 'سبحان الله', period: 'asr', target: 33, fard: false },
];
const units = [...base, ...mine];
const own = [{ t: 'أستغفر الله', n: 100, at: '13:30', id: 'd1' }];

describe('D-ALERT-GO-1: every alert opens its own task', () => {
  it('«لم تسجّل الصلاة» opens that prayer (Fajr to Isha), to log it', () => {
    const ends = messagesOn(TUE, times, units, {}, []).filter((m) => m.kind === 'ends');
    expect(ends.map((m) => m.open)).toEqual(['today:fajr:ff', 'today:dhuhr:zf', 'today:asr:af', 'today:maghrib:mf', 'today:isha:if']);
  });

  it('«لم تُكمل بعد» opens the first act not done of the morning or evening lists', () => {
    const left = (marks: DayMarks) => messagesOn(TUE, times, units, marks, []).filter((m) => m.kind === 'left');
    expect(left({}).map((m) => m.open)).toEqual(['today:fajr:adhk_m.0', 'today:maghrib:adhk_e.0']);
    expect(left({ 'adhk_m.0': true })[0]!.open).toBe('today:fajr:adhk_m.1');
    // morning adhkar all read, the wird left: it opens the wird
    const allMorning: DayMarks = Object.fromEntries(units.filter((u) => u.parentId === 'adhk_m').map((u) => [u.id, true as const]));
    const wird = units.find((u) => u.id === 'wird_m' || u.parentId === 'wird_m');
    expect(left(allMorning)[0]!.open).toBe(`today:${wird!.period}:${wird!.id}`);
  });

  it('your own dhikr at its hour opens that dhikr; without its id it opens nothing in particular', () => {
    const at = messagesOn(TUE, times, units, {}, own).find((m) => m.kind === 'own' && m.body.startsWith('أستغفر'));
    expect(at!.open).toBe('today:dhuhr:u_d1');
    const old = messagesOn(TUE, times, units, {}, [{ t: 'x', n: 1, at: '10:00' }]).find((m) => m.body === 'x');
    expect(old!.open).toBeUndefined();
  });

  it('your acts after a prayer whose bell is off open the first one not done', () => {
    const list = messagesOn(TUE, times, units, {}, [], (p) => p !== 'asr');
    expect(list.find((m) => m.kind === 'own' && m.at === times.asr.getTime())!.open).toBe('today:asr:u_d2_asr');
  });

  it('the hour dhikr opens the counter on the very dhikr its alert names (D-HOUR-HOLD-1)', () => {
    const list = planReminders({
      now: new Date(times.fajr.getTime() + 60000), city: 'marrakech', offsets: {}, hijriOffset: DEFAULT_HIJRI_OFFSET, days: 0,
      unitsOn: () => units, marksOn: () => ({}), own, alerts: DEFAULT_ALERTS,
      hourTexts: adhkarLists.hour_dhikr.map((z) => z.t ?? ''),
    });
    const hour = list.filter((r) => r.kind === 'hour');
    expect(hour.length).toBeGreaterThan(0);
    for (const r of hour) {
      const page = parsePage(r.open!);
      expect(page.id).toBe('tasbih');
      expect(hourDhikrOf(page.hour as number, adhkarLists.hour_dhikr)!.t).toBe(r.body);
    }
    // the plan for the phone keeps each alert's page
    expect(list.find((r) => r.kind === 'own' && r.body.startsWith('أستغفر'))!.open).toBe('today:dhuhr:u_d1');
  });

  it('the phone alert carries the page and the button words for its kind', () => {
    const list = messagesOn(TUE, times, units, {}, own).filter((m) => m.kind !== 'adhan')
      .map((m, k) => ({ id: k, at: m.at, title: m.title, body: m.body, ...(m.kind ? { kind: m.kind } : {}), ...(m.open ? { open: m.open } : {}) }));
    const alarms = alertAlarms(list, 'rem_chime');
    expect(alarms.find((a) => a.open === 'today:dhuhr:zf')!.openLabel).toBe(RW.go_prayer);
    expect(alarms.find((a) => a.open === 'today:fajr:adhk_m.0' && a.title === RW.left_title)!.openLabel).toBe(RW.go_left);
    expect(alarms.find((a) => a.open === 'today:dhuhr:u_d1')!.openLabel).toBe(RW.go_own);
    expect(openLabelOf('hour')).toBe(RW.go_hour);
    expect(openLabelOf('start')).toBe(RW.start_button);
  });

  it('every page an alert opens is one the app knows how to open', () => {
    const pages = messagesOn(TUE, times, units, {}, own).map((m) => m.open).filter((p): p is string => !!p);
    for (const p of [...pages, 'tasbih:hour']) {
      const r = parsePage(p);
      if (r.id === 'today') {
        expect(r.start?.unitId && units.some((u) => u.id === r.start!.unitId && u.period === r.start!.period)).toBe(true);
      } else expect(p).toBe('tasbih:hour');
    }
  });
});
