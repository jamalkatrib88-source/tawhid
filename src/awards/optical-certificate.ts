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
  const pct = Math.max(0, Math.min(100, Number(r.percentage) || 0));
  const customNote = $<HTMLInputElement>('aw-note')?.value || '';
  const praise = calibratedPedagogicalPraise(pct, customNote, r.studentName, r.levelId);
  const customTitleIn = ($<HTMLInputElement>('aw-custom-title')?.value || '').trim();
  const customSubIn = ($<HTMLInputElement>('aw-custom-sub')?.value || '').trim();
  const gradeTxt = resolveGradeLabel(pct, r.gradeLabel);
  const scoreMain = appState.awardHideScore ? gradeTxt : pct + '%';
  const scoreSub = appState.awardHideScore ? '' : gradeTxt;
  const scorePillTxt = appState.awardHideScore
    ? gradeTxt
    : 'الدرجة: ' + r.score + ' / ' + r.totalPoints + '  •  ' + gradeTxt;

  const qrSvg = appState.settings.showQrVerifyOnCert
    ? buildQrSvg('TW27|' + (r.submissionId || 'CERT') + '|' + pct + '%|' + (r.examId || 'EX'), 80)
    : '';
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
  // 1. SPROUT GARDEN — DISNEY / PIXAR STORYBOOK MAGIC (حديقة البراعم)
  // ------------------------------------------------------------------
  if (arch === 'sprout_garden') {
    const titleStr = customTitleIn || 'وسام النجم المبدع • حديقة البراعم';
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

  // --- v70.0 Stage 4: 10 New Local Deterministic Award Designs (Total 20 — 0 AI Dependency, Zero Overlap) ---
  const luxuryPresets: Record<string, { bg: string; cardBg: string; border: string; titleInk: string; ink: string; accent: string; badgeBg: string; badgeInk: string; defaultTitle: string; emoji: string; dark: boolean; archRadius?: string }> = {
    royal_marble_gold:    { bg: 'linear-gradient(145deg,#FBF8F1 0%,#EFE5D1 100%)', cardBg: '#FFFFFF', border: '#C6973F', titleInk: '#7A541C', ink: '#292117', accent: '#C6973F', badgeBg: '#8C6223', badgeInk: '#FFFBEB', defaultTitle: 'شهادة تفوّق الرخام والذهب', emoji: '🏛️', dark: false },
    obsidian_prestige:    { bg: 'radial-gradient(circle at 50% 16%,#262118 0%,#0B0B0E 70%)', cardBg: '#161411', border: '#EAB308', titleInk: '#FDE68A', ink: '#F5F3EE', accent: '#EAB308', badgeBg: '#EAB308', badgeInk: '#111111', defaultTitle: 'وسام الامتياز الملكي الذهبي', emoji: '👑', dark: true },
    andalus_emerald_gold: { bg: 'radial-gradient(circle at 50% 15%,#0B4635 0%,#041D15 74%)', cardBg: '#FCF9F0', border: '#D4AF37', titleInk: '#065F46', ink: '#14261E', accent: '#D4AF37', badgeBg: '#065F46', badgeInk: '#FEF3C7', defaultTitle: 'وسام القصر الأندلسي للتفوّق', emoji: '🕌', dark: false, archRadius: '110px 110px 30px 30px' },
    girly_pearl_rose:     { bg: 'linear-gradient(145deg,#FFF1F5 0%,#FCE7F3 100%)', cardBg: '#FFFFFF', border: '#F472B6', titleInk: '#9D174D', ink: '#4C0519', accent: '#EC4899', badgeBg: '#BE185D', badgeInk: '#FFFFFF', defaultTitle: 'وسام اللؤلؤ والورود للتفوّق', emoji: '🌸', dark: false },
    girly_purple_stars:   { bg: 'linear-gradient(145deg,#F5F3FF 0%,#EDE9FE 100%)', cardBg: '#FFFFFF', border: '#A78BFA', titleInk: '#5B21B6', ink: '#2E1065', accent: '#8B5CF6', badgeBg: '#6D28D9', badgeInk: '#FFFFFF', defaultTitle: 'نجمة التألق والنجوم', emoji: '💜', dark: false },
    girly_floral_pastel:  { bg: 'linear-gradient(145deg,#FEFCE8 0%,#FCE7F3 100%)', cardBg: '#FFFFFF', border: '#5EEAD4', titleInk: '#0F766E', ink: '#1E293B', accent: '#14B8A6', badgeBg: '#0F766E', badgeInk: '#FFFFFF', defaultTitle: 'شهادة الباستيل والزهور', emoji: '🌷', dark: false },
    boyish_space_hero:    { bg: 'radial-gradient(circle at 50% 15%,#1E1B4B 0%,#0B1026 72%)', cardBg: '#131B3A', border: '#38BDF8', titleInk: '#FDE047', ink: '#F8FAFC', accent: '#38BDF8', badgeBg: '#2563EB', badgeInk: '#FFFFFF', defaultTitle: 'بطل الفضاء والتميّز', emoji: '🚀', dark: true },
    boyish_sport_blue:    { bg: 'linear-gradient(145deg,#0C4A6E 0%,#0284C7 100%)', cardBg: '#FFFFFF', border: '#38BDF8', titleInk: '#0369A1', ink: '#0F172A', accent: '#F97316', badgeBg: '#0369A1', badgeInk: '#FFFFFF', defaultTitle: 'وسام البطل المتميّز', emoji: '🏆', dark: false },
    academic_ivory_seal:  { bg: 'linear-gradient(145deg,#FAF7F0 0%,#EDE4D3 100%)', cardBg: '#FFFFFF', border: '#B45309', titleInk: '#7F1D1D', ink: '#1E293B', accent: '#B45309', badgeBg: '#7F1D1D', badgeInk: '#FEF3C7', defaultTitle: 'شهادة تقدير أكاديمية رسمية', emoji: '🎓', dark: false },
    growth_sprout:        { bg: 'linear-gradient(145deg,#F0FDF4 0%,#FEF9C3 100%)', cardBg: '#FFFFFF', border: '#22C55E', titleInk: '#15803D', ink: '#14532D', accent: '#16A34A', badgeBg: '#15803D', badgeInk: '#FFFFFF', defaultTitle: 'شهادة التحسّن والمثابرة', emoji: '🌱', dark: false }
  };
  if (luxuryPresets[arch]) {
    const lp = luxuryPresets[arch];
    const titleStr = customTitleIn || lp.defaultTitle;
    const subStr = customSubIn || 'تُمنح بكل فخر واعتزاز تقديراً للأداء المتميّز:';
    const pctNum = Math.max(0, Math.min(100, Math.round(Number(r?.percentage) || 0)));
    const scVal = Number.isFinite(Number(r?.score)) ? Number(r.score) : 0;
    const mxVal = Number(r?.totalPoints) > 0 ? Number(r.totalPoints) : 10;
    const finalPraise = (String(praise || '').trim()) || pickLocalAwardPraise(pctNum, r.studentName || '');
    const stars = pctNum >= 95 ? '★★★★★' : pctNum >= 80 ? '★★★★☆' : pctNum >= 60 ? '★★★☆☆' : '★★☆☆☆';
    const rad = lp.archRadius || '34px';
    const html =
      '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,sans-serif;background:' + lp.bg + ';color:' + lp.ink + ';padding:42px 46px;display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;">' +
      bgPhoto +
      '<div style="position:relative;z-index:3;flex:1;min-height:0;background:' + lp.cardBg + ';border:4px solid ' + lp.border + ';border-radius:' + rad + ';padding:30px 36px;display:flex;flex-direction:column;justify-content:space-between;gap:12px;box-shadow:0 18px 44px rgba(0,0,0,0.16);overflow:hidden;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:12px;border-bottom:2px solid ' + lp.border + ';">' +
          logoOrSeal(lp.accent) +
          '<div style="flex:1;text-align:center;">' +
            '<div style="font-size:32px;font-weight:900;font-family:Amiri,Cairo,serif;color:' + lp.titleInk + ';">' + esc(appState.settings.schoolName) + '</div>' +
          '</div>' +
          '<div style="width:76px;background:#FFFFFF;padding:4px;border-radius:10px;display:flex;align-items:center;justify-content:center;">' + qrSvg + '</div>' +
        '</div>' +
        '<div style="flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:11px;">' +
          '<div style="font-size:50px;line-height:1;">' + lp.emoji + '</div>' +
          '<div class="ab-editable"' + ce + ' style="display:inline-block;padding:8px 30px;border-radius:999px;background:' + lp.badgeBg + ';color:' + lp.badgeInk + ';font-size:28px;font-weight:900;">' + esc(titleStr) + '</div>' +
          '<div class="ab-editable"' + ce + ' style="font-size:21px;font-weight:800;opacity:0.82;">' + esc(subStr) + '</div>' +
          '<div class="ab-editable"' + ce + ' style="font-family:Amiri,Cairo,serif;font-size:60px;font-weight:900;color:' + lp.titleInk + ';line-height:1.18;word-break:break-word;">' + esc(r.studentName || 'الطالب المتميّز') + '</div>' +
          '<div class="ab-editable"' + ce + ' style="font-size:22px;font-weight:800;padding:5px 20px;border-radius:999px;border:1.5px solid ' + lp.border + ';">' + esc(r.examTitle || 'الاختبار') + '</div>' +
          '<div style="width:100%;max-width:740px;padding:14px 24px;border-radius:24px;border:2.5px solid ' + lp.accent + ';background:' + (lp.dark ? 'rgba(255,255,255,0.05)' : 'rgba(148,163,184,0.08)') + ';display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">' +
            (appState.awardHideScore
              ? '<div style="flex:1;font-size:34px;font-weight:900;color:' + lp.titleInk + ';">' + esc(scoreSub || r.gradeLabel || 'متميز') + '</div>'
              : '<span style="font-size:60px;font-weight:900;color:' + lp.accent + ';line-height:1;"><bdi dir="ltr">' + pctNum + '%</bdi></span>' +
                '<div style="text-align:right;"><div style="display:inline-block;padding:5px 16px;border-radius:999px;background:' + lp.badgeBg + ';color:' + lp.badgeInk + ';font-size:22px;font-weight:900;">العلامة: <bdi dir="ltr">' + scVal + ' / ' + mxVal + '</bdi></div>' +
                '<div style="font-size:20px;font-weight:900;color:' + lp.titleInk + ';margin-top:4px;">' + esc(r.gradeLabel || '') + '</div></div>') +
            '<div style="font-size:28px;color:#F59E0B;letter-spacing:2px;">' + stars + '</div>' +
          '</div>' +
          '<div class="ab-editable"' + ce + ' style="max-width:780px;font-size:23px;font-weight:800;line-height:1.52;">' + esc(finalPraise) + '</div>' +
        '</div>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;padding-top:10px;border-top:2px solid ' + lp.border + ';font-size:19px;font-weight:800;">' +
          '<span>' + esc(formatDualDate()) + '</span>' +
          '<span style="font-family:Aref Ruqaa,Amiri,serif;font-size:29px;color:' + lp.titleInk + ';">' + esc(appState.settings.signature) + '</span>' +
        '</div>' +
      '</div></div>';
    return { html, W, H, totalPages: 1 };
  }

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
      '<div class="ab-editable"' + ce + ' style="font-size:24px;font-weight:800;color:#BE185D;margin-bottom:12px;">' + esc(r.examTitle) + '</div>' +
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
      '<div class="ab-editable"' + ce + ' style="font-size:24px;font-weight:800;color:#B45309;margin-bottom:14px;">' + esc(r.examTitle) + '</div>' +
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
      '<div class="ab-editable"' + ce + ' style="font-size:25px;font-weight:800;color:#1F2937;margin-bottom:14px;">' + esc(r.examTitle) + '</div>' +
      '<p class="ab-editable"' + ce + ' style="margin:0 auto;max-width:740px;font-size:22px;font-weight:700;color:#57534E;line-height:1.58;">' + esc(praise) + '</p>' +
      '</div>' +
      footerBar('#66584D', '#6B0F1A', 'rgba(154,107,22,0.34)') +
      '</div>';
    return { html, W, H, totalPages: 1 };
  }

  // ------------------------------------------------------------------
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

export function disconnectCertObserver(): void {
  if (activeCertResizeObserver) {
    try { activeCertResizeObserver.disconnect(); } catch (_) {}
    activeCertResizeObserver = null;
  }
}

export function autoFitAwardNode(rootEl: HTMLElement): boolean {
  let guard = 0;
  let scale = 1;
  while (rootEl.scrollHeight > rootEl.clientHeight + 4 && scale > 0.76 && guard < 10) {
    scale = Number((scale - 0.03).toFixed(2));
    rootEl.style.fontSize = Math.round(scale * 100) + '%';
    guard++;
  }
  return rootEl.scrollHeight > rootEl.clientHeight + 4;
}

export function pickLocalAwardPraise(pct: number, studentName = ''): string {
  const isFem = /[ةى]$|آية|اية|مريم|فاطمة|زينب|سارة|نور|هدى|لينا|رغد|دعاء|رحمة|شهد|جود/.test(studentName.trim().split(/\s+/)[0] || '');
  if (pct >= 98) return isFem ? 'علامة كاملة ومشرفة! همّتك العالية وإتقانك يبعثان على الفخر، نفع الله بكِ وبعلمكِ.' : 'علامة كاملة ومشرّفة! همّتك العالية وإتقانك يبعثان على الفخر، نفع الله بك وبعلمك.';
  if (pct >= 90) return isFem ? 'تفوّق رائع وأداء متميّز يليق باجتهادكِ، استمري في التألق نحو القمة!' : 'تفوّق رائع وأداء متميّز يليق باجتهادك، استمر في التألق نحو القمة!';
  if (pct >= 80) return isFem ? 'أداء ممتاز ومثابرة طيبة، القمة قريبة جداً منكِ بإذن الله!' : 'أداء ممتاز ومثابرة طيبة، القمة قريبة جداً منك بإذن الله!';
  if (pct >= 70) return isFem ? 'نتيجة جيدة جداً وتقدم واضح، أنتِ تسيرين في الاتجاه الصحيح!' : 'نتيجة جيدة جداً وتقدم واضح، أنت تسير في الاتجاه الصحيح!';
  if (pct >= 60) return isFem ? 'أحسنتِ في إنجاز الاختبار، ومع قليل من المراجعة ستحققين الأعلى!' : 'أحسنت في إنجاز الاختبار، ومع قليل من المراجعة ستحقق الأعلى!';
  return isFem ? 'بداية طيبة؛ التعلم رحلة جميلة من المحاولات ونحن واثقون بتقدّمكِ القادم!' : 'بداية طيبة؛ التعلم رحلة جميلة من المحاولات ونحن واثقون بتقدّمك القادم!';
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
  if (activeCertResizeObserver) {
    try { activeCertResizeObserver.disconnect(); } catch (_) {}
    activeCertResizeObserver = null;
  }
  host.innerHTML = html;
  const root = $('aw-artboard-root');
  if (root) {
    autoFitAwardNode(root);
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
