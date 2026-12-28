// The phone link for the adhan (D-ADHAN-1): Android rings the recorded adhan at each prayer whose bell is on, with
// the app closed. A locked phone shows the adhan page full screen; a phone in use shows a banner with «إيقاف».
// The Java side is android/app/src/main/java/com/mahdicorp/manhaji/adhan/. In a browser every call does nothing.
import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { openLabelOf, type AlertTone } from '../core/alerts';
import type { Reminder } from '../core/reminders';
import type { PrayerName } from '../core/time-words';
import { isPhoneApp } from './reminders';

/** One adhan for the phone to ring. */
export interface AdhanAlarm { id: number; at: number; prayer: PrayerName; title: string; body: string }
/**
 * D-WAKE-1: one reminder rung through the same alarm plan as the adhan: at its minute, screen lit, full screen over a
 * locked phone, with the sound channel chosen on «التنبيهات».
 */
export interface AlertAlarm {
  id: number; at: number; title: string; body: string; kind: 'alert'; channel: ReminderChannel;
  /** D-ADHKAR-START-1: the page its button opens in the app, and the button's words («اقرأ الأذكار»). */
  open?: string; openLabel?: string;
}

/**
 * What the phone allows: the adhan page over the lock screen, the adhan at its exact minute, notifications for the app,
 * and the app left out of the phone's battery saving (D-REMIND-1).
 */
export interface AdhanPhoneState {
  fullScreen: boolean; exact: boolean; notifications: boolean; battery: boolean;
  /** D-REMIND-2: the phone's maker has its own «autostart» page (Xiaomi, Oppo, Realme, Vivo, Huawei, Honor…). */
  autostart?: boolean;
  /** D-REMIND-3: the next adhan the phone holds (0 when none), and what happened at the last one and when. */
  nextAt?: number;
  nextPrayer?: string;
  last?: '' | 'played' | 'silent' | 'error' | 'blocked';
  lastAt?: number;
  /** D-ADHAN-3: the adhan voice kept on the phone. */
  voice?: AdhanVoice;
  /** D-ALERT-TONE-1: the alerts' tone kept on the phone. */
  tone?: AlertTone;
  /** D-ALERTS-3: the alerts the phone holds, the next one, and what happened at the last one and when. */
  alertCount?: number;
  alertNextAt?: number;
  alertNextTitle?: string;
  alertLast?: '' | 'shown' | 'off' | 'error';
  alertLastAt?: number;
  /** D-ALERTS-5: an alert may open its full page over other apps («الظهور فوق التطبيقات»). */
  overlay?: boolean;
  /** D-SET-1: the app may know the phone's place (read only; asking happens on the location switch). */
  location?: boolean;
}

/** D-ADHAN-3: the adhan recordings: Makkah (Mahdi's recording, the default) or Aaqib Azeez (D-ADHAN-2). */
export type AdhanVoice = 'makkah' | 'aaqib';

interface AdhanPlugin {
  schedule(o: { items: (AdhanAlarm | AlertAlarm)[] }): Promise<{ count: number }>;
  testAlerts(o: { items: { at: number; title: string; body: string; channel: ReminderChannel }[] }): Promise<{ count: number }>;
  stop(): Promise<void>;
  /** The prayer whose adhan opened the app (once; then empty). */
  launched(): Promise<{ prayer?: PrayerName; at?: number }>;
  /** D-ADHKAR-START-1: the page an alert's «اقرأ الأذكار» asked for when it opened the app (once; then empty). */
  launchedOpen(): Promise<{ open?: string }>;
  state(): Promise<AdhanPhoneState>;
  openFullScreenSetting(): Promise<void>;
  openExactSetting(): Promise<void>;
  openNotificationSetting(): Promise<void>;
  openBatterySetting(): Promise<void>;
  openAutostartSetting(): Promise<void>;
  openOverlaySetting(): Promise<void>;
  test(o: { at: number; prayer: PrayerName; title: string; body: string }): Promise<{ exact: boolean }>;
  ringNow(o: { prayer: PrayerName; title: string; body: string }): Promise<void>;
  setVoice(o: { voice: AdhanVoice }): Promise<void>;
  setTone(o: { tone: AlertTone }): Promise<void>;
  playTone(o: { tone: AlertTone | 'phone' }): Promise<void>;
  /** D-EASY-6: an adhan voice, to hear it before choosing it. */
  playVoice(o: { voice: AdhanVoice }): Promise<void>;
  stopSound(): Promise<void>;
  reminderChannels(): Promise<void>;
  addListener(e: 'adhanStarted' | 'adhanEnded', fn: (d: { prayer: PrayerName; at: number }) => void): Promise<PluginListenerHandle>;
  addListener(e: 'soundEnded', fn: (d: { sound: string }) => void): Promise<PluginListenerHandle>;
  addListener(e: 'alertOpen', fn: (d: { open: string }) => void): Promise<PluginListenerHandle>;
}

const Adhan = registerPlugin<AdhanPlugin>('Adhan');

/** Splits the plan: the adhan of each prayer goes to the adhan alarm, the rest stays a plain reminder. */
export function splitAdhan(list: readonly Reminder[]): { alarms: AdhanAlarm[]; rest: Reminder[] } {
  const alarms: AdhanAlarm[] = [];
  const rest: Reminder[] = [];
  for (const r of list) {
    if (r.prayer) alarms.push({ id: r.id, at: r.at, prayer: r.prayer, title: r.title, body: r.body });
    else rest.push(r);
  }
  return { alarms, rest };
}

/** D-WAKE-1: the reminders as alerts of the phone's alarm plan, each with the chosen sound. */
export function alertAlarms(list: readonly Reminder[], channel: ReminderChannel): AlertAlarm[] {
  return list.map((r) => ({
    id: r.id, at: r.at, title: r.title, body: r.body, kind: 'alert', channel,
    ...(r.open ? { open: r.open, openLabel: openLabelOf(r.kind) } : {}),
  }));
}

/** Replaces every adhan (and, D-WAKE-1, every alert) the phone holds with this list. */
export async function syncAdhan(items: readonly (AdhanAlarm | AlertAlarm)[]): Promise<number> {
  if (!isPhoneApp()) return 0;
  return (await Adhan.schedule({ items: [...items] })).count;
}

export async function stopAdhan(): Promise<void> {
  if (isPhoneApp()) await Adhan.stop();
}

export async function adhanLaunch(): Promise<{ prayer: PrayerName; at: number } | null> {
  if (!isPhoneApp()) return null;
  const r = await Adhan.launched();
  return r.prayer ? { prayer: r.prayer, at: r.at ?? Date.now() } : null;
}

export async function adhanPhoneState(): Promise<AdhanPhoneState | null> {
  return isPhoneApp() ? Adhan.state() : null;
}

/** Calls `fn` when an adhan starts (or ends) while the app is open. Returns the way to stop listening. */
export function onAdhan(e: 'adhanStarted' | 'adhanEnded', fn: (d: { prayer: PrayerName; at: number }) => void): () => void {
  if (!isPhoneApp()) return () => {};
  const h = Adhan.addListener(e, fn);
  return () => { void h.then((x) => x.remove()); };
}

/**
 * D-ADHKAR-START-1: the page an alert's «اقرأ الأذكار» opens, when it opened the app (`launched`) or reached the open
 * app (`fn`). Only «today:…» pages and «tasbih:hour», alone or with its hour «tasbih:hour:<n>» (D-ALERT-GO-1, D-HOUR-HOLD-1). Returns the way to stop listening.
 */
export function onAlertOpen(fn: (page: string) => void): () => void {
  if (!isPhoneApp()) return () => {};
  const go = (p: unknown) => { if (typeof p === 'string' && (p.startsWith('today:') || /^tasbih:hour(:\d{1,2})?$/.test(p))) fn(p); };
  Adhan.launchedOpen().then((r) => go(r.open)).catch(() => { /* an older app without the link */ });
  const h = Adhan.addListener('alertOpen', (d) => go(d.open));
  return () => { void h.then((x) => x.remove()); };
}

/** The four phone switches the adhan and reminders need (D-REMIND-1). */
export type PhoneSwitch = 'notifications' | 'exact' | 'fullScreen' | 'battery';

/** Opens the phone's setting for one switch (notifications are asked through the reminders link first). */
export async function openPhoneSetting(k: Exclude<PhoneSwitch, 'notifications'> | 'notificationPage' | 'autostart' | 'overlay' | 'appPage'): Promise<void> {
  if (!isPhoneApp()) return;
  if (k === 'exact') await Adhan.openExactSetting();
  else if (k === 'fullScreen') await Adhan.openFullScreenSetting();
  // the app's own page in the phone's settings holds both the battery and the permissions
  else if (k === 'battery' || k === 'appPage') await Adhan.openBatterySetting();
  else if (k === 'autostart') await Adhan.openAutostartSetting();
  else if (k === 'overlay') await Adhan.openOverlaySetting();
  else await Adhan.openNotificationSetting();
}

/** «جرّب الأذان» (D-REMIND-1): one adhan at `at`, rung exactly as a real one. Returns whether it is at its exact minute. */
export async function testAdhan(o: { at: number; prayer: PrayerName; title: string; body: string }): Promise<boolean> {
  if (!isPhoneApp()) return false;
  return (await Adhan.test(o)).exact;
}

/** D-REMIND-4: «اسمع الأذان الآن» rings the adhan at once, as a real one rings (sound, adhan page, «إيقاف»). */
export async function ringAdhanNow(o: { prayer: PrayerName; title: string; body: string }): Promise<void> {
  if (isPhoneApp()) await Adhan.ringNow(o);
}

/** D-ADHAN-3: chooses the adhan voice; every adhan after this rings with it. */
export async function setAdhanVoice(voice: AdhanVoice): Promise<void> {
  if (isPhoneApp()) await Adhan.setVoice({ voice });
}

/** D-ALERT-TONE-1: chooses the alerts' tone (every alert after this rings with it) and plays it once to hear it. */
export async function setAlertTone(tone: AlertTone): Promise<void> {
  if (!isPhoneApp()) return;
  await Adhan.setTone({ tone });
  await Adhan.playTone({ tone }).catch(() => { /* no sound now: the choice is still kept */ });
}

/** D-EASY-7: keeps the alerts' tone without playing it. */
export async function keepAlertTone(tone: AlertTone): Promise<void> {
  if (isPhoneApp()) await Adhan.setTone({ tone });
}

const BUZZ = [300, 150, 300];
/**
 * D-EASY-7: plays a reminder's sound without choosing it: one of the app's tones, the phone's own notification sound, or
 * the vibration of «اهتزاز فقط». The vibration gives back how long it lasts; a sound says itself when it ends.
 */
export async function playReminderSound(s: AlertTone | 'phone' | 'vibrate'): Promise<number | void> {
  if (!isPhoneApp()) return;
  if (s !== 'vibrate') return Adhan.playTone({ tone: s });
  await Adhan.stopSound();
  if (!navigator.vibrate?.(BUZZ)) throw new Error('no vibration');
  return BUZZ.reduce((a, b) => a + b, 0);
}

/** D-EASY-6: plays an adhan voice without choosing it. Fails when the phone could not play it. */
export async function playAdhanVoice(voice: AdhanVoice): Promise<void> {
  if (isPhoneApp()) await Adhan.playVoice({ voice });
}

/** D-EASY-6: stops the sound being tried. */
export async function stopSound(): Promise<void> {
  if (isPhoneApp()) await Adhan.stopSound();
}

/** D-EASY-6: calls `fn` with the name of a tried sound when it ends. Returns the way to stop listening. */
export function onSoundEnded(fn: (sound: string) => void): () => void {
  if (!isPhoneApp()) return () => {};
  const h = Adhan.addListener('soundEnded', (d) => fn(d.sound));
  return () => { void h.then((x) => x.remove()); };
}

/** D-ALERTS-1: the reminder channels: the app's chime, the phone's sound, or vibrate only. */
export type ReminderChannel = 'rem_chime' | 'rem_phone' | 'rem_vibrate';

/** D-ALERTS-1: makes the three reminder channels (once; Android keeps them). */
export async function makeReminderChannels(): Promise<void> {
  if (isPhoneApp()) await Adhan.reminderChannels();
}

/** D-WAKE-1 «جرّب التنبيه»: sample alerts rung exactly as the day's alerts (screen lit, full screen when locked). */
export async function testAlertAlarms(items: readonly { at: number; title: string; body: string }[], channel: ReminderChannel): Promise<number> {
  if (!isPhoneApp()) return 0;
  return (await Adhan.testAlerts({ items: items.map((x) => ({ ...x, channel })) })).count;
}
