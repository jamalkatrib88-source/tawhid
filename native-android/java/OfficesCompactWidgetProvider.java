package __PKG__;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.widget.RemoteViews;
__R_IMPORT__
public class OfficesCompactWidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        if (appWidgetIds == null) return;
        for (int id : appWidgetIds) updateWidget(context, appWidgetManager, id);
    }

    static void updateWidget(Context context, AppWidgetManager manager, int appWidgetId) {
        SharedPreferences prefs = context.getSharedPreferences(OfficesWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE);
        int pct = prefs.getInt("pct", -1);
        String pctText = prefs.getString("pctText", "—");
        String entered = prefs.getString("entered", "0/11");
        String streak = prefs.getString("streak", "🔥 0ي");
        String theme = prefs.getString("widgetTheme", "emerald");
        boolean isLight = "light".equals(theme);

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.off11_widget_compact);
        views.setInt(R.id.wc_root, "setBackgroundResource", OfficesWidgetProvider.resolveBgDrawable(theme));
        views.setTextViewText(R.id.wc_pct, pctText);
        views.setTextViewText(R.id.wc_sub, entered + " • " + streak);
        views.setTextColor(R.id.wc_sub, Color.parseColor(isLight ? "#4A2C00" : "#E2E8F0"));
        String pctColor = pct >= 100 ? (isLight ? "#15803D" : "#4ADE80") : (pct >= 85 ? (isLight ? "#B45309" : "#FBBF24") : "#DC2626");
        views.setTextColor(R.id.wc_pct, Color.parseColor(pct >= 0 ? pctColor : "#94A3B8"));

        views.setOnClickPendingIntent(R.id.wc_root, OfficesWidgetProvider.makeRouteIntent(context, 20, "today"));
        views.setOnClickPendingIntent(R.id.wc_btn_quick_done, OfficesWidgetProvider.makeBroadcastAction(context, 120, OfficesActionReceiver.ACTION_WIDGET_QUICK_CHECK));
        views.setOnClickPendingIntent(R.id.wc_btn_speed, OfficesWidgetProvider.makeRouteIntent(context, 21, "speed"));
        manager.updateAppWidget(appWidgetId, views);
    }
}
