package com.mahdicorp.manhaji.adhan;

import android.app.Activity;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import android.view.WindowManager;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The app's link to the adhan (D-ADHAN-1), used by src/native/adhan.ts: hands over the adhan plan, stops the adhan,
 * tells the app which prayer's adhan opened it, says what the phone allows and opens the two phone settings.
 */
@CapacitorPlugin(name = "Adhan")
public class AdhanPlugin extends Plugin {
    private static volatile AdhanPlugin live;

    @Override
    public void load() {
        live = this;
    }

    @Override
    protected void handleOnDestroy() {
        if (live == this) live = null;
        stopPreview();
    }

    /** D-EASY-6: a sound being tried in the settings stops when the app leaves the screen. */
    @Override
    protected void handleOnPause() {
        super.handleOnPause();
        stopPreview();
    }

    /** Tells the open app that an adhan started or ended. */
    static void emit(String event, String prayer, long at) {
        AdhanPlugin p = live;
        if (p == null) return;
        // a real adhan never rings over a sound being tried
        if ("adhanStarted".equals(event)) p.stopPreview();
        JSObject d = new JSObject();
        d.put("prayer", prayer);
        d.put("at", at);
        p.notifyListeners(event, d);
        if ("adhanEnded".equals(event)) p.showOverLock(false);
    }

    /** The adhan page shows over the lock screen and wakes it; afterwards the app behaves as usual again. */
    void showOverLock(boolean on) {
        Activity a = getActivity();
        if (a == null) return;
        a.runOnUiThread(() -> {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
                a.setShowWhenLocked(on);
                a.setTurnScreenOn(on);
            } else {
                int f = WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON;
                if (on) a.getWindow().addFlags(f);
                else a.getWindow().clearFlags(f);
            }
        });
    }

    @PluginMethod
    public void schedule(PluginCall call) {
        JSArray items = call.getArray("items");
        if (items == null) {
            call.reject("no items");
            return;
        }
        AdhanScheduler.save(getContext(), items.toString());
        JSObject r = new JSObject();
        r.put("count", AdhanScheduler.apply(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        try {
            getContext().startService(new Intent(getContext(), AdhanService.class).setAction(AdhanService.STOP));
        } catch (RuntimeException ignored) {
            // nothing is playing
        }
        showOverLock(false);
        call.resolve();
    }

    @PluginMethod
    public void launched(PluginCall call) {
        JSObject r = new JSObject();
        Activity a = getActivity();
        Intent i = a == null ? null : a.getIntent();
        if (i != null && i.hasExtra(AdhanService.EXTRA_PRAYER)) {
            r.put("prayer", i.getStringExtra(AdhanService.EXTRA_PRAYER));
            r.put("at", i.getLongExtra(AdhanService.EXTRA_AT, System.currentTimeMillis()));
            i.removeExtra(AdhanService.EXTRA_PRAYER);
            showOverLock(true);
        }
        call.resolve(r);
    }

    /** D-ADHKAR-START-1: the page an alert's «اقرأ الأذكار» asked for when it opened the app (once; then empty). */
    @PluginMethod
    public void launchedOpen(PluginCall call) {
        JSObject r = new JSObject();
        Activity a = getActivity();
        Intent i = a == null ? null : a.getIntent();
        String open = takeOpen(i);
        if (open != null) r.put("open", open);
        call.resolve(r);
    }

    /**
     * D-HOUR-HOLD-1: the page an alert asks for, once. When Android closed the app and brings it back, it hands over the
     * old request again, which sent the person to an earlier dhikr; its mark says it was already opened.
     */
    private String takeOpen(Intent i) {
        if (i == null || !i.hasExtra(AlertNotice.EXTRA_OPEN)) return null;
        String open = i.getStringExtra(AlertNotice.EXTRA_OPEN);
        String mark = i.getStringExtra(AlertNotice.EXTRA_OPEN_MARK);
        i.removeExtra(AlertNotice.EXTRA_OPEN);
        if (mark == null) return open;
        android.content.SharedPreferences sp = AdhanScheduler.prefs(getContext());
        if (mark.equals(sp.getString(KEY_OPENED, ""))) return null;
        sp.edit().putString(KEY_OPENED, mark).apply();
        return open;
    }

    private static final String KEY_OPENED = "openedMark";

    @Override
    protected void handleOnNewIntent(Intent i) {
        super.handleOnNewIntent(i);
        String open = takeOpen(i);
        if (open != null) {
            // D-ADHKAR-START-1: the app was already open: tell it which adhkar list to show
            JSObject o = new JSObject();
            o.put("open", open);
            notifyListeners("alertOpen", o, true);
        }
        if (i == null || !i.hasExtra(AdhanService.EXTRA_PRAYER)) return;
        String prayer = i.getStringExtra(AdhanService.EXTRA_PRAYER);
        long at = i.getLongExtra(AdhanService.EXTRA_AT, System.currentTimeMillis());
        i.removeExtra(AdhanService.EXTRA_PRAYER);
        showOverLock(true);
        JSObject d = new JSObject();
        d.put("prayer", prayer);
        d.put("at", at);
        notifyListeners("adhanStarted", d);
    }

    @PluginMethod
    public void state(PluginCall call) {
        Context c = getContext();
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        boolean full = Build.VERSION.SDK_INT < 34 || (nm != null && nm.canUseFullScreenIntent());
        JSObject r = new JSObject();
        r.put("fullScreen", full);
        r.put("exact", AdhanScheduler.exact(c));
        // D-REMIND-1: notifications on for the app, and the app left out of the phone's battery saving
        r.put("notifications", NotificationManagerCompat.from(c).areNotificationsEnabled());
        PowerManager pm = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
        r.put("battery", pm != null && pm.isIgnoringBatteryOptimizations(c.getPackageName()));
        r.put("autostart", autostartPages().length > 0);
        // D-REMIND-3: the next adhan the phone holds, and what happened at the last one
        android.content.SharedPreferences sp = AdhanScheduler.read(c);
        r.put("nextAt", sp.getLong(AdhanScheduler.KEY_NEXT_AT, 0));
        r.put("nextPrayer", sp.getString(AdhanScheduler.KEY_NEXT_PRAYER, ""));
        r.put("last", sp.getString(AdhanScheduler.KEY_LAST, ""));
        r.put("lastAt", sp.getLong(AdhanScheduler.KEY_LAST_AT, 0));
        r.put("voice", AdhanScheduler.voice(c));
        r.put("tone", AlertNotice.tone(c)); // D-ALERT-TONE-1
        // D-ALERTS-3: the alerts the phone holds, the next one, and what happened at the last one
        r.put("alertCount", sp.getInt(AdhanScheduler.KEY_ALERT_COUNT, 0));
        r.put("alertNextAt", sp.getLong(AdhanScheduler.KEY_ALERT_NEXT_AT, 0));
        r.put("alertNextTitle", sp.getString(AdhanScheduler.KEY_ALERT_NEXT_TITLE, ""));
        r.put("alertLast", sp.getString(AdhanScheduler.KEY_ALERT_LAST, ""));
        r.put("alertLastAt", sp.getLong(AdhanScheduler.KEY_ALERT_LAST_AT, 0));
        // D-ALERTS-5: may an alert open its full page over other apps (while the phone is in use)?
        r.put("overlay", AlertNotice.overlay(c));
        // D-SET-1: may the app know the phone's place? Only read here; nothing is asked.
        r.put("location",
            androidx.core.content.ContextCompat.checkSelfPermission(c, android.Manifest.permission.ACCESS_COARSE_LOCATION)
                == android.content.pm.PackageManager.PERMISSION_GRANTED);
        call.resolve(r);
    }

    /** D-REMIND-1: the app's notification page in the phone's settings (when the permission window no longer shows). */
    @PluginMethod
    public void openNotificationSetting(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                .putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName())
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        } catch (RuntimeException e) {
            open(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
        }
        call.resolve();
    }

    /**
     * D-REMIND-1: the app's page in the phone's settings, where «البطارية» can be set to «بلا قيود» (unrestricted), so the
     * phone does not put the app to sleep and drop the adhan. No special permission is asked for this.
     */
    @PluginMethod
    public void openBatterySetting(PluginCall call) {
        open(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
        call.resolve();
    }

    /**
     * D-REMIND-2: the «autostart» pages of the phone makers that stop closed apps from waking (Xiaomi, Redmi, POCO,
     * Oppo, Realme, OnePlus, Vivo, iQOO, Huawei, Honor). Tried in order; the first that opens wins.
     */
    private static String[][] autostartPages() {
        String m = Build.MANUFACTURER == null ? "" : Build.MANUFACTURER.toLowerCase(java.util.Locale.ROOT);
        if (m.contains("xiaomi") || m.contains("redmi") || m.contains("poco")) return new String[][] {
            {"com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"},
        };
        if (m.contains("oppo") || m.contains("realme") || m.contains("oneplus")) return new String[][] {
            {"com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity"},
            {"com.coloros.safecenter", "com.coloros.safecenter.startupapp.StartupAppListActivity"},
            {"com.oppo.safe", "com.oppo.safe.permission.startup.StartupAppListActivity"},
            {"com.oplus.battery", "com.oplus.startupapp.view.StartupAppListActivity"},
        };
        if (m.contains("vivo") || m.contains("iqoo")) return new String[][] {
            {"com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity"},
            {"com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.BgStartUpManager"},
        };
        if (m.contains("huawei")) return new String[][] {
            {"com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity"},
            {"com.huawei.systemmanager", "com.huawei.systemmanager.optimize.process.ProtectActivity"},
        };
        if (m.contains("honor")) return new String[][] {
            {"com.hihonor.systemmanager", "com.hihonor.systemmanager.startupmgr.ui.StartupNormalAppListActivity"},
            {"com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity"},
        };
        return new String[0][];
    }

    /** D-REMIND-2: opens the phone maker's autostart page, or the app's page in the settings when none opens. */
    @PluginMethod
    public void openAutostartSetting(PluginCall call) {
        for (String[] page : autostartPages()) {
            try {
                Intent i = new Intent().setComponent(new ComponentName(page[0], page[1])).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
                call.resolve();
                return;
            } catch (RuntimeException e) {
                // not on this phone's version: try the next page
            }
        }
        open(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
        call.resolve();
    }

    /**
     * D-REMIND-4: «اسمع الأذان الآن» rings the adhan at once, through the same service as a real adhan (sound, adhan page,
     * «إيقاف»). Started while the app is open, which Android always allows.
     */
    @PluginMethod
    public void ringNow(PluginCall call) {
        Context c = getContext();
        Intent s = new Intent(c, AdhanService.class)
            .putExtra(AdhanService.EXTRA_PRAYER, call.getString("prayer", "dhuhr"))
            .putExtra(AdhanService.EXTRA_AT, System.currentTimeMillis())
            .putExtra(AdhanService.EXTRA_TITLE, call.getString("title", ""))
            .putExtra(AdhanService.EXTRA_BODY, call.getString("body", ""));
        try {
            androidx.core.content.ContextCompat.startForegroundService(c, s);
            call.resolve();
        } catch (RuntimeException e) {
            call.reject("could not start the adhan");
        }
    }

    /**
     * D-ALERTS-1: the reminder channels the app's reminders can use: «نغمة منهاجي» (D-ALERT-TONE-1: the app's own tones,
     * res/raw/alert_*, one channel each), «صوت الهاتف» (the phone's notification sound) and «اهتزاز فقط» (no sound). A channel's
     * sound cannot change once made, so each choice is its own channel.
     */
    @PluginMethod
    public void reminderChannels(PluginCall call) {
        AlertNotice.channels(getContext());
        call.resolve();
    }

    /** D-ALERT-TONE-1: the alerts' tone, kept on the phone: "nada", "nasim" or "ishraq". */
    @PluginMethod
    public void setTone(PluginCall call) {
        AlertNotice.setTone(getContext(), call.getString("tone", AlertNotice.TONES[0]));
        call.resolve();
    }

    /** D-ALERT-TONE-1: plays a tone once, so it can be heard before it is chosen; "phone" (D-EASY-7): the phone's own sound. */
    @PluginMethod
    public void playTone(PluginCall call) {
        Context c = getContext();
        String tone = AlertNotice.tone(c);
        String asked = call.getString("tone", "");
        for (String x : AlertNotice.TONES) if (x.equals(asked)) tone = x;
        Uri sound = AlertNotice.toneUri(c, tone);
        if ("phone".equals(asked)) {
            tone = asked;
            sound = android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_NOTIFICATION);
        }
        if (sound != null && preview(tone, sound, android.media.AudioAttributes.USAGE_NOTIFICATION_EVENT)) call.resolve();
        else call.reject("could not play the tone");
    }

    /** D-EASY-6: plays an adhan voice, as loud as the real adhan, so it can be heard before it is chosen. */
    @PluginMethod
    public void playVoice(PluginCall call) {
        String voice = "aaqib".equals(call.getString("voice", "makkah")) ? "aaqib" : "makkah";
        Uri u = Uri.parse("android.resource://" + getContext().getPackageName() + "/raw/" + ("makkah".equals(voice) ? "adhan_makkah" : "adhan_main"));
        if (preview(voice, u, android.media.AudioAttributes.USAGE_ALARM)) call.resolve();
        else call.reject("could not play the voice");
    }

    /** D-EASY-6: stops the sound being tried. */
    @PluginMethod
    public void stopSound(PluginCall call) {
        stopPreview();
        call.resolve();
    }

    /** Plays one sound to try it; only one at a time. The app hears «soundEnded» when it ends or is stopped. */
    private synchronized boolean preview(String name, Uri sound, int usage) {
        stopPreview();
        android.media.MediaPlayer p = new android.media.MediaPlayer();
        try {
            p.setAudioAttributes(new android.media.AudioAttributes.Builder()
                .setUsage(usage)
                .setContentType(usage == android.media.AudioAttributes.USAGE_ALARM
                    ? android.media.AudioAttributes.CONTENT_TYPE_SPEECH : android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build());
            p.setDataSource(getContext(), sound);
            p.setOnCompletionListener(done -> { if (preview == done) stopPreview(); });
            p.prepare();
            p.start();
            preview = p;
            previewName = name;
            return true;
        } catch (Exception e) {
            p.release();
            return false;
        }
    }

    private synchronized void stopPreview() {
        if (preview == null) return;
        try {
            preview.release();
        } catch (RuntimeException ignored) {
            // already released
        }
        preview = null;
        JSObject d = new JSObject();
        d.put("sound", previewName);
        notifyListeners("soundEnded", d);
    }

    private String previewName = "";
    private android.media.MediaPlayer preview;

    /** D-ADHAN-3: the adhan voice, kept on the phone: "makkah" or "aaqib". */
    @PluginMethod
    public void setVoice(PluginCall call) {
        AdhanScheduler.setVoice(getContext(), call.getString("voice", "makkah"));
        call.resolve();
    }

    /** D-WAKE-1: «جرّب التنبيه» sets sample alerts that ring exactly as the day's alerts do. */
    @PluginMethod
    public void testAlerts(PluginCall call) {
        JSArray items = call.getArray("items");
        if (items == null) {
            call.reject("no items");
            return;
        }
        JSObject r = new JSObject();
        r.put("count", AdhanScheduler.testAlerts(getContext(), items));
        call.resolve(r);
    }

    /** D-REMIND-1: «جرّب الأذان» rings one adhan at `at`, the same way a real one rings, without touching the plan. */
    @PluginMethod
    public void test(PluginCall call) {
        try {
            JSONObject o = new JSONObject()
                .put("at", call.getLong("at", System.currentTimeMillis() + 60000L))
                .put("prayer", call.getString("prayer", "dhuhr"))
                .put("title", call.getString("title", ""))
                .put("body", call.getString("body", ""));
            JSObject r = new JSObject();
            r.put("exact", AdhanScheduler.test(getContext(), o));
            call.resolve(r);
        } catch (JSONException e) {
            call.reject("bad test");
        }
    }

    @PluginMethod
    public void openFullScreenSetting(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 34) open(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT);
        call.resolve();
    }

    /** D-ALERTS-5: the phone's «الظهور فوق التطبيقات» page for the app. */
    @PluginMethod
    public void openOverlaySetting(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) open(Settings.ACTION_MANAGE_OVERLAY_PERMISSION);
        call.resolve();
    }

    @PluginMethod
    public void openExactSetting(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) open(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
        call.resolve();
    }

    private void open(String action) {
        try {
            Intent i = new Intent(action, Uri.parse("package:" + getContext().getPackageName())).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        } catch (RuntimeException e) {
            // this phone has no such page
        }
    }
}
