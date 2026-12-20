package com.mahdicorp.manhaji.adhan;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import com.mahdicorp.manhaji.MainActivity;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The adhan plan (D-ADHAN-1): the list the app hands over is kept on the phone, and each adhan still to come is set
 * with Android's alarm clock, so it rings with the app closed and again after the phone restarts. At the exact
 * minute when the phone allows it («المنبّهات والتذكيرات»), otherwise Android may ring it a few minutes late.
 */
public final class AdhanScheduler {
    static final String ACTION = "com.mahdicorp.manhaji.ADHAN";
    private static final String PREFS = "manhaji.adhan";
    private static final String KEY_PLAN = "plan";
    private static final String KEY_IDS = "ids";
    /** D-REMIND-3: the next adhan set (its time, its prayer), and what happened at the last one, for the app's card. */
    static final String KEY_NEXT_AT = "nextAt";
    static final String KEY_NEXT_PRAYER = "nextPrayer";
    static final String KEY_LAST = "last";
    static final String KEY_LAST_AT = "lastAt";
    /** D-ADHAN-3: the adhan voice chosen on the phone card: "makkah" (Mahdi's recording, the default) or "aaqib". */
    static final String KEY_VOICE = "voice";

    static String voice(Context c) {
        return "aaqib".equals(prefs(c).getString(KEY_VOICE, "makkah")) ? "aaqib" : "makkah";
    }

    static void setVoice(Context c, String v) {
        prefs(c).edit().putString(KEY_VOICE, "aaqib".equals(v) ? "aaqib" : "makkah").apply();
    }

    private AdhanScheduler() {}

    /**
     * D-REMIND-3: what happened at an adhan: "played" (the sound started), "silent" (the phone is on silent), "error"
     * (the sound could not start), "blocked" (Android refused to play it from the app; the banner sounded instead).
     */
    static void note(Context c, String what) {
        prefs(c).edit().putString(KEY_LAST, what).putLong(KEY_LAST_AT, System.currentTimeMillis()).apply();
    }

    static SharedPreferences read(Context c) {
        return prefs(c);
    }

    static void save(Context c, String planJson) {
        prefs(c).edit().putString(KEY_PLAN, planJson).apply();
    }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static PendingIntent pending(Context c, int id, JSONObject o) {
        Intent i = new Intent(c, AdhanReceiver.class).setAction(ACTION);
        if (o != null) {
            i.putExtra(AdhanService.EXTRA_PRAYER, o.optString("prayer", ""));
            i.putExtra(AdhanService.EXTRA_AT, o.optLong("at", 0));
            i.putExtra(AdhanService.EXTRA_TITLE, o.optString("title", ""));
            i.putExtra(AdhanService.EXTRA_BODY, o.optString("body", ""));
        }
        return PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /**
     * Sets one adhan (D-REMIND-2): at its exact minute with Android's alarm clock when the phone allows exact alarms (the
     * kind of alarm phones trust most, kept through battery saving and shown as the phone's next alarm), otherwise as an
     * alarm Android may ring a few minutes late.
     */
    private static void set(Context c, AlarmManager am, long at, PendingIntent pi, boolean exact) {
        if (exact) {
            Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent show = PendingIntent.getActivity(c, 7004, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, show), pi);
        } else {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        }
    }

    /** May the adhan ring at its exact minute? */
    static boolean exact(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.S || (am != null && am.canScheduleExactAlarms());
    }

    /** The alarm id of «جرّب الأذان» (D-REMIND-1): outside the plan's ids, so a new plan never cancels it. */
    static final int TEST_ID = 9999;

    /** Sets the one test adhan (D-REMIND-1) exactly as a real adhan is set. Returns whether it rings at its exact minute. */
    static synchronized boolean test(Context c, JSONObject o) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return false;
        boolean exact = exact(c);
        long at = o.optLong("at", System.currentTimeMillis() + 60000L);
        PendingIntent pi = pending(c, TEST_ID, o);
        try {
            set(c, am, at, pi, exact);
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            return false;
        }
        return exact;
    }

    /** Cancels the adhans set before and sets every one still to come. Returns how many are set. */
    static synchronized int apply(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return 0;
        SharedPreferences sp = prefs(c);
        for (String id : sp.getString(KEY_IDS, "").split(",")) {
            if (id.isEmpty()) continue;
            try {
                PendingIntent pi = pending(c, Integer.parseInt(id), null);
                am.cancel(pi);
                pi.cancel();
            } catch (NumberFormatException ignored) {
                // a broken entry: nothing to cancel
            }
        }
        StringBuilder ids = new StringBuilder();
        int count = 0;
        long nextAt = 0;
        String nextPrayer = "";
        long now = System.currentTimeMillis();
        boolean exact = exact(c);
        try {
            JSONArray plan = new JSONArray(sp.getString(KEY_PLAN, "[]"));
            for (int k = 0; k < plan.length(); k++) {
                JSONObject o = plan.getJSONObject(k);
                long at = o.optLong("at", 0);
                int id = o.optInt("id", -1);
                if (at <= now || id < 0) continue;
                PendingIntent pi = pending(c, id, o);
                set(c, am, at, pi, exact);
                if (nextAt == 0 || at < nextAt) {
                    nextAt = at;
                    nextPrayer = o.optString("prayer", "");
                }
                if (ids.length() > 0) ids.append(',');
                ids.append(id);
                count++;
            }
        } catch (JSONException | SecurityException e) {
            // a broken plan or a refused alarm: the app sends a new plan the next time it opens
        }
        sp.edit().putString(KEY_IDS, ids.toString()).putLong(KEY_NEXT_AT, nextAt).putString(KEY_NEXT_PRAYER, nextPrayer).apply();
        return count;
    }
}
