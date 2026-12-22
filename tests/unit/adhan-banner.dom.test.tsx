// @vitest-environment jsdom
// S35 step 2 (D-EASY-2): the calm banner on Home when the adhan may not ring, and when it comes back after «لاحقاً».
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

const phone = vi.hoisted(() => ({ app: true, adhan: {} as Record<string, unknown> }));
vi.mock('../../src/native/reminders', async (orig) => ({
  ...(await orig<typeof import('../../src/native/reminders')>()),
  isPhoneApp: () => phone.app, reminderState: () => Promise.resolve('on'),
}));
vi.mock('../../src/native/adhan', async (orig) => ({
  ...(await orig<typeof import('../../src/native/adhan')>()),
  adhanPhoneState: () => Promise.resolve(phone.app ? phone.adhan : null),
}));
import { AdhanBanner } from '../../src/screens/alerts/AdhanBanner';
import { adhanTrouble, troubleAt, LATER_MS, showBanner } from '../../src/core/adhan';
import { DEFAULT_ADHAN } from '../../src/core/adhan';
import { ASK_KEY, loadAsk, saveAsk } from '../../src/storage/ask';
import { currentRecords, makeBackup, restoreRecords } from '../../src/storage/backup';
import { createStore, memoryBackend } from '../../src/storage/store';

const NOW = new Date(2026, 11, 22, 13, 0).getTime();
const OK = { fullScreen: true, exact: true, notifications: true, battery: true };
const DAY = 86400000;
beforeEach(() => { phone.app = true; phone.adhan = { ...OK }; });
afterEach(cleanup);
const flush = () => act(async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); });
async function show(store = createStore(memoryBackend()), rem = DEFAULT_ADHAN, now = NOW) {
  const fix = vi.fn();
  render(<AdhanBanner store={store} rem={rem} now={() => now} onFix={fix} />);
  await flush();
  return { store, fix };
}
const banner = () => screen.queryByTestId('adhan-banner');

describe('D-EASY-2: what may stop the adhan', () => {
  it('names the worst first: notifications off, then the lock screen, then the battery', () => {
    expect(adhanTrouble(OK)).toBeNull();
    expect(adhanTrouble({ ...OK, battery: false })).toBe('battery');
    expect(adhanTrouble({ ...OK, battery: false, fullScreen: false })).toBe('lock');
    expect(adhanTrouble({ ...OK, battery: false, fullScreen: false, notifications: false })).toBe('off');
  });

  it('knows when an adhan was blocked or missed', () => {
    expect(troubleAt({ ...OK, last: 'played', lastAt: NOW - 1000 }, NOW)).toBe(0);
    expect(troubleAt({ ...OK, last: 'blocked', lastAt: NOW - 1000 }, NOW)).toBe(NOW - 1000);
    expect(troubleAt({ ...OK, last: 'silent', lastAt: NOW - 1000 }, NOW), 'the phone was on silent: the person\'s own choice').toBe(0);
    // the phone still holds an adhan whose time has passed, and nothing rang since: it was missed
    expect(troubleAt({ ...OK, nextAt: NOW - 3600000, last: 'played', lastAt: NOW - 5 * 3600000 }, NOW)).toBe(NOW - 3600000);
    expect(troubleAt({ ...OK, nextAt: NOW - 3600000, last: 'played', lastAt: NOW - 3599000 }, NOW)).toBe(0);
    expect(troubleAt({ ...OK, nextAt: NOW + 3600000 }, NOW)).toBe(0);
  });

  it('after «لاحقاً» it waits 3 days, unless an adhan was blocked or missed since', () => {
    expect(showBanner(undefined, 0, NOW)).toBe(true);
    expect(showBanner(NOW - DAY, 0, NOW)).toBe(false);
    expect(showBanner(NOW - LATER_MS, 0, NOW)).toBe(true);
    expect(LATER_MS).toBe(3 * DAY);
    expect(showBanner(NOW - DAY, NOW - 1000, NOW)).toBe(true);
    expect(showBanner(NOW - DAY, NOW - 2 * DAY, NOW)).toBe(false);
    expect(showBanner(NOW + DAY, 0, NOW), 'the phone\'s clock went back').toBe(true);
  });
});

describe('D-EASY-2: the banner', () => {
  it('does not show when all is well, in a browser, or when every bell is off', async () => {
    await show();
    expect(banner()).toBeNull();
    cleanup();
    phone.adhan = { ...OK, notifications: false };
    await show(undefined, { ...DEFAULT_ADHAN, adhan: false });
    expect(banner()).toBeNull();
    cleanup();
    phone.app = false;
    await show();
    expect(banner()).toBeNull();
  });

  it('says what is wrong and «أصلحها» opens the phone\'s card', async () => {
    phone.adhan = { ...OK, battery: false };
    const { fix } = await show();
    expect(banner()!.textContent).toContain('البطارية');
    fireEvent.click(screen.getByRole('button', { name: 'أصلحها' }));
    expect(fix).toHaveBeenCalledOnce();
  });

  it('«لاحقاً» hides it and is kept; a missed adhan brings it back and it stays until the next «لاحقاً»', async () => {
    phone.adhan = { ...OK, battery: false };
    const { store } = await show();
    fireEvent.click(screen.getByRole('button', { name: 'لاحقاً' }));
    expect(banner()).toBeNull();
    expect(loadAsk(store).later).toBe(NOW);
    cleanup();
    await show(store, DEFAULT_ADHAN, NOW + DAY);
    expect(banner()).toBeNull();
    cleanup();
    phone.adhan = { ...OK, battery: false, nextAt: NOW + 3600000 };
    await show(store, DEFAULT_ADHAN, NOW + DAY);
    expect(banner()).toBeTruthy();
    cleanup();
    // the app has set a new plan since, so the phone no longer shows the miss: the banner still stands
    phone.adhan = { ...OK, battery: false, nextAt: NOW + 2 * DAY };
    await show(store, DEFAULT_ADHAN, NOW + DAY + 60000);
    expect(banner()).toBeTruthy();
  });
});

describe('ask.v1 belongs to this phone', () => {
  it('a broken record is an empty one', () => {
    const s = createStore(memoryBackend());
    s.set(ASK_KEY, { later: 'x', notify: 3 });
    expect(loadAsk(s)).toEqual({});
  });
  it('is not in a backup, and a restore leaves it as it is', () => {
    const s = createStore(memoryBackend());
    saveAsk(s, { later: NOW });
    s.set('prog.v1', { hidden: [] });
    expect(Object.keys(currentRecords(s))).toEqual(['prog.v1']);
    expect(JSON.stringify(makeBackup(s, new Date(NOW)))).not.toContain(ASK_KEY);
    restoreRecords(s, { 'prog.v1': { hidden: ['a'] } }, new Date(NOW));
    expect(loadAsk(s)).toEqual({ later: NOW });
  });
});
