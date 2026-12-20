package com.mahdicorp.manhaji.adhan;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import androidx.core.content.ContextCompat;

/**
 * Wakes at an adhan's minute and starts the adhan (D-ADHAN-1). After the phone restarts, the app is updated or the
 * exact-alarm switch changes, it sets the plan again.
 */
public class AdhanReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        String a = i.getAction();
        if (AdhanScheduler.ACTION.equals(a) && AdhanActivity.KIND_ALERT.equals(i.getStringExtra(AdhanActivity.EXTRA_KIND))) {
            // D-WAKE-1: a reminder: banner with its sound, full-screen page over a locked phone, screen lit
            AlertNotice.show(c, i, i.getIntExtra(AdhanScheduler.KEY_ID, 0));
            return;
        }
        if (AdhanScheduler.ACTION.equals(a)) {
            Intent s = new Intent(c, AdhanService.class).putExtras(i);
            try {
                ContextCompat.startForegroundService(c, s);
            } catch (RuntimeException e) {
                // Android refused to start the adhan sound now: show the adhan page and banner without it
                AdhanService.notifyOnly(c, i);
                AdhanScheduler.note(c, "blocked");
            }
            // D-REMIND-2: the plan is set again after each adhan, so an alarm the phone dropped comes back
            AdhanScheduler.apply(c);
            return;
        }
        AdhanScheduler.apply(c);
    }
}
