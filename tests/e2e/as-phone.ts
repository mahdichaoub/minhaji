import type { Page } from '@playwright/test';

/** The Android app's bridge, played by the page: what the phone would answer, and every call it gets. */
export async function asPhone(page: Page, answers: { location: boolean; allowed: boolean; /** Android has no answer yet: it would still ask. */ ask?: boolean; state?: Record<string, unknown> }) {
  await page.addInitScript((a) => {
    const w = window as unknown as Record<string, unknown>;
    const calls: string[] = [];
    w.phoneCalls = calls;
    w.androidBridge = { postMessage() {} };
    const perm = a.allowed ? 'granted' : 'denied';
    const say: Record<string, unknown> = {
      'Adhan.state': { fullScreen: true, exact: true, notifications: a.allowed, battery: false, autostart: false, overlay: false, location: a.location, voice: 'makkah', tone: 'nada',
        nextAt: Date.now() + 3600e3, nextPrayer: 'asr', last: 'played', lastAt: Date.now() - 7200e3, alertCount: 40, alertNextAt: Date.now() + 1800e3, alertNextTitle: 'ذكر الساعة', alertLast: 'shown', alertLastAt: Date.now() - 1800e3, ...a.state },
      'LocalNotifications.checkPermissions': { display: a.ask ? 'prompt' : perm }, 'LocalNotifications.requestPermissions': { display: perm },
      'LocalNotifications.checkExactNotificationSetting': { exact_alarm: 'granted' }, 'LocalNotifications.getPending': { notifications: [] }, 'Adhan.schedule': { count: 40 },
    };
    const m = (names: string) => names.split(' ').map((name) => ({ name, rtype: 'promise' }));
    w.Capacitor = {
      PluginHeaders: [
        { name: 'Adhan', methods: m('schedule testAlerts stop launched launchedOpen state openFullScreenSetting openExactSetting openNotificationSetting openBatterySetting openAutostartSetting openOverlaySetting test ringNow setVoice setTone playTone playVoice stopSound reminderChannels addListener') },
        { name: 'LocalNotifications', methods: m('checkPermissions requestPermissions checkExactNotificationSetting changeExactNotificationSetting getPending cancel schedule') },
      ],
      nativePromise: (p: string, k: string) => { calls.push(`${p}.${k}`); return Promise.resolve(say[`${p}.${k}`] ?? {}); },
      nativeCallback: () => 'x',
    };
  }, answers);
}
