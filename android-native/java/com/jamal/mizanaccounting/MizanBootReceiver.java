package com.jamal.mizanaccounting;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

public class MizanBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (intent == null || !Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) return;
        SharedPreferences sp = ctx.getSharedPreferences(MizanExperiencePlugin.PREFS_NAME, Context.MODE_PRIVATE);
        if (sp.getBoolean("rem_enabled", false)) {
            MizanExperiencePlugin.applyDailyAlarm(
                ctx, true,
                sp.getInt("rem_hour", 20),
                sp.getInt("rem_minute", 0),
                sp.getString("rem_title", "وقت المراجعة في الميزان المحاسبي"),
                sp.getString("rem_body", "لديك بطاقات SM-2 ودراسات بانتظارك."),
                sp.getString("rem_route", "sm2")
            );
        }
    }
}
