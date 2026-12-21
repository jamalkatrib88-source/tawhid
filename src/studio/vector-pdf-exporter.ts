import { appState, $, esc } from '../core/state';
import { triggerBlobDownload, toast } from '../core/native-bridge';
import { buildArtboardHtml } from './optical-dom-engine';
import { buildOpticalCertificateHtml } from '../awards/optical-certificate';
import artboardCssRaw from '../styles/artboard.css?raw';

function buildStandaloneVectorDocument(
  docTitle: string,
  pagesHtml: string[],
  pageW: number,
  pageH: number
): string {
  const isLandscape = pageW > pageH;
  const orientation = isLandscape ? 'landscape' : 'portrait';
  // Scale the logical artboard cleanly to fit an A4 printable viewport without clipping
  const mmW = isLandscape ? 285 : 198;
  const mmH = isLandscape ? 198 : 285;
  const pxTargetW = Math.round(mmW * 3.7795);
  const pxTargetH = Math.round(mmH * 3.7795);
  const scale = Math.min(pxTargetW / pageW, pxTargetH / pageH);

  const sheets = pagesHtml
    .map(
      (inner, idx) =>
        '<section class="vec-sheet" aria-label="صفحة ' +
        (idx + 1) +
        '"><div class="vec-frame" style="width:' +
        Math.round(pageW * scale) +
        'px;height:' +
        Math.round(pageH * scale) +
        'px;"><div class="vec-scale" style="width:' +
        pageW +
        'px;height:' +
        pageH +
        'px;transform:scale(' +
        scale.toFixed(5) +
        ');">' +
        inner +
        '</div></div></section>'
    )
    .join('');

  return (
    '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8" />' +
    '<title>' + esc(docTitle) + ' — طباعة متجهة (Vector PDF)</title>' +
    '<link rel="preconnect" href="https://fonts.googleapis.com" />' +
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />' +
    '<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@700&family=Cairo:wght@600;700;800;900&family=IBM+Plex+Sans+Arabic:wght@600;700&family=Reem+Kufi:wght@700&family=Tajawal:wght@700;800;900&display=swap" rel="stylesheet" />' +
    '<style>' +
    artboardCssRaw +
    '\n@page { size: A4 ' + orientation + '; margin: 6mm; }\n' +
    'html, body { margin: 0; padding: 0; background: #0B1220; font-family: Cairo, sans-serif; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }\n' +
    '.vec-bar { position: sticky; top: 0; z-index: 50; display: flex; align-items: center; justify-content: center; gap: 10px; padding: 12px; background: #0F172A; border-bottom: 1px solid #334155; color: #F8FAFC; }\n' +
    '.vec-btn { padding: 10px 22px; border: none; border-radius: 10px; background: #10B981; color: #FFFFFF; font-family: inherit; font-size: 14px; font-weight: 900; cursor: pointer; }\n' +
    '.vec-sheet { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 18px; page-break-after: always; break-after: page; }\n' +
    '.vec-sheet:last-child { page-break-after: auto; break-after: auto; }\n' +
    '.vec-frame { position: relative; overflow: hidden; border-radius: 14px; box-shadow: 0 24px 60px rgba(0,0,0,0.45); }\n' +
    '.vec-scale { position: absolute; top: 0; right: 0; transform-origin: top right; }\n' +
    '.vec-scale .ab-root { position: relative !important; transform: none !important; }\n' +
    '@media print { .vec-bar { display: none !important; } html, body { background: #FFFFFF !important; } .vec-sheet { min-height: auto; padding: 0; } .vec-frame { box-shadow: none !important; border-radius: 0 !important; } }\n' +
    '</style></head><body>' +
    '<div class="vec-bar"><button class="vec-btn" onclick="window.print()">🖨️ حفظ كملف PDF متجه (دقة طباعة لا نهائية ∞)</button><span style="font-size:13px;opacity:0.85;">نصوص ورسوم SVG حقيقية 100% بلا بكسل</span></div>' +
    sheets +
    '</body></html>'
  );
}

export function exportVectorPosterPrintPdf(allSlides: boolean): void {
  if (!appState.studioSlides.length) {
    toast('أنشئ بوستراً أولاً للتصدير المتجه.');
    return;
  }
  const idxs = allSlides ? appState.studioSlides.map((_, i) => i) : [appState.studioSlideIdx];
  const pages: string[] = [];
  let W = 1080;
  let H = 1350;
  idxs.forEach((idx) => {
    const out = buildArtboardHtml(idx, false);
    W = out.W;
    H = out.H;
    pages.push(out.html);
  });

  const title = ($<HTMLInputElement>('st-title')?.value || 'بوستر_التوحيد').trim();
  const doc = buildStandaloneVectorDocument(title, pages, W, H);
  triggerBlobDownload(
    new Blob([doc], { type: 'text/html;charset=utf-8' }),
    'Vector_PDF_' + title.slice(0, 22).replace(/\s+/g, '_') + '.html'
  );
  toast('تم تصدير النسخة المتجهة الخفيفة (افتحها واضغط حفظ PDF بدقة لا نهائية ∞).');
}

export function exportVectorAwardPrintPdf(): void {
  if (!appState.awardTarget) {
    toast('افتح شهادة أو منصة شرف أولاً.');
    return;
  }
  const ratio = $<HTMLSelectElement>('aw-ratio')?.value || '1:1';
  const out = buildOpticalCertificateHtml(
    appState.awardMode,
    appState.awardTarget,
    appState.awardArch,
    ratio,
    appState.awardPage,
    false
  );
  const title = ($('aw-title')?.textContent || 'شهادة_تقدير').trim();
  const doc = buildStandaloneVectorDocument(title, [out.html], out.W, out.H);
  triggerBlobDownload(
    new Blob([doc], { type: 'text/html;charset=utf-8' }),
    'Vector_Cert_' + Date.now() + '.html'
  );
  toast('تم تصدير الشهادة المتجهة للطباعة (دقة لا نهائية وحجم خفيف جداً ∞).');
}
