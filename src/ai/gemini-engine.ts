import { appState, DEFAULTS, FALLBACK_MODELS, saveSettingsOnly, $ } from '../core/state';
import { cloudPost, fetchTimeout, parseJsonSafe } from '../core/cloud-adapter';
import { recordAppError } from '../core/error-log';
import { idbGet, idbPut } from '../core/idb';

export interface GeminiPart {
  text?: string;
  inline_data?: { mime_type: string; data: string };
}


const DEAD_MODEL_TTL_MS = 24 * 60 * 60 * 1000;
const DEAD_MODEL_IDB_KEY = 'ai_dead_models_v1';
const deadModelsMem: Record<string, number> = {};

export async function hydrateDeadModels(): Promise<void> {
  try {
    const rec = await idbGet<{ key: string; value?: Record<string, number> }>('kv', DEAD_MODEL_IDB_KEY);
    if (rec && rec.value && typeof rec.value === 'object') {
      const now = Date.now();
      Object.entries(rec.value).forEach(([k, ts]) => {
        if (typeof ts === 'number' && now - ts < DEAD_MODEL_TTL_MS) {
          deadModelsMem[k] = ts;
        }
      });
    }
  } catch (err) {
    recordAppError('gemini.hydrateDead', err);
  }
}

function isModelTemporarilyDead(modelId: string): boolean {
  const ts = deadModelsMem[modelId] || 0;
  if (ts > 0 && Date.now() - ts < DEAD_MODEL_TTL_MS) return true;
  if (ts > 0) delete deadModelsMem[modelId];
  return false;
}

function markModelDead404(modelId: string): void {
  deadModelsMem[modelId] = Date.now();
  void idbPut('kv', { key: DEAD_MODEL_IDB_KEY, value: { ...deadModelsMem }, updatedAt: Date.now() });
}

export function cleanApiKey(k: string): string {
  return String(k || '').replace(/[\s\u200B-\u200D\uFEFF]/g, '');
}

async function transportGemini(
  apiKey: string,
  modelId: string,
  reqBody: Record<string, unknown>,
  timeoutMs: number
): Promise<{ httpStatus: number; data: Record<string, unknown> }> {
  const preferRelay =
    (appState.settings.connectionMode || 'relay') === 'relay' ||
    appState.settings.useServerGeminiKey;

  const runRelay = async () => {
    const r = await cloudPost(
      {
        action: 'aiGenerate',
        geminiKey: appState.settings.useServerGeminiKey ? '' : apiKey,
        model: modelId,
        requestBody: reqBody
      },
      timeoutMs
    );
    if (r.httpStatus === undefined) {
      throw new Error('جسر السحابة يحتاج تحديث Deploy.');
    }
    return {
      httpStatus: Number(r.httpStatus),
      data: parseJsonSafe(String(r.rawText || ''), Number(r.httpStatus))
    };
  };

  const runDirect = async () => {
    const ep =
      'https://generativelanguage.googleapis.com/v1beta/models/' +
      encodeURIComponent(modelId) +
      ':generateContent?key=' +
      encodeURIComponent(apiKey);
    const res = await fetchTimeout(
      ep,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqBody)
      },
      timeoutMs
    );
    return {
      httpStatus: res.status,
      data: parseJsonSafe(await res.text(), res.status)
    };
  };

  if (preferRelay) {
    try {
      return await runRelay();
    } catch (e1) {
      if (!appState.settings.useServerGeminiKey && apiKey) {
        try {
          const d = await runDirect();
          if (
            !(
              d.httpStatus === 403 &&
              JSON.stringify(d.data || '').toLowerCase().includes('location')
            )
          ) {
            return d;
          }
        } catch (_) {}
      }
      throw e1;
    }
  } else {
    try {
      const d = await runDirect();
      if (
        d.httpStatus === 403 &&
        JSON.stringify(d.data || '').toLowerCase().includes('location')
      ) {
        throw new Error('الموقع محجوب مباشرة');
      }
      return d;
    } catch (e2) {
      try {
        return await runRelay();
      } catch (_) {}
      throw e2;
    }
  }
}

export async function callGeminiSmart(
  parts: GeminiPart[],
  opts: {
    isJson?: boolean;
    maxTokens?: number;
    temperature?: number;
    timeoutMs?: number;
    useGoogleSearch?: boolean;
    onProgress?: (m: string) => void;
  } = {}
): Promise<{ text: string; model: string; groundingSources?: Array<{ title: string; uri: string }> }> {
  const apiKey = cleanApiKey(appState.settings.geminiKey);
  if (!apiKey && !appState.settings.useServerGeminiKey) {
    throw new Error(
      'أدخل مفتاح Google Gemini API في الإعدادات أولاً (أو فعّل مفتاح السحابة المشفّر).'
    );
  }

  const pref =
    appState.settings.lastWorkingModel ||
    appState.settings.geminiModel ||
    DEFAULTS.geminiModel;
  const rawQueue = [pref, ...FALLBACK_MODELS.filter((m) => m !== pref)];
  const aliveQueue = rawQueue.filter((m) => !isModelTemporarilyDead(m));
  const queue = aliveQueue.length ? aliveQueue : rawQueue;
  let lastErr: unknown = null;
  let sawQuota429 = false;

  const sleepWithCountdown = async (sec: number, reason: string): Promise<void> => {
    for (let s = sec; s > 0; s--) {
      if (opts.onProgress) opts.onProgress('⏳ ' + reason + ' — متابعة تلقائية خلال ' + s + ' ث...');
      await new Promise((r) => setTimeout(r, 1000));
    }
  };

  const runPass = async (models: string[], passIdx: number): Promise<{ text: string; model: string; groundingSources?: Array<{ title: string; uri: string }> } | null> => {
    for (let i = 0; i < models.length; i++) {
      const m = models[i];
      if (opts.onProgress) {
        opts.onProgress(
          passIdx === 0 && i === 0
            ? 'جارٍ المعالجة عبر ' + m + '...'
            : 'تحويل تلقائي ذكي إلى ' + m + '...'
        );
      }

      const maxOutputTokens = opts.maxTokens || (opts.isJson ? 16384 : 8192);
      const generationConfig: Record<string, unknown> = {
        temperature: opts.temperature ?? (opts.isJson ? 0.2 : 0.15),
        maxOutputTokens
      };
      if (opts.isJson) generationConfig.responseMimeType = 'application/json';
      const body: Record<string, unknown> = { contents: [{ role: 'user', parts }], generationConfig };
      if (opts.useGoogleSearch) body.tools = [{ google_search: {} }];

      try {
        const out = await transportGemini(
          apiKey,
          m,
          body,
          opts.timeoutMs || (opts.isJson ? 95000 : 45000)
        );

        if (out.httpStatus >= 200 && out.httpStatus < 300) {
          const cands =
            (out.data.candidates as Array<{
              finishReason?: string;
              content?: { parts?: Array<{ text?: string; thought?: boolean }> };
              groundingMetadata?: {
                groundingChunks?: Array<{ web?: { title?: string; uri?: string } }>;
              };
            }>) || [];
          const ps = cands[0]?.content?.parts || [];
          const text =
            ps
              .filter((p) => !p.thought && typeof p.text === 'string')
              .map((p) => p.text)
              .join('') || ps.map((p) => p.text || '').join('');

          if (!text.trim()) {
            const reason = cands[0]?.finishReason || 'EMPTY_RESPONSE';
            lastErr = new Error(m + ': استجابة فارغة (' + reason + ')');
            continue;
          }

          const rawChunks = cands[0]?.groundingMetadata?.groundingChunks || [];
          const seenUris = new Set<string>();
          const groundingSources: Array<{ title: string; uri: string }> = [];
          rawChunks.forEach((ch) => {
            const u = String(ch?.web?.uri || '').trim();
            if (!u || seenUris.has(u)) return;
            seenUris.add(u);
            groundingSources.push({ title: String(ch?.web?.title || u).trim(), uri: u });
          });

          if (appState.settings.lastWorkingModel !== m) {
            appState.settings.lastWorkingModel = m;
            saveSettingsOnly();
            const badge = $('home-model-badge');
            if (badge) badge.textContent = m;
          }
          return { text, model: m, groundingSources };
        }

        const errObj = out.data.error as { message?: string } | undefined;
        const rawMsg = errObj?.message || 'HTTP ' + out.httpStatus;
        const low = rawMsg.toLowerCase();

        if (out.httpStatus === 400 && (low.includes('api key') || low.includes('api_key'))) {
          recordAppError('gemini:' + m, 'Invalid API key (400)');
          throw new Error('مفتاح Google Gemini API غير صالح. تأكد من نسخه كاملاً.');
        }
        if (out.httpStatus === 404) {
          markModelDead404(m);
          recordAppError('gemini:' + m, 'Model 404 (blacklisted 24h)');
          lastErr = new Error(m + ': النموذج غير متوفر (404)، جارٍ التحويل تلقائياً...');
          continue;
        }
        if (out.httpStatus === 429) {
          sawQuota429 = true;
          recordAppError('gemini:' + m, 'Quota 429 (smart backoff)');
          lastErr = new Error(m + ': حد الاستخدام المؤقت للدقيقة (429) — يُنصح بتوليد مستوى بمستوى أو الانتظار دقيقة.');
          if (i < models.length - 1) {
            await sleepWithCountdown(3, 'تهدئة قصيرة قبل تجربة نموذج بديل');
          }
          continue;
        }
        recordAppError('gemini:' + m, rawMsg);
        lastErr = new Error(m + ': ' + rawMsg);
      } catch (err) {
        recordAppError('gemini:' + m, err);
        lastErr = err;
        if (String((err as Error)?.message || '').includes('غير صالح')) throw err;
      }
    }
    return null;
  };

  const pass1 = await runPass(queue, 0);
  if (pass1) return pass1;

  if (sawQuota429) {
    await sleepWithCountdown(12, 'تهدئة ذكية لعدّاد دقيقة Google Gemini');
    const retryModels = queue.filter((m) => !isModelTemporarilyDead(m)).slice(0, 2);
    if (retryModels.length) {
      const pass2 = await runPass(retryModels, 1);
      if (pass2) return pass2;
    }
  }

  throw lastErr instanceof Error
    ? lastErr
    : new Error('تعذّر الاتصال بنماذج Gemini حالياً.');
}

export interface GenerateImageOptions {
  seed?: number;
  referenceImageDataUrl?: string;
  negativePrompt?: string;
  freeEngineModel?: 'flux' | 'flux-realism' | 'turbo';
  strictGeminiOnly?: boolean;
}

function mapRatioForGemini(ratio: string): string {
  const valid = ['1:1', '3:4', '4:3', '9:16', '16:9', '2:3', '3:2', '4:5', '5:4'];
  return valid.includes(ratio) ? ratio : '4:5';
}

export async function generateImageWithGemini(
  promptText: string,
  onProgress?: (m: string) => void,
  ratio = '4:5',
  opts: GenerateImageOptions = {}
): Promise<{ dataUrl: string; provider: string; seed: number }> {
  const apiKey = cleanApiKey(appState.settings.geminiKey);
  const seed = typeof opts.seed === 'number' && opts.seed > 0 ? Math.floor(opts.seed) : Math.floor(100000 + Math.random() * 899999);
  const neg = String(opts.negativePrompt || 'watermark, gibberish text, blurry, lowres, third-party logos').trim();
  const fullPrompt = promptText + (neg ? ('. Avoid: ' + neg) : '');

  const imgModels = Array.from(new Set([
    appState.settings.imageModel || 'gemini-3-pro-image-preview',
    'gemini-3-pro-image-preview',
    'gemini-2.5-flash-image',
    'gemini-2.5-flash-image-preview',
    'gemini-2.0-flash-exp-image-generation'
  ]));
  let geminiErr = '';

  if (apiKey || appState.settings.useServerGeminiKey) {
    const reqParts: GeminiPart[] = [];
    if (opts.referenceImageDataUrl && opts.referenceImageDataUrl.includes(',')) {
      const refParts = opts.referenceImageDataUrl.split(',');
      const mimeMatch = refParts[0].match(/data:([^;]+);/);
      reqParts.push({
        inline_data: {
          mime_type: mimeMatch ? mimeMatch[1] : 'image/jpeg',
          data: refParts[1]
        }
      });
    }
    reqParts.push({ text: fullPrompt });

    for (const model of imgModels) {
      if (isModelTemporarilyDead(model)) continue;
      if (onProgress) onProgress('جارٍ توليد المشهد الفني عبر ' + model + '...');
      const body = {
        contents: [{ role: 'user', parts: reqParts }],
        generationConfig: {
          responseModalities: ['IMAGE', 'TEXT'],
          imageConfig: { aspectRatio: mapRatioForGemini(ratio) }
        }
      };
      try {
        const out = await transportGemini(apiKey, model, body, 65000);
        if (out.httpStatus === 404) {
          markModelDead404(model);
          continue;
        }
        if (out.httpStatus >= 200 && out.httpStatus < 300) {
          const cands =
            (out.data.candidates as Array<{
              content?: {
                parts?: Array<{
                  inlineData?: { mimeType?: string; data?: string };
                  inline_data?: { mime_type?: string; data?: string };
                }>;
              };
            }>) || [];
          const parts = cands[0]?.content?.parts || [];
          for (const p of parts) {
            const inl = p.inlineData || p.inline_data;
            const b64 = inl?.data;
            const mime =
              (inl as { mimeType?: string; mime_type?: string } | undefined)?.mimeType ||
              (inl as { mimeType?: string; mime_type?: string } | undefined)?.mime_type ||
              'image/png';
            if (b64) return { dataUrl: 'data:' + mime + ';base64,' + b64, provider: model, seed };
          }
        }
        const errObj = out.data.error as { message?: string } | undefined;
        geminiErr = errObj?.message || 'HTTP ' + out.httpStatus;
      } catch (e) {
        geminiErr = (e as Error).message || '';
        recordAppError('geminiImg:' + model, e);
      }
    }
  }

  if (opts.strictGeminiOnly) {
    throw new Error(
      'لم يتمكن محرك صور Gemini من توليد البوستر حالياً (' +
        (geminiErr || 'تأكد من مفتاح Gemini API أو الحصة اليومية') +
        '). اضغط «📋 نسخ الأمر لـ Gemini» لتوليده مجاناً في تطبيق Gemini ثم أدرجه من هاتفك.'
    );
  }

  if (onProgress) {
    onProgress('جارٍ التوليد عبر محرك الصور الفني السريع (Flux)...');
  }
  const dims =
    ratio === '1:1'
      ? { w: 1024, h: 1024 }
      : ratio === '16:9'
        ? { w: 1280, h: 720 }
        : ratio === '9:16'
          ? { w: 720, h: 1280 }
          : ratio === '2:3'
            ? { w: 832, h: 1248 }
            : { w: 960, h: 1200 };

  const engineModel = opts.freeEngineModel || 'flux';
  const url =
    'https://image.pollinations.ai/prompt/' +
    encodeURIComponent(fullPrompt.slice(0, 1100)) +
    '?width=' +
    dims.w +
    '&height=' +
    dims.h +
    '&model=' +
    encodeURIComponent(engineModel) +
    '&nologo=true&enhance=true&seed=' +
    seed;

  try {
    const res = await fetchTimeout(url, { method: 'GET' }, 48000);
    if (res.ok) {
      const blob = await res.blob();
      if (blob.size > 4000) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ''));
          r.onerror = reject;
          r.readAsDataURL(blob);
        });
        return { dataUrl, provider: 'Flux Studio (' + engineModel + ')', seed };
      }
    }
  } catch (err) {
    recordAppError('pollinations', err);
  }

  throw new Error(
    'تعذّر توليد الصورة مباشرة (' +
      (geminiErr || 'الخدمة مشغولة') +
      '). يمكنك استخدام زر «نسخ الوصف لـ Gemini» وإدراج الصورة من هاتفك.'
  );
}

export interface GeneratedCandidate {
  dataUrl: string;
  provider: string;
  seed: number;
  label: string;
}

/**
 * Generates up to 4 parallel artistic variations (2x2 Contact Sheet) so the designer picks the best image!
 */
export async function generateImageCandidates(
  promptText: string,
  ratio = '4:5',
  count = 4,
  baseSeed?: number,
  onProgress?: (m: string) => void
): Promise<GeneratedCandidate[]> {
  const safeCount = Math.max(1, Math.min(4, count));
  const rootSeed = baseSeed && baseSeed > 0 ? Math.floor(baseSeed) : Math.floor(100000 + Math.random() * 800000);
  const twists = [
    { label: 'إضاءة ذهبية سينمائية', suffix: ', warm golden rim lighting, ultra crisp depth' },
    { label: 'تكوين معماري نقي', suffix: ', sleek minimalist studio composition, wide negative space' },
    { label: 'عمق ثلاثي الأبعاد حيوي', suffix: ', dramatic vibrant 3D studio render, subtle bokeh' },
    { label: 'لمسة تحريرية فاخرة', suffix: ', luxury editorial art direction, rich contrast and harmony' }
  ];

  let done = 0;
  const tasks = Array.from({ length: safeCount }, (_, idx) => {
    const tw = twists[idx % twists.length];
    const seed = rootSeed + idx * 137;
    return (async (): Promise<GeneratedCandidate | null> => {
      if (idx > 0) await new Promise((r) => setTimeout(r, idx * 650));
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const res = await generateImageWithGemini(promptText + tw.suffix, undefined, ratio, { seed: seed + attempt * 19 });
          done++;
          if (onProgress) onProgress('اكتمل ' + done + ' من ' + safeCount + ' بدائل فنية بالذكاء...');
          return { ...res, label: tw.label };
        } catch (err) {
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 1200));
            continue;
          }
          recordAppError('ai.candidate_' + idx, err);
          return null;
        }
      }
      return null;
    })();
  });

  const settled = await Promise.all(tasks);
  const valid = settled.filter((x): x is GeneratedCandidate => x !== null && Boolean(x.dataUrl));
  if (!valid.length) {
    throw new Error('تعذّر توليد البدائل الفنية حالياً — تحقق من اتصال الإنترنت أو مفتاح Gemini.');
  }
  return valid;
}

export function safeParseAIJson<T = Record<string, unknown>>(raw: string): T | null {
  const s = String(raw || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  const tryParse = (txt: string): T | null => {
    try {
      return JSON.parse(txt) as T;
    } catch (_) {
      try {
        return JSON.parse(
          txt
            .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]+/g, ' ')
            .replace(/,\s*([}\]])/g, '$1')
        ) as T;
      } catch (_) {
        return null;
      }
    }
  };

  const direct = tryParse(s);
  if (direct !== null) return direct;

  const firstObj = s.indexOf('{');
  const firstArr = s.indexOf('[');
  const useArr = firstArr !== -1 && (firstObj === -1 || firstArr < firstObj);

  if (useArr) {
    const lastArr = s.lastIndexOf(']');
    if (lastArr > firstArr) return tryParse(s.slice(firstArr, lastArr + 1));
  } else if (firstObj !== -1) {
    const lastObj = s.lastIndexOf('}');
    if (lastObj > firstObj) return tryParse(s.slice(firstObj, lastObj + 1));
  }

  return null;
}
