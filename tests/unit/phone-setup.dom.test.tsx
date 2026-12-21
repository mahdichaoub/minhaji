// @vitest-environment jsdom
// D-REMIND-1: «التنبيهات على الهاتف» checks the adhan's phone switches (lock screen, battery) and «جرّب الأذان» sets one
// adhan a minute later and one reminder after it; the sheet at open asks only when the adhan cannot ring.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ALERT_GAP_MS, FIRST_ALERT_MS, PhoneRemindersCard, PhoneSetupAsk, TEST_ADHAN_MS, TEST_REMINDER_MS } from '../../src/screens/alerts/PhoneRemindersCard';
import { alertWords, reminderWords } from '../../src/content';
import { BackProvider } from '../../src/ui';

const phone = { app: true, state: 'on' as 'on' | 'late' | 'off', fullScreen: false, battery: false, ask: true, autostart: false, next: 0, voice: 'makkah', tone: 'nada', nativeFails: false };
const open = vi.fn(async (_k: string) => {});
const tAdhan = vi.fn(async (_o: unknown) => true);
const ring = vi.fn(async (_o: unknown) => {});
const voice = vi.fn(async (v: string) => { phone.voice = v; });
const tone = vi.fn(async (v: string) => { phone.tone = v; });
const tRem = vi.fn(async (_at: number, _t: string, _b: string) => {});
const fix = vi.fn(async (_s: string) => {});
const tNative = vi.fn(async (l: { at: number; title: string; body: string }[], _c: string) => (phone.nativeFails ? Promise.reject(new Error('no')) : l.length));
const tAlerts = vi.fn(async (_l: { at: number; title: string; body: string }[], _c?: string) => phone.state !== 'off');
vi.mock('../../src/native/reminders', () => ({
  isPhoneApp: () => phone.app,
  reminderState: async () => (phone.app ? phone.state : 'no-app'),
  fixReminders: (s: string) => fix(s),
  canAskNotifications: async () => phone.ask,
  testReminder: (at: number, t: string, b: string) => tRem(at, t, b),
  testAlerts: (l: { at: number; title: string; body: string }[], c?: string) => tAlerts(l, c),
  askNotifications: async () => phone.state !== 'off',
}));
vi.mock('../../src/native/adhan', () => ({
  adhanPhoneState: async () => (phone.app ? { exact: phone.state === 'on', notifications: phone.state !== 'off', fullScreen: phone.fullScreen, battery: phone.battery, autostart: phone.autostart, nextAt: phone.next, nextPrayer: 'asr', voice: phone.voice, tone: phone.tone } : null),
  openPhoneSetting: (k: string) => open(k),
  testAdhan: (o: unknown) => tAdhan(o),
  ringAdhanNow: (o: unknown) => ring(o),
  setAdhanVoice: (v: string) => voice(v),
  setAlertTone: (v: string) => tone(v),
  testAlertAlarms: (l: { at: number; title: string; body: string }[], c: string) => tNative(l, c),
}));

afterEach(() => {
  cleanup(); vi.clearAllMocks();
  Object.assign(phone, { app: true, state: 'on', fullScreen: false, battery: false, ask: true, autostart: false, next: 0, voice: 'makkah', tone: 'nada', nativeFails: false });
});
const flush = () => act(async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); });
const wrap = (el: React.ReactNode) => render(<BackProvider browserHistory={false}>{el}</BackProvider>);

describe('D-REMIND-1: phone switches and «جرّب الأذان»', () => {
  it('shows the lock-screen and battery switches, each with a button that opens its phone setting', async () => {
    wrap(<PhoneRemindersCard />);
    await flush();
    expect(screen.getByTestId('pg-phone-lock').dataset.ok).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'اسمح بالأذان على الشاشة' }));
    fireEvent.click(screen.getByRole('button', { name: 'افتح إعدادات البطارية' }));
    expect(open).toHaveBeenCalledWith('fullScreen');
    expect(open).toHaveBeenCalledWith('battery');
  });

  it('a switch already on shows a tick and no button', async () => {
    phone.fullScreen = true; phone.battery = true;
    wrap(<PhoneRemindersCard />);
    await flush();
    expect(screen.getByTestId('pg-phone-battery').dataset.ok).toBe('true');
    expect(screen.queryByRole('button', { name: 'افتح إعدادات البطارية' })).toBeNull();
    expect(screen.getAllByLabelText('مفعّل')).toHaveLength(2);
  });

  it('notifications off and the phone no longer asks: opens the app\'s notification page', async () => {
    phone.state = 'off'; phone.ask = false;
    wrap(<PhoneRemindersCard />);
    await flush();
    fireEvent.click(screen.getByRole('button', { name: 'فعّل التنبيهات' }));
    await flush();
    expect(open).toHaveBeenCalledWith('notificationPage');
    expect(fix).not.toHaveBeenCalled();
  });

  it('«جرّب الأذان» sets the adhan in a minute and a reminder after it, then says what to do', async () => {
    wrap(<PhoneRemindersCard prayer="asr" now={() => 1_000_000} />);
    await flush();
    fireEvent.click(screen.getByTestId('pg-phone-test'));
    await flush();
    expect(tAdhan).toHaveBeenCalledWith({ at: 1_000_000 + TEST_ADHAN_MS, prayer: 'asr', title: reminderWords.test_title, body: reminderWords.test_body });
    expect(tRem).toHaveBeenCalledWith(1_000_000 + TEST_REMINDER_MS, reminderWords.test_title, reminderWords.test_body);
    expect(screen.getByTestId('pg-phone-tested').textContent).toContain('بعد دقيقة');
  });

  it('the sheet at open asks when the adhan cannot ring at its minute, and «لاحقاً» closes it', async () => {
    phone.state = 'late';
    wrap(<PhoneSetupAsk wanted />);
    await flush();
    expect(screen.getByTestId('phone-setup-ask')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'لاحقاً' }));
    await act(async () => { await new Promise((r) => setTimeout(r, 400)); });
    expect(screen.queryByTestId('phone-setup-ask')).toBeNull();
  });

  it('the sheet does not ask when all is set, when every bell is off, or while another question is open', async () => {
    phone.battery = true;
    wrap(<PhoneSetupAsk wanted />);
    await flush();
    expect(screen.queryByTestId('phone-setup-ask')).toBeNull();
    cleanup();
    phone.state = 'off';
    wrap(<PhoneSetupAsk wanted={false} />);
    await flush();
    expect(screen.queryByTestId('phone-setup-ask')).toBeNull();
    cleanup();
    wrap(<PhoneSetupAsk wanted blocked />);
    await flush();
    expect(screen.queryByTestId('phone-setup-ask')).toBeNull();
  });

  it('D-REMIND-2: battery saving still on asks at open, even when reminders come on the minute', async () => {
    wrap(<PhoneSetupAsk wanted />);
    await flush();
    expect(screen.getByTestId('phone-setup-ask')).toBeTruthy();
  });

  it('D-REMIND-2: on a phone maker with its own autostart page, a row opens it; elsewhere there is no row', async () => {
    wrap(<PhoneRemindersCard />);
    await flush();
    expect(screen.queryByTestId('pg-phone-autostart')).toBeNull();
    cleanup();
    phone.autostart = true;
    wrap(<PhoneRemindersCard />);
    await flush();
    fireEvent.click(screen.getByRole('button', { name: 'افتح التشغيل التلقائي' }));
    expect(open).toHaveBeenCalledWith('autostart');
  });

  it('D-REMIND-3: the card shows the next adhan the phone holds', async () => {
    phone.next = new Date(2026, 11, 20, 15, 42).getTime();
    wrap(<PhoneRemindersCard now={() => new Date(2026, 11, 20, 13, 0).getTime()} />);
    await flush();
    expect(screen.getByTestId('pg-phone-next').textContent).toBe('الأذان القادم: العصر، اليوم الساعة 15:42');
  });

  it('D-REMIND-4: «اسمع الأذان الآن» rings the adhan at once and says so at once', async () => {
    wrap(<PhoneRemindersCard prayer="asr" />);
    await flush();
    fireEvent.click(screen.getByRole('button', { name: 'اسمع الأذان الآن' }));
    expect(screen.getByTestId('pg-phone-tested').textContent).toContain('جارٍ تشغيل الأذان');
    await flush();
    expect(ring).toHaveBeenCalledWith({ prayer: 'asr', title: reminderWords.test_title, body: reminderWords.test_body });
    expect(screen.getByTestId('pg-phone-tested').textContent).toContain('يصدح الأذان الآن');
  });

  it('D-REMIND-4: when the phone refuses, it says so', async () => {
    ring.mockRejectedValueOnce(new Error('no'));
    wrap(<PhoneRemindersCard />);
    await flush();
    fireEvent.click(screen.getByRole('button', { name: 'اسمع الأذان الآن' }));
    await flush();
    expect(screen.getByTestId('pg-phone-tested').textContent).toContain('تعذّر تشغيل الأذان');
  });

  it('D-ADHAN-3: the Makkah adhan is the voice at first; a tap chooses Aaqib Azeez', async () => {
    wrap(<PhoneRemindersCard />);
    await flush();
    expect(screen.getByRole('button', { name: 'أذان مكة' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'عاقب عزيز' }));
    await flush();
    expect(voice).toHaveBeenCalledWith('aaqib');
    expect(screen.getByRole('button', { name: 'عاقب عزيز' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('D-ALERT-TONE-1: «ندى» is the alerts\' tone at first; a tap on «نسيم» chooses it (and plays it on the phone)', async () => {
    wrap(<PhoneRemindersCard channel="rem_chime" />);
    await flush();
    const chips = screen.getByTestId('pg-phone-tone');
    expect([...chips.querySelectorAll('button')].map((b) => b.textContent)).toEqual(['ندى', 'نسيم', 'إشراق']);
    expect(screen.getByRole('button', { name: 'ندى' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'نسيم' }));
    await flush();
    expect(tone).toHaveBeenCalledWith('nasim');
    expect(screen.getByRole('button', { name: 'نسيم' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('D-ALERT-TONE-1: no tone to choose with «صوت الهاتف» or vibrate only', async () => {
    wrap(<PhoneRemindersCard channel="rem_phone" />);
    await flush();
    expect(screen.queryByTestId('pg-phone-tone')).toBeNull();
  });
});

describe('D-ALERTS-2: «جرّب التنبيه» sends sample alerts now', () => {
  it('sends 3 alerts worded like the real ones, a few seconds apart, with the chosen sound, and no adhan', async () => {
    wrap(<PhoneRemindersCard prayer="asr" now={() => 1_000_000} channel="rem_phone" />);
    await flush();
    fireEvent.click(screen.getByTestId('pg-phone-alerts'));
    await flush();
    expect(tAdhan).not.toHaveBeenCalled();
    expect(ring).not.toHaveBeenCalled();
    // D-WAKE-1: through the phone's alarm plan (screen lit, full screen when locked), not the notifications plugin
    expect(tAlerts).not.toHaveBeenCalled();
    const [list, channel] = tNative.mock.calls[0]!;
    expect(channel).toBe('rem_phone');
    expect(list.map((a) => a.at)).toEqual([0, 1, 2].map((i) => 1_000_000 + FIRST_ALERT_MS + i * ALERT_GAP_MS));
    expect(list[0]!.title).toBe(alertWords.ends_title.replace('{name}', 'العصر'));
    expect(list[1]!.title).toBe(reminderWords.left_title);
    expect(list[1]!.body).toContain('أذكار الصباح');
    expect(list[2]!.title).toBe(reminderWords.test_title);
    expect(screen.getByTestId('pg-phone-tested').textContent).toContain('بصوت الهاتف');
  });

  it('with notifications off it says to turn them on first', async () => {
    phone.state = 'off';
    wrap(<PhoneRemindersCard />);
    await flush();
    fireEvent.click(screen.getByTestId('pg-phone-alerts'));
    await flush();
    expect(screen.getByTestId('pg-phone-tested').textContent).toContain('فعّلها أولاً');
  });


  it('D-WAKE-1: if the phone\'s alarm link fails, the sample alerts still come as plain notifications', async () => {
    phone.nativeFails = true;
    wrap(<PhoneRemindersCard channel="rem_chime" />);
    await flush();
    fireEvent.click(screen.getByTestId('pg-phone-alerts'));
    await flush();
    expect(tAlerts).toHaveBeenCalledTimes(1);
    expect(tAlerts.mock.calls[0]![1]).toBe('rem_chime');
    expect(screen.getByTestId('pg-phone-tested').textContent).toContain('بنغمة منهاجي');
  });

  it('D-ALERTS-3: the card shows the alert lines (none yet on a fresh phone)', async () => {
    wrap(<PhoneRemindersCard />);
    await flush();
    expect(screen.getByTestId('pg-alert-next').textContent).toBe(reminderWords.alert_none);
    expect(screen.getByTestId('pg-alert-last').textContent).toBe(reminderWords.alert_last_never);
  });
});
