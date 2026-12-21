package com.mahdicorp.manhaji.adhan;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.KeyguardManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import com.mahdicorp.manhaji.MainActivity;
import com.mahdicorp.manhaji.R;

/**
 * D-WAKE-1: the app's reminders («لم تسجّل الصلاة»، «لم تُكمل بعد»، ذكرك، ذكر الساعة، ليلة الجمعة) now ring through the
 * adhan's own alarm plan instead of the general notifications plugin: each comes at its minute, lights the screen,
 * shows full screen over a locked phone (a banner on a phone in use), with the sound chosen on «التنبيهات».
 */
public final class AlertNotice {
    static final String EXTRA_CHANNEL = "manhaji.alert.channel";
    /** D-ADHKAR-START-1: the app page an alert's button opens («today:…»), and the button's words. */
    static final String EXTRA_OPEN = "manhaji.alert.open";
    static final String EXTRA_OPEN_LABEL = "manhaji.alert.openLabel";
    static final String CHIME = "rem_chime";
    static final String PHONE = "rem_phone";
    static final String VIBRATE = "rem_vibrate";

    private AlertNotice() {}

    /**
     * D-ALERTS-6: the app is on screen (set by MainActivity). Android lets the app open a page of its own then, so the
     * alert's full page opens and rings even without «الظهور فوق التطبيقات»; before, only a banner came.
     */
    public static volatile boolean inFront = false;

    /**
     * D-ALERTS-1: the three reminder channels: «نغمة منهاجي» (res/raw/manhaji_chime), «صوت الهاتف» and «اهتزاز فقط».
     * A channel's sound cannot change once made, so each choice is its own channel.
     */
    static void channels(Context c) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        AudioAttributes attrs = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build();
        NotificationChannel chime = new NotificationChannel(CHIME, "تذكيرات منهاجي (نغمة منهاجي)", NotificationManager.IMPORTANCE_HIGH);
        chime.setSound(Uri.parse("android.resource://" + c.getPackageName() + "/raw/manhaji_chime"), attrs);
        chime.enableVibration(true);
        chime.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        NotificationChannel phone = new NotificationChannel(PHONE, "تذكيرات منهاجي (صوت الهاتف)", NotificationManager.IMPORTANCE_HIGH);
        phone.enableVibration(true);
        phone.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        NotificationChannel quiet = new NotificationChannel(VIBRATE, "تذكيرات منهاجي (اهتزاز فقط)", NotificationManager.IMPORTANCE_HIGH);
        quiet.setSound(null, null);
        quiet.enableVibration(true);
        quiet.setVibrationPattern(new long[] {0, 300, 150, 300});
        quiet.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(chime);
        nm.createNotificationChannel(phone);
        nm.createNotificationChannel(quiet);
    }

    /** Lights a dark screen for a few seconds (also when the phone does not allow full-screen pages). */
    @SuppressWarnings("deprecation")
    static void wakeScreen(Context c, long ms) {
        PowerManager pm = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
        if (pm == null || pm.isInteractive()) return;
        try {
            PowerManager.WakeLock wl = pm.newWakeLock(
                PowerManager.SCREEN_BRIGHT_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP | PowerManager.ON_AFTER_RELEASE, "manhaji:wake");
            wl.acquire(ms);
        } catch (RuntimeException ignored) {
            // this phone refuses: the notification still shows
        }
    }

    /** D-ALERTS-3: notifications on for the app and the reminder's own channel not switched off in the phone settings. */
    static boolean shownOn(Context c, String ch) {
        if (!NotificationManagerCompat.from(c).areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return true;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        NotificationChannel x = nm == null ? null : nm.getNotificationChannel(ch);
        return x == null || x.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    /** D-ALERTS-5: the app may open a page over other apps («الظهور فوق التطبيقات»). */
    static boolean overlay(Context c) {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(c);
    }

    /**
     * D-ALERTS-5: will the alert's full page show? Over other apps when allowed; otherwise Android opens it only on a
     * locked or dark phone, and only when full-screen pages are allowed. When it shows, the page rings, not the banner.
     */
    private static boolean pageShows(Context c) {
        if (overlay(c) || inFront) return true;
        PowerManager pm = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
        KeyguardManager km = (KeyguardManager) c.getSystemService(Context.KEYGUARD_SERVICE);
        boolean locked = (pm != null && !pm.isInteractive()) || (km != null && km.isKeyguardLocked());
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        boolean full = Build.VERSION.SDK_INT < 34 || (nm != null && nm.canUseFullScreenIntent());
        return locked && full;
    }

    /**
     * D-ALERTS-5: opens the alert page over the app in use. Android 15 lets an app with «الظهور فوق التطبيقات» start a
     * page from the background only while one of its overlay windows is visible, so a tiny see-through one is shown
     * for a moment first, then removed.
     */
    private static void openOver(Context c, Intent page) {
        android.view.WindowManager wm = (android.view.WindowManager) c.getSystemService(Context.WINDOW_SERVICE);
        android.view.View dot = null;
        if (wm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && overlay(c)) {
            try {
                android.view.WindowManager.LayoutParams lp = new android.view.WindowManager.LayoutParams(
                    1, 1, android.view.WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                    android.view.WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | android.view.WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE,
                    android.graphics.PixelFormat.TRANSLUCENT);
                dot = new android.view.View(c.getApplicationContext());
                wm.addView(dot, lp);
            } catch (RuntimeException e) {
                dot = null; // no overlay window: try to open the page anyway
            }
        }
        try {
            c.startActivity(page);
        } catch (RuntimeException ignored) {
            // refused: the banner (and the full-screen intent on a locked phone) still show it
        }
        if (dot != null) {
            final android.view.View gone = dot;
            new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> {
                try {
                    wm.removeView(gone);
                } catch (RuntimeException ignored) {
                    // already removed
                }
            }, 3000L);
        }
    }

    private static String str(Intent i, String k) {
        String v = i.getStringExtra(k);
        return v == null ? "" : v;
    }

    /** Shows one reminder: banner, sound of its channel, full-screen page over a locked phone, screen lit. */
    static void show(Context c, Intent i, int id) {
        channels(c);
        String ch = str(i, EXTRA_CHANNEL);
        if (!PHONE.equals(ch) && !VIBRATE.equals(ch)) ch = CHIME;
        String title = str(i, AdhanService.EXTRA_TITLE);
        String body = str(i, AdhanService.EXTRA_BODY);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        String goPage = str(i, EXTRA_OPEN);
        Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        // D-ADHKAR-START-1: a tap on the banner opens that adhkar list too
        if (!goPage.isEmpty()) open.putExtra(EXTRA_OPEN, goPage);
        PendingIntent app = PendingIntent.getActivity(c, 7100 + (id % 800), open, flags);
        Intent full = new Intent(c, AdhanActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_USER_ACTION)
            .putExtra(AdhanActivity.EXTRA_KIND, AdhanActivity.KIND_ALERT)
            .putExtra(AdhanService.EXTRA_TITLE, title)
            .putExtra(AdhanService.EXTRA_BODY, body)
            .putExtra(EXTRA_CHANNEL, ch)
            .putExtra(EXTRA_OPEN, goPage)
            .putExtra(EXTRA_OPEN_LABEL, str(i, EXTRA_OPEN_LABEL))
            .putExtra(AdhanScheduler.KEY_ID, id);
        boolean onPage = pageShows(c);
        PendingIntent page = PendingIntent.getActivity(c, 7900 + (id % 800), full, flags);
        Notification n = new NotificationCompat.Builder(c, ch)
            .setSmallIcon(R.drawable.ic_stat_star)
            .setColor(c.getColor(R.color.adhan_page_gold))
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setAutoCancel(true)
            .setContentIntent(app)
            .setFullScreenIntent(page, true)
            // D-ALERTS-5: the full page rings the alert itself (as an alarm, until «حسناً»), so the banner stays quiet
            .setSilent(onPage)
            .build();
        try {
            NotificationManagerCompat.from(c).notify(id, n);
            AdhanScheduler.noteAlert(c, shownOn(c, ch) ? "shown" : "off");
        } catch (SecurityException e) {
            AdhanScheduler.noteAlert(c, "off");
            return; // notifications are off for the app: nothing can be shown
        } catch (RuntimeException e) {
            AdhanScheduler.noteAlert(c, "error");
            return;
        }
        wakeScreen(c, 8000L);
        // D-ALERTS-5: while the phone is in use the full page opens over the other apps, when the app may do so
        // D-ALERTS-6: and over the app itself while it is on screen
        if (overlay(c) || inFront) openOver(c, full);
    }
}
