// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';

const native = vi.hoisted(() => ({
  launch: null as null | { prayer: string; at: number },
  listeners: {} as Record<string, (d: { prayer: string; at: number }) => void>,
  stop: vi.fn(() => Promise.resolve()),
}));
vi.mock('../../src/native/adhan', () => ({
  adhanLaunch: () => Promise.resolve(native.launch),
  onAdhan: (e: string, fn: (d: { prayer: string; at: number }) => void) => { native.listeners[e] = fn; return () => { delete native.listeners[e]; }; },
  stopAdhan: native.stop,
}));

import { AdhanScreen, useAdhanNow } from '../../src/screens/adhan/AdhanScreen';
import { BackProvider } from '../../src/ui';

afterEach(() => { cleanup(); native.launch = null; native.listeners = {}; native.stop.mockClear(); });

const FAJR = new Date(2026, 11, 16, 6, 41).getTime();

describe('D-ADHAN-1: the adhan page', () => {
  it('names the prayer, its time and the place, with one big «إيقاف» button', () => {
    const close = vi.fn();
    render(<BackProvider browserHistory={false}><AdhanScreen now={{ prayer: 'fajr', at: FAJR }} city="casablanca" onClose={close} /></BackProvider>);
    const page = screen.getByTestId('adhan-page');
    expect(page.getAttribute('role')).toBe('dialog');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('حان الآن أذان الفجر');
    expect(screen.getByTestId('adhan-time').textContent).toBe('06:41');
    expect(page.textContent).toContain("الدار البيضاء");
    fireEvent.click(screen.getByRole('button', { name: 'إيقاف' }));
    expect(native.stop).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('opens on the adhan that opened the app, and on one that starts while it is open; closes when it ends', async () => {
    native.launch = { prayer: 'maghrib', at: FAJR };
    const { result } = renderHook(() => useAdhanNow());
    await act(async () => { await Promise.resolve(); });
    expect(result.current[0]).toEqual({ prayer: 'maghrib', at: FAJR });
    act(() => { native.listeners.adhanEnded!({ prayer: 'maghrib', at: FAJR }); });
    expect(result.current[0]).toBeNull();
    act(() => { native.listeners.adhanStarted!({ prayer: 'isha', at: FAJR + 1 }); });
    expect(result.current[0]).toEqual({ prayer: 'isha', at: FAJR + 1 });
    act(() => { native.listeners.adhanStarted!({ prayer: 'nonsense', at: 0 }); });
    expect(result.current[0]?.prayer).toBe('isha');
    act(() => { result.current[1](); });
    expect(result.current[0]).toBeNull();
  });
});

describe('D-ADHAN-1: the adhan rings as the adhan, the rest stay reminders', async () => {
  const { splitAdhan } = await vi.importActual<typeof import('../../src/native/adhan')>('../../src/native/adhan');
  const { planReminders } = await import('../../src/core/reminders');
  it('marks each prayer\'s adhan in the plan and hands only those to the adhan alarm', () => {
    const list = planReminders({
      now: new Date(2026, 11, 16, 12, 0), city: 'casablanca', offsets: {}, hijriOffset: 0, own: [],
      unitsOn: () => [], marksOn: () => ({}) as never, days: 0,
      adhan: (p) => p !== 'asr',
    });
    const { alarms, rest } = splitAdhan(list);
    expect(alarms.map((a) => a.prayer)).toEqual(['dhuhr', 'maghrib', 'isha']);
    expect(alarms.every((a) => a.title.startsWith('حان الآن أذان'))).toBe(true);
    expect(rest.some((r) => r.prayer)).toBe(false);
    expect(alarms.length + rest.length).toBe(list.length);
  });
});
