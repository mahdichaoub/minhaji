// @vitest-environment jsdom
// D-WEATHER-1: the «الآن» card's picture on Home, from the saved forecast, the time of day, or a new answer.
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Forecast, WeatherKind } from '../../src/core/weather';
import { createStore, memoryBackend, type Store } from '../../src/storage/store';
import { loadForecast, saveForecast } from '../../src/storage/weather';

const ask = vi.fn<(place: string) => Promise<Forecast | undefined>>();
vi.mock('../../src/native/weather', () => ({ askWeather: (p: string) => ask(p) }));

const H = 3600_000;
const NOON = new Date(2026, 11, 22, 13, 0);
const f = (kind: WeatherKind, at = NOON, next = at.getTime() + H): Forecast => ({ place: '31.6,-8.0', next, hours: [{ at: at.getTime(), kind }] });
const pic = () => screen.getByTestId('now-card').querySelector('.now-pic')!.getAttribute('data-pic');
const mark = () => screen.getByTestId('home-sky').querySelector('svg')!.getAttribute('data-sky');
let store: Store;

async function show(now = NOON) {
  // a fresh module, so «the last try» of one test does not hold back the next
  const [{ Home }, { BackProvider }] = await Promise.all([import('../../src/screens/home/Home'), import('../../src/ui')]);
  const ui = (d: Date) => <BackProvider browserHistory={false}><Home store={store} onNavigate={() => {}} now={d} /></BackProvider>;
  const r = render(ui(now));
  await act(async () => {});
  return { at: async (d: Date) => { r.rerender(ui(d)); await act(async () => {}); } };
}

beforeEach(() => { vi.resetModules(); ask.mockReset(); ask.mockResolvedValue(undefined); store = createStore(memoryBackend()); });
afterEach(cleanup);

describe('Home picture', () => {
  it('without internet it follows the time of day', async () => {
    await show();
    expect(pic()).toBe('day');
    expect(mark()).toBe('sun');
    cleanup();
    await show(new Date(2026, 11, 22, 22, 0));
    expect(pic()).toBe('night');
    expect(mark()).toBe('moon');
  });
  it('a new answer brings the rain, is saved, and the sun beside the bell gives way to a rain cloud', async () => {
    ask.mockResolvedValue(f('rain'));
    await show();
    expect(ask).toHaveBeenCalledWith('31.6,-8.0');
    expect(pic()).toBe('rain');
    expect(mark()).toBe('rain');
    expect(loadForecast(store)?.hours[0]?.kind).toBe('rain');
  });
  it('a saved answer shows at once and is not asked again before its time', async () => {
    saveForecast(store, f('cloud'));
    await show();
    expect(pic()).toBe('cloud');
    expect(ask).not.toHaveBeenCalled();
  });
  it('after a try with no internet it waits 15 minutes before the next', async () => {
    const r = await show();
    await r.at(new Date(NOON.getTime() + 60_000));
    expect(ask).toHaveBeenCalledTimes(1);
    await r.at(new Date(NOON.getTime() + 16 * 60_000));
    expect(ask).toHaveBeenCalledTimes(2);
  });
  it('the picture is decor: hidden from the screen reader', async () => {
    await show();
    const i = screen.getByTestId('now-card').querySelector('.now-pic')!;
    expect(i.getAttribute('aria-hidden')).toBe('true');
    expect(i.getAttribute('alt')).toBe('');
  });
});
