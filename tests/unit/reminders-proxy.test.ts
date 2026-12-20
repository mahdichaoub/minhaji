// D-ALERTS-4: the real Capacitor plugin is a proxy that answers every name, «then» included, and that call throws
// "not implemented on android". A promise that resolves to the plugin itself therefore fails on the phone. Found by
// running the test app in an Android 14 emulator on 20 Dec 2026: every reminder and «جرّب التنبيه» failed this way.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const calls: string[] = [];
const methods: Record<string, (...a: unknown[]) => Promise<unknown>> = {
  checkPermissions: async () => ({ display: 'granted' }),
  requestPermissions: async () => ({ display: 'granted' }),
  getPending: async () => ({ notifications: [] }),
  cancel: async () => undefined,
  schedule: async () => ({ notifications: [] }),
  checkExactNotificationSetting: async () => ({ exact_alarm: 'granted' }),
  changeExactNotificationSetting: async () => ({ exact_alarm: 'granted' }),
  createChannel: async () => undefined,
  listChannels: async () => ({ channels: [] }),
};
// Like Capacitor's registerPlugin proxy: any name is a method; one the plugin lacks throws when called
const proxy = new Proxy({}, {
  get: (_t, name) => (...a: unknown[]) => {
    calls.push(String(name));
    const f = methods[String(name)];
    if (!f) throw new Error(`"LocalNotifications.${String(name)}()" is not implemented on android`);
    return f(...a);
  },
});
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: proxy }));

const r = await import('../../src/native/reminders');

beforeEach(() => { calls.length = 0; });

describe('native/reminders with the real plugin shape (D-ALERTS-4)', () => {
  it('asks for permission without awaiting the plugin itself', async () => {
    await expect(r.askNotifications()).resolves.toBe(true);
    expect(calls).not.toContain('then');
  });

  it('sets the day plan without awaiting the plugin itself', async () => {
    await expect(r.syncReminders([{ id: 200, at: Date.now() + 3600000, title: 't', body: 'b' }])).resolves.toBe(1);
    expect(calls).not.toContain('then');
  });

  it('sets the sample alerts of «جرّب التنبيه» without awaiting the plugin itself', async () => {
    const at = Date.now() + 5000;
    await r.testAlerts([{ at, title: 't', body: 'b' }], 'rem_chime');
    expect(calls).toContain('schedule');
    expect(calls).not.toContain('then');
  });
});
