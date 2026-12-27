import { appState, $, esc, resolveGradeLabel } from '../core/state';
import { buildQrMatrix } from '../core/crypto-qr';
import { captureDomNodeCrisp, isMobileWebView } from '../core/safe-capture';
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
import {
  detectAwardLayoutCollisions,
  pickDiverseAwardPraise,
  solveAwardLayoutMetrics
} from './certificate-layout-engine';

function buildQrSvg(text: string, size = 74): string {
  try {
    const mat = buildQrMatrix(text);
    const N = mat.length;
    const cell = (size - 10) / N;
    let rects = '';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (mat[r][c]) {
          rects +=
            '<rect x="' + (5 + c * cell).toFixed(2) +
            '" y="' + (5 + r * cell).toFixed(2) +
            '" width="' + (cell + 0.15).toFixed(2) +
            '" height="' + (cell + 0.15).toFixed(2) +
            '" fill="#0F172A"/>';
        }
      }
    }
    return (
      '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size +
      '" style="border-radius:10px;background:#FFFFFF;display:block;border:1px solid rgba(15,23,42,0.14);padding:4px;box-sizing:border-box;">' +
      rects + '</svg>'
    );
  } catch (_) {
    return '';
  }
}

function buildSchoolSealSvg(schoolName: string, accentCol: string, size = 66): string {
  return (
    '<svg width="' + size + '" height="' + size + '" viewBox="0 0 100 100" style="display:block;flex-shrink:0;" aria-hidden="true">' +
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

export function fitAwardNamePx(name: string, isLand: boolean): number {
  const len = String(name || '').trim().length;
  const base = isLand ? 56 : 54;
  if (len <= 18) return base;
  if (len <= 26) return base - 8;
  if (len <= 34) return base - 14;
  return Math.max(30, base - 20);
}

export function buildAwardSerialId(r: StudentResult): string {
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
    'style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;opacity:0.032;" aria-hidden="true">' +
    '<g transform="rotate(-24 ' + Math.round(W / 2) + ' ' + Math.round(H / 2) + ')" fill="' + ink + '" font-family="Amiri,Cairo,serif" font-weight="700" font-size="60" text-anchor="middle">' +
    '<text x="' + Math.round(W * 0.5) + '" y="' + Math.round(H * 0.36) + '">' + txt + '</text>' +
    '<text x="' + Math.round(W * 0.5) + '" y="' + Math.round(H * 0.68) + '">' + txt + '</text>' +
    '</g></svg>'
  );
}

export type AwardEmblemKind = 'crown' | 'arch' | 'flower' | 'star' | 'rocket' | 'trophy' | 'seal' | 'sprout' | 'mushaf' | 'shield' | 'balloon' | 'butterfly';
export type AwardOrnamentStyle =
  | 'royal_filigree'
  | 'andalus_arch'
  | 'quran_mushaf'
  | 'floral_wreath'
  | 'cosmic_stars'
  | 'kids_clouds'
  | 'geometric_mosaic'
  | 'modern_ribbon';

/**
 * 8 Studio-Grade Vector Perimeter Frame Architectures (strictly confined to outer safe zone, z-index: 1, zero text interference).
 */
export function buildArtisticFrameOverlaySvg(style: AwardOrnamentStyle, W: number, H: number, c1: string, c2: string): string {
  const pad = 14;
  const iw = W - pad * 2;
  const ih = H - pad * 2;
  let inner = '';

  if (style === 'quran_mushaf') {
    const cornerStar = (cx: number, cy: number) =>
      '<g transform="translate(' + cx + ',' + cy + ')" fill="none" stroke="' + c2 + '" stroke-width="2">' +
      '<rect x="-15" y="-15" width="30" height="30" rx="2" fill="' + c1 + '" fill-opacity="0.14"/>' +
      '<rect x="-15" y="-15" width="30" height="30" rx="2" transform="rotate(45)" fill="' + c2 + '" fill-opacity="0.14"/>' +
      '<circle cx="0" cy="0" r="6" fill="' + c2 + '"/></g>';
    inner =
      '<rect x="' + pad + '" y="' + pad + '" width="' + iw + '" height="' + ih + '" rx="26" fill="none" stroke="' + c2 + '" stroke-width="2" stroke-opacity="0.72"/>' +
      '<rect x="' + (pad + 8) + '" y="' + (pad + 8) + '" width="' + (iw - 16) + '" height="' + (ih - 16) + '" rx="20" fill="none" stroke="' + c1 + '" stroke-width="1.2" stroke-dasharray="6 4" stroke-opacity="0.55"/>' +
      cornerStar(pad + 22, pad + 22) + cornerStar(W - pad - 22, pad + 22) +
      cornerStar(pad + 22, H - pad - 22) + cornerStar(W - pad - 22, H - pad - 22);
  } else if (style === 'andalus_arch') {
    const corner = (tx: number, ty: number, sx: number, sy: number) =>
      '<g transform="translate(' + tx + ',' + ty + ') scale(' + sx + ',' + sy + ')" fill="none" stroke="' + c2 + '" stroke-width="2.2" stroke-opacity="0.75">' +
      '<path d="M0 54 V12 Q0 0 12 0 H54"/>' +
      '<path d="M10 42 V18 Q10 10 18 10 H42" stroke="' + c1 + '" stroke-width="1.4"/>' +
      '<circle cx="18" cy="18" r="4" fill="' + c2 + '"/></g>';
    inner =
      '<rect x="' + pad + '" y="' + pad + '" width="' + iw + '" height="' + ih + '" rx="28" fill="none" stroke="' + c2 + '" stroke-width="1.6" stroke-opacity="0.48"/>' +
      corner(pad + 8, pad + 8, 1, 1) + corner(W - pad - 8, pad + 8, -1, 1) +
      corner(pad + 8, H - pad - 8, 1, -1) + corner(W - pad - 8, H - pad - 8, -1, -1);
  } else if (style === 'floral_wreath') {
    const petalCluster = (cx: number, cy: number, rot: number) =>
      '<g transform="translate(' + cx + ',' + cy + ') rotate(' + rot + ')" opacity="0.72">' +
      '<ellipse cx="0" cy="-16" rx="7" ry="13" fill="' + c1 + '" fill-opacity="0.35" stroke="' + c1 + '" stroke-width="1.2"/>' +
      '<ellipse cx="16" cy="0" rx="13" ry="7" fill="' + c2 + '" fill-opacity="0.35" stroke="' + c2 + '" stroke-width="1.2"/>' +
      '<ellipse cx="12" cy="-12" rx="6" ry="11" transform="rotate(45 12 -12)" fill="' + c2 + '" fill-opacity="0.28"/>' +
      '<circle cx="4" cy="-4" r="5" fill="' + c2 + '"/></g>';
    inner =
      '<rect x="' + pad + '" y="' + pad + '" width="' + iw + '" height="' + ih + '" rx="28" fill="none" stroke="' + c1 + '" stroke-width="1.6" stroke-opacity="0.42"/>' +
      petalCluster(pad + 18, H - pad - 18, 0) + petalCluster(W - pad - 18, H - pad - 18, -90) +
      petalCluster(pad + 18, pad + 18, 90) + petalCluster(W - pad - 18, pad + 18, 180);
  } else if (style === 'cosmic_stars') {
    const star4 = (x: number, y: number, r: number, col: string) =>
      '<path d="M' + x + ' ' + (y - r) + ' Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + ' Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + ' Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + ' Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + ' Z" fill="' + col + '" opacity="0.78"/>';
    inner =
      '<rect x="' + pad + '" y="' + pad + '" width="' + iw + '" height="' + ih + '" rx="26" fill="none" stroke="' + c1 + '" stroke-width="1.6" stroke-opacity="0.45"/>' +
      star4(pad + 26, pad + 26, 13, c2) + star4(W - pad - 26, pad + 26, 13, c1) +
      star4(pad + 26, H - pad - 26, 11, c1) + star4(W - pad - 26, H - pad - 26, 13, c2) +
      '<circle cx="' + (pad + 54) + '" cy="' + (pad + 20) + '" r="3.5" fill="' + c1 + '" opacity="0.65"/>' +
      '<circle cx="' + (W - pad - 54) + '" cy="' + (H - pad - 20) + '" r="3.5" fill="' + c2 + '" opacity="0.65"/>';
  } else if (style === 'kids_clouds') {
    const cloud = (x: number, y: number, col: string) =>
      '<g transform="translate(' + x + ',' + y + ')" fill="' + col + '" fill-opacity="0.22">' +
      '<circle cx="0" cy="0" r="18"/><circle cx="18" cy="-6" r="22"/><circle cx="38" cy="0" r="16"/></g>';
    inner =
      '<rect x="' + pad + '" y="' + pad + '" width="' + iw + '" height="' + ih + '" rx="30" fill="none" stroke="' + c1 + '" stroke-width="2" stroke-dasharray="10 6" stroke-opacity="0.52"/>' +
      cloud(pad + 24, pad + 28, c1) + cloud(W - pad - 62, pad + 28, c2) +
      cloud(pad + 24, H - pad - 22, c2) + cloud(W - pad - 62, H - pad - 22, c1);
  } else if (style === 'geometric_mosaic') {
    const tile = (cx: number, cy: number) =>
      '<g transform="translate(' + cx + ',' + cy + ')" fill="none" stroke="' + c1 + '" stroke-width="1.8" opacity="0.72">' +
      '<polygon points="0,-16 12,-12 16,0 12,12 0,16 -12,12 -16,0 -12,-12" fill="' + c2 + '" fill-opacity="0.16"/>' +
      '<circle cx="0" cy="0" r="5" fill="' + c1 + '"/></g>';
    inner =
      '<rect x="' + pad + '" y="' + pad + '" width="' + iw + '" height="' + ih + '" rx="24" fill="none" stroke="' + c2 + '" stroke-width="2" stroke-opacity="0.55"/>' +
      '<rect x="' + (pad + 7) + '" y="' + (pad + 7) + '" width="' + (iw - 14) + '" height="' + (ih - 14) + '" rx="19" fill="none" stroke="' + c1 + '" stroke-width="1.2" stroke-opacity="0.45"/>' +
      tile(pad + 24, pad + 24) + tile(W - pad - 24, pad + 24) +
      tile(pad + 24, H - pad - 24) + tile(W - pad - 24, H - pad - 24);
  } else if (style === 'modern_ribbon') {
    inner =
      '<rect x="' + (pad + 24) + '" y="' + pad + '" width="' + (iw - 48) + '" height="5" rx="3" fill="' + c1 + '" opacity="0.75"/>' +
      '<rect x="' + (pad + 24) + '" y="' + (H - pad - 5) + '" width="' + (iw - 48) + '" height="5" rx="3" fill="' + c2 + '" opacity="0.75"/>' +
      '<path d="M' + pad + ' ' + (pad + 34) + ' V' + pad + ' H' + (pad + 34) + '" fill="none" stroke="' + c1 + '" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M' + (W - pad) + ' ' + (pad + 34) + ' V' + pad + ' H' + (W - pad - 34) + '" fill="none" stroke="' + c1 + '" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M' + pad + ' ' + (H - pad - 34) + ' V' + (H - pad) + ' H' + (pad + 34) + '" fill="none" stroke="' + c2 + '" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M' + (W - pad) + ' ' + (H - pad - 34) + ' V' + (H - pad) + ' H' + (W - pad - 34) + '" fill="none" stroke="' + c2 + '" stroke-width="3" stroke-linecap="round"/>';
  } else {
    // royal_filigree
    const ornate = (tx: number, ty: number, sx: number, sy: number) =>
      '<g transform="translate(' + tx + ',' + ty + ') scale(' + sx + ',' + sy + ')" fill="none" stroke="' + c2 + '" stroke-width="2.2" stroke-opacity="0.78">' +
      '<path d="M0 48 V10 Q0 0 10 0 H48"/>' +
      '<path d="M0 24 Q14 24 24 14 Q24 0 24 0" stroke="' + c1 + '" stroke-width="1.6"/>' +
      '<circle cx="12" cy="12" r="3.5" fill="' + c2 + '"/></g>';
    inner =
      '<rect x="' + pad + '" y="' + pad + '" width="' + iw + '" height="' + ih + '" rx="26" fill="none" stroke="' + c2 + '" stroke-width="1.8" stroke-opacity="0.58"/>' +
      '<rect x="' + (pad + 6) + '" y="' + (pad + 6) + '" width="' + (iw - 12) + '" height="' + (ih - 12) + '" rx="21" fill="none" stroke="' + c1 + '" stroke-width="1" stroke-opacity="0.40"/>' +
      ornate(pad + 10, pad + 10, 1, 1) + ornate(W - pad - 10, pad + 10, -1, 1) +
      ornate(pad + 10, H - pad - 10, 1, -1) + ornate(W - pad - 10, H - pad - 10, -1, -1);
  }

  return (
    '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" ' +
    'style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;" aria-hidden="true">' +
    inner + '</svg>'
  );
}

function buildAwardEmblemSvg(kind: AwardEmblemKind, primary: string, secondary: string, sizePx = 70): string {
  const u = nextAwardSvgUid();
  const baseOpen =
    '<svg width="' + sizePx + '" height="' + sizePx + '" viewBox="0 0 80 80" fill="none" style="display:block;margin:0 auto;flex-shrink:0;" aria-hidden="true">' +
    '<defs><linearGradient id="eg_' + u + '" x1="0" y1="0" x2="80" y2="80" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0%" stop-color="' + primary + '"/><stop offset="100%" stop-color="' + secondary + '"/></linearGradient></defs>' +
    '<circle cx="40" cy="40" r="35" fill="' + primary + '" fill-opacity="0.11" stroke="url(#eg_' + u + ')" stroke-width="2.5"/>';
  let glyph = '';
  if (kind === 'crown') {
    glyph = '<path d="M20 50L24 30L33 39L40 24L47 39L56 30L60 50H20Z" fill="url(#eg_' + u + ')" stroke="' + secondary + '" stroke-width="1.5" stroke-linejoin="round"/><rect x="22" y="53" width="36" height="5" rx="2.5" fill="url(#eg_' + u + ')"/>';
  } else if (kind === 'arch') {
    glyph = '<path d="M24 58V40C24 29 32 22 40 18C48 22 56 29 56 40V58" stroke="url(#eg_' + u + ')" stroke-width="3" stroke-linecap="round"/><polygon points="40,28 43,36 51,36 44.5,41 47,49 40,44 33,49 35.5,41 29,36 37,36" fill="url(#eg_' + u + ')"/>';
  } else if (kind === 'mushaf') {
    glyph = '<path d="M18 30C26 26 34 27 40 32C46 27 54 26 62 30V54C54 50 46 51 40 56C34 51 26 50 18 54V30Z" fill="url(#eg_' + u + ')" fill-opacity="0.88" stroke="' + secondary + '" stroke-width="1.6" stroke-linejoin="round"/><path d="M40 32V56" stroke="#FFFFFF" stroke-width="2"/><polygon points="40,16 42.5,21.5 48,22 44,25.5 45,30 40,27.5 35,30 36,25.5 32,22 37.5,21.5" fill="' + secondary + '"/>';
  } else if (kind === 'shield') {
    glyph = '<path d="M40 18L58 25V41C58 52 50 59 40 63C30 59 22 52 22 41V25L40 18Z" fill="url(#eg_' + u + ')" stroke="' + secondary + '" stroke-width="1.6" stroke-linejoin="round"/><polygon points="40,29 43.2,36 50.5,36.8 45,41.8 46.5,49 40,45.2 33.5,49 35,41.8 29.5,36.8 36.8,36" fill="#FFFFFF"/>';
  } else if (kind === 'balloon') {
    glyph = '<ellipse cx="40" cy="34" rx="16" ry="19" fill="url(#eg_' + u + ')"/><path d="M32 22C36 28 36 40 32 50M48 22C44 28 44 40 48 50" stroke="#FFFFFF" stroke-width="1.6" stroke-opacity="0.75"/><rect x="35" y="55" width="10" height="7" rx="2" fill="' + secondary + '"/><path d="M36 52L37 55M44 52L43 55" stroke="' + secondary + '" stroke-width="1.6"/>';
  } else if (kind === 'butterfly') {
    glyph = '<ellipse cx="29" cy="34" rx="11" ry="12" transform="rotate(-20 29 34)" fill="' + primary + '" fill-opacity="0.85"/><ellipse cx="51" cy="34" rx="11" ry="12" transform="rotate(20 51 34)" fill="' + primary + '" fill-opacity="0.85"/><ellipse cx="32" cy="49" rx="7" ry="8" fill="' + secondary + '" fill-opacity="0.82"/><ellipse cx="48" cy="49" rx="7" ry="8" fill="' + secondary + '" fill-opacity="0.82"/><rect x="38.5" y="25" width="3" height="28" rx="1.5" fill="#FFFFFF"/>';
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

export interface AwardThemeToken {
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
  ornament: AwardOrnamentStyle;
  dark: boolean;
  archRadius?: string;
}

// Unified 27-Design Studio-Grade W3C Design-Token Registry — 100% WCAG AAA Contrast, 8 Vector Frame Architectures, Zero Clutter
export const UNIFIED_AWARD_TOKENS: Record<string, AwardThemeToken> = {
  royal_marble_gold:      { bg: 'linear-gradient(145deg,#FAF6EE 0%,#E8DABF 100%)', cardBg: '#FFFDF9', border: '#B4832C', titleInk: '#5C3D0E', ink: '#1F1912', mutedInk: '#524433', accent: '#9A6B16', accent2: '#C89B3C', badgeBg: '#6E4914', badgeInk: '#FFFDF7', meterTrack: '#E8DCC6', defaultTitle: 'شهادة تفوّق الرخام والذهب', emblem: 'crown', ornament: 'royal_filigree', dark: false },
  andalus_emerald_gold:   { bg: 'linear-gradient(155deg,#0B4635 0%,#052119 100%)', cardBg: '#FCF9F1', border: '#C6973F', titleInk: '#064E3B', ink: '#14261E', mutedInk: '#335347', accent: '#0F766E', accent2: '#B4832C', badgeBg: '#064E3B', badgeInk: '#FEF9C3', meterTrack: '#DCECE5', defaultTitle: 'وسام القصر الأندلسي للتفوّق', emblem: 'arch', ornament: 'andalus_arch', dark: false, archRadius: '64px 64px 26px 26px' },
  quran_gold_mosque:      { bg: 'linear-gradient(155deg,#063327 0%,#031A14 100%)', cardBg: '#092B22', border: '#D4AF37', titleInk: '#FDE68A', ink: '#F8FAF7', mutedInk: '#B8E5D3', accent: '#10B981', accent2: '#EAB308', badgeBg: '#D4AF37', badgeInk: '#062118', meterTrack: '#134738', defaultTitle: 'تاج إتقان القرآن والعلوم الشرعية', emblem: 'mushaf', ornament: 'quran_mushaf', dark: true, archRadius: '58px 58px 24px 24px' },
  damascus_jasmine_gold:  { bg: 'linear-gradient(145deg,#FDFBF6 0%,#EFE5D1 100%)', cardBg: '#FFFFFF', border: '#B8893A', titleInk: '#4A3728', ink: '#261D17', mutedInk: '#5E4F44', accent: '#7C5D32', accent2: '#C89B3C', badgeBg: '#4A3728', badgeInk: '#FEF9EE', meterTrack: '#EFE7D8', defaultTitle: 'وسام الياسمين الدمشقي للتميّز', emblem: 'flower', ornament: 'floral_wreath', dark: false },
  turkish_ottoman_blue:   { bg: 'linear-gradient(155deg,#0C3B5E 0%,#061F36 100%)', cardBg: '#F9FCFF', border: '#C89B3C', titleInk: '#0C3B5E', ink: '#102A43', mutedInk: '#3E5C76', accent: '#0284C7', accent2: '#B4832C', badgeBg: '#0C3B5E', badgeInk: '#FEF9C3', meterTrack: '#DBEAFE', defaultTitle: 'وسام الفيروز العثماني للتفوّق', emblem: 'arch', ornament: 'geometric_mosaic', dark: false },
  sunset_crimson_royal:   { bg: 'linear-gradient(155deg,#5C0D1B 0%,#29050C 100%)', cardBg: '#FFFBF5', border: '#C89B3C', titleInk: '#6B0F1A', ink: '#231416', mutedInk: '#5E3C41', accent: '#9F1239', accent2: '#B88628', badgeBg: '#6B0F1A', badgeInk: '#FEF3C7', meterTrack: '#FDE8EC', defaultTitle: 'وسام الياقوت الملكي للأوائل', emblem: 'crown', ornament: 'royal_filigree', dark: false },
  academic_ivory_seal:    { bg: 'linear-gradient(145deg,#FAF7F0 0%,#E8DEC8 100%)', cardBg: '#FFFFFF', border: '#9A6B16', titleInk: '#6B0F1A', ink: '#1E293B', mutedInk: '#475569', accent: '#7F1D1D', accent2: '#B4832C', badgeBg: '#6B0F1A', badgeInk: '#FEF9C3', meterTrack: '#F1E8D8', defaultTitle: 'شهادة تقدير أكاديمية رسمية', emblem: 'seal', ornament: 'royal_filigree', dark: false },
  growth_sprout:          { bg: 'linear-gradient(145deg,#F0FDF4 0%,#DCFCE7 100%)', cardBg: '#FFFFFF', border: '#15803D', titleInk: '#14532D', ink: '#14261A', mutedInk: '#355640', accent: '#15803D', accent2: '#0F766E', badgeBg: '#14532D', badgeInk: '#FFFFFF', meterTrack: '#DCFCE7', defaultTitle: 'شهادة التحسّن والمثابرة', emblem: 'sprout', ornament: 'floral_wreath', dark: false },
  kids_balloon_sky:       { bg: 'linear-gradient(145deg,#E0F2FE 0%,#FEF9C3 100%)', cardBg: '#FFFFFF', border: '#0284C7', titleInk: '#075985', ink: '#0F172A', mutedInk: '#334155', accent: '#0284C7', accent2: '#F59E0B', badgeBg: '#0369A1', badgeInk: '#FFFFFF', meterTrack: '#E0F2FE', defaultTitle: 'نجم منطاد الطموح والتألّق', emblem: 'balloon', ornament: 'kids_clouds', dark: false },
  kids_rainbow_star:      { bg: 'linear-gradient(145deg,#FEF3C7 0%,#FCE7F3 52%,#E0E7FF 100%)', cardBg: '#FFFFFF', border: '#7C3AED', titleInk: '#5B21B6', ink: '#1E1B4B', mutedInk: '#475569', accent: '#7C3AED', accent2: '#EA580C', badgeBg: '#6D28D9', badgeInk: '#FFFFFF', meterTrack: '#EDE9FE', defaultTitle: 'وسام الإبداع والنجوم الساطعة', emblem: 'star', ornament: 'kids_clouds', dark: false },
  obsidian_prestige:      { bg: 'linear-gradient(155deg,#211C14 0%,#0D0D10 100%)', cardBg: '#151411', border: '#D4A534', titleInk: '#FDE68A', ink: '#F5F2EB', mutedInk: '#D6CCB8', accent: '#F5C451', accent2: '#D97706', badgeBg: '#F5C451', badgeInk: '#111111', meterTrack: '#2D2920', defaultTitle: 'وسام الامتياز الملكي الذهبي', emblem: 'crown', ornament: 'royal_filigree', dark: true },
  girly_pearl_rose:       { bg: 'linear-gradient(145deg,#FFF1F5 0%,#FBCFE8 100%)', cardBg: '#FFFFFF', border: '#DB2777', titleInk: '#831843', ink: '#3B0D1E', mutedInk: '#6B2842', accent: '#BE185D', accent2: '#EC4899', badgeBg: '#9D174D', badgeInk: '#FFFFFF', meterTrack: '#FCE7F3', defaultTitle: 'وسام اللؤلؤ والورود للتفوّق', emblem: 'flower', ornament: 'floral_wreath', dark: false },
  girly_butterfly_lilac:  { bg: 'linear-gradient(145deg,#FAF5FF 0%,#F3E8FF 55%,#FCE7F3 100%)', cardBg: '#FFFFFF', border: '#9333EA', titleInk: '#581C87', ink: '#2E1065', mutedInk: '#5B3D7A', accent: '#9333EA', accent2: '#EC4899', badgeBg: '#6B21A8', badgeInk: '#FFFFFF', meterTrack: '#F3E8FF', defaultTitle: 'وسام فراشات الخزامى والتميّز', emblem: 'butterfly', ornament: 'floral_wreath', dark: false },
  girly_purple_stars:     { bg: 'linear-gradient(145deg,#F5F3FF 0%,#DDD6FE 100%)', cardBg: '#FFFFFF', border: '#7C3AED', titleInk: '#4C1D95', ink: '#220C4B', mutedInk: '#4B3670', accent: '#6D28D9', accent2: '#8B5CF6', badgeBg: '#5B21B6', badgeInk: '#FFFFFF', meterTrack: '#EDE9FE', defaultTitle: 'نجمة التألق والنجوم', emblem: 'star', ornament: 'cosmic_stars', dark: false },
  girly_floral_pastel:    { bg: 'linear-gradient(145deg,#F0FDFA 0%,#FCE7F3 100%)', cardBg: '#FFFFFF', border: '#0D9488', titleInk: '#115E59', ink: '#132A2A', mutedInk: '#355957', accent: '#0F766E', accent2: '#DB2777', badgeBg: '#115E59', badgeInk: '#FFFFFF', meterTrack: '#CCFBF1', defaultTitle: 'شهادة الباستيل الهادئ للتفوّق', emblem: 'flower', ornament: 'floral_wreath', dark: false },
  boyish_champion_shield: { bg: 'linear-gradient(155deg,#0F294A 0%,#081529 100%)', cardBg: '#10223D', border: '#F59E0B', titleInk: '#FDE68A', ink: '#F8FAFC', mutedInk: '#CBD5E1', accent: '#38BDF8', accent2: '#F59E0B', badgeBg: '#D97706', badgeInk: '#FFFFFF', meterTrack: '#1B355C', defaultTitle: 'درع الفارس والأبطال المتفوّقين', emblem: 'shield', ornament: 'geometric_mosaic', dark: true },
  boyish_space_hero:      { bg: 'linear-gradient(155deg,#1E1B4B 0%,#0B1126 100%)', cardBg: '#131B38', border: '#38BDF8', titleInk: '#FDE047', ink: '#F8FAFC', mutedInk: '#CBD5E1', accent: '#38BDF8', accent2: '#F59E0B', badgeBg: '#1D4ED8', badgeInk: '#FFFFFF', meterTrack: '#1E2C59', defaultTitle: 'بطل الفضاء والتميّز', emblem: 'rocket', ornament: 'cosmic_stars', dark: true },
  boyish_sport_blue:      { bg: 'linear-gradient(145deg,#0C4A6E 0%,#0369A1 100%)', cardBg: '#FFFFFF', border: '#0284C7', titleInk: '#0C4A6E', ink: '#0F172A', mutedInk: '#334155', accent: '#0369A1', accent2: '#EA580C', badgeBg: '#0C4A6E', badgeInk: '#FFFFFF', meterTrack: '#E0F2FE', defaultTitle: 'وسام البطل المتميّز', emblem: 'trophy', ornament: 'modern_ribbon', dark: false },
  harvard_a4_landscape:   { bg: 'linear-gradient(145deg,#FAF6EE 0%,#E8DCC6 100%)', cardBg: '#FFFFFF', border: '#9A6B16', titleInk: '#5C0D1B', ink: '#1F1B18', mutedInk: '#544940', accent: '#6B0F1A', accent2: '#B88628', badgeBg: '#5C0D1B', badgeInk: '#FEF9C3', meterTrack: '#EFE5D3', defaultTitle: 'شهادة التفوّق الرسمية المعتمدة للطباعة', emblem: 'seal', ornament: 'royal_filigree', dark: false },
  harvard_diploma:        { bg: 'linear-gradient(145deg,#FBF7EF 0%,#EAE0CE 100%)', cardBg: '#FFFFFF', border: '#8A5E10', titleInk: '#5C0D1B', ink: '#1F1B18', mutedInk: '#544940', accent: '#8A5E10', accent2: '#6B0F1A', badgeBg: '#5C0D1B', badgeInk: '#FFFDF7', meterTrack: '#EFE5D3', defaultTitle: 'دبلوم التفوّق والامتياز الأكاديمي', emblem: 'seal', ornament: 'royal_filigree', dark: false },
  royal_laurel:           { bg: 'linear-gradient(155deg,#0C3E2F 0%,#041C14 100%)', cardBg: '#092B21', border: '#D4AF37', titleInk: '#FDE68A', ink: '#ECFDF5', mutedInk: '#A7F3D0', accent: '#EAB308', accent2: '#34D399', badgeBg: '#EAB308', badgeInk: '#052119', meterTrack: '#144435', defaultTitle: 'وسام إكليل الغار للتفوّق', emblem: 'arch', ornament: 'andalus_arch', dark: true },
  minimal_nordic:         { bg: 'linear-gradient(145deg,#F8FAFC 0%,#E2E8F0 100%)', cardBg: '#FFFFFF', border: '#334155', titleInk: '#0F172A', ink: '#1E293B', mutedInk: '#475569', accent: '#0F766E', accent2: '#334155', badgeBg: '#0F172A', badgeInk: '#FFFFFF', meterTrack: '#E2E8F0', defaultTitle: 'شهادة إتقان وتميّز أكاديمي', emblem: 'seal', ornament: 'modern_ribbon', dark: false },
  sprout_garden:          { bg: 'linear-gradient(145deg,#FEFCE8 0%,#DCFCE7 100%)', cardBg: '#FFFFFF', border: '#15803D', titleInk: '#14532D', ink: '#14261A', mutedInk: '#365640', accent: '#15803D', accent2: '#D97706', badgeBg: '#14532D', badgeInk: '#FFFFFF', meterTrack: '#DCFCE7', defaultTitle: 'وسام النجم المبدع • حديقة البراعم', emblem: 'sprout', ornament: 'kids_clouds', dark: false },
  crystal_slab:           { bg: 'linear-gradient(155deg,#0F2552 0%,#060E21 100%)', cardBg: '#0C1A38', border: '#38BDF8', titleInk: '#FEF08A', ink: '#F8FAFC', mutedInk: '#CBD5E1', accent: '#38BDF8', accent2: '#F5C451', badgeBg: '#0C4A6E', badgeInk: '#FFFFFF', meterTrack: '#182E5E', defaultTitle: 'شهادة تقدير وتفوّق أكاديمي', emblem: 'trophy', ornament: 'modern_ribbon', dark: true },
  titanium_medallion:     { bg: 'linear-gradient(155deg,#1E293B 0%,#0B1120 100%)', cardBg: '#131D30', border: '#94A3B8', titleInk: '#FEF08A', ink: '#F8FAFC', mutedInk: '#CBD5E1', accent: '#38BDF8', accent2: '#EAB308', badgeBg: '#1D4ED8', badgeInk: '#FFFFFF', meterTrack: '#1E2D4A', defaultTitle: 'وسام التيتانيوم والتميّز العلمي', emblem: 'star', ornament: 'geometric_mosaic', dark: true },
  neon_champion:          { bg: 'linear-gradient(155deg,#1E1B4B 0%,#090D24 100%)', cardBg: '#121736', border: '#22D3EE', titleInk: '#67E8F9', ink: '#F8FAFC', mutedInk: '#CBD5E1', accent: '#06B6D4', accent2: '#A855F7', badgeBg: '#155E75', badgeInk: '#FFFFFF', meterTrack: '#1E2754', defaultTitle: 'وسام بطل التحدي والإتقان', emblem: 'rocket', ornament: 'cosmic_stars', dark: true },
  skill_badge:            { bg: 'linear-gradient(145deg,#FAF5FF 0%,#FCE7F3 100%)', cardBg: '#FFFFFF', border: '#9333EA', titleInk: '#581C87', ink: '#1E1B4B', mutedInk: '#4C3D70', accent: '#7C3AED', accent2: '#DB2777', badgeBg: '#6B21A8', badgeInk: '#FFFFFF', meterTrack: '#F3E8FF', defaultTitle: 'وسام التميّز والإتقان المهاري', emblem: 'star', ornament: 'modern_ribbon', dark: false }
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
    ? '<img src="' + appState.settings.signatureDataUrl + '" style="height:40px;width:auto;max-width:170px;object-fit:contain;display:block;margin:0 auto 2px 0;" alt=""/>'
    : '';
  const sigText = String(appState.settings.signature || 'المعلم المشرف').trim();

  if (mode === 'group') {
    const gt = target as { title: string; list: StudentResult[] };
    const rows = gt.list || [];
    const pageSz = is45 ? 8 : 6;
    const totalPages = Math.max(1, Math.ceil(rows.length / pageSz));
    const startIdx = pageIdx * pageSz;
    const showPodium = pageIdx === 0 && rows.length >= 3;
    const remRows = showPodium ? rows.slice(3, pageSz) : rows.slice(startIdx, startIdx + pageSz);

    const h1 = is45 ? 196 : 146;
    const h2 = is45 ? 148 : 112;
    const h3 = is45 ? 126 : 96;

    const podiumHtml = showPodium
      ? '<div data-aw-slot="podium" style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr) minmax(0,1fr);gap:18px;align-items:end;width:100%;margin:6px 0 12px;">' +
        [
          { r: rows[1], rank: '2', h: h2, col: '#E2E8F0', bg: 'linear-gradient(180deg,rgba(226,232,240,0.22),rgba(15,23,42,0.68))' },
          { r: rows[0], rank: '1', h: h1, col: dynAcc,    bg: 'linear-gradient(180deg,rgba(245,196,81,0.34),rgba(15,23,42,0.72))' },
          { r: rows[2], rank: '3', h: h3, col: '#FB923C', bg: 'linear-gradient(180deg,rgba(251,146,60,0.22),rgba(15,23,42,0.68))' }
        ]
          .map(
            (c) =>
              '<div style="text-align:center;min-width:0;width:100%;">' +
              '<div style="width:52px;height:52px;margin:0 auto 8px;border-radius:50%;background:' + c.col +
              ';color:#060B16;font-size:24px;font-weight:900;display:flex;align-items:center;justify-content:center;">' +
              c.rank + '</div>' +
              '<div style="width:100%;font-size:19px;font-weight:900;color:' + (c.rank === '1' ? '#FDE68A' : '#FFFFFF') +
              ';margin-bottom:8px;line-height:1.3;overflow-wrap:anywhere;word-break:break-word;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">' + esc(c.r.studentName) + '</div>' +
              '<div style="height:' + c.h + 'px;border-radius:24px 24px 14px 14px;background:' + c.bg +
              ';border:2px solid ' + c.col + ';display:flex;flex-direction:column;align-items:center;justify-content:center;padding:6px;box-sizing:border-box;">' +
              '<div style="font-size:38px;font-weight:900;color:#FFFFFF;line-height:1.1;"><bdi dir="ltr">' + c.r.percentage + '%</bdi></div>' +
              '<div style="font-size:16px;font-weight:700;color:#CBD5E1;margin-top:2px;"><bdi dir="ltr">' + c.r.score + '/' + c.r.totalPoints + '</bdi></div>' +
              '</div></div>'
          )
          .join('') +
        '</div>'
      : '';

    const rowPad = is45 ? '12px 20px' : '9px 18px';
    const listHtml = remRows.length
      ? '<div data-aw-slot="list" style="width:100%;display:flex;flex-direction:column;gap:8px;">' +
        remRows
          .map((r, i) => {
            const rk = showPodium ? i + 4 : startIdx + i + 1;
            return (
              '<div style="width:100%;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:' + rowPad + ';border-radius:999px;background:rgba(255,255,255,0.08);border:1.5px solid rgba(255,255,255,0.14);font-size:19px;font-weight:700;box-sizing:border-box;">' +
              '<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + rk + '. ' + esc(r.studentName) + '</span>' +
              '<span style="color:#FDE68A;font-weight:900;flex-shrink:0;"><bdi dir="ltr">' + r.percentage + '%</bdi></span></div>'
            );
          })
          .join('') +
        '</div>'
      : '';

    const html =
      '<div id="aw-artboard-root" style="--aw-s:1;position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,IBM Plex Sans Arabic,sans-serif;letter-spacing:0;background:radial-gradient(circle at 50% 8%,#1E3A8A 0%,#091326 54%,#040812 100%);color:#FFFFFF;padding:42px 48px;display:flex;flex-direction:column;justify-content:space-between;gap:14px;overflow:hidden;box-sizing:border-box;">' +
      (appState.awardBgDataUrl ? '<img src="' + appState.awardBgDataUrl + '" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.20;z-index:0;"/>' : '') +
      buildAdobeFluidWavesBgSvg(W, H, '#38BDF8', dynAcc, '#A855F7') +
      '<div data-aw-slot="header" style="position:relative;z-index:2;flex-shrink:0;text-align:center;width:100%;">' +
      buildCurvedRibbonSvg(appState.settings.schoolName + ' • لوحة الشرف المعتمدة', '#B45309', '#F5C451', '#0F172A', 620) +
      '<h1 class="ab-editable"' + ce + ' data-aw-base-px="36" style="width:100%;margin:6px 0 0;font-size:36px;font-weight:900;line-height:1.3;overflow-wrap:anywhere;">' + esc(gt.title) + '</h1>' +
      '</div>' +
      '<div data-aw-slot="body" style="position:relative;z-index:2;flex:1;min-height:0;width:100%;display:flex;flex-direction:column;justify-content:center;overflow:hidden;">' +
      '<div data-aw-stack="1" style="width:100%;display:flex;flex-direction:column;gap:12px;">' + podiumHtml + listHtml + '</div>' +
      '</div>' +
      '<div data-aw-slot="footer" style="position:relative;z-index:2;flex-shrink:0;width:100%;display:flex;justify-content:space-between;align-items:flex-end;gap:16px;border-top:1.5px solid rgba(245,196,81,0.32);padding-top:12px;">' +
      '<span style="color:#CBD5E1;font-size:17px;font-weight:700;white-space:nowrap;">' + esc(formatDualDate()) + '</span>' +
      '<div style="text-align:left;flex-shrink:0;white-space:nowrap;">' + signHtml + '<span style="color:#F5C451;font-size:24px;font-weight:700;font-family:Amiri,Cairo,serif;">' + esc(sigText) + '</span></div>' +
      '</div></div>';
    return { html, W, H, totalPages };
  }

  if (mode === 'journey') {
    const jt = target as { studentName: string; history: StudentResult[] };
    const hist = jt.history || [];
    const pts = hist.map((h, i) => {
      const x = 90 + (hist.length > 1 ? (i * 760) / (hist.length - 1) : 380);
      const y = 370 - ((Number(h.percentage) || 0) / 100) * 290;
      return { x, y, pct: h.percentage, title: h.examTitle };
    });
    const poly = pts.map((p) => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ');
    const svgChart =
      '<svg viewBox="0 0 940 430" style="width:100%;max-height:540px;height:auto;background:rgba(255,255,255,0.06);border-radius:28px;border:1.5px solid rgba(255,255,255,0.16);display:block;">' +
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
      '<div id="aw-artboard-root" style="--aw-s:1;position:relative;width:1080px;height:1080px;direction:rtl;font-family:Cairo,IBM Plex Sans Arabic,sans-serif;letter-spacing:0;background:linear-gradient(155deg,#09152E 0%,#050A16 100%);color:#FFFFFF;padding:48px;display:flex;flex-direction:column;justify-content:space-between;gap:14px;overflow:hidden;box-sizing:border-box;">' +
      buildAdobeFluidWavesBgSvg(1080, 1080, '#38BDF8', '#A855F7', '#F5C451') +
      '<div data-aw-slot="header" style="position:relative;z-index:2;flex-shrink:0;text-align:center;width:100%;">' +
      buildCurvedRibbonSvg(appState.settings.schoolName + ' • مسار التطور', '#0284C7', '#38BDF8', '#FFFFFF', 580) +
      '<h1 data-aw-base-px="42" style="width:100%;margin:10px 0 0;font-size:42px;font-weight:900;color:#FDE68A;line-height:1.3;overflow-wrap:anywhere;">' + esc(jt.studentName) + '</h1></div>' +
      '<div data-aw-slot="body" style="position:relative;z-index:2;flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;">' + svgChart + '</div>' +
      '<div data-aw-slot="footer" style="position:relative;z-index:2;flex-shrink:0;width:100%;display:flex;justify-content:space-between;align-items:flex-end;border-top:1.5px solid rgba(255,255,255,0.16);padding-top:14px;">' +
      '<span style="color:#CBD5E1;font-size:17px;white-space:nowrap;">' + esc(formatDualDate()) + '</span>' +
      '<div style="text-align:left;flex-shrink:0;white-space:nowrap;">' + signHtml + '<span style="color:#F5C451;font-size:24px;font-weight:700;font-family:Amiri,Cairo,serif;">' + esc(sigText) + '</span></div>' +
      '</div></div>';
    return { html, W: 1080, H: 1080, totalPages: 1 };
  }

  // ==================== SINGLE STUDENT CERTIFICATE (v84.0 ZERO-OVERLAP STUDIO ENGINE) ====================
  const r = target as StudentResult;
  const pctNum = Math.max(0, Math.min(100, Math.round(Number(r?.percentage) || 0)));
  const scVal = Number.isFinite(Number(r?.score)) ? Number(r.score) : 0;
  const mxVal = Number(r?.totalPoints) > 0 ? Number(r.totalPoints) : 10;
  const customNote = ($<HTMLInputElement>('aw-note')?.value || '').trim();
  const customTitleIn = ($<HTMLInputElement>('aw-custom-title')?.value || '').trim();
  const customSubIn = ($<HTMLInputElement>('aw-custom-sub')?.value || '').trim();
  const gradeTxt = resolveGradeLabel(pctNum, r.gradeLabel);
  const serialId = buildAwardSerialId(r);
  const tier = buildAwardTierBadge(pctNum);

  const baseToken = UNIFIED_AWARD_TOKENS[arch] || UNIFIED_AWARD_TOKENS.royal_marble_gold;
  const eco = Boolean(appState.awardEcoPrint);
  const lp: AwardThemeToken = eco
    ? {
        ...baseToken,
        bg: '#FFFFFF',
        cardBg: '#FFFFFF',
        border: '#1E293B',
        titleInk: '#0F172A',
        ink: '#0F172A',
        mutedInk: '#334155',
        accent: '#0F172A',
        accent2: '#475569',
        badgeBg: '#0F172A',
        badgeInk: '#FFFFFF',
        meterTrack: '#E2E8F0',
        dark: false
      }
    : baseToken;

  const defaultTitleResolved = arch === 'skill_badge'
    ? (appState.awardSkillBadge || lp.defaultTitle)
    : (pctNum < 60 && arch !== 'growth_sprout' ? 'وسام الانطلاق والمثابرة' : lp.defaultTitle);
  const titleStr = customTitleIn || defaultTitleResolved;
  const subStr = customSubIn || 'تُمنح هذه الشهادة تقديراً للجهد المخلص والأداء المتميّز إلى:';
  const studentNameStr = String(r.studentName || 'الطالب المتميّز').trim();
  const examTitleStr = String(r.examTitle || 'الاختبار').trim();
  const finalPraise = customNote || pickLocalAwardPraise(pctNum, studentNameStr);
  const showSubGrade = Boolean(gradeTxt && gradeTxt.trim() !== tier.label.trim());

  const solved = solveAwardLayoutMetrics({
    W,
    H,
    isLandscape,
    schoolName: appState.settings.schoolName || 'مدرسة التوحيد',
    titleStr,
    subStr,
    studentName: studentNameStr,
    examTitle: examTitleStr,
    praiseStr: finalPraise,
    showSubGrade,
    signatureStr: sigText
  });

  const hideMeta = Boolean(appState.awardHideMeta);
  const qrSvg = (!hideMeta && appState.settings.showQrVerifyOnCert)
    ? buildQrSvg('TW27|' + (r.submissionId || 'CERT') + '|' + pctNum + '%|' + (r.examId || 'EX'), 70)
    : '';
  const bgPhoto = (!eco && appState.awardBgDataUrl)
    ? '<img src="' + appState.awardBgDataUrl + '" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.20;z-index:0;"/>'
    : '';
  const logoOrSeal = appState.settings.schoolLogoDataUrl
    ? '<img src="' + appState.settings.schoolLogoDataUrl + '" style="width:64px;height:64px;border-radius:16px;object-fit:cover;border:1.5px solid ' + lp.border + ';flex-shrink:0;"/>'
    : buildSchoolSealSvg(appState.settings.schoolName, lp.accent, 64);

  const outerRad = lp.archRadius || '32px';
  const schoolFontPx = (appState.settings.schoolName || '').length > 26 ? 24 : 29;
  const frameW = W - (isLandscape ? 104 : (H <= 1120 ? 84 : 96));
  const frameH = H - (isLandscape ? 76 : (H <= 1120 ? 80 : 96));

  // CRYSTAL-CLEAR 3-ZONE GRID SCORE CARD (100% Immune to Number Overlap!)
  const scoreBlockHtml =
    '<div data-aw-slot="scoreBlock" style="width:100%;max-width:780px;box-sizing:border-box;padding:' + solved.scorePadY + 'px 26px;border-radius:20px;border:2px solid ' + lp.border + ';background:' + (lp.dark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.028)') + ';display:flex;flex-direction:column;gap:12px;flex-shrink:0;">' +
      (appState.awardHideScore
        ? '<div style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:16px;">' +
            '<div data-aw-base-px="28" style="font-size:28px;font-weight:900;color:' + lp.titleInk + ';line-height:1.25;">' + esc(gradeTxt || tier.label) + '</div>' +
            '<div style="text-align:left;flex-shrink:0;white-space:nowrap;">' +
              '<div data-aw-base-px="24" style="font-size:24px;color:#D97706;line-height:1.15;">' + tier.stars + '</div>' +
              '<div data-aw-base-px="17" style="font-size:17px;font-weight:700;color:' + lp.mutedInk + ';margin-top:4px;line-height:1.25;">' + esc(tier.label) + '</div>' +
            '</div>' +
          '</div>'
        : '<div style="width:100%;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:18px;">' +
            '<div style="padding:8px 18px;border-radius:16px;background:' + (lp.dark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.045)') + ';border:1.5px solid ' + lp.border + ';text-align:center;flex-shrink:0;">' +
              '<span data-aw-base-px="' + solved.scorePctPx + '" style="display:block;font-size:' + solved.scorePctPx + 'px;font-weight:900;color:' + lp.titleInk + ';line-height:1.05;white-space:nowrap;"><bdi dir="ltr">' + pctNum + '%</bdi></span>' +
            '</div>' +
            '<div style="text-align:right;min-width:0;">' +
              '<div style="display:inline-block;padding:6px 18px;border-radius:999px;background:' + lp.badgeBg + ';color:' + lp.badgeInk + ';font-size:' + solved.scoreBadgePx + 'px;font-weight:900;line-height:1.25;white-space:nowrap;" data-aw-base-px="' + solved.scoreBadgePx + '">العلامة: <bdi dir="ltr">' + scVal + ' / ' + mxVal + '</bdi></div>' +
              (showSubGrade ? '<div data-aw-base-px="18" style="width:100%;font-size:18px;font-weight:700;color:' + lp.mutedInk + ';margin-top:6px;line-height:1.25;">التقدير: ' + esc(gradeTxt) + '</div>' : '') +
            '</div>' +
            '<div style="text-align:left;flex-shrink:0;white-space:nowrap;">' +
              '<div data-aw-base-px="24" style="font-size:24px;color:#D97706;line-height:1.15;letter-spacing:2px;">' + tier.stars + '</div>' +
              '<div data-aw-base-px="17" style="font-size:17px;font-weight:700;color:' + lp.mutedInk + ';margin-top:5px;line-height:1.25;">' + esc(tier.label) + '</div>' +
            '</div>' +
          '</div>') +
      '<div style="width:100%;height:8px;border-radius:999px;background:' + lp.meterTrack + ';overflow:hidden;">' +
        '<div style="width:' + Math.max(12, pctNum) + '%;height:100%;border-radius:999px;background:linear-gradient(90deg,' + lp.accent + ',' + lp.accent2 + ');"></div>' +
      '</div>' +
    '</div>';

  // EVERY TEXT SLOT IS FULL-WIDTH (width: 100%) — NEVER SHRINK-WRAPPED!
  // This makes the html-to-image frozen-width wrap collision MATHEMATICALLY IMPOSSIBLE!
  const bodyCenter = isLandscape
    ? '<div data-aw-slot="body" style="position:relative;z-index:3;flex:1;min-height:0;width:100%;display:grid;grid-template-columns:270px minmax(0,1fr);gap:32px;align-items:center;overflow:hidden;padding:8px 0;">' +
        '<div style="width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;border-left:2px solid ' + lp.border + ';padding-left:22px;box-sizing:border-box;">' +
          '<div data-aw-slot="emblem" style="flex-shrink:0;">' + buildAwardEmblemSvg(lp.emblem, lp.accent, lp.accent2, solved.emblemPx) + '</div>' +
          '<div data-aw-slot="title" style="width:100%;text-align:center;">' +
            '<span class="ab-editable" data-aw-field="title" data-aw-base-px="' + solved.titlePx + '"' + ce + ' style="display:inline-block;padding:8px 22px;border-radius:18px;background:' + lp.badgeBg + ';color:' + lp.badgeInk + ';font-size:' + solved.titlePx + 'px;font-weight:900;text-align:center;line-height:1.35;max-width:100%;overflow-wrap:anywhere;word-break:break-word;box-sizing:border-box;">' + esc(titleStr) + '</span>' +
          '</div>' +
        '</div>' +
        '<div data-aw-stack="1" data-aw-base-gap="' + solved.gapPx + '" style="width:100%;display:flex;flex-direction:column;align-items:stretch;text-align:right;gap:' + solved.gapPx + 'px;min-width:0;">' +
          '<div data-aw-slot="sub" class="ab-editable" data-aw-field="sub" data-aw-base-px="' + solved.subPx + '"' + ce + ' style="width:100%;font-size:' + solved.subPx + 'px;font-weight:700;color:' + lp.mutedInk + ';line-height:1.4;overflow-wrap:anywhere;word-break:break-word;box-sizing:border-box;">' + esc(subStr) + '</div>' +
          '<div data-aw-slot="studentName" class="ab-editable" data-aw-field="studentName" data-aw-base-px="' + solved.namePx + '"' + ce + ' style="width:100%;font-family:Amiri,Cairo,serif;font-size:' + solved.namePx + 'px;font-weight:700;color:' + lp.titleInk + ';line-height:1.36;letter-spacing:0;overflow-wrap:anywhere;word-break:break-word;box-sizing:border-box;">' + esc(studentNameStr) + '</div>' +
          '<div data-aw-slot="examTitle" style="width:100%;text-align:right;">' +
            '<span class="ab-editable" data-aw-field="examTitle" data-aw-base-px="' + solved.examPx + '"' + ce + ' style="display:inline-block;font-size:' + solved.examPx + 'px;font-weight:700;color:' + lp.ink + ';padding:6px 20px;border-radius:14px;border:1.5px solid ' + lp.border + ';background:' + (lp.dark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.02)') + ';line-height:1.38;max-width:100%;overflow-wrap:anywhere;word-break:break-word;box-sizing:border-box;">' + esc(examTitleStr) + '</span>' +
          '</div>' +
          scoreBlockHtml +
          '<p data-aw-slot="praise" class="ab-editable" data-aw-field="praise" data-aw-base-px="' + solved.praisePx + '"' + ce + ' style="width:100%;margin:0;font-size:' + solved.praisePx + 'px;font-weight:700;color:' + lp.ink + ';line-height:1.52;letter-spacing:0;overflow-wrap:anywhere;word-break:break-word;box-sizing:border-box;">' + esc(finalPraise) + '</p>' +
        '</div>' +
      '</div>'
    : '<div data-aw-slot="body" style="position:relative;z-index:3;flex:1;min-height:0;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;overflow:hidden;padding:12px 0;">' +
        '<div data-aw-stack="1" data-aw-base-gap="' + solved.gapPx + '" style="width:100%;display:flex;flex-direction:column;align-items:center;gap:' + solved.gapPx + 'px;min-width:0;">' +
          '<div data-aw-slot="emblem" style="width:100%;display:flex;justify-content:center;flex-shrink:0;">' + buildAwardEmblemSvg(lp.emblem, lp.accent, lp.accent2, solved.emblemPx) + '</div>' +
          '<div data-aw-slot="title" style="width:100%;text-align:center;">' +
            '<span class="ab-editable" data-aw-field="title" data-aw-base-px="' + solved.titlePx + '"' + ce + ' style="display:inline-block;padding:8px 30px;border-radius:20px;background:' + lp.badgeBg + ';color:' + lp.badgeInk + ';font-size:' + solved.titlePx + 'px;font-weight:900;line-height:1.35;letter-spacing:0;max-width:92%;overflow-wrap:anywhere;word-break:break-word;box-sizing:border-box;">' + esc(titleStr) + '</span>' +
          '</div>' +
          '<div data-aw-slot="sub" class="ab-editable" data-aw-field="sub" data-aw-base-px="' + solved.subPx + '"' + ce + ' style="width:100%;font-size:' + solved.subPx + 'px;font-weight:700;color:' + lp.mutedInk + ';line-height:1.4;letter-spacing:0;padding:0 12px;overflow-wrap:anywhere;word-break:break-word;box-sizing:border-box;">' + esc(subStr) + '</div>' +
          '<div data-aw-slot="studentName" class="ab-editable" data-aw-field="studentName" data-aw-base-px="' + solved.namePx + '"' + ce + ' style="width:100%;font-family:Amiri,Cairo,serif;font-size:' + solved.namePx + 'px;font-weight:700;color:' + lp.titleInk + ';line-height:1.36;letter-spacing:0;padding:2px 16px;overflow-wrap:anywhere;word-break:break-word;box-sizing:border-box;">' + esc(studentNameStr) + '</div>' +
          '<div data-aw-slot="examTitle" style="width:100%;text-align:center;">' +
            '<span class="ab-editable" data-aw-field="examTitle" data-aw-base-px="' + solved.examPx + '"' + ce + ' style="display:inline-block;font-size:' + solved.examPx + 'px;font-weight:700;color:' + lp.ink + ';padding:6px 26px;border-radius:16px;border:1.5px solid ' + lp.border + ';background:' + (lp.dark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.02)') + ';line-height:1.38;letter-spacing:0;max-width:92%;overflow-wrap:anywhere;word-break:break-word;box-sizing:border-box;">' + esc(examTitleStr) + '</span>' +
          '</div>' +
          scoreBlockHtml +
          '<p data-aw-slot="praise" class="ab-editable" data-aw-field="praise" data-aw-base-px="' + solved.praisePx + '"' + ce + ' style="width:100%;max-width:780px;margin:0;padding:0 12px;font-size:' + solved.praisePx + 'px;font-weight:700;color:' + lp.ink + ';line-height:1.54;letter-spacing:0;overflow-wrap:anywhere;word-break:break-word;box-sizing:border-box;">' + esc(finalPraise) + '</p>' +
        '</div>' +
      '</div>';

  const html =
    '<div id="aw-artboard-root" style="--aw-s:1;position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,IBM Plex Sans Arabic,sans-serif;letter-spacing:0;background:' + lp.bg + ';color:' + lp.ink + ';padding:' + solved.outerPad + ';display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;">' +
    bgPhoto +
    (eco ? '' : buildSubtleWatermarkSvg(appState.settings.schoolName, W, H, lp.titleInk)) +
    '<div data-aw-frame="1" style="position:relative;z-index:3;flex:1;min-height:0;width:100%;background:' + lp.cardBg + ';border:3px solid ' + lp.border + ';border-radius:' + outerRad + ';padding:' + solved.innerPad + ';display:flex;flex-direction:column;justify-content:space-between;gap:12px;box-shadow:' + (eco ? 'none' : '0 16px 40px rgba(0,0,0,0.14)') + ';overflow:hidden;box-sizing:border-box;">' +
      (eco ? '' : buildArtisticFrameOverlaySvg(lp.ornament, frameW, frameH, lp.accent, lp.accent2)) +
      '<div data-aw-slot="header" style="position:relative;z-index:3;flex-shrink:0;width:100%;display:flex;align-items:center;justify-content:space-between;gap:14px;padding-bottom:12px;border-bottom:1.5px solid ' + lp.border + ';">' +
        '<div style="padding:2px;flex-shrink:0;">' + logoOrSeal + '</div>' +
        '<div style="flex:1;min-width:0;text-align:center;">' +
          '<div style="width:100%;font-size:' + schoolFontPx + 'px;font-weight:700;font-family:Amiri,Cairo,serif;color:' + lp.titleInk + ';letter-spacing:0;line-height:1.3;overflow-wrap:anywhere;">' + esc(appState.settings.schoolName) + '</div>' +
          (hideMeta
            ? '<div style="width:100%;font-size:15px;font-weight:700;color:' + lp.mutedInk + ';margin-top:2px;">بطاقة تكريم وتشجيع تربوية</div>'
            : '<div style="width:100%;font-size:15px;font-weight:700;color:' + lp.mutedInk + ';margin-top:2px;">شهادة معتمدة • الرقم التسلسلي: <bdi dir="ltr">' + esc(serialId) + '</bdi></div>') +
        '</div>' +
        '<div style="width:74px;min-height:64px;flex-shrink:0;display:flex;align-items:center;justify-content:center;">' + qrSvg + '</div>' +
      '</div>' +
      bodyCenter +
      '<div data-aw-slot="footer" style="position:relative;z-index:3;flex-shrink:0;width:100%;display:flex;align-items:flex-end;justify-content:space-between;gap:18px;padding-top:12px;border-top:1.5px solid ' + lp.border + ';font-size:17px;font-weight:700;color:' + lp.mutedInk + ';letter-spacing:0;">' +
        '<span style="min-width:0;line-height:1.3;white-space:nowrap;">' + esc(formatDualDate()) + '</span>' +
        '<div style="text-align:left;flex-shrink:0;white-space:nowrap;">' + signHtml + '<span style="font-family:Amiri,Cairo,serif;font-weight:700;font-size:' + solved.signaturePx + 'px;color:' + lp.titleInk + ';letter-spacing:0;line-height:1.2;">' + esc(sigText) + '</span></div>' +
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

/**
 * Concrete-Pixel Real DOM Auto-Fit + Collision Prevention:
 * Scales explicit pixel sizes & gaps directly (ZERO CSS calc(var()) ambiguity inside SVG foreignObject)
 * until the inner body & stack have 0px overflow and 0 slot collisions!
 */
export function autoFitAwardNode(rootEl: HTMLElement): boolean {
  let scale = 1;
  rootEl.style.setProperty('--aw-s', '1');
  const applyConcreteScale = (s: number) => {
    rootEl.style.setProperty('--aw-s', String(s));
    rootEl.querySelectorAll<HTMLElement>('[data-aw-base-px]').forEach((el) => {
      const base = Number(el.getAttribute('data-aw-base-px'));
      if (base > 0) el.style.fontSize = Math.max(13, Math.round(base * s)) + 'px';
    });
    rootEl.querySelectorAll<HTMLElement>('[data-aw-base-gap]').forEach((el) => {
      const base = Number(el.getAttribute('data-aw-base-gap'));
      if (base > 0) el.style.gap = Math.max(6, Math.round(base * s)) + 'px';
    });
  };

  applyConcreteScale(1);
  let guard = 0;
  const hasOverflowOrCollision = (): boolean => {
    const body = rootEl.querySelector<HTMLElement>('[data-aw-slot="body"]');
    if (body && body.clientHeight > 0 && body.scrollHeight > body.clientHeight + 2) return true;
    const rep = detectAwardLayoutCollisions(rootEl);
    return !rep.clean;
  };

  while (hasOverflowOrCollision() && scale > 0.72 && guard < 12) {
    scale = Number((scale - 0.03).toFixed(2));
    applyConcreteScale(scale);
    guard++;
  }
  return hasOverflowOrCollision();
}

export function pickLocalAwardPraise(pct: number, studentName = '', batchIdx = 0): string {
  return pickDiverseAwardPraise(pct, studentName, batchIdx);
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
    const fit = () => {
      root.style.transform = 'none';
      autoFitAwardNode(root);
      const report = detectAwardLayoutCollisions(root);
      const badge = $('aw-layout-status');
      if (badge) {
        badge.textContent = report.summaryAr;
        badge.className = 'aw-layout-status ' + (report.clean ? 'ok' : 'warn');
      }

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
          requestAnimationFrame(() => fit());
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
  const safeDirectScale = Math.max(1.5, Math.min(2, pixelRatio));
  const safeDirectMime: 'image/png' | 'image/jpeg' = isMobileWebView() ? 'image/jpeg' : mime;

  // v93.0 ROOT CURE: Bypass html-to-image foreignObject GPU static corruption on Android WebView & Journey mode!
  if (mode === 'journey' || isMobileWebView()) {
    if (mode === 'group') {
      const gt = target as { title: string; list: StudentResult[] };
      return drawPodiumCanvas(gt.title, gt.list, pageIdx, ratioStr, safeDirectScale, safeDirectMime);
    }
    if (mode === 'journey') {
      const jt = target as { studentName: string; history: StudentResult[] };
      return drawJourneyCanvas(jt.studentName, jt.history, safeDirectScale, 'image/jpeg');
    }
    return drawCertificateCanvas(target as StudentResult, arch, ratioStr, safeDirectScale, safeDirectMime);
  }

  const { html, W, H } = buildOpticalCertificateHtml(mode, target, arch, ratioStr, pageIdx, false);
  document.querySelectorAll('.tawhid-cap-sandbox').forEach((n) => n.remove());
  const sandbox = document.createElement('div');
  sandbox.className = 'tawhid-cap-sandbox';
  sandbox.style.cssText = 'position:fixed;left:-99999px;top:0;width:' + W + 'px;height:' + H + 'px;overflow:hidden;pointer-events:none;z-index:-1;direction:rtl;';
  sandbox.innerHTML = html;
  document.body.appendChild(sandbox);
  const node = sandbox.firstElementChild as HTMLElement | null;
  try {
    if (!node) throw new Error('Missing cert node');
    autoFitAwardNode(node);
    return await captureDomNodeCrisp(node, W, H, pixelRatio, mime);
  } catch (_) {
    const safePr = Math.min(pixelRatio, 2);
    if (mode === 'group') {
      const gt = target as { title: string; list: StudentResult[] };
      return drawPodiumCanvas(gt.title, gt.list, pageIdx, ratioStr, safePr, mime);
    }
    return drawCertificateCanvas(target as StudentResult, arch, ratioStr, safePr, mime);
  } finally {
    sandbox.remove();
  }
}
