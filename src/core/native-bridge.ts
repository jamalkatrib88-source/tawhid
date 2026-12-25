import { $, getExperienceSettings } from './state';

interface CapPlugins {
  Haptics?: { impact: (opts: { style: string }) => void };
  StatusBar?: { setBackgroundColor: (opts: { color: string }) => void; setStyle: (opts: { style: string }) => void };
  Clipboard?: { write: (opts: { string: string }) => Promise<void> };
  Share?: { share: (opts: { title?: string; text?: string; files?: string[]; dialogTitle?: string }) => Promise<void> };
  Filesystem?: { writeFile: (opts: { path: string; data: string; directory: string }) => Promise<{ uri: string }> };
  App?: { addListener: (ev: string, fn: () => void) => void; exitApp: () => void };
}

function getCap(): CapPlugins | undefined {
  return (window as unknown as { Capacitor?: { Plugins?: CapPlugins } }).Capacitor?.Plugins;
}

export function haptic(): void {
  const exp = getExperienceSettings();
  if (!exp.vibration.enabled || !exp.vibration.interactions) return;
  try { getCap()?.Haptics?.impact({ style: exp.vibration.pattern === 'strong' || exp.vibration.pattern === 'long' ? 'HEAVY' : (exp.vibration.pattern === 'double' || exp.vibration.pattern === 'triple' ? 'MEDIUM' : 'LIGHT') }); } catch (_) {}
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const ms = exp.vibration.pattern === 'gentle' ? [14] : exp.vibration.pattern === 'double' ? [26, 50, 26] : exp.vibration.pattern === 'long' ? [110] : [20];
      navigator.vibrate(ms);
    }
  } catch (_) {}
}

export function syncStatusBar(hexColor: string, isLight: boolean): void {
  try {
    const sb = getCap()?.StatusBar;
    if (sb) {
      sb.setBackgroundColor({ color: hexColor });
      sb.setStyle({ style: isLight ? 'LIGHT' : 'DARK' });
    }
  } catch (_) {}
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;
export type ToastTone = 'ok' | 'err' | 'warn' | 'info';

function detectToastTone(msg: string): ToastTone {
  if (/✅|✓|بنجاح|تم حفظ|تم توليد|تم تحديث|تم تحويل|تم اعتماد|تم تنسيق/.test(msg)) return 'ok';
  if (/❌|تعذّر|فشل|خطأ|غير صالح|مفقود|ممنوع/.test(msg)) return 'err';
  if (/⚠️|⏳|تجاوز|انتظر|الحد الأقصى|يجب|لا يوجد|لا توجد|أدخل|أرفق|اكتب/.test(msg)) return 'warn';
  return 'info';
}

let toastFeedbackHook: ((resolvedTone: ToastTone) => void) | null = null;
export function registerToastFeedbackHook(fn: (resolvedTone: ToastTone) => void): void {
  toastFeedbackHook = fn;
}

export function toast(msg: string, tone?: ToastTone): void {
  const el = $('toast'); if (!el) return;
  const resolved = tone || detectToastTone(msg);
  try { toastFeedbackHook?.(resolved); } catch (_) {}
  el.setAttribute('role', resolved === 'err' ? 'alert' : 'status');
  el.setAttribute('aria-live', resolved === 'err' ? 'assertive' : 'polite');
  el.classList.remove('toast-ok', 'toast-err', 'toast-warn', 'toast-info');
  el.classList.add('toast-' + resolved);
  el.textContent = msg;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  const dur = resolved === 'err' ? 4600 : (resolved === 'warn' ? 3900 : 3200);
  toastTimer = setTimeout(() => el.classList.remove('show'), dur);
}

export function setBusy(on: boolean, msg?: string): void {
  const m = $('busy-msg'); if (m) m.textContent = msg || 'جارٍ التنفيذ...';
  const b = $('busy'); if (b) b.classList.toggle('hidden', !on);
}

export function showAlert(id: string, kind: '' | 'ok' | 'warn' | 'bad', txt: string): void {
  const el = $(id); if (!el) return;
  if (!txt) { el.classList.add('hidden'); return; }
  el.className = 'alert ' + (kind === 'ok' ? 'alert-ok' : (kind === 'warn' ? 'alert-warn' : 'alert-bad'));
  el.textContent = txt;
  el.classList.remove('hidden');
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 15000);
}

export async function copyText(str: string, okMsg?: string): Promise<void> {
  try {
    const cap = getCap();
    if (cap?.Clipboard) { await cap.Clipboard.write({ string: str }); toast(okMsg || 'تم النسخ.'); return; }
    await navigator.clipboard.writeText(str); toast(okMsg || 'تم النسخ.');
  } catch (_) {
    const ta = document.createElement('textarea'); ta.value = str; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); document.body.removeChild(ta);
    toast(okMsg || 'تم النسخ.');
  }
}

export async function sharePlainText(title: string, text: string): Promise<void> {
  try {
    const cap = getCap();
    if (cap?.Share) { await cap.Share.share({ title, text, dialogTitle: 'مشاركة' }); return; }
    if (navigator.share) { await navigator.share({ title, text }); return; }
  } catch (err) {
    if (String(err).toLowerCase().includes('cancel')) return;
  }
  window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener,noreferrer');
}

export async function shareBase64File(filename: string, b64Data: string, mime: string, title: string, caption: string): Promise<boolean> {
  try {
    const cap = getCap();
    if (cap?.Filesystem && cap?.Share) {
      const sv = await cap.Filesystem.writeFile({ path: filename, data: b64Data, directory: 'CACHE' });
      await cap.Share.share({ title, text: caption, files: [sv.uri], dialogTitle: 'مشاركة' });
      return true;
    }
    const u8 = Uint8Array.from(atob(b64Data), (c) => c.charCodeAt(0));
    const blob = new Blob([u8 as BlobPart], { type: mime });
    if (navigator.canShare) {
      const f = new File([blob], filename, { type: mime });
      if (navigator.canShare({ files: [f] })) { await navigator.share({ title, text: caption, files: [f] }); return true; }
    }
    triggerBlobDownload(blob, filename);
    toast('تم حفظ الملف: ' + filename);
    return true;
  } catch (err) {
    if (!String(err).toLowerCase().includes('cancel')) toast('تعذّرت المشاركة.');
    return false;
  }
}

export function bindAndroidBackButton(onBack: () => void): void {
  try { getCap()?.App?.addListener('backButton', onBack); } catch (_) {}
}

export function exitAndroidApp(): void {
  try { getCap()?.App?.exitApp(); } catch (_) {}
}

let activeWakeLock: { release?: () => Promise<void> } | null = null;

export async function acquireScreenWakeLock(): Promise<void> {
  try {
    const nav = navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<{ release?: () => Promise<void> }> } };
    if (nav.wakeLock && !activeWakeLock) {
      activeWakeLock = await nav.wakeLock.request('screen');
    }
  } catch (_) {}
}

export function releaseScreenWakeLock(): void {
  try {
    if (activeWakeLock && typeof activeWakeLock.release === 'function') {
      void activeWakeLock.release();
    }
  } catch (_) {}
  activeWakeLock = null;
}

export function installKeyboardViewportGuard(): void {
  try {
    const vv = window.visualViewport;
    if (!vv) return;
    let baseH = window.innerHeight || vv.height;
    const check = () => {
      const curH = vv.height;
      if (curH > baseH) baseH = curH;
      const ae = document.activeElement as HTMLElement | null;
      const tag = (ae?.tagName || '').toUpperCase();
      const isEditing = tag === 'INPUT' || tag === 'TEXTAREA' || Boolean(ae?.isContentEditable);
      const kbOpen = isEditing && (baseH - curH > 140);
      document.body.classList.toggle('kb-open', kbOpen);
    };
    vv.addEventListener('resize', check);
    window.addEventListener('orientationchange', () => {
      baseH = window.innerHeight || vv.height;
      document.body.classList.remove('kb-open');
    });
  } catch (_) {}
}
