// @vitest-environment jsdom
// S35 step 3 (D-EASY-3): a short sheet says why, then Android asks. Nothing asks by itself, and the location question
// always comes first.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

const phone = vi.hoisted(() => ({ perm: 'prompt', answer: 'granted', request: vi.fn(), schedule: vi.fn() }));
vi.mock('@capacitor/core', async (orig) => ({
  ...(await orig<typeof import('@capacitor/core')>()),
  Capacitor: { isNativePlatform: () => true },
  registerPlugin: (name: string) => new Proxy({}, { get: (_t, k) => (k === 'then' ? undefined : (o: unknown) => {
    if (name === 'Adhan' && k === 'schedule') { phone.schedule(o); return Promise.resolve({ count: 1 }); }
    if (name === 'Adhan' && k === 'state') return Promise.resolve({ fullScreen: true, exact: true, notifications: phone.perm === 'granted', battery: true });
    return Promise.resolve({ remove() {} });
  }) }),
}));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: {
  checkPermissions: async () => ({ display: phone.perm }),
  requestPermissions: async () => { phone.request(); phone.perm = phone.answer; return { display: phone.perm }; },
  checkExactNotificationSetting: async () => ({ exact_alarm: 'granted' }),
  getPending: async () => ({ notifications: [] }), cancel: async () => {}, schedule: async () => {},
} }));
import { App } from '../../src/App';
import { loadAsk } from '../../src/storage/ask';
import { DEFAULT_SETTINGS, saveSettings } from '../../src/storage/programme';
import { createStore, memoryBackend, type Backend } from '../../src/storage/store';

beforeEach(() => { Object.assign(phone, { perm: 'prompt', answer: 'granted' }); vi.clearAllMocks(); });
afterEach(cleanup);
const wait = (ms = 60) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
async function open(where: 'ask' | 'city' = 'city', b: Backend = memoryBackend()) {
  const store = createStore(b);
  if (!store.get('settings.v1')) saveSettings(store, { ...DEFAULT_SETTINGS, where });
  render(<App backend={b} />);
  await wait();
  return { store, b };
}
const sheet = () => screen.queryByTestId('notify-ask');
const tap = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('D-EASY-3: before Android asks', () => {
  it('waits for the location question, then opens; Android asks only on the tap', async () => {
    await open('ask');
    expect(screen.getByTestId('place-ask')).toBeTruthy();
    expect(sheet()).toBeNull();
    tap('إغلاق');
    await wait();
    expect(sheet()).toBeTruthy();
    expect(screen.getByRole('dialog', { name: 'ليصلك الأذان في وقته' })).toBeTruthy();
    await wait(1700); // the plan is handed to the phone meanwhile, and still nothing is asked
    expect(phone.schedule).toHaveBeenCalled();
    expect(phone.request).not.toHaveBeenCalled();
    tap('فعّل الأذان والتنبيهات');
    await wait(100); await wait(500);
    expect(phone.request).toHaveBeenCalledOnce();
    expect(sheet()).toBeNull();
    expect(screen.queryByTestId('adhan-banner')).toBeNull();
  });

  it('comes once: «لاحقاً» asks nothing, and the banner takes over after 3 days', async () => {
    const { store, b } = await open();
    expect(screen.queryByTestId('adhan-banner'), 'the sheet is enough').toBeNull();
    tap('لاحقاً');
    await wait(500);
    expect(phone.request).not.toHaveBeenCalled();
    expect(loadAsk(store).notify).toBe(true);
    expect(screen.queryByTestId('adhan-banner')).toBeNull();
    cleanup();
    await open('city', b);
    expect(sheet()).toBeNull();
    cleanup();
    store.set('ask.v1', { notify: true, later: Date.now() - 4 * 86400000 });
    await open('city', b);
    expect(screen.getByTestId('adhan-banner').dataset.why).toBe('off');
  });

  it('someone who says no to Android is left alone for 3 days', async () => {
    phone.answer = 'denied';
    const { store } = await open();
    tap('فعّل الأذان والتنبيهات');
    await wait(500);
    expect(loadAsk(store).later).toBeGreaterThan(Date.now() - 5000);
    expect(screen.queryByTestId('adhan-banner')).toBeNull();
  });

  it('never opens when Android has already an answer', async () => {
    phone.perm = 'granted';
    await open();
    expect(sheet()).toBeNull();
    cleanup();
    phone.perm = 'denied';
    await open();
    expect(sheet()).toBeNull();
    expect(screen.getByTestId('adhan-banner').dataset.why).toBe('off');
  });
});
