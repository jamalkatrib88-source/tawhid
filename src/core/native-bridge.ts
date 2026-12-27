import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Clipboard } from '@capacitor/clipboard';
import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { App as CapApp } from '@capacitor/app';
import { $ } from './state';
import { buildZipUint8 } from './crypto-qr';

interface TawhidNativeShareBridge {
  writeShareImage?: (fileName: string, base64Data: string) => string;
  shareCachedImages?: (fileNamesJson: string, title: string, caption: string) => boolean;
  purgeOldShareCache?: () => number;
}

function getNativeShareBridge(): TawhidNativeShareBridge | null {
  try {
    const w = window as unknown as { TawhidNative?: TawhidNativeShareBridge };
    return w.TawhidNative || null;
  } catch (_) {
    return null;
  }
}

function isNativeCap(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch (_) {
    return false;
  }
}

function makeAsciiSafeCacheName(rawFilename: string, fallbackExt = 'png', idx = 0): string {
  const m = String(rawFilename || '').match(/\.([a-zA-Z0-9]{2,5})$/);
  const ext = (m ? m[1] : fallbackExt).toLowerCase();
  const stamp = Date.now().toString(36);
  return 'tawhid_share_' + stamp + '_' + idx + '.' + ext;
}

function stripBase64Prefix(raw: string): string {
  const s = String(raw || '').trim();
  const comma = s.indexOf(',');
  return comma >= 0 ? s.slice(comma + 1) : s;
}

function base64ToUint8Safe(b64: string): Uint8Array {
  const clean = stripBase64Prefix(b64);
  const bin = atob(clean);
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8;
}

export function haptic(): void {
  try {
    if (isNativeCap()) void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
  } catch (_) {}
}

export function syncStatusBar(hexColor: string, isLight: boolean): void {
  try {
    if (!isNativeCap()) return;
    void StatusBar.setBackgroundColor({ color: hexColor }).catch(() => {});
    void StatusBar.setStyle({ style: isLight ? Style.Light : Style.Dark }).catch(() => {});
  } catch (_) {}
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;
export type ToastTone = 'info' | 'ok' | 'warn' | 'err';

let toastFeedbackHook: ((tone: ToastTone) => void) | null = null;
export function registerToastFeedbackHook(fn: (tone: ToastTone) => void): void {
  toastFeedbackHook = fn;
}

function detectToastTone(msg: string): ToastTone {
  const s = String(msg || '');
  if (/❌|خطأ|تعذّر|فشل|غير صالح/.test(s)) return 'err';
  if (/⚠️|تنبيه|تحذير|انتبه/.test(s)) return 'warn';
  if (/✅|✓|نجاح|تم حفظ|تم التصدير|تم اعتماد/.test(s)) return 'ok';
  return 'info';
}

export function toast(msg: string, tone?: ToastTone): void {
  const el = $('toast'); if (!el) return;
  const resolved = tone || detectToastTone(msg);
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', resolved === 'err' ? 'assertive' : 'polite');
  el.classList.remove('toast-info', 'toast-ok', 'toast-warn', 'toast-err');
  el.classList.add('toast-' + resolved);
  el.textContent = msg; el.classList.add('show');
  if (toastFeedbackHook) { try { toastFeedbackHook(resolved); } catch (_) {} }
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3400);
}

let busyGuardTimer: ReturnType<typeof setTimeout> | null = null;

export function setBusy(on: boolean, msg?: string): void {
  const m = $('busy-msg'); if (m) m.textContent = msg || 'جارٍ التنفيذ...';
  const b = $('busy'); if (b) b.classList.toggle('hidden', !on);
  if (busyGuardTimer) { clearTimeout(busyGuardTimer); busyGuardTimer = null; }
  if (on) {
    busyGuardTimer = setTimeout(() => {
      busyGuardTimer = null;
      const box = $('busy');
      if (box && !box.classList.contains('hidden')) {
        box.classList.add('hidden');
        toast('⚠️ استغرقت العملية وقتاً أطول من المعتاد — تم تحرير الواجهة بأمان.', 'warn');
      }
    }, 95000);
  }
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
    if (isNativeCap()) {
      await Clipboard.write({ string: str });
      toast(okMsg || 'تم النسخ.', 'ok');
      return;
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(str);
      toast(okMsg || 'تم النسخ.', 'ok');
      return;
    }
  } catch (_) {}
  try {
    const ta = document.createElement('textarea');
    ta.value = str;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    toast(okMsg || 'تم النسخ.', 'ok');
  } catch (_) {
    toast('تعذّر النسخ تلقائياً.', 'warn');
  }
}

export async function sharePlainText(title: string, text: string): Promise<void> {
  try {
    if (isNativeCap()) {
      await Share.share({ title, text, dialogTitle: 'مشاركة' });
      return;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({ title, text });
      return;
    }
  } catch (err) {
    if (String(err).toLowerCase().includes('cancel')) return;
  }
  window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener,noreferrer');
}

/**
 * Rock-Solid Single File Share (Android Native Capacitor Filesystem+Share -> Web Share -> Direct Download).
 * Uses ASCII-safe cache filenames so Android FileProvider NEVER fails on Arabic characters or spaces!
 */
export async function shareBase64File(filename: string, b64Data: string, mime: string, title: string, caption: string): Promise<boolean> {
  const cleanB64 = stripBase64Prefix(b64Data);
  if (!cleanB64) {
    toast('⚠️ لا توجد بيانات صورة صالحة للمشاركة.', 'warn');
    return false;
  }

  // Tier 0: Direct Java FileProvider content:// + ClipData Share (NEVER drops image on Android 12-15!)
  if (isNativeCap() && mime.startsWith('image/')) {
    const jb = getNativeShareBridge();
    if (jb?.writeShareImage && jb?.shareCachedImages) {
      try {
        const ext = mime.includes('jpeg') || mime.includes('jpg') ? 'jpg' : 'png';
        const safePath = makeAsciiSafeCacheName(filename, ext, 0);
        const savedName = jb.writeShareImage(safePath, cleanB64);
        if (savedName) {
          const ok = jb.shareCachedImages(JSON.stringify([savedName]), title || 'مدرسة التوحيد', caption || '');
          if (ok) return true;
        }
      } catch (_) {}
    }
  }

  // Tier 1: Native Android/iOS Capacitor Share with ASCII-safe Cache URI
  if (isNativeCap()) {
    try {
      const safePath = makeAsciiSafeCacheName(filename, mime.includes('pdf') ? 'pdf' : 'png', 0);
      const written = await Filesystem.writeFile({
        path: safePath,
        data: cleanB64,
        directory: Directory.Cache
      });
      const uri = written?.uri || (await Filesystem.getUri({ path: safePath, directory: Directory.Cache })).uri;
      await Share.share({
        title: title || 'مدرسة التوحيد',
        text: caption || '',
        files: [uri],
        dialogTitle: 'مشاركة البطاقة'
      });
      return true;
    } catch (err) {
      if (String(err).toLowerCase().includes('cancel')) return false;
      // Fall through cleanly to Web Share / Direct Download fallback!
    }
  }

  // Tier 2: Web Share API (Mobile Browsers)
  try {
    const u8 = base64ToUint8Safe(cleanB64);
    const blob = new Blob([u8 as BlobPart], { type: mime });
    if (typeof navigator !== 'undefined' && typeof navigator.canShare === 'function' && typeof navigator.share === 'function') {
      const f = new File([blob], filename, { type: mime });
      if (navigator.canShare({ files: [f] })) {
        await navigator.share({ title, text: caption, files: [f] });
        return true;
      }
    }
    // Tier 3: Guaranteed Direct Save Fallback (never silently fails!)
    triggerBlobDownload(blob, filename);
    toast('✅ تم حفظ الملف على جهازك للمشاركة: ' + filename, 'ok');
    return true;
  } catch (err) {
    if (String(err).toLowerCase().includes('cancel')) return false;
    try {
      const u8 = base64ToUint8Safe(cleanB64);
      triggerBlobDownload(new Blob([u8 as BlobPart], { type: mime }), filename);
      toast('✅ تم حفظ الملف مباشرةً على الجهاز: ' + filename, 'ok');
      return true;
    } catch (_) {
      toast('❌ تعذّرت المشاركة أو الحفظ — تحقّق من المساحة المتاحة.', 'err');
      return false;
    }
  }
}

export interface BatchShareFileItem {
  filename: string;
  b64Data: string;
  mime: string;
}

/**
 * True Multi-Image Batch Share (v90.0):
 * - Android Native: Writes all HD images to Directory.Cache & fires ONE ACTION_SEND_MULTIPLE Share Sheet!
 * - Mobile Web: Uses navigator.share({ files: [...] }) if supported.
 * - Desktop / Fallback: Automatically bundles ALL HD images into a single downloadable .ZIP archive!
 */
export async function shareMultipleBase64Files(
  items: BatchShareFileItem[],
  title: string,
  caption: string,
  zipFallbackName = 'Tawhid_Reports_HD.zip'
): Promise<{ shared: boolean; method: 'native' | 'web' | 'zip' | 'none'; count: number }> {
  const valid = (items || []).filter((it) => stripBase64Prefix(it.b64Data).length > 20);
  if (!valid.length) {
    toast('⚠️ لا توجد بطاقات جاهزة للمشاركة.', 'warn');
    return { shared: false, method: 'none', count: 0 };
  }
  if (valid.length === 1) {
    const ok = await shareBase64File(valid[0].filename, valid[0].b64Data, valid[0].mime, title, caption);
    return { shared: ok, method: isNativeCap() ? 'native' : 'web', count: ok ? 1 : 0 };
  }

  // Tier 0: Direct Java FileProvider ACTION_SEND_MULTIPLE + ClipData (100% genuine multi-image album on WhatsApp!)
  if (isNativeCap() && valid.length <= 25) {
    const jb = getNativeShareBridge();
    if (jb?.writeShareImage && jb?.shareCachedImages) {
      try {
        const savedNames: string[] = [];
        for (let i = 0; i < valid.length; i++) {
          const it = valid[i];
          const ext = it.mime.includes('jpeg') || it.mime.includes('jpg') ? 'jpg' : 'png';
          const safePath = makeAsciiSafeCacheName(it.filename, ext, i + 1);
          const nm = jb.writeShareImage(safePath, stripBase64Prefix(it.b64Data));
          if (nm) savedNames.push(nm);
        }
        if (savedNames.length > 0) {
          const ok = jb.shareCachedImages(JSON.stringify(savedNames), title || 'تقارير مدرسة التوحيد', caption || '');
          if (ok) return { shared: true, method: 'native', count: savedNames.length };
        }
      } catch (_) {}
    }
  }

  // Tier 1: Native Android Multi-File Share (ACTION_SEND_MULTIPLE)
  // Android Binder & WhatsApp safely support up to 25 images per share intent; >25 bundles cleanly into HD ZIP!
  if (isNativeCap() && valid.length <= 25) {
    try {
      const uris: string[] = [];
      for (let i = 0; i < valid.length; i++) {
        const it = valid[i];
        const safePath = makeAsciiSafeCacheName(it.filename, it.mime.includes('pdf') ? 'pdf' : 'png', i + 1);
        const written = await Filesystem.writeFile({
          path: safePath,
          data: stripBase64Prefix(it.b64Data),
          directory: Directory.Cache
        });
        const uri = written?.uri || (await Filesystem.getUri({ path: safePath, directory: Directory.Cache })).uri;
        if (uri) uris.push(uri);
      }
      if (uris.length > 0) {
        await Share.share({
          title: title || 'بطاقات وتقارير مدرسة التوحيد',
          text: caption || '',
          files: uris,
          dialogTitle: 'مشاركة ' + uris.length + ' بطاقات دفعة واحدة'
        });
        return { shared: true, method: 'native', count: uris.length };
      }
    } catch (err) {
      if (String(err).toLowerCase().includes('cancel')) {
        return { shared: false, method: 'none', count: 0 };
      }
    }
  }

  // Tier 2: Web Multi-File Share API
  try {
    const files = valid.map((it) => new File([base64ToUint8Safe(it.b64Data) as BlobPart], it.filename, { type: it.mime }));
    if (typeof navigator !== 'undefined' && typeof navigator.canShare === 'function' && typeof navigator.share === 'function') {
      if (navigator.canShare({ files })) {
        await navigator.share({ title, text: caption, files });
        return { shared: true, method: 'web', count: files.length };
      }
    }
  } catch (err) {
    if (String(err).toLowerCase().includes('cancel')) {
      return { shared: false, method: 'none', count: 0 };
    }
  }

  // Tier 3: Guaranteed HD ZIP Bundle Download
  try {
    const zipEntries = valid.map((it, idx) => ({
      name: String(idx + 1).padStart(2, '0') + '_' + it.filename.replace(/[\\/:*?"<>|]+/g, '_'),
      bytes: base64ToUint8Safe(it.b64Data)
    }));
    const zipBytes = buildZipUint8(zipEntries);
    triggerBlobDownload(new Blob([zipBytes as BlobPart], { type: 'application/zip' }), zipFallbackName);
    toast('✅ تم تجميع ' + valid.length + ' بطاقة عالية الدقة في ملف ZIP جاهز للمشاركة!', 'ok');
    return { shared: true, method: 'zip', count: valid.length };
  } catch (_) {
    toast('❌ تعذّر تجهيز حزمة الصور للمشاركة.', 'err');
    return { shared: false, method: 'none', count: 0 };
  }
}

export function bindAndroidBackButton(onBack: () => void): void {
  try {
    if (isNativeCap()) {
      void CapApp.addListener('backButton', onBack);
    }
  } catch (_) {}
}

export function exitAndroidApp(): void {
  try {
    if (isNativeCap()) void CapApp.exitApp();
  } catch (_) {}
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

/**
 * Auto-cleans temporary Android share cache files (tawhid_share_*) older than 24h
 * so the device storage stays lean across heavy batch sharing sessions.
 */
export async function purgeOldShareCacheFiles(): Promise<number> {
  if (!isNativeCap()) return 0;
  try {
    const jb = getNativeShareBridge();
    if (jb?.purgeOldShareCache) return Number(jb.purgeOldShareCache()) || 0;
  } catch (_) {}
  let removed = 0;
  try {
    const dir = await Filesystem.readdir({ path: '', directory: Directory.Cache });
    const now = Date.now();
    const maxAgeMs = 24 * 60 * 60 * 1000;
    for (const f of dir.files || []) {
      const info = f as unknown as { name?: string; mtime?: number };
      const name = String(info?.name || '');
      if (!name.startsWith('tawhid_share_')) continue;
      const mtime = typeof info?.mtime === 'number' ? info.mtime : 0;
      if (mtime > 0 && now - mtime < maxAgeMs) continue;
      await Filesystem.deleteFile({ path: name, directory: Directory.Cache }).catch(() => {});
      removed++;
    }
  } catch (_) {}
  return removed;
}

/**
 * ZERO-CRASH STREAMING BATCH SHARE (v92.0):
 * Renders ONE card at a time, writes it immediately to Android Directory.Cache,
 * discards Base64 bytes from JS RAM immediately, pauses for WebView GC,
 * and opens ONE native ACTION_SEND_MULTIPLE share sheet with lightweight file:// URIs!
 * Eliminates OutOfMemoryError / LMK crashes on Android when sharing 2..25 cards!
 */
export async function streamBatchShareCards(
  totalCount: number,
  renderAtIndex: (idx: number) => Promise<{ filename: string; b64Data: string; mime: string } | null>,
  opts: {
    title: string;
    caption: string;
    zipFallbackName?: string;
    forceZip?: boolean;
    onProgress?: (done: number, total: number) => void;
  }
): Promise<{ shared: boolean; method: 'native' | 'web' | 'zip' | 'none'; count: number }> {
  const n = Math.max(0, Math.floor(totalCount));
  if (n === 0) {
    toast('⚠️ لا توجد بطاقات جاهزة للمشاركة.', 'warn');
    return { shared: false, method: 'none', count: 0 };
  }

  // Tier 0: Direct Java FileProvider Streaming Share (writes 1 image at a time -> 0 RAM buildup -> 100% genuine WhatsApp album!)
  if (isNativeCap() && !opts.forceZip && n <= 25) {
    const jb = getNativeShareBridge();
    if (jb?.writeShareImage && jb?.shareCachedImages) {
      const savedNames: string[] = [];
      try {
        for (let i = 0; i < n; i++) {
          if (opts.onProgress) opts.onProgress(i + 1, n);
          const item = await renderAtIndex(i);
          if (!item) continue;
          const clean = stripBase64Prefix(item.b64Data);
          if (clean.length < 20) continue;
          const ext = item.mime.includes('jpeg') || item.mime.includes('jpg') ? 'jpg' : 'png';
          const safePath = makeAsciiSafeCacheName(item.filename, ext, i + 1);
          const savedName = jb.writeShareImage(safePath, clean);
          if (savedName) savedNames.push(savedName);
          await new Promise((r) => setTimeout(r, 35));
        }
        if (savedNames.length > 0) {
          const ok = jb.shareCachedImages(JSON.stringify(savedNames), opts.title || 'تقارير مدرسة التوحيد', opts.caption || '');
          if (ok) return { shared: true, method: 'native', count: savedNames.length };
        }
      } catch (_) {}
    }
  }

  // Native Android Streaming Path (<= 25 files -> zero RAM accumulation!)
  if (isNativeCap() && !opts.forceZip && n <= 25) {
    const uris: string[] = [];
    try {
      for (let i = 0; i < n; i++) {
        if (opts.onProgress) opts.onProgress(i + 1, n);
        const item = await renderAtIndex(i);
        if (!item) continue;
        const clean = stripBase64Prefix(item.b64Data);
        if (clean.length < 20) continue;
        const ext = item.mime.includes('jpeg') || item.mime.includes('jpg') ? 'jpg' : (item.mime.includes('pdf') ? 'pdf' : 'png');
        const safePath = makeAsciiSafeCacheName(item.filename, ext, i + 1);
        const written = await Filesystem.writeFile({
          path: safePath,
          data: clean,
          directory: Directory.Cache
        });
        const uri = written?.uri || (await Filesystem.getUri({ path: safePath, directory: Directory.Cache })).uri;
        if (uri) uris.push(uri);
        // Yield to WebView GC so previous Canvas & Base64 memory is reclaimed immediately!
        await new Promise((r) => setTimeout(r, 35));
      }
      if (!uris.length) {
        toast('⚠️ لم تتولّد بطاقات صالحة للمشاركة.', 'warn');
        return { shared: false, method: 'none', count: 0 };
      }
      await Share.share({
        title: opts.title || 'تقارير وبطاقات مدرسة التوحيد',
        text: opts.caption || '',
        files: uris,
        dialogTitle: uris.length === 1 ? 'مشاركة البطاقة' : ('مشاركة ' + uris.length + ' بطاقات دفعة واحدة')
      });
      return { shared: true, method: 'native', count: uris.length };
    } catch (err) {
      if (String(err).toLowerCase().includes('cancel')) {
        return { shared: false, method: 'none', count: 0 };
      }
      toast('⚠️ تعذّر فتح نافذة المشاركة الجماعية — جارٍ الحفظ كملف ZIP مضغوط...', 'warn');
    }
  }

  // Web / Desktop / >25 / ZIP Fallback Path (collects compact JPEG bytes)
  try {
    const items: BatchShareFileItem[] = [];
    for (let i = 0; i < n; i++) {
      if (opts.onProgress) opts.onProgress(i + 1, n);
      const item = await renderAtIndex(i);
      if (item && stripBase64Prefix(item.b64Data).length > 20) {
        items.push({ filename: item.filename, b64Data: item.b64Data, mime: item.mime });
      }
      await new Promise((r) => setTimeout(r, 16));
    }
    if (!items.length) {
      toast('⚠️ لا توجد بطاقات جاهزة.', 'warn');
      return { shared: false, method: 'none', count: 0 };
    }
    if (opts.forceZip) {
      const zipEntries = items.map((it, idx) => ({
        name: String(idx + 1).padStart(2, '0') + '_' + it.filename.replace(/[\\/:*?"<>|]+/g, '_'),
        bytes: base64ToUint8Safe(it.b64Data)
      }));
      const zipBytes = buildZipUint8(zipEntries);
      triggerBlobDownload(new Blob([zipBytes as BlobPart], { type: 'application/zip' }), opts.zipFallbackName || 'Tawhid_Reports_HD.zip');
      toast('✅ تم حفظ ' + items.length + ' بطاقة عالية الدقة في ملف ZIP!', 'ok');
      return { shared: true, method: 'zip', count: items.length };
    }
    return await shareMultipleBase64Files(items, opts.title, opts.caption, opts.zipFallbackName || 'Tawhid_Reports_HD.zip');
  } catch (_) {
    toast('❌ تعذّر إكمال المشاركة الجماعية — جرّب عدداً أقل أو تنزيل ZIP.', 'err');
    return { shared: false, method: 'none', count: 0 };
  }
}
