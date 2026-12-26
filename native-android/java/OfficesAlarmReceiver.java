package __PKG__;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import org.json.JSONObject;

public class OfficesAlarmReceiver extends BroadcastReceiver {
    public static final String ALARMS_PREFS = "Offices11ExactAlarms";
    public static final String CHANNEL_ID = "off11_exact_actions_v48";

    public static void ensureChannel(Context ctx) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null && nm.getNotificationChannel(CHANNEL_ID) == null) {
                NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID,
                    "تذكيرات المكاتب التفاعلية",
                    NotificationManager.IMPORTANCE_HIGH
                );
                ch.setDescription("تنبيهات دقيقة مقاومة لتوفير البطارية مع أزرار تنفيذ فوري وتأجيل");
                ch.enableVibration(true);
                nm.createNotificationChannel(ch);
            }
        }
    }

    public static boolean scheduleAlarm(Context ctx, int reqCode, long triggerAtMillis, String title, String body, String route, String actionTag) {
        try {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return false;

            Intent intent = new Intent(ctx, OfficesAlarmReceiver.class);
            intent.setAction("com.offices11.EXACT_ALARM_" + reqCode);
            intent.putExtra("notif_id", reqCode);
            intent.putExtra("title", title == null ? "منظومة المكاتب 11" : title);
            intent.putExtra("body", body == null ? "" : body);
            intent.putExtra("route", route == null ? "today" : route);
            intent.putExtra("action_tag", actionTag == null ? "" : actionTag);

            PendingIntent pi = PendingIntent.getBroadcast(
                ctx, reqCode, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            boolean useExact = true;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                useExact = am.canScheduleExactAlarms();
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                if (useExact) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi);
                } else {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi);
                }
            } else {
                am.setExact(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi);
            }

            SharedPreferences sp = ctx.getSharedPreferences(ALARMS_PREFS, Context.MODE_PRIVATE);
            JSONObject obj = new JSONObject();
            obj.put("id", reqCode);
            obj.put("at", triggerAtMillis);
            obj.put("title", title == null ? "" : title);
            obj.put("body", body == null ? "" : body);
            obj.put("route", route == null ? "today" : route);
            obj.put("tag", actionTag == null ? "" : actionTag);
            sp.edit().putString("alarm_" + reqCode, obj.toString()).apply();
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    public static void cancelAlarm(Context ctx, int reqCode) {
        try {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            Intent intent = new Intent(ctx, OfficesAlarmReceiver.class);
            intent.setAction("com.offices11.EXACT_ALARM_" + reqCode);
            PendingIntent pi = PendingIntent.getBroadcast(
                ctx, reqCode, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            if (am != null) am.cancel(pi);
            ctx.getSharedPreferences(ALARMS_PREFS, Context.MODE_PRIVATE).edit().remove("alarm_" + reqCode).apply();
        } catch (Exception ignored) {}
    }

    public static void restoreAllAlarms(Context ctx) {
        try {
            SharedPreferences sp = ctx.getSharedPreferences(ALARMS_PREFS, Context.MODE_PRIVATE);
            long now = System.currentTimeMillis();
            for (String key : sp.getAll().keySet()) {
                if (!key.startsWith("alarm_")) continue;
                String raw = sp.getString(key, null);
                if (raw == null) continue;
                JSONObject obj = new JSONObject(raw);
                long at = obj.optLong("at", 0L);
                int id = obj.optInt("id", 0);
                if (at > now + 2000L && id != 0) {
                    scheduleAlarm(
                        ctx, id, at,
                        obj.optString("title", "منظومة المكاتب 11"),
                        obj.optString("body", ""),
                        obj.optString("route", "today"),
                        obj.optString("tag", "")
                    );
                } else {
                    sp.edit().remove(key).apply();
                }
            }
        } catch (Exception ignored) {}
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        int nid = intent.getIntExtra("notif_id", 4800);
        String title = intent.getStringExtra("title");
        String body = intent.getStringExtra("body");
        String route = intent.getStringExtra("route");
        String tag = intent.getStringExtra("action_tag");

        context.getSharedPreferences(ALARMS_PREFS, Context.MODE_PRIVATE).edit().remove("alarm_" + nid).apply();
        ensureChannel(context);

        PendingIntent openPi = OfficesWidgetProvider.makeRouteIntent(context, 700 + (nid % 100), route == null ? "today" : route);

        Intent doneIntent = new Intent(context, OfficesActionReceiver.class);
        doneIntent.setAction(OfficesActionReceiver.ACTION_NOTIF_DONE);
        doneIntent.putExtra("notif_id", nid);
        doneIntent.putExtra("action_tag", tag == null ? "" : tag);
        PendingIntent donePi = PendingIntent.getBroadcast(
            context, 800 + (nid % 100), doneIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent snoozeIntent = new Intent(context, OfficesActionReceiver.class);
        snoozeIntent.setAction(OfficesActionReceiver.ACTION_NOTIF_SNOOZE);
        snoozeIntent.putExtra("notif_id", nid);
        snoozeIntent.putExtra("title", title == null ? "" : title);
        snoozeIntent.putExtra("body", body == null ? "" : body);
        snoozeIntent.putExtra("route", route == null ? "today" : route);
        snoozeIntent.putExtra("action_tag", tag == null ? "" : tag);
        PendingIntent snoozePi = PendingIntent.getBroadcast(
            context, 900 + (nid % 100), snoozeIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Notification.Builder nb = (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
            ? new Notification.Builder(context, CHANNEL_ID)
            : new Notification.Builder(context);

        nb.setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
          .setContentTitle((title == null || title.isEmpty()) ? "منظومة المكاتب 11" : title)
          .setContentText((body == null || body.isEmpty()) ? "اضغط للمتابعة أو نفّذ مباشرة" : body)
          .setAutoCancel(true)
          .setContentIntent(openPi);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            nb.addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_send, "✓ تم التنفيذ", donePi).build());
            nb.addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_recent_history, "⏰ تأجيل 30د", snoozePi).build());
        }

        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            try { nm.notify(nid, nb.build()); } catch (Exception ignored) {}
        }
    }
}
