/**
 * Countdown words (audit rule R13): never «0 د». Under one minute the text says the time has come.
 * Format kept from v23: «الظهر بعد 1 س 5 د».
 */
export const PRAYER_NAMES = { fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' } as const;
export type PrayerName = keyof typeof PRAYER_NAMES;

/** «بعد 1 س 5 د», «بعد 2 س», «بعد 7 د» for `ms` ≥ 1 minute; '' below one minute. Minutes round up. */
export function inWords(ms: number): string {
  if (ms < 60000) return '';
  const total = Math.ceil(ms / 60000);
  const h = Math.floor(total / 60), m = total % 60;
  return 'بعد ' + [h ? `${h} س` : '', m ? `${m} د` : ''].filter(Boolean).join(' ');
}

/** «الظهر بعد 25 د», or «حان وقت الظهر» when under one minute is left (or the time has passed). */
export function nextPrayerWords(prayer: PrayerName, ms: number): string {
  const name = PRAYER_NAMES[prayer];
  return ms < 60000 ? `حان وقت ${name}` : `${name} ${inWords(ms)}`;
}

/** How many qada prayers, in words (v23 `qaWord`): «صلاة واحدة», «صلاتان», «3 صلوات» up to 10, then «15 صلاة». */
export const qadaWord = (n: number): string => (n === 1 ? 'صلاة واحدة' : n === 2 ? 'صلاتان' : n <= 10 ? `${n} صلوات` : `${n} صلاة`);
