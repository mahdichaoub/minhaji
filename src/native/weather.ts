// The weather from MET Norway (D-WEATHER-1): the only thing Home asks the internet for, and the only place that asks.
// Only inside the Android app, through Capacitor's own HTTP (part of @capacitor/core), because the service wants each
// app to say its name and a web page cannot. What is sent: the app's name and the place rounded to about 10 km.
// Terms: https://api.met.no/doc/TermsOfService · data CC BY 4.0, credited on «برنامجي» › «المدينة والتاريخ الهجري».
import { readForecast, type Forecast } from '../core/weather';
import { isPhoneApp } from './reminders';

export const WEATHER_URL = 'https://api.met.no/weatherapi/locationforecast/2.0/compact';
export const APP_NAME = 'com.mahdicorp.manhaji/1.0 (Android app)';

/** The forecast for a rounded place («31.6,-8.0»), or undefined when it does not come. Never throws. */
export async function askWeather(place: string, now: () => number = Date.now): Promise<Forecast | undefined> {
  if (!isPhoneApp()) return undefined;
  const [lat = '', lon = ''] = place.split(',');
  try {
    const { CapacitorHttp } = await import('@capacitor/core');
    const r = await CapacitorHttp.get({
      url: WEATHER_URL, params: { lat, lon }, headers: { 'User-Agent': APP_NAME, Accept: 'application/json' },
      connectTimeout: 10_000, readTimeout: 10_000,
    });
    if (r.status < 200 || r.status > 299) return undefined;
    const body: unknown = typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
    const expires = Object.entries(r.headers ?? {}).find(([k]) => k.toLowerCase() === 'expires')?.[1];
    return readForecast(body, place, now(), expires);
  } catch {
    return undefined;
  }
}
