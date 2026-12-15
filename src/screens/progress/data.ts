// The saved days that «تقدّمي» (S11) and the alerts (S12) read: today, the score, the streak, the week and month,
// «أرقامي» and the tasbih. Moved here from Progress.tsx in S12 so both read the same numbers (R07). Reads only.
import { countByPeriod } from '../../core/counts';
import type { PrayerTimes } from '../../core/prayer-times';
import type { Period } from '../../content';
import { dayPercent, faithScore, fullDay, myNumbers, streak, tasbihOf, trend, type DayData } from '../../core/progress';
import { khatmaCount } from '../../core/quran';
import { dayTotal } from '../../core/tasbih';
import { addDays, dayKey } from '../../core/time';
import { toCountItems, unitsOn } from '../../core/today';
import { loadMarks } from '../../storage/day-marks';
import { loadRead } from '../../storage/nawawi';
import { loadKhatma, loadQuranDay } from '../../storage/quran';
import type { Store } from '../../storage/store';
import { loadTasbihDay } from '../../storage/tasbih';

const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

/** The first worship day with saved marks: days before it are not counted (v23 `S.start`). */
function firstDay(store: Store, today: string): string {
  const keys = store.keys().filter((k) => /^day\.\d{4}-\d\d-\d\d$/.test(k)).map((k) => k.slice(4)).sort();
  return keys[0] && keys[0] < today ? keys[0] : today;
}

/** Everything «تقدّمي» shows, for the worship day `day` at the time `now`. */
export function progressData(store: Store, now: Date, day: Date, times: PrayerTimes, hijriOffset: number, schedule: readonly Period[]) {
  const todayKey = dayKey(day);
  const start = firstDay(store, todayKey);
  const cache = new Map<number, DayData | null>();
  const at = (back: number): DayData | null => {
    if (cache.has(back)) return cache.get(back)!;
    const d = addDays(day, -back), key = dayKey(d);
    const v = key < start ? null : {
      key, marks: loadMarks(store, d), units: unitsOn(d, hijriOffset, schedule),
      quranPages: loadQuranDay(store, d).pg.length, tasbih: loadTasbihDay(store, d),
    };
    cache.set(back, v);
    return v;
  };
  const span = (from: number, n: number) => {
    const out: DayData[] = [];
    for (let b = from; b < from + n; b++) { const d = at(b); if (!d) break; out.push(d); }
    return out;
  };
  const today = at(0)!;
  const past7 = span(1, 7);
  // The worship day's times: a time before now has come (after midnight, before Fajr, all five have).
  const due = PRAYERS.filter((p) => now >= times[p]).length;
  const days = streak((b) => { const d = at(b); return d ? fullDay(d.marks) : null; });
  const score = faithScore(today, past7, due, days);
  const series = (n: number) => Array.from({ length: n }, (_, i) => {
    const b = n - 1 - i, d = at(b), date = addDays(day, -b);
    return { key: dayKey(date), date, value: d ? dayPercent(d) : null, today: b === 0 };
  });
  return {
    today, yesterday: at(1)?.marks ?? null, score, streak: days, numbers: myNumbers(past7), trend: trend(past7, span(8, 7)),
    byPeriod: countByPeriod(toCountItems(today.units, today.marks)),
    week: series(7), month: series(30),
    tasbih7: tasbihOf([today, ...past7]), tasbih30: tasbihOf([today, ...span(1, 29)]),
    khatma: khatmaCount(loadKhatma(store)), hadiths: loadRead(store).length, tasbihToday: dayTotal(today.tasbih),
  };
}
export type ProgressData = ReturnType<typeof progressData>;
