import { Capacitor } from '@capacitor/core';
import { appState, $ } from './state';
import { idbGet, idbPut } from './idb';

const LAST_SYNC_KEY = 'tawhid_last_sync_iso_v1';
let lastSyncIso = '';

export function getLastSyncIso(): string {
  return lastSyncIso;
}

export async function recordSuccessfulSyncTimestamp(): Promise<void> {
  lastSyncIso = new Date().toISOString();
  await idbPut('kv', { key: LAST_SYNC_KEY, iso: lastSyncIso, updatedAt: Date.now() }).catch(() => {});
  updateOfflineStatusBarUI();
}

export function updateOfflineStatusBarUI(): void {
  const bar = $('offline-status-bar');
  const txt = $('offline-status-txt');
  const syncBtn = $('offline-sync-now-btn');
  const dot = $('net-dot');

  const online = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  const pending = (appState.offlineQueue || []).length;

  if (dot) {
    dot.style.background = online ? '#10B981' : '#F59E0B';
    dot.title = online ? 'متصل بالإنترنت' : 'وضع العمل المحلي (أوفلاين)';
  }

  if (!bar || !txt) return;
  if (!online) {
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
  } catch (_) {}

  // On native Capacitor Android APK, unregister any stale web Service Workers so APK upgrades NEVER serve old JS!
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
    if ((appState.offlineQueue || []).length > 0) {
      onReconnectSync?.();
    }
  });
  window.addEventListener('offline', () => {
    updateOfflineStatusBarUI();
  });

  updateOfflineStatusBarUI();
}
