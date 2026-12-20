import { appState, DEFAULTS, FALLBACK_MODELS, saveSettingsOnly, $ } from '../core/state';
import { cloudPost, fetchTimeout, parseJsonSafe } from '../core/cloud-adapter';

export interface GeminiPart {
  text?: string;
  inline_data?: { mime_type: string; data: string };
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
    onProgress?: (m: string) => void;
  } = {}
): Promise<{ text: string; model: string }> {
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
  const queue = [pref, ...FALLBACK_MODELS.filter((m) => m !== pref)];
  let lastErr: unknown = null;

  for (let i = 0; i < queue.length; i++) {
    const m = queue[i];
    if (opts.onProgress) {
      opts.onProgress(
        i === 0 ? 'جارٍ المعالجة عبر ' + m + '...' : 'تحويل تلقائي سريع إلى ' + m + '...'
      );
    }

    const maxOutputTokens = opts.maxTokens || (opts.isJson ? 16384 : 8192);
    const generationConfig: Record<string, unknown> = {
      temperature: opts.temperature ?? (opts.isJson ? 0.2 : 0.15),
      maxOutputTokens
    };
    if (opts.isJson) generationConfig.responseMimeType = 'application/json';
    const body = { contents: [{ role: 'user', parts }], generationConfig };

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

        if (appState.settings.lastWorkingModel !== m) {
          appState.settings.lastWorkingModel = m;
          saveSettingsOnly();
          const badge = $('home-model-badge');
          if (badge) badge.textContent = m;
        }
        return { text, model: m };
      }

      const errObj = out.data.error as { message?: string } | undefined;
      const rawMsg = errObj?.message || 'HTTP ' + out.httpStatus;
      const low = rawMsg.toLowerCase();

      if (out.httpStatus === 400 && (low.includes('api key') || low.includes('api_key'))) {
        throw new Error('مفتاح Google Gemini API غير صالح. تأكد من نسخه كاملاً.');
      }
      if (out.httpStatus === 429) {
        lastErr = new Error(m + ': تم تجاوز حد الاستخدام المؤقت، جارٍ تجربة نموذج بديل.');
        continue;
      }
      lastErr = new Error(m + ': ' + rawMsg);
    } catch (err) {
      lastErr = err;
      if (String((err as Error)?.message || '').includes('غير صالح')) throw err;
    }
  }

  throw lastErr instanceof Error
    ? lastErr
    : new Error('تعذّر الاتصال بنماذج Gemini حالياً.');
}

/**
 * Direct in-app 3D Cinematic Backdrop Generation via Gemini Native Image Output
 */
export async function generateImageWithGemini(
  promptText: string,
  onProgress?: (m: string) => void,
  ratio = '4:5'
): Promise<{ dataUrl: string; provider: string }> {
  const apiKey = cleanApiKey(appState.settings.geminiKey);
  const imgModels = [
    appState.settings.imageModel || 'gemini-2.5-flash-image',
    'gemini-2.0-flash-exp-image-generation',
    'gemini-2.5-flash-image-preview'
  ];
  let geminiErr = '';

  if (apiKey || appState.settings.useServerGeminiKey) {
    for (const model of imgModels) {
      if (onProgress) onProgress('جارٍ توليد المشهد ثلاثي الأبعاد عبر ' + model + '...');
      const body = {
        contents: [{ role: 'user', parts: [{ text: promptText }] }],
        generationConfig: { responseModalities: ['IMAGE', 'TEXT'] }
      };
      try {
        const out = await transportGemini(apiKey, model, body, 65000);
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
            if (b64) return { dataUrl: 'data:' + mime + ';base64,' + b64, provider: model };
          }
        }
        const errObj = out.data.error as { message?: string } | undefined;
        geminiErr = errObj?.message || 'HTTP ' + out.httpStatus;
      } catch (e) {
        geminiErr = (e as Error).message || '';
      }
    }
  }

  // Automatic FREE 3D Studio Fallback (Pollinations)
  if (onProgress) {
    onProgress(
      'مفتاح Gemini لا يدعم توليد الصور مجاناً — جارٍ التوليد عبر المحرك ثلاثي الأبعاد المجاني...'
    );
  }
  const dims =
    ratio === '1:1'
      ? { w: 1024, h: 1024 }
      : ratio === '16:9'
        ? { w: 1280, h: 720 }
        : ratio === '9:16'
          ? { w: 720, h: 1280 }
          : { w: 960, h: 1200 };

  const seed = Math.floor(Math.random() * 999999);
  const url =
    'https://image.pollinations.ai/prompt/' +
    encodeURIComponent(promptText.slice(0, 480)) +
    '?width=' +
    dims.w +
    '&height=' +
    dims.h +
    '&nologo=true&enhance=true&seed=' +
    seed;

  try {
    const res = await fetchTimeout(url, { method: 'GET' }, 45000);
    if (res.ok) {
      const blob = await res.blob();
      if (blob.size > 4000) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ''));
          r.onerror = reject;
          r.readAsDataURL(blob);
        });
        return { dataUrl, provider: 'محرك 3D السحابي المجاني' };
      }
    }
  } catch (_) {}

  throw new Error(
    'تعذّر توليد الصورة مباشرة (' +
      (geminiErr || 'الخدمة مشغولة') +
      '). يمكنك استخدام زر «نسخ لـ Gemini Neon» وإدراج الصورة من هاتفك.'
  );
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
