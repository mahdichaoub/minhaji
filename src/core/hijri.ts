/** Hijri date via Intl (umm al-qura, then islamic) with the user's day correction. Same results as v23 `hj` (reference 1657–1658). */

export interface HijriDate { d: number; m: number; y: number; /** Arabic label, e.g. «٢ شعبان ١٤٤٨ هـ» */ s: string }

const formatters = ((): [Intl.DateTimeFormat, Intl.DateTimeFormat] | null => {
  for (const c of ['islamic-umalqura', 'islamic']) {
    try {
      const f = new Intl.DateTimeFormat('en-u-ca-' + c + '-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' });
      const n = new Intl.DateTimeFormat('ar-MA-u-ca-' + c, { day: 'numeric', month: 'long', year: 'numeric' });
      f.formatToParts(new Date());
      n.format(new Date());
      return [f, n];
    } catch {
      /* try the next calendar */
    }
  }
  return null;
})();

/**
 * Hijri date of a local day. `hoff` is the user's correction in days (settings `cfg.hoff`, −2…+2).
 * Returns null when the device has no Islamic calendar. Legacy `hj(d)` with `S.cfg.hoff`.
 */
export function hijriDate(d: Date, hoff = 0): HijriDate | null {
  if (!formatters) return null;
  try {
    const x = new Date(d);
    x.setDate(x.getDate() + (hoff || 0));
    const p: Record<string, string> = {};
    for (const q of formatters[0].formatToParts(x)) p[q.type] = q.value;
    return { d: parseInt(p.day ?? '', 10), m: parseInt(p.month ?? '', 10), y: parseInt(p.year ?? '', 10), s: formatters[1].format(x) };
  } catch {
    return null;
  }
}

/** Arabic hijri label, or '' when unavailable. Legacy `hijri(d)`. */
export const hijriLabel = (d: Date, hoff = 0): string => hijriDate(d, hoff)?.s ?? '';

/**
 * Starting correction for Morocco. The phone's calendar (Umm al-Qura) said 5 Rajab 1448 on 14 Dec 2026,
 * while the Ministry of Habous said 4 Rajab. So the app starts at −1 day; the user can change it in settings
 * when the ministry announces a new month (docs/decisions.md D-S01-2). v23 started at 0.
 */
export const DEFAULT_HIJRI_OFFSET = -1;
