package __PKG__;

import android.annotation.TargetApi;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.service.quicksettings.Tile;
import android.service.quicksettings.TileService;

@TargetApi(Build.VERSION_CODES.N)
public class OfficesFocusTileService extends TileService {

    private void syncTile() {
        Tile tile = getQsTile();
        if (tile == null) return;
        SharedPreferences sp = getSharedPreferences(OfficesFocusService.FOCUS_PREFS, Context.MODE_PRIVATE);
        boolean running = sp.getBoolean("running", false);
        tile.setState(running ? Tile.STATE_ACTIVE : Tile.STATE_INACTIVE);
        tile.setLabel(running ? "تركيز نشط ⏱️" : "تركيز 25د");
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            tile.setSubtitle(running ? "اضغط للإيقاف" : "بدء فوري");
        }
        tile.updateTile();
    }

    @Override
    public void onStartListening() {
        super.onStartListening();
        syncTile();
    }

    @Override
    public void onClick() {
        super.onClick();
        SharedPreferences sp = getSharedPreferences(OfficesFocusService.FOCUS_PREFS, Context.MODE_PRIVATE);
        boolean running = sp.getBoolean("running", false);
        Intent intent = new Intent(this, OfficesFocusService.class);
        if (running) {
            intent.setAction(OfficesFocusService.ACT_STOP);
            startService(intent);
        } else {
            intent.setAction(OfficesFocusService.ACT_START);
            intent.putExtra("durationSec", 1500);
            intent.putExtra("officeName", "جلسة تركيز 25د (بلاطة سريعة)");
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(intent);
            else startService(intent);
        }
        OfficesActionReceiver.pulseHaptic(this, 45L);
        syncTile();
    }
}
