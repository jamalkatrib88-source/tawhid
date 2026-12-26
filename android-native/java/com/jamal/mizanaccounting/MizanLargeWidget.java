package com.jamal.mizanaccounting;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.SharedPreferences;
import android.view.View;
import android.widget.RemoteViews;

public class MizanLargeWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context ctx, AppWidgetManager awm, int[] appWidgetIds) {
        SharedPreferences sp = ctx.getSharedPreferences(MizanExperiencePlugin.PREFS_NAME, Context.MODE_PRIVATE);
        int pct = sp.getInt("w_mastery_pct", 0);
        int saved = sp.getInt("w_saved_cnt", 0);
        int due = sp.getInt("w_due_sm2", 0);
        String timeStr = sp.getString("w_learn_time", "0 دقيقة");
        String nextTitle = sp.getString("w_next_title", "افتح الميزان لمتابعة أبحاثك ومراجعتك");
        boolean showStats = sp.getBoolean("w_show_stats", true);

        for (int id : appWidgetIds) {
            RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.widget_mizan_large);
            MizanWidgetHelper.applyTheme(rv, R.id.w_lg_root, R.id.w_lg_title, R.id.w_lg_next, sp);
            rv.setTextViewText(R.id.w_lg_title, "الميزان المحاسبي • لوحة البحث السريعة");
            rv.setTextViewText(R.id.w_lg_stats, "الإتقان " + pct + "%  |  المحفوظ " + saved + "  |  SM-2: " + due + "  |  " + timeStr);
            rv.setViewVisibility(R.id.w_lg_stats, showStats ? View.VISIBLE : View.GONE);
            rv.setTextViewText(R.id.w_lg_next, "الخطوة المقترحة: " + nextTitle);
            rv.setOnClickPendingIntent(R.id.w_lg_btn_sec, MizanWidgetHelper.routeIntent(ctx, "sections", 8301));
            rv.setOnClickPendingIntent(R.id.w_lg_btn_lib, MizanWidgetHelper.routeIntent(ctx, "library", 8302));
            rv.setOnClickPendingIntent(R.id.w_lg_btn_search, MizanWidgetHelper.routeIntent(ctx, "search", 8303));
            rv.setOnClickPendingIntent(R.id.w_lg_btn_gloss, MizanWidgetHelper.routeIntent(ctx, "gloss", 8304));
            awm.updateAppWidget(id, rv);
        }
    }
}
