/* محرك الصوت المحلي الأوفلاين V45.0 (صوت الذكاء الاصطناعي معطّل بالكامل بناءً على طلب المستخدم):
   - يعمل 100% محلياً عبر محرك أندرويد الأصيل (Capacitor TextToSpeech) أو Web Speech API
   - صفر توكن، صفر أخطاء 429، يعمل بدون إنترنت
   - تشكيل وتفقيط عربي عبر GoldArabicSpeech + معايرة ذاتية لسرعة النطق وتظليل وتكبير الكلمات */
window.GoldAudio = (() => {
  'use strict';

  const SPEEDS = [0.75, 0.85, 1, 1.1, 1.2, 1.35, 1.5, 1.75];
  const CPS_CALIB_KEY = 'mizan_v45_local_ms_per_char';
  const OFFSET_KEY = 'mizan_v45_local_sync_offset';
  const OFFLINE_STARTUP_DELAY_MS = 320;

  let speedIdx = 2; // 1.0x
  let autoSlowNumbers = true;
  let bluetoothCompOn = false;
  let manualSyncOffsetSec = 0;

  let sleepTimerId = null;
  let sleepMinutes = 0;
  let sleepOnArticleEnd = false;
  let wakeLockRef = null;

  let isPlaying = false;
  let isPaused = false;
  let activeRunToken = 0;
  let currentTitle = '';
  let currentArticleId = null;
  let chunks = [];
  let chunkIdx = 0;
  let lastEmittedWi = -1;
  let rafId = null;
  let watchdogTimer = null;
  let cachedVoices = [];
  let preferredVoiceUri = '';
  const VOICE_KEY = 'mizan_v51_voice_uri';
  let podcastQueue = [];
  const BRIDGE_KEY = 'mizan_v52_local_tts_bridge';
  let localBridgeUrl = '';
  let bridgeAudioEl = null;

  let callbacks = {
    onStateChange: () => {},
    onWordActive: () => {},
    onChunkChange: () => {},
    onFinishAll: () => {},
    onToast: () => {},
    onListenTick: () => {}
  };

  function getCalibratedMsPerChar(isEn) {
    try {
      const m = JSON.parse(localStorage.getItem(CPS_CALIB_KEY) || '{}');
      const v = isEn ? Number(m.en) : Number(m.ar);
      if (v >= 45 && v <= 165) return v;
    } catch {}
    return isEn ? 74 : 92;
  }

  function updateCalibratedMsPerChar(isEn, measured) {
    if (!isFinite(measured) || measured < 45 || measured > 165) return;
    try {
      const m = JSON.parse(localStorage.getItem(CPS_CALIB_KEY) || '{}');
      const prev = getCalibratedMsPerChar(isEn);
      const next = Math.round(prev * 0.65 + measured * 0.35);
      if (isEn) m.en = next; else m.ar = next;
      localStorage.setItem(CPS_CALIB_KEY, JSON.stringify(m));
    } catch {}
  }

  function getNativeTts() {
    try {
      if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.TextToSpeech) {
        return window.Capacitor.Plugins.TextToSpeech;
      }
    } catch {}
    return null;
  }

  function getActiveEngineInfo() {
    const hasNative = Boolean(getNativeTts());
    const hasWeb = 'speechSynthesis' in window;
    if (hasNative) return { type: 'native', label: 'صوت أندرويد المحلي (أوفلاين 100%)', hasNative, hasWeb };
    if (hasWeb) return { type: 'web', label: 'صوت المتصفح المحلي (أوفلاين)', hasNative, hasWeb };
    return { type: 'none', label: 'محرك الصوت المحلي غير متوفر', hasNative, hasWeb };
  }

  function refreshVoices() {
    if ('speechSynthesis' in window && window.speechSynthesis.getVoices) {
      cachedVoices = window.speechSynthesis.getVoices() || [];
    }
  }

  async function syncWakeLock(active) {
    if (!('wakeLock' in navigator)) return;
    try {
      if (active && !wakeLockRef) {
        wakeLockRef = await navigator.wakeLock.request('screen');
        wakeLockRef.addEventListener('release', () => { wakeLockRef = null; });
      } else if (!active && wakeLockRef) {
        await wakeLockRef.release().catch(() => {});
        wakeLockRef = null;
      }
    } catch {}
  }

  function isNumericDense(text) {
    const m = String(text || '').match(/(\$|%|\bIFRS\s*\d+|\bIAS\s*\d+|\d[\d,.]+)/gi);
    return Boolean(m && m.length >= 2);
  }

  function effectiveRate(ch) {
    const base = SPEEDS[speedIdx] || 1;
    if (autoSlowNumbers && ch && isNumericDense(ch.text) && base >= 1.1) return Number((base * 0.92).toFixed(2));
    return base;
  }

  function setSleepTimer(minutes) {
    clearTimeout(sleepTimerId); sleepTimerId = null;
    sleepOnArticleEnd = false;
    if (minutes === 'end') { sleepMinutes = 0; sleepOnArticleEnd = true; emitState(); return 'end'; }
    sleepMinutes = Number(minutes) || 0;
    if (sleepMinutes > 0) {
      sleepTimerId = setTimeout(() => {
        pause(); sleepMinutes = 0; emitState();
        callbacks.onToast('توقف الصوت تلقائياً بانتهاء مؤقت النوم.');
      }, sleepMinutes * 60000);
    }
    emitState();
    return sleepMinutes;
  }

  function init(cbs = {}) {
    callbacks = { ...callbacks, ...cbs };
    try { manualSyncOffsetSec = Number(localStorage.getItem(OFFSET_KEY) || 0) || 0; preferredVoiceUri = localStorage.getItem(VOICE_KEY) || ''; localBridgeUrl = localStorage.getItem(BRIDGE_KEY) || ''; } catch {}
    refreshVoices();
    if ('speechSynthesis' in window && typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
    }
    // تحرير فوري لموارد الصوت وWakeLock عند إغلاق الصفحة أو التطبيق (البند 77)
    window.addEventListener('pagehide', () => { if (isPlaying || isPaused) stop(); });
    window.addEventListener('beforeunload', () => { if (isPlaying || isPaused) stop(); });
  }

  function prepareForSpeech(raw) {
    return window.GoldArabicSpeech ? window.GoldArabicSpeech.prepareForSpeech(raw) : String(raw || '').trim();
  }

  function buildWordTimeline(words) {
    const prep = window.GoldArabicSpeech;
    let totalW = 0;
    const wts = words.map((w) => {
      const wt = (prep && prep.computeWordPhoneticWeight)
        ? prep.computeWordPhoneticWeight(w.text).totalWeight
        : Math.max(2.0, String(w.text || '').length);
      totalW += wt;
      return wt;
    });
    let acc = 0;
    return words.map((w, i) => {
      const t0 = totalW > 0 ? acc / totalW : i / Math.max(1, words.length);
      acc += wts[i];
      const t1 = totalW > 0 ? acc / totalW : (i + 1) / Math.max(1, words.length);
      return { wi: w.wi, text: w.text, pNum: w.pNum, t0, t1 };
    });
  }

  function buildSentenceChunks(domWords) {
    const out = [];
    let curW = [], curLen = 0;
    let curPNum = domWords.length ? domWords[0].pNum : 1;

    function flush() {
      if (!curW.length) return;
      out.push({
        idx: out.length, pNum: curW[0].pNum, isHeading: Boolean(curW[0].isHeading),
        words: curW, wordMap: buildWordTimeline(curW),
        text: curW.map((w) => w.text).join(' ').trim()
      });
      curW = []; curLen = 0;
    }

    for (let i = 0; i < domWords.length; i++) {
      const w = domWords[i];
      if (curW.length && w.pNum !== curPNum) { flush(); curPNum = w.pNum; }
      curW.push(w); curLen += w.text.length + 1;
      const endSent = /[.!؟:؛]$/.test(w.text);
      const commaSplit = curLen >= 90 && /[،,]$/.test(w.text);
      if ((endSent && curLen >= 30) || commaSplit || curLen >= 135) flush();
    }
    flush();
    return out;
  }

  function buildChunksFromPlainText(text) {
    const paras = window.GoldCore.cleanImportedText(text || '').split(/\n+/).filter(Boolean);
    const words = []; let wi = 0;
    paras.forEach((p, idx) => {
      p.split(/\s+/).filter(Boolean).forEach((tok) => words.push({ wi: wi++, text: tok, pNum: idx + 1, isHeading: false }));
    });
    return buildSentenceChunks(words);
  }

  function findWordBinary(wm, ratio) {
    let lo = 0, hi = wm.length - 1, ans = wm.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (ratio <= wm[mid].t1) { ans = mid; hi = mid - 1; }
      else lo = mid + 1;
    }
    return ans;
  }

  function stopKaraokeLoop() { if (rafId) { cancelAnimationFrame(rafId); rafId = null; } }

  function emitState() {
    const eng = getActiveEngineInfo();
    const pct = chunks.length ? Math.round((chunkIdx / chunks.length) * 100) : 0;
    callbacks.onStateChange({
      mode: isPlaying ? 'local_tts' : 'idle',
      isPlaying, isPaused, isBuffering: false,
      title: currentTitle, articleId: currentArticleId,
      chunkIdx, totalChunks: chunks.length,
      speed: SPEEDS[speedIdx], bluetoothCompOn, manualSyncOffsetSec,
      engineType: eng.type, engineLabel: eng.label,
      sleepMinutes, sleepOnArticleEnd, autoSlowNumbers,
      progressPct: Math.min(100, Math.max(0, pct))
    });
  }

  function abortHardware() {
    activeRunToken++;
    stopKaraokeLoop();
    clearTimeout(watchdogTimer);
    const nt = getNativeTts();
    if (nt && typeof nt.stop === 'function') { try { nt.stop().catch(() => {}); } catch {} }
    if ('speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch {} }
  }

  async function playLocalChunk(idx, tok) {
    if (tok !== activeRunToken) return;
    if (idx < 0 || idx >= chunks.length) {
      isPlaying = false; isPaused = false; syncWakeLock(false);
      if (sleepOnArticleEnd) { sleepOnArticleEnd = false; emitState(); callbacks.onToast('توقف الصوت عند نهاية المقال.'); }
      else { emitState(); callbacks.onFinishAll('local_tts'); }
      return;
    }

    const ch = chunks[idx];
    const cleanSent = prepareForSpeech(ch.text);
    if (!cleanSent) { chunkIdx++; playLocalChunk(chunkIdx, tok); return; }

    isPlaying = true; isPaused = false;
    syncWakeLock(true);
    emitState(); callbacks.onChunkChange(ch);

    const sMap = ch.wordMap;
    const rate = effectiveRate(ch);
    const isEn = !/[\u0600-\u06FF]/.test(cleanSent.slice(0, 80));
    const baseMsPerChar = getCalibratedMsPerChar(isEn);
    const estMs = Math.max(900, Math.round((cleanSent.length * baseMsPerChar) / Math.max(0.7, rate)));
    const btDelayMs = bluetoothCompOn ? 180 : 0;
    const manualDelayMs = Math.round(-manualSyncOffsetSec * 1000);
    const effectiveDelayMs = Math.max(0, OFFLINE_STARTUP_DELAY_MS + btDelayMs + manualDelayMs);
    const startTs = performance.now();
    let alive = true, gotRealBoundary = false;

    if (sMap.length) {
      lastEmittedWi = sMap[0].wi;
      callbacks.onWordActive({ wi: sMap[0].wi, pNum: sMap[0].pNum, chunkIdx: idx, wordText: sMap[0].text, sentenceWords: sMap, activeInSentence: 0 });
    }

    function stepWords() {
      if (!alive || gotRealBoundary || tok !== activeRunToken || !isPlaying) return;
      const elapsed = performance.now() - startTs - effectiveDelayMs;
      if (elapsed <= 0) { rafId = requestAnimationFrame(stepWords); return; }
      const r = Math.min(0.98, elapsed / estMs);
      const hit = findWordBinary(sMap, r);
      const aw = sMap[hit];
      if (aw && aw.wi !== lastEmittedWi) {
        lastEmittedWi = aw.wi;
        callbacks.onWordActive({ wi: aw.wi, pNum: aw.pNum, chunkIdx: idx, wordText: aw.text, sentenceWords: sMap, activeInSentence: hit });
      }
      if (r < 0.98) rafId = requestAnimationFrame(stepWords);
    }
    rafId = requestAnimationFrame(stepWords);

    const nt = getNativeTts();
    await new Promise((resolve) => {
      if (nt && typeof nt.speak === 'function') {
        const speakOpts = { text: cleanSent, lang: isEn ? 'en-US' : 'ar-SA', rate: Math.min(2, Math.max(0.6, rate)), pitch: 1, volume: 1, category: 'playback' };
        nt.speak(speakOpts).then(resolve).catch(() => {
          // محاولة ثانية برمز لغة عام (ar / en) لأن بعض هواتف شاومي لا تثبت ar-SA بالضبط
          nt.speak({ ...speakOpts, lang: isEn ? 'en' : 'ar' }).then(resolve).catch(() => {
            if ('speechSynthesis' in window) {
              try {
                const uFb = new SpeechSynthesisUtterance(cleanSent);
                uFb.lang = isEn ? 'en-US' : 'ar';
                uFb.rate = speakOpts.rate;
                uFb.onend = resolve; uFb.onerror = () => { if (idx === 0) callbacks.onToast('فعّل محرك الصوت العربي في إعدادات أندرويد (تحويل النص إلى كلام).'); resolve(); };
                window.speechSynthesis.speak(uFb);
              } catch { resolve(); }
            } else {
              if (idx === 0) callbacks.onToast('لم يُعثر على صوت عربي مثبّت في الجهاز — فعّل Google Speech Services.');
              resolve();
            }
          });
        });
      } else if ('speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(cleanSent);
        u.lang = isEn ? 'en-US' : 'ar-SA';
        u.rate = Math.min(2, Math.max(0.6, rate));
        refreshVoices();
        const v = (!isEn && preferredVoiceUri ? cachedVoices.find((x) => x.voiceURI === preferredVoiceUri) : null) || cachedVoices.find((x) => x.lang && x.lang.toLowerCase().startsWith(isEn ? 'en' : 'ar'));
        if (v) u.voice = v;
        u.onboundary = (ev) => {
          if (ev && ev.name === 'word' && typeof ev.charIndex === 'number' && cleanSent.length > 0) {
            gotRealBoundary = true;
            const r = Math.min(1, ev.charIndex / cleanSent.length);
            const hit = findWordBinary(sMap, r);
            const aw = sMap[hit];
            if (aw && aw.wi !== lastEmittedWi) {
              lastEmittedWi = aw.wi;
              callbacks.onWordActive({ wi: aw.wi, pNum: aw.pNum, chunkIdx: idx, wordText: aw.text, sentenceWords: sMap, activeInSentence: hit });
            }
          }
        };
        u.onend = resolve; u.onerror = resolve;
        watchdogTimer = setTimeout(resolve, estMs + 5000);
        try { window.speechSynthesis.speak(u); } catch { resolve(); }
      } else {
        callbacks.onToast('محرك الصوت المحلي غير متاح في هذا المتصفح.');
        resolve();
      }
    });

    alive = false; stopKaraokeLoop(); clearTimeout(watchdogTimer);
    const actualSpokenMs = performance.now() - startTs - OFFLINE_STARTUP_DELAY_MS;
    if (!gotRealBoundary && cleanSent.length >= 16 && actualSpokenMs > 550 && actualSpokenMs < 24000) {
      updateCalibratedMsPerChar(isEn, (actualSpokenMs * Math.max(0.7, rate)) / cleanSent.length);
    }
    if (actualSpokenMs > 400 && actualSpokenMs < 60000) callbacks.onListenTick(Math.round(actualSpokenMs / 1000));
    if (tok !== activeRunToken || !isPlaying || isPaused) return;
    chunkIdx++;
    playLocalChunk(chunkIdx, tok);
  }

  async function startWordSyncedPlayback({ title, articleId, domWords = null, plainText = '', startWordIdx = 0, startWi = 0 }) {
    const effStartIdx = Number(startWordIdx) || Number(startWi) || 0;
    abortHardware();
    chunks = (Array.isArray(domWords) && domWords.length) ? buildSentenceChunks(domWords) : buildChunksFromPlainText(plainText);
    if (!chunks.length) { callbacks.onToast('لا يوجد نص للقراءة.'); return false; }

    chunkIdx = 0;
    if (effStartIdx > 0) {
      const fIdx = chunks.findIndex((c) => c.words.some((w) => w.wi >= effStartIdx));
      if (fIdx !== -1) chunkIdx = fIdx;
    }
    currentTitle = title || 'الميزان الذهبي';
    currentArticleId = articleId || null;
    if (window.GoldExperience && window.GoldExperience.bindMediaSession) {
      window.GoldExperience.bindMediaSession(currentTitle, () => resumeOrToggle(), () => pause(), () => nextChunk(), () => prevChunk());
    }
    const tok = activeRunToken;
    await playLocalChunk(chunkIdx, tok);
    return true;
  }

  function pause() { abortHardware(); isPaused = true; isPlaying = false; syncWakeLock(false); emitState(); }
  function resumeOrToggle() {
    if (isPlaying) { pause(); return; }
    if (!chunks.length) return;
    const tok = ++activeRunToken;
    playLocalChunk(chunkIdx, tok);
  }
  function repeatCurrentChunk() {
    if (!chunks.length) return;
    abortHardware();
    playLocalChunk(chunkIdx, activeRunToken);
  }
  function stop() {
    abortHardware();
    isPlaying = false; isPaused = false; syncWakeLock(false);
    chunks = []; chunkIdx = 0; lastEmittedWi = -1;
    emitState();
  }
  function nextChunk() {
    if (!chunks.length) return;
    if (chunkIdx + 1 >= chunks.length) { stop(); return; }
    abortHardware(); chunkIdx++;
    playLocalChunk(chunkIdx, activeRunToken);
  }
  function prevChunk() {
    if (!chunks.length) return;
    abortHardware(); chunkIdx = Math.max(0, chunkIdx - 1);
    playLocalChunk(chunkIdx, activeRunToken);
  }
  function jumpToChunkPercent(pct) {
    if (!chunks.length) return;
    abortHardware();
    chunkIdx = Math.min(chunks.length - 1, Math.max(0, Math.floor((pct / 100) * chunks.length)));
    playLocalChunk(chunkIdx, activeRunToken);
  }
  function setSpeed(val) { const i = SPEEDS.indexOf(Number(val)); if (i !== -1) speedIdx = i; emitState(); return SPEEDS[speedIdx]; }
  function toggleBluetoothComp() { bluetoothCompOn = !bluetoothCompOn; emitState(); return bluetoothCompOn; }
  function nudgeSyncOffset(d) {
    manualSyncOffsetSec = Math.max(-1.5, Math.min(1.5, Number((manualSyncOffsetSec + d).toFixed(2))));
    try { localStorage.setItem(OFFSET_KEY, String(manualSyncOffsetSec)); } catch {}
    emitState(); return manualSyncOffsetSec;
  }

  function getLocalBridgeUrl() { return localBridgeUrl; }
  function setLocalBridgeUrl(u) {
    localBridgeUrl = String(u || '').trim();
    try { localStorage.setItem(BRIDGE_KEY, localBridgeUrl); } catch {}
  }
  async function testLocalBridge() {
    if (!localBridgeUrl) throw new Error('أدخل رابط خادم Piper/Kokoro المحلي أولاً (مثال: http://127.0.0.1:5000/tts)');
    const r = await fetch(localBridgeUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: 'مرحباً بك في الميزان المحاسبي', lang: 'ar' }) });
    if (!r.ok) throw new Error(`تعذر الاتصال بجسر الصوت المحلي (${r.status})`);
    return 'جسر الصوت العصبي المحلي متصل وجاهز ✓';
  }

  function getAvailableVoices() {
    refreshVoices();
    return cachedVoices.filter((v) => v && v.lang && /^(ar|en)/i.test(v.lang)).map((v) => ({ uri: v.voiceURI, name: `${v.name} (${v.lang})`, lang: v.lang }));
  }
  function setPreferredVoice(uri) {
    preferredVoiceUri = String(uri || '');
    try { localStorage.setItem(VOICE_KEY, preferredVoiceUri); } catch {}
  }
  function addToPodcastQueue(art) {
    if (!art || !art.id) return podcastQueue.length;
    if (!podcastQueue.some((x) => x.id === art.id)) podcastQueue.push(art);
    return podcastQueue.length;
  }
  function removeFromPodcastQueue(id) { podcastQueue = podcastQueue.filter((x) => x.id !== id); return podcastQueue.length; }
  function clearPodcastQueue() { podcastQueue = []; }
  function getPodcastQueue() { return [...podcastQueue]; }
  function popNextFromPodcastQueue() { return podcastQueue.length ? podcastQueue.shift() : null; }

  return {
    SPEEDS, init, getActiveEngineInfo, prepareForSpeech, getAvailableVoices, setPreferredVoice, getLocalBridgeUrl, setLocalBridgeUrl, testLocalBridge,
    addToPodcastQueue, removeFromPodcastQueue, clearPodcastQueue, getPodcastQueue, popNextFromPodcastQueue,
    startWordSyncedPlayback, pause, resumeOrToggle, repeatCurrentChunk, stop, nextChunk, prevChunk, jumpToChunkPercent,
    setSpeed, toggleBluetoothComp, nudgeSyncOffset, setSleepTimer,
    setAutoSlowNumbers: (v) => { autoSlowNumbers = Boolean(v); emitState(); },
    getState: () => ({ mode: isPlaying ? 'local_tts' : 'idle', isPlaying, isPaused, isBuffering: false, speed: SPEEDS[speedIdx], bluetoothCompOn, manualSyncOffsetSec, chunkIdx, totalChunks: chunks.length, articleId: currentArticleId, sleepMinutes, sleepOnArticleEnd, autoSlowNumbers, engine: getActiveEngineInfo() })
  };
})();
