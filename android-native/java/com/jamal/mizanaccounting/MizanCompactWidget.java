package com.jamal.mizanaccounting;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class MizanCompactWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context ctx, AppWidgetManager awm, int[] appWidgetIds) {
        SharedPreferences sp = ctx.getSharedPreferences(MizanExperiencePlugin.PREFS_NAME, Context.MODE_PRIVATE);
        int pct = sp.getInt("w_mastery_pct", 0);
        int due = sp.getInt("w_due_sm2", 0);
        for (int id : appWidgetIds) {
            RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.widget_mizan_compact);
            MizanWidgetHelper.applyTheme(rv, R.id.w_compact_root, R.id.w_compact_title, R.id.w_compact_sub, sp);
            rv.setTextViewText(R.id.w_compact_title, "الميزان • " + pct + "%");
            rv.setTextViewText(R.id.w_compact_sub, due > 0 ? ("مستحق SM-2: " + due) : "مكتبتك جاهزة");
            rv.setOnClickPendingIntent(R.id.w_compact_root, MizanWidgetHelper.routeIntent(ctx, "sections", 8101));
            rv.setOnClickPendingIntent(R.id.w_compact_search_btn, MizanWidgetHelper.routeIntent(ctx, "search", 8102));
            awm.updateAppWidget(id, rv);
        }
    }
}
