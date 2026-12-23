import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { PALETTES, SPLASH } from '../../src/ui/tokens';

// S13: the Android shell. These read the Capacitor and Android files as text, so they run without the Android SDK.
const read = (p: string) => readFileSync(p, 'utf8');
const RES = 'android/app/src/main/res';

describe('S13 Capacitor settings', () => {
  const cfg = read('capacitor.config.ts');
  it('has the app id, the Arabic name and the built web folder', () => {
    expect(cfg).toMatch(/appId:\s*'com\.mahdicorp\.manhaji'/);
    expect(cfg).toMatch(/appName:\s*'منهاجي'/);
    expect(cfg).toMatch(/webDir:\s*'dist'/);
  });
  it('R01: loads the app from the phone, never from a server address', () => {
    expect(cfg).not.toMatch(/\bserver\s*:/);
    expect(cfg).not.toMatch(/https?:\/\//);
    expect(cfg).toMatch(/allowMixedContent:\s*false/);
    expect(cfg).toMatch(/webContentsDebuggingEnabled:\s*false/);
  });
  it('draws under the phone bars so the safe-area padding applies (edge to edge)', () => {
    expect(cfg).toMatch(/insetsHandling:\s*'native'/);
    expect(read('index.html')).toMatch(/viewport-fit=cover/);
  });
});

const pngSize = (f: string) => { const b = readFileSync(f) as unknown as Uint8Array; const v = new DataView(b.buffer, b.byteOffset, b.byteLength); return [v.getUint32(16), v.getUint32(20)]; };

describe('S13 Android project', () => {
  it('runs on Android 8.0 and up (minSdk 26)', () => {
    expect(read('android/variables.gradle')).toMatch(/minSdkVersion\s*=\s*26\b/);
  });
  it('uses the app id and the Arabic name, right to left', () => {
    expect(read('android/app/build.gradle')).toMatch(/applicationId "com\.mahdicorp\.manhaji"/);
    const strings = read(`${RES}/values/strings.xml`);
    expect(strings).toMatch(/name="app_name">منهاجي</);
    expect(read('android/app/src/main/AndroidManifest.xml')).toMatch(/android:supportsRtl="true"/);
  });
  it('asks for no permission beyond the internet one the app shell needs, location for prayer times (D-LOC-1, Mahdi OK 13:02) the adhan page (D-ADHAN-1, Mahdi "Build it" 16 Dec 20:58) the tajwid recitation check (D-TAJWID-3, Mahdi «Yes, use Tilawa» 19 Dec 22:34) and exact alarms for the adhan (D-REMIND-3, Mahdi «What ever make it work» 20 Dec 07:52) and full-screen ringing alerts (D-ALERTS-5, Mahdi «Build it» 20 Dec 20:14)', () => {
    const perms = [...read('android/app/src/main/AndroidManifest.xml').matchAll(/uses-permission android:name="([^"]+)"/g)].map((m) => m[1]);
    expect(perms).toEqual([
      'android.permission.INTERNET', 'android.permission.RECORD_AUDIO', 'android.permission.MODIFY_AUDIO_SETTINGS', 'android.permission.ACCESS_COARSE_LOCATION', 'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.USE_FULL_SCREEN_INTENT', 'android.permission.SYSTEM_ALERT_WINDOW', 'android.permission.VIBRATE', 'android.permission.USE_EXACT_ALARM', 'android.permission.FOREGROUND_SERVICE', 'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
    ]);
  });
  it('R14: the phone back button goes back in the app first and leaves only when nothing is open', () => {
    const main = read('android/app/src/main/java/com/mahdicorp/manhaji/MainActivity.java');
    expect(main).toMatch(/getOnBackPressedDispatcher\(\)\.addCallback/);
    expect(main).toMatch(/canGoBack\(\)/);
    expect(main).toMatch(/goBack\(\)/);
  });
});

describe('S14 phone reminders on Android (R02)', () => {
  it('the notifications package brings the exact-time, restart and notification permissions', () => {
    const m = read('node_modules/@capacitor/local-notifications/android/src/main/AndroidManifest.xml');
    for (const p of ['SCHEDULE_EXACT_ALARM', 'RECEIVE_BOOT_COMPLETED', 'POST_NOTIFICATIONS']) expect(m).toContain(`android.permission.${p}`);
    expect(m).toMatch(/BOOT_COMPLETED/); // set again after the phone restarts
  });
  it('D-ICON-2: notifications show the one-colour crescent and Quran in the top bar, gold in the list, with the app icon beside the text', () => {
    const icon = read(`${RES}/drawable/ic_stat_manhaji.xml`);
    expect(icon).toMatch(/fillColor="#FFFFFFFF"/);
    expect(icon).not.toMatch(/#(?!FFFFFFFF)[0-9A-F]{6,8}"/i);
    const cfg = read('capacitor.config.ts');
    expect(cfg).toMatch(/smallIcon:\s*'ic_stat_manhaji'/);
    expect(cfg.toUpperCase()).toContain(`ICONCOLOR: '${PALETTES.light.gold.toUpperCase()}'`);
    for (const f of ['AdhanService', 'AlertNotice']) {
      const j = read(`android/app/src/main/java/com/mahdicorp/manhaji/adhan/${f}.java`);
      expect(j, f).toMatch(/setSmallIcon\(R\.drawable\.ic_stat_manhaji\)/);
      expect(j, f).toMatch(/setLargeIcon\(AdhanService\.largeIcon\(c\)\)/);
    }
    expect(pngSize(`${RES}/drawable-nodpi/ic_note_large.png`)).toEqual([192, 192]);
    // the old star is gone everywhere: a name left behind would show Android's blank square
    expect(existsSync(`${RES}/drawable/ic_stat_star.xml`)).toBe(false);
  });
});

describe('S15 backup file on Android', () => {
  it('the save-a-file and share packages are in the Android project and ask for no permission', () => {
    const settings = read('android/capacitor.settings.gradle');
    for (const p of ['capacitor-filesystem', 'capacitor-share']) expect(settings).toContain(`':${p}'`);
    for (const p of ['filesystem', 'share']) {
      expect(read(`node_modules/@capacitor/${p}/android/src/main/AndroidManifest.xml`)).not.toContain('uses-permission');
    }
  });
  it('the share menu can reach a file in the app’s cache', () => {
    expect(read('android/app/src/main/AndroidManifest.xml')).toContain('${applicationId}.fileprovider');
    expect(read(`${RES}/xml/file_paths.xml`)).toMatch(/<cache-path [^>]*path="\."/);
  });
});

describe('S13 our own icon and opening screen (no Capacitor logo)', () => {
  const amber = PALETTES.light.gold.toUpperCase();
  // S28 (15 Dec 2026): Mahdi's own icon replaces the S13 star; the star stays as the one-colour themed icon.
  const DENS = ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'] as const;
  const PX = { mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 };
  it("the icon is Mahdi's picture in two layers (ground and art), at every phone density, 108 dp square", () => {
    for (const d of DENS) {
      for (const layer of ['ic_launcher_foreground', 'ic_launcher_background']) {
        expect(pngSize(`${RES}/mipmap-${d}/${layer}.png`), `${d} ${layer}`).toEqual([PX[d], PX[d]]);
      }
    }
  });
  it('the adaptive icons use those two layers, with the crescent and Quran as the one-colour version for themed icons (D-ICON-2)', () => {
    for (const f of ['ic_launcher.xml', 'ic_launcher_round.xml']) {
      const x = read(`${RES}/mipmap-anydpi-v26/${f}`);
      expect(x).toMatch(/background android:drawable="@mipmap\/ic_launcher_background"/);
      expect(x).toMatch(/foreground android:drawable="@mipmap\/ic_launcher_foreground"/);
      expect(x).toMatch(/monochrome android:drawable="@drawable\/ic_launcher_monochrome"/);
    }
    const mono = read(`${RES}/drawable/ic_launcher_monochrome.xml`).toUpperCase();
    // the same drawing as the notification icon, in one colour only
    expect(new Set([...mono.matchAll(/FILLCOLOR="(#[0-9A-F]+)"/g)].map((m) => m[1]))).toEqual(new Set([amber]));
    const paths = (x: string) => [...x.matchAll(/PATHDATA="([^"]+)"/g)].map((m) => m[1]);
    expect(paths(mono)).toEqual(paths(read(`${RES}/drawable/ic_stat_manhaji.xml`).toUpperCase()));
  });
  it("the phone's own dark mode cannot darken the app: light Android theme, forced dark off (D-LOOK-2)", () => {
    const styles = read(`${RES}/values/styles.xml`);
    const app = styles.match(/<style name="AppTheme.NoActionBar"[^>]*>[\s\S]*?<\/style>/)?.[0] ?? '';
    expect(app).toContain('parent="Theme.AppCompat.Light.NoActionBar"');
    expect(app).toContain('<item name="android:forceDarkAllowed">false</item>');
    expect(styles).not.toMatch(/DayNight/);
    expect(read('src/ui/motion.ts')).not.toMatch(/prefers-color-scheme/);
  });
  it('the Play store icon is 512 × 512', () => {
    expect(pngSize('docs/store/icon-512.png')).toEqual([512, 512]);
  });
  it('the opening screen is the plain emerald ground of the opening animation, and the old pictures are gone', () => {
    // D-SPLASH-1 (15 Dec 2026): was the teal ground with the star; now the animation's own ground, so no jump.
    const styles = read(`${RES}/values/styles.xml`);
    expect(styles).toMatch(/windowSplashScreenBackground">@color\/splash_background/);
    expect(styles).toMatch(/windowSplashScreenAnimatedIcon">@drawable\/splash_blank/);
    expect(read(`${RES}/drawable/splash_blank.xml`)).toContain('@android:color/transparent');
    expect(read(`${RES}/drawable/splash.xml`)).toMatch(/@color\/splash_background/);
    expect(read(`${RES}/values/splash_background.xml`).toUpperCase()).toContain(SPLASH.bg.toUpperCase());
    expect(read('capacitor.config.ts').toUpperCase()).toContain(`BACKGROUNDCOLOR: '${SPLASH.bg.toUpperCase()}'`);
    for (const old of ['drawable/splash.png', 'mipmap-hdpi/ic_launcher.png', 'drawable-port-hdpi/splash.png', 'drawable/ic_launcher_background.xml']) {
      expect(existsSync(`${RES}/${old}`), old).toBe(false);
    }
  });
});

describe('D-ADHAN-1 the adhan on Android', () => {
  const dir = 'android/app/src/main/java/com/mahdicorp/manhaji/adhan/';
  it('registers the adhan link, its service as media playback and its receiver for restarts', () => {
    const man = read('android/app/src/main/AndroidManifest.xml');
    expect(man).toMatch(/android:name="\.adhan\.AdhanService"[\s\S]*?android:exported="false"[\s\S]*?android:foregroundServiceType="mediaPlayback"/);
    expect(man).toMatch(/android:name="\.adhan\.AdhanReceiver"[\s\S]*?BOOT_COMPLETED[\s\S]*?MY_PACKAGE_REPLACED/);
    expect(read('android/app/src/main/java/com/mahdicorp/manhaji/MainActivity.java')).toMatch(/registerPlugin\(AdhanPlugin\.class\);\s*super\.onCreate/);
  });
  it('shows the page full screen with «إيقاف», plays the recording, keeps silent phones silent (vibrate rings, D-REMIND-2) and stops after 6 minutes', () => {
    const svc = read(dir + 'AdhanService.java');
    // D-WAKE-1: the full-screen page is the adhan's own native page (it lights the screen over the lock screen)
    expect(svc).toMatch(/new Intent\(c, AdhanActivity\.class\)[\s\S]*?setFullScreenIntent\(fullPage, true\)/);
    expect(svc).toMatch(/addAction\(0, "إيقاف", stop\)/);
    expect(svc).toMatch(/"adhan_fajr" : "adhan_main"/);
    // D-ADHAN-3: the Makkah recording when it is the chosen voice (the default)
    expect(svc).toMatch(/"makkah"\.equals\(AdhanScheduler\.voice\(this\)\)[\s\S]*?"adhan_makkah"/);
    expect(existsSync('android/app/src/main/res/raw/adhan_makkah.mp3')).toBe(true);
    // D-REMIND-2: silent mode stays silent; a phone on vibrate now hears the adhan, as an alarm clock does
    expect(svc).toMatch(/getRingerMode\(\) == AudioManager\.RINGER_MODE_SILENT\) \{\s*AdhanScheduler\.note\(this, "silent"\);\s*return false;/);
    expect(svc).toMatch(/MAX_MS = 6 \* 60 \* 1000L/);
    expect(read(dir + 'AdhanPlugin.java')).toMatch(/@CapacitorPlugin\(name = "Adhan"\)/);
    // D-REMIND-2: at the exact minute with Android's alarm clock, otherwise an alarm that may come a little late
    expect(read(dir + 'AdhanScheduler.java')).toMatch(/if \(exact\) \{[\s\S]*?setAlarmClock[\s\S]*?\} else \{\s*am\.setAndAllowWhileIdle/);
    // D-REMIND-2: the plan is set again after each adhan
    expect(read(dir + 'AdhanReceiver.java')).toMatch(/notifyOnly\(c, i\);\s*AdhanScheduler\.note\(c, "blocked"\);\s*\}[\s\S]*?AdhanScheduler\.apply\(c\);\s*return;/);
  });
  it('carries recording B (Aaqib Azeez) as the adhan for Dhuhr, Asr, Maghrib and Isha (Mahdi 19 Dec)', () => {
    const p = 'android/app/src/main/res/raw/adhan_main.ogg';
    expect(existsSync(p)).toBe(true);
    const bytes = readFileSync(p);
    expect(String.fromCharCode(...bytes.subarray(0, 4))).toBe('OggS');
    expect(bytes.length).toBeGreaterThan(500_000);
    expect(bytes.length).toBeLessThan(2_000_000);
  });
});

describe('D-WAKE-1 the adhan and alerts wake the phone', () => {
  const dir = 'android/app/src/main/java/com/mahdicorp/manhaji/adhan/';
  it('has a native full-screen page that lights the screen and shows over the lock screen', () => {
    const man = read('android/app/src/main/AndroidManifest.xml');
    expect(man).toMatch(/android:name="\.adhan\.AdhanActivity"[\s\S]*?android:exported="false"[\s\S]*?android:showWhenLocked="true"[\s\S]*?android:turnScreenOn="true"/);
    const page = read(dir + 'AdhanActivity.java');
    expect(page).toMatch(/setShowWhenLocked\(true\);\s*setTurnScreenOn\(true\);/);
    expect(page).toMatch(/"إيقاف"/);
    expect(page).toMatch(/"حسناً"/);
    expect(page).toMatch(/AdhanService\.STOP/);
  });
  it('lights a dark screen at the adhan and at each alert, even without the full-screen switch', () => {
    const notice = read(dir + 'AlertNotice.java');
    expect(notice).toMatch(/ACQUIRE_CAUSES_WAKEUP/);
    expect(notice).toMatch(/pm\.isInteractive\(\)\) return;/);
    expect(read(dir + 'AdhanService.java')).toMatch(/AlertNotice\.wakeScreen\(this, \d+L\)/);
    expect(notice).toMatch(/new Intent\(c, AdhanActivity\.class\)[\s\S]*?KIND_ALERT[\s\S]*?setFullScreenIntent\(page, true\)/);
  });
  it('rings an alert through the adhan plan with its chosen sound channel; only the adhan is the phone\'s «next alarm»', () => {
    expect(read(dir + 'AdhanReceiver.java')).toMatch(/KIND_ALERT\.equals\(i\.getStringExtra\(AdhanActivity\.EXTRA_KIND\)\)\) \{\s*[\s\S]*?AlertNotice\.show\(c, i,/);
    const sch = read(dir + 'AdhanScheduler.java');
    expect(sch).toMatch(/if \(exact && alert\) \{\s*am\.setExactAndAllowWhileIdle/);
    expect(sch).toMatch(/if \(!alert && \(nextAt == 0/);
    expect(read(dir + 'AlertNotice.java')).toMatch(/if \(!PHONE\.equals\(ch\) && !VIBRATE\.equals\(ch\)\) ch = CHIME;/);
  });
});

describe('D-ADHAN-1 sound sources', () => {
  it('lists every recording in res/raw in docs/play/sounds.md', () => {
    const doc = readFileSync('docs/play/sounds.md', 'utf8');
    const dir = 'android/app/src/main/res/raw';
    const files = existsSync(dir) ? readdirSync(dir) : [];
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) expect(doc).toContain(`res/raw/${f}`);
  });
});

describe('D-BACKUP-CLOUD-1: the app data is not copied to the phone account', () => {
  it('turns Android backup off, so the privacy page is true: data stays on the phone', () => {
    const xml = readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
    expect(xml).toContain('android:allowBackup="false"');
  });
});
