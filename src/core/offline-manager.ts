import { Capacitor } from '@capacitor/core';
import { appState, $ } from './state';
import { idbGet, idbPut } from './idb';

const LAST_SYNC_KEY = 'tawhid_last_sync_iso_v1';
const EXPLICIT_OFFLINE_KEY = 'tawhid_explicit_offline_v1';

let lastSyncIso = '';
let explicitOffline = false;
let totalBytesOut = 0;
let totalBytesIn = 0;
let lastLatencyMs = 0;
let cloudCallsCount = 0;

export function getLastSyncIso(): string {
  return lastSyncIso;
}

export function isExplicitOfflineMode(): boolean {
  return explicitOffline;
}

export function isEffectivelyOffline(): boolean {
  if (explicitOffline) return true;
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

export async function setExplicitOfflineMode(on: boolean): Promise<void> {
  explicitOffline = Boolean(on);
  await idbPut('kv', { key: EXPLICIT_OFFLINE_KEY, enabled: explicitOffline, updatedAt: Date.now() }).catch(() => {});
  const chk = $<HTMLInputElement>('set-explicit-offline');
  if (chk) chk.checked = explicitOffline;
  updateOfflineStatusBarUI();
}

export function recordCloudTransferStats(bytesOut: number, bytesIn: number, latencyMs: number): void {
  totalBytesOut += Math.max(0, Number(bytesOut) || 0);
  totalBytesIn += Math.max(0, Number(bytesIn) || 0);
  lastLatencyMs = Math.max(0, Math.round(Number(latencyMs) || 0));
  cloudCallsCount++;
}

export function getCloudTelemetrySummary(): {
  sentKB: number;
  receivedKB: number;
  lastLatencyMs: number;
  callsCount: number;
  labelAr: string;
} {
  const sentKB = Math.round((totalBytesOut / 1024) * 10) / 10;
  const receivedKB = Math.round((totalBytesIn / 1024) * 10) / 10;
  return {
    sentKB,
    receivedKB,
    lastLatencyMs,
    callsCount: cloudCallsCount,
    labelAr: cloudCallsCount
      ? ('رفع ' + sentKB + ' KB • جلب ' + receivedKB + ' KB • آخر استجابة ' + lastLatencyMs + ' ms (' + cloudCallsCount + ' طلب)')
      : 'لا توجد طلبات سحابية في هذه الجلسة (0 KB)'
  };
}

export function checkConnectivityBeforeHeavyUpload(): { ok: boolean; reasonAr: string } {
  if (explicitOffline) {
    return { ok: false, reasonAr: 'وضع العمل الأوفلاين الصريح مفعّل — أطفئه من الإعدادات أو شريط الحالة للرفع السحابي.' };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, reasonAr: 'الهاتف غير متصل بالإنترنت حالياً — يمكنك الحفظ محلياً والطباعة أوفلاين.' };
  }
  return { ok: true, reasonAr: '' };
}

export async function recordSuccessfulSyncTimestamp(serverIso?: string): Promise<void> {
  const parsed = serverIso ? Date.parse(serverIso) : NaN;
  lastSyncIso = Number.isFinite(parsed) ? new Date(parsed).toISOString() : new Date().toISOString();
  await idbPut('kv', { key: LAST_SYNC_KEY, iso: lastSyncIso, updatedAt: Date.now() }).catch(() => {});
  updateOfflineStatusBarUI();
}

export function updateOfflineStatusBarUI(): void {
  const bar = $('offline-status-bar');
  const txt = $('offline-status-txt');
  const syncBtn = $('offline-sync-now-btn');
  const dot = $('net-dot');

  const online = !isEffectivelyOffline();
  const pending = (appState.offlineQueue || []).length;

  if (dot) {
    dot.style.background = explicitOffline ? '#64748B' : (online ? '#10B981' : '#F59E0B');
    dot.title = explicitOffline ? 'وضع أوفلاين صريح (موفّر للبطارية)' : (online ? 'متصل بالإنترنت' : 'وضع العمل المحلي (أوفلاين)');
  }

  if (!bar || !txt) return;
  if (explicitOffline) {
    txt.textContent =
      '✈️ وضع الأوفلاين الصريح مفعّل (0 شبكة لتوفير البطارية)' +
      (pending ? ' • ' + pending + ' عملية في الطابور' : '');
    syncBtn?.classList.add('hidden');
    bar.classList.remove('hidden');
  } else if (!online) {
    txt.textContent =
      '✈️ الوضع المحلي (أوفلاين) — البطاقات والشهادات والتحرير والبحث والنسخ الاحتياطي تعمل 100% محلياً' +
      (pending ? ' • ' + pending + ' عملية بانتظار المزامنة' : '');
    syncBtn?.classList.add('hidden');
    bar.classList.remove('hidden');
  } else if (pending > 0) {
    txt.textContent = '🔄 عاد الاتصال — لديك ' + pending + ' عملية محلية جاهزة للمزامنة السحابية الآمنة.';
    syncBtn?.classList.remove('hidden');
    bar.classList.remove('hidden');
  } else {
    bar.classList.add('hidden');
  }
}

export async function initOfflineFirstManager(onReconnectSync?: () => void): Promise<void> {
  try {
    const rec = await idbGet<{ key: string; iso?: string }>('kv', LAST_SYNC_KEY);
    if (rec?.iso) lastSyncIso = rec.iso;
    const eo = await idbGet<{ key: string; enabled?: boolean }>('kv', EXPLICIT_OFFLINE_KEY);
    if (typeof eo?.enabled === 'boolean') explicitOffline = eo.enabled;
    const chk = $<HTMLInputElement>('set-explicit-offline');
    if (chk) chk.checked = explicitOffline;
  } catch (_) {}

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      if (Capacitor.isNativePlatform()) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      } else {
        await navigator.serviceWorker.register('./sw.js').catch(() => {});
      }
    } catch (_) {}
  }

  window.addEventListener('online', () => {
    updateOfflineStatusBarUI();
    if (!explicitOffline && (appState.offlineQueue || []).length > 0) {
      onReconnectSync?.();
    }
  });
  window.addEventListener('offline', () => {
    updateOfflineStatusBarUI();
  });

  updateOfflineStatusBarUI();
}
