// @vitest-environment jsdom
// D-ALERTS-5: «التنبيه بملء الشاشة»: with «الظهور فوق التطبيقات» allowed, an alert takes the whole screen and rings
// even while the phone is in use. The card shows the switch, and its button opens the phone's page.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PhoneRemindersCard } from '../../src/screens/alerts/PhoneRemindersCard';
import { BackProvider } from '../../src/ui';

const phone = { overlay: false as boolean | undefined };
const open = vi.fn(async (_k: string) => {});
vi.mock('../../src/native/reminders', () => ({
  isPhoneApp: () => true,
  reminderState: async () => 'on',
  fixReminders: async () => {},
  canAskNotifications: async () => false,
  testReminder: async () => {},
  testAlerts: async () => true,
  askNotifications: async () => true,
}));
vi.mock('../../src/native/adhan', () => ({
  adhanPhoneState: async () => ({ exact: true, notifications: true, fullScreen: true, battery: true, nextAt: 0, nextPrayer: 'asr', voice: 'makkah', overlay: phone.overlay }),
  openPhoneSetting: (k: string) => open(k),
  testAdhan: async () => true,
  ringAdhanNow: async () => {},
  setAdhanVoice: async () => {},
  testAlertAlarms: async (l: unknown[]) => l.length,
}));

afterEach(() => { cleanup(); vi.clearAllMocks(); phone.overlay = false; });
const flush = () => act(async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); });
const wrap = () => render(<BackProvider browserHistory={false}><PhoneRemindersCard /></BackProvider>);

describe('D-ALERTS-5: full-screen alerts over other apps', () => {
  it('not allowed yet: the row says so and its button opens «الظهور فوق التطبيقات»', async () => {
    wrap();
    await flush();
    expect(screen.getByTestId('pg-phone-overlay').dataset.ok).toBe('false');
    expect(screen.getByTestId('pg-phone-overlay').textContent).toContain('التنبيه بملء الشاشة');
    fireEvent.click(screen.getByRole('button', { name: 'اسمح بالظهور فوق التطبيقات' }));
    expect(open).toHaveBeenCalledWith('overlay');
  });

  it('allowed: a tick and no button', async () => {
    phone.overlay = true;
    wrap();
    await flush();
    expect(screen.getByTestId('pg-phone-overlay').dataset.ok).toBe('true');
    expect(screen.queryByRole('button', { name: 'اسمح بالظهور فوق التطبيقات' })).toBeNull();
  });

  it('an older app on the phone that cannot tell: no row', async () => {
    phone.overlay = undefined;
    wrap();
    await flush();
    expect(screen.queryByTestId('pg-phone-overlay')).toBeNull();
  });
});
