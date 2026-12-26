import { appState, saveQueueOnly } from './state';
import { toast } from './native-bridge';
import { recordAppError, sanitizeDiagnosticText } from './error-log';
import { idbGet, idbPut } from './idb';
import { isExplicitOfflineMode, recordCloudTransferStats, updateOfflineStatusBarUI } from './offline-manager';

export interface BackendResponse {
  ok: boolean;
  message?: string;
  [key: string]: unknown;
}

const MAX_QUEUE_LEN = 100;
export interface DeadLetterMutation {
  id: string;
  action: string;
  payload: Record<string, unknown>;
  failedAt: number;
  reason: string;
}

const DLQ_KEY = 'tawhid_dlq_v1';

export async function listDeadLetterMutations(): Promise<DeadLetterMutation[]> {
  try {
    const rec = await idbGet<{ key: string; list?: DeadLetterMutation[] }>('kv', DLQ_KEY);
    return Array.isArray(rec?.list) ? rec.list : [];
  } catch (_) {
    return [];
  }
}

async function quarantineDeadLetterMutation(
  id: string,
  payload: Record<string, unknown>,
  reason: string
): Promise<void> {
  try {
    const cur = await listDeadLetterMutations();
    const entry: DeadLetterMutation = {
      id,
      action: String(payload.action || 'unknown'),
      payload,
      failedAt: Date.now(),
      reason: sanitizeDiagnosticText(reason).slice(0, 180)
    };
    const next = [entry, ...cur.filter((x) => x.id !== id)].slice(0, 30);
    await idbPut('kv', { key: DLQ_KEY, list: next, updatedAt: Date.now() });
  } catch (_) {}
}

export async function retryDeadLetterMutations(): Promise<number> {
  const cur = await listDeadLetterMutations();
  if (!cur.length) return 0;
  cur.forEach((d) => {
    appState.offlineQueue.push({ id: d.id, payload: d.payload, createdAt: d.failedAt, attempts: 0 });
  });
  saveQueueOnly();
  await idbPut('kv', { key: DLQ_KEY, list: [], updatedAt: Date.now() }).catch(() => {});
  return flushOfflineQueue();
}

export async function clearDeadLetterMutations(): Promise<void> {
  await idbPut('kv', { key: DLQ_KEY, list: [], updatedAt: Date.now() }).catch(() => {});
}

const MAX_RETRY_ATTEMPTS = 3;
const READ_SAFE_ACTIONS = new Set(['syncDashboard', 'listExams', 'getResults', 'listActiveSessions', 'getAuditLog', 'healthCheck', 'liveMonitor']);
let isFlushingQueue = false;

function nextQueueId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return 'Q_' + crypto.randomUUID();
    }
  } catch (_) {}
  return 'Q_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
}


export function compactCloudPayload(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  Object.keys(obj).forEach((k) => {
    const v = obj[k];
    if (v === undefined || v === null) return;
    if (typeof v === 'string' && v === '' && k !== 'studentName') return;
    out[k] = v;
  });
  return out;
}

export function explainSyncErrorAr(err: unknown): string {
  const raw = String(err instanceof Error ? err.message : (err || '')).trim();
  const low = raw.toLowerCase();
  if (raw.includes('الأوفلاين الصريح')) return raw;
  if (low.includes('failed to fetch') || low.includes('networkerror') || low.includes('load failed')) {
    return 'انقطع الاتصال بالإنترنت أو تعذّر الوصول إلى خادم Google (تحقق من الشبكة).';
  }
  if (low.includes('abort') || raw.includes('انتهت مهلة')) {
    return 'انتهت مهلة الاستجابة بسبب بطء الشبكة — حاول مجدداً بعد لحظات.';
  }
  if (raw.includes('كلمة مرور') || low.includes('unauthorized') || low.includes('forbidden')) {
    return 'كلمة مرور المعلم السرية غير مطابقة لإعدادات Apps Script.';
  }
  if (raw.includes('غير JSON') || raw.includes('Deploy New version')) {
    return 'رد الخادم ليس JSON — تأكد من نشر Apps Script كـ New version بصلاحية Anyone.';
  }
  return raw || 'تعذّر الاتصال بالخادم السحابي مؤقتاً.';
}

export function removeOfflineQueueItem(id: string): boolean {
  const before = appState.offlineQueue.length;
  appState.offlineQueue = appState.offlineQueue.filter((q) => q.id !== id);
  if (appState.offlineQueue.length !== before) {
    saveQueueOnly();
    updateOfflineStatusBarUI();
    return true;
  }
  return false;
}

export async function retrySingleOfflineQueueItem(id: string): Promise<boolean> {
  const item = appState.offlineQueue.find((q) => q.id === id);
  if (!item) return false;
  await cloudPost(item.payload, 25000);
  removeOfflineQueueItem(id);
  return true;
}

export function isValidScriptUrl(rawUrl: string): boolean {
  const u = String(rawUrl || '').trim();
  return /^https:\/\/script\.google\.com\/macros\/s\/[^/\s]+\/exec(\?.*)?$/i.test(u);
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
  catch (err) {
    recordAppError('cloud.parseJson', err);
    throw new Error('تعذّرت قراءة استجابة الخادم.');
  }
}

export async function cloudPost(payload: Record<string, unknown>, timeoutMs = 30000): Promise<BackendResponse> {
  if (isExplicitOfflineMode()) {
    throw new Error('وضع العمل الأوفلاين الصريح مفعّل — أطفئه للمزامنة السحابية.');
  }
  const url = String(appState.settings.scriptUrl || '').trim();
  const key = String(appState.settings.adminKey || '').trim();
  if (!url) throw new Error('رابط خادم Google Apps Script غير مضبوط.');
  if (!key) throw new Error('أدخل كلمة مرور المعلم السرية في الإعدادات أولاً.');

  const action = String(payload.action || '');
  const maxTries = READ_SAFE_ACTIONS.has(action) ? 2 : 1;
  let lastErr: unknown = null;

  for (let attempt = 0; attempt < maxTries; attempt++) {
    try {
      const bodyStr = JSON.stringify(compactCloudPayload({ adminKey: key, auditEnabled: true, ...payload }));
      const tStart = performance.now();
      const res = await fetchTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: bodyStr
      }, timeoutMs);
      const rawTxt = await res.text();
      recordCloudTransferStats(bodyStr.length, rawTxt.length, performance.now() - tStart);
      const data = parseJsonSafe(rawTxt, res.status) as BackendResponse;
      if (!data || !data.ok) throw new Error(String(data?.message || 'رفض الخادم الطلب.'));
      return data;
    } catch (err) {
      lastErr = err;
      const msg = String((err as Error)?.message || '');
      const isAuthOrLogic = msg.includes('كلمة مرور') || msg.includes('غير موجود') || msg.includes('غير صالحة') || msg.includes('مرفوض');
      if (isAuthOrLogic || attempt + 1 >= maxTries) break;
      await new Promise((r) => setTimeout(r, 900 * (attempt + 1)));
    }
  }
  recordAppError('cloud:' + action, lastErr);
  throw new Error(explainSyncErrorAr(lastErr));
}

export async function pingCloudLatency(): Promise<{ ok: boolean; latencyMs: number; version: string }> {
  const url = String(appState.settings.scriptUrl || '').trim();
  if (!url) return { ok: false, latencyMs: 0, version: '—' };
  const t0 = performance.now();
  try {
    const r = await fetchTimeout(url + '?action=ping', { method: 'GET' }, 12000);
    const d = parseJsonSafe(await r.text(), r.status);
    return { ok: Boolean(d.ok), latencyMs: Math.round(performance.now() - t0), version: String(d.version || '—') };
  } catch (err) {
    recordAppError('cloud.ping', err);
    return { ok: false, latencyMs: Math.round(performance.now() - t0), version: 'غير متصل' };
  }
}

export function enqueueOfflineMutation(payload: Record<string, unknown>): void {
  // Deduplicate repeated renameStudent operations targeting the same oldName
  if (payload.action === 'renameStudent' && payload.oldName) {
    const prevIdx = appState.offlineQueue.findIndex(
      (q) => q.payload.action === 'renameStudent' && q.payload.oldName === payload.oldName
    );
    if (prevIdx !== -1) appState.offlineQueue.splice(prevIdx, 1);
  }
  appState.offlineQueue.push({ id: nextQueueId(), payload, createdAt: Date.now(), attempts: 0 });
  if (appState.offlineQueue.length > MAX_QUEUE_LEN) {
    appState.offlineQueue = appState.offlineQueue.slice(-MAX_QUEUE_LEN);
  }
  saveQueueOnly();
  updateOfflineStatusBarUI();
  toast('تم حفظ العملية في طابور المزامنة — ستُرفع تلقائياً عند عودة الإنترنت.');
}

export async function flushOfflineQueue(): Promise<number> {
  if (isFlushingQueue || isExplicitOfflineMode() || navigator.onLine === false || !appState.offlineQueue.length) return 0;
  isFlushingQueue = true;
  let flushed = 0;
  let droppedPoison = 0;
  const remaining: typeof appState.offlineQueue = [];
  const snapshot = appState.offlineQueue.slice();
  try {
    for (const item of snapshot) {
      try {
        await cloudPost(item.payload, 25000);
        flushed++;
      } catch (err) {
        const tries = (Number(item.attempts) || 0) + 1;
        recordAppError('offlineQueue.flush', err);
        if (tries >= MAX_RETRY_ATTEMPTS) {
          droppedPoison++;
          await quarantineDeadLetterMutation(item.id, item.payload, (err as Error)?.message || 'Failed after 3 retries');
        } else {
          remaining.push({ ...item, attempts: tries });
        }
      }
    }
    appState.offlineQueue = remaining;
    saveQueueOnly();
    if (flushed) toast('تمت مزامنة ' + flushed + ' عملية معلّقة بنجاح ✓');
    if (droppedPoison) toast('⚠️ تم حفظ ' + droppedPoison + ' عملية متعثرة في الحجر المحلي (DLQ) لإعادة المحاولة لاحقاً دون فقدانها.', 'warn');
    return flushed;
  } finally {
    isFlushingQueue = false;
  }
}
