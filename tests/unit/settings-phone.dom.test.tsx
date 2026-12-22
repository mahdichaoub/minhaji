// @vitest-environment jsdom
// S34 (D-SET-1): inside the Android app «الإعدادات» shows what the phone allows, and opening it asks for nothing.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';

const phone = vi.hoisted(() => ({
  state: 'on' as 'on' | 'late' | 'off',
  adhan: { fullScreen: true, exact: true, notifications: true, battery: true, voice: 'makkah', tone: 'nada', location: false as boolean | undefined },
  ask: vi.fn(), open: vi.fn((_k: string) => Promise.resolve()), voice: vi.fn((_v: string) => Promise.resolve()),
  play: vi.fn((_v: string) => Promise.resolve()), stop: vi.fn(() => Promise.resolve()),
  tone: vi.fn((_v: string) => Promise.resolve()), sound: vi.fn((_v: string): Promise<number | void> => Promise.resolve()), ended: null as ((s: string) => void) | null,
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
  playAdhanVoice: phone.play, stopSound: phone.stop, keepAlertTone: phone.tone, playReminderSound: phone.sound, onSoundEnded: (fn: (s: string) => void) => { phone.ended = fn; return () => { phone.ended = null; }; },
}));
import { SettingsScreen, type SettingsSection } from '../../src/screens/settings/SettingsScreen';
import { DEFAULT_SETTINGS, type Settings } from '../../src/storage/programme';
import { createStore, memoryBackend } from '../../src/storage/store';
import { BackProvider } from '../../src/ui';

beforeEach(() => { phone.state = 'on'; phone.adhan = { ...phone.adhan, location: false }; vi.clearAllMocks(); });
afterEach(cleanup);
const saved = vi.fn((_s: Settings) => ({ ok: true as const }));
const show = (section?: SettingsSection, settings: Settings = DEFAULT_SETTINGS) => render(
  <BackProvider browserHistory={false}>
    <SettingsScreen store={createStore(memoryBackend())} settings={settings} onSettings={saved} section={section}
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
    const fix = await screen.findByRole('button', { name: 'أصلح: الإشعارات' });
    expect(phone.ask).not.toHaveBeenCalled();
    expect(phone.open).not.toHaveBeenCalled();
    fireEvent.click(fix);
    await vi.waitFor(() => expect(phone.open).toHaveBeenCalledWith('notificationPage'));
  });

  it('the checklist: all ticked says ready; each thing missing is counted and its button opens its own page', async () => {
    show('phone');
    await vi.waitFor(() => expect(screen.getByTestId('st-phone-sum').textContent).toBe('هاتفك جاهز للأذان والتذكيرات.'));
    expect(within(screen.getByTestId('st-phone')).queryAllByRole('button')).toEqual([]);
    expect(within(screen.getByTestId('st-phone')).getAllByRole('img', { name: 'مفعّل' })).toHaveLength(4);
    cleanup();
    const good = phone.adhan;
    phone.adhan = { ...good, exact: false, fullScreen: false, battery: false, ...{ overlay: false, autostart: true } };
    show('phone');
    expect((await screen.findByTestId('st-phone-sum')).textContent).toContain('بقيت 4 أمور');
    for (const [name, page] of [['أصلح: في الدقيقة نفسها', 'exact'], ['أصلح: الأذان على شاشة القفل', 'fullScreen'], ['أصلح: البطارية بلا قيود', 'battery'],
      ['أصلح: التنبيه بملء الشاشة', 'overlay'], ['افتح: التشغيل التلقائي', 'autostart']] as const) {
      fireEvent.click(screen.getByRole('button', { name }));
      expect(phone.open).toHaveBeenLastCalledWith(page);
    }
    phone.adhan = good;
  });

  it('two tries: the adhan in a minute, and 3 reminders now', async () => {
    show('phone');
    const box = await screen.findByTestId('st-try');
    expect(within(box).getAllByRole('button').map((b) => b.textContent)).toEqual(['جرّب الأذان بعد دقيقة', 'جرّب 3 تذكيرات الآن']);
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
    fireEvent.click(screen.getByRole('button', { name: 'اسمع أذان مكة' }));
    await screen.findByRole('button', { name: 'أوقف أذان مكة' });
    cleanup();
    expect(phone.stop).toHaveBeenCalledTimes(2);
  });

  it('a voice the phone cannot play says so', async () => {
    phone.play.mockRejectedValueOnce(new Error('no'));
    show('adhan');
    fireEvent.click(await screen.findByRole('button', { name: 'اسمع أذان مكة' }));
    expect((await screen.findByRole('alert')).textContent).toContain('لم يعمل الآن');
    expect(screen.getByRole('button', { name: 'اسمع أذان مكة' })).toBeTruthy();
  });

  describe('one list for the reminders\' sound (D-EASY-7)', () => {
    const chosen = () => within(screen.getByTestId('st-sound')).getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.getAttribute('aria-label'));
    const list = () => screen.findByRole('button', { name: 'نسيم' });

    it.each([
      ['nasim', true, 'chime', 'نسيم'], ['ishraq', true, 'chime', 'إشراق'], ['nasim', true, 'phone', 'صوت الهاتف'], ['nasim', false, 'chime', 'اهتزاز فقط'],
    ] as const)('what was chosen before is what it shows: tone %s, sound %s, %s', async (tone, sound, kind, name) => {
      phone.adhan = { ...phone.adhan, tone };
      show('reminders', { ...DEFAULT_SETTINGS, rem: { ...DEFAULT_SETTINGS.rem, sound }, alerts: { ...DEFAULT_SETTINGS.alerts, tone: kind } });
      await list();
      await vi.waitFor(() => expect(chosen()).toEqual([name]));
      phone.adhan = { ...phone.adhan, tone: 'nada' };
    });

    it('a tone is kept on the phone, and the app is told to use its own sound', async () => {
      show('reminders', { ...DEFAULT_SETTINGS, rem: { ...DEFAULT_SETTINGS.rem, sound: false }, alerts: { ...DEFAULT_SETTINGS.alerts, tone: 'phone' } });
      fireEvent.click(await list());
      expect(phone.tone).toHaveBeenCalledWith('nasim');
      expect(saved.mock.calls[0]![0]).toMatchObject({ rem: { sound: true }, alerts: { tone: 'chime' } });
      expect(phone.sound).not.toHaveBeenCalled();
    });

    it('each can be tried without choosing it; the vibration ends by itself', async () => {
      show('reminders');
      await list();
      for (const [name, id] of [['ندى', 'nada'], ['نسيم', 'nasim'], ['إشراق', 'ishraq'], ['صوت الهاتف', 'phone']] as const) {
        fireEvent.click(screen.getByRole('button', { name: `اسمع ${name}` }));
        await screen.findByRole('button', { name: `أوقف ${name}` });
        expect(phone.sound).toHaveBeenLastCalledWith(id);
      }
      phone.sound.mockResolvedValueOnce(30);
      fireEvent.click(screen.getByRole('button', { name: 'جرّب اهتزاز فقط' }));
      await screen.findByRole('button', { name: 'أوقف اهتزاز فقط' });
      await screen.findByRole('button', { name: 'جرّب اهتزاز فقط' });
      expect(saved).not.toHaveBeenCalled();
      expect(phone.tone).not.toHaveBeenCalled();
    });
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

  it('D-WEATHER-1: with the location allowed, the line says that the area alone is sent, for the weather picture', async () => {
    phone.adhan = { ...phone.adhan, location: true };
    show('place');
    const line = (await screen.findByTestId('st-place-allowed')).textContent!;
    expect(line).toContain('تُرسل المنطقة فقط');
  });

  it('an app build that cannot tell the location permission shows no status', async () => {
    phone.adhan = { ...phone.adhan, location: undefined };
    show('place');
    await screen.findByTestId('st-hijri');
    await Promise.resolve();
    expect(screen.queryByTestId('st-place-allowed')).toBeNull();
  });
});
