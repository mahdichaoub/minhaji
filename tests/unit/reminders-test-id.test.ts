// D-REMIND-1 (beside the S14 tests in reminders-native.test.ts): a new reminder plan replaces the old one but keeps the test reminder of «جرّب الأذان»; notifications are
// asked for once.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const ln = {
  display: 'granted' as string,
  pending: [{ id: 99 }, { id: 101 }, { id: 205 }],
  checkPermissions: vi.fn(async () => ({ display: ln.display })),
  requestPermissions: vi.fn(async () => ({ display: 'granted' })),
  getPending: vi.fn(async () => ({ notifications: ln.pending })),
  cancel: vi.fn(async (_o: unknown) => {}),
  schedule: vi.fn(async (_o: unknown) => {}),
};
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true }, registerPlugin: () => ({}) }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: ln }));

import { askNotifications, syncReminders, TEST_REMINDER_ID, testReminder } from '../../src/native/reminders';

beforeEach(() => { vi.clearAllMocks(); ln.display = 'granted'; });

describe('D-REMIND-1: phone reminders link', () => {
  it('a new plan cancels the old reminders but not the test reminder', async () => {
    await syncReminders([{ id: 101, at: Date.now() + 60000, title: 't', body: 'b' }]);
    expect(TEST_REMINDER_ID).toBe(99);
    expect(ln.cancel).toHaveBeenCalledWith({ notifications: [{ id: 101 }, { id: 205 }] });
  });

  it('asks for notifications only while the phone still can ask', async () => {
    ln.display = 'prompt';
    expect(await askNotifications()).toBe(true);
    expect(ln.requestPermissions).toHaveBeenCalledTimes(1);
    ln.display = 'denied';
    expect(await askNotifications()).toBe(false);
    expect(ln.requestPermissions).toHaveBeenCalledTimes(1);
  });

  it('the test reminder is set at its minute with its own id', async () => {
    await testReminder(5_000_000, 'a', 'b');
    const o = ln.schedule.mock.calls[0]![0] as { notifications: { id: number; schedule: { at: Date } }[] };
    expect(o.notifications[0]!.id).toBe(99);
    expect(o.notifications[0]!.schedule.at.getTime()).toBe(5_000_000);
  });
});
