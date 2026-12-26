package com.jamal.mizanaccounting;

import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.core.app.NotificationCompat;

public class MizanReminderReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (ctx == null) return;
        MizanExperiencePlugin.ensureNotificationChannels(ctx);
        String title = intent != null ? intent.getStringExtra("title") : null;
        String body = intent != null ? intent.getStringExtra("body") : null;
        String route = intent != null ? intent.getStringExtra("route") : null;
        if (title == null) title = "وقت المراجعة في الميزان المحاسبي";
        if (body == null) body = "اضغط لفتح بطاقاتك المستحقة ومتابعة دراستك.";
        if (route == null) route = "sm2";

        if (MizanExperiencePlugin.hasNotificationPermission(ctx)) {
            Intent tap = new Intent(ctx, MainActivity.class);
            tap.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            tap.putExtra("mizan_route", route);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
            PendingIntent pi = PendingIntent.getActivity(ctx, 7591, tap, flags);

            NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, MizanExperiencePlugin.CH_STUDY)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setAutoCancel(true)
                .setContentIntent(pi);

            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.notify(7590, b.build());
        }

        SharedPreferences sp = ctx.getSharedPreferences(MizanExperiencePlugin.PREFS_NAME, Context.MODE_PRIVATE);
        if (sp.getBoolean("rem_enabled", false)) {
            MizanExperiencePlugin.applyDailyAlarm(
                ctx, true,
                sp.getInt("rem_hour", 20),
                sp.getInt("rem_minute", 0),
                sp.getString("rem_title", title),
                sp.getString("rem_body", body),
                sp.getString("rem_route", route)
            );
        }
    }
}
