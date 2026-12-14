import { describe, expect, it } from 'vitest';
import { countTasks } from '../../src/core/counts';
import {
  doneCount, FARD_IDS, markDone, MOSQUE_IDS, nowTask, toCountItems, toggle, unitDone, unitsOf, unitsOn, type DayMarks,
} from '../../src/core/today';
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
