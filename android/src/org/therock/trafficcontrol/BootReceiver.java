package org.therock.trafficcontrol;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Opens the calendar automatically when the Fire Stick powers on. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        Intent open = new Intent(context, MainActivity.class);
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        context.startActivity(open);
    }
}
