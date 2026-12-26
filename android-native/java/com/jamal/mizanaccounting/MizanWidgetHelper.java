package com.jamal.mizanaccounting;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Build;
import android.view.View;
import android.widget.RemoteViews;

public class MizanWidgetHelper {
    public static PendingIntent routeIntent(Context ctx, String route, int reqCode) {
        Intent i = new Intent(ctx, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        i.putExtra("mizan_route", route);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
        return PendingIntent.getActivity(ctx, reqCode, i, flags);
    }

    public static void applyTheme(RemoteViews views, int rootId, int titleId, int subId, SharedPreferences sp) {
        String theme = sp.getString("w_theme", "navy");
        int alphaPct = Math.max(40, Math.min(100, sp.getInt("w_alpha", 95)));
        int bgRes = R.drawable.widget_bg_navy;
        int txtColor = Color.parseColor("#FAF6EE");
        int subColor = Color.parseColor("#CBD5E1");
        if ("light".equals(theme)) {
            bgRes = R.drawable.widget_bg_light;
            txtColor = Color.parseColor("#0D1B2A");
            subColor = Color.parseColor("#425366");
        } else if ("emerald".equals(theme)) {
            bgRes = R.drawable.widget_bg_emerald;
        } else if ("transparent".equals(theme) || alphaPct < 70) {
            bgRes = R.drawable.widget_bg_glass;
        }
        views.setInt(rootId, "setBackgroundResource", bgRes);
        if (titleId != 0) views.setTextColor(titleId, txtColor);
        if (subId != 0) views.setTextColor(subId, subColor);
    }
}
