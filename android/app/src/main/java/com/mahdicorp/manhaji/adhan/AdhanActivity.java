package com.mahdicorp.manhaji.adhan;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Typeface;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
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
    private static WeakReference<AdhanActivity> shown = new WeakReference<>(null);

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable close = this::finish;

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
            getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            handler.postDelayed(close, ALERT_SHOW_MS);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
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
        page.addView(button(alert ? "حسناً" : "إيقاف", true, v -> {
            if (!alert) stopAdhan();
            finish();
        }));
        page.addView(button("افتح منهاجي", false, v -> {
            Intent open = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            if (!alert) open.putExtra(AdhanService.EXTRA_PRAYER, str(i, AdhanService.EXTRA_PRAYER)).putExtra(AdhanService.EXTRA_AT, i.getLongExtra(AdhanService.EXTRA_AT, System.currentTimeMillis()));
            startActivity(open);
            finish();
        }));
        setContentView(page);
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
        if (shown.get() == this) shown = new WeakReference<>(null);
        super.onDestroy();
    }
}
