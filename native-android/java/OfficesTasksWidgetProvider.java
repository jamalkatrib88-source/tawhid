package __PKG__;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.SharedPreferences;
import android.widget.RemoteViews;
__R_IMPORT__
public class OfficesTasksWidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        if (appWidgetIds == null) return;
        for (int id : appWidgetIds) updateWidget(context, appWidgetManager, id);
    }

    static void updateWidget(Context context, AppWidgetManager manager, int appWidgetId) {
        SharedPreferences prefs = context.getSharedPreferences(OfficesWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE);
        String t1 = prefs.getString("task1", "1) لم تُحدّد مهمة");
        String t2 = prefs.getString("task2", "2) لم تُحدّد مهمة");
        String t3 = prefs.getString("task3", "3) لم تُحدّد مهمة");
        String pct = prefs.getString("tasksText", "—");
        String theme = prefs.getString("widgetTheme", "navy");

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.off11_widget_tasks);
        views.setInt(R.id.wt_root, "setBackgroundResource", OfficesWidgetProvider.resolveBgDrawable(theme));
        views.setTextViewText(R.id.wt_pct, pct);
        views.setTextViewText(R.id.wt_t1, t1);
        views.setTextViewText(R.id.wt_t2, t2);
        views.setTextViewText(R.id.wt_t3, t3);

        views.setOnClickPendingIntent(R.id.wt_root, OfficesWidgetProvider.makeRouteIntent(context, 50, "tasks"));
        views.setOnClickPendingIntent(R.id.wt_btn_done, OfficesWidgetProvider.makeBroadcastAction(context, 150, OfficesActionReceiver.ACTION_WIDGET_COMPLETE_TASK));
        manager.updateAppWidget(appWidgetId, views);
    }
}
