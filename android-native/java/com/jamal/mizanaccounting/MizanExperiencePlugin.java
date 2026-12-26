package com.jamal.mizanaccounting;

import android.Manifest;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.provider.Settings;

import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.Arrays;
import java.util.Calendar;
import java.util.List;

@CapacitorPlugin(
    name = "MizanExperience",
    permissions = {
        @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
    }
)
public class MizanExperiencePlugin extends Plugin {

    public static final String PREFS_NAME = "mizan_neon_v75_native";
    public static final String CH_STUDY = "mizan_study_reminders";
    public static final String CH_SM2 = "mizan_sm2_review";
    public static final String CH_ALERTS = "mizan_alerts";

    // MainActivity stays ALWAYS enabled so widgets, notifications & aliases NEVER brick!
    private static final List<String> ALLOWED_ALIASES = Arrays.asList(
        "AliasIcon01", "AliasIcon02", "AliasIcon03", "AliasIcon04", "AliasIcon05",
        "AliasIcon06", "AliasIcon07", "AliasIcon08", "AliasIcon09", "AliasIcon10"
    );

    private Ringtone activeRingtone = null;

    // Null-safe Parameter Extractors (prevents NPE on Capacitor 6 boxed return types)
    private static int safeInt(PluginCall call, String key, int defVal) {
        Integer v = call.getInt(key, defVal);
        return v != null ? v : defVal;
    }

    private static float safeFloat(PluginCall call, String key, float defVal) {
        Float v = call.getFloat(key, defVal);
        return v != null ? v : defVal;
    }

    private static boolean safeBool(PluginCall call, String key, boolean defVal) {
        Boolean v = call.getBoolean(key, defVal);
        return v != null ? v : defVal;
    }

    private static String safeStr(PluginCall call, String key, String defVal) {
        String v = call.getString(key, defVal);
        return (v != null && !v.trim().isEmpty()) ? v : defVal;
    }

    public static boolean hasNotificationPermission(Context ctx) {
        if (ctx == null) return false;
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return true;
        return ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void load() {
        super.load();
        ensureNotificationChannels(getContext());
    }

    public static void ensureNotificationChannels(Context ctx) {
        if (ctx == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        Uri defSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
        AudioAttributes audioAttr = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build();

        NotificationChannel study = new NotificationChannel(CH_STUDY, "تذكيرات الدراسة اليومية", NotificationManager.IMPORTANCE_HIGH);
        study.setDescription("تنبيهات يومية للعودة للقراءة ومتابعة التخصصات");
        study.setSound(defSound, audioAttr);
        study.enableVibration(true);
        study.setVibrationPattern(new long[]{0, 140, 90, 140});

        NotificationChannel sm2 = new NotificationChannel(CH_SM2, "مراجعة البطاقات المتباعدة SM-2", NotificationManager.IMPORTANCE_DEFAULT);
        sm2.setDescription("تذكير لطيف بالبطاقات المستحقة للمراجعة");
        sm2.setSound(defSound, audioAttr);
        sm2.enableVibration(true);
        sm2.setVibrationPattern(new long[]{0, 90, 60, 90});

        NotificationChannel alerts = new NotificationChannel(CH_ALERTS, "تنبيهات المكتبة والنسخ الاحتياطي", NotificationManager.IMPORTANCE_DEFAULT);
        alerts.setDescription("تأكيدات المزامنة السحابية واكتمال التحميل");
        alerts.setSound(defSound, audioAttr);
        alerts.enableVibration(true);

        nm.createNotificationChannel(study);
        nm.createNotificationChannel(sm2);
        nm.createNotificationChannel(alerts);
    }

    @PluginMethod
    public void getLaunchRoute(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("route", MainActivity.pendingLaunchRoute != null ? MainActivity.pendingLaunchRoute : "");
        MainActivity.pendingLaunchRoute = "";
        call.resolve(ret);
    }

    // ==================== 1. AUDIO SYSTEM DIAGNOSTICS & SYSTEM RINGTONE ====================
    @PluginMethod
    public void getAudioStatus(PluginCall call) {
        Context ctx = getContext();
        AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        JSObject ret = new JSObject();
        if (am != null) {
            int rm = am.getRingerMode();
            String modeStr = rm == AudioManager.RINGER_MODE_SILENT ? "silent" : (rm == AudioManager.RINGER_MODE_VIBRATE ? "vibrate" : "normal");
            int mv = am.getStreamVolume(AudioManager.STREAM_MUSIC);
            int mmax = Math.max(1, am.getStreamMaxVolume(AudioManager.STREAM_MUSIC));
            int nv = am.getStreamVolume(AudioManager.STREAM_NOTIFICATION);
            int nmax = Math.max(1, am.getStreamMaxVolume(AudioManager.STREAM_NOTIFICATION));
            boolean btOrHeadset = false;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                AudioDeviceInfo[] devs = am.getDevices(AudioManager.GET_DEVICES_OUTPUTS);
                for (AudioDeviceInfo d : devs) {
                    int t = d.getType();
                    if (t == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP || t == AudioDeviceInfo.TYPE_BLUETOOTH_SCO
                        || t == AudioDeviceInfo.TYPE_WIRED_HEADSET || t == AudioDeviceInfo.TYPE_WIRED_HEADPHONES
                        || t == AudioDeviceInfo.TYPE_USB_HEADSET) {
                        btOrHeadset = true;
                        break;
                    }
                }
            }
            ret.put("ringerMode", modeStr);
            ret.put("musicVolumePct", Math.round((mv * 100f) / mmax));
            ret.put("notifVolumePct", Math.round((nv * 100f) / nmax));
            ret.put("headsetOrBluetooth", btOrHeadset);
        }
        boolean dndActive = false;
        if (nm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            int filt = nm.getCurrentInterruptionFilter();
            dndActive = (filt != NotificationManager.INTERRUPTION_FILTER_ALL && filt != NotificationManager.INTERRUPTION_FILTER_UNKNOWN);
        }
        ret.put("dndActive", dndActive);
        ret.put("apiLevel", Build.VERSION.SDK_INT);
        call.resolve(ret);
    }

    @PluginMethod
    public void stopSystemTone(PluginCall call) {
        try {
            if (activeRingtone != null && activeRingtone.isPlaying()) activeRingtone.stop();
        } catch (Exception ignored) {}
        activeRingtone = null;
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void playSystemTone(PluginCall call) {
        String kind = safeStr(call, "kind", "notification");
        try {
            if (activeRingtone != null && activeRingtone.isPlaying()) activeRingtone.stop();
            Context ctx = getContext();
            AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
            if (am != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build();
                AudioFocusRequest req = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                    .setAudioAttributes(attrs)
                    .build();
                am.requestAudioFocus(req);
            }
            int type = "alarm".equals(kind) ? RingtoneManager.TYPE_ALARM : ("ringtone".equals(kind) ? RingtoneManager.TYPE_RINGTONE : RingtoneManager.TYPE_NOTIFICATION);
            Uri uri = RingtoneManager.getDefaultUri(type);
            if (uri == null) uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
            Ringtone r = RingtoneManager.getRingtone(ctx, uri);
            if (r != null) {
                activeRingtone = r;
                r.play();
                JSObject ret = new JSObject();
                ret.put("ok", true);
                call.resolve(ret);
                return;
            }
            call.reject("تعذر تشغيل نغمة النظام.");
        } catch (Exception e) {
            call.reject("خطأ تشغيل نغمة النظام: " + e.getMessage());
        }
    }

    // ==================== 2. VIBRATION & HAPTICS ENGINE ====================
    private Vibrator resolveVibrator() {
        Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            VibratorManager vm = (VibratorManager) ctx.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
            return vm != null ? vm.getDefaultVibrator() : null;
        }
        return (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
    }

    @PluginMethod
    public void getVibrationCapabilities(PluginCall call) {
        Vibrator v = resolveVibrator();
        JSObject ret = new JSObject();
        ret.put("hasVibrator", v != null && v.hasVibrator());
        ret.put("hasAmplitudeControl", v != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && v.hasAmplitudeControl());
        ret.put("apiLevel", Build.VERSION.SDK_INT);
        call.resolve(ret);
    }

    @PluginMethod
    public void vibratePattern(PluginCall call) {
        Vibrator v = resolveVibrator();
        if (v == null || !v.hasVibrator()) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("reason", "no_vibrator");
            call.resolve(ret);
            return;
        }
        String pattern = safeStr(call, "pattern", "short");
        int intensityPct = Math.max(20, Math.min(100, safeInt(call, "intensity", 80)));
        float scale = Math.max(0.5f, Math.min(2.0f, safeFloat(call, "durationScale", 1.0f)));
        int amp = Math.max(40, Math.min(255, Math.round((intensityPct / 100f) * 255f)));

        long[] baseTimings;
        switch (pattern) {
            case "double": baseTimings = new long[]{0, 65, 75, 65}; break;
            case "triple": baseTimings = new long[]{0, 55, 60, 55, 60, 55}; break;
            case "long": baseTimings = new long[]{0, 260}; break;
            case "gentle": baseTimings = new long[]{0, 32}; amp = Math.min(amp, 95); break;
            case "strong": baseTimings = new long[]{0, 140, 70, 180}; amp = 255; break;
            case "custom": baseTimings = new long[]{0, 45, 55, 110, 55, 45}; break;
            default: baseTimings = new long[]{0, 45}; break;
        }
        long[] timings = new long[baseTimings.length];
        int[] amps = new int[baseTimings.length];
        for (int i = 0; i < baseTimings.length; i++) {
            timings[i] = i == 0 ? 0 : Math.max(15, Math.round(baseTimings[i] * scale));
            amps[i] = (i % 2 == 1) ? amp : 0;
        }

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                VibrationEffect effect = v.hasAmplitudeControl()
                    ? VibrationEffect.createWaveform(timings, amps, -1)
                    : VibrationEffect.createWaveform(timings, -1);
                v.vibrate(effect);
            } else {
                v.vibrate(timings, -1);
            }
            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("amplitudeSupported", Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && v.hasAmplitudeControl());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("تعذر تشغيل الاهتزاز: " + e.getMessage());
        }
    }

    // ==================== 3. NATIVE ANDROID NOTIFICATIONS & DAILY SCHEDULER ====================
    @PluginMethod
    public void checkNotificationPermission(PluginCall call) {
        Context ctx = getContext();
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        boolean granted = hasNotificationPermission(ctx);
        boolean enabledSystem = nm == null || nm.areNotificationsEnabled();
        JSObject ret = new JSObject();
        ret.put("granted", granted && enabledSystem);
        ret.put("runtimeGranted", granted);
        ret.put("systemEnabled", enabledSystem);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            checkNotificationPermission(call);
            return;
        }
        requestPermissionForAlias("notifications", call, "notifPermCallback");
    }

    @PermissionCallback
    private void notifPermCallback(PluginCall call) {
        checkNotificationPermission(call);
    }

    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        try {
            Intent intent = new Intent();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                intent.setAction(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                intent.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
            } else {
                intent.setAction(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                intent.setData(Uri.parse("package:" + getContext().getPackageName()));
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            JSObject ret = new JSObject();
            ret.put("ok", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("تعذر فتح إعدادات الإشعارات: " + e.getMessage());
        }
    }

    @PluginMethod
    public void sendTestNotification(PluginCall call) {
        Context ctx = getContext();
        if (!hasNotificationPermission(ctx)) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("reason", "permission_denied");
            call.resolve(ret);
            return;
        }
        ensureNotificationChannels(ctx);
        String channelId = safeStr(call, "channelId", CH_STUDY);
        String title = safeStr(call, "title", "الميزان المحاسبي — تذكير دراسي");
        String body = safeStr(call, "body", "إشعار تجريبي حيّ — اضغط للعودة المباشرة إلى مكتبتك ومراجعتك.");
        String route = safeStr(call, "route", "library");
        boolean withVib = safeBool(call, "vibrate", true);

        Intent tapIntent = new Intent(ctx, MainActivity.class);
        tapIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        tapIntent.putExtra("mizan_route", route);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent pi = PendingIntent.getActivity(ctx, 7501, tapIntent, flags);

        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, channelId)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(pi);
        if (withVib) b.setVibrate(new long[]{0, 120, 80, 120});

        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.notify((int) (System.currentTimeMillis() % 100000), b.build());
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void scheduleDailyReminder(PluginCall call) {
        Context ctx = getContext();
        int hour = Math.max(0, Math.min(23, safeInt(call, "hour", 20)));
        int minute = Math.max(0, Math.min(59, safeInt(call, "minute", 0)));
        String title = safeStr(call, "title", "وقت المراجعة في الميزان المحاسبي");
        String body = safeStr(call, "body", "لديك بطاقات SM-2 ودراسات بانتظارك — 5 دقائق تصنع فرقاً.");
        String route = safeStr(call, "route", "sm2");
        boolean enabled = safeBool(call, "enabled", true);

        SharedPreferences sp = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        sp.edit()
            .putBoolean("rem_enabled", enabled)
            .putInt("rem_hour", hour)
            .putInt("rem_minute", minute)
            .putString("rem_title", title)
            .putString("rem_body", body)
            .putString("rem_route", route)
            .apply();

        applyDailyAlarm(ctx, enabled, hour, minute, title, body, route);
        JSObject ret = new JSObject();
        ret.put("ok", true);
        ret.put("enabled", enabled);
        ret.put("hour", hour);
        ret.put("minute", minute);
        call.resolve(ret);
    }

    public static void applyDailyAlarm(Context ctx, boolean enabled, int hour, int minute, String title, String body, String route) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent i = new Intent(ctx, MizanReminderReceiver.class);
        i.putExtra("title", title);
        i.putExtra("body", body);
        i.putExtra("route", route);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent pi = PendingIntent.getBroadcast(ctx, 7590, i, flags);
        am.cancel(pi);
        if (!enabled) return;

        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, hour);
        cal.set(Calendar.MINUTE, minute);
        cal.set(Calendar.SECOND, 0);
        if (cal.getTimeInMillis() <= System.currentTimeMillis() + 5000) {
            cal.add(Calendar.DAY_OF_YEAR, 1);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
        } else {
            am.set(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
        }
    }

    // ==================== 4. SAFE DYNAMIC LAUNCHER ICON SWITCHER (AliasIcon01..10; MainActivity ALWAYS ENABLED!) ====================
    @PluginMethod
    public void getActiveLauncherIcon(PluginCall call) {
        SharedPreferences sp = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String active = sp.getString("active_launcher_alias", "AliasIcon01");
        if ("MainActivity".equals(active)) active = "AliasIcon01";
        JSObject ret = new JSObject();
        ret.put("alias", active);
        call.resolve(ret);
    }

    @PluginMethod
    public void switchLauncherIcon(PluginCall call) {
        String rawTarget = safeStr(call, "alias", "AliasIcon01");
        String target = "MainActivity".equals(rawTarget) ? "AliasIcon01" : rawTarget;
        if (!ALLOWED_ALIASES.contains(target)) {
            call.reject("أيقونة غير مسجّلة في الحزمة: " + target);
            return;
        }
        try {
            Context ctx = getContext();
            PackageManager pm = ctx.getPackageManager();
            String pkg = ctx.getPackageName();

            // ضمان بقاء MainActivity مفعّلاً دائماً حتى لا يتوقف التطبيق أبداً!
            ComponentName mainComp = new ComponentName(pkg, pkg + ".MainActivity");
            pm.setComponentEnabledSetting(mainComp, PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);

            // 1. تفعيل الـ Alias الهدف أولاً
            ComponentName targetComp = new ComponentName(pkg, pkg + "." + target);
            pm.setComponentEnabledSetting(targetComp, PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);

            // 2. تعطيل بقية الـ Aliases فقط لمنع تكرار الأيقونة في اللانشر
            for (String alias : ALLOWED_ALIASES) {
                if (alias.equals(target)) continue;
                ComponentName other = new ComponentName(pkg, pkg + "." + alias);
                pm.setComponentEnabledSetting(other, PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
            }

            ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit().putString("active_launcher_alias", target).apply();

            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("alias", target);
            ret.put("note", "تم تبديل أيقونة اللانشر بنجاح — قد يستغرق مشغّل النظام 2–5 ثوانٍ لتحديث الأيقونة على الشاشة الرئيسية.");
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("تعذر تبديل الأيقونة الخارجية: " + e.getMessage());
        }
    }

    // ==================== 5. ANDROID HOME SCREEN WIDGETS SYNC ====================
    @PluginMethod
    public void syncWidgetData(PluginCall call) {
        Context ctx = getContext();
        SharedPreferences sp = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        sp.edit()
            .putInt("w_mastery_pct", safeInt(call, "masteryPct", 0))
            .putInt("w_saved_cnt", safeInt(call, "savedCount", 0))
            .putInt("w_due_sm2", safeInt(call, "dueSm2", 0))
            .putString("w_learn_time", safeStr(call, "learnTime", "0 دقيقة"))
            .putString("w_next_title", safeStr(call, "nextTitle", "ابدأ جلستك البحثية في الميزان"))
            .putString("w_theme", safeStr(call, "widgetTheme", "navy"))
            .putInt("w_alpha", Math.max(40, Math.min(100, safeInt(call, "widgetAlpha", 95))))
            .putBoolean("w_show_stats", safeBool(call, "showStats", true))
            .apply();

        Class<?>[] widgetClasses = new Class<?>[]{
            MizanCompactWidget.class,
            MizanMediumWidget.class,
            MizanLargeWidget.class
        };
        AppWidgetManager awm = AppWidgetManager.getInstance(ctx);
        int updatedTotal = 0;
        for (Class<?> cls : widgetClasses) {
            int[] ids = awm.getAppWidgetIds(new ComponentName(ctx, cls));
            if (ids != null && ids.length > 0) {
                updatedTotal += ids.length;
                Intent upd = new Intent(ctx, cls);
                upd.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
                upd.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
                ctx.sendBroadcast(upd);
            }
        }
        JSObject ret = new JSObject();
        ret.put("ok", true);
        ret.put("activeInstances", updatedTotal);
        call.resolve(ret);
    }
}
