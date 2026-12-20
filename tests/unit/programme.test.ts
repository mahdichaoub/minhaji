import { describe, expect, it } from 'vitest';
import { periods, programmeWords } from '../../src/content';
import {
  addToProgramme, canHide, countOf, deleteMy, EMPTY_PROGRAMME, myError, normalise, personalSchedule, removeAdded,
  saveMy, searchLibrary, setCount, setShown, toggleMy, whenWords, type Programme,
} from '../../src/core/programme';
import { createStore, memoryBackend } from '../../src/storage/store';
import {
  DEFAULT_SETTINGS, loadProgramme, loadSettings, PROGRAMME_KEY, saveProgramme, saveSettings, SETTINGS_KEY,
} from '../../src/storage/programme';
import type { PeriodId } from '../../src/core/day';

const item = (pid: PeriodId, id: string) => periods.find((p) => p.id === pid)!.items.find((x) => x.id === id)!;
const ids = (prog: Programme, pid: PeriodId, at: PeriodId = 'dhuhr') =>
  personalSchedule(prog, () => at, programmeWords.when).find((p) => p.id === pid)!.items.map((x) => x.id);
const words = programmeWords.when;

describe('«برنامجي» rules (S10)', () => {
  it('an empty programme gives the fixed schedule unchanged', () => {
    const s = personalSchedule(EMPTY_PROGRAMME, () => 'dhuhr', words);
    expect(s.map((p) => p.items.map((x) => x.id))).toEqual(periods.map((p) => p.items.map((x) => x.id)));
  });

  it('an act switched off is left out, an obligatory prayer never is', () => {
    let p = setShown(EMPTY_PROGRAMME, item('asr', 'tasb'), false);
    expect(ids(p, 'asr')).not.toContain('tasb');
    p = setShown(p, item('asr', 'af'), false);
    expect(canHide(item('asr', 'af'))).toBe(false);
    expect(ids(p, 'asr')).toContain('af');
    p = setShown(p, item('asr', 'tasb'), true);
    expect(ids(p, 'asr')).toContain('tasb');
  });

  it('your count replaces the default; the default again removes it; it stays between 1 and 1000', () => {
    const tasb = item('asr', 'tasb');
    let p = setCount(EMPTY_PROGRAMME, tasb, 100);
    expect(countOf(p, tasb)).toBe(100);
    expect(personalSchedule(p, () => 'dhuhr', words).find((x) => x.id === 'asr')!.items.find((x) => x.id === 'tasb')!.n).toBe(100);
    p = setCount(p, tasb, 5000);
    expect(countOf(p, tasb)).toBe(1000);
    p = setCount(p, tasb, tasb.n!);
    expect(p.n).toEqual({});
  });

  it('a qada act says your count in its line (v23 `qaWord`), after Fajr too', () => {
    const at = (prog: Programme, pid: string, id: string) =>
      personalSchedule(prog, () => 'dhuhr', words).find((x) => x.id === pid)!.items.find((x) => x.id === id)!;
    expect(at(EMPTY_PROGRAMME, 'fajr', 'fqd').s).toBe('3 صلوات بعد الفجر');
    expect(at(setCount(EMPTY_PROGRAMME, item('fajr', 'fqd'), 5), 'fajr', 'fqd').s).toBe('5 صلوات بعد الفجر');
    expect(at(setCount(EMPTY_PROGRAMME, item('dhuhr', 'zqd'), 1), 'dhuhr', 'zqd').s).toBe('صلاة واحدة');
    expect(at(setCount(EMPTY_PROGRAMME, item('asr', 'aqd'), 2), 'asr', 'aqd').s).toBe('صلاتان');
    expect(at(setCount(EMPTY_PROGRAMME, item('isha', 'iqd'), 15), 'isha', 'iqd').s).toBe('15 صلاة');
  });

  it('a library dhikr is added once to a prayer time, shows there last, and can be removed', () => {
    let p = addToProgramme(EMPTY_PROGRAMME, 's1', 'fajr');
    p = addToProgramme(p, 's1', 'fajr');
    expect(p.added).toEqual([{ id: 'c_s1_fajr', lid: 's1', pid: 'fajr' }]);
    expect(ids(p, 'fajr').at(-1)).toBe('c_s1_fajr');
    expect(addToProgramme(p, 'nope', 'fajr')).toBe(p);
    expect(ids(removeAdded(p, 'c_s1_fajr'), 'fajr')).not.toContain('c_s1_fajr');
  });

  it('your own dhikr shows after the prayers you chose, at its hour, or in the morning, evening and before sleep', () => {
    const p = saveMy(EMPTY_PROGRAMME, { t: ' سبحان الله ', n: 33, w: 'after', p: ['isha', 'fajr'], at: '10:00', on: true }, () => 'a');
    expect(p.my[0]).toMatchObject({ id: 'a', t: 'سبحان الله', p: ['fajr', 'isha'] });
    expect(ids(p, 'fajr')).toContain('u_a_fajr');
    expect(ids(p, 'isha')).toContain('u_a_isha');
    expect(ids(p, 'dhuhr')).not.toContain('u_a_dhuhr');
    const t = saveMy(EMPTY_PROGRAMME, { t: 'ذكر', n: 1, w: 'time', p: [], at: '15:00', on: true }, () => 'b');
    expect(ids(t, 'asr', 'asr')).toContain('u_b');
    const s = saveMy(EMPTY_PROGRAMME, { t: 'ذكر', n: 1, w: 'sleep', p: [], at: '', on: true }, () => 'c');
    expect(ids(s, 'nawm')).toContain('u_c');
    expect(ids(toggleMy(s, 'c'), 'nawm')).not.toContain('u_c');
    expect(deleteMy(s, 'c').my).toEqual([]);
  });

  it('checks a draft with v23’s words', () => {
    expect(myError({ t: ' ', w: 'after', p: ['fajr'], at: '10:00' })).toBe('اختر ذكراً أو اكتبه أولاً.');
    expect(myError({ t: 'x', w: 'after', p: [], at: '10:00' })).toBe('اختر صلاة واحدة على الأقل.');
    expect(myError({ t: 'x', w: 'time', p: [], at: '' })).toBe('اختر الساعة.');
    expect(myError({ t: 'x', w: 'morning', p: [], at: '' })).toBeNull();
  });

  it('says when your dhikr shows', () => {
    const m = { id: 'a', t: 'x', n: 1, w: 'after' as const, p: ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const, at: '10:00', on: true };
    expect(whenWords({ ...m, p: [...m.p] }, words)).toBe('بعد كل صلاة');
    expect(whenWords({ ...m, p: ['fajr'] }, words)).toBe('بعد الفجر');
    expect(whenWords({ ...m, w: 'time', p: [], at: '06:30' }, words)).toBe('كل يوم الساعة 06:30');
  });

  it('library search ignores tashkeel and alif forms', () => {
    expect(normalise('أَسْتَغْفِرُ')).toBe('استغفر');
    expect(searchLibrary('')).toEqual([]);
    expect(searchLibrary('الهم').length).toBeGreaterThan(0);
  });
});

describe('«برنامجي» records (S10)', () => {
  it('saves and loads the programme; bad parts are dropped, the rest kept', () => {
    const store = createStore(memoryBackend());
    expect(loadProgramme(store)).toEqual(EMPTY_PROGRAMME);
    const p = saveMy(addToProgramme(EMPTY_PROGRAMME, 's1', 'asr'), { t: 'ذكر', n: 3, w: 'evening', p: [], at: '10:00', on: true }, () => 'a');
    expect(saveProgramme(store, p).ok).toBe(true);
    expect(loadProgramme(store)).toEqual(p);
    store.set(PROGRAMME_KEY, { hidden: ['tasb', 5], n: { tasb: 0, x: 7 }, added: [{ id: 'c_zz_fajr', lid: 'zz', pid: 'fajr' }, ...p.added], my: [{ t: '' }, ...p.my] });
    expect(loadProgramme(store)).toEqual({ hidden: ['tasb'], n: { x: 7 }, added: p.added, my: p.my });
  });

  it('saves and loads the settings, with v23 defaults for anything wrong', () => {
    const store = createStore(memoryBackend());
    expect(loadSettings(store)).toEqual(DEFAULT_SETTINGS);
    const rem = { adhan: true, ap: { fajr: false, dhuhr: true, asr: true, maghrib: true, isha: true }, sound: false };
    const alerts = { ...DEFAULT_SETTINGS.alerts, hour: false, tone: 'phone' as const };
    saveSettings(store, { city: 'fes', hoff: 1, off: { fajr: 3 }, look: 'night', rem, where: 'city', alerts });
    expect(loadSettings(store)).toEqual({ city: 'fes', hoff: 1, off: { fajr: 3 }, look: 'night', rem, where: 'city', alerts });
    store.set(SETTINGS_KEY, { city: 'paris', hoff: 9, off: { fajr: 0, isha: 99, asr: -2 }, look: 'pink', rem: 'loud' });
    expect(loadSettings(store)).toEqual({ ...DEFAULT_SETTINGS, off: { asr: -2 } });
  });

  it('where the times come from (D-LOC-1): asked once on the phone app, a saved choice stands, a found place loads back', () => {
    const store = createStore(memoryBackend());
    expect(loadSettings(store).where).toBe('city');
    expect(loadSettings(store, true).where).toBe('ask');
    store.set(SETTINGS_KEY, { city: 'rabat' });
    expect(loadSettings(store, true)).toMatchObject({ city: 'rabat', where: 'ask' });
    expect(loadSettings(store)).toMatchObject({ city: 'rabat', where: 'city' });
    saveSettings(store, { ...DEFAULT_SETTINGS, city: 'geo:30.428,-9.598', where: 'auto' });
    expect(loadSettings(store, true)).toMatchObject({ city: 'geo:30.428,-9.598', where: 'auto' });
    store.set(SETTINGS_KEY, { city: 'geo:999,0', where: 'everywhere' });
    expect(loadSettings(store)).toMatchObject({ city: 'marrakech', where: 'city' });
  });
});
