package __PKG__;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.view.View;
import android.widget.RemoteViews;
__R_IMPORT__
public class OfficesLargeWidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        if (appWidgetIds == null) return;
        for (int id : appWidgetIds) updateWidget(context, appWidgetManager, id);
    }

    static void updateWidget(Context context, AppWidgetManager manager, int appWidgetId) {
        SharedPreferences prefs = context.getSharedPreferences(OfficesWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE);
        String title = prefs.getString("title", "منظومة المكاتب الـ 11");
        int pct = prefs.getInt("pct", -1);
        String pctText = prefs.getString("pctText", "—");
        String tasksText = prefs.getString("tasksText", "—");
        String focusText = prefs.getString("focusText", "0د");
        String entered = prefs.getString("entered", "0/11 مكتب");
        String streak = prefs.getString("streak", "🔥 0ي");
        String hijri = prefs.getString("hijri", "");
        String topOffice = prefs.getString("topOffice", "افتح التطبيق لتحديث الملخص");
        String theme = prefs.getString("widgetTheme", "dark_amber");
        boolean showHijri = prefs.getBoolean("widgetShowHijri", true);
        boolean showPriority = prefs.getBoolean("widgetShowPriority", true);
        boolean showButtons = prefs.getBoolean("widgetShowButtons", true);
        boolean isLight = "light".equals(theme);

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.off11_widget_large);
        views.setInt(R.id.wl_root, "setBackgroundResource", OfficesWidgetProvider.resolveBgDrawable(theme));
        views.setTextColor(R.id.wl_title, Color.parseColor(isLight ? "#2C1A04" : "#FFFDF7"));
        views.setTextColor(R.id.wl_hijri, Color.parseColor(isLight ? "#6B5B45" : "#D6C7B2"));
        views.setTextColor(R.id.wl_entered, Color.parseColor(isLight ? "#4A2C00" : "#E2E8F0"));
        views.setTextColor(R.id.wl_top_office, Color.parseColor(isLight ? "#78350F" : "#FEF3C7"));

        views.setTextViewText(R.id.wl_title, title);
        views.setTextViewText(R.id.wl_pct, pctText);
        views.setTextViewText(R.id.wl_tasks, tasksText);
        views.setTextViewText(R.id.wl_focus, focusText);
        views.setTextViewText(R.id.wl_entered, entered);
        views.setTextViewText(R.id.wl_streak, streak);
        views.setTextViewText(R.id.wl_top_office, topOffice);
        views.setViewVisibility(R.id.wl_hijri, (!showHijri || hijri == null || hijri.trim().isEmpty()) ? View.GONE : View.VISIBLE);
        if (showHijri && hijri != null) views.setTextViewText(R.id.wl_hijri, hijri);
        views.setViewVisibility(R.id.wl_top_office, showPriority ? View.VISIBLE : View.GONE);
        views.setViewVisibility(R.id.wl_actions_row, showButtons ? View.VISIBLE : View.GONE);
        views.setProgressBar(R.id.wl_progress, 100, pct < 0 ? 0 : Math.min(100, pct), false);

        views.setOnClickPendingIntent(R.id.wl_root, OfficesWidgetProvider.makeRouteIntent(context, 30, "today"));
        views.setOnClickPendingIntent(R.id.wl_btn_quick_done, OfficesWidgetProvider.makeBroadcastAction(context, 130, OfficesActionReceiver.ACTION_WIDGET_QUICK_CHECK));
        views.setOnClickPendingIntent(R.id.wl_btn_shield, OfficesWidgetProvider.makeBroadcastAction(context, 131, OfficesActionReceiver.ACTION_WIDGET_TOGGLE_SHIELD));
        views.setOnClickPendingIntent(R.id.wl_btn_focus, OfficesWidgetProvider.makeRouteIntent(context, 32, "focus"));
        views.setOnClickPendingIntent(R.id.wl_btn_tasks, OfficesWidgetProvider.makeRouteIntent(context, 33, "tasks"));
        manager.updateAppWidget(appWidgetId, views);
    }
}
