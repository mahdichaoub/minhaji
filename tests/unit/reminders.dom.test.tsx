// @vitest-environment jsdom
// S14: «التنبيهات على الهاتف». Since D-SET-2 its place is «الإعدادات» › «هاتفك» (settings-phone.dom); in a browser that part
// says so and offers nothing. The card's own state and button are checked on the card.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PhoneRemindersCard } from '../../src/screens/alerts/PhoneRemindersCard';
import { SettingsScreen } from '../../src/screens/settings/SettingsScreen';
import { BackProvider } from '../../src/ui';
import { createStore, memoryBackend } from '../../src/storage/store';
import { DEFAULT_SETTINGS } from '../../src/storage/programme';

const phone = { app: true, state: 'late' as 'on' | 'late' | 'off' };
const fix = vi.fn(async (_s: string) => { phone.state = 'on'; });
vi.mock('../../src/native/reminders', () => ({
  isPhoneApp: () => phone.app,
  reminderState: async () => (phone.app ? phone.state : 'no-app'),
  fixReminders: (s: string) => fix(s),
  syncReminders: async () => 0,
}));

afterEach(() => { cleanup(); fix.mockClear(); phone.app = true; phone.state = 'late'; });
const show = () => render(
  <BackProvider browserHistory={false}>
    <SettingsScreen store={createStore(memoryBackend())} settings={DEFAULT_SETTINGS} onSettings={() => ({ ok: true })} onAutoPlace={vi.fn()}
      now={new Date(2026, 11, 15, 14, 30)} onNavigate={vi.fn()} onBack={vi.fn()} />
  </BackProvider>,
);
const showCard = () => render(<BackProvider browserHistory={false}><PhoneRemindersCard /></BackProvider>);
const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

describe('PhoneRemindersCard (S14)', () => {
  it('is not shown in a browser', async () => {
    phone.app = false;
    show();
    await flush();
    expect(screen.getByTestId('st-phone').textContent).toContain('تعمل في تطبيق أندرويد');
    expect(screen.queryByTestId('st-try')).toBeNull();
    expect(screen.queryByTestId('pg-phone-state')).toBeNull();
  });

  it('says reminders may be late and opens the phone setting; then says they come on the minute', async () => {
    showCard();
    await flush();
    expect(screen.getByTestId('pg-phone-state').textContent).toContain('قد يؤخّرها');
    fireEvent.click(screen.getByRole('button', { name: 'اسمح بالتنبيه في وقته', hidden: true }));
    await flush();
    expect(fix).toHaveBeenCalledWith('late');
    expect(screen.getByTestId('pg-phone-state').textContent).toContain('في دقيقتها');
    expect(screen.queryByRole('button', { name: 'اسمح بالتنبيه في وقته', hidden: true })).toBeNull();
  });

  it('when notifications are off, offers to turn them on', async () => {
    phone.state = 'off';
    showCard();
    await flush();
    expect(screen.getByTestId('pg-phone-state').textContent).toContain('متوقفة');
    expect(screen.getByRole('button', { name: 'فعّل التنبيهات', hidden: true })).toBeTruthy();
  });
});
