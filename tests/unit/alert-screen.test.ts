// D-WAKE-2 (Mahdi, 28 Dec 2026: the adhan sounds on time but the screen stays off). The adhan's notification was made
// with setSilent(true), which files it in a «silent» group; Android 13 and later never opens the full-screen page of
// such a notification. The Java side is checked here by its source.
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

const dir = 'android/app/src/main/java/com/mahdicorp/manhaji/';
const code = (p: string) => readFileSync(dir + p, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('D-WAKE-2: the page opens on a dark or locked phone', () => {
  it('the adhan notification is never marked silent (its channel has no sound of its own)', () => {
    const s = code('adhan/AdhanService.java');
    expect(s).not.toMatch(/setSilent/);
    expect(s).toMatch(/setFullScreenIntent\(/);
    expect(s).toMatch(/ch\.setSound\(null, null\);/);
  });
  it('an alert is marked silent only on a phone in use; when dark or locked it goes on a channel with no sound', () => {
    const s = code('adhan/AlertNotice.java');
    expect(s).toMatch(/\.setSilent\(onPage && !dark\)/);
    expect(s).toMatch(/onPage && dark && shownOn\(c, ch\) \? PAGE : ch/);
    expect(s).toMatch(/page\.setSound\(null, null\);/);
  });
  it('a notification left from before is removed first: Android opens the page only for a new one', () => {
    expect(code('adhan/AlertNotice.java')).toMatch(/\.cancel\(id\);[\s\S]*\.notify\(id, n\);/);
    expect(code('adhan/AdhanService.java')).toMatch(/clearOld\(this\);[\s\S]*startForeground\(NOTIF, n/);
  });
  it('the adhan also opens its page itself on a dark or locked phone, when the app may show over others', () => {
    expect(code('adhan/AdhanService.java')).toMatch(/if \(dark && AlertNotice\.overlay\(this\)\) AlertNotice\.openOver\(this, page\(/);
  });
  it('the adhan page never stays lit without end (silent phone: a minute)', () => {
    expect(code('adhan/AdhanActivity.java')).toMatch(/postDelayed\(close, silent \? ALERT_SHOW_MS : ADHAN_SHOW_MS\)/);
  });
});

describe('D-HOUR-HOLD-1: an alert\'s page opens once', () => {
  it('each press has its own mark, and the same mark is never opened again', () => {
    expect(code('adhan/AlertNotice.java')).toMatch(/putExtra\(EXTRA_OPEN_MARK,/);
    expect(code('adhan/AdhanActivity.java')).toMatch(/putExtra\(AlertNotice\.EXTRA_OPEN_MARK,/);
    expect(code('adhan/AdhanPlugin.java').match(/takeOpen\(i\)/g)).toHaveLength(2);
  });
  it('the app takes the page of one hour from the phone, and nothing else', async () => {
    vi.resetModules();
    const opens = ['tasbih:hour:7', 'tasbih:hour', 'today:fajr:ff', 'tasbih:hour:7x', 'settings'];
    let send: (d: { open: string }) => void = () => {};
    vi.doMock('@capacitor/core', () => ({
      Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' },
      registerPlugin: () => ({
        launchedOpen: () => Promise.resolve({}),
        addListener: (_e: string, fn: typeof send) => { send = fn; return Promise.resolve({ remove: () => {} }); },
      }),
    }));
    const { onAlertOpen } = await import('../../src/native/adhan');
    const got: string[] = [];
    onAlertOpen((p) => got.push(p));
    opens.forEach((open) => send({ open }));
    expect(got).toEqual(['tasbih:hour:7', 'tasbih:hour', 'today:fajr:ff']);
    vi.doUnmock('@capacitor/core');
  });
});
