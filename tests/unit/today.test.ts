import { describe, expect, it } from 'vitest';
import { countTasks } from '../../src/core/counts';
import {
  addOne, clearUnit, doneCount, FARD_IDS, leftToday, markDone, minusOne, MOSQUE_IDS, nextOpen, nextPeriodWithWork, nowTask,
  toCountItems, toggle, unitDone, unitsOf, unitsOn, type DayMarks,
} from '../../src/core/today';
import { loadTodayOptions, saveTodayOptions } from '../../src/storage/today-options';
import { periods } from '../../src/content';
import { createStore, memoryBackend, PREFIX } from '../../src/storage/store';
import { dayMarksKey, loadMarks, saveMarks } from '../../src/storage/day-marks';

const MONDAY = new Date(2026, 11, 14, 12); // Monday 14 Dec 2026, a fasting day (Monday)
const TUESDAY = new Date(2026, 11, 15, 12);
const THURSDAY = new Date(2026, 11, 17, 12);
const FRIDAY = new Date(2026, 11, 18, 12);
const ids = (d: Date) => unitsOn(d).map((u) => u.id);

describe("today's acts from the schedule", () => {
  it('day rules: Friday acts only on Friday, the Thursday-night Kahf only on Thursday, fasting only on fasting days', () => {
    expect(ids(FRIDAY)).toContain('jghusl');
    expect(ids(TUESDAY)).not.toContain('jghusl');
    expect(ids(THURSDAY)).toContain('kahf_n');
    expect(ids(FRIDAY)).not.toContain('kahf_n');
    expect(ids(MONDAY)).toContain('siyam');
    expect(ids(TUESDAY)).not.toContain('siyam');
  });

  it('a list item is one unit per entry, with the count of each entry', () => {
    const ba = periods.find((p) => p.id === 'dhuhr')!.items.find((i) => i.id === 'ba_dhuhr')!;
    const us = unitsOf(ba, 'dhuhr');
    expect(us).toHaveLength(ba.list!.length);
    expect(us[0]).toMatchObject({ id: 'ba_dhuhr.0', parentTitle: ba.t, period: 'dhuhr', target: 1 });
    expect(us.find((u) => u.title === 'التسبيح والتحميد والتكبير')!.target).toBe(99);
  });

  it('the 5 prayers and the 5 mosque acts are all in the schedule', () => {
    const all = ids(TUESDAY);
    for (const id of [...FARD_IDS, ...MOSQUE_IDS]) expect(all).toContain(id);
    expect(unitsOn(TUESDAY).filter((u) => u.fard).map((u) => u.id)).toEqual([...FARD_IDS]);
  });
});

describe('done marks (same shape as v23)', () => {
  const us = unitsOn(TUESDAY);
  const tasbih = us.find((u) => u.target === 99)!;
  it('a counted unit is done only at its target; marking the whole list marks each entry', () => {
    expect(unitDone(tasbih, { [tasbih.id]: 98 })).toBe(false);
    expect(unitDone(tasbih, { [tasbih.id]: 99 })).toBe(true);
    expect(doneCount(tasbih, { [tasbih.parentId!]: true })).toBe(99);
    expect(markDone({}, tasbih)).toEqual({ [tasbih.id]: 99 });
  });
  it('toggle sets and clears a simple act', () => {
    expect(toggle({}, 'ff')).toEqual({ ff: true });
    expect(toggle({ ff: true }, 'ff')).toEqual({});
  });
});

describe('what to do now', () => {
  const us = unitsOn(TUESDAY);
  it('the obligatory prayer comes first, then the period in order', () => {
    const n = nowTask(us, 'dhuhr', {});
    expect(n.first?.id).toBe('zf');
    const after = nowTask(us, 'dhuhr', { zf: true });
    expect(after.first?.id).toBe(us.find((u) => u.period === 'dhuhr' && u.id !== 'zf')!.id);
  });
  it('R07: its numbers are the ones core/counts gives', () => {
    const marks: DayMarks = { zf: true, adh_z: true };
    const n = nowTask(us, 'dhuhr', marks);
    expect(n.counts).toEqual(countTasks(toCountItems(us.filter((u) => u.period === 'dhuhr'), marks)));
    expect(n.counts.done).toBe(2);
  });
  it('when every act of the period is done there is no next act', () => {
    const marks = Object.fromEntries(us.filter((u) => u.period === 'isha').map((u) => [u.id, u.target])) as DayMarks;
    expect(nowTask(us, 'isha', marks).first).toBeNull();
  });
});

describe('R03: the day marks are saved at once with a version number', () => {
  it('saves under day.<date> and reads back', () => {
    const b = memoryBackend();
    const s = createStore(b);
    expect(saveMarks(s, TUESDAY, { ff: true })).toEqual({ ok: true });
    expect(loadMarks(s, TUESDAY)).toEqual({ ff: true });
    expect(dayMarksKey(TUESDAY)).toBe('day.2026-12-15');
    expect(JSON.parse(b.getItem(PREFIX + 'day.2026-12-15')!).schemaVersion).toBe(1);
    expect(loadMarks(s, FRIDAY)).toEqual({});
  });
});

describe("S05: today's wird, pure parts", () => {
  const us = unitsOn(TUESDAY);
  const dhuhr = us.filter((u) => u.period === 'dhuhr');

  it('units carry their text, virtue and source exactly as in the data', () => {
    const sujud = us.find((u) => u.id === 'sujud')!;
    const item = periods.find((p) => p.id === 'dhuhr')!.items.find((i) => i.id === 'sujud')!;
    expect(sujud.text).toBe(item.txt);
    expect(sujud.virtue).toBe(item.f);
    const entry = us.find((u) => u.id === 'ba_dhuhr.0')!;
    const raw = (periods.find((p) => p.id === 'dhuhr')!.items.find((i) => i.id === 'ba_dhuhr')!.list as { t: string; f: string; source: string }[])[0]!;
    expect(entry).toMatchObject({ text: raw.t, virtue: raw.f, source: raw.source, index: 0 });
    expect(entry.of).toBeGreaterThan(1);
  });

  it('MK5.2: the next open act comes after the one just done, then from the start again', () => {
    expect(nextOpen(us, 'dhuhr', {})!.id).toBe(dhuhr[0]!.id);
    expect(nextOpen(us, 'dhuhr', {}, dhuhr[1]!.id)!.id).toBe(dhuhr[2]!.id);
    const last = dhuhr[dhuhr.length - 1]!;
    expect(nextOpen(us, 'dhuhr', {}, last.id)!.id).toBe(dhuhr[0]!.id);
    const all = Object.fromEntries(dhuhr.map((u) => [u.id, u.target])) as DayMarks;
    expect(nextOpen(us, 'dhuhr', all)).toBeNull();
    // a whole list as the act just done: the next act is after its last entry
    const after = nextOpen(us, 'dhuhr', {}, 'ba_dhuhr')!;
    expect(after.parentId).not.toBe('ba_dhuhr');
  });

  it('the next time with open acts goes round the day', () => {
    const done = (p: string) => Object.fromEntries(us.filter((u) => u.period === p).map((u) => [u.id, u.target]));
    expect(nextPeriodWithWork(us, {}, 'asr')).toBe('asr');
    expect(nextPeriodWithWork(us, done('asr') as DayMarks, 'asr')).toBe('maghrib');
    const allDone = Object.fromEntries(us.map((u) => [u.id, u.target])) as DayMarks;
    expect(nextPeriodWithWork(us, allDone, 'asr')).toBeNull();
  });

  it('a counter adds one per tap up to its target, takes one off, and clears; a list mark is kept for the other entries', () => {
    const tasb = us.find((u) => u.id === 'tasb')!;
    let m: DayMarks = {};
    for (let i = 0; i < 40; i++) m = addOne(m, tasb);
    expect(m.tasb).toBe(33);
    m = minusOne(m, tasb, us);
    expect(m.tasb).toBe(32);
    expect(clearUnit(m, tasb, us)).toEqual({});
    const e0 = us.find((u) => u.id === 'ba_dhuhr.0')!;
    const cleared = clearUnit({ ba_dhuhr: true }, e0, us);
    expect(cleared.ba_dhuhr).toBeUndefined();
    expect(cleared['ba_dhuhr.0']).toBeUndefined();
    expect(us.filter((u) => u.parentId === 'ba_dhuhr' && u.id !== e0.id).every((u) => unitDone(u, cleared))).toBe(true);
  });

  it('MK8: «ما لم أنجزه اليوم» lists past times first, then now, then coming; one row per act; numbers from core/counts', () => {
    const marks: DayMarks = { ff: true, wudu: true };
    const l = leftToday(us, marks, 'asr');
    expect(l.sections.map((s) => s.state)).toEqual(['past', 'past', 'now', 'next', 'next', 'next']);
    expect(l.sections[0]!.period).toBe('fajr');
    expect(l.counts).toEqual(countTasks(toCountItems(us, marks), 'asr'));
    const fajr = l.sections[0]!;
    expect(fajr.rows.find((r) => r.itemId === 'ff')).toBeUndefined();
    const ba = fajr.rows.find((r) => r.itemId === 'ba_fajr')!;
    expect(ba.unitId).toBe('ba_fajr.0');
    expect(ba.sub).toMatch(/^باقي \d+ من \d+: /);
    expect(fajr.rows.filter((r) => r.itemId === 'ba_fajr')).toHaveLength(1);
    expect(l.counts.pastTime).toBe(fajr.counts.left + l.sections[1]!.counts.left);
  });

  it('the options record has a version and falls back to auto-advance on, list view', () => {
    const s = createStore(memoryBackend());
    expect(loadTodayOptions(s)).toEqual({ autoAdvance: true, view: 'list' });
    saveTodayOptions(s, { autoAdvance: false, view: 'cards' });
    expect(loadTodayOptions(s)).toEqual({ autoAdvance: false, view: 'cards' });
    s.set('opt.today', { view: 'odd' });
    expect(loadTodayOptions(s)).toEqual({ autoAdvance: true, view: 'list' });
  });
});

// D-ADHKAR-ONCE-1 (Mahdi, 21 Dec 2026): Ayat al-Kursi and the 3 Quls are read once at Fajr and at Maghrib. The
// after-prayer adhkar there leave out what the morning or evening adhkar already have; Dhuhr, Asr and Isha keep them.
describe('D-ADHKAR-ONCE-1: no dhikr twice at Fajr and Maghrib', () => {
  const day = new Date(2026, 11, 15); // a Tuesday
  const units = unitsOn(day);
  const titles = (parent: string) => units.filter((u) => u.parentId === parent).map((u) => u.title);
  it('after Fajr and after Maghrib drop Ayat al-Kursi and the Quls', () => {
    for (const p of ['ba_fajr', 'ba_maghrib']) {
      expect(titles(p)).not.toContain('آية الكرسي');
      expect(titles(p)).not.toContain('الإخلاص والفلق والناس');
      expect(titles(p)).toHaveLength(6);
    }
  });
  it('the morning and evening adhkar keep them, and no title shows twice in those periods', () => {
    for (const [ba, adhk] of [['ba_fajr', 'adhk_m'], ['ba_maghrib', 'adhk_e']] as const) {
      expect(titles(adhk)).toContain('آية الكرسي');
      expect(titles(adhk)).toContain('الإخلاص والفلق والناس');
      const both = titles(ba).filter((t) => titles(adhk).includes(t));
      expect(both).toEqual([]);
    }
  });
  it('Dhuhr, Asr and Isha keep all 8 after-prayer adhkar', () => {
    for (const p of ['ba_dhuhr', 'ba_asr', 'ba_isha']) expect(titles(p)).toHaveLength(8);
  });
  it('ids stay as saved (old ticks keep their place) and the «n من N» line counts what is shown', () => {
    const fajr = units.filter((u) => u.parentId === 'ba_fajr');
    expect(fajr.map((u) => u.id)).toEqual(['ba_fajr.0', 'ba_fajr.1', 'ba_fajr.2', 'ba_fajr.3', 'ba_fajr.4', 'ba_fajr.7']);
    expect(fajr.map((u) => [u.index, u.of])).toEqual([[0, 6], [1, 6], [2, 6], [3, 6], [4, 6], [5, 6]]);
  });
});
