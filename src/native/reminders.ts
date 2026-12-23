// The phone link for reminders (step S14): hands the planned reminders to Android, which shows them at their minute
// with the app closed and sets them again after the phone restarts (R02). In the browser it does nothing: there the
// app's own pop-up (S12) is the reminder. The notifications package loads only inside the Android app.
import { Capacitor } from '@capacitor/core';
import type { Reminder } from '../core/reminders';
import { PALETTES } from '../ui/tokens';

/** True inside the Android app, false in a browser. */
export const isPhoneApp = (): boolean => Capacitor.isNativePlatform();

// D-ALERTS-4: never let a promise resolve to the plugin itself. Capacitor's plugin is a proxy that answers every name,
// «then» too, so awaiting it called LocalNotifications.then() and threw "not implemented on android": every reminder
// and «جرّب التنبيه» failed on the phone while the adhan (its own plugin, never awaited) worked. The plugin goes back
// wrapped in a plain object, and only its methods are awaited.
const plugin = (): Promise<{ ln: typeof import('@capacitor/local-notifications').LocalNotifications }> =>
  import('@capacitor/local-notifications').then((m) => ({ ln: m.LocalNotifications }));

/** Small white crescent over an open Quran in the phone's top bar (res/drawable/ic_stat_manhaji.xml), gold in the list (D-ICON-2). */
const SMALL_ICON = 'ic_stat_manhaji';
/** The app's own icon in colour, beside the text of each notification (res/drawable-nodpi/ic_note_large.png). */
const LARGE_ICON = 'ic_note_large';

/** The id of the test reminder of «جرّب الأذان» (D-REMIND-1): plan ids start at 100, so it is never one of them. */
export const TEST_REMINDER_ID = 99;

/**
 * Asks once for permission to show notifications (D-REMIND-1: before the adhan is set, so its banner may show).
 * Returns whether notifications are allowed.
 */
export async function askNotifications(): Promise<boolean> {
  if (!isPhoneApp()) return false;
  const { ln } = await plugin();
  let perm = await ln.checkPermissions();
  if (perm.display === 'prompt' || perm.display === 'prompt-with-rationale') perm = await ln.requestPermissions();
  return perm.display === 'granted';
}

/** Whether notifications are allowed now. Asks nothing (D-EASY-3: only a tap asks). */
export async function notificationsAllowed(): Promise<boolean> {
  if (!isPhoneApp()) return false;
  return (await (await plugin()).ln.checkPermissions()).display === 'granted';
}

/** Whether the phone would still show its own permission window for notifications. */
export async function canAskNotifications(): Promise<boolean> {
  if (!isPhoneApp()) return false;
  const perm = await (await plugin()).ln.checkPermissions();
  return perm.display === 'prompt' || perm.display === 'prompt-with-rationale';
}

/** «جرّب الأذان» (D-REMIND-1): one plain reminder at `at`, shown exactly as the day's reminders are. */
export async function testReminder(at: number, title: string, body: string, channelId?: string): Promise<void> {
  if (!isPhoneApp()) return;
  if (!(await askNotifications())) return;
  const { ln } = await plugin();
  await ln.schedule({
    notifications: [{ id: TEST_REMINDER_ID, title, body, schedule: { at: new Date(at), allowWhileIdle: true }, smallIcon: SMALL_ICON, largeIcon: LARGE_ICON, iconColor: PALETTES.light.gold, ...(channelId ? { channelId } : {}) }],
  });
}

/** D-ALERTS-2: ids of the sample alerts of «جرّب التنبيه» (below every planned reminder, which start at 100). */
export const TEST_ALERT_IDS = [98, 97, 96] as const;
const KEEP = new Set<number>([TEST_REMINDER_ID, ...TEST_ALERT_IDS]);

/**
 * D-ALERTS-2 «جرّب التنبيه»: sample alerts a few seconds apart, with the sound chosen on «التنبيهات» (its channel), so
 * the person sees and hears what the day's reminders look like. Returns false when notifications are not allowed.
 */
export async function testAlerts(list: readonly { at: number; title: string; body: string }[], channelId?: string): Promise<boolean> {
  if (!isPhoneApp()) return false;
  if (!(await askNotifications())) return false;
  const { ln } = await plugin();
  await ln.schedule({
    notifications: list.slice(0, TEST_ALERT_IDS.length).map((r, i) => ({
      id: TEST_ALERT_IDS[i]!, title: r.title, body: r.body, schedule: { at: new Date(r.at), allowWhileIdle: true },
      smallIcon: SMALL_ICON, largeIcon: LARGE_ICON, iconColor: PALETTES.light.gold, ...(channelId ? { channelId } : {}),
    })),
  });
  return true;
}

/**
 * Replaces every reminder the phone holds with this list. Asks nothing (D-EASY-3: `NotifyAsk` explains first, then
 * asks); while notifications are not allowed, nothing is set. Returns how many reminders the phone now holds.
 */
export async function syncReminders(list: readonly Reminder[], channelId?: string): Promise<number> {
  if (!isPhoneApp()) return 0;
  if (!(await notificationsAllowed())) return 0;
  const { ln } = await plugin();
  const pending = await ln.getPending();
  // the test reminders of «جرّب الأذان» (D-REMIND-1) and «جرّب التنبيه» (D-ALERTS-2) stay: a new plan must not cancel them
  const old = pending.notifications.filter((n) => !KEEP.has(n.id));
  if (old.length) await ln.cancel({ notifications: old.map((n) => ({ id: n.id })) });
  if (!list.length) return 0;
  await ln.schedule({
    notifications: list.map((r) => ({
      id: r.id, title: r.title, body: r.body,
      schedule: { at: new Date(r.at), allowWhileIdle: true },
      smallIcon: SMALL_ICON, largeIcon: LARGE_ICON, iconColor: PALETTES.light.gold,
      // D-ALERTS-1: the sound chosen on «التنبيهات» (its channel); none given, the plugin's default as before
      ...(channelId ? { channelId } : {}),
    })),
  });
  return list.length;
}

/** on: at the exact minute; late: Android may delay them a few minutes; off: notifications are turned off for the app. */
export type ReminderState = 'on' | 'late' | 'off' | 'no-app';

/** How the phone will show the reminders now. */
export async function reminderState(): Promise<ReminderState> {
  if (!isPhoneApp()) return 'no-app';
  const { ln } = await plugin();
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
  const { ln } = await plugin();
  if (state === 'off') await ln.requestPermissions();
  else if (state === 'late') await ln.changeExactNotificationSetting();
}
