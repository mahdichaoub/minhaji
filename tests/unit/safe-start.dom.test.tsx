// @vitest-environment jsdom
// S36, D-SAFE-1: starting the app never hides saved progress, and never writes over the phone's safe copy unread.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';

let native = false;
vi.mock('../../src/native/reminders', async (real) => ({ ...(await real<object>()), isPhoneApp: () => native }));

const { App } = await import('../../src/App');
const { dayAndPeriod } = await import('../../src/core/day');
const { copyOf, mergeCopy, readCopy } = await import('../../src/storage/keep');
const { keptBackend, restoreFromPhone, installDailyBackup, KEEP_WAIT_MS, RESTORE_WAIT_MS } = await import('../../src/native/keep');
const { createStore, memoryBackend, refusedBackend } = await import('../../src/storage/store');
const { loadMarks, saveMarks } = await import('../../src/storage/day-marks');

const today = () => dayAndPeriod(new Date(), 'marrakech', {}).day;
const fajr = () => within(screen.getByTestId('pr-fajr')).getByRole('button', { name: /^صلاة/, hidden: true });
const full = () => vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); localStorage.clear(); native = false; });

describe('D-SAFE-1 opening the app', () => {
  it('with the phone\'s storage full, still shows what was saved', () => {
    saveMarks(createStore(localStorage), today(), { ff: true });
    full();
    render(<App />);
    expect(fajr().getAttribute('aria-pressed')).toBe('true');
  });

  it('with the phone\'s storage full, a tick says it was not saved', () => {
    full();
    render(<App />);
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(fajr());
    expect(screen.getByText('لم يُحفظ آخر تغيير. تأكّد من مساحة الهاتف.')).toBeTruthy();
  });

  it('with the phone\'s storage full, a prayer\'s bell says it was not saved', () => {
    full();
    render(<App />);
    fireEvent.click(within(screen.getByTestId('pr-fajr')).getByRole('button', { name: /^تنبيه أذان/, hidden: true }));
    expect(screen.getByText('لم يُحفظ آخر تغيير. تأكّد من مساحة الهاتف.')).toBeTruthy();
  });

  it('with no storage at all, works and says each change was not saved', () => {
    vi.stubGlobal('localStorage', null);
    render(<App />);
    fireEvent.click(fajr());
    expect(fajr().getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('لم يُحفظ آخر تغيير. تأكّد من مساحة الهاتف.')).toBeTruthy();
    vi.unstubAllGlobals();
  });

  it('a refused storage keeps the change while the app is open, and reports it', () => {
    const store = createStore(refusedBackend());
    expect(store.set('a', 1).ok).toBe(false);
    expect(store.get('a')).toBe(1);
    expect(store.keys()).toEqual(['a']);
  });
});

describe('D-SAFE-1 the phone\'s safe copy when the phone answers late', () => {
  const DAY = new Date(2026, 11, 19, 12, 0);
  const old = () => {
    const b = memoryBackend(), s = createStore(b, () => DAY);
    s.set('settings.v1', { city: 'agadir' });
    saveMarks(s, DAY, { ff: true, zf: true });
    return copyOf(b, DAY);
  };
  function latePlugin() {
    let answer!: (r: { text?: string }) => void, refuse!: (e: Error) => void;
    const loading = new Promise<{ text?: string }>((ok, no) => { answer = ok; refuse = no; });
    return { answer, refuse, load: vi.fn(() => loading), save: vi.fn(async (_: { text: string }) => undefined), backup: vi.fn(async (_: { name: string; text: string; keep: number }) => ({ saved: true })) };
  }
  beforeEach(() => { native = true; vi.useFakeTimers(); vi.setSystemTime(DAY); });

  async function startLate() {
    const plugin = latePlugin(), inner = memoryBackend(), reload = vi.fn();
    const start = restoreFromPhone(inner, plugin, reload);
    await vi.advanceTimersByTimeAsync(RESTORE_WAIT_MS);
    expect(await start).toBe(0);
    const store = createStore(keptBackend(inner, plugin), () => DAY);
    const stop = installDailyBackup(store, plugin);
    store.set('settings.v1', { alerts: { hour: false } });
    saveMarks(store, DAY, { af: true });
    await vi.advanceTimersByTimeAsync(KEEP_WAIT_MS * 3);
    return { plugin, inner, reload, store, stop };
  }

  it('is not written over before it was read, then everything comes back with the new ticks', async () => {
    const { plugin, inner, reload, store, stop } = await startLate();
    document.dispatchEvent(new Event('visibilitychange'));
    expect(plugin.save).not.toHaveBeenCalled();
    expect(plugin.backup).not.toHaveBeenCalled();
    plugin.answer({ text: JSON.stringify(old()) });
    await vi.advanceTimersByTimeAsync(KEEP_WAIT_MS);
    expect(loadMarks(store, DAY)).toEqual({ ff: true, zf: true, af: true });
    expect(store.get('settings.v1')).toEqual({ city: 'agadir' });
    expect(reload).toHaveBeenCalledTimes(1);
    expect(readCopy(plugin.save.mock.calls.at(-1)![0].text)!.items).toEqual(copyOf(inner, DAY).items);
    stop();
  });

  it('a late answer with no copy lets saving go on, with no restart', async () => {
    const { plugin, reload, stop } = await startLate();
    plugin.answer({});
    await vi.advanceTimersByTimeAsync(KEEP_WAIT_MS);
    expect(plugin.save).toHaveBeenCalled();
    expect(plugin.backup).toHaveBeenCalledTimes(1);
    expect(reload).not.toHaveBeenCalled();
    stop();
  });

  it('a late error lets saving go on too', async () => {
    const { plugin, reload, stop } = await startLate();
    plugin.refuse(new Error('no'));
    await vi.advanceTimersByTimeAsync(KEEP_WAIT_MS);
    expect(plugin.save).toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
    stop();
  });

  it('an app closed before the copy was read brings it back at the next opening', async () => {
    const { inner, stop } = await startLate();
    stop();
    const next = latePlugin(), reload = vi.fn();
    next.answer({ text: JSON.stringify(old()) });
    const start = restoreFromPhone(inner, next, reload);
    await vi.advanceTimersByTimeAsync(0);
    expect(await start).toBe(2);
    expect(loadMarks(createStore(inner), DAY)).toEqual({ ff: true, zf: true, af: true });
    expect(reload).not.toHaveBeenCalled();
    // once read, the next opening does not ask again
    const third = latePlugin();
    expect(await restoreFromPhone(inner, third, reload)).toBe(0);
    expect(third.load).not.toHaveBeenCalled();
  });

  it('does not wait for the copy when nothing was lost', async () => {
    const plugin = latePlugin(), b = memoryBackend();
    saveMarks(createStore(b), DAY, { ff: true });
    expect(await restoreFromPhone(b, plugin)).toBe(0);
    expect(plugin.load).not.toHaveBeenCalled();
  });

  it('a damaged day record never stops the merge', () => {
    const b = memoryBackend(), c = old();
    b.setItem('manhaji.day.2026-12-19', '{broken');
    expect(mergeCopy(b, c)).toBe(2);
    expect(loadMarks(createStore(b), DAY)).toEqual({ ff: true, zf: true });
  });
});
