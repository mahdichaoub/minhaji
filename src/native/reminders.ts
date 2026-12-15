// The phone link for reminders (step S14): hands the planned reminders to Android, which shows them at their minute
// with the app closed and sets them again after the phone restarts (R02). In the browser it does nothing: there the
// app's own pop-up (S12) is the reminder. The notifications package loads only inside the Android app.
import { Capacitor } from '@capacitor/core';
import type { Reminder } from '../core/reminders';
import { PALETTES } from '../ui/tokens';

/** True inside the Android app, false in a browser. */
export const isPhoneApp = (): boolean => Capacitor.isNativePlatform();

const plugin = () => import('@capacitor/local-notifications').then((m) => m.LocalNotifications);

/** Small white star in the phone's top bar (android/app/src/main/res/drawable/ic_stat_star.xml), amber in the list. */
const SMALL_ICON = 'ic_stat_star';

/**
 * Replaces every reminder the phone holds with this list. Asks once for permission to show notifications; if the
 * answer is no, nothing is set. Returns how many reminders the phone now holds.
 */
export async function syncReminders(list: readonly Reminder[]): Promise<number> {
  if (!isPhoneApp()) return 0;
  const ln = await plugin();
  let perm = await ln.checkPermissions();
  if (perm.display === 'prompt' || perm.display === 'prompt-with-rationale') perm = await ln.requestPermissions();
  if (perm.display !== 'granted') return 0;
  const pending = await ln.getPending();
  if (pending.notifications.length) await ln.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
  if (!list.length) return 0;
  await ln.schedule({
    notifications: list.map((r) => ({
      id: r.id, title: r.title, body: r.body,
      schedule: { at: new Date(r.at), allowWhileIdle: true },
      smallIcon: SMALL_ICON, iconColor: PALETTES.light.gold,
    })),
  });
  return list.length;
}

/** on: at the exact minute; late: Android may delay them a few minutes; off: notifications are turned off for the app. */
export type ReminderState = 'on' | 'late' | 'off' | 'no-app';

/** How the phone will show the reminders now. */
export async function reminderState(): Promise<ReminderState> {
  if (!isPhoneApp()) return 'no-app';
  const ln = await plugin();
  const perm = await ln.checkPermissions();
  if (perm.display === 'denied') return 'off';
  try {
    return (await ln.checkExactNotificationSetting()).exact_alarm === 'granted' ? 'on' : 'late';
  } catch {
    return 'on'; // older Android: exact times need no permission
  }
}

/**
 * Opens the phone's setting for exact reminders («المنبّهات والتذكيرات») or, when notifications are off, asks for
 * them again. The state is read again when the app comes back to the front.
 */
export async function fixReminders(state: ReminderState): Promise<void> {
  if (!isPhoneApp()) return;
  const ln = await plugin();
  if (state === 'off') await ln.requestPermissions();
  else if (state === 'late') await ln.changeExactNotificationSetting();
}
