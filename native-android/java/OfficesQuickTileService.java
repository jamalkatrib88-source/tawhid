package __PKG__;

import android.annotation.TargetApi;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.service.quicksettings.Tile;
import android.service.quicksettings.TileService;

@TargetApi(Build.VERSION_CODES.N)
public class OfficesQuickTileService extends TileService {

    private void syncTileState() {
        Tile tile = getQsTile();
        if (tile == null) return;
        SharedPreferences prefs = getSharedPreferences(OfficesWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE);
        boolean active = prefs.getBoolean("emergencyShieldActive", false);
        tile.setState(active ? Tile.STATE_ACTIVE : Tile.STATE_INACTIVE);
        tile.setLabel(active ? "درع الطوارئ: نشط" : "درع المكاتب 11");
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            tile.setSubtitle(active ? "الحد الأدنى مفعّل" : "اضغط للتفعيل");
        }
        tile.updateTile();
    }

    @Override
    public void onStartListening() {
        super.onStartListening();
        syncTileState();
    }

    @Override
    public void onClick() {
        super.onClick();
        SharedPreferences prefs = getSharedPreferences(OfficesWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE);
        boolean next = !prefs.getBoolean("emergencyShieldActive", false);
        prefs.edit()
            .putBoolean("emergencyShieldActive", next)
            .putString("topOffice", next ? "🛡️ درع الطوارئ نشط (من شريط الإعدادات)" : "✓ تم إيقاف درع الطوارئ")
            .apply();
        OfficesActionReceiver.queueAction(this, "toggle_shield", next ? "1" : "0");
        OfficesActionReceiver.pulseHaptic(this, 45L);
        OfficesWidgetProvider.refreshAll(this);
        syncTileState();
    }
}
