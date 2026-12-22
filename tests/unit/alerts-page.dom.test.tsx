// @vitest-environment jsdom
// D-ALERTS-1: «أنواع التنبيهات» switches and the reminders' sound on «الصلاة والتنبيهات» are saved.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { Programme } from '../../src/screens/programme/Programme';
import { BackProvider } from '../../src/ui';
import { createStore, memoryBackend } from '../../src/storage/store';
import { DEFAULT_SETTINGS, type Settings } from '../../src/storage/programme';

afterEach(cleanup);
function show() {
  const saved: Settings[] = [];
  function Host() {
    const [s, setS] = useState<Settings>(DEFAULT_SETTINGS);
    return (
      <Programme store={createStore(memoryBackend())} settings={s} onSettings={(x) => { saved.push(x); setS(x); }} tab="salat"
        now={new Date(2026, 11, 15, 14, 30)} onNavigate={vi.fn()} onBack={vi.fn()} />
    );
  }
  render(<BackProvider browserHistory={false}><Host /></BackProvider>);
  return saved;
}

describe('D-ALERTS-1: «التنبيهات» on «الصلاة والتنبيهات»', () => {
  it('each alert has its switch, on at first; a tap turns it off and saves it', () => {
    const saved = show();
    const card = screen.getByTestId('pg-alert-kinds');
    for (const name of ['لم تسجّل الصلاة', 'الأذكار والورد', 'أعمالك في وقتها', 'ذكر الساعة', 'ليلة الجمعة والصيام', 'لا تذكيرات ليلاً']) {
      expect(within(card).getByRole('switch', { name, hidden: true }).getAttribute('aria-checked')).toBe('true');
    }
    fireEvent.click(within(card).getByRole('switch', { name: 'ذكر الساعة', hidden: true }));
    expect(saved.at(-1)!.alerts).toMatchObject({ hour: false, ends: true });
    fireEvent.click(within(card).getByRole('switch', { name: 'لا تذكيرات ليلاً', hidden: true }));
    expect(saved.at(-1)!.alerts).toMatchObject({ hour: false, quiet: false });
  });

  it('the reminders\' sound: the app chime at first, the phone\'s sound by a tap; with the sound off, no choice (vibrate only)', () => {
    const saved = show();
    const card = screen.getByTestId('pg-alerts');
    expect(within(card).getByRole('button', { name: 'نغمة منهاجي', hidden: true }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(within(card).getByRole('button', { name: 'صوت الهاتف', hidden: true }));
    expect(saved.at(-1)!.alerts.tone).toBe('phone');
    fireEvent.click(within(card).getByRole('switch', { name: 'صوت التنبيه', hidden: true }));
    expect(within(card).queryByTestId('pg-alert-tone')).toBeNull();
    expect(card.textContent).toContain('بالاهتزاز فقط');
  });
});

describe('D-ALERTS-1: the in-app pop-up follows «التنبيهات» too', () => {
  it('«لم تسجّل الصلاة» off: no pop-up half an hour before Asr ends; on: it comes', async () => {
    const { AlertToast } = await import('../../src/screens/alerts/AlertToast');
    const { saveSettings } = await import('../../src/storage/programme');
    const { periods } = await import('../../src/content');
    const { prayerTimes } = await import('../../src/core/prayer-times');
    const T = prayerTimes(new Date(2026, 11, 15), 'marrakech');
    const at = new Date(T.maghrib.getTime() - 29 * 60000), since = T.maghrib.getTime() - 31 * 60000;
    const store = createStore(memoryBackend());
    saveSettings(store, { ...DEFAULT_SETTINGS, alerts: { ...DEFAULT_SETTINGS.alerts, ends: false } });
    render(<BackProvider browserHistory={false}><AlertToast store={store} city="marrakech" offsets={{}} hijriOffset={0} schedule={periods} now={at} since={since} /></BackProvider>);
    expect(screen.queryByTestId('alert-toast')).toBeNull();
    cleanup();
    render(<BackProvider browserHistory={false}><AlertToast store={createStore(memoryBackend())} city="marrakech" offsets={{}} hijriOffset={0} schedule={periods} now={at} since={since} /></BackProvider>);
    expect(screen.getByTestId('alert-toast').textContent).toContain('لم تسجّل صلاة العصر');
  });
});
