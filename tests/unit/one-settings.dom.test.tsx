// @vitest-environment jsdom
// S37 (D-SET-2): «الإعدادات» is the only settings place. Everything the old «الصلاة والتنبيهات» tab could change is there,
// with the value saved before; the old address still leads there; and back returns to «برنامجي».
import { afterEach, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App, parsePage } from '../../src/App';
import { ALERT_KIND_NAMES, LOOK_NAMES, PRAYER_TIME_NAMES } from '../../src/core/settings-words';
import { createStore, memoryBackend } from '../../src/storage/store';
import { DEFAULT_SETTINGS, saveSettings } from '../../src/storage/programme';

afterEach(cleanup);

it('from «برنامجي» to «الإعدادات» and back', () => {
  render(<App backend={memoryBackend()} />);
  fireEvent.click(screen.getByRole('button', { name: 'برنامجي' }));
  fireEvent.click(screen.getByTestId('pg-to-settings'));
  expect(screen.getByTestId('settings')).toBeTruthy();
  act(() => { window.dispatchEvent(new PopStateEvent('popstate')); });
  expect(screen.getByTestId('programme')).toBeTruthy();
});

it('the old address «programme:salat» opens «الإعدادات»', () => {
  expect(parsePage('programme:salat')).toEqual({ id: 'settings' });
  expect(parsePage('programme:time').id).toBe('programme');
});

it('every control of the old tab is there, showing what was saved before', () => {
  const b = memoryBackend();
  const store = createStore(b);
  const saved = { ...DEFAULT_SETTINGS, where: 'city' as const, city: 'fes' as const, hoff: 1, off: { asr: 3 }, look: 'night' as const,
    rem: { ...DEFAULT_SETTINGS.rem, adhan: false, sound: false }, alerts: { ...DEFAULT_SETTINGS.alerts, hour: false, quiet: false } };
  saveSettings(store, saved);
  const before = JSON.stringify(store.get('settings.v1'));
  render(<App backend={b} />);
  fireEvent.click(screen.getByTestId('home-gear'));
  const on = (name: string) => screen.getByRole('switch', { name, hidden: true }).getAttribute('aria-checked');
  expect(on('حسب موقعي تلقائياً')).toBe('false');
  expect((screen.getByRole('combobox', { name: 'المدينة' }) as HTMLSelectElement).value).toBe('fes');
  expect(screen.getByTestId('st-hijri').textContent).toContain('+1');
  for (const n of Object.values(PRAYER_TIME_NAMES)) expect(screen.getByRole('button', { name: `${n} بعد دقيقة`, hidden: true })).toBeTruthy();
  expect(screen.getByTestId('st-off-asr').textContent).toContain('+3');
  expect(on('تنبيه عند الأذان')).toBe('false');
  expect(screen.getByRole('button', { name: 'اهتزاز فقط' }).getAttribute('aria-pressed')).toBe('true');
  for (const [k, n] of ALERT_KIND_NAMES) expect(on(n)).toBe(String(saved.alerts[k]));
  for (const [v, n] of LOOK_NAMES) expect(screen.getByRole('button', { name: n }).getAttribute('aria-pressed')).toBe(String(v === 'night'));
  for (const id of ['pg-backup', 'st-phone', 'st-version', 'st-weather-credit']) expect(screen.getByTestId(id)).toBeTruthy();
  expect(JSON.stringify(store.get('settings.v1'))).toBe(before);
});
