import { appState, $, esc, resolveGradeLabel } from '../core/state';
import { buildQrMatrix } from '../core/crypto-qr';
import { captureDomNodeCrisp } from '../core/safe-capture';
import type { AwardArchId, StudentResult } from '../core/types';
import {
  calibratedPedagogicalPraise,
  drawCertificateCanvas,
  drawJourneyCanvas,
  drawPodiumCanvas,
  formatDualDate
} from './certificate-engine';
import { ensureFontsLoaded } from '../studio/renderer';
import { buildHonorCard100x100Html, type AwardMascotId } from './award-studio-100';
import {
  buildAdobeFluidWavesBgSvg,
  buildCrystalShieldSvg,
  buildCurvedRibbonSvg,
  buildDisneyStorybookBgSvg,
  buildGoldenTrophySvg,
  buildHarvardOrganicBgSvg,
  buildLaurelMedallionSvg,
  buildNordicOrganicBgSvg,
  buildPixarSpaceBgSvg,
  buildRosetteBadgeSvg,
  buildRoyalArchBgSvg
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

  // === SINGLE AWARD & ENCOURAGEMENT CARD — 9 BESPOKE ORGANIC ARCHITECTURES ===
  const r = target as StudentResult;
  const rawScore = Number(r.score);
  const rawMax = Number(r.totalPoints);
  const hasExplicitPoints = Number.isFinite(rawMax) && rawMax > 0 && Number.isFinite(rawScore) && rawScore >= 0;
  const derivedPct = hasExplicitPoints ? Math.round((rawScore / rawMax) * 100) : (Number(r.percentage) || 0);
  const pct = Math.max(0, Math.min(100, Number.isFinite(Number(r.percentage)) && r.percentage >= 0 ? Math.round(Number(r.percentage)) : derivedPct));
  const customNote = $<HTMLInputElement>('aw-note')?.value || '';
  const praise = calibratedPedagogicalPraise(pct, customNote, r.studentName, r.levelId);
  const customTitleIn = ($<HTMLInputElement>('aw-custom-title')?.value || '').trim();
  const customSubIn = ($<HTMLInputElement>('aw-custom-sub')?.value || '').trim();
  const gradeTxt = resolveGradeLabel(pct, r.gradeLabel);
  const scoreMain = appState.awardHideScore ? gradeTxt : pct + '%';
  const scoreSub = appState.awardHideScore ? '' : gradeTxt;
  const markFrac = hasExplicitPoints ? (rawScore + ' / ' + rawMax) : (pct + '%');
  const scorePillTxt = appState.awardHideScore
    ? gradeTxt
    : 'العلامة: ' + markFrac + '  •  ' + gradeTxt;
  const scorePillHtml =
    '<div style="display:inline-flex;align-items:center;gap:10px;padding:10px 28px;border-radius:999px;background:linear-gradient(90deg,#B45309,#D97706);color:#FFFFFF;font-size:23px;font-weight:900;box-shadow:0 10px 22px rgba(180,83,9,0.28);margin:8px 0 14px;">' +
    (appState.awardHideScore
      ? '<span>⭐ ' + esc(gradeTxt) + '</span>'
      : '<span>العلامة: <bdi dir="ltr">' + esc(markFrac) + '</bdi></span><span>•</span><span><bdi dir="ltr">' + pct + '%</bdi></span><span>•</span><span>' + esc(gradeTxt) + '</span>') +
    '</div>';

  const qrSvg = appState.settings.showQrVerifyOnCert
    ? buildQrSvg('TW27|' + (r.submissionId || 'CERT') + '|' + pct + '%|' + (r.examId || 'EX'), 80)
    : '';

  // v81.0: 100-Design x 100-Palette x 16-Cartoon-Mascot Honor Card Studio Engine!
  if (appState.awardDesignId && appState.awardDesignId.startsWith('aw_')) {
    const out100 = buildHonorCard100x100Html({
      result: r,
      designId: appState.awardDesignId,
      paletteId: appState.awardPaletteId,
      mascotId: (appState.awardMascotId || 'auto') as AwardMascotId,
      aiMascotDataUrl: appState.awardAiMascotDataUrl || appState.awardBgDataUrl || '',
      ratio: ratioStr,
      customTitle: customTitleIn,
      customSub: customSubIn,
      customNote,
      customSubject: ($<HTMLInputElement>('aw-subject')?.value || '').trim(),
      customGrade: ($<HTMLInputElement>('aw-grade')?.value || '').trim(),
      customDate: ($<HTMLInputElement>('aw-date')?.value || '').trim(),
      customSchool: ($<HTMLInputElement>('aw-school-ov')?.value || '').trim(),
      customTeacher: ($<HTMLInputElement>('aw-teacher-ov')?.value || '').trim(),
      hideScore: appState.awardHideScore,
      qrSvg,
      dateStr: formatDualDate(),
      editable
    });
    return { html: out100.html, W: out100.W, H: out100.H, totalPages: 1 };
  }
  const bgPhoto = appState.awardBgDataUrl
    ? '<img src="' + appState.awardBgDataUrl + '" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.32;z-index:0;"/>'
    : '';
  const logoOrSeal = (col: string) =>
    appState.settings.schoolLogoDataUrl
      ? '<img src="' + appState.settings.schoolLogoDataUrl + '" style="width:76px;height:76px;border-radius:24px;object-fit:cover;box-shadow:0 8px 20px rgba(0,0,0,0.18);"/>'
      : buildSchoolSealSvg(appState.settings.schoolName, col);

  const footerBar = (dateCol: string, sigCol: string, borderCol: string) =>
    '<div style="position:relative;z-index:3;display:flex;align-items:flex-end;justify-content:space-between;padding:12px 16px 0;border-top:1.5px solid ' + borderCol + ';">' +
    '<div style="font-size:19px;font-weight:800;color:' + dateCol + ';">' + esc(formatDualDate()) + '</div>' +
    '<div style="text-align:left;">' + signHtml +
    '<div style="font-size:30px;font-weight:900;color:' + sigCol + ';font-family:Amiri,Cairo,serif;">' + esc(appState.settings.signature) + '</div>' +
    '</div></div>';

  // ------------------------------------------------------------------
  // 1. SPROUT GARDEN — DISNEY / PIXAR STORYBOOK MAGIC (بطاقة نتائج المرحلة التأسيسية)
  // ------------------------------------------------------------------
  if (arch === 'sprout_garden') {
    const titleStr = customTitleIn || 'وسام تفوّق الاختبار • المرحلة التأسيسية';
    const html =
      '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,sans-serif;background:#FEFCE8;color:#064E3B;padding:40px 52px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">' +
      bgPhoto +
      buildDisneyStorybookBgSvg(W, H) +
      '<div style="position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;">' +
      logoOrSeal('#D97706') +
      '<div style="flex:1;text-align:center;">' +
      '<div style="font-size:36px;font-weight:900;color:#065F46;font-family:Amiri,Cairo,serif;">' + esc(appState.settings.schoolName) + '</div>' +
      buildCurvedRibbonSvg(titleStr, '#EA580C', '#FACC15', '#FFFFFF', 560) +
      '</div><div style="width:82px;">' + qrSvg + '</div></div>' +

      // Cloud-like organic floating white centerpiece (NO sharp corners!)
      '<div style="position:relative;z-index:3;margin:8px auto;width:92%;padding:34px 42px;border-radius:64px 64px 72px 72px;background:rgba(255,255,255,0.95);border:4px solid #FDE047;box-shadow:0 24px 56px rgba(5,150,105,0.18);text-align:center;">' +
      buildGoldenTrophySvg(156) +
      buildLaurelStarsSvg(pct, '#F59E0B', '#E2E8F0') +
      '<div style="font-size:21px;font-weight:800;color:#047857;margin-bottom:4px;">' + esc(customSubIn || 'بكل محبة وفخر نُهدي هذا الوسام السحري لبطلنا الرائع:') + '</div>' +
      '<h2 class="ab-editable"' + ce + ' style="margin:0 0 10px;font-size:58px;font-weight:900;color:#065F46;line-height:1.15;">' + esc(r.studentName) + '</h2>' +
      '<div class="ab-editable"' + ce + ' style="font-size:25px;font-weight:800;color:#B45309;margin-bottom:14px;">' + esc(r.examTitle) + '</div>' +
      '<div style="display:inline-flex;align-items:center;gap:12px;padding:10px 30px;border-radius:999px;background:linear-gradient(90deg,#10B981,#059669);color:#FFFFFF;font-size:23px;font-weight:900;box-shadow:0 10px 22px rgba(16,185,129,0.3);margin-bottom:14px;">' +
      esc(scoreMain) + (appState.awardHideScore ? '' : '  •  ' + esc(scorePillTxt)) + '</div>' +
      '<p class="ab-editable"' + ce + ' style="margin:0 auto;max-width:740px;font-size:22px;font-weight:700;color:#334155;line-height:1.55;">' + esc(praise) + '</p>' +
      '</div>' +
      footerBar('#FFFFFF', '#FEF08A', 'rgba(255,255,255,0.35)') +
      '</div>';
    return { html, W, H, totalPages: 1 };
  }

  // ------------------------------------------------------------------
  // 2. ROYAL LAUREL — ANDALUSIAN ARCH & DOUBLE LAUREL CROWN
  // ------------------------------------------------------------------
  if (arch === 'royal_laurel') {
    const titleStr = customTitleIn || 'وسام إكليل الغار الملكي للتفوّق';
    const html =
      '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,sans-serif;background:radial-gradient(circle at 50% 15%,#0F4C3A 0%,#06261D 58%,#03120E 100%);color:#FFFFFF;padding:54px 62px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">' +
      bgPhoto +
      buildRoyalArchBgSvg(W, H, '#F5C451') +
      '<div style="position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;">' +
      logoOrSeal('#F5C451') +
      '<div style="flex:1;text-align:center;">' +
      '<div style="font-size:40px;font-weight:900;font-family:Amiri,Cairo,serif;color:#FEF3C7;">' + esc(appState.settings.schoolName) + '</div>' +
      '</div><div style="width:82px;">' + qrSvg + '</div></div>' +

      '<div style="position:relative;z-index:3;text-align:center;padding:8px 16px;">' +
      buildCurvedRibbonSvg(titleStr, '#92400E', '#F5C451', '#062019', 640) +
      '<div style="margin:6px 0;">' + buildLaurelMedallionSvg(scoreMain, scoreSub, '#F5C451', '#06261D') + '</div>' +
      '<div style="font-size:20px;font-weight:700;color:#A7F3D0;margin-bottom:6px;">' + esc(customSubIn || 'تُمنح هذه الشهادة الملكية بكل فخر واعتزاز إلى:') + '</div>' +
      '<h2 class="ab-editable"' + ce + ' style="margin:0 0 10px;font-size:60px;font-weight:900;font-family:Amiri,Cairo,serif;color:#FDE68A;line-height:1.15;">' + esc(r.studentName) + '</h2>' +
      '<div class="ab-editable"' + ce + ' style="display:inline-block;padding:8px 28px;border-radius:999px;background:rgba(245,196,81,0.14);border:1.5px solid rgba(245,196,81,0.48);font-size:23px;font-weight:800;color:#FFFFFF;margin-bottom:14px;">' +
      esc(r.examTitle) + '  •  ' + esc(scorePillTxt) + '</div>' +
      '<p class="ab-editable"' + ce + ' style="margin:0 auto;max-width:780px;font-size:22px;font-weight:700;color:#D1FAE5;line-height:1.58;">' + esc(praise) + '</p>' +
      '</div>' +
      footerBar('#A7F3D0', '#F5C451', 'rgba(245,196,81,0.34)') +
      '</div>';
    return { html, W, H, totalPages: 1 };
  }

  // ------------------------------------------------------------------
  // 3. NEON CHAMPION — ADOBE FLUID AURORA WAVES + 3D CRYSTAL SHIELD
  // ------------------------------------------------------------------
  if (arch === 'neon_champion') {
    const titleStr = customTitleIn || 'وسام بطل التحدي الرقمي • 2027';
    const html =
      '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,sans-serif;background:radial-gradient(circle at 20% 15%,#1E1B4B 0%,#0B0F29 55%,#040614 100%);color:#FFFFFF;padding:46px 54px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">' +
      bgPhoto +
      buildAdobeFluidWavesBgSvg(W, H, '#22D3EE', '#A855F7', '#EC4899') +
      '<div style="position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;">' +
      logoOrSeal('#22D3EE') +
      '<div style="flex:1;text-align:center;">' +
      '<div style="font-size:34px;font-weight:900;color:#FFFFFF;">' + esc(appState.settings.schoolName) + '</div>' +
      '<div class="ab-editable"' + ce + ' style="display:inline-block;margin-top:6px;padding:7px 26px;border-radius:999px;background:linear-gradient(90deg,#06B6D4,#8B5CF6,#EC4899);color:#FFFFFF;font-size:19px;font-weight:900;box-shadow:0 8px 22px rgba(139,92,246,0.4);">' + esc(titleStr) + '</div>' +
      '</div><div style="width:82px;">' + qrSvg + '</div></div>' +

      // Flowing asymmetric organic glass pod (NO sharp corners!)
      '<div style="position:relative;z-index:3;margin:10px 0;padding:34px 40px;border-radius:62px 24px 62px 24px;background:linear-gradient(145deg,rgba(30,41,82,0.78),rgba(11,15,41,0.88));border:2px solid rgba(34,211,238,0.45);box-shadow:0 24px 60px rgba(0,0,0,0.45);text-align:center;">' +
      buildCrystalShieldSvg(scoreMain, scoreSub) +
      buildLaurelStarsSvg(pct, '#22D3EE', 'rgba(255,255,255,0.16)') +
      '<div style="font-size:19px;font-weight:700;color:#C4B5FD;margin-bottom:6px;">' + esc(customSubIn || 'تقديراً للذكاء والسرعة والإتقان المتميّز نُكرّم البطل:') + '</div>' +
      '<h2 class="ab-editable"' + ce + ' style="margin:0 0 10px;font-size:58px;font-weight:900;color:#67E8F9;line-height:1.15;">' + esc(r.studentName) + '</h2>' +
      '<div class="ab-editable"' + ce + ' style="font-size:24px;font-weight:800;color:#FFFFFF;margin-bottom:14px;">' + esc(r.examTitle) + '</div>' +
      '<div style="display:inline-flex;padding:9px 28px;border-radius:999px;background:rgba(34,211,238,0.14);border:1.5px solid rgba(34,211,238,0.45);font-size:21px;font-weight:900;color:#E0F2FE;margin-bottom:14px;">' + esc(scorePillTxt) + '</div>' +
      '<p class="ab-editable"' + ce + ' style="margin:0 auto;max-width:760px;font-size:22px;font-weight:700;color:#E2E8F0;line-height:1.56;">' + esc(praise) + '</p>' +
      '</div>' +
      footerBar('#94A3B8', '#67E8F9', 'rgba(34,211,238,0.28)') +
      '</div>';
    return { html, W, H, totalPages: 1 };
  }

  // ------------------------------------------------------------------
  // 4. SKILL BADGE — ADOBE CREATIVE DIAGONAL WAVE + SCALLOPED ROSETTE
  // ------------------------------------------------------------------
  if (arch === 'skill_badge') {
    const titleStr = customTitleIn || appState.awardSkillBadge || 'وسام التميّز والإتقان المهاري';
    const html =
      '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,sans-serif;background:linear-gradient(155deg,#2E1065 0%,#1E1B4B 52%,#0F172A 100%);color:#FFFFFF;padding:44px 54px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">' +
      bgPhoto +
      buildAdobeFluidWavesBgSvg(W, H, '#EC4899', '#F59E0B', '#8B5CF6') +
      '<div style="position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;">' +
      logoOrSeal('#F472B6') +
      '<div style="flex:1;text-align:center;">' +
      '<div style="font-size:36px;font-weight:900;color:#FDF4FF;">' + esc(appState.settings.schoolName) + '</div>' +
      buildCurvedRibbonSvg(titleStr, '#BE185D', '#EC4899', '#FFFFFF', 580) +
      '</div><div style="width:82px;">' + qrSvg + '</div></div>' +

      '<div style="position:relative;z-index:3;margin:8px 0;padding:30px 42px;border-radius:56px;background:rgba(255,255,255,0.96);color:#0F172A;box-shadow:0 26px 60px rgba(0,0,0,0.35);text-align:center;">' +
      buildRosetteBadgeSvg(scoreMain, scoreSub, '#EC4899', '#7C3AED') +
      '<div style="font-size:20px;font-weight:800;color:#7C3AED;margin:6px 0 4px;">' + esc(customSubIn || 'يُمنح هذا الوسام الإبداعي تقديراً لمهارة وتفوّق:') + '</div>' +
      '<h2 class="ab-editable"' + ce + ' style="margin:0 0 10px;font-size:56px;font-weight:900;color:#1E1B4B;line-height:1.15;">' + esc(r.studentName) + '</h2>' +
      '<div class="ab-editable"' + ce + ' style="font-size:24px;font-weight:800;color:#BE185D;margin-bottom:6px;">' + esc(r.examTitle) + '</div>' +
      scorePillHtml +
      '<p class="ab-editable"' + ce + ' style="margin:0 auto;max-width:740px;font-size:22px;font-weight:700;color:#475569;line-height:1.56;">' + esc(praise) + '</p>' +
      '</div>' +
      footerBar('#E9D5FF', '#FDE047', 'rgba(236,72,153,0.34)') +
      '</div>';
    return { html, W, H, totalPages: 1 };
  }

  // ------------------------------------------------------------------
  // 5. TITANIUM MEDALLION — PIXAR COSMIC SPACE EXPLORER
  // ------------------------------------------------------------------
  if (arch === 'titanium_medallion') {
    const titleStr = customTitleIn || 'وسام رائد النجوم والتميّز العلمي';
    const html =
      '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,sans-serif;background:radial-gradient(circle at 50% 18%,#1E293B 0%,#0B1120 58%,#030712 100%);color:#FFFFFF;padding:46px 54px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">' +
      bgPhoto +
      buildPixarSpaceBgSvg(W, H) +
      '<div style="position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;">' +
      logoOrSeal('#FDE047') +
      '<div style="flex:1;text-align:center;">' +
      '<div style="font-size:36px;font-weight:900;color:#FFFFFF;">' + esc(appState.settings.schoolName) + '</div>' +
      buildCurvedRibbonSvg(titleStr, '#1D4ED8', '#38BDF8', '#FFFFFF', 560) +
      '</div><div style="width:82px;">' + qrSvg + '</div></div>' +

      '<div style="position:relative;z-index:3;text-align:center;margin:10px 0;padding:34px 40px;border-radius:58px;background:linear-gradient(155deg,rgba(30,41,59,0.78),rgba(15,23,42,0.88));border:2px solid rgba(253,224,71,0.42);box-shadow:0 24px 56px rgba(0,0,0,0.45);">' +
      buildGoldenTrophySvg(160) +
      buildLaurelStarsSvg(pct, '#FDE047', 'rgba(255,255,255,0.18)') +
      '<div style="font-size:20px;font-weight:700;color:#BAE6FD;margin-bottom:4px;">' + esc(customSubIn || 'إلى النجم الصاعد في سماء العلم والتفوّق:') + '</div>' +
      '<h2 class="ab-editable"' + ce + ' style="margin:0 0 10px;font-size:58px;font-weight:900;color:#FEF08A;line-height:1.15;">' + esc(r.studentName) + '</h2>' +
      '<div class="ab-editable"' + ce + ' style="font-size:24px;font-weight:800;color:#E2E8F0;margin-bottom:14px;">' + esc(r.examTitle) + '</div>' +
      '<div style="display:inline-flex;padding:10px 30px;border-radius:999px;background:linear-gradient(90deg,#F59E0B,#EAB308);color:#0F172A;font-size:23px;font-weight:900;margin-bottom:14px;">' +
      esc(scoreMain) + (appState.awardHideScore ? '' : '  •  ' + esc(scorePillTxt)) + '</div>' +
      '<p class="ab-editable"' + ce + ' style="margin:0 auto;max-width:760px;font-size:22px;font-weight:700;color:#CBD5E1;line-height:1.58;">' + esc(praise) + '</p>' +
      '</div>' +
      footerBar('#94A3B8', '#FDE047', 'rgba(56,189,248,0.28)') +
      '</div>';
    return { html, W, H, totalPages: 1 };
  }

  // ------------------------------------------------------------------
  // 6. MINIMAL NORDIC — ORGANIC PEBBLE BLOBS & BOTANICAL OLIVE BRANCH
  // ------------------------------------------------------------------
  if (arch === 'minimal_nordic') {
    const titleStr = customTitleIn || 'شهادة إتقان وتميّز أكاديمي';
    const html =
      '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,sans-serif;background:#FAF8F5;color:#1C1917;padding:48px 58px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">' +
      bgPhoto +
      buildNordicOrganicBgSvg(W, H) +
      '<div style="position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;">' +
      logoOrSeal('#15803D') +
      '<div style="flex:1;text-align:center;">' +
      '<div style="font-size:36px;font-weight:900;color:#1C1917;font-family:Amiri,Cairo,serif;">' + esc(appState.settings.schoolName) + '</div>' +
      '<div class="ab-editable"' + ce + ' style="display:inline-block;margin-top:6px;padding:6px 24px;border-radius:999px;background:#DCFCE7;color:#166534;font-size:19px;font-weight:900;">' + esc(titleStr) + '</div>' +
      '</div><div style="width:82px;">' + qrSvg + '</div></div>' +

      '<div style="position:relative;z-index:3;margin:14px 0;padding:40px 44px;border-radius:56px 56px 56px 18px;background:rgba(255,255,255,0.92);border:2px solid #E7E5E4;box-shadow:0 20px 50px rgba(28,25,23,0.07);text-align:center;">' +
      '<div style="display:inline-flex;align-items:center;justify-content:center;width:156px;height:156px;border-radius:50%;background:linear-gradient(135deg,#15803D,#0F766E);color:#FFFFFF;box-shadow:0 16px 36px rgba(21,128,61,0.28);margin-bottom:14px;flex-direction:column;">' +
      '<div style="font-size:' + (appState.awardHideScore ? '26px' : '48px') + ';font-weight:900;line-height:1;">' + esc(scoreMain) + '</div>' +
      (scoreSub ? '<div style="font-size:16px;font-weight:800;color:#BBF7D0;margin-top:4px;">' + esc(scoreSub) + '</div>' : '') +
      '</div>' +
      buildLaurelStarsSvg(pct, '#D97706', '#E7E5E4') +
      '<div style="font-size:20px;font-weight:700;color:#57534E;margin-bottom:6px;">' + esc(customSubIn || 'تقديراً للجهد المثمر والإتقان الراقي نمنح هذه الشهادة إلى:') + '</div>' +
      '<h2 class="ab-editable"' + ce + ' style="margin:0 0 10px;font-size:58px;font-weight:900;color:#14532D;line-height:1.15;">' + esc(r.studentName) + '</h2>' +
      '<div class="ab-editable"' + ce + ' style="font-size:24px;font-weight:800;color:#B45309;margin-bottom:6px;">' + esc(r.examTitle) + '</div>' +
      scorePillHtml +
      '<p class="ab-editable"' + ce + ' style="margin:0 auto;max-width:740px;font-size:22px;font-weight:700;color:#44403C;line-height:1.6;">' + esc(praise) + '</p>' +
      '</div>' +
      footerBar('#57534E', '#15803D', 'rgba(21,128,61,0.22)') +
      '</div>';
    return { html, W, H, totalPages: 1 };
  }

  // ------------------------------------------------------------------
  // 7. HARVARD A4 LANDSCAPE — TRUE HORIZONTAL 2-COLUMN ROYAL MASTERPIECE
  // ------------------------------------------------------------------
  if (isLandscape) {
    const titleStr = customTitleIn || 'شهادة تفوّق وامتياز رسمية معتمدة للطباعة (A4)';
    const html =
      '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,sans-serif;background:radial-gradient(circle at 50% 25%,#FFFDF9 0%,#F6EFE2 64%,#EAE0CC 100%);color:#3B0A13;padding:56px 76px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">' +
      bgPhoto +
      buildHarvardOrganicBgSvg(W, H) +
      '<div style="position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;">' +
      logoOrSeal('#9A6B16') +
      '<div style="flex:1;text-align:center;">' +
      '<div style="font-size:44px;font-weight:900;font-family:Amiri,Cairo,serif;color:#5C0D1B;">' + esc(appState.settings.schoolName) + '</div>' +
      buildCurvedRibbonSvg(titleStr, '#6B0F1A', '#9A6B16', '#FFFFFF', 740) +
      '</div><div style="width:82px;">' + qrSvg + '</div></div>' +

      // Two-Column Organic Horizontal Showcase
      '<div style="position:relative;z-index:3;display:grid;grid-template-columns:360px 1fr;gap:42px;align-items:center;margin:10px 0;padding:28px 42px;border-radius:48px;background:rgba(255,255,255,0.88);border:2px solid rgba(154,107,22,0.42);box-shadow:0 20px 48px rgba(92,13,27,0.1);">' +
      '<div style="text-align:center;border-left:2px dashed rgba(154,107,22,0.35);padding-left:28px;">' +
      buildLaurelMedallionSvg(scoreMain, scoreSub, '#B88628', '#5C0D1B') +
      buildLaurelStarsSvg(pct, '#B88628', 'rgba(92,13,27,0.14)') +
      '</div>' +
      '<div style="text-align:right;">' +
      '<div style="font-size:22px;font-weight:700;color:#66584D;margin-bottom:8px;">' + esc(customSubIn || 'تُمنح هذه الشهادة الرسمية بكل فخر وتقدير إلى الطالب المتفوّق:') + '</div>' +
      '<h2 class="ab-editable"' + ce + ' style="margin:0 0 12px;font-size:64px;font-weight:900;font-family:Amiri,Cairo,serif;color:#6B0F1A;line-height:1.15;">' + esc(r.studentName) + '</h2>' +
      '<div class="ab-editable"' + ce + ' style="font-size:26px;font-weight:900;color:#1F2937;margin-bottom:14px;">' + esc(r.examTitle) + '</div>' +
      '<div style="display:inline-flex;padding:8px 26px;border-radius:999px;background:rgba(154,107,22,0.14);color:#6B0F1A;font-size:21px;font-weight:900;margin-bottom:14px;">' + esc(scorePillTxt) + '</div>' +
      '<p class="ab-editable"' + ce + ' style="margin:0;font-size:22px;font-weight:700;color:#57534E;line-height:1.6;">' + esc(praise) + '</p>' +
      '</div></div>' +
      footerBar('#66584D', '#6B0F1A', 'rgba(154,107,22,0.35)') +
      '</div>';
    return { html, W, H, totalPages: 1 };
  }

  // ------------------------------------------------------------------
  // 8. HARVARD DIPLOMA — BAROQUE IVORY ARCH + WAX ROSETTE SEAL
  // ------------------------------------------------------------------
  if (arch === 'harvard_diploma') {
    const titleStr = customTitleIn || 'دبلوم التفوّق والامتياز الأكاديمي';
    const html =
      '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,sans-serif;background:radial-gradient(circle at 50% 20%,#FFFDF9 0%,#F6EFE2 64%,#E8DAC2 100%);color:#4A0E19;padding:52px 58px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">' +
      bgPhoto +
      buildHarvardOrganicBgSvg(W, H) +
      '<div style="position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;">' +
      logoOrSeal('#9A6B16') +
      '<div style="flex:1;text-align:center;">' +
      '<div style="font-size:42px;font-weight:900;font-family:Amiri,Cairo,serif;color:#5C0D1B;">' + esc(appState.settings.schoolName) + '</div>' +
      buildCurvedRibbonSvg(titleStr, '#6B0F1A', '#B88628', '#FFFFFF', 580) +
      '</div><div style="width:82px;">' + qrSvg + '</div></div>' +

      '<div style="position:relative;z-index:3;margin:10px 0;padding:30px 42px;border-radius:52px;background:rgba(255,255,255,0.86);border:2px solid rgba(154,107,22,0.42);text-align:center;box-shadow:0 20px 50px rgba(92,13,27,0.09);">' +
      buildRosetteBadgeSvg(scoreMain, scoreSub, '#9B1B30', '#B88628') +
      '<div style="font-size:20px;font-weight:700;color:#66584D;margin:8px 0 4px;">' + esc(customSubIn || 'تُمنح هذه الوثيقة الفخرية بكل اعتزاز إلى الطالب المتفوّق:') + '</div>' +
      '<h2 class="ab-editable"' + ce + ' style="margin:0 0 10px;font-size:60px;font-weight:900;font-family:Amiri,Cairo,serif;color:#6B0F1A;line-height:1.15;">' + esc(r.studentName) + '</h2>' +
      '<div class="ab-editable"' + ce + ' style="font-size:25px;font-weight:800;color:#1F2937;margin-bottom:6px;">' + esc(r.examTitle) + '</div>' +
      scorePillHtml +
      '<p class="ab-editable"' + ce + ' style="margin:0 auto;max-width:740px;font-size:22px;font-weight:700;color:#57534E;line-height:1.58;">' + esc(praise) + '</p>' +
      '</div>' +
      footerBar('#66584D', '#6B0F1A', 'rgba(154,107,22,0.34)') +
      '</div>';
    return { html, W, H, totalPages: 1 };
  }

  // ------------------------------------------------------------------

  // ------------------------------------------------------------------
  // 10–23. 14 BESPOKE ENCOURAGEMENT & ROYAL HONOR ARCHITECTURES (v80.0)
  // ------------------------------------------------------------------
  interface BespokeAwardTheme {
    titleDef: string;
    subDef: string;
    emoji: string;
    bg: string;
    cardBg: string;
    cardBorder: string;
    titleCol: string;
    nameCol: string;
    subCol: string;
    accent1: string;
    accent2: string;
    pillGrad: string;
    footDate: string;
    footSig: string;
    footRule: string;
    styleKind: 'encourage' | 'royal_cert' | 'landscape_diploma';
  }

  const BESPOKE_AWARDS: Record<string, BespokeAwardTheme> = {
    exam_perfect_100: {
      titleDef: 'بطاقة العلامة الكاملة — إنجاز استثنائي (100%)',
      subDef: 'علامة كاملة! إنجاز مذهل في الاختبار للطالب المتألق:',
      emoji: '💯',
      bg: 'linear-gradient(155deg,#1C1208 0%,#2E1C0B 55%,#140C05 100%)',
      cardBg: 'rgba(255,253,247,0.97)', cardBorder: '#F5C451',
      titleCol: '#FEF3C7', nameCol: '#6B310B', subCol: '#B45309',
      accent1: '#F5C451', accent2: '#D97706', pillGrad: 'linear-gradient(90deg,#059669,#047857)',
      footDate: '#FDE68A', footSig: '#F5C451', footRule: 'rgba(245,196,81,0.38)', styleKind: 'encourage'
    },
    exam_excellence_90: {
      titleDef: 'بطاقة التفوق والتميز (90–99%)',
      subDef: 'تفوق رائع في الاختبار، أنت قريب جداً من القمة:',
      emoji: '🌟',
      bg: 'linear-gradient(155deg,#042F2E 0%,#064E3B 55%,#022C22 100%)',
      cardBg: 'rgba(255,253,247,0.97)', cardBorder: '#EAB308',
      titleCol: '#FEF3C7', nameCol: '#064E3B', subCol: '#047857',
      accent1: '#EAB308', accent2: '#10B981', pillGrad: 'linear-gradient(90deg,#059669,#047857)',
      footDate: '#A7F3D0', footSig: '#FDE68A', footRule: 'rgba(234,179,8,0.35)', styleKind: 'encourage'
    },
    exam_excellent_80: {
      titleDef: 'بطاقة الأداء الممتاز (80–89%)',
      subDef: 'أداء ممتاز في الاختبار، واصل تقدمك بخطوات رائعة:',
      emoji: '🏅',
      bg: 'linear-gradient(155deg,#0C4A6E 0%,#1E3A8A 55%,#0F172A 100%)',
      cardBg: 'rgba(255,255,255,0.97)', cardBorder: '#38BDF8',
      titleCol: '#E0F2FE', nameCol: '#0C4A6E', subCol: '#0284C7',
      accent1: '#38BDF8', accent2: '#2563EB', pillGrad: 'linear-gradient(90deg,#0284C7,#1D4ED8)',
      footDate: '#BAE6FD', footSig: '#FDE68A', footRule: 'rgba(56,189,248,0.34)', styleKind: 'encourage'
    },
    exam_very_good_70: {
      titleDef: 'بطاقة الأداء الجيد جداً (70–79%)',
      subDef: 'أحسنت في الاختبار، أنت تسير في الاتجاه الصحيح:',
      emoji: '📈',
      bg: 'linear-gradient(155deg,#ECFDF5 0%,#D1FAE5 55%,#A7F3D0 100%)',
      cardBg: 'rgba(255,255,255,0.96)', cardBorder: '#10B981',
      titleCol: '#065F46', nameCol: '#064E3B', subCol: '#059669',
      accent1: '#10B981', accent2: '#0D9488', pillGrad: 'linear-gradient(90deg,#059669,#0D9488)',
      footDate: '#065F46', footSig: '#047857', footRule: 'rgba(5,150,105,0.28)', styleKind: 'encourage'
    },
    exam_good_60: {
      titleDef: 'بطاقة الأداء الجيد (60–69%)',
      subDef: 'نتيجة جيدة في الاختبار، وكل اختبار فرصة جديدة للتقدم:',
      emoji: '✅',
      bg: 'linear-gradient(155deg,#FAF5EE 0%,#F3E6D3 55%,#E8D3B5 100%)',
      cardBg: 'rgba(255,255,255,0.96)', cardBorder: '#B45309',
      titleCol: '#7C2D12', nameCol: '#451A03', subCol: '#9A3412',
      accent1: '#B45309', accent2: '#D97706', pillGrad: 'linear-gradient(90deg,#9A3412,#B45309)',
      footDate: '#7C2D12', footSig: '#78350F', footRule: 'rgba(180,83,9,0.30)', styleKind: 'encourage'
    },
    exam_good_start_50: {
      titleDef: 'بطاقة بداية النجاح (50–59%)',
      subDef: 'بداية موفقة في الاختبار والقادم أجمل بإذن الله:',
      emoji: '🌱',
      bg: 'linear-gradient(155deg,#F0FDF4 0%,#DCFCE7 50%,#FEF9C3 100%)',
      cardBg: 'rgba(255,255,255,0.96)', cardBorder: '#22C55E',
      titleCol: '#166534', nameCol: '#14532D', subCol: '#15803D',
      accent1: '#22C55E', accent2: '#F59E0B', pillGrad: 'linear-gradient(90deg,#16A34A,#15803D)',
      footDate: '#166534', footSig: '#15803D', footRule: 'rgba(22,163,74,0.28)', styleKind: 'encourage'
    },
    exam_encourage_low: {
      titleDef: 'بطاقة التشجيع على التعلم والمحاولة',
      subDef: 'التعلم رحلة من المحاولات وكل خطأ يساعدك على التقدم:',
      emoji: '💪',
      bg: 'linear-gradient(155deg,#FFF7ED 0%,#FFEDD5 55%,#FED7AA 100%)',
      cardBg: 'rgba(255,255,255,0.96)', cardBorder: '#EA580C',
      titleCol: '#9A3412', nameCol: '#7C2D12', subCol: '#C2410C',
      accent1: '#EA580C', accent2: '#F59E0B', pillGrad: 'linear-gradient(90deg,#EA580C,#D97706)',
      footDate: '#9A3412', footSig: '#7C2D12', footRule: 'rgba(234,88,12,0.28)', styleKind: 'encourage'
    },
    exam_improvement_up: {
      titleDef: 'بطاقة التحسن مقارنة بالاختبار السابق',
      subDef: 'رائع! تقدمك الملموس عن الاختبار السابق يستحق الاحتفال:',
      emoji: '🚀',
      bg: 'linear-gradient(155deg,#FFFBEB 0%,#FEF3C7 55%,#FDE68A 100%)',
      cardBg: 'rgba(255,255,255,0.96)', cardBorder: '#F59E0B',
      titleCol: '#92400E', nameCol: '#78350F', subCol: '#B45309',
      accent1: '#F59E0B', accent2: '#EA580C', pillGrad: 'linear-gradient(90deg,#059669,#D97706)',
      footDate: '#78350F', footSig: '#92400E', footRule: 'rgba(180,83,9,0.28)', styleKind: 'encourage'
    },
    exam_perseverance: {
      titleDef: 'بطاقة المثابرة والعودة أقوى في الاختبار القادم',
      subDef: 'نؤمن بقدرتك على استعادة تقدمك وتحقيق نتيجة أفضل في القادم:',
      emoji: '🔄',
      bg: 'linear-gradient(155deg,#FAF5FF 0%,#F3E8FF 55%,#E9D5FF 100%)',
      cardBg: 'rgba(255,255,255,0.97)', cardBorder: '#8B5CF6',
      titleCol: '#5B21B6', nameCol: '#3B0764', subCol: '#7C3AED',
      accent1: '#8B5CF6', accent2: '#0284C7', pillGrad: 'linear-gradient(90deg,#7C3AED,#0284C7)',
      footDate: '#5B21B6', footSig: '#4C1D95', footRule: 'rgba(124,58,237,0.28)', styleKind: 'encourage'
    },
    exam_completion: {
      titleDef: 'بطاقة الإنجاز وإكمال الاختبار',
      subDef: 'توثيق إتمام الاختبار بنجاح والتزام دراسي للطالب:',
      emoji: '🎯',
      bg: 'linear-gradient(155deg,#ECFEFF 0%,#CFFAFE 55%,#A5F3FC 100%)',
      cardBg: 'rgba(255,255,255,0.97)', cardBorder: '#06B6D4',
      titleCol: '#155E75', nameCol: '#164E63', subCol: '#0E7490',
      accent1: '#06B6D4', accent2: '#0284C7', pillGrad: 'linear-gradient(90deg,#0891B2,#0284C7)',
      footDate: '#155E75', footSig: '#0E7490', footRule: 'rgba(8,145,178,0.28)', styleKind: 'encourage'
    },
    cert_andalus_gold: {
      titleDef: 'شهادة امتياز نتائج الاختبار المذهّبة',
      subDef: 'تقديراً لنتيجة الاختبار المتميزة تُمنح هذه الشهادة للطالب:',
      emoji: '🏛️',
      bg: 'linear-gradient(155deg,#1C1208 0%,#2E1C0B 52%,#140C05 100%)',
      cardBg: 'rgba(255,252,244,0.97)', cardBorder: '#F5C451',
      titleCol: '#FEF3C7', nameCol: '#6B310B', subCol: '#B45309',
      accent1: '#F5C451', accent2: '#D97706', pillGrad: 'linear-gradient(90deg,#9A430B,#D97706)',
      footDate: '#FDE68A', footSig: '#F5C451', footRule: 'rgba(245,196,81,0.38)', styleKind: 'royal_cert'
    },
    cert_damascus_silk: {
      titleDef: 'شهادة نتائج الاختبار الكلاسيكية',
      subDef: 'تقديراً للأداء العلمي المشرّف في الاختبار تُمنح للطالب:',
      emoji: '📜',
      bg: 'linear-gradient(155deg,#FFFDF9 0%,#F6EFE2 55%,#EADBC4 100%)',
      cardBg: 'rgba(255,255,255,0.95)', cardBorder: '#C9A227',
      titleCol: '#6B310B', nameCol: '#2B1A0D', subCol: '#9A430B',
      accent1: '#C9A227', accent2: '#059669', pillGrad: 'linear-gradient(90deg,#047857,#059669)',
      footDate: '#7C5C42', footSig: '#6B310B', footRule: 'rgba(180,83,9,0.28)', styleKind: 'royal_cert'
    },
    cert_oxford_crest: {
      titleDef: 'شهادة التفوّق الأكاديمي في الاختبار',
      subDef: 'تقديراً للتفوّق المشرّف في نتائج الاختبار تُمنح للطالب:',
      emoji: '🎓',
      bg: 'linear-gradient(155deg,#0B162C 0%,#142850 55%,#071022 100%)',
      cardBg: 'rgba(255,255,255,0.97)', cardBorder: '#C9A227',
      titleCol: '#FEF3C7', nameCol: '#0B1F3A', subCol: '#1D4ED8',
      accent1: '#C9A227', accent2: '#38BDF8', pillGrad: 'linear-gradient(90deg,#0B1F3A,#1D4ED8)',
      footDate: '#BFDBFE', footSig: '#F5C451', footRule: 'rgba(201,162,39,0.38)', styleKind: 'royal_cert'
    },
    cert_emerald_diploma: {
      titleDef: 'شهادة التميّز في الاختبار الأفقية (A4)',
      subDef: 'تقديراً لتحصيل الطالب في الاختبار تُمنح هذه الشهادة إلى:',
      emoji: '💎',
      bg: 'linear-gradient(155deg,#022C22 0%,#064E3B 55%,#042F2E 100%)',
      cardBg: 'rgba(255,253,248,0.97)', cardBorder: '#F5C451',
      titleCol: '#FEF3C7', nameCol: '#064E3B', subCol: '#047857',
      accent1: '#F5C451', accent2: '#10B981', pillGrad: 'linear-gradient(90deg,#065F46,#059669)',
      footDate: '#A7F3D0', footSig: '#FDE68A', footRule: 'rgba(245,196,81,0.40)', styleKind: 'landscape_diploma'
    }
  };

  if (BESPOKE_AWARDS[arch]) {
    const bt = BESPOKE_AWARDS[arch];
    const titleStr = customTitleIn || bt.titleDef;
    const isLandB = bt.styleKind === 'landscape_diploma';
    const html =
      '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,sans-serif;background:' + bt.bg + ';color:' + bt.titleCol + ';padding:' + (isLandB ? '40px 64px' : '44px 52px') + ';display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">' +
      bgPhoto +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
      '<rect x="20" y="20" width="' + (W - 40) + '" height="' + (H - 40) + '" rx="38" fill="none" stroke="' + bt.accent1 + '" stroke-opacity="0.45" stroke-width="4"/>' +
      '<rect x="34" y="34" width="' + (W - 68) + '" height="' + (H - 68) + '" rx="28" fill="none" stroke="' + bt.accent2 + '" stroke-opacity="0.25" stroke-width="2"/>' +
      '<circle cx="90" cy="90" r="140" fill="' + bt.accent1 + '" opacity="0.10"/>' +
      '<circle cx="' + (W - 90) + '" cy="' + (H - 90) + '" r="170" fill="' + bt.accent2 + '" opacity="0.10"/>' +
      '</svg>' +
      '<div style="position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;">' +
      logoOrSeal(bt.accent1) +
      '<div style="flex:1;text-align:center;">' +
      '<div style="font-size:' + (isLandB ? '38px' : '36px') + ';font-weight:900;font-family:Amiri,Cairo,serif;color:' + bt.titleCol + ';">' + esc(appState.settings.schoolName) + '</div>' +
      buildCurvedRibbonSvg(titleStr, bt.accent1, bt.accent2, '#FFFFFF', isLandB ? 720 : 580) +
      '</div><div style="width:82px;">' + qrSvg + '</div></div>' +

      '<div style="position:relative;z-index:3;margin:' + (isLandB ? '6px auto' : '10px auto') + ';width:' + (isLandB ? '96%' : '94%') + ';padding:' + (isLandB ? '26px 46px' : '30px 40px') + ';border-radius:46px;background:' + bt.cardBg + ';border:3px solid ' + bt.cardBorder + ';box-shadow:0 22px 52px rgba(0,0,0,0.18);text-align:center;">' +
      '<div style="display:flex;align-items:center;justify-content:center;gap:14px;margin-bottom:8px;">' +
      '<span style="font-size:52px;line-height:1;">' + bt.emoji + '</span>' +
      buildLaurelStarsSvg(pct, bt.accent1, 'rgba(148,163,184,0.28)') +
      '</div>' +
      '<div style="font-size:21px;font-weight:800;color:' + bt.subCol + ';margin-bottom:6px;">' + esc(customSubIn || bt.subDef) + '</div>' +
      '<h2 class="ab-editable"' + ce + ' style="margin:0 0 10px;font-size:' + (isLandB ? '56px' : '58px') + ';font-weight:900;font-family:Amiri,Cairo,serif;color:' + bt.nameCol + ';line-height:1.15;">' + esc(r.studentName) + '</h2>' +
      '<div class="ab-editable"' + ce + ' style="font-size:25px;font-weight:800;color:' + bt.subCol + ';margin-bottom:10px;">' + esc(r.examTitle) + '</div>' +
      '<div style="display:inline-flex;align-items:center;gap:12px;padding:11px 32px;border-radius:999px;background:' + bt.pillGrad + ';color:#FFFFFF;font-size:24px;font-weight:900;box-shadow:0 10px 24px rgba(0,0,0,0.20);margin-bottom:14px;">' +
      (appState.awardHideScore
        ? '<span>⭐ ' + esc(gradeTxt) + '</span>'
        : '<span>العلامة: <bdi dir="ltr">' + esc(markFrac) + '</bdi></span><span>•</span><span><bdi dir="ltr">' + pct + '%</bdi></span><span>•</span><span>' + esc(gradeTxt) + '</span>') +
      '</div>' +
      '<p class="ab-editable"' + ce + ' style="margin:0 auto;max-width:' + (isLandB ? '960px' : '760px') + ';font-size:22px;font-weight:700;color:#334155;line-height:1.58;">' + esc(praise) + '</p>' +
      '</div>' +
      footerBar(bt.footDate, bt.footSig, bt.footRule) +
      '</div>';
    return { html, W, H, totalPages: 1 };
  }

  // 9. CRYSTAL SLAB (DEFAULT) — APPLE LIQUID GLASS + FLUID AURORA WAVES
  // ------------------------------------------------------------------
  const titleStr = customTitleIn || 'شهادة تقدير وتفوّق أكاديمي • ٢٠٢٧';
  const html =
    '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,sans-serif;background:radial-gradient(circle at 50% 10%,#173978 0%,#08142C 56%,#040917 100%);color:#FFFFFF;padding:46px 54px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">' +
    bgPhoto +
    buildAdobeFluidWavesBgSvg(W, H, dynPri, dynAcc, '#6366F1') +
    '<div style="position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;">' +
    logoOrSeal(dynAcc) +
    '<div style="flex:1;text-align:center;">' +
    '<div style="font-size:40px;font-weight:900;font-family:Amiri,Cairo,serif;">' + esc(appState.settings.schoolName) + '</div>' +
    buildCurvedRibbonSvg(titleStr, '#0284C7', '#38BDF8', '#FFFFFF', 580) +
    '</div><div style="width:82px;">' + qrSvg + '</div></div>' +

    '<div style="position:relative;z-index:3;margin:10px 0;padding:34px 42px;border-radius:64px;background:linear-gradient(155deg,rgba(255,255,255,0.13),rgba(255,255,255,0.04));border:2px solid rgba(255,255,255,0.22);box-shadow:0 26px 64px rgba(0,0,0,0.42);text-align:center;">' +
    buildGoldenTrophySvg(152) +
    buildLaurelStarsSvg(pct, dynAcc, 'rgba(255,255,255,0.18)') +
    '<div style="font-size:20px;font-weight:700;color:#CBD5E1;margin-bottom:6px;">' + esc(customSubIn || 'تُمنح هذه الشهادة بكل فخر واعتزاز إلى الطالب المتفوّق:') + '</div>' +
    '<h2 class="ab-editable"' + ce + ' style="margin:0 0 10px;font-size:58px;font-weight:900;color:#FDE68A;line-height:1.15;">' + esc(r.studentName) + '</h2>' +
    '<div class="ab-editable"' + ce + ' style="font-size:25px;font-weight:800;margin-bottom:14px;">' + esc(r.examTitle) + '</div>' +
    '<div style="display:inline-flex;align-items:center;gap:12px;padding:10px 30px;border-radius:999px;background:linear-gradient(90deg,rgba(56,189,248,0.28),rgba(245,196,81,0.28));border:1.5px solid rgba(245,196,81,0.5);font-size:22px;font-weight:900;margin-bottom:14px;">' +
    esc(scoreMain) + (appState.awardHideScore ? '' : '  •  ' + esc(scorePillTxt)) + '</div>' +
    '<p class="ab-editable"' + ce + ' style="margin:0 auto;max-width:760px;font-size:22px;font-weight:700;color:#E2E8F0;line-height:1.58;">' + esc(praise) + '</p>' +
    '</div>' +
    footerBar('#CBD5E1', dynAcc, 'rgba(255,255,255,0.2)') +
    '</div>';
  return { html, W, H, totalPages: 1 };
}

let activeCertResizeObserver: ResizeObserver | null = null;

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
  if (activeCertResizeObserver) {
    try { activeCertResizeObserver.disconnect(); } catch (_) {}
    activeCertResizeObserver = null;
  }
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
