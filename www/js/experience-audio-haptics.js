/* منظومة الصوت التفاعلي والإشعارات والاهتزاز AL-MIZAN V75.0 (NEON TITAN v4.0):
   - محرك أصوات تفاعلي WebAudio عالي النقاء (6 نغمات مدمجة + استيراد نغمة من الجهاز أوفلاين + حجم صوت مستقل وتكرار)
   - ربط أصيل مع Android Notification Channels و Daily AlarmManager و POST_NOTIFICATIONS عبر MizanExperiencePlugin
   - محرك اهتزاز بـ 7 أنماط حقيقية (Short / Double / Triple / Long / Gentle / Strong / Custom) مع فحص قدرات المحرك */
window.GoldExperience = (() => {
  'use strict';

  const EXP_KEY = 'mizan_v75_experience_prefs';
  const CUSTOM_TONE_ID = 'custom_ui_tone_v75';
  const { STORES, put, get, del } = window.GoldCore;

  const SOUND_TONES = [
    { id: 'crystal', name: 'كريستال ناعم', notes: [784, 1046.5], dur: 0.085, wave: 'sine' },
    { id: 'golden', name: 'نغمة ذهبية', notes: [523.25, 659.25, 784], dur: 0.09, wave: 'triangle' },
    { id: 'wood', name: 'نقرة خشبية هادئة', notes: [420, 290], dur: 0.055, wave: 'sine' },
    { id: 'bell', name: 'جرس أكاديمي', notes: [880, 1318.5], dur: 0.14, wave: 'sine' },
    { id: 'pulse', name: 'نبضة إلكترونية', notes: [600, 720], dur: 0.065, wave: 'triangle' },
    { id: 'triumph', name: 'نغمة نجاح ثلاثية', notes: [523.25, 659.25, 1046.5], dur: 0.10, wave: 'sine' }
  ];

  const VIBRATION_PATTERNS = [
    { id: 'short', name: 'نبضة قصيرة (Short)', web: [40] },
    { id: 'double', name: 'نبضتان (Double)', web: [60, 70, 60] },
    { id: 'triple', name: 'ثلاث نبضات (Triple)', web: [50, 55, 50, 55, 50] },
    { id: 'long', name: 'نبضة طويلة (Long)', web: [240] },
    { id: 'gentle', name: 'لمسة خفيفة (Gentle)', web: [28] },
    { id: 'strong', name: 'تنبيه قوي (Strong)', web: [130, 65, 170] },
    { id: 'custom', name: 'نمط مخصص (Custom)', web: [45, 55, 110, 55, 45] }
  ];

  const DEFAULT_EXP = {
    soundMaster: true,
    soundTap: false,
    soundSuccess: true,
    soundError: true,
    soundNotif: true,
    soundTransition: false,
    soundTone: 'golden',
    soundVolume: 0.72,
    soundRepeat: 1,
    useCustomTone: false,
    customToneName: '',

    vibMaster: true,
    vibTap: true,
    vibNotif: true,
    vibAlert: true,
    vibPattern: 'short',
    vibAlertPattern: 'double',
    vibIntensity: 80,
    vibDurationScale: 1.0,

    notifMaster: true,
    notifStudy: true,
    notifSm2: true,
    notifAlerts: true,
    notifHour: 20,
    notifMinute: 0,
    notifVibrate: true,
    notifInAppStyle: 'toast'
  };

  let audioCtx = null;
  let lastPlayTs = 0;
  let customToneBufferUrl = null;
  let customToneAudio = null;

  function nativeBridge() {
    return (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.MizanExperience) || null;
  }

  function isNativeAndroid() {
    return Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
  }

  function getPrefs() {
    try {
      const raw = JSON.parse(localStorage.getItem(EXP_KEY) || '{}');
      return { ...DEFAULT_EXP, ...raw };
    } catch { return { ...DEFAULT_EXP }; }
  }

  function savePrefs(patch = {}) {
    const next = { ...getPrefs(), ...patch };
    try { localStorage.setItem(EXP_KEY, JSON.stringify(next)); } catch {}
    return next;
  }

  function resetDefaults() {
    try { localStorage.setItem(EXP_KEY, JSON.stringify({ ...DEFAULT_EXP })); } catch {}
    return { ...DEFAULT_EXP };
  }

  function ensureAudioCtx() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  async function importCustomToneFile(file) {
    if (!file || !file.type || !file.type.startsWith('audio/')) {
      throw new Error('اختر ملفاً صوتياً صالحاً (MP3 / WAV / OGG / M4A).');
    }
    if (file.size > 3 * 1024 * 1024) {
      throw new Error('حجم النغمة يتجاوز الحد المسموح (3 MB).');
    }
    const buf = await file.arrayBuffer();
    await put(STORES.AUDIO_BLOBS, { key: CUSTOM_TONE_ID, name: file.name, mime: file.type, data: buf, updatedAt: Date.now() });
    customToneBufferUrl = null;
    savePrefs({ useCustomTone: true, customToneName: file.name.slice(0, 48) });
    return file.name;
  }

  async function clearCustomTone() {
    await del(STORES.AUDIO_BLOBS, CUSTOM_TONE_ID).catch(() => {});
    customToneBufferUrl = null;
    savePrefs({ useCustomTone: false, customToneName: '' });
  }

  async function playCustomBlobTone(vol) {
    try {
      if (!customToneBufferUrl) {
        const rec = await get(STORES.AUDIO_BLOBS, CUSTOM_TONE_ID).catch(() => null);
        if (!rec || !rec.data) return false;
        customToneBufferUrl = URL.createObjectURL(new Blob([rec.data], { type: rec.mime || 'audio/mpeg' }));
      }
      if (customToneAudio) { customToneAudio.pause(); customToneAudio.currentTime = 0; }
      customToneAudio = new Audio(customToneBufferUrl);
      customToneAudio.volume = Math.max(0.05, Math.min(1, vol));
      await customToneAudio.play();
      return true;
    } catch { return false; }
  }

  // تشغيل صوت داخلي ذكي (مع منع التداخل السريع خلال 70ms واحترام فئات الصوت والحجم!)
  async function playSound(category = 'tap', forcePreviewTone = null) {
    const p = getPrefs();
    if (!forcePreviewTone) {
      if (!p.soundMaster) return false;
      if (category === 'tap' && !p.soundTap) return false;
      if (category === 'success' && !p.soundSuccess) return false;
      if (category === 'error' && !p.soundError) return false;
      if (category === 'notif' && !p.soundNotif) return false;
      if (category === 'transition' && !p.soundTransition) return false;
    }

    const now = Date.now();
    if (!forcePreviewTone && now - lastPlayTs < 75) return false;
    lastPlayTs = now;

    const vol = Math.max(0.05, Math.min(1, Number(p.soundVolume) || 0.72));
    if (!forcePreviewTone && p.useCustomTone && (category === 'notif' || category === 'success')) {
      const okCustom = await playCustomBlobTone(vol);
      if (okCustom) return true;
    }

    const ctx = ensureAudioCtx();
    if (!ctx) return false;

    const toneId = forcePreviewTone || (category === 'error' ? 'wood' : (category === 'success' ? 'triumph' : (category === 'tap' ? 'wood' : p.soundTone)));
    const spec = SOUND_TONES.find((t) => t.id === toneId) || SOUND_TONES[1];
    const repeats = forcePreviewTone ? 1 : (category === 'notif' ? Math.max(1, Math.min(3, Number(p.soundRepeat) || 1)) : 1);

    try {
      const baseT = ctx.currentTime + 0.01;
      for (let rep = 0; rep < repeats; rep++) {
        const repOffset = rep * (spec.notes.length * spec.dur + 0.14);
        spec.notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = spec.wave || 'sine';
          osc.frequency.setValueAtTime(category === 'error' ? freq * 0.68 : freq, baseT + repOffset + idx * spec.dur);
          const start = baseT + repOffset + idx * spec.dur;
          const end = start + spec.dur + 0.04;
          gain.gain.setValueAtTime(0.001, start);
          gain.gain.linearRampToValueAtTime(vol * 0.28, start + 0.014);
          gain.gain.exponentialRampToValueAtTime(0.001, end);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(end + 0.01);
        });
      }
      return true;
    } catch { return false; }
  }

  async function playNativeSystemTone(kind = 'notification') {
    const br = nativeBridge();
    if (br && typeof br.playSystemTone === 'function') {
      return await br.playSystemTone({ kind });
    }
    await playSound('notif', getPrefs().soundTone);
    return { ok: true, fallback: 'web_audio' };
  }

  // ==================== الاهتزاز والاستجابة اللمسية ====================
  async function getVibrationCapabilities() {
    const br = nativeBridge();
    if (br && typeof br.getVibrationCapabilities === 'function') {
      try { return await br.getVibrationCapabilities(); } catch {}
    }
    return {
      hasVibrator: typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function',
      hasAmplitudeControl: false,
      apiLevel: 0
    };
  }

  async function vibrate(category = 'tap', forcePattern = null) {
    const p = getPrefs();
    if (!forcePattern) {
      if (!p.vibMaster) return false;
      if (category === 'tap' && !p.vibTap) return false;
      if (category === 'notif' && !p.vibNotif) return false;
      if (category === 'alert' && !p.vibAlert) return false;
    }
    const pat = forcePattern || (category === 'alert' || category === 'notif' ? p.vibAlertPattern : p.vibPattern);
    const br = nativeBridge();
    if (br && typeof br.vibratePattern === 'function') {
      try {
        const res = await br.vibratePattern({ pattern: pat, intensity: Number(p.vibIntensity) || 80, durationScale: Number(p.vibDurationScale) || 1.0 });
        return Boolean(res && res.ok);
      } catch {}
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const spec = VIBRATION_PATTERNS.find((v) => v.id === pat) || VIBRATION_PATTERNS[0];
      const scale = Number(p.vibDurationScale) || 1.0;
      navigator.vibrate(spec.web.map((ms) => Math.max(15, Math.round(ms * scale))));
      return true;
    }
    return false;
  }

  // ==================== الإشعارات والقنوات والجدولة ====================
  async function checkNotificationPermission() {
    const br = nativeBridge();
    if (br && typeof br.checkNotificationPermission === 'function') {
      try { return await br.checkNotificationPermission(); } catch {}
    }
    const webGranted = typeof Notification !== 'undefined' && Notification.permission === 'granted';
    return { granted: webGranted, runtimeGranted: webGranted, systemEnabled: true, mode: 'web' };
  }

  async function requestNotificationPermission() {
    const br = nativeBridge();
    if (br && typeof br.requestNotificationPermission === 'function') {
      return await br.requestNotificationPermission();
    }
    if (typeof Notification !== 'undefined' && typeof Notification.requestPermission === 'function') {
      const res = await Notification.requestPermission();
      return { granted: res === 'granted', runtimeGranted: res === 'granted', systemEnabled: true };
    }
    return { granted: false, runtimeGranted: false, systemEnabled: false };
  }

  async function openSystemNotificationSettings() {
    const br = nativeBridge();
    if (br && typeof br.openNotificationSettings === 'function') {
      return await br.openNotificationSettings();
    }
    return { ok: false, reason: 'native_only' };
  }

  async function sendTestNotification(category = 'study') {
    const p = getPrefs();
    const map = {
      study: { channelId: 'mizan_study_reminders', title: 'الميزان المحاسبي — تذكير الدراسة', body: 'إشعار تجريبي حيّ — اضغط لفتح الأقسام العلمية مباشرة.', route: 'sections' },
      sm2: { channelId: 'mizan_sm2_review', title: 'الميزان — مراجعة SM-2 المستحقة', body: 'لديك بطاقات مراجعة متباعدة بانتظارك — اضغط للبدء.', route: 'sm2' },
      alerts: { channelId: 'mizan_alerts', title: 'الميزان — تنبيه النظام والمكتبة', body: 'المكتبة والنسخ الاحتياطي في حالة سليمة ✓', route: 'library' }
    };
    const spec = map[category] || map.study;
    const br = nativeBridge();
    if (br && typeof br.sendTestNotification === 'function') {
      return await br.sendTestNotification({ ...spec, vibrate: Boolean(p.notifVibrate && p.vibMaster) });
    }
    await playSound('notif');
    await vibrate('notif');
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(spec.title, { body: spec.body });
      return { ok: true, mode: 'web_notification' };
    }
    return { ok: true, mode: 'in_app_fallback' };
  }

  async function syncDailyReminderSchedule() {
    const p = getPrefs();
    const enabled = Boolean(p.notifMaster && (p.notifStudy || p.notifSm2));
    const br = nativeBridge();
    if (br && typeof br.scheduleDailyReminder === 'function') {
      return await br.scheduleDailyReminder({
        enabled,
        hour: Number(p.notifHour) || 20,
        minute: Number(p.notifMinute) || 0,
        title: p.notifSm2 ? 'وقت المراجعة المتباعدة في الميزان' : 'وقت القراءة اليومية في الميزان',
        body: 'افتح تطبيق الميزان لمتابعة بطاقاتك ودراساتك المحاسبية.',
        route: p.notifSm2 ? 'sm2' : 'sections'
      });
    }
    return { ok: true, mode: 'saved_local_only', enabled };
  }

  async function getDeviceAudioDiagnostics() {
    const br = nativeBridge();
    if (br && typeof br.getAudioStatus === 'function') {
      try { return await br.getAudioStatus(); } catch {}
    }
    return { ringerMode: 'web_browser', musicVolumePct: 100, notifVolumePct: 100, headsetOrBluetooth: false, dndActive: false, apiLevel: 0 };
  }

  async function consumeLaunchRoute() {
    const br = nativeBridge();
    if (br && typeof br.getLaunchRoute === 'function') {
      try {
        const res = await br.getLaunchRoute();
        return (res && res.route) || '';
      } catch {}
    }
    return '';
  }

  // ربط MediaSession لدعم أزرار السماعة/البلوتوث وشاشة القفل عند تشغيل الصوت المحلي!
  function bindMediaSession(title, onPlay, onPause, onNext, onPrev) {
    try {
      if (!('mediaSession' in navigator)) return;
      navigator.mediaSession.metadata = new MediaMetadata({
        title: String(title || 'الميزان المحاسبي'),
        artist: 'المكتبة البحثية الصوتية',
        album: 'AL-MIZAN V75.0'
      });
      navigator.mediaSession.setActionHandler('play', onPlay || null);
      navigator.mediaSession.setActionHandler('pause', onPause || null);
      navigator.mediaSession.setActionHandler('nexttrack', onNext || null);
      navigator.mediaSession.setActionHandler('previoustrack', onPrev || null);
    } catch {}
  }

  return {
    SOUND_TONES,
    VIBRATION_PATTERNS,
    DEFAULT_EXP,
    isNativeAndroid,
    getPrefs,
    savePrefs,
    resetDefaults,
    importCustomToneFile,
    clearCustomTone,
    playSound,
    playNativeSystemTone,
    getVibrationCapabilities,
    vibrate,
    checkNotificationPermission,
    requestNotificationPermission,
    openSystemNotificationSettings,
    sendTestNotification,
    syncDailyReminderSchedule,
    getDeviceAudioDiagnostics,
    consumeLaunchRoute,
    bindMediaSession
  };
})();
