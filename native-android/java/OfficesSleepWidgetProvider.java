package __PKG__;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.SharedPreferences;
import android.widget.RemoteViews;
import java.util.Calendar;
__R_IMPORT__
public class OfficesSleepWidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        if (appWidgetIds == null) return;
        for (int id : appWidgetIds) updateWidget(context, appWidgetManager, id);
    }

    static void updateWidget(Context context, AppWidgetManager manager, int appWidgetId) {
        SharedPreferences prefs = context.getSharedPreferences(OfficesWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE);
        Calendar now = Calendar.getInstance();
        int curMin = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE);
        int targetMin = 23 * 60; // 11:00 PM
        String label;
        if (curMin >= targetMin || curMin < 4 * 60) {
            label = "🌙 وقت النوم الآن!";
        } else {
            int rem = targetMin - curMin;
            label = "متبقي " + (rem / 60) + "س " + (rem % 60) + "د";
        }
        String theme = prefs.getString("widgetTheme", "navy");
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.off11_widget_sleep);
        views.setInt(R.id.ws_root, "setBackgroundResource", OfficesWidgetProvider.resolveBgDrawable(theme));
        views.setTextViewText(R.id.ws_countdown, label);
        views.setOnClickPendingIntent(R.id.ws_root, OfficesWidgetProvider.makeRouteIntent(context, 60, "today"));
        manager.updateAppWidget(appWidgetId, views);
    }
}
