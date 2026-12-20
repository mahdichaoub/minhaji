// @vitest-environment jsdom
// The city found by location (D-LOC-1): the one-time question, the switch in «برنامجي», and the times following a move.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { App } from '../../src/App';
import { CITIES } from '../../src/core/prayer-times';
import { DEFAULT_SETTINGS, loadSettings, SETTINGS_KEY, type Settings } from '../../src/storage/programme';
import { createStore, memoryBackend } from '../../src/storage/store';

type Answer = { lat: number; lng: number } | { code: number };
let answer: Answer = { lat: 30.4278, lng: -9.5981 };
let asked = 0;

beforeEach(() => {
  asked = 0;
  answer = { lat: 30.4278, lng: -9.5981 };
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: {
      getCurrentPosition: (ok: PositionCallback, no: PositionErrorCallback) => {
        asked++;
        if ('code' in answer) no({ code: answer.code } as GeolocationPositionError);
        else ok({ coords: { latitude: answer.lat, longitude: answer.lng } } as GeolocationPosition);
      },
    },
  });
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

const seeded = (s: Partial<Settings>) => {
  const be = memoryBackend();
  createStore(be).set(SETTINGS_KEY, { ...DEFAULT_SETTINGS, ...s });
  return be;
};

/** D-LOC-2: the question waits until you enter the app; opening «تقدّمي» from Home's bar is entering it. */
const enter = () => {
  expect(screen.queryByTestId('place-ask')).toBeNull(); // never over the first page
  fireEvent.click(within(screen.getByRole('navigation', { name: 'الأقسام' })).getByRole('button', { name: 'تقدّمي' }));
};
/** Back to Home from the pull-out menu. */
const backHome = () => fireEvent.click(screen.getAllByRole('button', { name: 'الرئيسية', hidden: true })[0]!);

describe('prayer times by location', () => {
  it('the question does not cover the first page; it comes once you open another page', () => {
    const be = seeded({ where: 'ask' });
    render(<App backend={be} />);
    expect(screen.getByTestId('home')).toBeTruthy();
    expect(screen.queryByTestId('place-ask')).toBeNull();
    enter();
    expect(screen.getByTestId('place-ask')).toBeTruthy();
    expect(loadSettings(createStore(be)).where).toBe('ask');
  });

  it('asks once; «استعمل موقعي» moves the times to where you are and says so', async () => {
    const be = seeded({ where: 'ask' });
    render(<App backend={be} />);
    enter();
    expect(screen.getByTestId('place-ask')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'استعمل موقعي' }));
    await waitFor(() => expect(loadSettings(createStore(be))).toMatchObject({ where: 'auto', city: 'geo:30.428,-9.598' }));
    expect(screen.getByTestId('place-toast').textContent).toContain(CITIES.agadir[0]);
    backHome();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(`${CITIES.agadir[0]} · حسب موقعك`);
    expect(screen.getByTestId('home-byloc')).toBeTruthy();
  });

  it('a no keeps the city by hand, and the question does not come back', async () => {
    answer = { code: 1 };
    const be = seeded({ where: 'ask', city: 'fes' });
    render(<App backend={be} />);
    enter();
    fireEvent.click(screen.getByRole('button', { name: 'استعمل موقعي' }));
    await waitFor(() => expect(loadSettings(createStore(be))).toMatchObject({ where: 'city', city: 'fes' }));
    expect(screen.getByTestId('place-toast').textContent).toContain('لم يُسمح');
    backHome();
    expect(screen.queryByTestId('home-byloc')).toBeNull();
    cleanup();
    render(<App backend={be} />);
    enter();
    expect(screen.queryByTestId('place-ask')).toBeNull();
  });

  it('«اختيار المدينة» keeps the list and opens the city card', () => {
    const be = seeded({ where: 'ask' });
    render(<App backend={be} />);
    enter();
    fireEvent.click(screen.getByRole('button', { name: 'اختيار المدينة' }));
    expect(loadSettings(createStore(be)).where).toBe('city');
    expect(screen.getByTestId('pg-city')).toBeTruthy();
    expect(asked).toBe(0);
  });

  it('in the browser nobody is asked unless they choose it', () => {
    render(<App backend={memoryBackend()} />);
    enter();
    expect(screen.queryByTestId('place-ask')).toBeNull();
  });

  it('with «تلقائي» on, opening the app in a new city moves the times; a short move does not', async () => {
    const be = seeded({ where: 'auto', city: 'marrakech' });
    render(<App backend={be} />);
    await waitFor(() => expect(loadSettings(createStore(be)).city).toBe('geo:30.428,-9.598'));
    expect(screen.getByTestId('place-toast').textContent).toContain('حُدّثت أوقات الصلاة');
    cleanup();
    answer = { lat: 30.5, lng: -9.6 }; // 8 km away
    render(<App backend={be} />);
    await waitFor(() => expect(asked).toBe(2));
    expect(loadSettings(createStore(be)).city).toBe('geo:30.428,-9.598');
  });

  it('the switch in «برنامجي»: on finds the place and locks the list; off goes back to the list', async () => {
    const be = seeded({ where: 'city', city: 'rabat' });
    render(<App backend={be} />);
    fireEvent.click(screen.getByRole('button', { name: 'برنامجي' }));
    fireEvent.click(screen.getByRole('tab', { name: 'الصلاة والتنبيهات' }));
    const sw = screen.getByRole('switch', { name: 'حسب موقعي تلقائياً' });
    expect(sw.getAttribute('aria-checked')).toBe('false');
    await act(async () => { fireEvent.click(sw); });
    await waitFor(() => expect(screen.getByRole('switch', { name: 'حسب موقعي تلقائياً' }).getAttribute('aria-checked')).toBe('true'));
    expect(screen.getByTestId('pg-where').textContent).toBe(CITIES.agadir[0]);
    expect((screen.getByRole('combobox') as HTMLSelectElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('switch', { name: 'حسب موقعي تلقائياً' }));
    expect(loadSettings(createStore(be))).toMatchObject({ where: 'city', city: 'geo:30.428,-9.598' });
    expect((screen.getByRole('combobox') as HTMLSelectElement).disabled).toBe(false);
  });

  it('the phone\'s location turned off: it says so, in the message and under the switch', async () => {
    answer = { code: 2 };
    const be = seeded({ where: 'city', city: 'marrakech' });
    render(<App backend={be} />);
    fireEvent.click(screen.getByRole('button', { name: 'برنامجي' }));
    fireEvent.click(screen.getByRole('tab', { name: 'الصلاة والتنبيهات' }));
    await act(async () => { fireEvent.click(screen.getByRole('switch', { name: 'حسب موقعي تلقائياً' })); });
    await waitFor(() => expect(screen.getByTestId('pg-where-why').textContent).toContain('الموقع مطفأ'));
    expect(asked).toBe(2); // the quick answer, then the GPS
    expect(loadSettings(createStore(be))).toMatchObject({ where: 'city', city: 'marrakech' });
  });

  it('in Mohammedia, Home shows «المحمدية · حسب موقعك»', async () => {
    answer = { lat: 33.6866, lng: -7.383 };
    const be = seeded({ where: 'ask' });
    render(<App backend={be} />);
    enter();
    fireEvent.click(screen.getByRole('button', { name: 'استعمل موقعي' }));
    await waitFor(() => expect(loadSettings(createStore(be)).where).toBe('auto'));
    backHome();
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('المحمدية · حسب موقعك'));
  });
});
