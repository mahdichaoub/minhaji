import { describe, expect, it } from 'vitest';
import { countByPeriod, countTasks, type CountItem } from '../../src/core/counts';

const items: CountItem[] = [
  { id: 'a', period: 'fajr', target: 1, done: 1 },
  { id: 'b', period: 'fajr', target: 100, done: 40 },
  { id: 'c', period: 'dhuhr', target: 1, done: 0 },
  { id: 'd', period: 'asr', target: 33, done: 33 },
  { id: 'e', period: 'isha', target: 1, done: 0 },
];

describe('R07: one counting function', () => {
  it('counts tasks done, left and percent', () => {
    expect(countTasks(items)).toEqual({ done: 2, total: 5, left: 3, percent: 40, pastTime: 0 });
  });
  it('counts tasks past their time against the current period', () => {
    expect(countTasks(items, 'asr').pastTime).toBe(2); // b (fajr) and c (dhuhr)
    expect(countTasks(items, 'nawm').pastTime).toBe(3);
    expect(countTasks(items, 'fajr').pastTime).toBe(0);
  });
  it('no tasks means 0 %, never NaN', () => {
    expect(countTasks([])).toEqual({ done: 0, total: 0, left: 0, percent: 0, pastTime: 0 });
  });
  it('a target of 0 counts as one', () => {
    expect(countTasks([{ id: 'x', period: 'fajr', target: 0, done: 0 }]).done).toBe(0);
  });
  it('per period adds up to the whole day', () => {
    const per = countByPeriod(items, 'asr');
    const sum = Object.values(per).reduce((s, c) => ({ done: s.done + c.done, total: s.total + c.total, pastTime: s.pastTime + c.pastTime }), { done: 0, total: 0, pastTime: 0 });
    const all = countTasks(items, 'asr');
    expect(sum).toEqual({ done: all.done, total: all.total, pastTime: all.pastTime });
  });
});
