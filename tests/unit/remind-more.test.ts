// D-REMIND-1: the reminders added after v23. The task list still comes when a prayer's bell is off; Isha not logged;
// morning and evening adhkar and the Quran wird not done before their time runs out. «جرّب الأذان» rings the next prayer.
import { describe, expect, it } from 'vitest';
import { alertWords, reminderWords } from '../../src/content';
import { nextPrayer } from '../../src/core/adhan';
import { EVENING_ACTS, EVENING_LEFT_BEFORE_ISHA_MIN, ISHA_LEFT_AFTER_MIN, messagesOn, MORNING_ACTS, MORNING_LEFT_AFTER_SUNRISE_MIN } from '../../src/core/alerts';
import { DEFAULT_HIJRI_OFFSET } from '../../src/core/hijri';
import { prayerTimes } from '../../src/core/prayer-times';
import { planReminders } from '../../src/core/reminders';
import { unitsOn, type DayMarks, type Unit } from '../../src/core/today';

const TUE = new Date(2026, 11, 15);
const times = prayerTimes(TUE);
const units = unitsOn(TUE, DEFAULT_HIJRI_OFFSET);
const own: Unit = { id: 'u_x_dhuhr', title: 'أستغفر الله', period: 'dhuhr', target: 3, fard: false };
const noDhuhrBell = (p: string) => p !== 'dhuhr';
const morningAt = times.sunrise.getTime() + MORNING_LEFT_AFTER_SUNRISE_MIN * 60000;
const eveningAt = times.isha.getTime() - EVENING_LEFT_BEFORE_ISHA_MIN * 60000;
const ishaAt = times.isha.getTime() + ISHA_LEFT_AFTER_MIN * 60000;
/** Every entry of a list (and its parent) marked done. */
const doneAll = (ids: readonly string[]): DayMarks => Object.fromEntries(ids.map((id) => [id, true]));

describe('D-REMIND-1: reminders added after v23', () => {
  it('a prayer whose bell is off has no adhan, but your acts after it still get their reminder', () => {
    const list = messagesOn(TUE, times, [...units, own], {}, [], noDhuhrBell);
    const at = list.filter((m) => m.at === times.dhuhr.getTime());
    expect(at).toHaveLength(1);
    expect(at[0]!.prayer).toBeUndefined(); // a plain reminder: no adhan rings
    expect(at[0]!.title).toBe(reminderWords.tasks_title.replace('{name}', 'الظهر'));
    expect(at[0]!.body).toBe(alertWords.adhan_after.replace('{list}', 'أستغفر الله ×3'));
    // nothing left after Dhuhr: nothing at all at its time
    expect(messagesOn(TUE, times, [...units, own], { u_x_dhuhr: 3 }, [], noDhuhrBell).some((m) => m.at === times.dhuhr.getTime())).toBe(false);
  });

  it('Isha not logged: a reminder two hours after its adhan; none once logged', () => {
    const m = messagesOn(TUE, times, units, {}, []).find((x) => x.at === ishaAt)!;
    expect(m.title).toBe(alertWords.ends_title.replace('{name}', 'العشاء'));
    expect(m.body).toBe(reminderWords.isha_body);
    // (D-ADHKAR-START-1: the sleep adhkar alert has the same minute; it is not this one)
    expect(messagesOn(TUE, times, units, { if: true }, []).some((x) => x.at === ishaAt && x.kind !== 'start')).toBe(false);
  });

  it('morning adhkar and the morning wird not done: one reminder an hour after sunrise that names them', () => {
    const m = messagesOn(TUE, times, units, {}, []).find((x) => x.at === morningAt)!;
    expect(m.title).toBe(reminderWords.left_title);
    expect(m.body).toBe('أذكار الصباح كاملة، ورد القرآن الصباحي');
    // only the wird left
    expect(messagesOn(TUE, times, units, doneAll(['adhk_m']), []).find((x) => x.at === morningAt)!.body).toBe('ورد القرآن الصباحي');
    // all done: no reminder
    expect(messagesOn(TUE, times, units, doneAll(MORNING_ACTS), []).some((x) => x.at === morningAt)).toBe(false);
  });

  it('one adhkar entry still left counts as not done', () => {
    const marks: DayMarks = Object.fromEntries(units.filter((u) => u.parentId === 'adhk_m').slice(1).map((u) => [u.id, true]));
    expect(messagesOn(TUE, times, units, { ...marks, wird_m: true }, []).find((x) => x.at === morningAt)!.body).toBe('أذكار الصباح كاملة');
  });

  it('evening adhkar and the evening wird not done: a reminder 45 minutes before Isha', () => {
    expect(messagesOn(TUE, times, units, {}, []).find((x) => x.at === eveningAt)!.body).toBe('أذكار المساء كاملة، ورد القرآن المسائي');
    expect(messagesOn(TUE, times, units, doneAll(EVENING_ACTS), []).some((x) => x.at === eveningAt)).toBe(false);
  });

  it('an act taken out of «برنامجي» gets no reminder', () => {
    const fewer = units.filter((u) => u.id !== 'wird_m' && u.parentId !== 'adhk_m');
    expect(messagesOn(TUE, times, fewer, {}, []).some((x) => x.at === morningAt)).toBe(false);
  });

  it('the phone plan carries them, as plain reminders (no adhan)', () => {
    const list = planReminders({
      now: new Date(2026, 11, 15, 5, 0), city: 'marrakech', offsets: {}, hijriOffset: DEFAULT_HIJRI_OFFSET, own: [],
      unitsOn: (d) => unitsOn(d, DEFAULT_HIJRI_OFFSET), marksOn: () => ({}),
    });
    for (const at of [morningAt, eveningAt, ishaAt]) {
      const r = list.find((x) => x.at === at)!;
      expect(r).toBeTruthy();
      expect(r.prayer).toBeUndefined();
    }
    expect(new Set(list.map((r) => r.id)).size).toBe(list.length);
  });

  it('«جرّب الأذان» rings the next prayer; after Isha, Fajr', () => {
    expect(nextPrayer(times, times.dhuhr.getTime() - 60000)).toBe('dhuhr');
    expect(nextPrayer(times, times.dhuhr.getTime() + 60000)).toBe('asr');
    expect(nextPrayer(times, times.isha.getTime() + 60000)).toBe('fajr');
  });
});
