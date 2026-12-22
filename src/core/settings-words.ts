// The names of the settings, in one place (D-SET-1): «الإعدادات» and the «الصلاة والتنبيهات» tab of «برنامجي» show the
// same switches with the same words. App wording only.
import type { AlertSettings } from './alerts';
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
