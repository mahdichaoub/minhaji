import { describe, expect, it } from 'vitest';
import { prayerTimes } from '../../src/core/prayer-times';
import {
  addHour, addPhrase, dayTotal, emptyTasbihDay, GOALS, HOUR_TARGET, hourCount, hourDhikrOf, hourSlot, nextOf, RANGES,
  setDone, setKey, setOf, weekOf,
} from '../../src/core/tasbih';
import { dayKey } from '../../src/core/time';
import { adhkarLists } from '../../src/content';
import { createStore, memoryBackend } from '../../src/storage/store';
import {
  DEFAULT_TASBIH_OPTIONS, loadTasbihDay, loadTasbihOptions, saveTasbihDay, saveTasbihOptions, tasbihDayKey, tasbihDayKeys,
  TASBIH_OPTIONS_KEY,
} from '../../src/storage/tasbih';

// Tuesday 15 Dec 2026 in Marrakech: Fajr 05:52, Dhuhr 12:32, Asr 15:12, Maghrib 17:35, Isha 18:52.
const TUE = (h: number, m = 0) => new Date(2026, 11, 15, h, m);
const T = prayerTimes(TUE(12));
// Friday 18 Dec 2026: Fajr 05:54, Dhuhr 12:34.
const FRI = (h: number, m = 0) => new Date(2026, 11, 18, h, m);
const TF = prayerTimes(FRI(12));

describe('content: the tasbih phrases and the hour list come from v23', () => {
  it('has the 8 phrases of v23 «TSB» and the 10 hour adhkar with a source and the target 100', () => {
    expect(adhkarLists.tasbih).toHaveLength(8);
    expect(adhkarLists.tasbih[0]).toBe('سبحان الله');
    expect(new Set(adhkarLists.tasbih).size).toBe(8);
    expect(adhkarLists.hour_dhikr).toHaveLength(10);
    for (const z of adhkarLists.hour_dhikr) {
      expect(z.t).toBeTruthy();
      expect(z.f).toBeTruthy();
      expect(z.source).toBeTruthy();
    }
    expect(adhkarLists.hour_dhikr_target).toBe(HOUR_TARGET);
  });
});

describe('hourSlot: one hour at a time from Fajr to bedtime, never during a prayer', () => {
  it('is null before Fajr and from 22:30', () => {
    expect(hourSlot(TUE(5, 30), T)).toBeNull();
    expect(hourSlot(TUE(22, 30), T)).toBeNull();
    expect(hourSlot(TUE(23, 50), T)).toBeNull();
  });
  it('counts hours from Fajr', () => {
    expect(hourSlot(TUE(7, 0), T)).toBe(1); // 1 h 08 after Fajr (Fajr block ends 06:32)
    expect(hourSlot(TUE(10, 0), T)).toBe(4);
    expect(hourSlot(TUE(14, 30), T)).toBe(8);
    expect(hourSlot(TUE(22, 29), T)).toBe(16);
  });
  it('is null inside each prayer block', () => {
    expect(hourSlot(TUE(6, 0), T)).toBeNull(); // Fajr + 40
    expect(hourSlot(TUE(12, 40), T)).toBeNull(); // Dhuhr + 30
    expect(hourSlot(TUE(15, 20), T)).toBeNull(); // Asr + 20
    expect(hourSlot(TUE(17, 50), T)).toBeNull(); // Maghrib + 25
    expect(hourSlot(TUE(19, 10), T)).toBeNull(); // Isha + 30
    expect(hourSlot(TUE(13, 5), T)).not.toBeNull();
  });
  it('gives Friday Dhuhr a full hour', () => {
    expect(hourSlot(FRI(13, 20), TF)).toBeNull();
    expect(hourSlot(FRI(13, 40), TF)).not.toBeNull();
  });
  it('takes the hour list in turn', () => {
    const L = adhkarLists.hour_dhikr;
    expect(hourDhikrOf(0, L)).toBe(L[0]);
    expect(hourDhikrOf(12, L)).toBe(L[2]);
    expect(hourDhikrOf(3, [])).toBeUndefined();
  });
});

describe('counting', () => {
  it('adds the hour dhikr per slot and says when 100 is reached, once', () => {
    let d = emptyTasbihDay();
    let reached = 0;
    for (let i = 0; i < 101; i++) {
      const r = addHour(d, 8);
      d = r.day;
      if (r.reached) reached++;
    }
    expect(reached).toBe(1);
    expect(hourCount(d, 8)).toBe(101);
    expect(hourCount(d, 9)).toBe(0);
    expect(hourCount(d, null)).toBe(0);
    d = addHour(d, 9).day;
    expect(d.hz).toBe(102);
  });
  it('adds phrases and the day total counts phrases and hour dhikr', () => {
    let d = emptyTasbihDay();
    for (let i = 0; i < 5; i++) d = addPhrase(d, 0);
    d = addPhrase(d, 3);
    d = addHour(d, 2).day;
    expect(d.tsb).toEqual({ 0: 5, 3: 1 });
    expect(dayTotal(d)).toBe(7);
    expect(dayTotal(undefined)).toBe(0);
  });
  it('sets: count inside the set, the set number, and reset from where it stands', () => {
    expect(setOf(0, 0, 33)).toEqual({ inSet: 0, set: 1 });
    expect(setOf(34, 0, 33)).toEqual({ inSet: 1, set: 2 });
    expect(setOf(40, 30, 33)).toEqual({ inSet: 10, set: 1 });
    expect(setOf(10, 30, 33)).toEqual({ inSet: 0, set: 1 });
    expect(setDone(33, 0, 33)).toBe(true);
    expect(setDone(34, 0, 33)).toBe(false);
    expect(setDone(30, 30, 33)).toBe(false);
    expect(setDone(63, 30, 33)).toBe(true);
  });
  it('keeps a reset of the hour dhikr to its own hour', () => {
    expect(setKey('hour', 8)).not.toBe(setKey('hour', 9));
    expect(setKey(2)).toBe('2');
  });
  it('cycles ranges and goals', () => {
    expect(RANGES).toEqual([33, 100, 1000]);
    expect(GOALS).toEqual([100, 300, 500, 1000, 3000]);
    expect(nextOf(RANGES, 1000)).toBe(33);
    expect(nextOf(GOALS, 1000)).toBe(3000);
  });
});

describe('weekOf: the last 7 days and the streak', () => {
  const day = TUE(12);
  const k = (back: number) => { const d = new Date(day); d.setDate(d.getDate() - back); return dayKey(d); };
  it('marks days that met the goal, oldest first, today last', () => {
    const totals = new Map([[k(0), 1000], [k(1), 1200], [k(3), 50]]);
    const w = weekOf(day, (key) => totals.get(key) ?? 0, 1000);
    expect(w.days).toHaveLength(7);
    expect(w.days[6]!.today).toBe(true);
    expect(w.days[6]!.letter).toBe('ث');
    expect(w.days.map((d) => d.met)).toEqual([false, false, false, false, false, true, true]);
    expect(w.streak).toBe(2);
  });
  it('keeps yesterday’s streak while today is not done yet', () => {
    const totals = new Map([[k(1), 100], [k(2), 100], [k(3), 100]]);
    expect(weekOf(day, (key) => totals.get(key) ?? 0, 100).streak).toBe(3);
    expect(weekOf(day, () => 0, 100).streak).toBe(0);
  });
});

describe('storage: one record per worship day and the options', () => {
  it('saves and loads a day under «tasbih.<day>», and lists the saved days', () => {
    const store = createStore(memoryBackend());
    const d = addHour(addPhrase(emptyTasbihDay(), 1), 4).day;
    expect(saveTasbihDay(store, TUE(12), d).ok).toBe(true);
    expect(tasbihDayKey(TUE(12))).toBe(`tasbih.${dayKey(TUE(12))}`);
    expect(loadTasbihDay(store, TUE(12))).toEqual(d);
    expect(tasbihDayKeys(store)).toEqual([dayKey(TUE(12))]);
    expect(loadTasbihDay(store, TUE(12)).hz).toBe(1);
  });
  it('drops broken numbers when loading', () => {
    const store = createStore(memoryBackend());
    store.set(tasbihDayKey('2026-12-15'), { tsb: { 0: 4, 1: -3, 2: 'x' }, hz: 'nine', hzs: { 3: 2.7 }, off: null });
    expect(loadTasbihDay(store, '2026-12-15')).toEqual({ tsb: { 0: 4 }, hz: 0, hzs: { 3: 2 }, off: {} });
    expect(loadTasbihDay(store, '2026-12-16')).toEqual(emptyTasbihDay());
  });
  it('saves the options and falls back to the defaults for bad values', () => {
    const store = createStore(memoryBackend());
    expect(loadTasbihOptions(store, 8)).toEqual(DEFAULT_TASBIH_OPTIONS);
    saveTasbihOptions(store, { phrase: 3, range: 33, vibrate: false, goal: 300 });
    expect(loadTasbihOptions(store, 8)).toEqual({ phrase: 3, range: 33, vibrate: false, goal: 300 });
    store.set(TASBIH_OPTIONS_KEY, { phrase: 12, range: 50, vibrate: 'yes', goal: 7 });
    expect(loadTasbihOptions(store, 8)).toEqual(DEFAULT_TASBIH_OPTIONS);
  });
});
