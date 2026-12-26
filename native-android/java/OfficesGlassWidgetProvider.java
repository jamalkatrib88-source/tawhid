package __PKG__;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.SharedPreferences;
import android.view.View;
import android.widget.RemoteViews;
__R_IMPORT__
public class OfficesGlassWidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        if (appWidgetIds == null) return;
        for (int id : appWidgetIds) updateWidget(context, appWidgetManager, id);
    }

    static void updateWidget(Context context, AppWidgetManager manager, int appWidgetId) {
        SharedPreferences prefs = context.getSharedPreferences(OfficesWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE);
        String title = prefs.getString("title", "منظومة المكاتب الـ 11");
        String pctText = prefs.getString("pctText", "—");
        String streak = prefs.getString("streak", "🔥 0ي");
        String topOffice = prefs.getString("topOffice", "افتح التطبيق لتحديث الملخص");
        boolean showButtons = prefs.getBoolean("widgetShowButtons", true);

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.off11_widget_glass);
        views.setTextViewText(R.id.wg_title, title);
        views.setTextViewText(R.id.wg_pct, pctText);
        views.setTextViewText(R.id.wg_streak, streak);
        views.setTextViewText(R.id.wg_top_office, topOffice);
        views.setViewVisibility(R.id.wg_actions_row, showButtons ? View.VISIBLE : View.GONE);

        views.setOnClickPendingIntent(R.id.wg_root, OfficesWidgetProvider.makeRouteIntent(context, 40, "today"));
        views.setOnClickPendingIntent(R.id.wg_btn_quick_done, OfficesWidgetProvider.makeBroadcastAction(context, 140, OfficesActionReceiver.ACTION_WIDGET_QUICK_CHECK));
        views.setOnClickPendingIntent(R.id.wg_btn_speed, OfficesWidgetProvider.makeRouteIntent(context, 41, "speed"));
        views.setOnClickPendingIntent(R.id.wg_btn_focus, OfficesWidgetProvider.makeRouteIntent(context, 42, "focus"));
        manager.updateAppWidget(appWidgetId, views);
    }
}
