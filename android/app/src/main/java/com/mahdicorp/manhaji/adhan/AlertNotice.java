package com.mahdicorp.manhaji.adhan;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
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
    static final String CHIME = "rem_chime";
    static final String PHONE = "rem_phone";
    static final String VIBRATE = "rem_vibrate";

    private AlertNotice() {}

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
        Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent app = PendingIntent.getActivity(c, 7100 + (id % 800), open, flags);
        Intent full = new Intent(c, AdhanActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_USER_ACTION)
            .putExtra(AdhanActivity.EXTRA_KIND, AdhanActivity.KIND_ALERT)
            .putExtra(AdhanService.EXTRA_TITLE, title)
            .putExtra(AdhanService.EXTRA_BODY, body);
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
    }
}
