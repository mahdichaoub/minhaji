// D-ALERTS-1: «التنبيهات»: a switch for each alert, the reminders' sound, the quiet night, and the hour dhikr on the
// phone. Settings saved before it load with its defaults.
import { describe, expect, it } from 'vitest';
import { adhkarLists, alertWords } from '../../src/content';
import { DEFAULT_ADHAN } from '../../src/core/adhan';
import { alertKindOn, cleanAlerts, DEFAULT_ALERTS, QUIET_AFTER_ISHA_MIN, type AlertSettings } from '../../src/core/alerts';
import { DEFAULT_HIJRI_OFFSET } from '../../src/core/hijri';
import { prayerTimes } from '../../src/core/prayer-times';
import { planReminders, type PlanInput } from '../../src/core/reminders';
import { PRAYER_BLOCK_MIN } from '../../src/core/tasbih';
import { unitsOn } from '../../src/core/today';
import { reminderChannel } from '../../src/screens/alerts/usePhoneReminders';
import { loadSettings, SETTINGS_KEY } from '../../src/storage/programme';
import { createStore, memoryBackend } from '../../src/storage/store';

const TUE = new Date(2026, 11, 15);
const WED = new Date(2026, 11, 16);
const hourTexts = adhkarLists.hour_dhikr.map((z) => z.t ?? '');
const plan = (alerts: AlertSettings | undefined, more: Partial<PlanInput> = {}) => planReminders({
  now: new Date(2026, 11, 15, 5, 0), city: 'marrakech', offsets: {}, hijriOffset: DEFAULT_HIJRI_OFFSET,
  unitsOn: (d) => unitsOn(d, DEFAULT_HIJRI_OFFSET), marksOn: () => ({}), hourTexts, ...(alerts ? { alerts } : {}), ...more,
  own: more.own ?? [],
});
const on = (over: Partial<AlertSettings> = {}): AlertSettings => ({ ...DEFAULT_ALERTS, ...over });

describe('D-ALERTS-1: alert settings', () => {
  it('everything on by default, the app chime, the quiet night on; wrong values fall back', () => {
    expect(cleanAlerts(undefined)).toEqual(DEFAULT_ALERTS);
    expect(DEFAULT_ALERTS).toEqual({ ends: true, left: true, own: true, hour: true, eve: true, start: true, tone: 'chime', quiet: true });
    expect(cleanAlerts({ ends: false, hour: 'no', tone: 'loud', quiet: false })).toEqual({ ...DEFAULT_ALERTS, ends: false, quiet: false });
    expect(cleanAlerts({ tone: 'phone' }).tone).toBe('phone');
  });

  it('settings saved before «التنبيهات» (an old backup) load with its defaults and keep the rest', () => {
    const store = createStore(memoryBackend());
    store.set(SETTINGS_KEY, { city: 'rabat', hoff: 1, off: {}, look: 'night', rem: { ...DEFAULT_ADHAN, sound: false }, where: 'city' });
    const s = loadSettings(store);
    expect(s.alerts).toEqual(DEFAULT_ALERTS);
    expect(s.city).toBe('rabat');
    expect(s.rem.sound).toBe(false);
  });

  it('the adhan is never switched off here (its bells decide)', () => {
    const all = on({ ends: false, left: false, own: false, hour: false, eve: false });
    expect(alertKindOn(all, 'adhan')).toBe(true);
    expect(alertKindOn(all, undefined)).toBe(true);
    expect(alertKindOn(all, 'ends')).toBe(false);
  });
});

describe('D-ALERTS-1: the phone plan follows «التنبيهات»', () => {
  it('a kind switched off is not planned; the others stay', () => {
    const full = plan(on({ quiet: false }));
    const noEnds = plan(on({ quiet: false, ends: false }));
    expect(full.some((r) => r.kind === 'ends')).toBe(true);
    expect(noEnds.some((r) => r.kind === 'ends')).toBe(false);
    expect(noEnds.filter((r) => r.kind === 'adhan')).toHaveLength(full.filter((r) => r.kind === 'adhan').length);
    expect(plan(on({ left: false })).some((r) => r.kind === 'left')).toBe(false);
    expect(plan(on({ eve: false })).some((r) => r.kind === 'eve')).toBe(false);
    expect(plan(on({ own: false }), { own: [{ t: 'سبحان الله', n: 1, at: '10:30' }] }).some((r) => r.kind === 'own')).toBe(false);
  });

  it('the hour dhikr comes at each new hour from Fajr to bedtime, never inside a prayer\'s own time; none when off', () => {
    const t = prayerTimes(WED);
    const hours = plan(on()).filter((r) => r.kind === 'hour' && new Date(r.at).toDateString() === WED.toDateString());
    expect(hours.length).toBeGreaterThan(8);
    expect(hours.every((r) => r.title === alertWords.hour_title && r.body.length > 0)).toBe(true);
    for (const r of hours) {
      expect(r.at).toBeGreaterThan(t.fajr.getTime());
      expect(new Date(r.at).getHours() * 60 + new Date(r.at).getMinutes()).toBeLessThan(22 * 60 + 30);
      for (const k of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const) {
        const inside = r.at >= t[k].getTime() && r.at < t[k].getTime() + PRAYER_BLOCK_MIN[k] * 60000;
        expect(inside).toBe(false);
      }
    }
    expect(plan(on({ hour: false })).some((r) => r.kind === 'hour')).toBe(false);
    // without the settings (an older caller), nothing changes: no hour dhikr on the phone
    expect(plan(undefined).some((r) => r.kind === 'hour')).toBe(false);
  });

  it('the quiet night holds back reminders from two hours after Isha until Fajr, but never the adhan', () => {
    const t = prayerTimes(TUE);
    const own = [{ t: 'سبحان الله', n: 1, at: '23:30' }, { t: 'أستغفر الله', n: 1, at: '03:00' }];
    const quiet = plan(on(), { own });
    const loud = plan(on({ quiet: false }), { own });
    const ownAt = (l: typeof quiet) => l.filter((r) => r.kind === 'own').map((r) => new Date(r.at).getHours());
    expect(ownAt(loud)).toContain(23);
    expect(ownAt(loud)).toContain(3);
    expect(ownAt(quiet)).not.toContain(23);
    expect(ownAt(quiet)).not.toContain(3);
    // Isha's own reminder, two hours after it, is the last one before the quiet night
    expect(quiet.some((r) => r.kind === 'ends' && r.at === t.isha.getTime() + QUIET_AFTER_ISHA_MIN * 60000)).toBe(true);
    // the Fajr adhan still rings
    expect(quiet.some((r) => r.kind === 'adhan' && r.at === prayerTimes(WED).fajr.getTime())).toBe(true);
  });
});

describe('D-ALERTS-1: the reminders\' sound', () => {
  it('«صوت التنبيه» off: vibrate only; on: the app chime or the phone\'s sound', () => {
    expect(reminderChannel({ ...DEFAULT_ADHAN, sound: false }, DEFAULT_ALERTS)).toBe('rem_vibrate');
    expect(reminderChannel(DEFAULT_ADHAN, DEFAULT_ALERTS)).toBe('rem_chime');
    expect(reminderChannel(DEFAULT_ADHAN, { ...DEFAULT_ALERTS, tone: 'phone' })).toBe('rem_phone');
  });
});
