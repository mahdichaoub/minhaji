import { describe, expect, it } from 'vitest';
import { adhkarLists, libraryCategories, loadNawawi, periods, showsOn } from '../../src/content';
import { isFastingDay, isFriday, isThursday } from '../../src/core/day';

const item = (id: string) => periods.flatMap((p) => p.items.map((i) => ({ ...i, period: p.id }))).find((i) => i.id === id)!;
const dayOf = (d: Date) => ({ friday: isFriday(d), thursday: isThursday(d), fastingDay: isFastingDay(d) });

describe('content as data', () => {
  it('six periods in order, from Fajr to the night', () => {
    expect(periods.map((p) => p.id)).toEqual(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'nawm']);
  });
  it('the five obligatory prayers are there', () => {
    for (const id of ['ff', 'zf', 'af', 'mf', 'if']) expect(item(id).fard).toBe(1);
  });
  it('day-specific items sit in their period with their rule (docs/spec/must-keep.md)', () => {
    const want: [string, string, string][] = [
      ['siyam', 'fajr', 'fasting_day'], ['jghusl', 'fajr', 'friday'], ['kahf_d', 'fajr', 'friday'], ['jfadl', 'fajr', 'friday'],
      ['jbkr', 'dhuhr', 'friday'], ['jsal', 'asr', 'friday'], ['jdua', 'asr', 'friday'], ['kahf_n', 'maghrib', 'thursday'],
    ];
    for (const [id, period, when] of want) expect(item(id), id).toMatchObject({ period, when });
    const ruled = periods.flatMap((p) => p.items).filter((i) => i.when).map((i) => i.id).sort();
    expect(ruled).toEqual(want.map((w) => w[0]).sort());
  });
  it('Friday items show only on Friday; fasting only on fasting days (MK3.2 to MK3.7)', () => {
    const fri = dayOf(new Date(2027, 0, 15, 12)), tue = dayOf(new Date(2027, 0, 12, 12)), mon = dayOf(new Date(2027, 0, 11, 12));
    const ramadanMon = dayOf(new Date(2027, 1, 15, 12));
    expect(showsOn(item('kahf_d'), fri)).toBe(true);
    expect(showsOn(item('kahf_d'), tue)).toBe(false);
    expect(showsOn(item('siyam'), mon)).toBe(true);
    expect(showsOn(item('siyam'), tue)).toBe(false);
    expect(showsOn(item('siyam'), ramadanMon)).toBe(false);
    expect(showsOn(item('ff'), tue)).toBe(true);
  });
  it('every entry with a virtue has a source, and a grade field that a person fills', () => {
    const all = [...periods.flatMap((p) => p.items), ...libraryCategories.flatMap((c) => c.items), ...Object.values(adhkarLists).flat()]
      .filter((x): x is { f: string; source: string | null; grade: string | null; needs_review: boolean } => !!x && typeof x === 'object' && 'f' in x);
    expect(all.length).toBeGreaterThan(150); // top-level entries; tools/data-lint.mjs also walks nested lists (263 in all)
    for (const x of all) {
      expect(x.source, x.f).toBeTruthy();
      expect('grade' in x).toBe(true);
      if (!x.grade) expect(x.needs_review).toBe(true);
    }
  });
  it('library: 16 categories, ids unique', () => {
    expect(libraryCategories).toHaveLength(16);
    const ids = libraryCategories.flatMap((c) => c.items.map((i) => i.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('hour dhikr: 10 texts, 100 per hour', () => {
    expect(adhkarLists.hour_dhikr).toHaveLength(10);
    expect(adhkarLists.hour_dhikr_target).toBe(100);
  });
  it('40 Nawawi (42 hadiths with the additions) load on demand', async () => {
    const n = await loadNawawi();
    expect(n).toHaveLength(42);
    expect(n[0]).toMatchObject({ n: 1, ti: 'إنما الأعمال بالنيات' });
  });
});
