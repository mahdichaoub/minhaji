// The city found by location (D-LOC-1): the saved place, its name, its distance, and the phone's answer.
import { describe, expect, it } from 'vitest';
import {
  CITIES, cleanPlace, distanceKm, geoPlace, isKnownCity, nearestCity, placeCoords, placeName, prayerTimes,
} from '../../src/core/prayer-times';
import { findPlace } from '../../src/native/location';

const geo = (answer: (ok: PositionCallback, no: PositionErrorCallback) => void) =>
  ({ getCurrentPosition: (ok: PositionCallback, no: PositionErrorCallback) => answer(ok, no) }) as unknown as Geolocation;
const at = (latitude: number, longitude: number) => ({ coords: { latitude, longitude } }) as GeolocationPosition;
const fail = (code: number) => ({ code }) as GeolocationPositionError;

describe('a place found by location', () => {
  it('is kept rounded to about 100 m and only when it is a real place', () => {
    expect(geoPlace(30.42781, -9.59812)).toBe('geo:30.428,-9.598');
    expect(geoPlace(95, 0)).toBeUndefined();
    expect(geoPlace(0, 200)).toBeUndefined();
    expect(geoPlace(Number.NaN, 0)).toBeUndefined();
  });

  it('loads back a known city or a clean place, and nothing else', () => {
    expect(cleanPlace('rabat')).toBe('rabat');
    expect(cleanPlace('geo:30.428,-9.598')).toBe('geo:30.428,-9.598');
    for (const bad of ['paris', 'geo:', 'geo:1,2,3', 'geo:300,0', 'geo:abc,def', 7, null]) expect(cleanPlace(bad)).toBeUndefined();
    expect(isKnownCity('fes')).toBe(true);
    expect(isKnownCity('geo:1,2')).toBe(false);
  });

  it('takes the name of a town within 15 km, «قرب» a town within 60 km, and «موقعي» farther away', () => {
    expect(placeName('casablanca')).toBe(CITIES.casablanca[0]);
    expect(placeName('geo:30.428,-9.598')).toBe(CITIES.agadir[0]);
    expect(placeName('geo:31.5,-7.98')).toBe(CITIES.marrakech[0]);
    expect(placeName('geo:33.687,-7.383')).toBe('المحمدية');
    expect(placeName('geo:33.85,-7.2')).toBe('قرب المحمدية');
    expect(placeName('geo:48.857,2.352')).toBe('موقعي');
    expect(placeName('geo:31.8,-7.1')).toBe('موقعي');
    expect(nearestCity('geo:34.0,-6.85').city).toBe('rabat');
  });

  it('measures distance on the earth (Marrakech to Agadir about 200 km)', () => {
    const km = distanceKm(placeCoords('marrakech'), placeCoords('agadir'));
    expect(km).toBeGreaterThan(190);
    expect(km).toBeLessThan(220);
    expect(distanceKm(placeCoords('fes'), placeCoords('fes'))).toBe(0);
  });

  it('gives the prayer times of where you are: at the city itself they match the city', () => {
    const day = new Date(2026, 11, 16, 12);
    const [, lat, lng] = CITIES.agadir;
    const here = geoPlace(lat, lng)!;
    const a = prayerTimes(day, here);
    const b = prayerTimes(day, 'agadir');
    for (const k of ['fajr', 'dhuhr', 'maghrib', 'isha'] as const) expect(Math.abs(a[k].getTime() - b[k].getTime())).toBeLessThan(60_000);
    // Agadir's Maghrib is later than Marrakech's.
    expect(a.maghrib.getTime()).toBeGreaterThan(prayerTimes(day, 'marrakech').maghrib.getTime());
  });
});

describe('asking the phone where it is', () => {
  it('found, said no, or could not tell', async () => {
    expect(await findPlace(geo((ok) => ok(at(30.4278, -9.5981))))).toEqual({ kind: 'found', place: 'geo:30.428,-9.598' });
    expect(await findPlace(geo((_, no) => no(fail(1))))).toEqual({ kind: 'denied' });
    expect(await findPlace(geo((_, no) => no(fail(3))))).toEqual({ kind: 'off', why: 'timeout' });
    expect(await findPlace(geo((_, no) => no(fail(2))))).toEqual({ kind: 'off', why: 'unavailable' });
    expect(await findPlace(undefined)).toEqual({ kind: 'off', why: 'none' });
    expect(await findPlace(geo(() => { throw new Error('no'); }))).toEqual({ kind: 'off', why: 'none' });
  });

  it('when the quick rough answer gives nothing, asks again with the GPS for longer', async () => {
    const tries: PositionOptions[] = [];
    const g = { getCurrentPosition: (ok: PositionCallback, no: PositionErrorCallback, o: PositionOptions) => {
      tries.push(o);
      if (tries.length === 1) no(fail(3)); else ok(at(33.6866, -7.383));
    } } as unknown as Geolocation;
    expect(await findPlace(g)).toEqual({ kind: 'found', place: 'geo:33.687,-7.383' });
    expect(tries.map((o) => [o.enableHighAccuracy, o.timeout])).toEqual([[false, 15_000], [true, 30_000]]);
    // a no is not asked twice
    tries.length = 0;
    const n = { getCurrentPosition: (_: PositionCallback, no: PositionErrorCallback, o: PositionOptions) => { tries.push(o); no(fail(1)); } } as unknown as Geolocation;
    expect(await findPlace(n)).toEqual({ kind: 'denied' });
    expect(tries).toHaveLength(1);
  });
});
