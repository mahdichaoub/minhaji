// The day plan on today's page (S30): v23 `planItems` (reference/v23/index.html 1569) adds every block of the plan but
// the prayers and the night's sleep to its time as a plan row (g:1). Those rows count in the day's numbers (v23 pctOf,
// periodPct, gNext), but stay out of the time's own list and cards, «ما لم أنجزه اليوم» rows, the next act and «الآن»
// (v23 `filter(i=>!i.g)`, 1752, 1756, 1768, 2361, 2395). Past days keep their own numbers: the rows are on today only.
import { describe, expect, it } from 'vitest';
import { periods } from '../../src/content';
import { buildPlan, DEFAULT_PLAN, hm, planActs, planSchedule } from '../../src/core/plan';
import { prayerTimes } from '../../src/core/prayer-times';
import { PERIODS } from '../../src/core/day';
import { itemsOn, leftToday, nextOpen, nextPeriodWithWork, nowTask, panelUnits, unitsIn, unitsOn, type DayMarks } from '../../src/core/today';

const DAY = new Date(2026, 11, 16, 9); // a Wednesday
const plan = buildPlan(DAY, prayerTimes(DAY, 'marrakech'), DEFAULT_PLAN);
const sched = planSchedule(periods, plan, DAY);
const acts = PERIODS.flatMap((p) => planActs(plan, p));

describe('planSchedule', () => {
  it('the default plan has acts to add', () => {
    expect(acts.length).toBeGreaterThan(3);
  });

  it('adds each act of the plan to its own time, after that time\'s items, with its hours', () => {
    for (const p of sched) {
      const base = periods.find((x) => x.id === p.id)!;
      const mine = planActs(plan, p.id);
      expect(p.items.slice(0, base.items.length)).toEqual(base.items);
      const added = p.items.slice(base.items.length);
      expect(added.map((i) => i.id)).toEqual(mine.map((b) => b.id));
      added.forEach((it, k) => {
        expect(it.g).toBe(1);
        expect(it.on).toBe(DAY.toDateString());
        expect(it.t).toBe(mine[k]!.t);
        expect(it.s).toBe(`${hm(mine[k]!.s)} – ${hm(mine[k]!.e)}`);
      });
    }
  });

  it('adds no prayer and no sleep', () => {
    const ids = new Set(sched.flatMap((p) => p.items.filter((i) => i.g).map((i) => i.id)));
    for (const b of plan.blocks) if (b.cat === 'salat' || b.cat === 'sleep') expect(ids.has(b.id)).toBe(false);
  });
});

describe('plan rows on today\'s page', () => {
  const units = unitsOn(DAY, 0, sched);
  const plain = unitsOn(DAY, 0, periods);
  const planIds = new Set(acts.map((b) => b.id));

  it('are on their own day only, so past days keep their numbers', () => {
    const next = new Date(2026, 11, 17, 9);
    expect(itemsOn(next, 0, sched).flatMap((x) => x.items).some((i) => i.g)).toBe(false);
    expect(itemsOn(DAY, 0, sched).flatMap((x) => x.items).filter((i) => i.g)).toHaveLength(acts.length);
  });

  it('are marked as plan units, kept in the time\'s count and left out of its list', () => {
    expect(units.filter((u) => u.plan).map((u) => u.id).sort()).toEqual([...planIds].sort());
    for (const p of PERIODS) {
      expect(unitsIn(units, p).length).toBe(unitsIn(plain, p).length + planActs(plan, p).length);
      expect(panelUnits(units, p)).toEqual(unitsIn(plain, p));
    }
  });

  it('are never the next act nor «الآن», and «الآن» counts only the time\'s own acts', () => {
    const marks: DayMarks = {};
    for (const p of PERIODS) {
      const n = nowTask(units, p, marks);
      expect(n.first?.plan).toBeUndefined();
      expect(n.counts).toEqual(nowTask(plain, p, marks).counts);
      expect(nextOpen(units, p, marks)?.plan).toBeUndefined();
    }
  });

  it('count in «ما لم أنجزه اليوم» totals but never show as its rows', () => {
    const marks: DayMarks = {};
    const left = leftToday(units, marks, 'dhuhr');
    expect(left.counts.total).toBe(leftToday(plain, marks, 'dhuhr').counts.total + acts.length);
    expect(left.sections.flatMap((s) => s.rows).some((r) => planIds.has(r.itemId))).toBe(false);
  });

  it('keep a time open until they are ticked (v23 gNext)', () => {
    const p = PERIODS.find((x) => planActs(plan, x).length)!;
    const done: DayMarks = {};
    for (const u of unitsIn(units, p)) if (!u.plan) done[u.id] = u.target > 1 ? u.target : true;
    expect(nextPeriodWithWork(units, done, p)).toBe(p);
  });
});
