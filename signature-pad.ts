import { appState, saveSettingsOnly, $ } from '../core/state';
import { toast } from '../core/native-bridge';

export function initSignaturePad(canvasId = 'sig-canvas'): void {
  const cv = $<HTMLCanvasElement>(canvasId);
  if (!cv || cv.dataset.bound === '1') return;
  const ctx = cv.getContext('2d');
  if (!ctx) return;

  cv.dataset.bound = '1';
  cv.style.touchAction = 'none';

  let drawing = false;
  let lastX = 0;
  let lastY = 0;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0B1F3A';

  const getPos = (ev: PointerEvent) => {
    const r = cv.getBoundingClientRect();
    return {
      x: ((ev.clientX - r.left) / Math.max(1, r.width)) * cv.width,
      y: ((ev.clientY - r.top) / Math.max(1, r.height)) * cv.height
    };
  };

  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    drawing = true;
    const p = getPos(e);
    lastX = p.x;
    lastY = p.y;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  });

  cv.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    e.preventDefault();
    const p = getPos(e);
    const midX = (lastX + p.x) / 2;
    const midY = (lastY + p.y) / 2;
    ctx.quadraticCurveTo(lastX, lastY, midX, midY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(midX, midY);
    lastX = p.x;
    lastY = p.y;
  });

  const stop = (e: PointerEvent) => {
    if (!drawing) return;
    drawing = false;
    try {
      if (cv.hasPointerCapture(e.pointerId)) cv.releasePointerCapture(e.pointerId);
    } catch (_) {}
  };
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
