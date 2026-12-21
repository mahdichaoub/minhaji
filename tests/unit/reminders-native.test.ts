// S14: the phone link hands the plan to Android (mocked here: the real one runs only inside the app).
import { beforeEach, describe, expect, it, vi } from 'vitest';

const ln = {
  checkPermissions: vi.fn(), requestPermissions: vi.fn(), getPending: vi.fn(), cancel: vi.fn(), schedule: vi.fn(),
  checkExactNotificationSetting: vi.fn(), changeExactNotificationSetting: vi.fn(),
};
let native = true;
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => native } }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: ln }));

const { fixReminders, reminderState, syncReminders } = await import('../../src/native/reminders');
const list = [
  { id: 200, at: Date.UTC(2026, 11, 15, 12, 32), title: 'حان الآن أذان الظهر', body: 'b1' },
  { id: 201, at: Date.UTC(2026, 11, 15, 15, 12), title: 'حان الآن أذان العصر', body: 'b2' },
];

beforeEach(() => {
  native = true;
  for (const f of Object.values(ln)) f.mockReset();
  ln.checkPermissions.mockResolvedValue({ display: 'granted' });
  ln.getPending.mockResolvedValue({ notifications: [{ id: 7 }, { id: 8 }] });
  ln.checkExactNotificationSetting.mockResolvedValue({ exact_alarm: 'granted' });
});

describe('native/reminders (S14)', () => {
  it('replaces the reminders the phone holds with the new plan', async () => {
    expect(await syncReminders(list)).toBe(2);
    expect(ln.cancel).toHaveBeenCalledWith({ notifications: [{ id: 7 }, { id: 8 }] });
    const sent = ln.schedule.mock.calls[0]![0].notifications;
    expect(sent).toHaveLength(2);
    expect(sent[0]).toMatchObject({ id: 200, title: 'حان الآن أذان الظهر', body: 'b1', smallIcon: 'ic_stat_manhaji', largeIcon: 'ic_note_large' });
    expect(sent[0].schedule.at.getTime()).toBe(list[0]!.at);
    expect(sent[0].schedule.allowWhileIdle).toBe(true);
  });

  it('asks for permission the first time, and sets nothing when the answer is no', async () => {
    ln.checkPermissions.mockResolvedValue({ display: 'prompt' });
    ln.requestPermissions.mockResolvedValue({ display: 'denied' });
    expect(await syncReminders(list)).toBe(0);
    expect(ln.requestPermissions).toHaveBeenCalledOnce();
    expect(ln.schedule).not.toHaveBeenCalled();
  });

  it('does nothing in a browser', async () => {
    native = false;
    expect(await syncReminders(list)).toBe(0);
    expect(await reminderState()).toBe('no-app');
    expect(ln.checkPermissions).not.toHaveBeenCalled();
  });

  it('says whether reminders come on the minute, may be late, or are off', async () => {
    expect(await reminderState()).toBe('on');
    ln.checkExactNotificationSetting.mockResolvedValue({ exact_alarm: 'denied' });
    expect(await reminderState()).toBe('late');
    ln.checkPermissions.mockResolvedValue({ display: 'denied' });
    expect(await reminderState()).toBe('off');
  });

  it('opens the right phone setting for each state', async () => {
    await fixReminders('late');
    expect(ln.changeExactNotificationSetting).toHaveBeenCalledOnce();
    await fixReminders('off');
    expect(ln.requestPermissions).toHaveBeenCalledOnce();
  });
});
