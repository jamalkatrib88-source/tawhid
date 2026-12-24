import { appState, $ } from './state';
import { flushOfflineQueue } from './cloud-adapter';
import { toast } from './native-bridge';

export interface OfflineStatusSnapshot {
  online: boolean;
  pendingCount: number;
  lastSyncIso: string;
  offlineCapabilities: string[];
  onlineOnlyCapabilities: string[];
}

const LAST_SYNC_LS_KEY = 'tawhid_last_sync_iso_v1';

export function recordLastSuccessfulSync(): void {
  try { localStorage.setItem(LAST_SYNC_LS_KEY, new Date().toISOString()); } catch (_) {}
  updateOfflineStatusUI();
}

export function getLastSyncLabel(): string {
  try {
    const iso = localStorage.getItem(LAST_SYNC_LS_KEY);
    if (!iso) return 'لم تتم مزامنة بعد';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('ar-SY', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
  } catch (_) {
    return '—';
  }
}

export function getOfflineStatusSnapshot(): OfflineStatusSnapshot {
  return {
    online: navigator.onLine !== false,
    pendingCount: Array.isArray(appState.offlineQueue) ? appState.offlineQueue.length : 0,
    lastSyncIso: getLastSyncLabel(),
    offlineCapabilities: [
      'استوديو البطاقات 100×100 وتنسيق النص والتصدير PNG/PDF/ZIP',
      'إنشاء وتعديل الاختبارات يدوياً وبنك الأسئلة',
      'كشف الطلاب التراكمي 8K والحضور والنجوم',
      'شهادات هارفارد 2027 ومنصة الشرف',
      'خزنة النسخ الاحتياطي ونقاط الأمان المحلية'
    ],
    onlineOnlyCapabilities: [
      'توليد الأسئلة والبطاقات والصور عبر Gemini AI',
      'البحث الحي في الإنترنت بمصادر Google الموثّقة',
      'المزامنة السحابية مع Google Apps Script'
    ]
  };
}

export function updateOfflineStatusUI(): void {
  const snap = getOfflineStatusSnapshot();
  const dot = $('net-dot');
  if (dot) dot.classList.toggle('off', !snap.online);
  const hPill = $('home-net-pill');
  if (hPill) {
    hPill.textContent = snap.online ? 'متصل • Offline-First ✓' : '📡 وضع عدم الاتصال';
    hPill.className = 'badge ' + (snap.online ? 'b-ok' : 'b-warn');
  }
  const hSync = $('home-last-sync');
  if (hSync) hSync.textContent = snap.lastSyncIso;

  const bar = $('offline-status-bar');
  if (!bar) return;

  const showBar = !snap.online || snap.pendingCount > 0;
  bar.classList.toggle('hidden', !showBar);
  if (!showBar) return;

  const txt = $('offline-status-txt');
  const btn = $<HTMLButtonElement>('offline-sync-now-btn');
  if (!snap.online) {
    bar.classList.remove('is-pending');
    bar.classList.add('is-offline');
    if (txt) {
      txt.textContent =
        '📡 وضع العمل دون إنترنت — البطاقات، التحرير، الكشوف، الشهادات، وخزنة النسخ تعمل 100%' +
        (snap.pendingCount > 0 ? ' • ' + snap.pendingCount + ' عملية بانتظار المزامنة' : '');
    }
    if (btn) btn.classList.add('hidden');
  } else {
    bar.classList.remove('is-offline');
    bar.classList.add('is-pending');
    if (txt) {
      txt.textContent = '☁️ لديك ' + snap.pendingCount + ' عملية معلّقة في طابور المزامنة — جاهزة للرفع الآمن الآن.';
    }
    if (btn) btn.classList.remove('hidden');
  }
}

export async function triggerPendingSyncNow(): Promise<void> {
  if (navigator.onLine === false) {
    toast('لا يوجد اتصال بالإنترنت حالياً — تبقى عملياتك محفوظة بأمان محلياً.', 'warn');
    return;
  }
  const n = await flushOfflineQueue();
  updateOfflineStatusUI();
  if (n > 0) {
    recordLastSuccessfulSync();
    toast('✅ تمت مزامنة ' + n + ' عملية معلّقة بنجاح.', 'ok');
  } else {
    toast('جميع بياناتك متزامنة ولا توجد عمليات معلّقة.', 'info');
  }
}

export function registerTeacherServiceWorker(): void {
  try {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
    const isNativeApk = Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
    if (isNativeApk) {
      // Capacitor APK already bundles all assets locally offline; purge any SW so APK updates NEVER show stale UI!
      void navigator.serviceWorker.getRegistrations().then((regs) => {
        regs.forEach((r) => { void r.unregister(); });
      }).catch(() => {});
      if (typeof caches !== 'undefined') {
        void caches.keys().then((keys) => {
          keys.filter((k) => k.startsWith('tawhid-teacher-os-')).forEach((k) => { void caches.delete(k); });
        }).catch(() => {});
      }
      return;
    }
    if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      return;
    }
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  } catch (_) {}
}
