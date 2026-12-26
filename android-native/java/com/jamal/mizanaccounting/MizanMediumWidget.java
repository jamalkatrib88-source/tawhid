package com.jamal.mizanaccounting;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.SharedPreferences;
import android.view.View;
import android.widget.RemoteViews;

public class MizanMediumWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context ctx, AppWidgetManager awm, int[] appWidgetIds) {
        SharedPreferences sp = ctx.getSharedPreferences(MizanExperiencePlugin.PREFS_NAME, Context.MODE_PRIVATE);
        int pct = sp.getInt("w_mastery_pct", 0);
        int saved = sp.getInt("w_saved_cnt", 0);
        int due = sp.getInt("w_due_sm2", 0);
        String timeStr = sp.getString("w_learn_time", "0 دقيقة");
        boolean showStats = sp.getBoolean("w_show_stats", true);

        for (int id : appWidgetIds) {
            RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.widget_mizan_medium);
            MizanWidgetHelper.applyTheme(rv, R.id.w_med_root, R.id.w_med_title, R.id.w_med_stats, sp);
            rv.setTextViewText(R.id.w_med_title, "الميزان المحاسبي • إتقان " + pct + "%");
            rv.setTextViewText(R.id.w_med_stats, "محفوظ: " + saved + " • مراجعة SM-2: " + due + " • تعلّم: " + timeStr);
            rv.setViewVisibility(R.id.w_med_stats, showStats ? View.VISIBLE : View.GONE);
            rv.setOnClickPendingIntent(R.id.w_med_btn_sm2, MizanWidgetHelper.routeIntent(ctx, "sm2", 8201));
            rv.setOnClickPendingIntent(R.id.w_med_btn_search, MizanWidgetHelper.routeIntent(ctx, "search", 8202));
            rv.setOnClickPendingIntent(R.id.w_med_btn_quiz, MizanWidgetHelper.routeIntent(ctx, "quiz", 8203));
            awm.updateAppWidget(id, rv);
        }
    }
}
