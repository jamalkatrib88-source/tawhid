import { toPng, toJpeg } from 'html-to-image';
import { appState, $, esc, resolveGradeLabel } from '../core/state';
import { buildQrMatrix } from '../core/crypto-qr';
import type { AwardArchId, StudentResult } from '../core/types';
import {
  calibratedPedagogicalPraise,
  drawCertificateCanvas,
  drawJourneyCanvas,
  drawPodiumCanvas,
  formatDualDate
} from './certificate-engine';
import { ensureFontsLoaded } from '../studio/renderer';

function buildQrSvg(text: string, size = 86): string {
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
            '" fill="#060B16"/>';
        }
      }
    }
    return (
      '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size +
      '" style="border-radius:12px;background:#FFFFFF;display:block;box-shadow:0 6px 18px rgba(0,0,0,0.18);">' +
      rects + '</svg>'
    );
  } catch (_) {
    return '';
  }
}

function buildSchoolSealSvg(schoolName: string, goldCol: string): string {
  return (
    '<svg width="92" height="92" viewBox="0 0 100 100" style="display:block;">' +
    '<circle cx="50" cy="50" r="46" fill="none" stroke="' + goldCol + '" stroke-width="2.2" stroke-dasharray="5 3"/>' +
    '<circle cx="50" cy="50" r="38" fill="rgba(245,196,81,0.14)" stroke="' + goldCol + '" stroke-width="2"/>' +
    '<path d="M50 24L34 31v15c0 12 7 21 16 24 9-3 16-12 16-24V31L50 24z" fill="none" stroke="' + goldCol + '" stroke-width="2.5"/>' +
    '<path d="M43 49l5 5 10-11" fill="none" stroke="' + goldCol + '" stroke-width="3" stroke-linecap="round"/>' +
    '<title>' + esc(schoolName) + '</title></svg>'
  );
}

function buildLaurelStarsSvg(pct: number, goldCol: string, dimCol: string): string {
  const count = pct >= 95 ? 5 : pct >= 85 ? 4 : pct >= 70 ? 3 : pct >= 55 ? 2 : 1;
  let stars = '';
  for (let i = 0; i < 5; i++) {
    const x = 44 + i * 44;
    const active = i < count;
    const scale = i === 2 ? 1.18 : 1;
    stars +=
      '<g transform="translate(' + x + ',24) scale(' + scale + ')">' +
      '<polygon points="0,-13 3.8,-4.5 13,-4.5 5.6,1.2 8.4,10 0,4.8 -8.4,10 -5.6,1.2 -13,-4.5 -3.8,-4.5" ' +
      'fill="' + (active ? goldCol : dimCol) + '"/></g>';
  }
  return '<svg width="264" height="48" viewBox="0 0 264 48" style="display:block;margin:0 auto 14px;">' + stars + '</svg>';
}

function buildCornerFlourishesSvg(W: number, H: number, strokeCol: string): string {
  return (
    '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
    '<path d="M46 96 L46 46 L96 46" fill="none" stroke="' + strokeCol + '" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M' + (W - 46) + ' 96 L' + (W - 46) + ' 46 L' + (W - 96) + ' 46" fill="none" stroke="' + strokeCol + '" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M46 ' + (H - 96) + ' L46 ' + (H - 46) + ' L96 ' + (H - 46) + '" fill="none" stroke="' + strokeCol + '" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M' + (W - 46) + ' ' + (H - 96) + ' L' + (W - 46) + ' ' + (H - 46) + ' L' + (W - 96) + ' ' + (H - 46) + '" fill="none" stroke="' + strokeCol + '" stroke-width="4" stroke-linecap="round"/>' +
    '</svg>'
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
  const H = isLandscape ? 1060 : is45 ? 1350 : 1080;
  const ce = editable ? ' contenteditable="true" spellcheck="false"' : '';
  const dynAcc = appState.customBrandAccent || '#F5C451';
  const dynPri = appState.customBrandPrimary || '#38BDF8';
  const signHtml = appState.settings.signatureDataUrl
    ? '<img src="' + appState.settings.signatureDataUrl + '" style="height:48px;width:auto;display:block;margin-bottom:4px;" alt=""/>'
    : '';

  // === GROUP 3D PODIUM HONOR ROLL ===
  if (mode === 'group') {
    const gt = target as { title: string; list: StudentResult[] };
    const rows = gt.list || [];
    const pageSz = 8;
    const totalPages = Math.max(1, Math.ceil(rows.length / pageSz));
    const startIdx = pageIdx * pageSz;
    const showPodium = pageIdx === 0 && rows.length >= 3;
    const remRows = showPodium ? rows.slice(3, 8) : rows.slice(startIdx, startIdx + pageSz);

    const podiumHtml = showPodium
      ? '<div style="display:grid;grid-template-columns:1fr 1.18fr 1fr;gap:20px;align-items:end;margin:20px 0 24px;">' +
        [
          { r: rows[1], rank: '2', h: 175, col: '#CBD5E1', bg: 'linear-gradient(180deg,rgba(203,213,225,0.22),rgba(15,23,42,0.5))' },
          { r: rows[0], rank: '1', h: 230, col: dynAcc, bg: 'linear-gradient(180deg,rgba(245,196,81,0.32),rgba(15,23,42,0.55))' },
          { r: rows[2], rank: '3', h: 150, col: '#FB923C', bg: 'linear-gradient(180deg,rgba(251,146,60,0.22),rgba(15,23,42,0.5))' }
        ]
          .map(
            (c) =>
              '<div style="text-align:center;">' +
              '<div style="width:64px;height:64px;margin:0 auto 10px;border-radius:50%;background:' + c.col +
              ';color:#060B16;font-size:28px;font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:0 12px 28px rgba(0,0,0,0.42);">' +
              c.rank + '</div>' +
              '<div style="font-size:22px;font-weight:900;color:' + (c.rank === '1' ? '#FDE68A' : '#FFFFFF') +
              ';margin-bottom:10px;">' + esc(c.r.studentName) + '</div>' +
              '<div style="height:' + c.h + 'px;border-radius:26px 26px 14px 14px;background:' + c.bg +
              ';border:2px solid ' + c.col + ';display:flex;flex-direction:column;align-items:center;justify-content:center;">' +
              '<div style="font-size:46px;font-weight:900;color:#FFFFFF;">' + c.r.percentage + '%</div>' +
              '<div style="font-size:18px;font-weight:700;color:#CBD5E1;">' + c.r.score + '/' + c.r.totalPoints + '</div>' +
              '</div></div>'
          )
          .join('') +
        '</div>'
      : '';

    const listHtml = remRows
      .map((r, i) => {
        const rk = showPodium ? i + 4 : startIdx + i + 1;
        return (
          '<div style="display:flex;justify-content:space-between;align-items:center;padding:15px 24px;border-radius:18px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);margin-bottom:10px;font-size:22px;font-weight:800;">' +
          '<span>' + rk + '.  ' + esc(r.studentName) + '</span>' +
          '<span style="color:#FDE68A;font-weight:900;">' + r.percentage + '%</span></div>'
        );
      })
      .join('');

    const html =
      '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,sans-serif;background:radial-gradient(circle at 50% 10%,#1C3B78 0%,#091326 52%,#040812 100%);color:#FFFFFF;padding:46px 56px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">' +
      (appState.awardBgDataUrl ? '<img src="' + appState.awardBgDataUrl + '" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.26;"/>' : '') +
      buildCornerFlourishesSvg(W, H, 'rgba(245,196,81,0.55)') +
      '<div style="position:relative;z-index:2;text-align:center;">' +
      '<div style="display:inline-block;padding:6px 20px;border-radius:999px;background:rgba(245,196,81,0.14);border:1px solid rgba(245,196,81,0.4);color:#FDE68A;font-size:18px;font-weight:800;margin-bottom:10px;">' +
      esc(appState.settings.schoolName) + ' • لوحة الشرف المعتمدة</div>' +
      '<h1 class="ab-editable"' + ce + ' style="margin:0;font-size:44px;font-weight:900;">' + esc(gt.title) + '</h1>' +
      podiumHtml + listHtml + '</div>' +
      '<div style="position:relative;z-index:2;display:flex;justify-content:space-between;align-items:flex-end;border-top:1px solid rgba(245,196,81,0.3);padding-top:16px;">' +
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
      const x = 90 + (hist.length > 1 ? (i * 760) / (hist.length - 1) : 380);
      const y = 390 - ((Number(h.percentage) || 0) / 100) * 320;
      return { x, y, pct: h.percentage, title: h.examTitle };
    });
    const poly = pts.map((p) => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ');
    const svgChart =
      '<svg viewBox="0 0 940 440" style="width:100%;height:auto;background:rgba(255,255,255,0.04);border-radius:26px;border:1px solid rgba(255,255,255,0.14);">' +
      '<polyline fill="none" stroke="' + dynPri + '" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" points="' + poly + '"/>' +
      pts
        .map(
          (p) =>
            '<circle cx="' + p.x + '" cy="' + p.y + '" r="14" fill="' + dynAcc + '" stroke="#060B16" stroke-width="4"/>' +
            '<text x="' + p.x + '" y="' + (p.y - 24) + '" text-anchor="middle" fill="#FFFFFF" font-size="22" font-weight="900">' + p.pct + '%</text>'
        )
        .join('') +
      '</svg>';

    const html =
      '<div id="aw-artboard-root" style="position:relative;width:1080px;height:1080px;direction:rtl;font-family:Cairo,sans-serif;background:linear-gradient(155deg,#09152E 0%,#050A16 100%);color:#FFFFFF;padding:52px;display:flex;flex-direction:column;justify-content:space-between;">' +
      '<div style="text-align:center;"><div style="color:#F5C451;font-size:22px;font-weight:900;">' + esc(appState.settings.schoolName) + ' • مسار التميّز والتطور</div>' +
      '<h1 style="margin:10px 0 26px;font-size:50px;font-weight:900;">' + esc(jt.studentName) + '</h1>' + svgChart + '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-end;border-top:1px solid rgba(255,255,255,0.14);padding-top:18px;">' +
      '<span style="color:#94A3B8;font-size:18px;">' + esc(formatDualDate()) + '</span>' +
      '<div>' + signHtml + '<span style="color:#F5C451;font-size:26px;font-weight:900;">' + esc(appState.settings.signature) + '</span></div>' +
      '</div></div>';
    return { html, W: 1080, H: 1080, totalPages: 1 };
  }

  // === SINGLE MUSEUM-GRADE CERTIFICATE / ENCOURAGEMENT CARD ===
  const r = target as StudentResult;
  const pct = Math.max(0, Math.min(100, Number(r.percentage) || 0));
  const customNote = $<HTMLInputElement>('aw-note')?.value || '';
  const praise = calibratedPedagogicalPraise(pct, customNote);
  const isIvory = arch === 'harvard_diploma' || isLandscape;
  const isSprout = arch === 'sprout_garden';
  const isSkill = arch === 'skill_badge';
  const isTitanium = arch === 'titanium_medallion';
  const isRoyalLaurel = arch === 'royal_laurel';
  const isNeonChamp = arch === 'neon_champion';
  const isNordic = arch === 'minimal_nordic';
  const isLight = (isIvory || isSprout || isNordic) && !appState.awardBgDataUrl;

  const bgCss = isIvory
    ? 'radial-gradient(circle at 50% 20%,#FFFDF9 0%,#F6EFE2 62%,#EBE0CC 100%)'
    : isNordic
      ? 'linear-gradient(180deg,#FFFFFF 0%,#F4F6FA 100%)'
      : isSprout
        ? 'linear-gradient(145deg,#FEFCE8 0%,#ECFDF5 48%,#E0F2FE 100%)'
        : isRoyalLaurel
          ? 'radial-gradient(circle at 50% 14%,#0D3B2E 0%,#062019 58%,#03100C 100%)'
          : isNeonChamp
            ? 'radial-gradient(circle at 50% 12%,#1E1B4B 0%,#0B0F29 52%,#040612 100%)'
            : isTitanium
              ? 'radial-gradient(circle at 50% 15%,#262C3D 0%,#0E121C 58%,#06080D 100%)'
              : isSkill
                ? 'radial-gradient(circle at 50% 14%,#2E1065 0%,#120A2A 55%,#070414 100%)'
                : 'radial-gradient(circle at 50% 12%,#143066 0%,#081326 55%,#040812 100%)';

  const txtCol = isLight ? (isNordic ? '#0F172A' : isIvory ? '#4A0E19' : '#065F46') : '#FFFFFF';
  const subCol = isLight ? '#57534E' : '#CBD5E1';
  const goldCol = isNordic ? '#0F172A' : isNeonChamp ? '#22D3EE' : isSprout ? '#D97706' : isLight ? '#9A6B16' : dynAcc;
  const accentRing = isNordic
    ? '#2563EB'
    : isNeonChamp
      ? '#22D3EE'
      : isRoyalLaurel
        ? '#F5C451'
        : isSprout
          ? '#10B981'
          : isSkill
            ? '#A855F7'
            : arch === 'crystal_slab'
              ? dynPri
              : goldCol;
  const cardBg = isLight
    ? isNordic
      ? '#FFFFFF'
      : isSprout
        ? 'rgba(255,255,255,0.92)'
        : 'rgba(255,255,255,0.86)'
    : isNeonChamp
      ? 'linear-gradient(155deg,rgba(34,211,238,0.12),rgba(168,85,247,0.08))'
      : 'linear-gradient(155deg,rgba(255,255,255,0.09),rgba(255,255,255,0.03))';
  const cardBorder = isNordic
    ? 'rgba(15,23,42,0.12)'
    : isNeonChamp
      ? 'rgba(34,211,238,0.5)'
      : isRoyalLaurel
        ? 'rgba(245,196,81,0.55)'
        : isSprout
          ? '#34D399'
          : isLight
            ? 'rgba(154,107,22,0.45)'
            : 'rgba(255,255,255,0.16)';

  const ringDash = 2 * Math.PI * 76;
  const ringOff = ringDash * (1 - pct / 100);
  const qrSvg = appState.settings.showQrVerifyOnCert
    ? buildQrSvg('TW27|' + (r.submissionId || 'CERT') + '|' + pct + '%|' + (r.examId || 'EX'), 84)
    : '';
  const sealSvg = buildSchoolSealSvg(appState.settings.schoolName, goldCol);

  const customTitleIn = ($<HTMLInputElement>('aw-custom-title')?.value || '').trim();
  const customSubIn = ($<HTMLInputElement>('aw-custom-sub')?.value || '').trim();
  const badgeTitle = customTitleIn || (
    isSkill
      ? appState.awardSkillBadge || 'وسام التميّز والإتقان المهاري'
      : isRoyalLaurel
        ? 'وسام إكليل الغار الملكي للتفوّق'
        : isNeonChamp
          ? 'بطاقة بطل التحدي الرقمي • 2027'
          : isNordic
            ? 'شهادة إتقان أكاديمي معتمدة'
            : isSprout
              ? 'وسام النجم المبدع • حديقة البراعم'
              : isLandscape
                ? 'شهادة تفوّق وامتياز رسمية معتمدة للطباعة (A4)'
                : 'شهادة تقدير وتفوّق أكاديمي معتمدة • ٢٠٢٧'
  );

  const decoBgSvg = isSprout
    ? '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
      '<circle cx="110" cy="120" r="140" fill="#FDE047" opacity="0.22"/>' +
      '<circle cx="' + (W - 95) + '" cy="' + (H - 130) + '" r="170" fill="#6EE7B7" opacity="0.24"/>' +
      '<circle cx="' + (W - 140) + '" cy="160" r="70" fill="#7DD3FC" opacity="0.22"/>' +
      '</svg>'
    : '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
      '<circle cx="' + (W / 2) + '" cy="290" r="320" fill="none" stroke="' + goldCol + '" stroke-opacity="0.08" stroke-width="2"/>' +
      '<circle cx="' + (W / 2) + '" cy="290" r="240" fill="none" stroke="' + goldCol + '" stroke-opacity="0.11" stroke-width="1.5" stroke-dasharray="6 6"/>' +
      '</svg>' + buildCornerFlourishesSvg(W, H, isIvory && isLight ? '#7A1220' : goldCol);

  const html =
    '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,sans-serif;background:' + bgCss + ';color:' + txtCol + ';padding:' + (isLandscape ? '44px 72px' : '50px 56px') + ';display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">' +
    (appState.awardBgDataUrl ? '<img src="' + appState.awardBgDataUrl + '" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.35;"/>' : '') +
    decoBgSvg +

    // Header
    '<div style="position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:16px;">' +
    (appState.settings.schoolLogoDataUrl
      ? '<img src="' + appState.settings.schoolLogoDataUrl + '" style="width:76px;height:76px;border-radius:18px;object-fit:cover;"/>'
      : sealSvg) +
    '<div style="text-align:center;flex:1;">' +
    '<div style="font-size:40px;font-weight:900;font-family:Amiri,Cairo,serif;letter-spacing:-0.4px;">' + esc(appState.settings.schoolName) + '</div>' +
    '<div class="ab-editable"' + ce + ' style="display:inline-block;margin-top:6px;padding:5px 20px;border-radius:999px;background:' +
    (isLight ? 'rgba(180,127,30,0.12)' : 'rgba(255,255,255,0.08)') + ';font-size:18px;font-weight:800;color:' + goldCol + ';">' +
    esc(badgeTitle) + '</div>' +
    '</div>' +
    '<div style="width:86px;display:flex;justify-content:flex-end;">' + qrSvg + '</div>' +
    '</div>' +

    // Center Achievement Plaque
    '<div style="position:relative;z-index:2;margin:14px 0;padding:' + (isLandscape ? '26px 46px' : '36px 40px') + ';border-radius:34px;background:' + cardBg + ';border:2px solid ' + cardBorder + ';text-align:center;box-shadow:0 24px 56px rgba(0,0,0,' + (isLight ? '0.09' : '0.35') + ');">' +
    '<div style="position:relative;width:172px;height:172px;margin:0 auto 14px;">' +
    '<svg width="172" height="172" viewBox="0 0 180 180" style="transform:rotate(-90deg);">' +
    '<circle cx="90" cy="90" r="76" fill="none" stroke="rgba(148,163,184,0.2)" stroke-width="11"/>' +
    '<circle cx="90" cy="90" r="76" fill="none" stroke="' + accentRing + '" stroke-width="13" stroke-linecap="round" stroke-dasharray="' + ringDash.toFixed(1) + '" stroke-dashoffset="' + ringOff.toFixed(1) + '"/>' +
    '</svg>' +
    '<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;">' +
    '<div style="font-size:' + (appState.awardHideScore ? '26px' : '44px') + ';font-weight:900;line-height:1;">' +
    (appState.awardHideScore ? esc(resolveGradeLabel(pct, r.gradeLabel)) : pct + '%') + '</div>' +
    (!appState.awardHideScore ? '<div style="font-size:15px;font-weight:800;color:' + goldCol + ';margin-top:4px;">' + esc(resolveGradeLabel(pct, r.gradeLabel)) + '</div>' : '') +
    '</div></div>' +
    buildLaurelStarsSvg(pct, goldCol, isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.14)') +
    '<div style="font-size:19px;font-weight:700;color:' + subCol + ';margin-bottom:6px;">' +
    (customSubIn || (isSprout ? 'تُمنح بكل محبة وفخر إلى بطلنا الرائع:' : 'تُمنح هذه الشهادة بكل فخر واعتزاز إلى الطالب المتفوّق:')) + '</div>' +
    '<h2 class="ab-editable"' + ce + ' style="margin:0 0 10px;font-size:54px;font-weight:900;color:' +
    (isLight ? (isIvory ? '#6B0F1A' : '#047857') : '#FDE68A') + ';line-height:1.18;">' + esc(r.studentName) + '</h2>' +
    '<div class="ab-editable"' + ce + ' style="font-size:24px;font-weight:800;margin-bottom:14px;">' + esc(r.examTitle) + '</div>' +
    '<div style="display:inline-flex;align-items:center;gap:12px;padding:9px 26px;border-radius:999px;background:' +
    (isLight ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.09)') + ';font-size:20px;font-weight:800;margin-bottom:16px;">' +
    (appState.awardHideScore ? '' : 'الدرجة: ' + r.score + ' / ' + r.totalPoints + '  •  ') + esc(resolveGradeLabel(pct, r.gradeLabel)) + '</div>' +
    '<p class="ab-editable"' + ce + ' style="margin:0 auto;max-width:780px;font-size:22px;font-weight:700;color:' + subCol + ';line-height:1.58;">' + esc(praise) + '</p>' +
    '</div>' +

    // Footer
    '<div style="position:relative;z-index:2;display:flex;align-items:flex-end;justify-content:space-between;padding:0 10px;">' +
    '<div style="font-size:18px;font-weight:700;color:' + subCol + ';">' + esc(formatDualDate()) + '</div>' +
    '<div style="text-align:left;">' + signHtml +
    '<div style="font-size:28px;font-weight:900;color:' + (isIvory && isLight ? '#6B0F1A' : goldCol) + ';font-family:Amiri,Cairo,serif;">' + esc(appState.settings.signature) + '</div>' +
    '</div></div></div>';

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
    const candidates = [pixelRatio, 4.5, 3.5, 2.5, 2].filter((v) => v <= pixelRatio + 0.001);
    const ladder = Array.from(new Set(candidates.length ? candidates : [pixelRatio])).sort((a, b) => b - a);
    const attemptMs = pixelRatio <= 2 ? 5500 : 14000;
    for (const pr of ladder) {
      try {
        const outW = Math.round(W * pr);
        const outH = Math.round(H * pr);
        if (outW * outH > 64_000_000) continue;
        const opts = {
          width: W,
          height: H,
          pixelRatio: pr,
          quality: 0.98,
          cacheBust: false,
          preferredFontFormat: 'woff2' as const,
          skipFonts: pixelRatio <= 1.8
        };
        const dataUrl = await Promise.race([
          mime === 'image/jpeg' ? toJpeg(node, opts) : toPng(node, opts),
          new Promise<string>((_, rej) => setTimeout(() => rej(new Error('Cert timeout')), attemptMs))
        ]);
        if (dataUrl && dataUrl.length > 2000) {
          return { dataUrl, W: outW, H: outH };
        }
      } catch (_) {
        continue;
      }
    }
    throw new Error('Empty cert');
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
