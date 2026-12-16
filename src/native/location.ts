// Where the phone is (D-LOC-1): asks the phone once for its rough position so the prayer times follow the user from
// city to city. The phone keeps the answer to itself: the place is saved on the phone only, rounded to about 100 m,
// and nothing is sent anywhere. Inside the Android app the WebView asks Android's location permission (declared in
// AndroidManifest.xml); in a browser the browser asks. No extra library.
import { geoPlace, type GeoPlace } from '../core/prayer-times';

/** found: a place; denied: the user said no; off: no location on this phone or it took too long. */
export type FindResult = { kind: 'found'; place: GeoPlace } | { kind: 'denied' } | { kind: 'off' };

/** A fix up to 30 minutes old is good enough for prayer times; give up after 15 s. */
const OPTIONS: PositionOptions = { enableHighAccuracy: false, maximumAge: 30 * 60_000, timeout: 15_000 };

export function findPlace(geo: Geolocation | undefined = typeof navigator === 'undefined' ? undefined : navigator.geolocation): Promise<FindResult> {
  if (!geo) return Promise.resolve({ kind: 'off' });
  return new Promise((resolve) => {
    try {
      geo.getCurrentPosition(
        (pos) => {
          const place = geoPlace(pos.coords.latitude, pos.coords.longitude);
          resolve(place ? { kind: 'found', place } : { kind: 'off' });
        },
        (err) => resolve(err.code === 1 ? { kind: 'denied' } : { kind: 'off' }),
        OPTIONS,
      );
    } catch {
      resolve({ kind: 'off' });
    }
  });
}
