package __PKG__;

import android.app.AlarmManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Arrays;

@CapacitorPlugin(name = "OfficesFocus")
public class OfficesFocusPlugin extends Plugin {

    @Override
    public void load() {
        super.load();
        installDynamicShortcuts(getContext());
    }

    private void installDynamicShortcuts(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N_MR1 || ctx == null) return;
        try {
            ShortcutManager sm = ctx.getSystemService(ShortcutManager.class);
            if (sm == null) return;
            ShortcutInfo s1 = buildShortcut(ctx, "sc_speed", "تسجيل 30ث", "speed", android.R.drawable.ic_menu_edit);
            ShortcutInfo s2 = buildShortcut(ctx, "sc_focus", "تركيز 25د", "focus", android.R.drawable.ic_lock_idle_alarm);
            ShortcutInfo s3 = buildShortcut(ctx, "sc_spend", "بيت المال", "spending", android.R.drawable.ic_menu_agenda);
            ShortcutInfo s4 = buildShortcut(ctx, "sc_voice", "تسجيل صوتي", "voice", android.R.drawable.ic_btn_speak_now);
            sm.setDynamicShortcuts(Arrays.asList(s1, s2, s3, s4));
        } catch (Exception ignored) {}
    }

    private ShortcutInfo buildShortcut(Context ctx, String id, String label, String route, int iconRes) {
        Intent intent = new Intent(ctx, MainActivity.class);
        intent.setAction(Intent.ACTION_VIEW);
        intent.putExtra("widget_route", route);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return new ShortcutInfo.Builder(ctx, id)
                .setShortLabel(label)
                .setLongLabel(label)
                .setIcon(Icon.createWithResource(ctx, iconRes))
                .setIntent(intent)
                .build();
    }

    @PluginMethod
    public void startFocusService(PluginCall call) {
        Context ctx = getContext();
        int durSec = call.getInt("durationSec", 1500);
        String officeName = call.getString("officeName", "جلسة تركيز — المكاتب 11");
        try {
            Intent intent = new Intent(ctx, OfficesFocusService.class);
            intent.setAction(OfficesFocusService.ACT_START);
            intent.putExtra("durationSec", durSec);
            intent.putExtra("officeName", officeName);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ctx.startForegroundService(intent);
            } else {
                ctx.startService(intent);
            }
            JSObject ret = new JSObject();
            ret.put("started", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("FOCUS_START_ERR: " + e.getMessage());
        }
    }

    @PluginMethod
    public void pauseFocusService(PluginCall call) {
        Context ctx = getContext();
        try {
            Intent intent = new Intent(ctx, OfficesFocusService.class);
            intent.setAction(OfficesFocusService.ACT_PAUSE);
            ctx.startService(intent);
            JSObject ret = new JSObject();
            ret.put("paused", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("FOCUS_PAUSE_ERR: " + e.getMessage());
        }
    }

    @PluginMethod
    public void stopFocusService(PluginCall call) {
        Context ctx = getContext();
        try {
            Intent intent = new Intent(ctx, OfficesFocusService.class);
            intent.setAction(OfficesFocusService.ACT_STOP);
            ctx.startService(intent);
            JSObject ret = new JSObject();
            ret.put("stopped", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("FOCUS_STOP_ERR: " + e.getMessage());
        }
    }

    @PluginMethod
    public void getFocusServiceState(PluginCall call) {
        Context ctx = getContext();
        SharedPreferences sp = ctx.getSharedPreferences(OfficesFocusService.FOCUS_PREFS, Context.MODE_PRIVATE);
        JSObject ret = new JSObject();
        ret.put("running", sp.getBoolean("running", false));
        ret.put("paused", sp.getBoolean("paused", false));
        ret.put("remainingSec", sp.getInt("remainingSec", 0));
        ret.put("officeName", sp.getString("officeName", ""));
        ret.put("completedPending", sp.getBoolean("completedPending", false));
        call.resolve(ret);
    }

    @PluginMethod
    public void scheduleExactAlarm(PluginCall call) {
        Context ctx = getContext();
        int id = call.getInt("id", 4801);
        long delaySec = call.getInt("delaySec", 60);
        String title = call.getString("title", "منظومة المكاتب 11");
        String body = call.getString("body", "");
        String route = call.getString("route", "today");
        String tag = call.getString("tag", "");
        long triggerAt = System.currentTimeMillis() + (Math.max(5L, delaySec) * 1000L);
        boolean ok = OfficesAlarmReceiver.scheduleAlarm(ctx, id, triggerAt, title, body, route, tag);
        JSObject ret = new JSObject();
        ret.put("scheduled", ok);
        ret.put("triggerAt", triggerAt);
        call.resolve(ret);
    }

    @PluginMethod
    public void cancelExactAlarm(PluginCall call) {
        int id = call.getInt("id", 4801);
        OfficesAlarmReceiver.cancelAlarm(getContext(), id);
        JSObject ret = new JSObject();
        ret.put("cancelled", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void canScheduleExactAlarms(PluginCall call) {
        boolean granted = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager am = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
            granted = (am != null && am.canScheduleExactAlarms());
        }
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void openBatterySettings(PluginCall call) {
        Context ctx = getContext();
        boolean ignoring = false;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
                if (pm != null) ignoring = pm.isIgnoringBatteryOptimizations(ctx.getPackageName());
            }
            Intent intent = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(intent);
        } catch (Exception e) {
            try {
                Intent fallback = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx.getPackageName()));
                fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(fallback);
            } catch (Exception ignored) {}
        }
        JSObject ret = new JSObject();
        ret.put("opened", true);
        ret.put("alreadyIgnoring", ignoring);
        call.resolve(ret);
    }
}
