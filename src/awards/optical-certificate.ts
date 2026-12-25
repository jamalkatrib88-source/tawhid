import { appState, $, esc, resolveGradeLabel } from '../core/state';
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
import {
  buildAdobeFluidWavesBgSvg,
  buildCurvedRibbonSvg
} from './disney-adobe-art';

function buildQrSvg(text: string, size = 80): string {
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
      '" style="border-radius:12px;background:#FFFFFF;display:block;border:1px solid rgba(15,23,42,0.12);padding:6px;">' +
      rects + '</svg>'
    );
  } catch (_) {
    return '';
  }
}

function buildSchoolSealSvg(schoolName: string, accentCol: string): string {
  return (
    '<svg width="72" height="72" viewBox="0 0 100 100" style="display:block;" aria-hidden="true">' +
    '<circle cx="50" cy="50" r="44" fill="none" stroke="' + accentCol + '" stroke-width="2.4" stroke-dasharray="5 4"/>' +
    '<circle cx="50" cy="50" r="35" fill="' + accentCol + '" fill-opacity="0.10" stroke="' + accentCol + '" stroke-width="2"/>' +
    '<path d="M50 25 C39 29, 35 33, 35 45 C35 57, 42 66, 50 70 C58 66, 65 57, 65 45 C65 33, 61 29, 50 25 Z" fill="none" stroke="' + accentCol + '" stroke-width="2.8" stroke-linejoin="round"/>' +
    '<path d="M43 49 l5 5 10-11" fill="none" stroke="' + accentCol + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<title>' + esc(schoolName) + '</title></svg>'
  );
}

let awardSvgUidSeq = 0;
function nextAwardSvgUid(): string {
  awardSvgUidSeq = (awardSvgUidSeq + 1) % 999999;
  return 'aw' + awardSvgUidSeq;
}

function fitAwardNamePx(name: string, isLand: boolean): number {
  const len = String(name || '').trim().length;
  const base = isLand ? 58 : 54;
  if (len <= 16) return base;
  if (len <= 24) return base - 8;
  if (len <= 34) return base - 15;
  return Math.max(30, base - 21);
}

function buildAwardSerialId(r: StudentResult): string {
  const seed = String((r?.submissionId || '') + '|' + (r?.studentName || '') + '|' + (r?.examTitle || '') + '|' + (r?.score ?? ''));
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const yr = new Date().getFullYear();
  return 'TW-' + yr + '-' + String((h >>> 0) % 9000 + 1000);
}

function buildSubtleWatermarkSvg(schoolName: string, W: number, H: number, ink: string): string {
  const txt = esc(schoolName || 'مدرسة التوحيد');
  return (
    '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" ' +
    'style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;opacity:0.038;" aria-hidden="true">' +
    '<g transform="rotate(-24 ' + Math.round(W / 2) + ' ' + Math.round(H / 2) + ')" fill="' + ink + '" font-family="Amiri,Cairo,serif" font-weight="900" font-size="66" text-anchor="middle">' +
    '<text x="' + Math.round(W * 0.5) + '" y="' + Math.round(H * 0.36) + '">' + txt + '</text>' +
    '<text x="' + Math.round(W * 0.5) + '" y="' + Math.round(H * 0.68) + '">' + txt + '</text>' +
    '</g></svg>'
  );
}

type AwardEmblemKind = 'crown' | 'arch' | 'flower' | 'star' | 'rocket' | 'trophy' | 'seal' | 'sprout';

function buildAwardEmblemSvg(kind: AwardEmblemKind, primary: string, secondary: string): string {
  const u = nextAwardSvgUid();
  const baseOpen =
    '<svg width="74" height="74" viewBox="0 0 80 80" fill="none" style="display:block;margin:0 auto;flex-shrink:0;" aria-hidden="true">' +
    '<defs><linearGradient id="eg_' + u + '" x1="0" y1="0" x2="80" y2="80" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0%" stop-color="' + primary + '"/><stop offset="100%" stop-color="' + secondary + '"/></linearGradient></defs>' +
    '<circle cx="40" cy="40" r="35" fill="' + primary + '" fill-opacity="0.10" stroke="url(#eg_' + u + ')" stroke-width="2.4"/>';
  let glyph = '';
  if (kind === 'crown') {
    glyph = '<path d="M20 50L24 30L33 39L40 24L47 39L56 30L60 50H20Z" fill="url(#eg_' + u + ')" stroke="' + secondary + '" stroke-width="1.5" stroke-linejoin="round"/><rect x="22" y="53" width="36" height="5" rx="2.5" fill="url(#eg_' + u + ')"/>';
  } else if (kind === 'arch') {
    glyph = '<path d="M24 58V40C24 29 32 22 40 18C48 22 56 29 56 40V58" stroke="url(#eg_' + u + ')" stroke-width="3" stroke-linecap="round"/><polygon points="40,28 43,36 51,36 44.5,41 47,49 40,44 33,49 35.5,41 29,36 37,36" fill="url(#eg_' + u + ')"/>';
  } else if (kind === 'flower') {
    glyph = '<circle cx="40" cy="27" r="8.5" fill="' + primary + '" fill-opacity="0.78"/><circle cx="52" cy="36" r="8.5" fill="' + primary + '" fill-opacity="0.72"/><circle cx="47" cy="50" r="8.5" fill="' + primary + '" fill-opacity="0.78"/><circle cx="33" cy="50" r="8.5" fill="' + primary + '" fill-opacity="0.72"/><circle cx="28" cy="36" r="8.5" fill="' + primary + '" fill-opacity="0.78"/><circle cx="40" cy="40" r="7.5" fill="' + secondary + '"/>';
  } else if (kind === 'star') {
    glyph = '<polygon points="40,17 46.5,31.5 62,33 50,43.5 54,59 40,51 26,59 30,43.5 18,33 33.5,31.5" fill="url(#eg_' + u + ')" stroke="' + secondary + '" stroke-width="1.4" stroke-linejoin="round"/>';
  } else if (kind === 'rocket') {
    glyph = '<path d="M40 17C47.5 23.5 51.5 33 51.5 43.5L46 49.5H34L28.5 43.5C28.5 33 32.5 23.5 40 17Z" fill="url(#eg_' + u + ')"/><circle cx="40" cy="34" r="4.8" fill="#FFFFFF"/><path d="M28.5 42L22 49.5H29.5M51.5 42L58 49.5H50.5" stroke="' + secondary + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M36 51.5L40 61L44 51.5" fill="' + secondary + '"/>';
  } else if (kind === 'trophy') {
    glyph = '<path d="M27 22H53V34C53 42 47 48 40 48C33 48 27 42 27 34V22Z" fill="url(#eg_' + u + ')"/><path d="M27 26H20.5C20.5 34 23.5 38 27 38M53 26H59.5C59.5 34 56.5 38 53 38" stroke="' + secondary + '" stroke-width="2.6" stroke-linecap="round"/><rect x="36" y="48" width="8" height="8" fill="' + secondary + '"/><rect x="29" y="56" width="22" height="5" rx="2.5" fill="url(#eg_' + u + ')"/>';
  } else if (kind === 'sprout') {
    glyph = '<path d="M40 58V35" stroke="' + secondary + '" stroke-width="3" stroke-linecap="round"/><path d="M40 38C40 27 30 22 22 24C22 34 29 40 40 38Z" fill="' + primary + '"/><path d="M40 34C40 24 50 19 58 21C58 31 51 37 40 34Z" fill="' + secondary + '"/><path d="M28 58H52" stroke="' + primary + '" stroke-width="2.8" stroke-linecap="round"/>';
  } else {
    glyph = '<circle cx="40" cy="36" r="15.5" fill="url(#eg_' + u + ')"/><path d="M33 36L38 41L48 30" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M31 50L27.5 62L36 57.5L40 61.5L44 57.5L52.5 62L49 50" fill="' + secondary + '"/>';
  }
  return baseOpen + glyph + '</svg>';
}

function buildAwardTierBadge(pct: number): { label: string; stars: string } {
  if (pct >= 98) return { label: 'تاج الإتقان الكامل', stars: '★★★★★' };
  if (pct >= 90) return { label: 'درع التفوّق والامتياز', stars: '★★★★★' };
  if (pct >= 80) return { label: 'وسام التميّز والمثابرة', stars: '★★★★☆' };
  if (pct >= 70) return { label: 'وسام التقدّم الملحوظ', stars: '★★★★☆' };
  if (pct >= 60) return { label: 'وسام الإنجاز والاجتهاد', stars: '★★★☆☆' };
  return { label: 'وسام الانطلاق والمثابرة', stars: '★★★☆☆' };
}

interface AwardThemeToken {
  bg: string;
  cardBg: string;
  border: string;
  titleInk: string;
  ink: string;
  mutedInk: string;
  accent: string;
  accent2: string;
  badgeBg: string;
  badgeInk: string;
  meterTrack: string;
  defaultTitle: string;
  emblem: AwardEmblemKind;
  dark: boolean;
  archRadius?: string;
}

// Unified 19-Design W3C Design-Token Registry — 100% WCAG AAA Text Contrast, Calm 30%+ Whitespace, Zero Clutter
const UNIFIED_AWARD_TOKENS: Record<string, AwardThemeToken> = {
  royal_marble_gold:    { bg: 'linear-gradient(145deg,#FAF6EE 0%,#ECE0C8 100%)', cardBg: '#FFFFFF', border: '#B4832C', titleInk: '#5C3D0E', ink: '#1F1912', mutedInk: '#524433', accent: '#9A6B16', accent2: '#C89B3C', badgeBg: '#6E4914', badgeInk: '#FFFDF7', meterTrack: '#E8DCC6', defaultTitle: 'شهادة تفوّق الرخام والذهب', emblem: 'crown', dark: false },
  andalus_emerald_gold: { bg: 'linear-gradient(155deg,#0B4635 0%,#052119 100%)', cardBg: '#FCF9F1', border: '#C6973F', titleInk: '#064E3B', ink: '#14261E', mutedInk: '#335347', accent: '#0F766E', accent2: '#B4832C', badgeBg: '#064E3B', badgeInk: '#FEF9C3', meterTrack: '#DCECE5', defaultTitle: 'وسام القصر الأندلسي للتفوّق', emblem: 'arch', dark: false, archRadius: '84px 84px 28px 28px' },
  academic_ivory_seal:  { bg: 'linear-gradient(145deg,#FAF7F0 0%,#E8DEC8 100%)', cardBg: '#FFFFFF', border: '#9A6B16', titleInk: '#6B0F1A', ink: '#1E293B', mutedInk: '#475569', accent: '#7F1D1D', accent2: '#B4832C', badgeBg: '#6B0F1A', badgeInk: '#FEF9C3', meterTrack: '#F1E8D8', defaultTitle: 'شهادة تقدير أكاديمية رسمية', emblem: 'seal', dark: false },
  growth_sprout:        { bg: 'linear-gradient(145deg,#F0FDF4 0%,#DCFCE7 100%)', cardBg: '#FFFFFF', border: '#15803D', titleInk: '#14532D', ink: '#14261A', mutedInk: '#355640', accent: '#15803D', accent2: '#0F766E', badgeBg: '#14532D', badgeInk: '#FFFFFF', meterTrack: '#DCFCE7', defaultTitle: 'شهادة التحسّن والمثابرة', emblem: 'sprout', dark: false },
  obsidian_prestige:    { bg: 'linear-gradient(155deg,#211C14 0%,#0D0D10 100%)', cardBg: '#151411', border: '#D4A534', titleInk: '#FDE68A', ink: '#F5F2EB', mutedInk: '#D6CCB8', accent: '#F5C451', accent2: '#D97706', badgeBg: '#F5C451', badgeInk: '#111111', meterTrack: '#2D2920', defaultTitle: 'وسام الامتياز الملكي الذهبي', emblem: 'crown', dark: true },
  girly_pearl_rose:     { bg: 'linear-gradient(145deg,#FFF1F5 0%,#FBCFE8 100%)', cardBg: '#FFFFFF', border: '#DB2777', titleInk: '#831843', ink: '#3B0D1E', mutedInk: '#6B2842', accent: '#BE185D', accent2: '#EC4899', badgeBg: '#9D174D', badgeInk: '#FFFFFF', meterTrack: '#FCE7F3', defaultTitle: 'وسام اللؤلؤ والورود للتفوّق', emblem: 'flower', dark: false },
  girly_purple_stars:   { bg: 'linear-gradient(145deg,#F5F3FF 0%,#DDD6FE 100%)', cardBg: '#FFFFFF', border: '#7C3AED', titleInk: '#4C1D95', ink: '#220C4B', mutedInk: '#4B3670', accent: '#6D28D9', accent2: '#8B5CF6', badgeBg: '#5B21B6', badgeInk: '#FFFFFF', meterTrack: '#EDE9FE', defaultTitle: 'نجمة التألق والنجوم', emblem: 'star', dark: false },
  girly_floral_pastel:  { bg: 'linear-gradient(145deg,#F0FDFA 0%,#FCE7F3 100%)', cardBg: '#FFFFFF', border: '#0D9488', titleInk: '#115E59', ink: '#132A2A', mutedInk: '#355957', accent: '#0F766E', accent2: '#DB2777', badgeBg: '#115E59', badgeInk: '#FFFFFF', meterTrack: '#CCFBF1', defaultTitle: 'شهادة الباستيل الهادئ للتفوّق', emblem: 'flower', dark: false },
  boyish_space_hero:    { bg: 'linear-gradient(155deg,#1E1B4B 0%,#0B1126 100%)', cardBg: '#131B38', border: '#38BDF8', titleInk: '#FDE047', ink: '#F8FAFC', mutedInk: '#CBD5E1', accent: '#38BDF8', accent2: '#F59E0B', badgeBg: '#1D4ED8', badgeInk: '#FFFFFF', meterTrack: '#1E2C59', defaultTitle: 'بطل الفضاء والتميّز', emblem: 'rocket', dark: true },
  boyish_sport_blue:    { bg: 'linear-gradient(145deg,#0C4A6E 0%,#0369A1 100%)', cardBg: '#FFFFFF', border: '#0284C7', titleInk: '#0C4A6E', ink: '#0F172A', mutedInk: '#334155', accent: '#0369A1', accent2: '#EA580C', badgeBg: '#0C4A6E', badgeInk: '#FFFFFF', meterTrack: '#E0F2FE', defaultTitle: 'وسام البطل المتميّز', emblem: 'trophy', dark: false },
  harvard_a4_landscape: { bg: 'linear-gradient(145deg,#FAF6EE 0%,#E8DCC6 100%)', cardBg: '#FFFFFF', border: '#9A6B16', titleInk: '#5C0D1B', ink: '#1F1B18', mutedInk: '#544940', accent: '#6B0F1A', accent2: '#B88628', badgeBg: '#5C0D1B', badgeInk: '#FEF9C3', meterTrack: '#EFE5D3', defaultTitle: 'شهادة التفوّق الرسمية المعتمدة للطباعة', emblem: 'seal', dark: false },
  harvard_diploma:      { bg: 'linear-gradient(145deg,#FBF7EF 0%,#EAE0CE 100%)', cardBg: '#FFFFFF', border: '#8A5E10', titleInk: '#5C0D1B', ink: '#1F1B18', mutedInk: '#544940', accent: '#8A5E10', accent2: '#6B0F1A', badgeBg: '#5C0D1B', badgeInk: '#FFFDF7', meterTrack: '#EFE5D3', defaultTitle: 'دبلوم التفوّق والامتياز الأكاديمي', emblem: 'seal', dark: false },
  royal_laurel:         { bg: 'linear-gradient(155deg,#0C3E2F 0%,#041C14 100%)', cardBg: '#092B21', border: '#D4AF37', titleInk: '#FDE68A', ink: '#ECFDF5', mutedInk: '#A7F3D0', accent: '#EAB308', accent2: '#34D399', badgeBg: '#EAB308', badgeInk: '#052119', meterTrack: '#144435', defaultTitle: 'وسام إكليل الغار للتفوّق', emblem: 'arch', dark: true },
  minimal_nordic:       { bg: 'linear-gradient(145deg,#F8FAFC 0%,#E2E8F0 100%)', cardBg: '#FFFFFF', border: '#334155', titleInk: '#0F172A', ink: '#1E293B', mutedInk: '#475569', accent: '#0F766E', accent2: '#334155', badgeBg: '#0F172A', badgeInk: '#FFFFFF', meterTrack: '#E2E8F0', defaultTitle: 'شهادة إتقان وتميّز أكاديمي', emblem: 'seal', dark: false },
  sprout_garden:        { bg: 'linear-gradient(145deg,#FEFCE8 0%,#DCFCE7 100%)', cardBg: '#FFFFFF', border: '#15803D', titleInk: '#14532D', ink: '#14261A', mutedInk: '#365640', accent: '#15803D', accent2: '#D97706', badgeBg: '#14532D', badgeInk: '#FFFFFF', meterTrack: '#DCFCE7', defaultTitle: 'وسام النجم المبدع • حديقة البراعم', emblem: 'sprout', dark: false },
  crystal_slab:         { bg: 'linear-gradient(155deg,#0F2552 0%,#060E21 100%)', cardBg: '#0C1A38', border: '#38BDF8', titleInk: '#FEF08A', ink: '#F8FAFC', mutedInk: '#CBD5E1', accent: '#38BDF8', accent2: '#F5C451', badgeBg: '#0C4A6E', badgeInk: '#FFFFFF', meterTrack: '#182E5E', defaultTitle: 'شهادة تقدير وتفوّق أكاديمي', emblem: 'trophy', dark: true },
  titanium_medallion:   { bg: 'linear-gradient(155deg,#1E293B 0%,#0B1120 100%)', cardBg: '#131D30', border: '#94A3B8', titleInk: '#FEF08A', ink: '#F8FAFC', mutedInk: '#CBD5E1', accent: '#38BDF8', accent2: '#EAB308', badgeBg: '#1D4ED8', badgeInk: '#FFFFFF', meterTrack: '#1E2D4A', defaultTitle: 'وسام التيتانيوم والتميّز العلمي', emblem: 'star', dark: true },
  neon_champion:        { bg: 'linear-gradient(155deg,#1E1B4B 0%,#090D24 100%)', cardBg: '#121736', border: '#22D3EE', titleInk: '#67E8F9', ink: '#F8FAFC', mutedInk: '#CBD5E1', accent: '#06B6D4', accent2: '#A855F7', badgeBg: '#155E75', badgeInk: '#FFFFFF', meterTrack: '#1E2754', defaultTitle: 'وسام بطل التحدي والإتقان', emblem: 'rocket', dark: true },
  skill_badge:          { bg: 'linear-gradient(145deg,#FAF5FF 0%,#FCE7F3 100%)', cardBg: '#FFFFFF', border: '#9333EA', titleInk: '#581C87', ink: '#1E1B4B', mutedInk: '#4C3D70', accent: '#7C3AED', accent2: '#DB2777', badgeBg: '#6B21A8', badgeInk: '#FFFFFF', meterTrack: '#F3E8FF', defaultTitle: 'وسام التميّز والإتقان المهاري', emblem: 'star', dark: false }
};

export function buildOpticalCertificateHtml(
  mode: 'single' | 'group' | 'journey',
  target: unknown,
  arch: AwardArchId,
  ratioStr: string,
  pageIdx = 0,
  editable = true
): { html: string; W: number; H: number; totalPages: number } {
  const isLandscape = mode === 'single' && (arch === 'harvard_a4_landscape' || ratioStr === 'a4_land');
  const is45 = !isLandscape && ratioStr === '4:5';
  const W = isLandscape ? 1520 : 1080;
  const H = isLandscape ? 1080 : is45 ? 1350 : 1080;
  const ce = editable ? ' contenteditable="true" spellcheck="false"' : '';
  const dynAcc = appState.customBrandAccent || '#F5C451';
  const dynPri = appState.customBrandPrimary || '#38BDF8';
  const signHtml = appState.settings.signatureDataUrl
    ? '<img src="' + appState.settings.signatureDataUrl + '" style="height:44px;width:auto;display:block;margin-bottom:4px;" alt=""/>'
    : '';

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
          { r: rows[1], rank: '2', h: 168, col: '#E2E8F0', bg: 'linear-gradient(180deg,rgba(226,232,240,0.22),rgba(15,23,42,0.68))' },
          { r: rows[0], rank: '1', h: 224, col: dynAcc,    bg: 'linear-gradient(180deg,rgba(245,196,81,0.34),rgba(15,23,42,0.72))' },
          { r: rows[2], rank: '3', h: 146, col: '#FB923C', bg: 'linear-gradient(180deg,rgba(251,146,60,0.22),rgba(15,23,42,0.68))' }
        ]
          .map(
            (c) =>
              '<div style="text-align:center;">' +
              '<div style="width:62px;height:62px;margin:0 auto 10px;border-radius:50%;background:' + c.col +
              ';color:#060B16;font-size:28px;font-weight:900;display:flex;align-items:center;justify-content:center;">' +
              c.rank + '</div>' +
              '<div style="font-size:22px;font-weight:900;color:' + (c.rank === '1' ? '#FDE68A' : '#FFFFFF') +
              ';margin-bottom:10px;">' + esc(c.r.studentName) + '</div>' +
              '<div style="height:' + c.h + 'px;border-radius:28px 28px 16px 16px;background:' + c.bg +
              ';border:2.5px solid ' + c.col + ';display:flex;flex-direction:column;align-items:center;justify-content:center;">' +
              '<div style="font-size:44px;font-weight:900;color:#FFFFFF;"><bdi dir="ltr">' + c.r.percentage + '%</bdi></div>' +
              '<div style="font-size:18px;font-weight:700;color:#CBD5E1;"><bdi dir="ltr">' + c.r.score + '/' + c.r.totalPoints + '</bdi></div>' +
              '</div></div>'
          )
          .join('') +
        '</div>'
      : '';

    const listHtml = remRows
      .map((r, i) => {
        const rk = showPodium ? i + 4 : startIdx + i + 1;
        return (
          '<div style="display:flex;justify-content:space-between;align-items:center;padding:14px 24px;border-radius:999px;background:rgba(255,255,255,0.08);border:1.5px solid rgba(255,255,255,0.14);margin-bottom:10px;font-size:21px;font-weight:800;">' +
          '<span>' + rk + '.  ' + esc(r.studentName) + '</span>' +
          '<span style="color:#FDE68A;font-weight:900;"><bdi dir="ltr">' + r.percentage + '%</bdi></span></div>'
        );
      })
      .join('');

    const html =
      '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,sans-serif;letter-spacing:0;background:radial-gradient(circle at 50% 8%,#1E3A8A 0%,#091326 54%,#040812 100%);color:#FFFFFF;padding:52px 56px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;box-sizing:border-box;">' +
      (appState.awardBgDataUrl ? '<img src="' + appState.awardBgDataUrl + '" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.22;"/>' : '') +
      buildAdobeFluidWavesBgSvg(W, H, '#38BDF8', dynAcc, '#A855F7') +
      '<div style="position:relative;z-index:2;text-align:center;">' +
      buildCurvedRibbonSvg(appState.settings.schoolName + ' • لوحة الشرف المعتمدة', '#B45309', '#F5C451', '#0F172A', 640) +
      '<h1 class="ab-editable"' + ce + ' style="margin:8px 0 0;font-size:42px;font-weight:900;">' + esc(gt.title) + '</h1>' +
      podiumHtml + listHtml + '</div>' +
      '<div style="position:relative;z-index:2;display:flex;justify-content:space-between;align-items:flex-end;border-top:1.5px solid rgba(245,196,81,0.32);padding-top:14px;">' +
      '<span style="color:#CBD5E1;font-size:18px;font-weight:700;">' + esc(formatDualDate()) + '</span>' +
      '<div style="text-align:left;">' + signHtml + '<span style="color:#F5C451;font-size:28px;font-weight:900;font-family:Aref Ruqaa,Amiri,serif;">' + esc(appState.settings.signature) + '</span></div>' +
      '</div></div>';
    return { html, W, H, totalPages };
  }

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
      '<svg viewBox="0 0 940 440" style="width:100%;height:auto;background:rgba(255,255,255,0.06);border-radius:32px;border:1.5px solid rgba(255,255,255,0.16);">' +
      '<polyline fill="none" stroke="' + dynPri + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" points="' + poly + '"/>' +
      pts
        .map(
          (p) =>
            '<circle cx="' + p.x + '" cy="' + p.y + '" r="14" fill="' + dynAcc + '" stroke="#060B16" stroke-width="4"/>' +
            '<text x="' + p.x + '" y="' + (p.y - 24) + '" text-anchor="middle" fill="#FFFFFF" font-size="24" font-weight="900">' + p.pct + '%</text>'
        )
        .join('') +
      '</svg>';

    const html =
      '<div id="aw-artboard-root" style="position:relative;width:1080px;height:1080px;direction:rtl;font-family:Cairo,sans-serif;letter-spacing:0;background:linear-gradient(155deg,#09152E 0%,#050A16 100%);color:#FFFFFF;padding:54px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;box-sizing:border-box;">' +
      buildAdobeFluidWavesBgSvg(1080, 1080, '#38BDF8', '#A855F7', '#F5C451') +
      '<div style="position:relative;z-index:2;text-align:center;">' +
      buildCurvedRibbonSvg(appState.settings.schoolName + ' • مسار التطور', '#0284C7', '#38BDF8', '#FFFFFF', 600) +
      '<h1 style="margin:12px 0 24px;font-size:48px;font-weight:900;color:#FDE68A;">' + esc(jt.studentName) + '</h1>' + svgChart + '</div>' +
      '<div style="position:relative;z-index:2;display:flex;justify-content:space-between;align-items:flex-end;border-top:1.5px solid rgba(255,255,255,0.16);padding-top:16px;">' +
      '<span style="color:#CBD5E1;font-size:18px;">' + esc(formatDualDate()) + '</span>' +
      '<div>' + signHtml + '<span style="color:#F5C451;font-size:28px;font-weight:900;font-family:Aref Ruqaa,Amiri,serif;">' + esc(appState.settings.signature) + '</span></div>' +
      '</div></div>';
    return { html, W: 1080, H: 1080, totalPages: 1 };
  }

  const r = target as StudentResult;
  const pctNum = Math.max(0, Math.min(100, Math.round(Number(r?.percentage) || 0)));
  const scVal = Number.isFinite(Number(r?.score)) ? Number(r.score) : 0;
  const mxVal = Number(r?.totalPoints) > 0 ? Number(r.totalPoints) : 10;
  const customNote = ($<HTMLInputElement>('aw-note')?.value || '').trim();
  const customTitleIn = ($<HTMLInputElement>('aw-custom-title')?.value || '').trim();
  const customSubIn = ($<HTMLInputElement>('aw-custom-sub')?.value || '').trim();
  const gradeTxt = resolveGradeLabel(pctNum, r.gradeLabel);
  const serialId = buildAwardSerialId(r);
  const namePx = fitAwardNamePx(r.studentName || '', isLandscape);
  const tier = buildAwardTierBadge(pctNum);

  const lp = UNIFIED_AWARD_TOKENS[arch] || UNIFIED_AWARD_TOKENS.royal_marble_gold;
  const defaultTitleResolved = arch === 'skill_badge'
    ? (appState.awardSkillBadge || lp.defaultTitle)
    : (pctNum < 60 && arch !== 'growth_sprout' ? 'وسام الانطلاق والمثابرة' : lp.defaultTitle);
  const titleStr = customTitleIn || defaultTitleResolved;
  const subStr = customSubIn || 'تُمنح هذه الشهادة تقديراً للجهد المخلص والأداء المتميّز إلى:';
  const finalPraise = customNote || pickLocalAwardPraise(pctNum, r.studentName || '');

  const qrSvg = appState.settings.showQrVerifyOnCert
    ? buildQrSvg('TW27|' + (r.submissionId || 'CERT') + '|' + pctNum + '%|' + (r.examId || 'EX'), 78)
    : '';
  const bgPhoto = appState.awardBgDataUrl
    ? '<img src="' + appState.awardBgDataUrl + '" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.22;z-index:0;"/>'
    : '';
  const logoOrSeal = appState.settings.schoolLogoDataUrl
    ? '<img src="' + appState.settings.schoolLogoDataUrl + '" style="width:72px;height:72px;border-radius:18px;object-fit:cover;border:1.5px solid ' + lp.border + ';"/>'
    : buildSchoolSealSvg(appState.settings.schoolName, lp.accent);

  const outerPad = isLandscape ? '48px 64px' : '60px 60px';
  const outerRad = lp.archRadius || '36px';
  const innerPad = isLandscape ? '28px 42px' : '34px 40px';
  const showSubGrade = Boolean(gradeTxt && gradeTxt.trim() !== tier.label.trim());

  const scoreBlockHtml =
    '<div style="width:100%;max-width:700px;padding:16px 24px;border-radius:20px;border:2px solid ' + lp.border + ';background:' + (lp.dark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.025)') + ';display:flex;flex-direction:column;gap:12px;">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;">' +
        (appState.awardHideScore
          ? '<div style="font-size:30px;font-weight:900;color:' + lp.titleInk + ';">' + esc(gradeTxt || tier.label) + '</div>'
          : '<div style="display:flex;align-items:center;gap:16px;">' +
              '<span style="font-size:50px;font-weight:900;color:' + lp.titleInk + ';line-height:1;"><bdi dir="ltr">' + pctNum + '%</bdi></span>' +
              '<div style="text-align:right;">' +
                '<div style="display:inline-block;padding:4px 16px;border-radius:999px;background:' + lp.badgeBg + ';color:' + lp.badgeInk + ';font-size:20px;font-weight:900;">العلامة: <bdi dir="ltr">' + scVal + ' / ' + mxVal + '</bdi></div>' +
                (showSubGrade ? '<div style="font-size:18px;font-weight:800;color:' + lp.mutedInk + ';margin-top:4px;">' + esc(gradeTxt) + '</div>' : '') +
              '</div>' +
            '</div>') +
        '<div style="text-align:left;">' +
          '<div style="font-size:24px;color:#D97706;line-height:1.1;">' + tier.stars + '</div>' +
          '<div style="font-size:17px;font-weight:800;color:' + lp.mutedInk + ';margin-top:4px;">' + esc(tier.label) + '</div>' +
        '</div>' +
      '</div>' +
      '<div style="width:100%;height:8px;border-radius:999px;background:' + lp.meterTrack + ';overflow:hidden;">' +
        '<div style="width:' + Math.max(12, pctNum) + '%;height:100%;border-radius:999px;background:linear-gradient(90deg,' + lp.accent + ',' + lp.accent2 + ');"></div>' +
      '</div>' +
    '</div>';

  const bodyCenter = isLandscape
    ? '<div style="flex:1;min-height:0;display:grid;grid-template-columns:280px 1fr;gap:36px;align-items:center;padding:8px 0;">' +
        '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;border-left:2px solid ' + lp.border + ';padding-left:24px;">' +
          buildAwardEmblemSvg(lp.emblem, lp.accent, lp.accent2) +
          '<div class="ab-editable" data-aw-field="title"' + ce + ' style="padding:8px 22px;border-radius:999px;background:' + lp.badgeBg + ';color:' + lp.badgeInk + ';font-size:21px;font-weight:900;text-align:center;">' + esc(titleStr) + '</div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;align-items:flex-start;text-align:right;gap:12px;">' +
          '<div class="ab-editable" data-aw-field="sub"' + ce + ' style="font-size:19px;font-weight:800;color:' + lp.mutedInk + ';">' + esc(subStr) + '</div>' +
          '<div class="ab-editable" data-aw-field="studentName"' + ce + ' style="font-family:Amiri,Cairo,serif;font-size:' + namePx + 'px;font-weight:900;color:' + lp.titleInk + ';line-height:1.22;letter-spacing:0;word-break:break-word;">' + esc(r.studentName || 'الطالب المتميّز') + '</div>' +
          '<div class="ab-editable" data-aw-field="examTitle"' + ce + ' style="font-size:21px;font-weight:800;color:' + lp.ink + ';padding:4px 16px;border-radius:10px;border:1.5px solid ' + lp.border + ';">' + esc(r.examTitle || 'الاختبار') + '</div>' +
          scoreBlockHtml +
          '<p class="ab-editable" data-aw-field="praise"' + ce + ' style="margin:0;font-size:21px;font-weight:800;color:' + lp.ink + ';line-height:1.58;letter-spacing:0;">' + esc(finalPraise) + '</p>' +
        '</div>' +
      '</div>'
    : '<div style="flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:16px;padding:10px 0;">' +
        buildAwardEmblemSvg(lp.emblem, lp.accent, lp.accent2) +
        '<div class="ab-editable" data-aw-field="title"' + ce + ' style="display:inline-block;padding:8px 28px;border-radius:999px;background:' + lp.badgeBg + ';color:' + lp.badgeInk + ';font-size:24px;font-weight:900;letter-spacing:0;">' + esc(titleStr) + '</div>' +
        '<div class="ab-editable" data-aw-field="sub"' + ce + ' style="font-size:19px;font-weight:800;color:' + lp.mutedInk + ';letter-spacing:0;">' + esc(subStr) + '</div>' +
        '<div class="ab-editable" data-aw-field="studentName"' + ce + ' style="font-family:Amiri,Cairo,serif;font-size:' + namePx + 'px;font-weight:900;color:' + lp.titleInk + ';line-height:1.22;letter-spacing:0;max-width:94%;word-break:break-word;">' + esc(r.studentName || 'الطالب المتميّز') + '</div>' +
        '<div class="ab-editable" data-aw-field="examTitle"' + ce + ' style="font-size:21px;font-weight:800;color:' + lp.ink + ';padding:5px 22px;border-radius:999px;border:1.5px solid ' + lp.border + ';letter-spacing:0;">' + esc(r.examTitle || 'الاختبار') + '</div>' +
        scoreBlockHtml +
        '<p class="ab-editable" data-aw-field="praise"' + ce + ' style="margin:0;max-width:720px;font-size:22px;font-weight:800;color:' + lp.ink + ';line-height:1.58;letter-spacing:0;">' + esc(finalPraise) + '</p>' +
      '</div>';

  const html =
    '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,sans-serif;letter-spacing:0;background:' + lp.bg + ';color:' + lp.ink + ';padding:' + outerPad + ';display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;">' +
    bgPhoto +
    buildSubtleWatermarkSvg(appState.settings.schoolName, W, H, lp.titleInk) +
    '<div style="position:relative;z-index:3;flex:1;min-height:0;background:' + lp.cardBg + ';border:3px solid ' + lp.border + ';border-radius:' + outerRad + ';padding:' + innerPad + ';display:flex;flex-direction:column;justify-content:space-between;gap:14px;box-shadow:0 14px 36px rgba(0,0,0,0.12);overflow:hidden;">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding-bottom:14px;border-bottom:1.5px solid ' + lp.border + ';">' +
        '<div style="padding:4px;">' + logoOrSeal + '</div>' +
        '<div style="flex:1;text-align:center;">' +
          '<div style="font-size:30px;font-weight:900;font-family:Amiri,Cairo,serif;color:' + lp.titleInk + ';letter-spacing:0;">' + esc(appState.settings.schoolName) + '</div>' +
          '<div style="font-size:15px;font-weight:800;color:' + lp.mutedInk + ';margin-top:2px;">شهادة معتمدة • الرقم التسلسلي: <bdi dir="ltr">' + esc(serialId) + '</bdi></div>' +
        '</div>' +
        '<div style="width:82px;display:flex;align-items:center;justify-content:center;">' + qrSvg + '</div>' +
      '</div>' +
      bodyCenter +
      '<div style="display:flex;align-items:flex-end;justify-content:space-between;padding-top:12px;border-top:1.5px solid ' + lp.border + ';font-size:18px;font-weight:800;color:' + lp.mutedInk + ';letter-spacing:0;">' +
        '<span>' + esc(formatDualDate()) + '</span>' +
        '<div style="text-align:left;">' + signHtml + '<span style="font-family:Aref Ruqaa,Amiri,serif;font-size:28px;color:' + lp.titleInk + ';letter-spacing:0;">' + esc(appState.settings.signature) + '</span></div>' +
      '</div>' +
    '</div></div>';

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
  const first = String(studentName || '').trim().split(/\s+/)[0] || '';
  const isFem = /[ةى]$|آية|اية|مريم|فاطمة|زينب|سارة|نور|هدى|لينا|رغد|دعاء|رحمة|شهد|جود|أمل|حلا/.test(first);
  if (pct >= 98) return isFem ? 'إتقانكِ المنهجي ومثابرتكِ أثمرا العلامة الكاملة؛ نفع الله بكِ وبعلمكِ.' : 'إتقانك المنهجي ومثابرتك أثمرا العلامة الكاملة؛ نفع الله بك وبعلمك.';
  if (pct >= 90) return isFem ? 'اجتهادكِ الواعي ومراجعتكِ الدقيقة حقّقا هذا التفوّق المشرّف؛ واصلي التألّق!' : 'اجتهادك الواعي ومراجعتك الدقيقة حقّقا هذا التفوّق المشرّف؛ واصل التألّق!';
  if (pct >= 80) return isFem ? 'مثابرتكِ المنظّمة أثمرت نتيجة ممتازة، وبخطوة مراجعة صغيرة تبلغين القمة!' : 'مثابرتك المنظّمة أثمرت نتيجة ممتازة، وبخطوة مراجعة صغيرة تبلغ القمة!';
  if (pct >= 70) return isFem ? 'جهدكِ الواضح أظهر تقدّماً طيباً؛ استمرّي في التدريب لترتقي للأعلى!' : 'جهدك الواضح أظهر تقدّماً طيباً؛ استمر في التدريب لترتقي للأعلى!';
  if (pct >= 60) return isFem ? 'أحسنتِ في إنجاز الاختبار؛ مراجعة النقاط الصعبة ستضاعف تقدّمكِ القادم!' : 'أحسنت في إنجاز الاختبار؛ مراجعة النقاط الصعبة ستضاعف تقدّمك القادم!';
  return isFem ? 'خطوة بداية شجاعة؛ راجعي فكرة واحدة اليوم وسنحتفي معاً بقفزتكِ القادمة!' : 'خطوة بداية شجاعة؛ راجع فكرة واحدة اليوم وسنحتفي معاً بقفزتك القادمة!';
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
    if (mode === 'single' && target && typeof target === 'object') {
      const stu = target as StudentResult;
      root.querySelectorAll<HTMLElement>('.ab-editable[data-aw-field]').forEach((el) => {
        el.addEventListener('paste', (ev) => {
          ev.preventDefault();
          const plain = ev.clipboardData?.getData('text/plain') || '';
          const sel = window.getSelection();
          if (sel && sel.rangeCount > 0) {
            const range = sel.getRangeAt(0);
            range.deleteContents();
            const node = document.createTextNode(plain);
            range.insertNode(node);
            range.setStartAfter(node);
            range.collapse(true);
            sel.removeAllRanges();
            sel.addRange(range);
          } else {
            el.textContent = (el.textContent || '') + plain;
          }
        });
        el.addEventListener('input', () => {
          const val = (el.textContent || '').trim();
          const fld = el.getAttribute('data-aw-field');
          const syncIn = (id: string, v: string) => {
            const inp = $<HTMLInputElement>(id);
            if (inp && document.activeElement !== inp) inp.value = v;
          };
          if (fld === 'studentName') { stu.studentName = val || stu.studentName; syncIn('aw-st-name', val); }
          else if (fld === 'examTitle') { stu.examTitle = val || stu.examTitle; syncIn('aw-exam-title', val); }
          else if (fld === 'title') { syncIn('aw-custom-title', val); }
          else if (fld === 'sub') { syncIn('aw-custom-sub', val); }
          else if (fld === 'praise') { syncIn('aw-note', val); }
        });
      });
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
    autoFitAwardNode(node);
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
