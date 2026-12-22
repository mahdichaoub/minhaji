// @vitest-environment jsdom
// S34 (D-SET-1): inside the Android app «الإعدادات» shows what the phone allows, and opening it asks for nothing.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

const phone = vi.hoisted(() => ({
  state: 'on' as 'on' | 'late' | 'off',
  adhan: { fullScreen: true, exact: true, notifications: true, battery: true, voice: 'makkah', tone: 'nada', location: false as boolean | undefined },
  ask: vi.fn(), open: vi.fn((_k: string) => Promise.resolve()), voice: vi.fn((_v: string) => Promise.resolve()),
  play: vi.fn((_v: string) => Promise.resolve()), stop: vi.fn(() => Promise.resolve()), ended: null as ((s: string) => void) | null,
}));
vi.mock('../../src/native/reminders', async (orig) => ({
  ...(await orig<typeof import('../../src/native/reminders')>()),
  isPhoneApp: () => true,
  reminderState: () => Promise.resolve(phone.state),
  canAskNotifications: () => Promise.resolve(false),
  askNotifications: phone.ask, fixReminders: phone.ask,
}));
vi.mock('../../src/native/adhan', async (orig) => ({
  ...(await orig<typeof import('../../src/native/adhan')>()),
  adhanPhoneState: () => Promise.resolve(phone.adhan),
  openPhoneSetting: phone.open, setAdhanVoice: phone.voice,
  playAdhanVoice: phone.play, stopSound: phone.stop, onSoundEnded: (fn: (s: string) => void) => { phone.ended = fn; return () => { phone.ended = null; }; },
}));
import { SettingsScreen, type SettingsSection } from '../../src/screens/settings/SettingsScreen';
import { DEFAULT_SETTINGS, type Settings } from '../../src/storage/programme';
import { createStore, memoryBackend } from '../../src/storage/store';
import { BackProvider } from '../../src/ui';

beforeEach(() => { phone.state = 'on'; phone.adhan = { ...phone.adhan, location: false }; vi.clearAllMocks(); });
afterEach(cleanup);
const show = (section?: SettingsSection, settings: Settings = DEFAULT_SETTINGS) => render(
  <BackProvider browserHistory={false}>
    <SettingsScreen store={createStore(memoryBackend())} settings={settings} onSettings={() => ({ ok: true })} section={section}
      onAutoPlace={vi.fn()} onNavigate={vi.fn()} onBack={vi.fn()} />
  </BackProvider>,
);

describe('what the phone allows', () => {
  it('notifications off: the chip says so, the section explains and opens the phone\'s page on a tap only', async () => {
    show();
    await screen.findByTestId('pg-phone-battery');
    expect(screen.getByRole('button', { name: 'هاتفك' })).toBeTruthy();
    cleanup();
    phone.state = 'off';
    show('phone');
    expect(await screen.findByRole('button', { name: 'هاتفك، يحتاج انتباهك' })).toBeTruthy();
    const fix = await screen.findByRole('button', { name: 'فعّل التنبيهات' });
    expect(phone.ask).not.toHaveBeenCalled();
    expect(phone.open).not.toHaveBeenCalled();
    fireEvent.click(fix);
    await vi.waitFor(() => expect(phone.open).toHaveBeenCalledWith('notificationPage'));
  });

  it('the adhan voice is chosen on the phone', async () => {
    show('adhan');
    fireEvent.click(await screen.findByRole('button', { name: 'عاقب عزيز' }));
    expect(phone.voice).toHaveBeenCalledWith('aaqib');
  });

  it('each adhan voice can be heard before it is chosen; one at a time, and leaving stops it', async () => {
    show('adhan');
    fireEvent.click(await screen.findByRole('button', { name: 'اسمع عاقب عزيز' }));
    expect(phone.play).toHaveBeenCalledWith('aaqib');
    expect(phone.voice).not.toHaveBeenCalled();
    const stop = await screen.findByRole('button', { name: 'أوقف عاقب عزيز' });
    fireEvent.click(stop);
    expect(phone.stop).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'اسمع أذان مكة' }));
    await screen.findByRole('button', { name: 'أوقف أذان مكة' });
    act(() => phone.ended!('makkah'));
    expect(screen.getByRole('button', { name: 'اسمع أذان مكة' })).toBeTruthy();
    cleanup();
    expect(phone.stop).toHaveBeenCalledTimes(2);
  });

  it('a voice the phone cannot play says so', async () => {
    phone.play.mockRejectedValueOnce(new Error('no'));
    show('adhan');
    fireEvent.click(await screen.findByRole('button', { name: 'اسمع أذان مكة' }));
    expect((await screen.findByRole('alert')).textContent).toContain('لم يعمل الصوت');
    expect(screen.getByRole('button', { name: 'اسمع أذان مكة' })).toBeTruthy();
  });

  it('location: not allowed and not needed says so calmly; needed and blocked opens the app\'s page', async () => {
    show('place');
    expect((await screen.findByTestId('st-place-allowed')).textContent).toContain('لا حاجة إليه');
    expect(screen.queryByRole('button', { name: 'افتح إعدادات التطبيق' })).toBeNull();
    cleanup();
    show('place', { ...DEFAULT_SETTINGS, where: 'auto' });
    fireEvent.click(await screen.findByRole('button', { name: 'افتح إعدادات التطبيق' }));
    expect(phone.open).toHaveBeenCalledWith('appPage');
  });

  it('an app build that cannot tell the location permission shows no status', async () => {
    phone.adhan = { ...phone.adhan, location: undefined };
    show('place');
    await screen.findByTestId('st-hijri');
    await Promise.resolve();
    expect(screen.queryByTestId('st-place-allowed')).toBeNull();
  });
});
