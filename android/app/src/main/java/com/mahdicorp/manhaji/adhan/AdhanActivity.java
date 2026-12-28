package com.mahdicorp.manhaji.adhan;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.graphics.Typeface;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import com.mahdicorp.manhaji.MainActivity;
import com.mahdicorp.manhaji.R;
import java.lang.ref.WeakReference;

/**
 * D-WAKE-1: the full-screen page of an adhan or an alert. Android opens it from the notification's full-screen intent
 * when the phone is locked or its screen is off: it lights the screen and shows over the lock screen at once (a plain
 * native page, no web view to load). The adhan page has «إيقاف»; an alert's page has «حسناً». Both can open the app.
 * The adhan page stays lit while the adhan plays and closes when it ends; an alert's page closes after a minute.
 */
public class AdhanActivity extends Activity {
    static final String EXTRA_KIND = "manhaji.adhan.kind";
    static final String KIND_ALERT = "alert";
    private static final long ALERT_SHOW_MS = 60_000L;
    /** D-WAKE-2: the adhan closes its own page; this is only the longest it may stay lit (as the service's 6 minutes). */
    private static final long ADHAN_SHOW_MS = 6 * 60_000L;
    /** D-ALERTS-5: an alert rings this long at most (until «حسناً» or «افتح منهاجي»). */
    private static final long ALERT_RING_MS = 30_000L;
    private static final long[] ALERT_BUZZ = {0, 500, 400, 500, 1200};
    private static WeakReference<AdhanActivity> shown = new WeakReference<>(null);

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable close = this::finish;
    private final Runnable hush = this::quiet;
    private MediaPlayer player;
    private Vibrator buzzer;
    private int ringingId = -1;

    /** Closes the adhan page when the adhan ends (called by AdhanService). */
    static void closeAdhan() {
        AdhanActivity a = shown.get();
        if (a != null && !a.isAlert()) a.runOnUiThread(a::finish);
    }

    private boolean isAlert() {
        return KIND_ALERT.equals(getIntent().getStringExtra(EXTRA_KIND));
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        wake();
        show(getIntent());
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        show(i);
    }

    /** Over the lock screen, screen on (before the page is drawn, so the phone wakes for it). */
    private void wake() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
    }

    private static String str(Intent i, String k) {
        String v = i.getStringExtra(k);
        return v == null ? "" : v;
    }

    private TextView text(String s, float sp, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        t.setTextColor(color);
        t.setGravity(Gravity.CENTER);
        t.setLineSpacing(0, 1.3f);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setPadding(0, dp(8), 0, dp(8));
        return t;
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    private Button button(String s, boolean main, View.OnClickListener go) {
        Button b = new Button(this);
        b.setText(s);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        b.setAllCaps(false);
        b.setMinHeight(dp(56));
        b.setTextColor(getColor(main ? R.color.splash_background : R.color.adhan_page_text));
        b.setBackgroundColor(getColor(main ? R.color.adhan_page_gold : R.color.adhan_page_soft));
        b.setOnClickListener(go);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(14);
        b.setLayoutParams(lp);
        return b;
    }

    private void show(Intent i) {
        boolean alert = isAlert();
        handler.removeCallbacks(close);
        if (alert) {
            // D-ALERTS-5: the page stays lit and rings the alert like an alarm (the same alert opened twice rings once)
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            handler.postDelayed(close, ALERT_SHOW_MS);
            int id = i.getIntExtra(AdhanScheduler.KEY_ID, 0);
            if (id != ringingId || player == null && buzzer == null) {
                quiet();
                ringingId = id;
                ring(str(i, AlertNotice.EXTRA_CHANNEL));
            }
        } else {
            quiet();
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            // D-WAKE-2: on a silent phone no sound ends, so nothing would close the page and the screen would stay lit
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            boolean silent = am != null && am.getRingerMode() == AudioManager.RINGER_MODE_SILENT;
            handler.postDelayed(close, silent ? ALERT_SHOW_MS : ADHAN_SHOW_MS);
        }
        shown = new WeakReference<>(this);
        LinearLayout page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);
        page.setGravity(Gravity.CENTER);
        page.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        page.setBackgroundColor(getColor(R.color.splash_background));
        page.setPadding(dp(28), dp(40), dp(28), dp(40));
        page.addView(text(alert ? "منهاجي" : "الأذان", 18, getColor(R.color.adhan_page_gold), false));
        page.addView(text(str(i, AdhanService.EXTRA_TITLE), 30, getColor(R.color.adhan_page_text), true));
        page.addView(text(str(i, AdhanService.EXTRA_BODY), 19, getColor(R.color.adhan_page_text), false));
        String go = alert ? str(i, AlertNotice.EXTRA_OPEN) : "";
        String goLabel = str(i, AlertNotice.EXTRA_OPEN_LABEL);
        if (!go.isEmpty()) {
            // D-ADHKAR-START-1: «اقرأ الأذكار» opens that adhkar list in the app; «لاحقاً» closes the page
            page.addView(button(goLabel.isEmpty() ? "افتح منهاجي" : goLabel, true, v -> {
                startActivity(new Intent(this, MainActivity.class)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP)
                    .putExtra(AlertNotice.EXTRA_OPEN_MARK, "page:" + System.currentTimeMillis())
                    .putExtra(AlertNotice.EXTRA_OPEN, go));
                quiet();
                finish();
            }));
            page.addView(button("لاحقاً", false, v -> {
                quiet();
                finish();
            }));
            setContentView(page);
            return;
        }
        page.addView(button(alert ? "حسناً" : "إيقاف", true, v -> {
            if (!alert) stopAdhan();
            quiet();
            finish();
        }));
        page.addView(button("افتح منهاجي", false, v -> {
            Intent open = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            if (!alert) open.putExtra(AdhanService.EXTRA_PRAYER, str(i, AdhanService.EXTRA_PRAYER)).putExtra(AdhanService.EXTRA_AT, i.getLongExtra(AdhanService.EXTRA_AT, System.currentTimeMillis()));
            startActivity(open);
            quiet();
            finish();
        }));
        setContentView(page);
    }

    /**
     * D-ALERTS-5: rings the alert as an alarm: «نغمة منهاجي» or the phone's own sound, looping, with vibration («اهتزاز
     * فقط»: vibration only). On vibrate mode it rings too, like the adhan; on silent it stays quiet.
     */
    private void ring(String channel) {
        AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        int mode = am == null ? AudioManager.RINGER_MODE_NORMAL : am.getRingerMode();
        if (mode == AudioManager.RINGER_MODE_SILENT) return;
        buzz();
        if (AlertNotice.VIBRATE.equals(channel)) {
            handler.postDelayed(hush, ALERT_RING_MS);
            return;
        }
        Uri sound = AlertNotice.PHONE.equals(channel)
            ? RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
            : AlertNotice.toneUri(this, AlertNotice.tone(this)); // D-ALERT-TONE-1: the tone chosen on the phone card
        try {
            MediaPlayer p = new MediaPlayer();
            p.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build());
            p.setDataSource(this, sound);
            p.setLooping(true);
            p.prepare();
            p.start();
            player = p;
        } catch (Exception e) {
            // the sound could not start: the vibration still calls
        }
        handler.postDelayed(hush, ALERT_RING_MS);
    }

    @SuppressWarnings("deprecation")
    private void buzz() {
        Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
        if (v == null || !v.hasVibrator()) return;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) v.vibrate(VibrationEffect.createWaveform(ALERT_BUZZ, 0));
            else v.vibrate(ALERT_BUZZ, 0);
            buzzer = v;
        } catch (RuntimeException ignored) {
            // no vibration on this phone
        }
    }

    /** Stops the alert's sound and vibration (the page may stay a little longer, lit no more). */
    private void quiet() {
        handler.removeCallbacks(hush);
        if (player != null) {
            try {
                player.stop();
            } catch (RuntimeException ignored) {
                // already stopped
            }
            player.release();
            player = null;
        }
        if (buzzer != null) {
            buzzer.cancel();
            buzzer = null;
        }
        if (!isFinishing()) getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    private void stopAdhan() {
        try {
            startService(new Intent(this, AdhanService.class).setAction(AdhanService.STOP));
        } catch (RuntimeException ignored) {
            // nothing is playing
        }
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacks(close);
        quiet();
        if (shown.get() == this) shown = new WeakReference<>(null);
        super.onDestroy();
    }
}
