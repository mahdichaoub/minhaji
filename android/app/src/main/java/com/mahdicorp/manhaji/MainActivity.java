package com.mahdicorp.manhaji;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import com.mahdicorp.manhaji.adhan.AdhanPlugin;

/**
 * The Android shell (S13). The phone's back button closes the top view first (R14): each open page, sheet or
 * full-screen view adds one history entry in the app (src/ui/back.tsx), so back goes one entry back in the web
 * view. Only on Home, with nothing open, does back leave the app, as in any Android app.
 * The app's own adhan link (D-ADHAN-1) the bar colours (D-BARS-1) and the phone copy
 * of the progress (D-KEEP-1) are registered here.
 */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(BarsPlugin.class);
        registerPlugin(KeepPlugin.class);
        registerPlugin(AdhanPlugin.class);
        super.onCreate(savedInstanceState);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView view = getBridge() != null ? getBridge().getWebView() : null;
                if (view != null && view.canGoBack()) {
                    view.goBack();
                } else {
                    // nothing open: let Android do its usual back (the app goes to the background)
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                    setEnabled(true);
                }
            }
        });
    }
}
