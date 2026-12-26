package __PKG__;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.widget.RemoteViews;
__R_IMPORT__
public class OfficesFinanceWidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        if (appWidgetIds == null) return;
        for (int id : appWidgetIds) updateWidget(context, appWidgetManager, id);
    }

    static void updateWidget(Context context, AppWidgetManager manager, int appWidgetId) {
        SharedPreferences prefs = context.getSharedPreferences(OfficesWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE);
        String spentText = prefs.getString("budgetText", "0 / 500$");
        int bpct = prefs.getInt("budgetPct", 0);
        String theme = prefs.getString("widgetTheme", "emerald");

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.off11_widget_finance);
        views.setInt(R.id.wf_root, "setBackgroundResource", OfficesWidgetProvider.resolveBgDrawable(theme));
        views.setTextViewText(R.id.wf_spent, spentText);
        views.setTextColor(R.id.wf_spent, Color.parseColor(bpct >= 80 ? "#F87171" : "#4ADE80"));
        views.setProgressBar(R.id.wf_progress, 100, Math.max(0, Math.min(100, bpct)), false);

        views.setOnClickPendingIntent(R.id.wf_root, OfficesWidgetProvider.makeRouteIntent(context, 70, "spending"));
        views.setOnClickPendingIntent(R.id.wf_btn_add, OfficesWidgetProvider.makeRouteIntent(context, 71, "spending"));
        manager.updateAppWidget(appWidgetId, views);
    }
}
