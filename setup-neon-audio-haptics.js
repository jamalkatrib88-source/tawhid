/**
 * setup-neon-audio-haptics.js — NEON TITAN v4.0 Phase 1 Native Engine
 * 1) Synthesizes 6 clean 16-bit PCM WAV audio files into android/app/src/main/res/raw/
 * 2) Generates NeonAudioHapticsPlugin.java (AudioManager, AudioAttributes, AudioFocus,
 *    MediaPlayer, Versioned NotificationChannels with custom res/raw sounds,
 *    Channel Settings launcher, VibratorManager/VibrationEffect/VibrationAttributes)
 * 3) Registers NeonAudioHapticsPlugin idempotently in MainActivity.java
 */
const fs = require("fs");
const path = require("path");

function findFileRecursive(dir, filename) {
  if (!fs.existsSync(dir)) return null;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      const hit = findFileRecursive(full, filename);
      if (hit) return hit;
    } else if (e.isFile() && e.name === filename) {
      return full;
    }
  }
  return null;
}

function synthWavBuffer(notes, sampleRate = 22050) {
  let totalDur = 0;
  for (const n of notes) totalDur = Math.max(totalDur, (n.start || 0) + (n.dur || 0.2));
  const numSamples = Math.max(1, Math.floor((totalDur + 0.05) * sampleRate));
  const pcm = new Int16Array(numSamples);

  for (const n of notes) {
    const s0 = Math.floor((n.start || 0) * sampleRate);
    const len = Math.floor((n.dur || 0.2) * sampleRate);
    const freq = n.freq || 523.25;
    const gain = n.gain || 0.35;
    const harm = n.harm || 0.25;
    for (let i = 0; i < len && (s0 + i) < numSamples; i++) {
      const t = i / sampleRate;
      const envAttack = Math.min(1, i / Math.max(1, sampleRate * 0.012));
      const envDecay = Math.exp(-t * (n.decay || 5.2));
      const env = envAttack * envDecay;
      const val = (Math.sin(2 * Math.PI * freq * t) + harm * Math.sin(2 * Math.PI * freq * 2 * t)) * gain * env;
      const mixed = pcm[s0 + i] + Math.round(val * 32767);
      pcm[s0 + i] = Math.max(-32767, Math.min(32767, mixed));
    }
  }

  const dataBytes = numSamples * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < numSamples; i++) {
    buf.writeInt16LE(pcm[i], 44 + i * 2);
  }
  return buf;
}

const TONE_DEFS = {
  off11_chime_warm: [
    { start: 0.00, dur: 0.38, freq: 523.25, gain: 0.36, decay: 4.5 },
    { start: 0.14, dur: 0.40, freq: 659.25, gain: 0.34, decay: 4.5 },
    { start: 0.28, dur: 0.55, freq: 783.99, gain: 0.36, decay: 3.6 }
  ],
  off11_bell_crystal: [
    { start: 0.00, dur: 0.65, freq: 880.00, gain: 0.34, harm: 0.40, decay: 4.2 },
    { start: 0.18, dur: 0.70, freq: 1174.66, gain: 0.28, harm: 0.30, decay: 3.8 }
  ],
  off11_pulse_soft: [
    { start: 0.00, dur: 0.16, freq: 622.25, gain: 0.30, harm: 0.15, decay: 12.0 }
  ],
  off11_alert_focus: [
    { start: 0.00, dur: 0.28, freq: 698.46, gain: 0.38, decay: 5.5 },
    { start: 0.24, dur: 0.34, freq: 880.00, gain: 0.38, decay: 4.8 },
    { start: 0.48, dur: 0.50, freq: 1046.50, gain: 0.38, decay: 3.8 }
  ],
  off11_fajr_melody: [
    { start: 0.00, dur: 0.45, freq: 440.00, gain: 0.32, harm: 0.20, decay: 3.8 },
    { start: 0.22, dur: 0.48, freq: 554.37, gain: 0.32, harm: 0.20, decay: 3.8 },
    { start: 0.44, dur: 0.55, freq: 659.25, gain: 0.34, harm: 0.22, decay: 3.5 },
    { start: 0.68, dur: 0.80, freq: 880.00, gain: 0.36, harm: 0.25, decay: 2.8 }
  ],
  off11_error_low: [
    { start: 0.00, dur: 0.16, freq: 240.00, gain: 0.35, harm: 0.25, decay: 10.0 },
    { start: 0.14, dur: 0.22, freq: 185.00, gain: 0.35, harm: 0.25, decay: 8.5 }
  ]
};

const rawDir = path.join("android", "app", "src", "main", "res", "raw");
fs.mkdirSync(rawDir, { recursive: true });
for (const [name, notes] of Object.entries(TONE_DEFS)) {
  const wav = synthWavBuffer(notes);
  fs.writeFileSync(path.join(rawDir, `${name}.wav`), wav);
}
console.log(`[NeonAudio] Generated ${Object.keys(TONE_DEFS).length} PCM WAV tones in ${rawDir}`);

const mainJavaRoot = path.join("android", "app", "src", "main", "java");
const mainActivityPath = findFileRecursive(mainJavaRoot, "MainActivity.java");
if (!mainActivityPath) {
  console.error("[NeonAudio] ERROR: MainActivity.java not found under", mainJavaRoot);
  process.exit(1);
}
let mainJava = fs.readFileSync(mainActivityPath, "utf8");
const pkgMatch = mainJava.match(/^\s*package\s+([a-zA-Z0-9_.]+)\s*;/m);
if (!pkgMatch) {
  console.error("[NeonAudio] ERROR: Could not determine package name from", mainActivityPath);
  process.exit(1);
}
const pkg = pkgMatch[1];
const pkgDir = path.dirname(mainActivityPath);

const pluginJava = `package ${pkg};

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.List;

@CapacitorPlugin(name = "NeonAudioHaptics")
public class NeonAudioHapticsPlugin extends Plugin {
    private MediaPlayer activePlayer = null;
    private AudioFocusRequest activeFocusReq = null;

    private synchronized void releaseActivePlayer(Context ctx) {
        if (activePlayer != null) {
            try {
                if (activePlayer.isPlaying()) activePlayer.stop();
            } catch (Exception ignored) {}
            try { activePlayer.release(); } catch (Exception ignored) {}
            activePlayer = null;
        }
        if (ctx != null && activeFocusReq != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            try {
                AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
                if (am != null) am.abandonAudioFocusRequest(activeFocusReq);
            } catch (Exception ignored) {}
            activeFocusReq = null;
        }
    }

    private Vibrator getVibratorService(Context ctx) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            VibratorManager vm = (VibratorManager) ctx.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
            return vm != null ? vm.getDefaultVibrator() : null;
        }
        return (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
    }

    @PluginMethod
    public void getAudioStatus(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        try {
            AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            int ringer = am != null ? am.getRingerMode() : AudioManager.RINGER_MODE_NORMAL;
            String ringerStr = ringer == AudioManager.RINGER_MODE_SILENT ? "silent"
                    : (ringer == AudioManager.RINGER_MODE_VIBRATE ? "vibrate" : "normal");
            int musicVol = am != null ? am.getStreamVolume(AudioManager.STREAM_MUSIC) : 0;
            int maxMusic = am != null ? am.getStreamMaxVolume(AudioManager.STREAM_MUSIC) : 15;
            int notifVol = am != null ? am.getStreamVolume(AudioManager.STREAM_NOTIFICATION) : 0;
            int maxNotif = am != null ? am.getStreamMaxVolume(AudioManager.STREAM_NOTIFICATION) : 7;

            boolean dndActive = false;
            if (nm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                int filter = nm.getCurrentInterruptionFilter();
                dndActive = (filter != NotificationManager.INTERRUPTION_FILTER_ALL && filter != NotificationManager.INTERRUPTION_FILTER_UNKNOWN);
            }

            boolean btConnected = false;
            boolean wiredConnected = false;
            if (am != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                AudioDeviceInfo[] devs = am.getDevices(AudioManager.GET_DEVICES_OUTPUTS);
                if (devs != null) {
                    for (AudioDeviceInfo d : devs) {
                        int t = d.getType();
                        if (t == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP || t == AudioDeviceInfo.TYPE_BLUETOOTH_SCO) btConnected = true;
                        if (t == AudioDeviceInfo.TYPE_WIRED_HEADSET || t == AudioDeviceInfo.TYPE_WIRED_HEADPHONES || t == AudioDeviceInfo.TYPE_USB_HEADSET) wiredConnected = true;
                    }
                }
            }

            ret.put("ringerMode", ringerStr);
            ret.put("musicVolume", musicVol);
            ret.put("maxMusicVolume", maxMusic);
            ret.put("notificationVolume", notifVol);
            ret.put("maxNotificationVolume", maxNotif);
            ret.put("dndActive", dndActive);
            ret.put("bluetoothConnected", btConnected);
            ret.put("wiredHeadset", wiredConnected);
            ret.put("apiLevel", Build.VERSION.SDK_INT);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("AUDIO_STATUS_ERR: " + e.getMessage());
        }
    }

    @PluginMethod
    public void playTone(PluginCall call) {
        Context ctx = getContext();
        String toneId = call.getString("toneId", "off11_chime_warm");
        float vol = call.getFloat("volume", 0.85f);
        boolean respectSilent = call.getBoolean("respectSilent", true);
        String usage = call.getString("usage", "sonification");

        if (toneId == null || !toneId.matches("^[a-z0-9_]+$")) {
            call.reject("INVALID_TONE_ID");
            return;
        }
        vol = Math.max(0.0f, Math.min(1.0f, vol));

        try {
            AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
            if (respectSilent && am != null && am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL) {
                JSObject skip = new JSObject();
                skip.put("played", false);
                skip.put("reason", "RINGER_SILENT_OR_VIBRATE");
                call.resolve(skip);
                return;
            }

            int resId = ctx.getResources().getIdentifier(toneId, "raw", ctx.getPackageName());
            if (resId == 0) {
                call.reject("TONE_NOT_FOUND: " + toneId);
                return;
            }

            releaseActivePlayer(ctx);

            int attrUsage = "notification".equals(usage) ? AudioAttributes.USAGE_NOTIFICATION
                    : ("alarm".equals(usage) ? AudioAttributes.USAGE_ALARM : AudioAttributes.USAGE_ASSISTANCE_SONIFICATION);
            int attrContent = "sonification".equals(usage) ? AudioAttributes.CONTENT_TYPE_SONIFICATION : AudioAttributes.CONTENT_TYPE_MUSIC;

            AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(attrUsage)
                    .setContentType(attrContent)
                    .build();

            if (am != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                activeFocusReq = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                        .setAudioAttributes(attrs)
                        .setAcceptsDelayedFocusGain(false)
                        .build();
                am.requestAudioFocus(activeFocusReq);
            }

            MediaPlayer mp = new MediaPlayer();
            mp.setAudioAttributes(attrs);
            Uri uri = Uri.parse(ContentResolver.SCHEME_ANDROID_RESOURCE + "://" + ctx.getPackageName() + "/" + resId);
            mp.setDataSource(ctx, uri);
            mp.setVolume(vol, vol);
            mp.setOnCompletionListener(player -> releaseActivePlayer(ctx));
            mp.setOnErrorListener((player, what, extra) -> {
                releaseActivePlayer(ctx);
                return true;
            });
            mp.prepare();
            activePlayer = mp;
            mp.start();

            JSObject ret = new JSObject();
            ret.put("played", true);
            ret.put("toneId", toneId);
            call.resolve(ret);
        } catch (Exception e) {
            releaseActivePlayer(ctx);
            call.reject("PLAY_TONE_FAILED: " + e.getMessage());
        }
    }

    @PluginMethod
    public void stopAllAudio(PluginCall call) {
        releaseActivePlayer(getContext());
        JSObject ret = new JSObject();
        ret.put("stopped", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void createVersionedChannel(PluginCall call) {
        Context ctx = getContext();
        String baseId = call.getString("baseId", "off11_general");
        String versionTag = call.getString("versionTag", "v1");
        String name = call.getString("name", "تذكيرات منظومة المكاتب");
        String desc = call.getString("description", "");
        int importance = call.getInt("importance", 4);
        String soundName = call.getString("soundName", "default");
        boolean enableVib = call.getBoolean("enableVibration", true);
        String vibPatternId = call.getString("vibrationPattern", "double");

        String channelId = baseId + "_" + versionTag;
        JSObject ret = new JSObject();
        ret.put("channelId", channelId);

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            ret.put("created", true);
            call.resolve(ret);
            return;
        }

        try {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) {
                call.reject("NO_NOTIFICATION_MANAGER");
                return;
            }

            List<NotificationChannel> existing = nm.getNotificationChannels();
            if (existing != null) {
                for (NotificationChannel ch : existing) {
                    String cid = ch.getId();
                    if (cid != null && (cid.equals(baseId) || cid.startsWith(baseId + "_")) && !cid.equals(channelId)) {
                        try { nm.deleteNotificationChannel(cid); } catch (Exception ignored) {}
                    }
                }
            }

            int imp = Math.max(NotificationManager.IMPORTANCE_LOW, Math.min(NotificationManager.IMPORTANCE_HIGH, importance));
            NotificationChannel channel = new NotificationChannel(channelId, name, imp);
            channel.setDescription(desc);
            channel.enableVibration(enableVib);
            if (enableVib) {
                channel.setVibrationPattern(resolveTimings(vibPatternId, null));
            }

            AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build();

            if ("silent".equals(soundName)) {
                channel.setSound(null, null);
            } else if (soundName != null && soundName.matches("^off11_[a-z0-9_]+$")) {
                int resId = ctx.getResources().getIdentifier(soundName, "raw", ctx.getPackageName());
                if (resId != 0) {
                    Uri soundUri = Uri.parse(ContentResolver.SCHEME_ANDROID_RESOURCE + "://" + ctx.getPackageName() + "/" + resId);
                    channel.setSound(soundUri, attrs);
                }
            }

            nm.createNotificationChannel(channel);
            ret.put("created", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("CHANNEL_ERR: " + e.getMessage());
        }
    }

    @PluginMethod
    public void openChannelSettings(PluginCall call) {
        Context ctx = getContext();
        String channelId = call.getString("channelId", "");
        try {
            Intent intent;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && channelId != null && !channelId.isEmpty()) {
                intent = new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS);
                intent.putExtra(Settings.EXTRA_APP_PACKAGE, ctx.getPackageName());
                intent.putExtra(Settings.EXTRA_CHANNEL_ID, channelId);
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                intent.putExtra(Settings.EXTRA_APP_PACKAGE, ctx.getPackageName());
            } else {
                intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx.getPackageName()));
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(intent);
            JSObject ret = new JSObject();
            ret.put("opened", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("OPEN_SETTINGS_ERR: " + e.getMessage());
        }
    }

    private long[] resolveTimings(String patternId, JSArray customArr) {
        if ("custom".equals(patternId) && customArr != null && customArr.length() >= 2) {
            try {
                int n = Math.min(12, customArr.length());
                long[] out = new long[n];
                for (int i = 0; i < n; i++) {
                    long v = Math.max(0L, Math.min(1500L, customArr.getLong(i)));
                    out[i] = v;
                }
                return out;
            } catch (Exception ignored) {}
        }
        if ("short".equals(patternId)) return new long[]{0, 35};
        if ("double".equals(patternId)) return new long[]{0, 45, 55, 55};
        if ("triple".equals(patternId)) return new long[]{0, 40, 45, 40, 45, 65};
        if ("long".equals(patternId)) return new long[]{0, 260};
        if ("gentle".equals(patternId)) return new long[]{0, 22};
        if ("strong".equals(patternId)) return new long[]{0, 110, 60, 140};
        if ("heartbeat".equals(patternId)) return new long[]{0, 45, 70, 90, 180, 45, 70, 90};
        return new long[]{0, 40};
    }

    @PluginMethod
    public void getVibratorCapabilities(PluginCall call) {
        Context ctx = getContext();
        Vibrator vib = getVibratorService(ctx);
        boolean hasVib = vib != null && vib.hasVibrator();
        boolean hasAmp = false;
        if (hasVib && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            try { hasAmp = vib.hasAmplitudeControl(); } catch (Exception ignored) {}
        }
        JSObject ret = new JSObject();
        ret.put("hasVibrator", hasVib);
        ret.put("hasAmplitudeControl", hasAmp);
        ret.put("apiLevel", Build.VERSION.SDK_INT);
        call.resolve(ret);
    }

    @PluginMethod
    public void vibratePattern(PluginCall call) {
        Context ctx = getContext();
        Vibrator vib = getVibratorService(ctx);
        JSObject ret = new JSObject();
        if (vib == null || !vib.hasVibrator()) {
            ret.put("vibrated", false);
            ret.put("reason", "NO_VIBRATOR_HARDWARE");
            call.resolve(ret);
            return;
        }

        String patternId = call.getString("patternId", "short");
        JSArray customArr = call.getArray("customTimings");
        int reqAmp = call.getInt("amplitude", -1);
        String category = call.getString("category", "touch");

        long[] timings = resolveTimings(patternId, customArr);

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                boolean supportsAmp = vib.hasAmplitudeControl();
                VibrationEffect effect;
                if (supportsAmp && reqAmp >= 1 && reqAmp <= 255) {
                    int[] amps = new int[timings.length];
                    for (int i = 0; i < timings.length; i++) {
                        amps[i] = (i % 2 == 1) ? reqAmp : 0;
                    }
                    effect = VibrationEffect.createWaveform(timings, amps, -1);
                } else {
                    effect = VibrationEffect.createWaveform(timings, -1);
                }

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    int usage = "notification".equals(category) ? VibrationAttributes.USAGE_NOTIFICATION
                            : ("alarm".equals(category) ? VibrationAttributes.USAGE_ALARM : VibrationAttributes.USAGE_TOUCH);
                    VibrationAttributes vAttr = new VibrationAttributes.Builder().setUsage(usage).build();
                    vib.vibrate(effect, vAttr);
                } else {
                    vib.vibrate(effect);
                }
            } else {
                vib.vibrate(timings, -1);
            }
            ret.put("vibrated", true);
            ret.put("patternId", patternId);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("VIBRATE_ERR: " + e.getMessage());
        }
    }

    @PluginMethod
    public void cancelVibration(PluginCall call) {
        try {
            Vibrator vib = getVibratorService(getContext());
            if (vib != null) vib.cancel();
            JSObject ret = new JSObject();
            ret.put("cancelled", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("CANCEL_VIB_ERR: " + e.getMessage());
        }
    }

    @Override
    protected void handleOnDestroy() {
        releaseActivePlayer(getContext());
        super.handleOnDestroy();
    }
}
`;

fs.writeFileSync(path.join(pkgDir, "NeonAudioHapticsPlugin.java"), pluginJava, "utf8");

if (/registerPlugin\s*\(\s*NeonAudioHapticsPlugin\.class\s*\)/.test(mainJava)) {
  console.log("[NeonAudio] NeonAudioHapticsPlugin already registered in MainActivity.java.");
} else if (/super\.onCreate\s*\([^;]*\)\s*;/.test(mainJava)) {
  mainJava = mainJava.replace(
    /([ \t]*)(super\.onCreate\s*\([^;]*\)\s*;)/,
    `$1registerPlugin(NeonAudioHapticsPlugin.class);\n$1$2`
  );
  fs.writeFileSync(mainActivityPath, mainJava, "utf8");
  console.log("[NeonAudio] Registered NeonAudioHapticsPlugin in MainActivity.java.");
} else {
  const clsRe = /(class\s+MainActivity\s+extends\s+[^{]+\{)/;
  if (!clsRe.test(mainJava)) throw new Error("MainActivity class header not found");
  mainJava = mainJava.replace(
    clsRe,
    `$1\n    @Override\n    public void onCreate(android.os.Bundle savedInstanceState) {\n        registerPlugin(NeonAudioHapticsPlugin.class);\n        super.onCreate(savedInstanceState);\n    }\n`
  );
  fs.writeFileSync(mainActivityPath, mainJava, "utf8");
  console.log("[NeonAudio] Created onCreate with NeonAudioHapticsPlugin in MainActivity.java.");
}
console.log("[NeonAudio] Phase 1 Native Audio & Haptics Engine setup complete.");
