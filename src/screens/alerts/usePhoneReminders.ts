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
import { alertAlarms, makeReminderChannels, splitAdhan, syncAdhan, type ReminderChannel } from '../../native/adhan';
import { adhkarLists } from '../../content';
import { DEFAULT_ALERTS, type AlertSettings } from '../../core/alerts';
import { loadMarks } from '../../storage/day-marks';
import { loadProgramme } from '../../storage/programme';
import type { Store } from '../../storage/store';

export function remindersNow(
  store: Store, now: Date, city: CityId, offsets: PrayerOffsets, hijriOffset: number, schedule: readonly Period[],
  rem: AdhanSetting = DEFAULT_ADHAN, alerts: AlertSettings = DEFAULT_ALERTS,
) {
  const own = loadProgramme(store).my.filter((m) => m.on && m.w === 'time').map((m) => ({ t: m.t, n: m.n, at: m.at, id: m.id }));
  return planReminders({
    now, city, offsets, hijriOffset, own, alerts,
    hourTexts: adhkarLists.hour_dhikr.map((z) => z.t ?? ''),
    adhan: (p) => adhanOn(rem, p),
    unitsOn: (day) => unitsOn(day, hijriOffset, schedule),
    marksOn: (day) => loadMarks(store, day),
  });
}

export function usePhoneReminders(
  store: Store, city: CityId, offsets: PrayerOffsets, hijriOffset: number, schedule: readonly Period[], page: string,
  rem: AdhanSetting = DEFAULT_ADHAN, alerts: AlertSettings = DEFAULT_ALERTS,
) {
  useEffect(() => {
    if (!isPhoneApp()) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sync = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        // The adhan of each prayer whose bell is on rings as the adhan itself (D-ADHAN-1); the rest stay reminders.
        // If the phone cannot ring it, the adhan stays a plain reminder as before.
        const all = remindersNow(store, new Date(), city, offsets, hijriOffset, schedule, rem, alerts);
        const { alarms, rest } = splitAdhan(all);
        const channel = reminderChannel(rem, alerts);
        // D-REMIND-1: notifications are asked for first, so the adhan's own banner can show too.
        askNotifications()
          .catch(() => false)
          .then(() => makeReminderChannels().catch(() => {}))
          // D-WAKE-1: the reminders ride the adhan's alarm plan too (screen lit, full screen when locked); the
          // general notifications plugin is then emptied. If the phone's alarm link fails, they stay plain reminders.
          .then(() => syncAdhan([...alarms, ...alertAlarms(rest, channel)]))
          .then(() => syncReminders([], channel), () => syncReminders(all, channel))
          .catch(() => { /* try again next time */ });
      }, 1500);
    };
    const onShow = () => { if (document.visibilityState === 'visible') sync(); };
    sync();
    document.addEventListener('visibilitychange', onShow);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', onShow); };
  }, [store, city, offsets, hijriOffset, schedule, page, rem, alerts]);
}

/** D-ALERTS-1: «صوت التنبيه» off: vibrate only; on: «نغمة منهاجي» or «صوت الهاتف». */
export const reminderChannel = (rem: AdhanSetting, alerts: AlertSettings): ReminderChannel =>
  !rem.sound ? 'rem_vibrate' : alerts.tone === 'phone' ? 'rem_phone' : 'rem_chime';
