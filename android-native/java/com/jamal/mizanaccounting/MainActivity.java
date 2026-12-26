package com.jamal.mizanaccounting;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    public static volatile String pendingLaunchRoute = "";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        captureRouteFromIntent(getIntent());
        registerPlugin(MizanExperiencePlugin.class);
        super.onCreate(savedInstanceState);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        captureRouteFromIntent(intent);
    }

    private void captureRouteFromIntent(Intent intent) {
        if (intent == null) return;
        String route = intent.getStringExtra("mizan_route");
        if (route != null && !route.trim().isEmpty()) {
            pendingLaunchRoute = route.trim();
        }
    }
}
