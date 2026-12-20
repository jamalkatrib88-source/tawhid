import { appState, saveSettingsOnly, $ } from '../core/state';
import { toast } from '../core/native-bridge';

export function initSignaturePad(canvasId = 'sig-canvas'): void {
  const cv = $<HTMLCanvasElement>(canvasId);
  if (!cv) return;
  const ctx = cv.getContext('2d');
  if (!ctx) return;

  let drawing = false;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0B1F3A';

  const getPos = (ev: PointerEvent) => {
    const r = cv.getBoundingClientRect();
    return { x: ((ev.clientX - r.left) / r.width) * cv.width, y: ((ev.clientY - r.top) / r.height) * cv.height };
  };

  cv.addEventListener('pointerdown', (e) => {
    drawing = true;
    const p = getPos(e);
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const p = getPos(e);
    ctx.lineTo(p.x, p.y); ctx.stroke();
  });
  const stop = () => { drawing = false; };
  cv.addEventListener('pointerup', stop);
  cv.addEventListener('pointercancel', stop);
}

export function clearSignaturePad(canvasId = 'sig-canvas'): void {
  const cv = $<HTMLCanvasElement>(canvasId);
  const ctx = cv?.getContext('2d');
  if (cv && ctx) ctx.clearRect(0, 0, cv.width, cv.height);
}

export function saveSignatureFromPad(canvasId = 'sig-canvas'): void {
  const cv = $<HTMLCanvasElement>(canvasId);
  if (!cv) return;
  const dataUrl = cv.toDataURL('image/png');
  appState.settings.signatureDataUrl = dataUrl;
  saveSettingsOnly();
  const im = new Image();
  im.onload = () => { appState.cachedSigImg = im; };
  im.src = dataUrl;
  toast('تم حفظ توقيعك الخطّي الحقيقي — سيظهر على الشهادات والبوستات!');
}

export function clearSavedSignature(): void {
  appState.settings.signatureDataUrl = '';
  appState.cachedSigImg = null;
  saveSettingsOnly();
  clearSignaturePad();
  toast('تم حذف التوقيع الخطي المحفوظ.');
}
