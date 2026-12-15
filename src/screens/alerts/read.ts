// The alerts for now (S12): today's and yesterday's marks, the score and the trend, read the same way as «تقدّمي»
// (R07), then `core/alerts`. Reads only.
import type { Period } from '../../content';
import { alertsFor, type Alert } from '../../core/alerts';
import { dayAndPeriod } from '../../core/day';
import type { CityId, PrayerOffsets } from '../../core/prayer-times';
import type { Store } from '../../storage/store';
import { progressData, type ProgressData } from '../progress/data';
import type { PrayerTimes } from '../../core/prayer-times';

/** The alerts from data «تقدّمي» already read (no second read). */
export function alertsFromData(d: ProgressData, now: Date, day: Date, times: PrayerTimes, hijriOffset: number): Alert[] {
  return alertsFor({
    now, day, times, hijriOffset, yesterday: d.yesterday, today: d.today.marks,
    score: { score: d.score.score, days: d.score.days }, trend: d.trend,
  });
}

export function readAlerts(
  store: Store, now: Date, city: CityId, offsets: PrayerOffsets, hijriOffset: number, schedule: readonly Period[],
): Alert[] {
  const { day, times } = dayAndPeriod(now, city, offsets);
  return alertsFromData(progressData(store, now, day, times, hijriOffset, schedule), now, day, times, hijriOffset);
}
