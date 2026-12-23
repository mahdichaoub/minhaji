// The weather for Home's picture (D-WEATHER-1). Home shows the last saved answer at once; a new one is asked only
// while Home is open and only when the last has run its time. No timer of its own (R18): it follows the minute clock.
import { useEffect, useState } from 'react';
import type { CityId } from '../../core/prayer-times';
import { roughPlace, shouldAsk, weatherNow, type WeatherKind } from '../../core/weather';
import { askWeather } from '../../native/weather';
import { loadForecast, saveForecast } from '../../storage/weather';
import type { Store } from '../../storage/store';

/** After a try that brought nothing (no internet), wait this long before the next. */
export const RETRY_MS = 15 * 60_000;
let lastTry = { place: '', at: -Infinity };

export function useWeather(store: Store, city: CityId, now: Date): WeatherKind | undefined {
  const place = roughPlace(city);
  const [saved, setSaved] = useState(() => loadForecast(store));
  const t = now.getTime();
  useEffect(() => {
    if (document.hidden || !shouldAsk(saved, place, t)) return;
    if (lastTry.place === place && t >= lastTry.at && t - lastTry.at < RETRY_MS) return;
    lastTry = { place, at: t };
    void askWeather(place).then((f) => {
      if (!f) return;
      saveForecast(store, f);
      setSaved(f);
    });
  }, [store, place, t, saved]);
  return weatherNow(saved, place, t);
}
