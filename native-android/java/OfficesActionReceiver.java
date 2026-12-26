package __PKG__;

import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import org.json.JSONArray;
import org.json.JSONObject;

public class OfficesActionReceiver extends BroadcastReceiver {
    public static final String ACTION_WIDGET_QUICK_CHECK = "com.offices11.ACTION_WIDGET_QUICK_CHECK";
    public static final String ACTION_WIDGET_TOGGLE_SHIELD = "com.offices11.ACTION_WIDGET_TOGGLE_SHIELD";
    public static final String ACTION_NOTIF_DONE = "com.offices11.ACTION_NOTIF_DONE";
    public static final String ACTION_NOTIF_SNOOZE = "com.offices11.ACTION_NOTIF_SNOOZE";
    public static final String ACTION_WIDGET_COMPLETE_TASK = "com.offices11.ACTION_WIDGET_COMPLETE_TASK";
    public static final String ACTION_NOTIF_REPLY = "com.offices11.ACTION_NOTIF_REPLY";
    public static final String KEY_REPLY_TEXT = "offices11_reply_text";
    public static final String KEY_PENDING_ACTIONS = "pending_widget_actions";

    public static void queueAction(Context ctx, String type, String extra) {
        try {
            SharedPreferences prefs = ctx.getSharedPreferences(OfficesWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE);
            String raw = prefs.getString(KEY_PENDING_ACTIONS, "[]");
            JSONArray arr = new JSONArray(raw);
            JSONObject item = new JSONObject();
            item.put("type", type);
            item.put("extra", extra == null ? "" : extra);
            item.put("ts", System.currentTimeMillis());
            arr.put(item);
            prefs.edit().putString(KEY_PENDING_ACTIONS, arr.toString()).apply();
        } catch (Exception ignored) {}
    }

    public static void pulseHaptic(Context ctx, long ms) {
        try {
            Vibrator vib = null;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager vm = (VibratorManager) ctx.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                if (vm != null) vib = vm.getDefaultVibrator();
            } else {
                vib = (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
            }
            if (vib != null && vib.hasVibrator()) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vib.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE));
                } else {
                    vib.vibrate(ms);
                }
            }
        } catch (Exception ignored) {}
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || intent.getAction() == null) return;
        String act = intent.getAction();
        SharedPreferences prefs = context.getSharedPreferences(OfficesWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE);

        if (ACTION_WIDGET_QUICK_CHECK.equals(act)) {
            int curPct = prefs.getInt("pct", 0);
            int nextPct = curPct < 0 ? 10 : Math.min(100, curPct + 10);
            int qCount = prefs.getInt("quickCheckCount", 0) + 1;
            prefs.edit()
                .putInt("pct", nextPct)
                .putString("pctText", nextPct + "%")
                .putInt("quickCheckCount", qCount)
                .putString("topOffice", "✓ تم تسجيل +" + qCount + " إنجاز فوري من الشاشة الرئيسية")
                .apply();
            queueAction(context, "quick_check_priority", prefs.getString("topOfficeId", ""));
            pulseHaptic(context, 38L);
            OfficesWidgetProvider.refreshAll(context);
        } else if (ACTION_WIDGET_TOGGLE_SHIELD.equals(act)) {
            boolean cur = prefs.getBoolean("emergencyShieldActive", false);
            boolean next = !cur;
            prefs.edit()
                .putBoolean("emergencyShieldActive", next)
                .putString("topOffice", next ? "🛡️ درع الطوارئ نشط الآن (الحد الأدنى)" : "✓ تم إيقاف درع الطوارئ")
                .apply();
            queueAction(context, "toggle_shield", next ? "1" : "0");
            pulseHaptic(context, 55L);
            OfficesWidgetProvider.refreshAll(context);
        } else if (ACTION_NOTIF_DONE.equals(act)) {
            int nid = intent.getIntExtra("notif_id", 0);
            String tag = intent.getStringExtra("action_tag");
            if (nid != 0) {
                NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) nm.cancel(nid);
            }
            queueAction(context, "notif_done", tag == null ? "" : tag);
            pulseHaptic(context, 40L);
            OfficesWidgetProvider.refreshAll(context);
        } else if (ACTION_WIDGET_COMPLETE_TASK.equals(act)) {
            queueAction(context, "complete_next_task", "");
            pulseHaptic(context, 42L);
            OfficesWidgetProvider.refreshAll(context);
        } else if (ACTION_NOTIF_REPLY.equals(act)) {
            android.os.Bundle remoteInput = android.app.RemoteInput.getResultsFromIntent(intent);
            if (remoteInput != null) {
                CharSequence reply = remoteInput.getCharSequence(KEY_REPLY_TEXT);
                if (reply != null && reply.length() > 0) {
                    queueAction(context, "notif_quick_note", reply.toString());
                }
            }
            int nid = intent.getIntExtra("notif_id", 0);
            if (nid != 0) {
                NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) nm.cancel(nid);
            }
            pulseHaptic(context, 40L);
        } else if (ACTION_NOTIF_SNOOZE.equals(act)) {
            int nid = intent.getIntExtra("notif_id", 0);
            String title = intent.getStringExtra("title");
            String body = intent.getStringExtra("body");
            String route = intent.getStringExtra("route");
            String tag = intent.getStringExtra("action_tag");
            if (nid != 0) {
                NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) nm.cancel(nid);
            }
            long snoozeAt = System.currentTimeMillis() + (30L * 60L * 1000L);
            OfficesAlarmReceiver.scheduleAlarm(
                context,
                nid == 0 ? 4801 : nid,
                snoozeAt,
                (title == null || title.isEmpty()) ? "⏰ تذكير مؤجّل — المكاتب 11" : title,
                (body == null || body.isEmpty()) ? "مضت 30 دقيقة منذ التأجيل — تفضل بالتنفيذ" : body,
                route == null ? "today" : route,
                tag == null ? "" : tag
            );
            pulseHaptic(context, 30L);
        }
    }
}
