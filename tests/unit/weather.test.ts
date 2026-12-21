// D-WEATHER-1: Home's picture follows the time of day and the real weather, and works without internet.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { prayerTimes } from '../../src/core/prayer-times';
import { cleanForecast, kindOfSymbol, readForecast, roughPlace, shouldAsk, skyPicture, weatherNow, KEEP_HOURS, MIN_WAIT } from '../../src/core/weather';
import { createStore, memoryBackend } from '../../src/storage/store';
import { loadForecast, saveForecast, WEATHER_KEY } from '../../src/storage/weather';
import { currentRecords, makeBackup, restoreRecords } from '../../src/storage/backup';

const H = 3600_000;
const T0 = Date.UTC(2026, 11, 22, 10, 0);
/** The shape of the service's real answer (read on 21 Dec 2026 for Marrakech). */
const answer = (codes: string[], from = T0) => ({
  type: 'Feature',
  properties: {
    timeseries: codes.map((c, i) => ({
      time: new Date(from + i * H).toISOString().replace('.000', ''),
      data: { instant: { details: { air_temperature: 10 } }, next_1_hours: { summary: { symbol_code: c }, details: { precipitation_amount: 0 } } },
    })),
  },
});

describe('the weather words of the service', () => {
  it.each([
    ['clearsky_day', 'clear'], ['fair_night', 'clear'], ['partlycloudy_polartwilight', 'clear'],
    ['cloudy', 'cloud'], ['fog', 'cloud'], ['lightsnow', 'cloud'], ['heavysnowshowers_day', 'cloud'],
    ['lightrain', 'rain'], ['rainshowers_day', 'rain'], ['heavyrainandthunder', 'rain'], ['sleet', 'rain'], ['lightssnowshowersandthunder_day', 'rain'],
  ])('%s is %s', (code, kind) => expect(kindOfSymbol(code)).toBe(kind));
  it('an unknown word is not guessed', () => {
    for (const c of ['', 'sandstorm', null, 7]) expect(kindOfSymbol(c)).toBeUndefined();
  });
});

describe('the forecast', () => {
  it('keeps a day of hours, from the hour now, and gives the weather of each', () => {
    const f = readForecast(answer(['cloudy', 'rain', 'fair_day', ...Array<string>(40).fill('cloudy')]), '31.6,-8.0', T0 + 1.5 * H)!;
    expect(f.hours).toHaveLength(KEEP_HOURS);
    expect(f.hours[0]).toEqual({ at: T0 + H, kind: 'rain' });
    expect(weatherNow(f, '31.6,-8.0', T0 + 1.5 * H)).toBe('rain');
    expect(weatherNow(f, '31.6,-8.0', T0 + 2 * H)).toBe('clear');
  });
  it('is not used for another place, nor once its hours have passed', () => {
    const f = readForecast(answer(['rain']), '31.6,-8.0', T0)!;
    expect(weatherNow(f, '33.6,-7.6', T0)).toBeUndefined();
    expect(weatherNow(f, '31.6,-8.0', T0 + H)).toBeUndefined();
    expect(weatherNow(undefined, '31.6,-8.0', T0)).toBeUndefined();
  });
  it('is asked again only after the time the service gives, never sooner than an hour', () => {
    const p = '31.6,-8.0';
    const f = readForecast(answer(['rain']), p, T0, new Date(T0 + 2 * H).toUTCString())!;
    expect(f.next).toBe(T0 + 2 * H);
    expect(shouldAsk(f, p, T0 + 1.9 * H)).toBe(false);
    expect(shouldAsk(f, p, T0 + 2 * H)).toBe(true);
    expect(shouldAsk(f, '33.6,-7.6', T0)).toBe(true);
    expect(shouldAsk(undefined, p, T0)).toBe(true);
    expect(readForecast(answer(['rain']), p, T0, new Date(T0 + 60_000).toUTCString())!.next).toBe(T0 + MIN_WAIT);
    expect(readForecast(answer(['rain']), p, T0, 'nonsense')!.next).toBe(T0 + MIN_WAIT);
    expect(shouldAsk(f, p, T0 - 40 * 24 * H), 'the phone clock was set back').toBe(true);
  });
  it('anything that is not a forecast gives nothing', () => {
    for (const b of [null, 'x', {}, { properties: { timeseries: [] } }, { properties: { timeseries: [null, { time: 'x' }] } }]) expect(readForecast(b, 'p', T0)).toBeUndefined();
    for (const v of [undefined, null, 3, { place: 'a' }]) expect(cleanForecast(v)).toBeUndefined();
    expect(cleanForecast({ place: 'a', next: 1, hours: [{ at: 1, kind: 'rain' }, { at: 'x', kind: 'rain' }, { at: 2, kind: 'lava' }] })!.hours).toEqual([{ at: 1, kind: 'rain' }]);
  });
  it('the place asked for is rounded to about 10 km', () => {
    expect(roughPlace('geo:31.629,-7.981')).toBe('31.6,-8.0');
    expect(roughPlace('marrakech')).toMatch(/^31\.6,-8\.0$/);
  });
});

describe('the picture', () => {
  const day = new Date(2026, 11, 22);
  const t = prayerTimes(day, 'marrakech');
  const plus = (d: Date, min: number) => new Date(d.getTime() + min * 60_000);
  it('follows the time of day when the weather is clear or not known', () => {
    for (const w of [undefined, 'clear'] as const) {
      expect(skyPicture(plus(t.fajr, -1), t, w)).toBe('night');
      expect(skyPicture(t.fajr, t, w)).toBe('fajr');
      expect(skyPicture(t.sunrise, t, w)).toBe('morning');
      expect(skyPicture(plus(t.sunrise, 90), t, w)).toBe('day');
      expect(skyPicture(t.asr, t, w)).toBe('asr');
      expect(skyPicture(t.maghrib, t, w)).toBe('sunset');
      expect(skyPicture(t.isha, t, w)).toBe('night');
    }
  });
  it('shows rain and clouds, dark between Maghrib and sunrise', () => {
    expect(skyPicture(t.dhuhr, t, 'rain')).toBe('rain');
    expect(skyPicture(t.maghrib, t, 'rain')).toBe('rain-night');
    expect(skyPicture(t.fajr, t, 'rain')).toBe('rain-night');
    expect(skyPicture(t.asr, t, 'cloud')).toBe('cloud');
    expect(skyPicture(t.isha, t, 'cloud')).toBe('cloud-night');
  });
});

describe('saving', () => {
  it('the last forecast stays on the phone and out of the backups, and a restore still works', () => {
    const store = createStore(memoryBackend());
    const f = readForecast(answer(['rain']), '31.6,-8.0', T0)!;
    expect(saveForecast(store, f).ok).toBe(true);
    store.set('settings.v1', { city: 'fes' });
    expect(loadForecast(store)).toEqual(f);
    expect(Object.keys(makeBackup(store, new Date(T0)).records)).toEqual(['settings.v1']);
    expect(restoreRecords(store, { 'settings.v1': { city: 'rabat' }, [WEATHER_KEY]: { bad: 1 } }, new Date(T0)).ok).toBe(true);
    expect(currentRecords(store)).toEqual({ 'settings.v1': { city: 'rabat' } });
    expect(loadForecast(store)).toBeUndefined();
  });
});

describe('asking the service (native/weather)', () => {
  const get = vi.fn();
  let native = true;
  vi.doMock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => native }, CapacitorHttp: { get } }));
  const load = async () => (await import('../../src/native/weather')).askWeather;
  beforeEach(() => { native = true; get.mockReset(); });
  it('sends only the rounded place and the name of the app', async () => {
    get.mockResolvedValue({ status: 200, data: answer(['rain']), headers: { expires: new Date(T0 + 2 * H).toUTCString() } });
    const f = await (await load())('31.6,-8.0', () => T0);
    expect(f).toMatchObject({ place: '31.6,-8.0', next: T0 + 2 * H, hours: [{ at: T0, kind: 'rain' }] });
    expect(get).toHaveBeenCalledOnce();
    expect(get.mock.calls[0]![0]).toMatchObject({
      url: 'https://api.met.no/weatherapi/locationforecast/2.0/compact', params: { lat: '31.6', lon: '-8.0' },
      headers: { 'User-Agent': 'com.mahdicorp.manhaji/1.0 (Android app)' },
    });
  });
  it('no internet, a refusal or a strange answer gives nothing and never throws', async () => {
    const ask = await load();
    get.mockRejectedValueOnce(new Error('offline'));
    expect(await ask('31.6,-8.0', () => T0)).toBeUndefined();
    get.mockResolvedValueOnce({ status: 429, data: '', headers: {} });
    expect(await ask('31.6,-8.0', () => T0)).toBeUndefined();
    get.mockResolvedValueOnce({ status: 200, data: '<html>', headers: {} });
    expect(await ask('31.6,-8.0', () => T0)).toBeUndefined();
  });
  it('asks nothing in a browser', async () => {
    native = false;
    expect(await (await load())('31.6,-8.0', () => T0)).toBeUndefined();
    expect(get).not.toHaveBeenCalled();
  });
});
