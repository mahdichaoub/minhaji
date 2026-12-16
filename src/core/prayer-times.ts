/**
 * Prayer times, Moroccan method (android-build-setup spec): Fajr 19°, Isha 17°, Asr shafi'i,
 * +5 min on Dhuhr and Maghrib, plus the user's own minutes per prayer.
 * Same results as v23 `PT` (reference 1500–1516, cities 1455); checked against the
 * Ministry of Habous timetable in tests/unit/core-prayer-times.test.ts (rule R20).
 */

export type PrayerKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type PrayerTimes = Record<PrayerKey, Date>;
/** User's own minute corrections per prayer, −30…+30 (settings `cfg.off`). */
export type PrayerOffsets = Partial<Record<PrayerKey, number>>;

/** City id → [Arabic name, latitude, longitude]. Same list as v23 `CITIES`. */
export const CITIES = {
  marrakech: ['مراكش', 31.6295, -7.9811],
  casablanca: ['الدار البيضاء', 33.5731, -7.5898],
  rabat: ['الرباط', 34.0209, -6.8416],
  fes: ['فاس', 34.0181, -5.0078],
  meknes: ['مكناس', 33.8935, -5.5473],
  tanger: ['طنجة', 35.7595, -5.834],
  tetouan: ['تطوان', 35.5889, -5.3626],
  agadir: ['أكادير', 30.4278, -9.5981],
  oujda: ['وجدة', 34.6814, -1.9086],
  laayoune: ['العيون', 27.1253, -13.1625],
  dakhla: ['الداخلة', 23.6848, -15.958],
} as const satisfies Record<string, readonly [string, number, number]>;
/** One of the 11 cities of the list. */
export type KnownCity = keyof typeof CITIES;
/** The user's own place found by the phone (D-LOC-1): `geo:<lat>,<lng>`, kept to 3 decimals (about 100 m). */
export type GeoPlace = `geo:${string}`;
/** Where the prayer times are for: a city of the list, or the user's own place. */
export type CityId = KnownCity | GeoPlace;

export const isKnownCity = (c: unknown): c is KnownCity => typeof c === 'string' && Object.prototype.hasOwnProperty.call(CITIES, c);
/** The place as `geo:<lat>,<lng>`, or undefined when the numbers are not a place on Earth. */
export function geoPlace(lat: number, lng: number): GeoPlace | undefined {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 89 || Math.abs(lng) > 180) return undefined;
  return `geo:${lat.toFixed(3)},${lng.toFixed(3)}`;
}
/** A city of the list or a valid `geo:` place; anything else is undefined. */
export function cleanPlace(c: unknown): CityId | undefined {
  if (isKnownCity(c)) return c;
  if (typeof c !== 'string') return undefined;
  const m = /^geo:(-?\d{1,2}(?:\.\d{1,3})?),(-?\d{1,3}(?:\.\d{1,3})?)$/.exec(c);
  return m ? geoPlace(Number(m[1]), Number(m[2])) : undefined;
}
/** [latitude, longitude] of a place. */
export function placeCoords(c: CityId): [number, number] {
  if (isKnownCity(c)) return [CITIES[c][1], CITIES[c][2]];
  const p = cleanPlace(c);
  if (!p || isKnownCity(p)) return [CITIES.marrakech[1], CITIES.marrakech[2]];
  const [lat = 0, lng = 0] = p.slice(4).split(',').map(Number);
  return [lat, lng];
}
/** Kilometres between two points on Earth (haversine). */
export function distanceKm([la1, lo1]: [number, number], [la2, lo2]: [number, number]): number {
  const a = Math.sin(rad(la2 - la1) / 2) ** 2 + Math.cos(rad(la1)) * Math.cos(rad(la2)) * Math.sin(rad(lo2 - lo1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
}
/** The nearest city of the list and how far it is. */
export function nearestCity(c: CityId): { city: KnownCity; km: number } {
  const here = placeCoords(c);
  let best: { city: KnownCity; km: number } = { city: 'marrakech', km: Infinity };
  for (const k of Object.keys(CITIES) as KnownCity[]) {
    const km = distanceKm(here, [CITIES[k][1], CITIES[k][2]]);
    if (km < best.km) best = { city: k, km };
  }
  return best;
}
/**
 * More Moroccan towns, for the name shown for the user's own place only (D-LOC-1); the times are computed for the exact
 * place either way. [Arabic name, latitude, longitude].
 */
export const TOWNS: readonly (readonly [string, number, number])[] = [
  ['المحمدية', 33.6866, -7.383], ['سلا', 34.0331, -6.7985], ['تمارة', 33.9287, -6.9063], ['القنيطرة', 34.261, -6.5802],
  ['برشيد', 33.2655, -7.5875], ['سطات', 33.0016, -7.6198], ['الجديدة', 33.2549, -8.506], ['آسفي', 32.2994, -9.2372],
  ['الصويرة', 31.5125, -9.77], ['ابن جرير', 32.2359, -7.9538], ['بني ملال', 32.3394, -6.3608], ['خريبكة', 32.886, -6.9208],
  ['خنيفرة', 32.9359, -5.6676], ['الخميسات', 33.8241, -6.0662], ['إفران', 33.5228, -5.1106], ['سيدي قاسم', 34.2215, -5.7072],
  ['العرائش', 35.1932, -6.1557], ['القصر الكبير', 35.0004, -5.9036], ['شفشاون', 35.1688, -5.2636], ['الفنيدق', 35.849, -5.357],
  ['الحسيمة', 35.2472, -3.9322], ['الناظور', 35.174, -2.9287], ['بركان', 34.92, -2.32], ['تازة', 34.2133, -4.0103],
  ['الرشيدية', 31.9314, -4.4246], ['ورزازات', 30.9335, -6.937], ['تارودانت', 30.4703, -8.877], ['إنزكان', 30.3555, -9.5375],
  ['تيزنيت', 29.6974, -9.7316], ['كلميم', 28.987, -10.0574], ['طانطان', 28.438, -11.1032],
];
/** The nearest named place (a city of the list or a town) and how far it is. */
export function nearestName(c: CityId): { name: string; km: number } {
  const here = placeCoords(c);
  let best = { name: CITIES.marrakech[0] as string, km: Infinity };
  for (const [name, lat, lng] of [...Object.values(CITIES), ...TOWNS]) {
    const km = distanceKm(here, [lat, lng]);
    if (km < best.km) best = { name, km };
  }
  return best;
}
/** The name shown for a place: the city's name, or for the user's own place the nearest town within 15 km, else «قرب …» within 60 km, else «موقعي». */
export function placeName(c: CityId): string {
  if (isKnownCity(c)) return CITIES[c][0];
  const { name, km } = nearestName(c);
  if (km <= 15) return name;
  if (km <= 60) return `قرب ${name}`;
  return 'موقعي';
}

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const fix = (a: number, b: number) => {
  a -= b * Math.floor(a / b);
  return a < 0 ? a + b : a;
};

function sun(jd: number): { decl: number; eqt: number } {
  const D = jd - 2451545;
  const g = fix(357.529 + 0.98560028 * D, 360);
  const q = fix(280.459 + 0.98564736 * D, 360);
  const L2 = fix(q + 1.915 * Math.sin(rad(g)) + 0.02 * Math.sin(rad(2 * g)), 360);
  const e = 23.439 - 0.00000036 * D;
  const RA = deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(L2)), Math.cos(rad(L2)))) / 15;
  return { decl: deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(L2)))), eqt: q / 15 - fix(RA, 24) };
}

/** Moroccan adjustments added on top of the astronomical times (minutes). */
// sunrise −5: Mahdi's choice D-S01-1 (the plain sun method gives sunrise 3–5 min later than the Ministry of Habous)
const MOROCCO_OFFSETS: Record<PrayerKey, number> = { fajr: 0, sunrise: -5, dhuhr: 5, asr: 0, maghrib: 5, isha: 0 };

/** Prayer times for the local calendar day of `date` in `city`. */
export function prayerTimes(date: Date, city: CityId = 'marrakech', userOff: PrayerOffsets = {}): PrayerTimes {
  const [LAT, LNG] = placeCoords(city);
  const y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
  let Y = y, M = m;
  if (M <= 2) { Y -= 1; M += 12; }
  const A = Math.floor(Y / 100), B = 2 - A + Math.floor(A / 4);
  const jd = Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (M + 1)) + d + B - 1524.5 - LNG / (15 * 24);
  const mid = (t: number) => fix(12 - sun(jd + t / 24).eqt, 24);
  const ang = (a: number, t: number, ccw: boolean) => {
    const s = sun(jd + t / 24), n = mid(t);
    const c = (-Math.sin(rad(a)) - Math.sin(rad(s.decl)) * Math.sin(rad(LAT))) / (Math.cos(rad(s.decl)) * Math.cos(rad(LAT)));
    const T = deg(Math.acos(Math.max(-1, Math.min(1, c)))) / 15;
    return n + (ccw ? -T : T);
  };
  const asr = (t: number) => {
    const s = sun(jd + t / 24);
    return ang(-deg(Math.atan(1 / (1 + Math.tan(rad(Math.abs(LAT - s.decl)))))), t, false);
  };
  let t: Record<PrayerKey, number> = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, maghrib: 18, isha: 18 };
  for (let i = 0; i < 2; i++)
    t = { fajr: ang(19, t.fajr, true), sunrise: ang(0.833, t.sunrise, true), dhuhr: mid(t.dhuhr), asr: asr(t.asr), maghrib: ang(0.833, t.maghrib, false), isha: ang(17, t.isha, false) };
  const base = Date.UTC(y, m - 1, d);
  const o = {} as PrayerTimes;
  for (const k of Object.keys(t) as PrayerKey[])
    o[k] = new Date(base + Math.round((t[k] - LNG / 15) * 60 + MOROCCO_OFFSETS[k] + (userOff[k] || 0)) * 60000);
  return o;
}
