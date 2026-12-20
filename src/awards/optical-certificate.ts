import { toPng, toJpeg } from 'html-to-image';
import { appState, $, esc } from '../core/state';
import { buildQrMatrix } from '../core/crypto-qr';
import type { AwardArchId, StudentResult } from '../core/types';
import { calibratedPedagogicalPraise, drawCertificateCanvas, drawJourneyCanvas, drawPodiumCanvas, formatDualDate } from './certificate-engine';
import { ensureFontsLoaded } from '../studio/renderer';

function buildQrSvg(text: string, size = 86): string {
  try {
    const mat = buildQrMatrix(text), N = mat.length;
    const cell = (size - 12) / N;
    let rects = '';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (mat[r][c]) {
          rects += '<rect x="' + (6 + c * cell).toFixed(2) + '" y="' + (6 + r * cell).toFixed(2) + '" width="' + (cell + 0.15).toFixed(2) + '" height="' + (cell + 0.15).toFixed(2) + '" fill="#060B16"/>';
        }
      }
    }
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" style="border-radius:10px;background:#FFFFFF;display:block;">' + rects + '</svg>';
  } catch (_) {
    return '';
  }
}

function buildSchoolSealSvg(schoolName: string, goldCol: string): string {
  return (
    '<svg width="92" height="92" viewBox="0 0 100 100" style="display:block;">' +
    '<circle cx="50" cy="50" r="46" fill="none" stroke="' + goldCol + '" stroke-width="2.5" stroke-dasharray="4 3"/>' +
    '<circle cx="50" cy="50" r="38" fill="rgba(245,196,81,0.12)" stroke="' + goldCol + '" stroke-width="1.8"/>' +
    '<path d="M50 25L34 32v14c0 12 7 21 16 24 9-3 16-12 16-24V32L50 25z" fill="none" stroke="' + goldCol + '" stroke-width="2.4"/>' +
    '<path d="M43 49l5 5 10-11" fill="none" stroke="' + goldCol + '" stroke-width="3" stroke-linecap="round"/>' +
    '<title>' + esc(schoolName) + '</title></svg>'
  );
}

export function buildOpticalCertificateHtml(
  mode: 'single' | 'group' | 'journey',
  target: unknown,
  arch: AwardArchId,
  ratioStr: string,
  pageIdx = 0,
  editable = true
): { html: string; W: number; H: number; totalPages: number } {
  const isLandscape = mode === 'single' && arch === 'harvard_a4_landscape';
  const is45 = !isLandscape && ratioStr === '4:5';
  const W = isLandscape ? 1500 : 1080;
  const H = isLandscape ? 1060 : (is45 ? 1350 : 1080);
  const ce = editable ? ' contenteditable="true" spellcheck="false"' : '';
  const dynAcc = appState.customBrandAccent || '#F5C451';
  const dynPri = appState.customBrandPrimary || '#38BDF8';
  const signHtml = appState.settings.signatureDataUrl
    ? '<img src="' + appState.settings.signatureDataUrl + '" style="height:46px;width:auto;display:block;margin-bottom:4px;" alt=""/>'
    : '';

  // === GROUP 3D PODIUM HONOR ROLL ===
  if (mode === 'group') {
    const gt = target as { title: string; list: StudentResult[] };
    const rows = gt.list || [];
    const pageSz = 8, totalPages = Math.max(1, Math.ceil(rows.length / pageSz));
    const startIdx = pageIdx * pageSz;
    const showPodium = pageIdx === 0 && rows.length >= 3;
    const remRows = showPodium ? rows.slice(3, 8) : rows.slice(startIdx, startIdx + pageSz);

    const podiumHtml = showPodium
      ? '<div style="display:grid;grid-template-columns:1fr 1.15fr 1fr;gap:18px;align-items:end;margin:16px 0 22px;">' +
        [
          { r: rows[1], rank: '2', h: 170, col: '#CBD5E1', bg: 'rgba(203,213,225,0.16)' },
          { r: rows[0], rank: '1', h: 220, col: dynAcc,    bg: 'rgba(245,196,81,0.26)' },
          { r: rows[2], rank: '3', h: 145, col: '#FB923C', bg: 'rgba(251,146,60,0.18)' }
        ].map((c) =>
          '<div style="text-align:center;">' +
          '<div style="width:62px;height:62px;margin:0 auto 10px;border-radius:50%;background:' + c.col + ';color:#060B16;font-size:28px;font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:0 10px 24px rgba(0,0,0,0.4);">' + c.rank + '</div>' +
          '<div style="font-size:22px;font-weight:900;color:' + (c.rank === '1' ? '#FDE68A' : '#FFFFFF') + ';margin-bottom:10px;">' + esc(c.r.studentName) + '</div>' +
          '<div style="height:' + c.h + 'px;border-radius:22px 22px 12px 12px;background:' + c.bg + ';border:2px solid ' + c.col + ';display:flex;flex-direction:column;align-items:center;justify-content:center;">' +
          '<div style="font-size:44px;font-weight:900;color:#FFFFFF;">' + c.r.percentage + '%</div>' +
          '<div style="font-size:18px;font-weight:700;color:#CBD5E1;">' + c.r.score + '/' + c.r.totalPoints + '</div>' +
          '</div></div>'
        ).join('') + '</div>'
      : '';

    const listHtml = remRows.map((r, i) => {
      const rk = showPodium ? (i + 4) : (startIdx + i + 1);
      return '<div style="display:flex;justify-content:space-between;align-items:center;padding:14px 22px;border-radius:16px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.14);margin-bottom:10px;font-size:22px;font-weight:800;">' +
        '<span>' + rk + '.  ' + esc(r.studentName) + '</span><span style="color:#FDE68A;font-weight:900;">' + r.percentage + '%</span></div>';
    }).join('');

    const html =
      '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,sans-serif;background:radial-gradient(circle at 50% 14%,#1A366A 0%,#091326 52%,#040812 100%);color:#FFFFFF;padding:42px 52px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">' +
      (appState.awardBgDataUrl ? '<img src="' + appState.awardBgDataUrl + '" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.28;"/>' : '') +
      '<div style="position:relative;z-index:2;text-align:center;">' +
      '<div style="color:#FDE68A;font-size:20px;font-weight:800;margin-bottom:6px;">' + esc(appState.settings.schoolName) + ' • منصة الشرف المعتمدة</div>' +
      '<h1 class="ab-editable"' + ce + ' style="margin:0;font-size:42px;font-weight:900;">' + esc(gt.title) + '</h1>' +
      podiumHtml + listHtml + '</div>' +
      '<div style="position:relative;z-index:2;display:flex;justify-content:space-between;align-items:flex-end;border-top:1px solid rgba(245,196,81,0.35);padding-top:14px;">' +
      '<span style="color:#94A3B8;font-size:18px;font-weight:700;">' + esc(formatDualDate()) + '</span>' +
      '<div style="text-align:left;">' + signHtml + '<span style="color:#F5C451;font-size:26px;font-weight:900;">' + esc(appState.settings.signature) + '</span></div>' +
      '</div></div>';
    return { html, W, H, totalPages };
  }

  // === STUDENT VISUAL JOURNEY ===
  if (mode === 'journey') {
    const jt = target as { studentName: string; history: StudentResult[] };
    const hist = jt.history || [];
    const pts = hist.map((h, i) => {
      const x = 90 + (hist.length > 1 ? (i * 760 / (hist.length - 1)) : 380);
      const y = 390 - ((Number(h.percentage) || 0) / 100) * 320;
      return { x, y, pct: h.percentage, title: h.examTitle };
    });
    const poly = pts.map((p) => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ');
    const svgChart =
      '<svg viewBox="0 0 940 440" style="width:100%;height:auto;background:rgba(255,255,255,0.04);border-radius:24px;border:1px solid rgba(255,255,255,0.14);">' +
      '<polyline fill="none" stroke="' + dynPri + '" stroke-width="6" points="' + poly + '"/>' +
      pts.map((p) => '<circle cx="' + p.x + '" cy="' + p.y + '" r="13" fill="' + dynAcc + '"/><text x="' + p.x + '" y="' + (p.y - 22) + '" text-anchor="middle" fill="#FFFFFF" font-size="22" font-weight="900">' + p.pct + '%</text>').join('') +
      '</svg>';

    const html =
      '<div id="aw-artboard-root" style="position:relative;width:1080px;height:1080px;direction:rtl;font-family:Cairo,sans-serif;background:linear-gradient(155deg,#09152E 0%,#050A16 100%);color:#FFFFFF;padding:52px;display:flex;flex-direction:column;justify-content:space-between;">' +
      '<div style="text-align:center;"><div style="color:#F5C451;font-size:24px;font-weight:900;">' + esc(appState.settings.schoolName) + ' • مسار تطور الطالب</div>' +
      '<h1 style="margin:8px 0 24px;font-size:48px;font-weight:900;">' + esc(jt.studentName) + '</h1>' + svgChart + '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-end;">' +
      '<span style="color:#94A3B8;font-size:18px;">' + esc(formatDualDate()) + '</span>' +
      '<div>' + signHtml + '<span style="color:#F5C451;font-size:26px;font-weight:900;">' + esc(appState.settings.signature) + '</span></div>' +
      '</div></div>';
    return { html, W: 1080, H: 1080, totalPages: 1 };
  }

  // === SINGLE MUSEUM-GRADE CERTIFICATE / SKILL BADGE ===
  const r = target as StudentResult;
  const pct = Math.max(0, Math.min(100, Number(r.percentage) || 0));
  const customNote = ($<HTMLInputElement>('aw-note')?.value) || '';
  const praise = calibratedPedagogicalPraise(pct, customNote);
  const isIvory = arch === 'harvard_diploma' || isLandscape;
  const isSprout = arch === 'sprout_garden';
  const isSkill = arch === 'skill_badge';
  const isLight = (isIvory || isSprout) && !appState.awardBgDataUrl;

  const bgCss = isIvory
    ? 'radial-gradient(circle at 50% 25%,#FFFDF8 0%,#F5EFE2 62%,#E6DBC6 100%)'
    : (isSprout
      ? 'linear-gradient(145deg,#ECFDF5 0%,#FEF9C3 55%,#E0F2FE 100%)'
      : (arch === 'titanium_medallion'
        ? 'radial-gradient(circle at 50% 30%,#232A3E 0%,#0B0F19 60%,#04060A 100%)'
        : (isSkill
          ? 'radial-gradient(circle at 50% 20%,#2B1A5A 0%,#100B26 58%,#060411 100%)'
          : 'radial-gradient(circle at 50% 15%,#163670 0%,#081226 55%,#040812 100%)')));

  const txtCol = isLight ? (isIvory ? '#5C0E1B' : '#064E3B') : '#FFFFFF';
  const subCol = isLight ? '#5A4A3E' : '#CBD5E1';
  const goldCol = isLight ? '#9B6E18' : dynAcc;
  const ringDash = 2 * Math.PI * 76;
  const ringOff = ringDash * (1 - pct / 100);

  const qrSvg = appState.settings.showQrVerifyOnCert
    ? buildQrSvg('TW27|' + (r.submissionId || 'CERT') + '|' + pct + '%|' + (r.examId || 'EX'), 84)
    : '';
  const sealSvg = buildSchoolSealSvg(appState.settings.schoolName, goldCol);

  const badgeTitle = isSkill
    ? (appState.awardSkillBadge || 'وسام التميّز المهاري')
    : (isLandscape ? 'شهادة تفوّق وامتياز رسمية معتمدة للطباعة (A4)' : 'شهادة تفوّق وامتياز أكاديمي معتمدة • ٢٠٢٧');

  const html =
    '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,sans-serif;background:' + bgCss + ';color:' + txtCol + ';padding:' + (isLandscape ? '42px 68px' : '46px 52px') + ';display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">' +
    (appState.awardBgDataUrl ? '<img src="' + appState.awardBgDataUrl + '" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.42;"/>' : '') +
    '<div style="position:absolute;inset:20px;border:' + (isIvory ? '4px' : '2.5px') + ' solid ' + (isIvory && isLight ? '#5C0E1B' : goldCol) + ';border-radius:28px;pointer-events:none;"></div>' +
    '<div style="position:absolute;inset:32px;border:1.2px solid ' + goldCol + ';opacity:0.42;border-radius:20px;pointer-events:none;"></div>' +

    // Header
    '<div style="position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;">' +
    (appState.settings.schoolLogoDataUrl ? '<img src="' + appState.settings.schoolLogoDataUrl + '" style="width:74px;height:74px;border-radius:16px;object-fit:cover;"/>' : sealSvg) +
    '<div style="text-align:center;flex:1;">' +
    '<div style="font-size:38px;font-weight:900;font-family:Amiri,Cairo,serif;">' + esc(appState.settings.schoolName) + '</div>' +
    '<div class="ab-editable"' + ce + ' style="font-size:19px;font-weight:800;color:' + goldCol + ';margin-top:2px;">' + esc(badgeTitle) + '</div>' +
    '</div>' +
    '<div style="width:84px;display:flex;justify-content:flex-end;">' + qrSvg + '</div>' +
    '</div>' +

    // Sculpted Center Plaque
    '<div style="position:relative;z-index:2;margin:16px 0;padding:' + (isLandscape ? '26px 44px' : '34px 36px') + ';border-radius:30px;background:' + (isLight ? 'rgba(255,255,255,0.85)' : 'rgba(13,24,48,0.74)') + ';border:2px solid ' + goldCol + ';text-align:center;box-shadow:0 22px 48px rgba(0,0,0,0.22);">' +
    '<div style="position:relative;width:168px;height:168px;margin:0 auto 16px;">' +
    '<svg width="168" height="168" viewBox="0 0 180 180" style="transform:rotate(-90deg);">' +
    '<circle cx="90" cy="90" r="76" fill="none" stroke="rgba(148,163,184,0.22)" stroke-width="11"/>' +
    '<circle cx="90" cy="90" r="76" fill="none" stroke="' + (arch === 'crystal_slab' ? dynPri : goldCol) + '" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + ringDash.toFixed(1) + '" stroke-dashoffset="' + ringOff.toFixed(1) + '"/>' +
    '</svg>' +
    '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:' + (appState.awardHideScore ? '26px' : '42px') + ';font-weight:900;">' + (appState.awardHideScore ? esc(r.gradeLabel || 'متميّز') : (pct + '%')) + '</div>' +
    '</div>' +
    '<div style="font-size:20px;font-weight:700;color:' + subCol + ';margin-bottom:6px;">تُمنح بكل فخر واعتزاز إلى الطالب المتفوّق:</div>' +
    '<h2 class="ab-editable"' + ce + ' style="margin:0 0 10px;font-size:54px;font-weight:900;color:' + (isLight ? (isIvory ? '#5C0E1B' : '#064E3B') : '#FDE68A') + ';line-height:1.18;">' + esc(r.studentName) + '</h2>' +
    '<div class="ab-editable"' + ce + ' style="font-size:25px;font-weight:800;margin-bottom:14px;">' + esc(r.examTitle) + '</div>' +
    '<div style="display:inline-block;padding:9px 26px;border-radius:999px;background:' + (isLight ? 'rgba(184,134,40,0.14)' : 'rgba(255,255,255,0.09)') + ';font-size:21px;font-weight:800;margin-bottom:16px;">' +
    (appState.awardHideScore ? '' : ('الدرجة: ' + r.score + '/' + r.totalPoints + '  •  ')) + esc(r.gradeLabel || '') + '</div>' +
    '<p class="ab-editable"' + ce + ' style="margin:0 auto;max-width:780px;font-size:23px;font-weight:700;color:' + subCol + ';line-height:1.55;">' + esc(praise) + '</p>' +
    '</div>' +

    // Footer
    '<div style="position:relative;z-index:2;display:flex;align-items:flex-end;justify-content:space-between;padding:0 12px;">' +
    '<div style="font-size:18px;font-weight:700;color:' + subCol + ';">' + esc(formatDualDate()) + '</div>' +
    '<div style="text-align:left;">' + signHtml + '<div style="font-size:28px;font-weight:900;color:' + (isIvory && isLight ? '#5C0E1B' : goldCol) + ';font-family:Amiri,Cairo,serif;">' + esc(appState.settings.signature) + '</div></div>' +
    '</div></div>';

  return { html, W, H, totalPages: 1 };
}

export function mountLiveCertificate(
  mode: 'single' | 'group' | 'journey',
  target: unknown,
  arch: AwardArchId,
  ratioStr: string,
  pageIdx = 0
): { totalPages: number } {
  const host = $('aw-artboard-host');
  const { html, W, H, totalPages } = buildOpticalCertificateHtml(mode, target, arch, ratioStr, pageIdx, true);
  if (!host) return { totalPages };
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
  const sandbox = document.createElement('div');
  sandbox.style.cssText = 'position:fixed;left:-99999px;top:0;width:' + W + 'px;height:' + H + 'px;overflow:hidden;pointer-events:none;z-index:-1;';
  sandbox.innerHTML = html;
  document.body.appendChild(sandbox);
  const node = sandbox.firstElementChild as HTMLElement | null;
  try {
    if (!node) throw new Error('Missing cert node');
    const opts = { width: W, height: H, pixelRatio, quality: 0.96, cacheBust: false };
    const dataUrl = mime === 'image/jpeg' ? await toJpeg(node, opts) : await toPng(node, opts);
    if (!dataUrl || dataUrl.length < 2000) throw new Error('Empty cert');
    return { dataUrl, W: Math.round(W * pixelRatio), H: Math.round(H * pixelRatio) };
  } catch (_) {
    if (mode === 'group') {
      const gt = target as { title: string; list: StudentResult[] };
      return drawPodiumCanvas(gt.title, gt.list, pageIdx, ratioStr, pixelRatio, mime);
    }
    if (mode === 'journey') {
      const jt = target as { studentName: string; history: StudentResult[] };
      return drawJourneyCanvas(jt.studentName, jt.history, pixelRatio, mime);
    }
    return drawCertificateCanvas(target as StudentResult, arch, ratioStr, pixelRatio, mime);
  } finally {
    sandbox.remove();
  }
}
