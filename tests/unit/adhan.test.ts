// Item 1 of Mahdi's 15 Dec list (S24): v23 adhOn / toggleAdh (reference/v23/index.html 2971, 2982–2986).
import { describe, expect, it } from 'vitest';
import { adhanOn, adhanToggleText, cleanAdhan, DEFAULT_ADHAN, toggleAdhan, type AdhanSetting } from '../../src/core/adhan';
import { messagesOn } from '../../src/core/alerts';
import { planReminders } from '../../src/core/reminders';
import { prayerTimes } from '../../src/core/prayer-times';
import { PRAYER_NAMES } from '../../src/core/time-words';

const ALL = DEFAULT_ADHAN.ap;
const only = (k: keyof typeof ALL) => ({ fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false, [k]: true });

describe('v23 adhOn', () => {
  it('rings when adhan alerts are on and the prayer’s bell is not off', () => {
    expect(adhanOn(DEFAULT_ADHAN, 'asr')).toBe(true);
    expect(adhanOn({ ...DEFAULT_ADHAN, ap: { ...ALL, asr: false } }, 'asr')).toBe(false);
    expect(adhanOn({ ...DEFAULT_ADHAN, ap: { ...ALL, asr: false } }, 'isha')).toBe(true);
    expect(adhanOn({ ...DEFAULT_ADHAN, adhan: false }, 'isha')).toBe(false);
  });
});

describe('v23 toggleAdh', () => {
  it('flips one prayer’s bell', () => {
    const r = toggleAdhan(DEFAULT_ADHAN, 'fajr');
    expect(r).toEqual({ ...DEFAULT_ADHAN, ap: { ...ALL, fajr: false } });
    expect(toggleAdhan(r, 'fajr')).toEqual(DEFAULT_ADHAN);
  });
  it('with all adhan alerts off, a tap turns on that prayer only', () => {
    expect(toggleAdhan({ ...DEFAULT_ADHAN, adhan: false }, 'maghrib')).toEqual({ ...DEFAULT_ADHAN, ap: only('maghrib') });
  });
  it('turning off the last bell turns adhan alerts off and resets the bells to on', () => {
    const r: AdhanSetting = { ...DEFAULT_ADHAN, ap: only('isha') };
    expect(toggleAdhan(r, 'isha')).toEqual({ ...DEFAULT_ADHAN, adhan: false });
  });
  it('keeps the sound as it is', () => {
    expect(toggleAdhan({ ...DEFAULT_ADHAN, sound: false }, 'asr').sound).toBe(false);
  });
  it('says v23’s message', () => {
    expect(adhanToggleText(DEFAULT_ADHAN, 'asr')).toBe(`سينبّهك التطبيق عند أذان ${PRAYER_NAMES.asr}`);
    expect(adhanToggleText({ ...DEFAULT_ADHAN, ap: { ...ALL, asr: false } }, 'asr')).toBe(`أُوقف تنبيه أذان ${PRAYER_NAMES.asr}`);
  });
});

describe('saved value', () => {
  it('anything missing or wrong takes v23’s default (on)', () => {
    expect(cleanAdhan(undefined)).toEqual(DEFAULT_ADHAN);
    expect(cleanAdhan('x')).toEqual(DEFAULT_ADHAN);
    expect(cleanAdhan({ adhan: false, ap: { dhuhr: false, zz: false }, sound: 0 })).toEqual({ adhan: false, ap: { ...ALL, dhuhr: false }, sound: true });
  });
});

describe('the alerts follow the bells (v23 evToday)', () => {
  const day = new Date(2026, 11, 15, 12, 0);
  const times = prayerTimes(day, 'marrakech');
  const adhanTitles = (list: { title: string }[]) => list.filter((m) => m.title.includes('أذان')).length;
  it('in the app: a prayer whose bell is off has no adhan message', () => {
    const all = messagesOn(day, times, [], {}, []);
    const r = { ...DEFAULT_ADHAN, ap: { ...ALL, asr: false } };
    const some = messagesOn(day, times, [], {}, [], (p) => adhanOn(r, p));
    expect(all.length - some.length).toBe(1);
    expect(some.some((m) => m.at === times.asr.getTime())).toBe(false);
    expect(adhanTitles(messagesOn(day, times, [], {}, [], () => false))).toBe(0);
  });
  it('with the app closed: the phone’s reminders drop the same adhan', () => {
    const base = { now: new Date(2026, 11, 15, 6, 30), city: 'marrakech' as const, offsets: {}, hijriOffset: 0, unitsOn: () => [], marksOn: () => ({}), own: [], days: 0 };
    const all = planReminders(base);
    const off = planReminders({ ...base, adhan: (p) => p !== 'maghrib' });
    expect(all.length - off.length).toBe(1);
    expect(off.some((m) => m.at === times.maghrib.getTime())).toBe(false);
  });
});

describe('D-EASY-6: a bell changes only its own prayer', () => {
  const PK = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
  it('from every mix of bells, with the master on or off, a tap flips that prayer and no other', () => {
    for (const adhan of [true, false]) for (let m = 0; m < 32; m++) for (const k of PK) {
      const r = { ...DEFAULT_ADHAN, adhan, ap: Object.fromEntries(PK.map((x, i) => [x, !!(m & (1 << i))])) as typeof DEFAULT_ADHAN.ap };
      const next = toggleAdhan(r, k);
      for (const x of PK) expect(adhanOn(next, x), `${adhan} ${m} ${k} ${x}`).toBe(x === k ? !adhanOn(r, x) : adhanOn(r, x));
    }
  });
});
