// The last forecast, kept on the phone so Home's picture is right at once and for a day without internet
// (D-WEATHER-1). It is not the user's data: backups leave it out (storage/backup.ts).
import { cleanForecast, type Forecast } from '../core/weather';
import type { SaveResult, Store } from './store';

export const WEATHER_KEY = 'weather.v1';
export const loadForecast = (store: Store): Forecast | undefined => cleanForecast(store.get<unknown>(WEATHER_KEY));
export const saveForecast = (store: Store, f: Forecast): SaveResult => store.set(WEATHER_KEY, f);
