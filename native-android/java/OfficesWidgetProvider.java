package __PKG__;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.view.View;
import android.widget.RemoteViews;
__R_IMPORT__
public class OfficesWidgetProvider extends AppWidgetProvider {
    public static final String PREFS_NAME = "Offices11WidgetPrefs";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        if (appWidgetIds == null) return;
        for (int appWidgetId : appWidgetIds) {
            updateWidget(context, appWidgetManager, appWidgetId);
        }
    }

    public static int refreshAll(Context context) {
        int total = 0;
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] medIds = manager.getAppWidgetIds(new ComponentName(context, OfficesWidgetProvider.class));
        if (medIds != null) { for (int id : medIds) updateWidget(context, manager, id); total += medIds.length; }
        int[] cmpIds = manager.getAppWidgetIds(new ComponentName(context, OfficesCompactWidgetProvider.class));
        if (cmpIds != null) { for (int id : cmpIds) OfficesCompactWidgetProvider.updateWidget(context, manager, id); total += cmpIds.length; }
        int[] lrgIds = manager.getAppWidgetIds(new ComponentName(context, OfficesLargeWidgetProvider.class));
        if (lrgIds != null) { for (int id : lrgIds) OfficesLargeWidgetProvider.updateWidget(context, manager, id); total += lrgIds.length; }
        int[] glsIds = manager.getAppWidgetIds(new ComponentName(context, OfficesGlassWidgetProvider.class));
        if (glsIds != null) { for (int id : glsIds) OfficesGlassWidgetProvider.updateWidget(context, manager, id); total += glsIds.length; }
        int[] tskIds = manager.getAppWidgetIds(new ComponentName(context, OfficesTasksWidgetProvider.class));
        if (tskIds != null) { for (int id : tskIds) OfficesTasksWidgetProvider.updateWidget(context, manager, id); total += tskIds.length; }
        int[] slpIds = manager.getAppWidgetIds(new ComponentName(context, OfficesSleepWidgetProvider.class));
        if (slpIds != null) { for (int id : slpIds) OfficesSleepWidgetProvider.updateWidget(context, manager, id); total += slpIds.length; }
        int[] finIds = manager.getAppWidgetIds(new ComponentName(context, OfficesFinanceWidgetProvider.class));
        if (finIds != null) { for (int id : finIds) OfficesFinanceWidgetProvider.updateWidget(context, manager, id); total += finIds.length; }
        return total;
    }

    public static int resolveBgDrawable(String theme) {
        if ("emerald".equals(theme)) return R.drawable.off11_widget_bg_emerald;
        if ("navy".equals(theme)) return R.drawable.off11_widget_bg_navy;
        if ("light".equals(theme)) return R.drawable.off11_widget_bg_light;
        if ("glass".equals(theme)) return R.drawable.off11_widget_bg_glass;
        return R.drawable.off11_widget_bg;
    }

    public static PendingIntent makeRouteIntent(Context context, int requestCode, String route) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.setAction("com.offices11.WIDGET_" + route.toUpperCase() + "_" + requestCode);
        intent.putExtra("widget_route", route);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(context, requestCode, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    public static PendingIntent makeBroadcastAction(Context context, int requestCode, String actionName) {
        Intent intent = new Intent(context, OfficesActionReceiver.class);
        intent.setAction(actionName);
        return PendingIntent.getBroadcast(context, requestCode, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void updateWidget(Context context, AppWidgetManager manager, int appWidgetId) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String title = prefs.getString("title", "منظومة المكاتب الـ 11");
        int pct = prefs.getInt("pct", -1);
        String pctText = prefs.getString("pctText", "—");
        String entered = prefs.getString("entered", "0/11 مكتب");
        String streak = prefs.getString("streak", "🔥 0ي");
        String hijri = prefs.getString("hijri", "");
        String topOffice = prefs.getString("topOffice", "افتح التطبيق لتحديث الملخص");
        String theme = prefs.getString("widgetTheme", "dark_amber");
        boolean showHijri = prefs.getBoolean("widgetShowHijri", true);
        boolean showPriority = prefs.getBoolean("widgetShowPriority", true);
        boolean showButtons = prefs.getBoolean("widgetShowButtons", true);

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.off11_widget);
        views.setInt(R.id.w_root, "setBackgroundResource", resolveBgDrawable(theme));
        boolean isLight = "light".equals(theme);
        views.setTextColor(R.id.w_title, Color.parseColor(isLight ? "#2C1A04" : "#FFFDF7"));
        views.setTextColor(R.id.w_hijri, Color.parseColor(isLight ? "#6B5B45" : "#D6C7B2"));
        views.setTextColor(R.id.w_entered, Color.parseColor(isLight ? "#4A2C00" : "#E2E8F0"));
        views.setTextColor(R.id.w_top_office, Color.parseColor(isLight ? "#78350F" : "#FEF3C7"));

        views.setTextViewText(R.id.w_title, title);
        views.setTextViewText(R.id.w_pct, pctText);
        views.setTextViewText(R.id.w_entered, entered);
        views.setTextViewText(R.id.w_streak, streak);
        views.setTextViewText(R.id.w_top_office, topOffice);

        views.setViewVisibility(R.id.w_hijri, (!showHijri || hijri == null || hijri.trim().isEmpty()) ? View.GONE : View.VISIBLE);
        if (showHijri && hijri != null) views.setTextViewText(R.id.w_hijri, hijri);
        views.setViewVisibility(R.id.w_top_office, showPriority ? View.VISIBLE : View.GONE);
        views.setViewVisibility(R.id.w_actions_row, showButtons ? View.VISIBLE : View.GONE);

        views.setProgressBar(R.id.w_progress, 100, pct < 0 ? 0 : Math.min(100, pct), false);
        String pctColor = pct >= 100 ? (isLight ? "#15803D" : "#4ADE80") : (pct >= 85 ? (isLight ? "#B45309" : "#FBBF24") : (pct >= 0 ? "#DC2626" : "#94A3B8"));
        views.setTextColor(R.id.w_pct, Color.parseColor(pctColor));

        views.setOnClickPendingIntent(R.id.w_root, makeRouteIntent(context, 10, "today"));
        views.setOnClickPendingIntent(R.id.w_btn_quick_done, makeBroadcastAction(context, 110, OfficesActionReceiver.ACTION_WIDGET_QUICK_CHECK));
        views.setOnClickPendingIntent(R.id.w_btn_speed, makeRouteIntent(context, 11, "speed"));
        views.setOnClickPendingIntent(R.id.w_btn_focus, makeRouteIntent(context, 12, "focus"));
        manager.updateAppWidget(appWidgetId, views);
    }
}
