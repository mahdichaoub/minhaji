package com.mahdicorp.manhaji;

import android.content.res.Configuration;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.drawable.Drawable;
import android.os.Build;
import android.view.View;
import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * The phone's two bars take the app's colours, never white (D-BARS-1). The page (src/native/bars.ts) sends the
 * top colour (the green header) and the bottom colour (what the page shows at its bottom edge). They are used:
 * - behind the bars when the web view cannot draw under them (Capacitor then pads the window, and the window's own
 *   ground shows there: it is painted top colour above the middle and bottom colour below it);
 * - as the bar colours on Android 14 and below, where the phone paints the bars itself;
 * - for the bar icons: light on a dark colour, dark on a light one.
 * Android's see-through grey veil over the 3-button bar is turned off, so the page's own colour shows there.
 */
@CapacitorPlugin(name = "Bars")
public class BarsPlugin extends Plugin {

    private static final int EMERALD = 0xFF063F35; // the opening's ground, until the page sends its colours

    private int top = EMERALD;
    private int bottom = EMERALD;
    private boolean lightTopIcons = true;
    private boolean lightBottomIcons = true;

    @Override
    public void load() {
        super.load();
        getActivity().runOnUiThread(this::apply);
    }

    @PluginMethod
    public void paint(PluginCall call) {
        try {
            top = Color.parseColor(call.getString("top", "#063F35"));
            bottom = Color.parseColor(call.getString("bottom", "#063F35"));
        } catch (IllegalArgumentException e) {
            call.reject("Not a colour");
            return;
        }
        lightTopIcons = Boolean.TRUE.equals(call.getBoolean("lightTopIcons", true));
        lightBottomIcons = Boolean.TRUE.equals(call.getBoolean("lightBottomIcons", true));
        getActivity().runOnUiThread(() -> {
            apply();
            call.resolve();
        });
    }

    // Capacitor's own SystemBars resets the window ground and the icons when the phone's setup changes: paint again after it.
    @Override
    protected void handleOnConfigurationChanged(Configuration newConfig) {
        super.handleOnConfigurationChanged(newConfig);
        getActivity().getWindow().getDecorView().post(this::apply);
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        getActivity().getWindow().getDecorView().post(this::apply);
    }

    @SuppressWarnings("deprecation")
    private void apply() {
        Window window = getActivity().getWindow();
        View decor = window.getDecorView();
        decor.setBackground(new TwoBands(top, bottom));
        // Android 14 and below paint the bars themselves (Android 15 and up ignore these two and draw the page there).
        window.setStatusBarColor(top);
        window.setNavigationBarColor(bottom);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.setStatusBarContrastEnforced(false);
            window.setNavigationBarContrastEnforced(false);
        }
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(window, decor);
        bars.setAppearanceLightStatusBars(!lightTopIcons);
        bars.setAppearanceLightNavigationBars(!lightBottomIcons);
    }

    /** The window's ground: the top colour on the upper half, the bottom colour on the lower half. */
    static final class TwoBands extends Drawable {

        private final Paint paint = new Paint();
        private final int top;
        private final int bottom;

        TwoBands(int top, int bottom) {
            this.top = top;
            this.bottom = bottom;
        }

        @Override
        public void draw(Canvas canvas) {
            Rect b = getBounds();
            int middle = b.top + b.height() / 2;
            paint.setColor(top);
            canvas.drawRect(b.left, b.top, b.right, middle, paint);
            paint.setColor(bottom);
            canvas.drawRect(b.left, middle, b.right, b.bottom, paint);
        }

        @Override
        public void setAlpha(int alpha) {}

        @Override
        public void setColorFilter(ColorFilter filter) {}

        @Override
        public int getOpacity() {
            return PixelFormat.OPAQUE;
        }
    }
}
