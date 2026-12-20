import { appState, saveQueueOnly } from './state';
import { toast } from './native-bridge';

export interface BackendResponse {
  ok: boolean;
  message?: string;
  [key: string]: unknown;
}

export async function fetchTimeout(url: string, opts: RequestInit, ms = 28000): Promise<Response> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('انتهت مهلة الانتظار، جارٍ تجربة بديل أسرع.');
    }
    throw err;
  } finally {
    clearTimeout(t);
  }
}

export function parseJsonSafe(rawText: string, status: number): Record<string, unknown> {
  const s = String(rawText || '').trim();
  if (!s) throw new Error('رد فارغ من الخادم (' + status + ').');
  if (s.startsWith('<')) throw new Error('رد غير JSON من الخادم (تأكد من Deploy New version في Apps Script).');
  try { return JSON.parse(s) as Record<string, unknown>; }
  catch (_) { throw new Error('تعذّرت قراءة استجابة الخادم.'); }
}

export async function cloudPost(payload: Record<string, unknown>, timeoutMs = 30000): Promise<BackendResponse> {
  const url = String(appState.settings.scriptUrl || '').trim();
  const key = String(appState.settings.adminKey || '').trim();
  if (!url) throw new Error('رابط خادم Google Apps Script غير مضبوط.');
  if (!key) throw new Error('أدخل كلمة مرور المعلم السرية في الإعدادات أولاً.');

  const res = await fetchTimeout(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ adminKey: key, auditEnabled: true, ...payload })
  }, timeoutMs);
  const data = parseJsonSafe(await res.text(), res.status) as BackendResponse;
  if (!data || !data.ok) throw new Error(String(data?.message || 'رفض الخادم الطلب.'));
  return data;
}

export async function pingCloudLatency(): Promise<{ ok: boolean; latencyMs: number; version: string }> {
  const url = String(appState.settings.scriptUrl || '').trim();
  if (!url) return { ok: false, latencyMs: 0, version: '—' };
  const t0 = performance.now();
  try {
    const r = await fetchTimeout(url + '?action=ping', { method: 'GET' }, 12000);
    const d = parseJsonSafe(await r.text(), r.status);
    return { ok: Boolean(d.ok), latencyMs: Math.round(performance.now() - t0), version: String(d.version || '—') };
  } catch (_) {
    return { ok: false, latencyMs: Math.round(performance.now() - t0), version: 'غير متصل' };
  }
}

export function enqueueOfflineMutation(payload: Record<string, unknown>): void {
  appState.offlineQueue.push({ id: 'Q_' + Date.now(), payload, createdAt: Date.now() });
  saveQueueOnly();
  toast('تم حفظ العملية في طابور المزامنة — ستُرفع تلقائياً عند عودة الإنترنت.');
}

export async function flushOfflineQueue(): Promise<number> {
  if (navigator.onLine === false || !appState.offlineQueue.length) return 0;
  let flushed = 0;
  const remaining = [];
  for (const item of appState.offlineQueue) {
    try {
      await cloudPost(item.payload, 25000);
      flushed++;
    } catch (_) {
      remaining.push(item);
    }
  }
  appState.offlineQueue = remaining;
  saveQueueOnly();
  if (flushed) toast('تمت مزامنة ' + flushed + ' عملية معلّقة بنجاح.');
  return flushed;
}
