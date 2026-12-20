// Keeps the phone's reminders up to date (S14): plans the next days again when the app opens, when it comes back
// to the front, after each page change (a prayer marked on «الورد» drops its "time ends" reminder) and after an
// adhan bell changes (S24: a prayer whose bell is off has no adhan reminder). Does nothing in a browser.
import { useEffect } from 'react';
import type { Period } from '../../content';
import { adhanOn, DEFAULT_ADHAN, type AdhanSetting } from '../../core/adhan';
import type { CityId, PrayerOffsets } from '../../core/prayer-times';
import { planReminders } from '../../core/reminders';
import { unitsOn } from '../../core/today';
import { askNotifications, isPhoneApp, syncReminders } from '../../native/reminders';
import { splitAdhan, syncAdhan } from '../../native/adhan';
import { loadMarks } from '../../storage/day-marks';
import { loadProgramme } from '../../storage/programme';
import type { Store } from '../../storage/store';

export function remindersNow(
  store: Store, now: Date, city: CityId, offsets: PrayerOffsets, hijriOffset: number, schedule: readonly Period[],
  rem: AdhanSetting = DEFAULT_ADHAN,
) {
  const own = loadProgramme(store).my.filter((m) => m.on && m.w === 'time').map((m) => ({ t: m.t, n: m.n, at: m.at }));
  return planReminders({
    now, city, offsets, hijriOffset, own,
    adhan: (p) => adhanOn(rem, p),
    unitsOn: (day) => unitsOn(day, hijriOffset, schedule),
    marksOn: (day) => loadMarks(store, day),
  });
}

export function usePhoneReminders(
  store: Store, city: CityId, offsets: PrayerOffsets, hijriOffset: number, schedule: readonly Period[], page: string,
  rem: AdhanSetting = DEFAULT_ADHAN,
) {
  useEffect(() => {
    if (!isPhoneApp()) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sync = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        // The adhan of each prayer whose bell is on rings as the adhan itself (D-ADHAN-1); the rest stay reminders.
        // If the phone cannot ring it, the adhan stays a plain reminder as before.
        const all = remindersNow(store, new Date(), city, offsets, hijriOffset, schedule, rem);
        const { alarms, rest } = splitAdhan(all);
        // D-REMIND-1: notifications are asked for first, so the adhan's own banner can show too.
        askNotifications()
          .catch(() => false)
          .then(() => syncAdhan(alarms))
          .then(() => syncReminders(rest), () => syncReminders(all))
          .catch(() => { /* try again next time */ });
      }, 1500);
    };
    const onShow = () => { if (document.visibilityState === 'visible') sync(); };
    sync();
    document.addEventListener('visibilitychange', onShow);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', onShow); };
  }, [store, city, offsets, hijriOffset, schedule, page, rem]);
}
