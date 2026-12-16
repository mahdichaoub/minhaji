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

  it('takes the name of a city within 40 km, «قرب» a city within 150 km, and «موقعي» farther away', () => {
    expect(placeName('casablanca')).toBe(CITIES.casablanca[0]);
    expect(placeName('geo:30.428,-9.598')).toBe(CITIES.agadir[0]);
    expect(placeName('geo:31.5,-7.98')).toBe(CITIES.marrakech[0]);
    expect(placeName('geo:31.8,-7.1')).toMatch(/^قرب /);
    expect(placeName('geo:48.857,2.352')).toBe('موقعي');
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
    expect(await findPlace(geo((_, no) => no(fail(3))))).toEqual({ kind: 'off' });
    expect(await findPlace(undefined)).toEqual({ kind: 'off' });
    expect(await findPlace(geo(() => { throw new Error('no'); }))).toEqual({ kind: 'off' });
  });
});
