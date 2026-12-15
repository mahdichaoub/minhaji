// Keeps the phone's reminders up to date (S14): plans the next days again when the app opens, when it comes back
// to the front, and after each page change (a prayer marked on «الورد» drops its "time ends" reminder). Does
// nothing in a browser.
import { useEffect } from 'react';
import type { Period } from '../../content';
import type { CityId, PrayerOffsets } from '../../core/prayer-times';
import { planReminders } from '../../core/reminders';
import { unitsOn } from '../../core/today';
import { isPhoneApp, syncReminders } from '../../native/reminders';
import { loadMarks } from '../../storage/day-marks';
import { loadProgramme } from '../../storage/programme';
import type { Store } from '../../storage/store';

export function remindersNow(
  store: Store, now: Date, city: CityId, offsets: PrayerOffsets, hijriOffset: number, schedule: readonly Period[],
) {
  const own = loadProgramme(store).my.filter((m) => m.on && m.w === 'time').map((m) => ({ t: m.t, n: m.n, at: m.at }));
  return planReminders({
    now, city, offsets, hijriOffset, own,
    unitsOn: (day) => unitsOn(day, hijriOffset, schedule),
    marksOn: (day) => loadMarks(store, day),
  });
}

export function usePhoneReminders(
  store: Store, city: CityId, offsets: PrayerOffsets, hijriOffset: number, schedule: readonly Period[], page: string,
) {
  useEffect(() => {
    if (!isPhoneApp()) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sync = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        syncReminders(remindersNow(store, new Date(), city, offsets, hijriOffset, schedule)).catch(() => { /* try again next time */ });
      }, 1500);
    };
    const onShow = () => { if (document.visibilityState === 'visible') sync(); };
    sync();
    document.addEventListener('visibilitychange', onShow);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', onShow); };
  }, [store, city, offsets, hijriOffset, schedule, page]);
}
