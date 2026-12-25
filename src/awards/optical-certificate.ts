import { appState, $, esc } from '../core/state';
import { buildQrMatrix } from '../core/crypto-qr';
import { captureDomNodeCrisp } from '../core/safe-capture';
import type { AwardArchId, StudentResult } from '../core/types';
import {
  drawCertificateCanvas,
  drawJourneyCanvas,
  drawPodiumCanvas,
  formatDualDate
} from './certificate-engine';
import { ensureFontsLoaded } from '../studio/renderer';
import { buildHonorCard100x100Html, type AwardMascotId } from './award-studio-100';
import {
  buildAdobeFluidWavesBgSvg,
  buildCurvedRibbonSvg
} from './disney-adobe-art';

function buildQrSvg(text: string, size = 82): string {
  try {
    const mat = buildQrMatrix(text);
    const N = mat.length;
    const cell = (size - 12) / N;
    let rects = '';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (mat[r][c]) {
          rects +=
            '<rect x="' + (6 + c * cell).toFixed(2) +
            '" y="' + (6 + r * cell).toFixed(2) +
            '" width="' + (cell + 0.15).toFixed(2) +
            '" height="' + (cell + 0.15).toFixed(2) +
            '" fill="#0F172A"/>';
        }
      }
    }
    return (
      '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size +
      '" style="border-radius:18px;background:#FFFFFF;display:block;box-shadow:0 8px 20px rgba(0,0,0,0.16);padding:2px;">' +
      rects + '</svg>'
    );
  } catch (_) {
    return '';
  }
}

function buildSchoolSealSvg(schoolName: string, goldCol: string): string {
  return (
    '<svg width="86" height="86" viewBox="0 0 100 100" style="display:block;">' +
    '<circle cx="50" cy="50" r="45" fill="rgba(255,255,255,0.1)" stroke="' + goldCol + '" stroke-width="2.4" stroke-dasharray="6 4"/>' +
    '<circle cx="50" cy="50" r="36" fill="rgba(245,196,81,0.16)" stroke="' + goldCol + '" stroke-width="2"/>' +
    '<path d="M50 24 C38 28, 34 32, 34 45 C34 58, 41 67, 50 71 C59 67, 66 58, 66 45 C66 32, 62 28, 50 24 Z" fill="none" stroke="' + goldCol + '" stroke-width="2.8" stroke-linejoin="round"/>' +
    '<path d="M43 49 l5 5 10-11" fill="none" stroke="' + goldCol + '" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<title>' + esc(schoolName) + '</title></svg>'
  );
}

function buildLaurelStarsSvg(pct: number, goldCol: string, dimCol: string): string {
  const count = pct >= 95 ? 5 : pct >= 85 ? 4 : pct >= 70 ? 3 : pct >= 55 ? 2 : 1;
  let stars = '';
  for (let i = 0; i < 5; i++) {
    const x = 44 + i * 44;
    const active = i < count;
    const scale = i === 2 ? 1.28 : i === 1 || i === 3 ? 1.1 : 0.96;
    const y = i === 2 ? 20 : i === 1 || i === 3 ? 25 : 30;
    stars +=
      '<g transform="translate(' + x + ',' + y + ') scale(' + scale + ')">' +
      '<polygon points="0,-13 3.8,-4.5 13,-4.5 5.6,1.2 8.4,10 0,4.8 -8.4,10 -5.6,1.2 -13,-4.5 -3.8,-4.5" ' +
      'fill="' + (active ? goldCol : dimCol) + '"/></g>';
  }
  return '<svg width="264" height="52" viewBox="0 0 264 52" style="display:block;margin:0 auto 10px;">' + stars + '</svg>';
}

export function buildOpticalCertificateHtml(
  mode: 'single' | 'group' | 'journey',
  target: unknown,
  arch: AwardArchId,
  ratioStr: string,
  pageIdx = 0,
  editable = true
): { html: string; W: number; H: number; totalPages: number } {
  const isLandscape = mode === 'single' && (arch === 'harvard_a4_landscape' || arch === 'cert_emerald_diploma');
  const is45 = !isLandscape && ratioStr === '4:5';
  const W = isLandscape ? 1500 : 1080;
  const H = isLandscape ? 1060 : is45 ? 1350 : 1080;
  const ce = editable ? ' contenteditable="true" spellcheck="false"' : '';
  const dynAcc = appState.customBrandAccent || '#F5C451';
  const dynPri = appState.customBrandPrimary || '#38BDF8';
  const signHtml = appState.settings.signatureDataUrl
    ? '<img src="' + appState.settings.signatureDataUrl + '" style="height:48px;width:auto;display:block;margin-bottom:4px;" alt=""/>'
    : '';

  // === GROUP 3D CELEBRATION PODIUM HONOR ROLL ===
  if (mode === 'group') {
    const gt = target as { title: string; list: StudentResult[] };
    const rows = gt.list || [];
    const pageSz = 8;
    const totalPages = Math.max(1, Math.ceil(rows.length / pageSz));
    const startIdx = pageIdx * pageSz;
    const showPodium = pageIdx === 0 && rows.length >= 3;
    const remRows = showPodium ? rows.slice(3, 8) : rows.slice(startIdx, startIdx + pageSz);

    const podiumHtml = showPodium
      ? '<div style="display:grid;grid-template-columns:1fr 1.2fr 1fr;gap:22px;align-items:end;margin:18px 0 24px;">' +
        [
          { r: rows[1], rank: '2', h: 170, col: '#E2E8F0', crown: '', bg: 'linear-gradient(180deg,rgba(226,232,240,0.28),rgba(15,23,42,0.62))' },
          { r: rows[0], rank: '1', h: 235, col: dynAcc, crown: '<div style="font-size:38px;line-height:1;margin-bottom:4px;">👑</div>', bg: 'linear-gradient(180deg,rgba(245,196,81,0.42),rgba(15,23,42,0.65))' },
          { r: rows[2], rank: '3', h: 148, col: '#FB923C', crown: '', bg: 'linear-gradient(180deg,rgba(251,146,60,0.28),rgba(15,23,42,0.62))' }
        ]
          .map(
            (c) =>
              '<div style="text-align:center;">' +
              c.crown +
              '<div style="width:68px;height:68px;margin:0 auto 10px;border-radius:50%;background:' + c.col +
              ';color:#060B16;font-size:30px;font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:0 14px 30px rgba(0,0,0,0.42);">' +
              c.rank + '</div>' +
              '<div style="font-size:23px;font-weight:900;color:' + (c.rank === '1' ? '#FDE68A' : '#FFFFFF') +
              ';margin-bottom:10px;">' + esc(c.r.studentName) + '</div>' +
              '<div style="height:' + c.h + 'px;border-radius:36px 36px 18px 18px;background:' + c.bg +
              ';border:2.5px solid ' + c.col + ';display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 18px 40px rgba(0,0,0,0.35);">' +
              '<div style="font-size:48px;font-weight:900;color:#FFFFFF;">' + c.r.percentage + '%</div>' +
              '<div style="font-size:19px;font-weight:700;color:#CBD5E1;">' + c.r.score + '/' + c.r.totalPoints + '</div>' +
              '</div></div>'
          )
          .join('') +
        '</div>'
      : '';

    const listHtml = remRows
      .map((r, i) => {
        const rk = showPodium ? i + 4 : startIdx + i + 1;
        return (
          '<div style="display:flex;justify-content:space-between;align-items:center;padding:15px 26px;border-radius:999px;background:rgba(255,255,255,0.08);border:1.5px solid rgba(255,255,255,0.14);margin-bottom:10px;font-size:22px;font-weight:800;">' +
          '<span>' + rk + '.  ' + esc(r.studentName) + '</span>' +
          '<span style="color:#FDE68A;font-weight:900;">' + r.percentage + '%</span></div>'
        );
      })
      .join('');

    const html =
      '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,sans-serif;background:radial-gradient(circle at 50% 8%,#1E3A8A 0%,#091326 52%,#040812 100%);color:#FFFFFF;padding:44px 54px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">' +
      (appState.awardBgDataUrl ? '<img src="' + appState.awardBgDataUrl + '" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.26;"/>' : '') +
      buildAdobeFluidWavesBgSvg(W, H, '#38BDF8', dynAcc, '#A855F7') +
      '<div style="position:relative;z-index:2;text-align:center;">' +
      buildCurvedRibbonSvg(appState.settings.schoolName + ' • لوحة الشرف المعتمدة', '#B45309', '#F5C451', '#0F172A', 660) +
      '<h1 class="ab-editable"' + ce + ' style="margin:6px 0 0;font-size:44px;font-weight:900;">' + esc(gt.title) + '</h1>' +
      podiumHtml + listHtml + '</div>' +
      '<div style="position:relative;z-index:2;display:flex;justify-content:space-between;align-items:flex-end;border-top:1.5px solid rgba(245,196,81,0.32);padding-top:14px;">' +
      '<span style="color:#CBD5E1;font-size:19px;font-weight:700;">' + esc(formatDualDate()) + '</span>' +
      '<div style="text-align:left;">' + signHtml + '<span style="color:#F5C451;font-size:28px;font-weight:900;font-family:Amiri,Cairo,serif;">' + esc(appState.settings.signature) + '</span></div>' +
      '</div></div>';
    return { html, W, H, totalPages };
  }

  // === STUDENT VISUAL JOURNEY ===
  if (mode === 'journey') {
    const jt = target as { studentName: string; history: StudentResult[] };
    const hist = jt.history || [];
    const pts = hist.map((h, i) => {
      const x = 90 + (hist.length > 1 ? (i * 760) / (hist.length - 1) : 380);
      const y = 390 - ((Number(h.percentage) || 0) / 100) * 320;
      return { x, y, pct: h.percentage, title: h.examTitle };
    });
    const poly = pts.map((p) => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ');
    const svgChart =
      '<svg viewBox="0 0 940 440" style="width:100%;height:auto;background:rgba(255,255,255,0.06);border-radius:36px;border:1.5px solid rgba(255,255,255,0.16);">' +
      '<polyline fill="none" stroke="' + dynPri + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" points="' + poly + '"/>' +
      pts
        .map(
          (p) =>
            '<circle cx="' + p.x + '" cy="' + p.y + '" r="15" fill="' + dynAcc + '" stroke="#060B16" stroke-width="4"/>' +
            '<text x="' + p.x + '" y="' + (p.y - 24) + '" text-anchor="middle" fill="#FFFFFF" font-size="24" font-weight="900">' + p.pct + '%</text>'
        )
        .join('') +
      '</svg>';

    const html =
      '<div id="aw-artboard-root" style="position:relative;width:1080px;height:1080px;direction:rtl;font-family:Cairo,sans-serif;background:linear-gradient(155deg,#09152E 0%,#050A16 100%);color:#FFFFFF;padding:50px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">' +
      buildAdobeFluidWavesBgSvg(1080, 1080, '#38BDF8', '#A855F7', '#F5C451') +
      '<div style="position:relative;z-index:2;text-align:center;">' +
      buildCurvedRibbonSvg(appState.settings.schoolName + ' • مسار التطور', '#0284C7', '#38BDF8', '#FFFFFF', 620) +
      '<h1 style="margin:12px 0 24px;font-size:52px;font-weight:900;color:#FDE68A;">' + esc(jt.studentName) + '</h1>' + svgChart + '</div>' +
      '<div style="position:relative;z-index:2;display:flex;justify-content:space-between;align-items:flex-end;border-top:1.5px solid rgba(255,255,255,0.16);padding-top:16px;">' +
      '<span style="color:#CBD5E1;font-size:19px;">' + esc(formatDualDate()) + '</span>' +
      '<div>' + signHtml + '<span style="color:#F5C451;font-size:28px;font-weight:900;">' + esc(appState.settings.signature) + '</span></div>' +
      '</div></div>';
    return { html, W: 1080, H: 1080, totalPages: 1 };
  }

  // === SINGLE EXAM-RESULT HONOR CARD (v84.0 GROUND-UP UNIFIED ENGINE — ZERO LEGACY CONFLICTS!) ===
  const r = target as StudentResult;
  const pct = Math.max(0, Math.min(100, Math.round(Number(r.percentage) || 0)));
  const customNote = $<HTMLInputElement>('aw-note')?.value || '';
  const customTitleIn = ((document.getElementById('aw-custom-title') as HTMLInputElement | null)?.value || '').trim();
  const customSubIn = ((document.getElementById('aw-custom-sub') as HTMLInputElement | null)?.value || '').trim();
  const qrSvg = appState.settings.showQrVerifyOnCert
    ? buildQrSvg('TW27|' + (r.submissionId || 'CERT') + '|' + pct + '%|' + (r.examId || 'EX'), 80)
    : '';

  const designId = appState.awardDesignId && appState.awardDesignId.startsWith('aw_')
    ? appState.awardDesignId
    : 'aw_001';

  const out100 = buildHonorCard100x100Html({
    result: r,
    designId,
    paletteId: appState.awardPaletteId || 'emerald_andalus',
    mascotId: (appState.awardMascotId || 'auto') as AwardMascotId,
    aiMascotDataUrl: appState.awardAiMascotDataUrl || appState.awardBgDataUrl || '',
    ratio: ratioStr,
    font: appState.awardFont || 'Cairo',
    fontScale: appState.awardFontScale || 1,
    signMode: appState.awardSignMode || 'school',
    visibility: appState.awardVisibility,
    customTitle: customTitleIn,
    customSub: customSubIn,
    customNote,
    customSubject: ($<HTMLInputElement>('aw-subject')?.value || '').trim(),
    customGrade: ((document.getElementById('aw-grade') as HTMLInputElement | null)?.value || '').trim(),
    customDate: ((document.getElementById('aw-date') as HTMLInputElement | null)?.value || '').trim(),
    customSchool: ((document.getElementById('aw-school-ov') as HTMLInputElement | null)?.value || '').trim(),
    customTeacher: ((document.getElementById('aw-teacher-ov') as HTMLInputElement | null)?.value || '').trim(),
    hideScore: appState.awardHideScore,
    qrSvg,
    dateStr: formatDualDate(),
    editable
  });
  return { html: out100.html, W: out100.W, H: out100.H, totalPages: 1 };
}

let activeCertResizeObserver: ResizeObserver | null = null;

export function disconnectCertObserver(): void {
  if (activeCertResizeObserver) {
    try { activeCertResizeObserver.disconnect(); } catch (_) {}
    activeCertResizeObserver = null;
  }
}

export function mountLiveCertificate(
  mode: 'single' | 'group' | 'journey',
  target: unknown,
  arch: AwardArchId,
  ratioStr: string,
  pageIdx = 0
): { totalPages: number } {
  const host = $('aw-artboard-host');
  if (!host) return { totalPages: 1 };
  disconnectCertObserver();

  if (mode === 'single') {
    const r = target as StudentResult;
    const pct = Math.max(0, Math.min(100, Math.round(Number(r?.percentage) || 0)));
    const mark = (r?.score ?? 0) + ' / ' + (r?.totalPoints ?? 10);
    if (appState.awardFullArtDataUrl) {
      host.style.height = 'auto';
      host.innerHTML =
        '<img id="aw-artboard-root" class="ap-stage-img" src="' + appState.awardFullArtDataUrl + '" alt="' + esc(r?.studentName || 'بطاقة تكريم') + '" />';
    } else {
      host.style.height = 'auto';
      host.innerHTML =
        '<div id="aw-artboard-root" class="ap-empty-hero">' +
          '<div class="ap-empty-ico">🏆</div>' +
          '<div class="ap-empty-ttl">' + esc(r?.studentName || 'طالب متميز') + ' — <bdi dir="ltr">' + esc(mark) + ' (' + pct + '%)</bdi></div>' +
          '<div class="ap-empty-sub">اختر أحد الـ 10 أساليب الفنية بالأسفل ثم اضغط <b>«✨ توليد بطاقة التكريم المصوّرة»</b> لتوليد بطاقة فنية كاملة بالرسوم والخط العربي، أو انسخ الأمر لـ Gemini وأدرج الصورة هنا.</div>' +
        '</div>';
    }
    return { totalPages: 1 };
  }

  const { html, W, H, totalPages } = buildOpticalCertificateHtml(mode, target, arch, ratioStr, pageIdx, true);
  host.innerHTML = html;
  const root = $('aw-artboard-root');
  if (root) {
    const fit = () => {
      const availW = Math.max(240, host.clientWidth || 320);
      const sc = availW / W;
      root.style.position = 'absolute';
      root.style.top = '0';
      root.style.right = '0';
      root.style.transformOrigin = 'top right';
      root.style.transform = 'scale(' + sc.toFixed(5) + ')';
      host.style.height = Math.round(H * sc) + 'px';
    };
    fit();
    requestAnimationFrame(fit);
    if (typeof ResizeObserver !== 'undefined') {
      activeCertResizeObserver = new ResizeObserver(() => fit());
      activeCertResizeObserver.observe(host);
    }
  }
  return { totalPages };
}

export async function captureOpticalCertificate(
  mode: 'single' | 'group' | 'journey',
  target: unknown,
  arch: AwardArchId,
  ratioStr: string,
  pageIdx = 0,
  mime: 'image/png' | 'image/jpeg' = 'image/png',
  pixelRatio = 2
): Promise<{ dataUrl: string; W: number; H: number }> {
  await ensureFontsLoaded();
  const { html, W, H } = buildOpticalCertificateHtml(mode, target, arch, ratioStr, pageIdx, false);
  document.querySelectorAll('.tawhid-cap-sandbox').forEach((n) => n.remove());
  const sandbox = document.createElement('div');
  sandbox.className = 'tawhid-cap-sandbox';
  sandbox.style.cssText = 'position:fixed;left:-99999px;top:0;width:' + W + 'px;height:' + H + 'px;overflow:hidden;pointer-events:none;z-index:-1;';
  sandbox.innerHTML = html;
  document.body.appendChild(sandbox);
  const node = sandbox.firstElementChild as HTMLElement | null;
  try {
    if (!node) throw new Error('Missing cert node');
    return await captureDomNodeCrisp(node, W, H, pixelRatio, mime);
  } catch (_) {
    const safePr = Math.min(pixelRatio, 3);
    if (mode === 'group') {
      const gt = target as { title: string; list: StudentResult[] };
      return drawPodiumCanvas(gt.title, gt.list, pageIdx, ratioStr, safePr, mime);
    }
    if (mode === 'journey') {
      const jt = target as { studentName: string; history: StudentResult[] };
      return drawJourneyCanvas(jt.studentName, jt.history, safePr, mime);
    }
    return drawCertificateCanvas(target as StudentResult, arch, ratioStr, safePr, mime);
  } finally {
    sandbox.remove();
  }
}
