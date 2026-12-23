// The Android shell (S13): Capacitor wraps the built app in `dist/`. Everything is packed in the app: no server
// address, so no page or font is loaded from outside (R01). App id and minSdk 26 were settled on 12 Dec 2026.
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.mahdicorp.manhaji',
  appName: 'منهاجي',
  webDir: 'dist',
  android: {
    // No mixed content, no debugging of the web view in a release build, no screenshots of a key typed.
    allowMixedContent: false,
    webContentsDebuggingEnabled: false,
    // The web view's ground before the page draws: the opening's emerald (SPLASH.bg), so no white flash (D-SPLASH-1).
    backgroundColor: '#063F35',
  },
  plugins: {
    // Edge to edge: the page already sets viewport-fit=cover and pads with env(safe-area-inset-*), so the
    // header and the tab bar clear the status bar and the 3-button bar (R10).
    SystemBars: { insetsHandling: 'native', initialViewportFitValueHint: 'cover' },
    // S14: the small crescent and Quran in the phone's top bar for reminders, gold in the list (token gold).
    LocalNotifications: { smallIcon: 'ic_stat_manhaji', iconColor: '#C6A66A' },
  },
};

export default config;
