import { toPng, toJpeg } from 'html-to-image';

let cachedMaxSafeSide: number | null = null;

export function isMobileWebView(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile|wv/i.test(navigator.userAgent || '');
}

/**
 * Probes real GPU MAX_TEXTURE_SIZE and enforces a safe ceiling so Android Chromium WebView
 * NEVER overflows Skia GPU memory into static corruption.
 */
export function getDeviceSafeMaxSide(): number {
  if (cachedMaxSafeSide !== null) return cachedMaxSafeSide;
  let glMax = 4096;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
    if (gl && 'getParameter' in gl) {
      const wgl = gl as WebGLRenderingContext;
      const val = Number(wgl.getParameter(wgl.MAX_TEXTURE_SIZE));
      if (val >= 2048) glMax = val;
      try { wgl.getExtension('WEBGL_lose_context')?.loseContext(); } catch (_) {}
    }
    c.width = 0; c.height = 0;
  } catch (_) {}

  const mobileCap = Math.min(glMax - 256, 3600);
  const desktopCap = Math.min(glMax, 5760);
  cachedMaxSafeSide = isMobileWebView() ? Math.max(2160, mobileCap) : Math.max(3840, desktopCap);
  return cachedMaxSafeSide;
}

function raceTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, rej) => setTimeout(() => rej(new Error('Capture timeout')), ms))
  ]);
}

export function isDataUrlCorrupted(dataUrl: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (!dataUrl || dataUrl.length < 2500) {
      resolve(true);
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const sw = 180;
        const sh = Math.max(120, Math.round((img.height / Math.max(1, img.width)) * sw));
        const cv = document.createElement('canvas');
        cv.width = sw;
        cv.height = sh;
        const ctx = cv.getContext('2d', { willReadFrequently: true });
        if (!ctx) { cv.width = 0; cv.height = 0; resolve(false); return; }
        ctx.drawImage(img, 0, 0, sw, sh);
        const d = ctx.getImageData(0, 0, sw, sh).data;
        cv.width = 0; cv.height = 0;

        let visiblePx = 0;
        let staticJumps = 0;
        let totalPairs = 0;

        for (let y = 8; y < sh - 8; y += 2) {
          for (let x = 4; x < sw - 5; x++) {
            const idx = (y * sw + x) * 4;
            const nIdx = idx + 4;
            if (d[idx + 3] > 20) visiblePx++;
            const r1 = d[idx], g1 = d[idx + 1], b1 = d[idx + 2];
            const r2 = d[nIdx], g2 = d[nIdx + 1], b2 = d[nIdx + 2];
            const lum1 = 0.299 * r1 + 0.587 * g1 + 0.114 * b1;
            const lum2 = 0.299 * r2 + 0.587 * g2 + 0.114 * b2;
            const sat1 = Math.max(r1, g1, b1) - Math.min(r1, g1, b1);
            const sat2 = Math.max(r2, g2, b2) - Math.min(r2, g2, b2);
            if (Math.abs(lum1 - lum2) > 105 && sat1 < 35 && sat2 < 35) {
              staticJumps++;
            }
            totalPairs++;
          }
        }

        if (visiblePx < totalPairs * 0.1) {
          resolve(true);
          return;
        }
        const noiseRatio = totalPairs ? staticJumps / totalPairs : 0;
        resolve(noiseRatio > 0.26);
      } catch (_) {
        resolve(false);
      }
    };
    img.onerror = () => resolve(true);
    img.src = dataUrl;
  });
}

let captureMutex: Promise<unknown> = Promise.resolve();

export function captureDomNodeCrisp(
  node: HTMLElement,
  W: number,
  H: number,
  requestedRatio: number,
  mime: 'image/png' | 'image/jpeg' = 'image/png'
): Promise<{ dataUrl: string; W: number; H: number }> {
  const run = captureMutex.catch(() => {}).then(() => captureDomNodeCrispInternal(node, W, H, requestedRatio, mime));
  captureMutex = run;
  return run;
}

/**
 * RTL-Safe High-DPI Vector Capture (v83.0 Root Fix):
 * Uses native html-to-image `pixelRatio` with `width: W, height: H, transform: 'none'`
 * instead of CSS transform-origin scaling, eliminating RTL horizontal clipping/offset on Android WebView.
 */
async function captureDomNodeCrispInternal(
  node: HTMLElement,
  W: number,
  H: number,
  requestedRatio: number,
  mime: 'image/png' | 'image/jpeg' = 'image/png'
): Promise<{ dataUrl: string; W: number; H: number }> {
  const safeMaxSide = getDeviceSafeMaxSide();
  const longest = Math.max(1, W, H);
  const hwMaxRatio = Math.max(1.5, safeMaxSide / longest);
  const effectiveMax = Math.min(requestedRatio, hwMaxRatio);

  const rawSteps = [effectiveMax, 3.0, 2.5, 2.0, 1.5].filter((v) => v <= effectiveMax + 0.01);
  const ladder = Array.from(new Set(rawSteps.map((v) => Number(v.toFixed(3))))).sort((a, b) => b - a);
  const attemptMs = requestedRatio <= 1.8 ? 5500 : 14000;

  for (const pr of ladder) {
    try {
      const outW = Math.round(W * pr);
      const outH = Math.round(H * pr);
      if (outW * outH > 32_000_000) continue;

      const opts = {
        width: W,
        height: H,
        canvasWidth: outW,
        canvasHeight: outH,
        pixelRatio: pr,
        quality: 0.98,
        cacheBust: false,
        preferredFontFormat: 'woff2' as const,
        skipFonts: requestedRatio <= 1.6,
        style: {
          position: 'static',
          left: '0',
          top: '0',
          right: 'auto',
          margin: '0',
          width: W + 'px',
          height: H + 'px',
          direction: 'rtl',
          transform: 'none'
        }
      };

      const dataUrl = await raceTimeout(
        mime === 'image/jpeg' ? toJpeg(node, opts) : toPng(node, opts),
        attemptMs
      );

      if (dataUrl && dataUrl.length > 2500) {
        const corrupted = await isDataUrlCorrupted(dataUrl);
        if (!corrupted) {
          return { dataUrl, W: outW, H: outH };
        }
      }
    } catch (_) {
      continue;
    }
  }

  throw new Error('CRISP_CAPTURE_FAILED');
}
