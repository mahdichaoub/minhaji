// The names of the settings, in one place (D-SET-1): «الإعدادات» and the «الصلاة والتنبيهات» tab of «برنامجي» show the
// same switches with the same words. App wording only.
import { ALERT_TONES, type AlertSettings, type AlertTone } from './alerts';
import type { PrayerKey } from './prayer-times';

/** D-ALERTS-1: the alerts that can be switched off on «أنواع التنبيهات» (the adhan keeps its bells), and the quiet night. */
export const ALERT_KIND_NAMES: readonly [Exclude<keyof AlertSettings, 'tone'>, string, string][] = [
  ['ends', 'لم تسجّل الصلاة', 'قبل خروج وقتها بنصف ساعة، والعشاء بعد ساعتين'],
  // D-ADHKAR-START-1
  ['start', 'حان وقت الأذكار', 'الصباح بعد الفجر بثلث ساعة، المساء بعد العصر بنصف ساعة، النوم بعد العشاء بساعتين'],
  ['left', 'الأذكار والورد', 'إن بقيت أذكار الصباح أو المساء أو الورد'],
  ['own', 'ذكرك وأعمالك في وقتها', 'ما اخترته في «برنامجي» بساعة أو بعد صلاة'],
  ['hour', 'ذكر الساعة', 'عند كل ساعة جديدة من الفجر إلى العاشرة والنصف ليلاً'],
  ['eve', 'ليلة الجمعة والصيام', 'بعد العشاء بنصف ساعة'],
  ['quiet', 'ليلة هادئة', 'لا تذكير من بعد العشاء بساعتين إلى الفجر، ويبقى الأذان'],
];
export const REMINDER_TONES: readonly [AlertSettings['tone'], string][] = [['chime', 'نغمة منهاجي'], ['phone', 'صوت الهاتف']];
export const PRAYER_TIME_NAMES: Record<PrayerKey, string> = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
export const LOOK_NAMES: readonly ['auto' | 'light' | 'night', string][] = [['auto', 'تلقائي: نهار وليل'], ['light', 'فاتح دائماً'], ['night', 'ليلي دائماً']];

/**
 * D-EASY-7: the reminders' sound as one choice. It is read from, and written to, what was already saved: `rem.sound`,
 * `alerts.tone`, and the app's tone kept on the phone, so whatever was chosen before is the one shown.
 */
export type ReminderSound = 'vibrate' | AlertTone | 'phone';
export const REMINDER_SOUNDS: readonly { id: ReminderSound; name: string; small?: string }[] = [
  { id: 'vibrate', name: 'اهتزاز فقط', small: 'بلا صوت' },
  ...ALERT_TONES.map(([id, name]) => ({ id, name })),
  { id: 'phone', name: 'صوت الهاتف', small: 'صوت الإشعارات في هاتفك' },
];
export const reminderSoundOf = (rem: { sound: boolean }, alerts: Pick<AlertSettings, 'tone'>, tone: AlertTone): ReminderSound =>
  !rem.sound ? 'vibrate' : alerts.tone === 'phone' ? 'phone' : tone;
/** The saved values for a choice; `vibrate` keeps the sound chosen before for the day it is turned on again. */
export const withReminderSound = <R extends { sound: boolean }, A extends AlertSettings>(rem: R, alerts: A, s: ReminderSound): { rem: R; alerts: A } =>
  s === 'vibrate' ? { rem: { ...rem, sound: false }, alerts } : { rem: { ...rem, sound: true }, alerts: { ...alerts, tone: s === 'phone' ? 'phone' : 'chime' } };
