// D-ALERTS-6 (alarm audit 21 Dec 2026): with the app on screen and «الظهور فوق التطبيقات» off, an alert came only as a
// banner (emulator, Android 12 and 15). Now MainActivity tells AlertNotice when the app is on screen, and the alert's
// full page opens and rings then too. The Java side is checked here by its source; the ringing itself in the emulator.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const dir = 'android/app/src/main/java/com/mahdicorp/manhaji/';
const read = (p: string) => readFileSync(dir + p, 'utf8');

describe('D-ALERTS-6: an alert with the app on screen', () => {
  it('MainActivity marks the app on screen while resumed', () => {
    const main = read('MainActivity.java');
    expect(main).toMatch(/onResume\(\)\s*\{[\s\S]*?AlertNotice\.inFront = true;/);
    expect(main).toMatch(/onPause\(\)\s*\{[\s\S]*?AlertNotice\.inFront = false;/);
  });
  it('the alert page shows (and the banner stays quiet) when the app is on screen', () => {
    const notice = read('adhan/AlertNotice.java');
    expect(notice).toMatch(/public static volatile boolean inFront/);
    expect(notice).toMatch(/if \(overlay\(c\) \|\| inFront\) return true;/);
    expect(notice).toMatch(/if \(overlay\(c\) \|\| inFront\) openOver\(c, full\);/);
  });
  it('the see-through overlay window is only tried when the app may draw over other apps', () => {
    expect(read('adhan/AlertNotice.java')).toMatch(/Build\.VERSION_CODES\.O && overlay\(c\)\)/);
  });
});
