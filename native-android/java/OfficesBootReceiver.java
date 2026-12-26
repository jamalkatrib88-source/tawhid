package __PKG__;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class OfficesBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || intent.getAction() == null) return;
        String act = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(act) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(act)) {
            try { OfficesWidgetProvider.refreshAll(context); } catch (Exception ignored) {}
            try { OfficesAlarmReceiver.restoreAllAlarms(context); } catch (Exception ignored) {}
        }
    }
}
