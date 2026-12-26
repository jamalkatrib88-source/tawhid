/* طبقة تجريد مزودي الذكاء الاصطناعي AL-MIZAN V62.0:
   - OpenRouter المجاني الرسمي (openrouter/free) يعمل بدون قيود جغرافية!
   - Google Gemini 2026 (gemini-3.8-flash / 3.5-flash-lite) + OpenAI + Claude + Ollama المحلي
   - اتصال أصيل عبر CapacitorHttp.post على أندرويد لتفادي مشاكل WebView وCORS
   - تشخيص حي دقيق يعرض رمز HTTP والزمن بالمللي ثانية وسبب أي خطأ بالعربية */
window.GoldAIProviders = (() => {
  'use strict';

  const PROV_KEY = 'mizan_v52_ai_providers_cfg';
  const ENC_PROV_KEY = 'mizan_v74_enc_ai_keys';
  let unlockedProvKeys = null;
  const DEAD_OR_MODELS = new Set(['google/gemini-2.0-flash-exp:free', 'google/gemini-2.0-flash-lite-preview-02-05:free']);

  const PROVIDERS_META = [
    { id: 'gemini', name: 'Google Gemini 3.8 / 3.5 Lite (مجاني)', defaultModel: 'gemini-3.8-flash', baseUrl: 'https://generativelanguage.googleapis.com' },
    { id: 'openrouter', name: 'OpenRouter المجاني (openrouter/free — بلا قيود جغرافية ⚡)', defaultModel: 'openrouter/free', baseUrl: 'https://openrouter.ai/api/v1' },
    { id: 'openai', name: 'OpenAI (GPT-4o-mini / GPT-4o)', defaultModel: 'gpt-4o-mini', baseUrl: 'https://api.openai.com/v1' },
    { id: 'claude', name: 'Anthropic Claude (Haiku / Sonnet)', defaultModel: 'claude-3-5-haiku-latest', baseUrl: 'https://api.anthropic.com/v1' },
    { id: 'ollama', name: 'Ollama محلي على حاسوبك (خصوصية 100% 🔒)', defaultModel: 'qwen2.5:7b', baseUrl: 'http://127.0.0.1:11434' }
  ];

  const defaultState = {
    primaryProvider: 'gemini',
    fallbackProvider: 'openrouter',
    openaiKey: '',
    openaiModel: 'gpt-4o-mini',
    openaiBaseUrl: 'https://api.openai.com/v1',
    openrouterKey: '',
    openrouterModel: 'openrouter/free',
    claudeKey: '',
    claudeModel: 'claude-3-5-haiku-latest',
    ollamaUrl: 'http://127.0.0.1:11434',
    ollamaModel: 'qwen2.5:7b',
    privacy: {
      allowExternalSend: true,
      maxCharsExternal: 18000,
      blockPersonalNotes: true,
      localOnlyMode: false
    }
  };

  function getConfig() {
    try {
      const raw = localStorage.getItem(PROV_KEY);
      if (!raw) return JSON.parse(JSON.stringify(defaultState));
      const p = JSON.parse(raw);
      const merged = { ...defaultState, ...p, privacy: { ...defaultState.privacy, ...(p.privacy || {}) } };
      // ترقية تلقائية لأي نموذج OpenRouter قديم ومنتهٍ إلى الموجّه المجاني الرسمي openrouter/free
      if (!merged.openrouterModel || DEAD_OR_MODELS.has(merged.openrouterModel.trim())) {
        merged.openrouterModel = 'openrouter/free';
      }
      if (unlockedProvKeys) {
        if (unlockedProvKeys.openaiKey) merged.openaiKey = unlockedProvKeys.openaiKey;
        if (unlockedProvKeys.openrouterKey) merged.openrouterKey = unlockedProvKeys.openrouterKey;
        if (unlockedProvKeys.claudeKey) merged.claudeKey = unlockedProvKeys.claudeKey;
      }
      return merged;
    } catch { return JSON.parse(JSON.stringify(defaultState)); }
  }

  function saveConfig(patch = {}) {
    const cur = getConfig();
    const next = { ...cur, ...patch, privacy: { ...cur.privacy, ...(patch.privacy || {}) } };
    if (!next.openrouterModel || DEAD_OR_MODELS.has(next.openrouterModel.trim())) next.openrouterModel = 'openrouter/free';
    const pinSec = window.GoldCore && window.GoldCore.PinLock && window.GoldCore.PinLock.getSessionSecret();
    if (pinSec && window.GoldCore.PinLock.isEnabled() && window.GoldCore.CryptoBox) {
      unlockedProvKeys = { openaiKey: next.openaiKey || '', openrouterKey: next.openrouterKey || '', claudeKey: next.claudeKey || '' };
      window.GoldCore.CryptoBox.encryptText(JSON.stringify(unlockedProvKeys), pinSec).then((enc) => {
        try { localStorage.setItem(ENC_PROV_KEY, enc); } catch {}
      }).catch(() => {});
      const safeStore = { ...next, openaiKey: '', openrouterKey: '', claudeKey: '' };
      try { localStorage.setItem(PROV_KEY, JSON.stringify(safeStore)); } catch {}
    } else {
      try { localStorage.setItem(PROV_KEY, JSON.stringify(next)); } catch {}
    }
    return next;
  }

  async function unlockEncryptedKeys(pinSecret) {
    try {
      const enc = localStorage.getItem(ENC_PROV_KEY);
      if (!enc || !pinSecret || !window.GoldCore || !window.GoldCore.CryptoBox) return false;
      unlockedProvKeys = JSON.parse(await window.GoldCore.CryptoBox.decryptText(enc, pinSecret));
      return true;
    } catch { return false; }
  }

  function isProviderReady(provId) {
    const cfg = getConfig();
    if (provId === 'gemini') {
      const gc = window.GoldGemini ? window.GoldGemini.getConfig() : {};
      return Boolean((gc.freeKey && gc.freeKey.trim()) || (gc.paidKey && gc.paidKey.trim()));
    }
    if (provId === 'openrouter') return Boolean(cfg.openrouterKey && cfg.openrouterKey.trim());
    if (provId === 'openai') return Boolean(cfg.openaiKey && cfg.openaiKey.trim());
    if (provId === 'claude') return Boolean(cfg.claudeKey && cfg.claudeKey.trim());
    if (provId === 'ollama') return Boolean(cfg.ollamaUrl && cfg.ollamaUrl.trim());
    return false;
  }

  function hasAnyProviderReady() {
    const cfg = getConfig();
    if (cfg.privacy.localOnlyMode) return isProviderReady('ollama');
    return isProviderReady(cfg.primaryProvider) || (cfg.fallbackProvider !== 'none' && isProviderReady(cfg.fallbackProvider)) || isProviderReady('gemini') || isProviderReady('openrouter');
  }

  // دالة POST موحدة: تستخدم CapacitorHttp الأصيل على أندرويد (بلا CORS) وfetch على الويب!

  // قاطع الدائرة الذكي + التأخير التصاعدي (Circuit Breaker + Exponential Backoff — البند 57)
  const CIRCUIT_STATE = {};
  const CB_FAIL_THRESHOLD = 2;
  const CB_COOLDOWN_MS = 90000;

  function checkCircuitOpen(provId) {
    const st = CIRCUIT_STATE[provId];
    if (!st || !st.openUntil) return { open: false, remainSec: 0 };
    const rem = st.openUntil - Date.now();
    if (rem <= 0) { st.openUntil = 0; st.failures = 0; return { open: false, remainSec: 0 }; }
    return { open: true, remainSec: Math.ceil(rem / 1000), reason: st.lastReason || 'حماية الحصة' };
  }

  function recordCircuitSuccess(provId) { CIRCUIT_STATE[provId] = { failures: 0, openUntil: 0, lastReason: '' }; }

  function recordCircuitFailure(provId, status, reason) {
    const st = CIRCUIT_STATE[provId] || { failures: 0, openUntil: 0, lastReason: '' };
    st.failures += 1;
    st.lastReason = String(reason || `HTTP ${status || 'err'}`).slice(0, 80);
    if (status === 429 || st.failures >= CB_FAIL_THRESHOLD) {
      const mult = Math.min(4, Math.pow(2, Math.max(0, st.failures - 1)));
      st.openUntil = Date.now() + (CB_COOLDOWN_MS * (status === 429 ? mult : 1));
    }
    CIRCUIT_STATE[provId] = st;
  }

  function getCircuitStatus() {
    return Object.entries(CIRCUIT_STATE).map(([id, st]) => ({
      id, failures: st.failures, open: Boolean(st.openUntil && st.openUntil > Date.now()),
      remainSec: st.openUntil ? Math.max(0, Math.ceil((st.openUntil - Date.now()) / 1000)) : 0,
      lastReason: st.lastReason || ''
    }));
  }

  async function smartPostJson(url, headers, bodyObj, timeoutMs = 28000) {
    const capHttp = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.CapacitorHttp;
    const isNative = Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
    if (isNative && capHttp && typeof capHttp.post === 'function') {
      const res = await capHttp.post({
        url,
        headers: { 'Content-Type': 'application/json', ...headers },
        data: bodyObj,
        connectTimeout: 12000,
        readTimeout: timeoutMs
      });
      const data = typeof res.data === 'string' ? (() => { try { return JSON.parse(res.data); } catch { return { raw: res.data }; } })() : (res.data || {});
      return { ok: res.status >= 200 && res.status < 300, status: res.status, data };
    }
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const resp = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(bodyObj), signal: ctrl.signal });
      const data = await resp.json().catch(() => ({}));
      return { ok: resp.ok, status: resp.status, data };
    } finally {
      clearTimeout(tm);
    }
  }

  function explainHttpError(provName, status, rawMsg) {
    const m = String(rawMsg || '');
    if (status === 401 || /invalid.*key|unauthorized|authentication/i.test(m)) return `${provName}: مفتاح API غير صحيح (HTTP 401).`;
    if (status === 403 || /location is not supported|country|region|permission/i.test(m)) return `${provName}: حظر جغرافي على عنوان IP (HTTP 403) — فعّل VPN أو استخدم OpenRouter المجاني (openrouter/free).`;
    if (status === 404 || /not found|no endpoints/i.test(m)) return `${provName}: النموذج غير متاح (HTTP 404) — غيّر النموذج إلى openrouter/free أو اضغط فحص.`;
    if (status === 429 || /rate.?limit|quota/i.test(m)) return `${provName}: تجاوز حد الطلبات المؤقت (HTTP 429) — انتظر دقيقة وأعد المحاولة.`;
    return `${provName}: خطأ اتصال (HTTP ${status || 'شبكة'})${m ? ' — ' + m.slice(0, 90) : ''}.`;
  }

  async function callOpenAICompatible({ provName, baseUrl, apiKey, model, prompt, history = [], systemInstruction = '', jsonMode = false, extraHeaders = {} }) {
    const messages = [];
    if (systemInstruction) messages.push({ role: 'system', content: systemInstruction });
    (history || []).slice(-8).forEach((m) => messages.push({ role: m.role === 'model' ? 'assistant' : 'user', content: m.text }));
    messages.push({ role: 'user', content: prompt });

    const body = { model, messages, temperature: 0.35 };
    if (jsonMode) body.response_format = { type: 'json_object' };
    const headers = { ...extraHeaders };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

    const r = await smartPostJson(`${baseUrl.replace(/\/+$/, '')}/chat/completions`, headers, body);
    if (!r.ok) {
      const msg = (r.data && r.data.error && r.data.error.message) || (r.data && r.data.message) || '';
      if (r.status === 429 || r.status >= 500) recordCircuitFailure(provName.toLowerCase(), r.status, msg);
      const err = new Error(explainHttpError(provName, r.status, msg));
      err.status = r.status;
      throw err;
    }
    recordCircuitSuccess(provName.toLowerCase());
    const text = (r.data && r.data.choices && r.data.choices[0] && r.data.choices[0].message && r.data.choices[0].message.content) || '';
    if (!text.trim()) throw new Error(`${provName}: استجابة فارغة من النموذج.`);
    return { text: text.trim(), model: (r.data && r.data.model) || model, totalTokens: (r.data && r.data.usage && r.data.usage.total_tokens) || 0 };
  }

  async function callClaude({ apiKey, model, prompt, history = [], systemInstruction = '' }) {
    const messages = [];
    (history || []).slice(-8).forEach((m) => messages.push({ role: m.role === 'model' ? 'assistant' : 'user', content: m.text }));
    messages.push({ role: 'user', content: prompt });
    const body = { model, max_tokens: 4096, messages };
    if (systemInstruction) body.system = systemInstruction;

    const r = await smartPostJson('https://api.anthropic.com/v1/messages', {
      'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true'
    }, body);
    if (!r.ok) {
      const msg = (r.data && r.data.error && r.data.error.message) || '';
      const err = new Error(explainHttpError('Claude', r.status, msg));
      err.status = r.status;
      throw err;
    }
    const text = ((r.data && r.data.content) || []).map((c) => c.text || '').join('\n').trim();
    if (!text) throw new Error('Claude: استجابة فارغة.');
    return { text, model, totalTokens: (r.data && r.data.usage ? (r.data.usage.input_tokens || 0) + (r.data.usage.output_tokens || 0) : 0) };
  }

  async function callOllama({ baseUrl, model, prompt, history = [], systemInstruction = '' }) {
    const messages = [];
    if (systemInstruction) messages.push({ role: 'system', content: systemInstruction });
    (history || []).slice(-8).forEach((m) => messages.push({ role: m.role === 'model' ? 'assistant' : 'user', content: m.text }));
    messages.push({ role: 'user', content: prompt });
    const r = await smartPostJson(`${baseUrl.replace(/\/+$/, '')}/api/chat`, {}, { model, messages, stream: false });
    if (!r.ok) throw new Error(`تعذر الاتصال بـ Ollama المحلي (${r.status || 'شبكة'}) — تأكد من تشغيله على حاسوبك.`);
    const text = (r.data && r.data.message && r.data.message.content) || '';
    if (!text.trim()) throw new Error('Ollama: استجابة فارغة.');
    return { text: text.trim(), model, totalTokens: 0 };
  }

  async function callNonGeminiProvider(provId, opts) {
    const cfg = getConfig();
    const cb = checkCircuitOpen(provId);
    if (cb.open) throw new Error(`قاطع الحماية مفعّل مؤقتاً لمزود ${provId} (${cb.reason}) — يُعاد فتحه خلال ${cb.remainSec} ثانية.`);
    if (!cfg.privacy.allowExternalSend && provId !== 'ollama') {
      throw new Error('الإرسال الخارجي متوقف من إعدادات الخصوصية — فعّله أو شغّل Ollama المحلي.');
    }
    const maxLen = Math.max(2000, Number(cfg.privacy.maxCharsExternal) || 18000);
    const safePrompt = provId === 'ollama' ? opts.prompt : String(opts.prompt || '').slice(0, maxLen);

    if (provId === 'openrouter') {
      if (!cfg.openrouterKey) throw new Error('أدخل مفتاح OpenRouter المجاني من openrouter.ai في الإعدادات.');
      const r = await callOpenAICompatible({
        provName: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', apiKey: cfg.openrouterKey.trim(),
        model: cfg.openrouterModel || 'openrouter/free',
        extraHeaders: { 'HTTP-Referer': 'https://al-mizan.local', 'X-Title': 'AL-MIZAN Academic Platform' },
        ...opts, prompt: safePrompt
      });
      if (opts.onStream) opts.onStream(r.text);
      return { ...r, tier: 'free', meta: `OpenRouter • ${r.model}` };
    }
    if (provId === 'openai') {
      if (!cfg.openaiKey) throw new Error('أدخل مفتاح OpenAI API في الإعدادات.');
      const r = await callOpenAICompatible({ provName: 'OpenAI', baseUrl: cfg.openaiBaseUrl || 'https://api.openai.com/v1', apiKey: cfg.openaiKey.trim(), model: cfg.openaiModel || 'gpt-4o-mini', ...opts, prompt: safePrompt });
      if (opts.onStream) opts.onStream(r.text);
      return { ...r, tier: 'external', meta: `OpenAI • ${r.model}` };
    }
    if (provId === 'claude') {
      if (!cfg.claudeKey) throw new Error('أدخل مفتاح Claude API في الإعدادات.');
      const r = await callClaude({ apiKey: cfg.claudeKey.trim(), model: cfg.claudeModel || 'claude-3-5-haiku-latest', ...opts, prompt: safePrompt });
      if (opts.onStream) opts.onStream(r.text);
      return { ...r, tier: 'external', meta: `Claude • ${r.model}` };
    }
    if (provId === 'ollama') {
      const r = await callOllama({ baseUrl: cfg.ollamaUrl || 'http://127.0.0.1:11434', model: cfg.ollamaModel || 'qwen2.5:7b', ...opts, prompt: safePrompt });
      if (opts.onStream) opts.onStream(r.text);
      return { ...r, tier: 'local', meta: `Ollama محلي 🔒 • ${r.model}` };
    }
    throw new Error(`مزود غير معروف: ${provId}`);
  }

  async function testProvider(provId) {
    const t0 = performance.now();
    if (provId === 'gemini') {
      if (!window.GoldGemini) throw new Error('وحدة Gemini غير محمّلة.');
      const res = await window.GoldGemini.streamOrCall({ prompt: 'أجب بكلمة واحدة فقط: متصل', taskWeight: 'light' });
      const ms = Math.round(performance.now() - t0);
      return `✓ ناجح (${ms}ms) • ${res.meta} — الرد: ${res.text.slice(0, 30)}`;
    }
    const r = await callNonGeminiProvider(provId, { prompt: 'أجب بكلمة واحدة فقط: متصل' });
    const ms = Math.round(performance.now() - t0);
    return `✓ ناجح (${ms}ms) • ${r.meta} — الرد: ${r.text.slice(0, 30)}`;
  }

  return {
    PROVIDERS_META, getConfig, saveConfig, unlockEncryptedKeys, isProviderReady, hasAnyProviderReady,
    smartPostJson, callNonGeminiProvider, testProvider, checkCircuitOpen, recordCircuitFailure, recordCircuitSuccess, getCircuitStatus
  };
})();
