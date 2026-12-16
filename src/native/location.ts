// Where the phone is (D-LOC-1): asks the phone for its rough position so the prayer times follow the user from
// city to city. The phone keeps the answer to itself: the place is saved on the phone only, rounded to about 100 m,
// and nothing is sent anywhere. Inside the Android app the WebView asks Android's location permission (declared in
// AndroidManifest.xml); in a browser the browser asks. No extra library.
import { geoPlace, type GeoPlace } from '../core/prayer-times';

/**
 * found: a place. denied: the user said no. off: no place came, because the phone's location is turned off
 * (`unavailable`), it took too long (`timeout`), or this device has no location at all (`none`).
 */
export type FindResult =
  | { kind: 'found'; place: GeoPlace }
  | { kind: 'denied' }
  | { kind: 'off'; why: 'unavailable' | 'timeout' | 'none' };

/** First the quick rough answer (network, a fix up to 30 minutes old); if none comes, the phone's GPS, for longer. */
export const QUICK: PositionOptions = { enableHighAccuracy: false, maximumAge: 30 * 60_000, timeout: 15_000 };
export const SURE: PositionOptions = { enableHighAccuracy: true, maximumAge: 30 * 60_000, timeout: 30_000 };

function ask(geo: Geolocation, options: PositionOptions): Promise<FindResult> {
  return new Promise((resolve) => {
    try {
      geo.getCurrentPosition(
        (pos) => {
          const place = geoPlace(pos.coords.latitude, pos.coords.longitude);
          resolve(place ? { kind: 'found', place } : { kind: 'off', why: 'unavailable' });
        },
        (err) => resolve(err.code === 1 ? { kind: 'denied' } : { kind: 'off', why: err.code === 3 ? 'timeout' : 'unavailable' }),
        options,
      );
    } catch {
      resolve({ kind: 'off', why: 'none' });
    }
  });
}

export async function findPlace(geo: Geolocation | undefined = typeof navigator === 'undefined' ? undefined : navigator.geolocation): Promise<FindResult> {
  if (!geo) return { kind: 'off', why: 'none' };
  const first = await ask(geo, QUICK);
  if (first.kind !== 'off' || first.why === 'none') return first;
  // Many phones give no rough fix when «improve accuracy» is off; the GPS still answers.
  return ask(geo, SURE);
}
