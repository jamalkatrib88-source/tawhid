package __PKG__;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.CountDownTimer;
import android.os.IBinder;

public class OfficesFocusService extends Service {
    public static final String CHANNEL_ID = "off11_focus_live_v48";
    public static final int NOTIF_ID = 4811;
    public static final String FOCUS_PREFS = "Offices11FocusServicePrefs";
    public static final String ACT_START = "com.offices11.FOCUS_START";
    public static final String ACT_PAUSE = "com.offices11.FOCUS_PAUSE";
    public static final String ACT_RESUME = "com.offices11.FOCUS_RESUME";
    public static final String ACT_STOP = "com.offices11.FOCUS_STOP";

    private CountDownTimer timer = null;
    private long remainingMs = 0L;
    private boolean paused = false;
    private String officeName = "جلسة تركيز";
    private int plannedMinutes = 25;

    private void ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null && nm.getNotificationChannel(CHANNEL_ID) == null) {
                NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID,
                    "مؤقت التركيز الحي",
                    NotificationManager.IMPORTANCE_LOW
                );
                ch.setDescription("يعرض العد التنازلي لجلسة التركيز في شريط الإشعارات");
                ch.setSound(null, null);
                ch.enableVibration(false);
                nm.createNotificationChannel(ch);
            }
        }
    }

    private String fmtTime(long ms) {
        long totalSec = Math.max(0L, ms / 1000L);
        long min = totalSec / 60L;
        long sec = totalSec % 60L;
        return String.format("%02d:%02d", min, sec);
    }

    private void saveState(boolean running, boolean isPaused, long remMs, boolean completedFlag) {
        SharedPreferences sp = getSharedPreferences(FOCUS_PREFS, Context.MODE_PRIVATE);
        sp.edit()
            .putBoolean("running", running)
            .putBoolean("paused", isPaused)
            .putInt("remainingSec", (int) Math.max(0L, remMs / 1000L))
            .putString("officeName", officeName)
            .putInt("plannedMinutes", plannedMinutes)
            .putBoolean("completedPending", completedFlag)
            .apply();
    }

    private Notification buildNotification() {
        ensureChannel();
        PendingIntent openPi = OfficesWidgetProvider.makeRouteIntent(this, 610, "focus");

        Intent toggleIntent = new Intent(this, OfficesFocusService.class);
        toggleIntent.setAction(paused ? ACT_RESUME : ACT_PAUSE);
        PendingIntent togglePi = PendingIntent.getService(
            this, 611, toggleIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent stopIntent = new Intent(this, OfficesFocusService.class);
        stopIntent.setAction(ACT_STOP);
        PendingIntent stopPi = PendingIntent.getService(
            this, 612, stopIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Notification.Builder nb = (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
            ? new Notification.Builder(this, CHANNEL_ID)
            : new Notification.Builder(this);

        String title = (paused ? "⏸ متوقف مؤقتاً — " : "⏱️ تركيز نشط — ") + fmtTime(remainingMs);
        nb.setSmallIcon(android.R.drawable.ic_media_play)
          .setContentTitle(title)
          .setContentText(officeName)
          .setOngoing(!paused)
          .setOnlyAlertOnce(true)
          .setContentIntent(openPi);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            nb.addAction(new Notification.Action.Builder(
                paused ? android.R.drawable.ic_media_play : android.R.drawable.ic_media_pause,
                paused ? "▶ استئناف" : "⏸ إيقاف مؤقت",
                togglePi
            ).build());
            nb.addAction(new Notification.Action.Builder(
                android.R.drawable.ic_menu_close_clear_cancel,
                "⏹ إنهاء",
                stopPi
            ).build());
        }
        return nb.build();
    }

    private void startForegroundCompat(Notification notif) {
        try {
            if (Build.VERSION.SDK_INT >= 34) {
                startForeground(NOTIF_ID, notif, 1073741824);
            } else {
                startForeground(NOTIF_ID, notif);
            }
        } catch (Throwable t) {
            try { startForeground(NOTIF_ID, notif); } catch (Throwable ignored) {}
        }
    }

    private void updateNotif() {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            try { nm.notify(NOTIF_ID, buildNotification()); } catch (Exception ignored) {}
        }
    }

    private void startCountdown(long ms) {
        if (timer != null) { timer.cancel(); timer = null; }
        remainingMs = Math.max(1000L, ms);
        paused = false;
        saveState(true, false, remainingMs, false);
        startForegroundCompat(buildNotification());

        timer = new CountDownTimer(remainingMs, 1000L) {
            @Override
            public void onTick(long millisUntilFinished) {
                remainingMs = millisUntilFinished;
                saveState(true, false, remainingMs, false);
                updateNotif();
            }

            @Override
            public void onFinish() {
                remainingMs = 0L;
                paused = false;
                saveState(false, false, 0L, true);
                OfficesActionReceiver.queueAction(OfficesFocusService.this, "focus_done", String.valueOf(plannedMinutes));
                OfficesActionReceiver.pulseHaptic(OfficesFocusService.this, 220L);
                stopForeground(true);
                stopSelf();
            }
        }.start();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String act = intent != null ? intent.getAction() : null;
        if (ACT_STOP.equals(act)) {
            if (timer != null) { timer.cancel(); timer = null; }
            saveState(false, false, 0L, false);
            stopForeground(true);
            stopSelf();
            return START_NOT_STICKY;
        }
        if (ACT_PAUSE.equals(act)) {
            if (timer != null) { timer.cancel(); timer = null; }
            paused = true;
            saveState(true, true, remainingMs, false);
            updateNotif();
            return START_NOT_STICKY;
        }
        if (ACT_RESUME.equals(act)) {
            if (remainingMs > 1000L) startCountdown(remainingMs);
            return START_NOT_STICKY;
        }
        if (intent != null) {
            int durSec = intent.getIntExtra("durationSec", 1500);
            String off = intent.getStringExtra("officeName");
            if (off != null && !off.isEmpty()) officeName = off;
            plannedMinutes = Math.max(1, durSec / 60);
            startCountdown(Math.max(5, durSec) * 1000L);
        }
        return START_NOT_STICKY;
    }

    @Override
    public void onDestroy() {
        if (timer != null) { timer.cancel(); timer = null; }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
