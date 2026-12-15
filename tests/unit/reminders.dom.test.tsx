// @vitest-environment jsdom
// S14: «التنبيهات على الهاتف» on «الصلاة والتنبيهات», in the Android app only (the fourth card, so not on show:
// its button is found with hidden: true).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Programme } from '../../src/screens/programme/Programme';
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
    <Programme store={createStore(memoryBackend())} settings={DEFAULT_SETTINGS} onSettings={vi.fn()} tab="salat"
      now={new Date(2026, 11, 15, 14, 30)} onNavigate={vi.fn()} onBack={vi.fn()} />
  </BackProvider>,
);
const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

describe('PhoneRemindersCard (S14)', () => {
  it('is not shown in a browser', async () => {
    phone.app = false;
    show();
    await flush();
    expect(screen.queryByTestId('pg-phone')).toBeNull();
  });

  it('says reminders may be late and opens the phone setting; then says they come on the minute', async () => {
    show();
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
    show();
    await flush();
    expect(screen.getByTestId('pg-phone-state').textContent).toContain('متوقفة');
    expect(screen.getByRole('button', { name: 'فعّل التنبيهات', hidden: true })).toBeTruthy();
  });
});
