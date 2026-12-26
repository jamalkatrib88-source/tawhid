package __PKG__;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {
    private static String pendingRoute = "";

    private void captureIntent(Intent intent) {
        if (intent == null) return;
        String route = intent.getStringExtra("widget_route");
        if (route != null && !route.trim().isEmpty()) {
            pendingRoute = route.trim();
            intent.removeExtra("widget_route");
            JSObject ev = new JSObject();
            ev.put("route", pendingRoute);
            notifyListeners("widgetRoute", ev);
        }
    }

    @Override
    public void load() {
        super.load();
        if (getActivity() != null) captureIntent(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        captureIntent(intent);
    }

    @PluginMethod
    public void updateSummary(PluginCall call) {
        Context ctx = getContext();
        SharedPreferences prefs = ctx.getSharedPreferences(OfficesWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE);
        SharedPreferences.Editor ed = prefs.edit();
        ed.putString("title", call.getString("title", "منظومة المكاتب الـ 11"));
        ed.putInt("pct", call.getInt("pct", -1));
        ed.putString("pctText", call.getString("pctText", "—"));
        ed.putString("tasksText", call.getString("tasksText", "—"));
        ed.putString("focusText", call.getString("focusText", "0د"));
        ed.putString("entered", call.getString("entered", "0/11 مكتب"));
        ed.putString("streak", call.getString("streak", "🔥 0ي"));
        ed.putString("hijri", call.getString("hijri", ""));
        ed.putString("topOffice", call.getString("topOffice", "افتح التطبيق لتحديث الملخص"));
        ed.putString("topOfficeId", call.getString("topOfficeId", ""));
        ed.putString("widgetTheme", call.getString("widgetTheme", "dark_amber"));
        ed.putBoolean("widgetShowHijri", call.getBoolean("widgetShowHijri", true));
        ed.putBoolean("widgetShowPriority", call.getBoolean("widgetShowPriority", true));
        ed.putBoolean("widgetShowButtons", call.getBoolean("widgetShowButtons", true));
        ed.putBoolean("emergencyShieldActive", call.getBoolean("emergencyShieldActive", false));
        ed.putString("task1", call.getString("task1", "1) لم تُحدّد مهمة"));
        ed.putString("task2", call.getString("task2", "2) لم تُحدّد مهمة"));
        ed.putString("task3", call.getString("task3", "3) لم تُحدّد مهمة"));
        ed.putString("budgetText", call.getString("budgetText", "0 / 500$"));
        ed.putInt("budgetPct", call.getInt("budgetPct", 0));
        ed.putInt("quickCheckCount", 0);
        ed.apply();

        int count = OfficesWidgetProvider.refreshAll(ctx);
        JSObject ret = new JSObject();
        ret.put("ok", true);
        ret.put("count", count);
        call.resolve(ret);
    }

    @PluginMethod
    public void consumePendingRoute(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("route", pendingRoute);
        pendingRoute = "";
        call.resolve(ret);
    }

    @PluginMethod
    public void consumePendingActions(PluginCall call) {
        Context ctx = getContext();
        SharedPreferences prefs = ctx.getSharedPreferences(OfficesWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE);
        String raw = prefs.getString(OfficesActionReceiver.KEY_PENDING_ACTIONS, "[]");
        prefs.edit().putString(OfficesActionReceiver.KEY_PENDING_ACTIONS, "[]").putInt("quickCheckCount", 0).apply();
        JSObject ret = new JSObject();
        ret.put("actionsJson", raw);
        call.resolve(ret);
    }

    @PluginMethod
    public void getWidgetCount(PluginCall call) {
        Context ctx = getContext();
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        int cMed = m.getAppWidgetIds(new ComponentName(ctx, OfficesWidgetProvider.class)).length;
        int cCmp = m.getAppWidgetIds(new ComponentName(ctx, OfficesCompactWidgetProvider.class)).length;
        int cLrg = m.getAppWidgetIds(new ComponentName(ctx, OfficesLargeWidgetProvider.class)).length;
        int cGls = m.getAppWidgetIds(new ComponentName(ctx, OfficesGlassWidgetProvider.class)).length;
        boolean pinSupported = false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            try { pinSupported = m.isRequestPinAppWidgetSupported(); } catch (Exception ignored) {}
        }
        JSObject ret = new JSObject();
        ret.put("count", cMed + cCmp + cLrg + cGls);
        ret.put("medium", cMed);
        ret.put("compact", cCmp);
        ret.put("large", cLrg);
        ret.put("glass", cGls);
        ret.put("pinSupported", pinSupported);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestPin(PluginCall call) {
        String wType = call.getString("widgetType", "medium");
        JSObject ret = new JSObject();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Context ctx = getContext();
            AppWidgetManager manager = AppWidgetManager.getInstance(ctx);
            try {
                if (manager.isRequestPinAppWidgetSupported()) {
                    Class<?> cls = "compact".equals(wType) ? OfficesCompactWidgetProvider.class
                            : ("large".equals(wType) ? OfficesLargeWidgetProvider.class
                            : ("glass".equals(wType) ? OfficesGlassWidgetProvider.class : OfficesWidgetProvider.class));
                    ComponentName provider = new ComponentName(ctx, cls);
                    boolean requested = manager.requestPinAppWidget(provider, null, null);
                    ret.put("supported", true);
                    ret.put("requested", requested);
                    ret.put("widgetType", wType);
                    call.resolve(ret);
                    return;
                }
            } catch (Exception e) {
                ret.put("supported", false);
                ret.put("requested", false);
                ret.put("error", e.getMessage());
                call.resolve(ret);
                return;
            }
        }
        ret.put("supported", false);
        ret.put("requested", false);
        call.resolve(ret);
    }
}
