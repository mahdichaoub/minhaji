// The weather for Home's picture (D-WEATHER-1): which of the 10 Marrakech pictures fits the time of day and the
// weather. Pure functions: reading the forecast that native/weather.ts brings, and picking the picture.
import { placeCoords, type CityId, type PrayerTimes } from './prayer-times';

/** What the pictures can show. Fog and snow use the clouds picture; a few clouds count as clear (all skies have some). */
export type WeatherKind = 'clear' | 'cloud' | 'rain';
export type SkyPicture = 'fajr' | 'morning' | 'day' | 'asr' | 'sunset' | 'night' | 'cloud' | 'cloud-night' | 'rain' | 'rain-night';

export interface Forecast {
  /** The rounded place it was asked for, «lat,lng» (about 10 km). */
  place: string;
  /** Not asked again before this moment (the service's own rule), in ms. */
  next: number;
  /** One entry for each coming hour: its start in ms and its weather. */
  hours: { at: number; kind: WeatherKind }[];
}

const HOUR = 3600_000;
/** Hours kept, so the picture stays right for a day without internet. */
export const KEEP_HOURS = 24;
/** Asked again after an hour at the earliest, even if the service allows sooner. */
export const MIN_WAIT = HOUR;
/** How long after sunrise the low morning sun stays. */
const MORNING_MS = 90 * 60_000;

/** The place sent to the weather service: rounded to 0.1 degree, about 10 km, never the exact position. */
export function roughPlace(city: CityId): string {
  const [lat, lng] = placeCoords(city);
  return `${lat.toFixed(1)},${lng.toFixed(1)}`;
}

/** MET Norway's symbol_code («lightrainshowers_day», «partlycloudy_night»…) as one of our three kinds. */
export function kindOfSymbol(code: unknown): WeatherKind | undefined {
  if (typeof code !== 'string' || !code) return undefined;
  const c = code.replace(/_(day|night|polartwilight)$/, '');
  if (/rain|sleet|thunder/.test(c)) return 'rain';
  if (/^(clearsky|fair|partlycloudy)$/.test(c)) return 'clear';
  if (/^(cloudy|fog)$|snow/.test(c)) return 'cloud';
  return undefined;
}

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' ? (v as Obj) : {});

/** The service's answer as our small record, or undefined when it is not a forecast. `expires`: its Expires header. */
export function readForecast(body: unknown, place: string, now: number, expires?: string): Forecast | undefined {
  const series = obj(obj(body).properties).timeseries;
  if (!Array.isArray(series)) return undefined;
  const hours: Forecast['hours'] = [];
  for (const s of series) {
    const at = Date.parse(String(obj(s).time));
    const kind = kindOfSymbol(obj(obj(obj(obj(s).data).next_1_hours).summary).symbol_code);
    if (!Number.isFinite(at) || !kind || at + HOUR <= now) continue;
    hours.push({ at, kind });
    if (hours.length === KEEP_HOURS) break;
  }
  if (!hours.length) return undefined;
  const until = Date.parse(expires ?? '');
  return { place, next: Math.max(now + MIN_WAIT, Number.isFinite(until) ? until : 0), hours };
}

/** A saved record, checked before use. */
export function cleanForecast(v: unknown): Forecast | undefined {
  const f = obj(v);
  if (typeof f.place !== 'string' || typeof f.next !== 'number' || !Array.isArray(f.hours)) return undefined;
  const hours = f.hours.filter((h): h is Forecast['hours'][number] =>
    typeof obj(h).at === 'number' && ['clear', 'cloud', 'rain'].includes(String(obj(h).kind)));
  return { place: f.place, next: f.next, hours };
}

/** The weather now, or undefined when it is not known (no internet for a day, another place, never asked). */
export function weatherNow(f: Forecast | undefined, place: string, now: number): WeatherKind | undefined {
  if (!f || f.place !== place) return undefined;
  return f.hours.find((h) => h.at <= now && now < h.at + HOUR)?.kind;
}

/** Ask only when there is nothing for this place, or the last answer has run its time. */
export function shouldAsk(f: Forecast | undefined, place: string, now: number): boolean {
  if (!f || f.place !== place) return true;
  // a phone clock that was set back must not stop the weather for days
  return now >= f.next || f.next - now > KEEP_HOURS * HOUR;
}

/** The picture for this moment. Without known weather it follows the time of day alone. */
export function skyPicture(now: Date, t: PrayerTimes, weather?: WeatherKind): SkyPicture {
  const n = now.getTime();
  const dark = n < t.sunrise.getTime() || n >= t.maghrib.getTime();
  if (weather === 'rain') return dark ? 'rain-night' : 'rain';
  if (weather === 'cloud') return dark ? 'cloud-night' : 'cloud';
  if (n < t.fajr.getTime() || n >= t.isha.getTime()) return 'night';
  if (n < t.sunrise.getTime()) return 'fajr';
  if (n < t.sunrise.getTime() + MORNING_MS) return 'morning';
  if (n < t.asr.getTime()) return 'day';
  if (n < t.maghrib.getTime()) return 'asr';
  return 'sunset';
}
