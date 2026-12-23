// @vitest-environment jsdom
// D-ADHKAR-START-1: in the app, the "time for adhkar" pop-up has «اقرأ الأذكار», which opens that list; «لاحقاً» closes
// it. «حان وقت الأذكار» has its switch on «أنواع التنبيهات», on at first.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import { periods, reminderWords as RW } from '../../src/content';
import { prayerTimes } from '../../src/core/prayer-times';
import { AlertToast } from '../../src/screens/alerts/AlertToast';
import { SettingsScreen } from '../../src/screens/settings/SettingsScreen';
import { DEFAULT_SETTINGS, saveSettings, type Settings } from '../../src/storage/programme';
import { createStore, memoryBackend } from '../../src/storage/store';
import { BackProvider } from '../../src/ui';

afterEach(cleanup);
const T = prayerTimes(new Date(2026, 11, 15), 'marrakech');
const plus = (d: Date, min: number) => new Date(d.getTime() + min * 60000);
const wrap = (n: ReactNode) => render(<BackProvider browserHistory={false}>{n}</BackProvider>);

describe('D-ADHKAR-START-1 in the app', () => {
  it('20 min after Fajr: «حان وقت أذكار الصباح»; «اقرأ الأذكار» opens the morning list', () => {
    const open = vi.fn();
    wrap(<AlertToast store={createStore(memoryBackend())} city="marrakech" offsets={{}} hijriOffset={0}
      schedule={periods} now={plus(T.fajr, 20)} since={plus(T.fajr, 19).getTime()} onOpen={open} />);
    const toast = screen.getByTestId('alert-toast');
    expect(toast.textContent).toContain(RW.start_title.replace('{name}', RW.start_morning));
    fireEvent.click(within(toast).getByRole('button', { name: RW.start_button }));
    expect(open).toHaveBeenCalledWith('today:fajr:adhk_m.0');
    expect(screen.queryByTestId('alert-toast')).toBeNull();
  });

  it('«لاحقاً» closes it without opening anything', () => {
    const open = vi.fn();
    wrap(<AlertToast store={createStore(memoryBackend())} city="marrakech" offsets={{}} hijriOffset={0}
      schedule={periods} now={plus(T.asr, 30)} since={plus(T.asr, 29).getTime()} onOpen={open} />);
    fireEvent.click(within(screen.getByTestId('alert-toast')).getByRole('button', { name: RW.later_button }));
    expect(open).not.toHaveBeenCalled();
    expect(screen.queryByTestId('alert-toast')).toBeNull();
  });

  it('with the switch off, no pop-up', () => {
    const store = createStore(memoryBackend());
    saveSettings(store, { ...DEFAULT_SETTINGS, alerts: { ...DEFAULT_SETTINGS.alerts, start: false } });
    wrap(<AlertToast store={store} city="marrakech" offsets={{}} hijriOffset={0}
      schedule={periods} now={plus(T.fajr, 20)} since={plus(T.fajr, 19).getTime()} onOpen={vi.fn()} />);
    expect(screen.queryByTestId('alert-toast')).toBeNull();
  });

  it('«حان وقت الأذكار» on «الإعدادات»: on at first, a tap turns it off and saves it', () => {
    const saved: Settings[] = [];
    function Host() {
      const [s, setS] = useState<Settings>(DEFAULT_SETTINGS);
      return (
        <SettingsScreen store={createStore(memoryBackend())} settings={s} onSettings={(x) => { saved.push(x); setS(x); return { ok: true }; }} onAutoPlace={vi.fn()}
          now={new Date(2026, 11, 15, 14, 30)} onNavigate={vi.fn()} onBack={vi.fn()} />
      );
    }
    wrap(<Host />);
    const sw = within(screen.getByTestId('st-kinds')).getByRole('switch', { name: 'حان وقت الأذكار', hidden: true });
    expect(sw.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(sw);
    expect(saved.at(-1)!.alerts).toMatchObject({ start: false, left: true });
  });
});
