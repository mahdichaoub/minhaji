package com.mahdicorp.manhaji.adhan;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import com.mahdicorp.manhaji.MainActivity;
import com.mahdicorp.manhaji.R;

/**
 * Rings the adhan (D-ADHAN-1). It plays the recorded adhan (res/raw/adhan_fajr for Fajr, res/raw/adhan_main for the
 * others; the phone's alarm sound while no recording is in the app) and shows the adhan notification: full screen
 * over a locked phone, a banner with «إيقاف» on a phone in use. A phone set to silent shows it with no sound (on
 * vibrate the adhan sounds, D-REMIND-2). It ends when the adhan ends, on «إيقاف», or after 6 minutes at most.
 */
public class AdhanService extends Service implements MediaPlayer.OnCompletionListener {
    static final String STOP = "com.mahdicorp.manhaji.ADHAN_STOP";
    public static final String EXTRA_PRAYER = "manhaji.adhan.prayer";
    public static final String EXTRA_AT = "manhaji.adhan.at";
    static final String EXTRA_TITLE = "manhaji.adhan.title";
    static final String EXTRA_BODY = "manhaji.adhan.body";
    private static final String CHANNEL = "adhan";
    /** D-REMIND-1: when Android will not let the adhan play from the app, the banner itself sounds the adhan. */
    private static final String CHANNEL_SOUND = "adhan_sound";
    private static final int NOTIF = 7001;
    private static final long MAX_MS = 6 * 60 * 1000L;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable timeUp = this::finish;
    private MediaPlayer player;
    private AudioFocusRequest focus;
    private String prayer = "";
    private long at;
    private String title = "";
    private String body = "";
    private boolean running;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || STOP.equals(intent.getAction())) {
            finish();
            return START_NOT_STICKY;
        }
        release();
        prayer = str(intent, EXTRA_PRAYER);
        at = intent.getLongExtra(EXTRA_AT, System.currentTimeMillis());
        title = str(intent, EXTRA_TITLE);
        body = str(intent, EXTRA_BODY);
        // D-WAKE-2: read before anything lights the screen
        boolean dark = AlertNotice.dark(this);
        clearOld(this);
        Notification n = build(this, prayer, at, title, body, true);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) startForeground(NOTIF, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            else startForeground(NOTIF, n);
        } catch (RuntimeException e) {
            notifyOnly(this, intent);
            AdhanScheduler.note(this, "blocked");
            stopSelf();
            return START_NOT_STICKY;
        }
        running = true;
        // D-WAKE-1: a dark screen lights up for the adhan, also when the phone does not allow full-screen pages
        AlertNotice.wakeScreen(this, 15000L);
        // D-WAKE-2: and the page is opened directly too, when the app may show over others: some phones hold the
        // notification's full-screen page back
        if (dark && AlertNotice.overlay(this)) AlertNotice.openOver(this, page(this, prayer, at, title, body));
        AdhanPlugin.emit("adhanStarted", prayer, at);
        handler.postDelayed(timeUp, MAX_MS);
        if (!play()) finish(true);
        return START_NOT_STICKY;
    }

    private static String str(Intent i, String k) {
        String v = i.getStringExtra(k);
        return v == null ? "" : v;
    }

    /**
     * Starts the sound; false when the phone is on silent or the sound could not start. D-REMIND-2: a phone set to
     * vibrate still hears the adhan (as an alarm clock does); only silent mode keeps it quiet.
     */
    private boolean play() {
        AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        if (am == null || am.getRingerMode() == AudioManager.RINGER_MODE_SILENT) {
            AdhanScheduler.note(this, "silent");
            return false;
        }
        AudioAttributes attrs = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
            .build();
        try {
            player = new MediaPlayer();
            player.setAudioAttributes(attrs);
            // D-ADHAN-3: the Makkah recording for every prayer when it is the chosen voice; otherwise as before
            int res = "makkah".equals(AdhanScheduler.voice(this))
                ? getResources().getIdentifier("adhan_makkah", "raw", getPackageName())
                : getResources().getIdentifier("fajr".equals(prayer) ? "adhan_fajr" : "adhan_main", "raw", getPackageName());
            if (res == 0) res = getResources().getIdentifier("adhan_main", "raw", getPackageName());
            if (res != 0) {
                try (AssetFileDescriptor afd = getResources().openRawResourceFd(res)) {
                    player.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
                }
            } else {
                Uri u = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
                if (u == null) u = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
                if (u == null) return false;
                player.setDataSource(this, u);
            }
            player.setOnCompletionListener(this);
            player.prepare();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(attrs).build();
                am.requestAudioFocus(focus);
            }
            player.start();
            AdhanScheduler.note(this, "played");
            return true;
        } catch (Exception e) {
            release();
            AdhanScheduler.note(this, "error");
            return false;
        }
    }

    @Override
    public void onCompletion(MediaPlayer mp) {
        finish();
    }

    private void release() {
        handler.removeCallbacks(timeUp);
        if (player != null) {
            try {
                player.release();
            } catch (RuntimeException ignored) {
                // already released
            }
            player = null;
        }
        AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        if (am != null && focus != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) am.abandonAudioFocusRequest(focus);
        focus = null;
    }

    private void finish() {
        finish(false);
    }

    /** Ends the adhan. With `keepNotice`, the notification stays (silent phone) so the page can still be opened. */
    private void finish(boolean keepNotice) {
        release();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(keepNotice ? Service.STOP_FOREGROUND_DETACH : Service.STOP_FOREGROUND_REMOVE);
        } else {
            stopForeground(!keepNotice);
        }
        try {
            // the banner stays for a silent phone, now one that a swipe can clear; otherwise it goes
            if (keepNotice) NotificationManagerCompat.from(this).notify(NOTIF, build(this, prayer, at, title, body, false));
            else NotificationManagerCompat.from(this).cancel(NOTIF);
        } catch (SecurityException ignored) {
            // notifications are off for the app
        }
        stopSelf();
        if (!keepNotice) AdhanActivity.closeAdhan();
        if (running) AdhanPlugin.emit("adhanEnded", prayer, at);
        running = false;
    }

    @Override
    public void onDestroy() {
        release();
        super.onDestroy();
    }

    private static void channel(Context c) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || nm.getNotificationChannel(CHANNEL) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, "الأذان", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("أذان كل صلاة في وقتها");
        ch.setSound(null, null); // the adhan itself is the sound
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(ch);
    }

    /** The banner's own sound channel (D-REMIND-1): the adhan recording, quiet on a silent phone like any banner. */
    private static void soundChannel(Context c) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || nm.getNotificationChannel(CHANNEL_SOUND) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL_SOUND, "الأذان (صوت التنبيه)", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("يصدح الأذان مع التنبيه إذا منع الهاتف تشغيله من التطبيق");
        Uri sound = Uri.parse("android.resource://" + c.getPackageName() + "/raw/adhan_main");
        ch.setSound(sound, new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
            .build());
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(ch);
    }

    /** D-ICON-2: the app's own icon in colour, beside the text of each notification. */
    static Bitmap largeIcon(Context c) {
        return BitmapFactory.decodeResource(c.getResources(), R.drawable.ic_note_large);
    }

    /** D-WAKE-1: over a locked or dark phone, the adhan's own native page (lights the screen at once). */
    private static Intent page(Context c, String prayer, long at, String title, String body) {
        return new Intent(c, AdhanActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_USER_ACTION)
            .putExtra(EXTRA_PRAYER, prayer)
            .putExtra(EXTRA_AT, at)
            .putExtra(EXTRA_TITLE, title)
            .putExtra(EXTRA_BODY, body);
    }

    /**
     * D-WAKE-2: Android opens the full-screen page only for a new notification, not for one put over another. On a silent
     * phone the last adhan's banner stays, so it is removed before the next adhan shows.
     */
    private static void clearOld(Context c) {
        NotificationManagerCompat.from(c).cancel(NOTIF);
    }

    static Notification build(Context c, String prayer, long at, String title, String body, boolean ongoing) {
        return build(c, prayer, at, title, body, ongoing, false);
    }

    static Notification build(Context c, String prayer, long at, String title, String body, boolean ongoing, boolean sound) {
        if (sound) soundChannel(c);
        else channel(c);
        Intent open = new Intent(c, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP)
            .putExtra(EXTRA_PRAYER, prayer)
            .putExtra(EXTRA_AT, at);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        PendingIntent app = PendingIntent.getActivity(c, 7002, open, flags);
        PendingIntent fullPage = PendingIntent.getActivity(c, 7005, page(c, prayer, at, title, body), flags);
        PendingIntent stop = PendingIntent.getService(c, 7003, new Intent(c, AdhanService.class).setAction(STOP), flags);
        // D-WAKE-2: never setSilent here: it files the notification in a «silent» group, and Android 13 and later then
        // never opens its full-screen page. CHANNEL has no sound, so the adhan is still heard alone.
        return new NotificationCompat.Builder(c, sound ? CHANNEL_SOUND : CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_manhaji)
            .setLargeIcon(AdhanService.largeIcon(c))
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(ongoing)
            .setWhen(at)
            .setContentIntent(app)
            .setFullScreenIntent(fullPage, true)
            .setDeleteIntent(stop)
            .addAction(0, "إيقاف", stop)
            .build();
    }

    /**
     * The adhan page and banner when Android does not let the app play the adhan (D-REMIND-1: the banner now sounds the
     * adhan itself instead of staying silent).
     */
    static void notifyOnly(Context c, Intent i) {
        try {
            clearOld(c);
            NotificationManagerCompat.from(c).notify(NOTIF, build(c, str(i, EXTRA_PRAYER),
                i.getLongExtra(EXTRA_AT, System.currentTimeMillis()), str(i, EXTRA_TITLE), str(i, EXTRA_BODY), false, true));
            AlertNotice.wakeScreen(c, 15000L);
        } catch (SecurityException e) {
            // notifications are off for the app: nothing can be shown
        }
    }
}
