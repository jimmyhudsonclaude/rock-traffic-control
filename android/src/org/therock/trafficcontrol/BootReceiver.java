package org.therock.trafficcontrol;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Handler;
import android.os.Looper;

/**
 * Opens the calendar automatically when the box powers on.
 * Google TV's home screen finishes loading a little after startup and can cover the app,
 * so it also reopens itself 15, 40, and 90 seconds later. Reopening an open app is harmless.
 */
public class BootReceiver extends BroadcastReceiver {
    private static final Handler HANDLER = new Handler(Looper.getMainLooper());

    @Override
    public void onReceive(Context context, Intent intent) {
        final Context app = context.getApplicationContext();
        open(app);
        for (long secs : new long[] { 15, 40, 90 }) {
            HANDLER.postDelayed(() -> open(app), secs * 1000L);
        }
    }

    static void open(Context context) {
        Intent open = new Intent(context, MainActivity.class);
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
        try { context.startActivity(open); } catch (Exception ignored) { /* next try will retry */ }
    }
}
