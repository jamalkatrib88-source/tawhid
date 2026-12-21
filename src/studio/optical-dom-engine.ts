import { captureDomNodeCrisp } from '../core/safe-capture';
import { buildAdobeFluidWavesBgSvg, buildDisneyStorybookBgSvg } from '../awards/disney-adobe-art';
import { appState, $, esc } from '../core/state';
import { dimsForRatio } from './layout-engine';
import { ensureFontsLoaded, renderPosterCanvas } from './renderer';
import { pickConceptIconSvg } from './concept-icons';
import {
  buildDownArrowConnector,
  buildExplanatorySchematicSvg,
  buildInlineArrowBadge,
  resolveDiagramType,
  resolveVisualSchematic
} from './diagram-visuals';
import type { PosterArchId, PosterSlide } from '../core/types';

let activeResizeObserver: ResizeObserver | null = null;

function formatSignaledText(raw: string): string {
  const safe = esc(raw || '');
  return safe.replace(/\*\*([^*]+)\*\*/g, '<span class="ab-hl">$1</span>');
}

let odeSvgUidSeq = 0;
function nextOdeUid(): string {
  odeSvgUidSeq = (odeSvgUidSeq + 1) % 999999;
  return 'o' + odeSvgUidSeq;
}

function buildWorldSvgArtwork(
  arch: PosterArchId,
  W: number,
  H: number,
  pCol: string,
  aCol: string
): string {
  const u = nextOdeUid();
  if (arch === 'disney_story') {
    return buildDisneyStorybookBgSvg(W, H);
  }
  if (arch === 'adobe_fluid') {
    return buildAdobeFluidWavesBgSvg(W, H, '#EC4899', '#22D3EE', '#A855F7');
  }
  if (arch === 'bento_modern' || arch === 'swiss_editorial' || arch === 'infographic_ribbon') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;">' +
      '<path d="M0 0 L' + W + ' 0 L' + W + ' 175 C' + Math.round(W * 0.72) + ' 235, ' + Math.round(W * 0.32) + ' 105, 0 190 Z" fill="' + pCol + '" opacity="0.09"/>' +
      '<path d="M0 ' + H + ' L' + W + ' ' + H + ' L' + W + ' ' + (H - 135) + ' C' + Math.round(W * 0.68) + ' ' + (H - 210) + ', ' + Math.round(W * 0.3) + ' ' + (H - 85) + ', 0 ' + (H - 150) + ' Z" fill="' + aCol + '" opacity="0.11"/>' +
      '<circle cx="' + (W - 95) + '" cy="135" r="145" fill="' + aCol + '" opacity="0.09"/>' +
      '<circle cx="110" cy="' + (H - 170) + '" r="175" fill="' + pCol + '" opacity="0.07"/>' +
      '</svg>'
    );
  }
  if (arch === 'heritage_gold') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;">' +
      '<defs>' +
      '<radialGradient id="hgGlow_' + u + '" cx="50%" cy="18%" r="60%"><stop offset="0%" stop-color="' + aCol + '" stop-opacity="0.22"/><stop offset="100%" stop-color="#000000" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="hgLine_' + u + '" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="' + aCol + '" stop-opacity="0"/><stop offset="50%" stop-color="' + aCol + '" stop-opacity="0.7"/><stop offset="100%" stop-color="' + aCol + '" stop-opacity="0"/></linearGradient>' +
      '</defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#hgGlow_' + u + ')"/>' +
      '<g transform="translate(' + (W - 140) + ',140)" opacity="0.12" stroke="' + aCol + '" fill="none" stroke-width="1.2">' +
      '<circle r="190"/><circle r="135"/><polygon points="0,-160 113,-113 160,0 113,113 0,160 -113,113 -160,0 -113,-113"/>' +
      '</g>' +
      '<line x1="64" y1="' + (H - 96) + '" x2="' + (W - 64) + '" y2="' + (H - 96) + '" stroke="url(#hgLine_' + u + ')" stroke-width="1.5"/>' +
      '</svg>'
    );
  }

  if (arch === 'keynote_3d') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;">' +
      '<defs>' +
      '<radialGradient id="knMesh1_' + u + '" cx="15%" cy="15%" r="55%"><stop offset="0%" stop-color="' + pCol + '" stop-opacity="0.34"/><stop offset="100%" stop-color="' + pCol + '" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="knMesh2_' + u + '" cx="88%" cy="82%" r="50%"><stop offset="0%" stop-color="' + aCol + '" stop-opacity="0.22"/><stop offset="100%" stop-color="' + aCol + '" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="knBeam_' + u + '" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="' + pCol + '" stop-opacity="0"/><stop offset="50%" stop-color="' + aCol + '" stop-opacity="0.85"/><stop offset="100%" stop-color="' + pCol + '" stop-opacity="0"/></linearGradient>' +
      '</defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#knMesh1_' + u + ')"/>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#knMesh2_' + u + ')"/>' +
      '<line x1="56" y1="' + (H - 92) + '" x2="' + (W - 56) + '" y2="' + (H - 92) + '" stroke="url(#knBeam_' + u + ')" stroke-width="2"/>' +
      '</svg>'
    );
  }

  if (arch === 'arabic_editorial') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;">' +
      '<defs>' +
      '<pattern id="edGrid_' + u + '" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M 48 0 L 0 0 0 48" fill="none" stroke="currentColor" stroke-opacity="0.04" stroke-width="1"/></pattern>' +
      '</defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#edGrid_' + u + ')"/>' +
      '<circle cx="' + (W - 90) + '" cy="110" r="140" fill="' + pCol + '" opacity="0.07"/>' +
      '</svg>'
    );
  }

  if (arch === 'minimal_pastel') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;">' +
      '<circle cx="110" cy="120" r="190" fill="#FDE68A" opacity="0.24"/>' +
      '<circle cx="' + (W - 90) + '" cy="' + (H - 130) + '" r="220" fill="#A7F3D0" opacity="0.22"/>' +
      '<circle cx="' + (W - 150) + '" cy="150" r="120" fill="#BFDBFE" opacity="0.22"/>' +
      '</svg>'
    );
  }

  if (arch === 'bold_typo') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;">' +
      '<rect x="0" y="0" width="' + W + '" height="14" fill="#FACC15"/>' +
      '<rect x="0" y="' + (H - 14) + '" width="' + W + '" height="14" fill="#FACC15"/>' +
      '</svg>'
    );
  }

  if (arch === 'dark_neon_pro') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;">' +
      '<defs>' +
      '<radialGradient id="dnOrb1_' + u + '" cx="12%" cy="12%" r="52%"><stop offset="0%" stop-color="#22D3EE" stop-opacity="0.28"/><stop offset="100%" stop-color="#050712" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="dnOrb2_' + u + '" cx="88%" cy="86%" r="52%"><stop offset="0%" stop-color="#A855F7" stop-opacity="0.26"/><stop offset="100%" stop-color="#050712" stop-opacity="0"/></radialGradient>' +
      '<pattern id="dnDots_' + u + '" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="#22D3EE" fill-opacity="0.12"/></pattern>' +
      '</defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#dnDots_' + u + ')"/>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#dnOrb1_' + u + ')"/>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#dnOrb2_' + u + ')"/>' +
      '</svg>'
    );
  }

  if (arch === 'visual_roadmap') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;">' +
      '<defs>' +
      '<radialGradient id="rmGlow_' + u + '" cx="85%" cy="20%" r="55%"><stop offset="0%" stop-color="' + pCol + '" stop-opacity="0.28"/><stop offset="100%" stop-color="' + pCol + '" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#rmGlow_' + u + ')"/>' +
      '<path d="M ' + (W - 76) + ' 230 L ' + (W - 76) + ' ' + (H - 165) + '" stroke="' + pCol + '" stroke-opacity="0.28" stroke-width="3" stroke-dasharray="8 8"/>' +
      '</svg>'
    );
  }

  return (
    '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;">' +
    '<defs>' +
    '<radialGradient id="veOrb1_' + u + '" cx="18%" cy="18%" r="45%"><stop offset="0%" stop-color="' + pCol + '" stop-opacity="0.26"/><stop offset="100%" stop-color="' + pCol + '" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="veOrb2_' + u + '" cx="85%" cy="85%" r="50%"><stop offset="0%" stop-color="' + aCol + '" stop-opacity="0.20"/><stop offset="100%" stop-color="' + aCol + '" stop-opacity="0"/></radialGradient>' +
    '</defs>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#veOrb1_' + u + ')"/>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#veOrb2_' + u + ')"/>' +
    '</svg>'
  );
}

function getDensityClass(count: number): string {
  if (count <= 1) return ' ab-n-1';
  if (count === 2) return ' ab-n-2';
  if (count === 3) return ' ab-n-3';
  if (count === 4) return ' ab-n-4';
  if (count <= 6) return ' ab-n-56';
  return ' ab-n-7p ab-dense-7';
}


function formatAccentHeading(raw: string): string {
  const safe = esc(raw || '');
  return safe.replace(/\*([^*\n]{1,42})\*/g, '<span class="ab-word-accent">$1</span>');
}

function resolvePhotoLutFilter(lut?: string): string {
  switch (lut) {
    case 'warm_gold': return 'contrast(1.06) saturate(1.22) sepia(0.18) brightness(1.03)';
    case 'crimson_luxe': return 'contrast(1.14) saturate(1.28) hue-rotate(-8deg) brightness(0.98)';
    case 'cinema_teal': return 'contrast(1.12) saturate(1.15) hue-rotate(8deg) brightness(0.96)';
    case 'bright_pop': return 'contrast(1.08) saturate(1.36) brightness(1.07)';
    case 'pastel_soft': return 'contrast(0.92) saturate(0.88) brightness(1.10)';
    case 'noir_gold': return 'grayscale(0.75) sepia(0.28) contrast(1.20) brightness(0.95)';
    default: return '';
  }
}

function buildLightingOverlayHtml(fx: string | undefined, W: number, H: number, pCol: string, aCol: string): string {
  const u = nextOdeUid();
  if (!fx || fx === 'none') return '';
  if (fx === 'rim') {
    return (
      '<svg class="ab-light-fx" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><radialGradient id="lfxRim1_' + u + '" cx="8%" cy="10%" r="48%"><stop offset="0%" stop-color="' + aCol + '" stop-opacity="0.46"/><stop offset="100%" stop-color="' + aCol + '" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="lfxRim2_' + u + '" cx="92%" cy="88%" r="48%"><stop offset="0%" stop-color="' + pCol + '" stop-opacity="0.42"/><stop offset="100%" stop-color="' + pCol + '" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#lfxRim1_' + u + ')"/>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#lfxRim2_' + u + ')"/></svg>'
    );
  }
  if (fx === 'godrays') {
    return (
      '<svg class="ab-light-fx" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="lfxRay_' + u + '" x1="0%" y1="0%" x2="80%" y2="100%"><stop offset="0%" stop-color="#FFFBEB" stop-opacity="0.28"/><stop offset="55%" stop-color="' + aCol + '" stop-opacity="0.10"/><stop offset="100%" stop-color="' + aCol + '" stop-opacity="0"/></linearGradient></defs>' +
      '<polygon points="0,0 ' + Math.round(W * 0.42) + ',0 ' + Math.round(W * 0.85) + ',' + H + ' ' + Math.round(W * 0.25) + ',' + H + '" fill="url(#lfxRay_' + u + ')"/>' +
      '<polygon points="' + Math.round(W * 0.52) + ',0 ' + Math.round(W * 0.78) + ',0 ' + W + ',' + Math.round(H * 0.75) + ' ' + Math.round(W * 0.72) + ',' + H + '" fill="url(#lfxRay_' + u + ')" opacity="0.65"/></svg>'
    );
  }
  if (fx === 'bokeh') {
    return (
      '<svg class="ab-light-fx" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<circle cx="' + Math.round(W * 0.14) + '" cy="' + Math.round(H * 0.16) + '" r="88" fill="' + aCol + '" opacity="0.18"/>' +
      '<circle cx="' + Math.round(W * 0.86) + '" cy="' + Math.round(H * 0.22) + '" r="64" fill="' + pCol + '" opacity="0.17"/>' +
      '<circle cx="' + Math.round(W * 0.22) + '" cy="' + Math.round(H * 0.82) + '" r="110" fill="' + pCol + '" opacity="0.15"/>' +
      '<circle cx="' + Math.round(W * 0.78) + '" cy="' + Math.round(H * 0.78) + '" r="76" fill="' + aCol + '" opacity="0.20"/>' +
      '<circle cx="' + Math.round(W * 0.52) + '" cy="' + Math.round(H * 0.12) + '" r="42" fill="#FFFBEB" opacity="0.16"/></svg>'
    );
  }
  if (fx === 'aurora') {
    return (
      '<svg class="ab-light-fx" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="lfxAur_' + u + '" x1="0%" y1="0%" x2="100%" y2="40%"><stop offset="0%" stop-color="' + pCol + '" stop-opacity="0.30"/><stop offset="50%" stop-color="' + aCol + '" stop-opacity="0.24"/><stop offset="100%" stop-color="#F43F5E" stop-opacity="0.22"/></linearGradient></defs>' +
      '<path d="M0,' + Math.round(H * 0.18) + ' Q' + Math.round(W * 0.35) + ',' + Math.round(H * 0.04) + ' ' + Math.round(W * 0.68) + ',' + Math.round(H * 0.22) + ' T' + W + ',' + Math.round(H * 0.12) + ' L' + W + ',0 L0,0 Z" fill="url(#lfxAur_' + u + ')"/></svg>'
    );
  }
  if (fx === 'gold_dust') {
    const dots = [
      [0.12, 0.14, 4], [0.24, 0.09, 2.5], [0.44, 0.16, 3.5], [0.76, 0.11, 5], [0.89, 0.22, 3],
      [0.15, 0.76, 4.5], [0.33, 0.88, 3], [0.68, 0.84, 5], [0.86, 0.72, 3.5], [0.92, 0.90, 4]
    ].map(([rx, ry, r]) => '<circle cx="' + Math.round(W * rx) + '" cy="' + Math.round(H * ry) + '" r="' + r + '" fill="#FDE68A" opacity="0.72"/>').join('');
    return '<svg class="ab-light-fx" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' + dots + '</svg>';
  }
  if (fx === 'grain') {
    return '<div class="ab-grain ab-grain-strong"></div>';
  }
  return '';
}

function buildGoldenBrandBadgeHtml(mode: string | undefined, sigName: string): string {
  const u = nextOdeUid();
  if (mode !== 'fb_gold' && mode !== 'camera_gold') return '';
  const iconSvg = mode === 'fb_gold'
    ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="url(#gFbGold_' + u + ')" stroke="#FFF5CC" stroke-width="1.2"/><path d="M13.6 19v-6.2h2.1l.3-2.4h-2.4V8.8c0-.7.2-1.2 1.2-1.2h1.3V5.4c-.2 0-1-.1-1.9-.1-1.9 0-3.2 1.2-3.2 3.3v1.8H8.9v2.4h2.1V19h2.6z" fill="#0B1324"/><defs><linearGradient id="gFbGold_' + u + '" x1="0" y1="0" x2="24" y2="24"><stop offset="0%" stop-color="#FDE68A"/><stop offset="50%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#B45309"/></linearGradient></defs></svg>'
    : '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="2" y="5" width="20" height="15" rx="4" stroke="#FDE68A" stroke-width="2" fill="rgba(245,196,81,0.16)"/><circle cx="12" cy="12.5" r="3.6" stroke="#F5C451" stroke-width="2"/><path d="M8.5 5L10 3h4l1.5 2" stroke="#FDE68A" stroke-width="1.8"/></svg>';
  return (
    '<div class="ab-gold-brand-corner" dir="rtl">' +
    '<span class="ab-gold-sig-text">' + esc(sigName || 'جمال خالد قطريب') + '</span>' +
    iconSvg +
    '</div>'
  );
}

export function buildArtboardHtml(
  slideIdx: number,
  editable = true
): { html: string; W: number; H: number } {
  const sl: PosterSlide | undefined = appState.studioSlides[slideIdx];
  const ratio = $<HTMLSelectElement>('st-ratio')?.value || '4:5';
  const { W, H } = dimsForRatio(ratio);
  if (!sl) return { html: '', W, H };

  const arch: PosterArchId = appState.studioArch || 'keynote_3d';
  const blocks = Array.isArray(sl.blocks) ? sl.blocks.slice(0, 10) : [];
  const total = appState.studioSlides.length;
  const fontChoice = $<HTMLSelectElement>('st-font')?.value || 'Cairo';
  const scrim = Number($<HTMLSelectElement>('st-scrim')?.value || 0.68);
  const fScale = sl.fontScale || 1;
  const offX = sl.offsetX || 0;
  const offY = sl.offsetY || 0;
  const dynPrimary = appState.customBrandPrimary || appState.extractedPalette?.primary || '#38BDF8';
  const dynAccent = appState.customBrandAccent || appState.extractedPalette?.accent || '#F5C451';
  const vis = appState.studioElements || { showHeader: true, showStatBox: true, showTakeaway: true, showSignature: true };

  const diagramMode = resolveDiagramType(sl);
  const visualId = resolveVisualSchematic(sl);
  const densityCls = getDensityClass(blocks.length);
  const ce = editable ? ' contenteditable="true" spellcheck="false"' : '';

  const effectiveBg = sl.bgDataUrl || appState.studioBgDataUrl || '';
  const photoLutCss = resolvePhotoLutFilter(sl.photoLut);
  const bgPosY = sl.bgFocusY === 'top' ? 'center top' : sl.bgFocusY === 'bottom' ? 'center bottom' : 'center center';
  const scrimMode = sl.scrimMode || 'smart_local';
  const photoExtraStyle = 'object-position:' + bgPosY + ';' + (photoLutCss ? 'filter:' + photoLutCss + ';' : '');

  let scrimCss = '';
  if (scrimMode === 'none') {
    scrimCss = 'background:transparent;';
  } else if (scrimMode === 'vignette') {
    scrimCss = 'background:radial-gradient(ellipse at 50% 44%,rgba(7,11,22,0.08) 0%,rgba(7,11,22,' + (scrim * 0.82).toFixed(2) + ') 100%);';
  } else if (scrimMode === 'smart_local') {
    scrimCss = arch === 'keynote_3d'
      ? 'background:linear-gradient(180deg,rgba(7,11,22,' + (scrim * 0.26).toFixed(2) + ') 0%,rgba(7,11,22,0.78) 52%,#070B16 100%);'
      : 'background:linear-gradient(180deg,rgba(7,11,22,' + (scrim * 0.56).toFixed(2) + ') 0%,rgba(7,11,22,' + (scrim * 0.22).toFixed(2) + ') 44%,rgba(7,11,22,' + (scrim * 0.72).toFixed(2) + ') 100%);';
  } else {
    scrimCss = 'background:linear-gradient(180deg,rgba(7,11,22,' + (scrim * 0.65).toFixed(2) + ') 0%,rgba(7,11,22,' + Math.min(0.94, scrim + 0.16).toFixed(2) + ') 100%);';
  }

  const bgHtml = effectiveBg
    ? '<img class="ab-bg-photo" crossorigin="anonymous" style="' + (arch === 'keynote_3d' ? 'height:50%;' : '') + photoExtraStyle + '" src="' +
      effectiveBg +
      '" alt="" />' +
      '<div class="ab-bg-scrim" style="' + scrimCss + '"></div>'
    : '';

  const titleFontChoice = sl.titleFont || fontChoice;
  const textFxCls = sl.textFx && sl.textFx !== 'none' ? ' ab-tfx-' + sl.textFx : '';
  const matCls = sl.cardMaterial && sl.cardMaterial !== 'default' ? ' ab-mat-' + sl.cardMaterial : '';
  const lightingHtml = buildLightingOverlayHtml(sl.lightingFx, W, H, dynPrimary, dynAccent);
  const freeLayersHtml = Array.isArray(sl.customLayers) && sl.customLayers.length
    ? sl.customLayers.map((ly) =>
        '<div class="ab-free-layer" style="left:' + ly.x + '%;top:' + ly.y + '%;font-size:' + ly.size + 'px;color:' + esc(ly.color) +
        ';background:' + esc(ly.bg || 'rgba(15,23,42,0.82)') + ';transform:translate(-50%,-50%) rotate(' + (ly.rotate || 0) + 'deg);">' +
        esc(ly.text) + '</div>'
      ).join('')
    : '';
  const safeGuidesHtml = editable && appState.studioSafeGuides
    ? '<div class="ab-safe-guides" aria-hidden="true"><span class="ab-sg-lbl">منطقة أمان فيسبوك وريلز (لا تُطبع بالتصدير)</span></div>'
    : '';
  const goldCornerHtml = buildGoldenBrandBadgeHtml(sl.brandSignatureMode, appState.settings.signature || 'جمال خالد قطريب');

  const shieldSvg =
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2L4 5v6c0 5.5 3.4 10.2 8 11 4.6-.8 8-5.5 8-11V5l-8-3z"/><path d="M9 12l2 2 4-4"/></svg>';

  const schematicSvg = sl.layout !== 'cover' && visualId !== 'none' && blocks.length <= 6
    ? '<div class="ab-schematic-banner">' + buildExplanatorySchematicSvg(visualId, dynPrimary, dynAccent, blocks.length) + '</div>'
    : '';

  const renderCardHtml = (bk: PosterSlide['blocks'][number], idx: number, extraCls = '') => {
    const icoSvg = pickConceptIconSvg(bk.icon, (bk.title || '') + ' ' + (bk.text || ''), idx);
    const numDisp = String(idx + 1).padStart(2, '0');
    const causeArrow = diagramMode === 'cause_effect' ? buildInlineArrowBadge(dynAccent) : '';
    const exampleHtml = bk.example
      ? '<div class="ab-example-pill"><span class="ab-ex-tag">مثال</span><span class="ab-editable" data-bidx="' + idx + '" data-bfield="example" data-raw="' + esc(bk.example) + '"' + ce + '>' + formatSignaledText(bk.example) + '</span></div>'
      : '';
    return (
      '<div class="ab-card' + extraCls + '">' +
      '<span class="ab-bg-num" aria-hidden="true">' + numDisp + '</span>' +
      '<div class="ab-ico-badge">' + icoSvg + '<span class="ab-num-tag">' + numDisp + '</span></div>' +
      '<div class="ab-card-body">' +
      '<h3 class="ab-ctitle ab-editable" data-bidx="' + idx + '" data-bfield="title" data-raw="' + esc(bk.title) + '"' + ce + '>' +
      formatSignaledText(bk.title) +
      '</h3>' +
      (bk.text
        ? '<p class="ab-ctext ab-editable" data-bidx="' + idx + '" data-bfield="text" data-raw="' + esc(bk.text) + '"' + ce + '>' +
          causeArrow + formatSignaledText(bk.text) +
          '</p>'
        : '') +
      exampleHtml +
      '</div></div>'
    );
  };

  let bodyHtml = '';
  if (sl.layout === 'cover') {
    const covVisual = buildExplanatorySchematicSvg(
      visualId === 'none' ? 'spotlight' : visualId,
      dynPrimary,
      dynAccent,
      3
    );
    bodyHtml =
      '<div class="ab-cover-wrap">' +
      (sl.tag
        ? '<span class="ab-kicker ab-editable" data-field="tag"' + ce + '>' + esc(sl.tag) + '</span>'
        : '') +
      '<h1 class="ab-h1 ab-cover-h1' + textFxCls + ' ab-editable" data-field="heading"' + ce + '>' + formatAccentHeading(sl.heading) + '</h1>' +
      '<div class="ab-cover-divider"></div>' +
      (sl.subtitle
        ? '<p class="ab-sub ab-cover-sub ab-editable" data-field="subtitle"' + ce + '>' + esc(sl.subtitle) + '</p>'
        : '') +
      '<div class="ab-schematic-banner ab-cover-visual">' + covVisual + '</div>' +
      '</div>';
  } else {
    let innerBody = '';

    if (diagramMode === 'flow_arrows' && blocks.length >= 2 && blocks.length <= 5) {
      innerBody =
        '<div class="ab-flow-stack">' +
        blocks
          .map((bk, idx) =>
            renderCardHtml(bk, idx, ' ab-flow-node') +
            (idx < blocks.length - 1 ? buildDownArrowConnector(dynAccent) : '')
          )
          .join('') +
        '</div>';
    } else if (diagramMode === 'compare_vs' && blocks.length >= 2 && blocks.length <= 6) {
      innerBody =
        '<div class="ab-compare-wrap">' +
        '<div class="ab-vs-badge" aria-hidden="true">VS</div>' +
        '<div class="ab-grid c2 ab-compare-grid">' +
        blocks.map((bk, idx) => renderCardHtml(bk, idx, idx % 2 === 0 ? ' ab-cmp-r' : ' ab-cmp-l')).join('') +
        '</div></div>';
    } else if (diagramMode === 'mind_map' && blocks.length >= 2 && blocks.length <= 6) {
      innerBody =
        '<div class="ab-mindmap-wrap">' +
        '<div class="ab-mind-hub">' +
        '<span class="ab-mind-hub-dot"></span>' +
        '<span>' + esc(sl.heading || 'الفكرة المركزية') + '</span>' +
        '</div>' +
        buildDownArrowConnector(dynPrimary) +
        '<div class="ab-grid c2 ab-mind-branches">' +
        blocks.map((bk, idx) => renderCardHtml(bk, idx, ' ab-mind-node')).join('') +
        '</div></div>';
    } else if (diagramMode === 'hierarchy_steps' && blocks.length >= 2 && blocks.length <= 6) {
      innerBody =
        '<div class="ab-steps-stack">' +
        blocks
          .map((bk, idx) =>
            '<div class="ab-step-row" style="--step-i:' + idx + ';">' +
            renderCardHtml(bk, idx, ' ab-step-card') +
            '</div>'
          )
          .join('') +
        '</div>';
    } else {
      const gridCols = blocks.length <= 3 || arch === 'visual_roadmap' || diagramMode === 'cause_effect' ? 'c1' : 'c2';
      const hasOddHero = (gridCols === 'c2' && blocks.length % 2 === 1) || (arch === 'bento_modern' && blocks.length >= 4);
      const cardsHtml = blocks
        .map((bk, idx) => renderCardHtml(bk, idx, hasOddHero && idx === 0 ? ' ab-item-hero' : ''))
        .join('');
      innerBody =
        '<div class="ab-grid ' + gridCols + (blocks.length >= 7 ? ' dense' : '') + '">' +
        cardsHtml +
        '</div>';
    }

    bodyHtml =
      '<div class="ab-hero">' +
      '<div class="ab-hero-main">' +
      (sl.tag
        ? '<span class="ab-kicker ab-editable" data-field="tag"' + ce + '>' + esc(sl.tag) + '</span>'
        : '') +
      '<h1 class="ab-h1' + textFxCls + ' ab-editable" data-field="heading"' + ce + '>' + formatAccentHeading(sl.heading) + '</h1>' +
      (sl.subtitle && blocks.length <= 5
        ? '<p class="ab-sub ab-editable" data-field="subtitle"' + ce + '>' + esc(sl.subtitle) + '</p>'
        : '') +
      '</div>' +
      (vis.showStatBox !== false && blocks.length >= 2
        ? '<div class="ab-stat-box"><div class="ab-stat-num">' +
          String(blocks.length).padStart(2, '0') +
          '</div><div class="ab-stat-lbl">' +
          esc((sl.heroStat || 'محاور أساسية').replace(/^\d+\s*/, '').slice(0, 16) || 'محاور') +
          '</div></div>'
        : '') +
      '</div>' +
      schematicSvg +
      '<div class="ab-body ab-diag-' + diagramMode + '">' +
      innerBody +
      '</div>';
  }

  const signHtml = appState.settings.signatureDataUrl
    ? '<img class="ab-sign-img" src="' + appState.settings.signatureDataUrl + '" alt="توقيع المعلم" />'
    : '<span class="ab-sign-name">' + esc(appState.settings.signature) + '</span>';

  const issueLabel = total > 1 ? slideIdx + 1 + ' / ' + total : 'إصدار ٢٠٢٧';
  const rootStyle =
    'width:' + W + 'px;height:' + H + 'px;' +
    '--ab-primary:' + dynPrimary + ';--ab-accent:' + dynAccent + ';--ab-fscale:' + fScale.toFixed(2) + ';' +
    "--ab-title-font:'" + titleFontChoice + "','Cairo','Amiri',serif;" +
    "font-family:'" + fontChoice + "','Cairo','IBM Plex Sans Arabic',sans-serif;";

  const layerTransform =
    offX || offY ? ' style="transform:translate(' + offX + 'px,' + offY + 'px);"' : '';

  const mastHtml = vis.showHeader !== false
    ? '<div class="ab-mast">' +
      '<div class="ab-brand"><span class="ab-brand-badge">' + shieldSvg + '</span><span>' + esc(appState.settings.schoolName) + '</span></div>' +
      '<div class="ab-issue">' + issueLabel + '</div>' +
      '</div>'
    : '';

  const footInner =
    (vis.showTakeaway !== false && sl.takeaway
      ? '<div class="ab-recall"><span class="ab-recall-tag">تحدّي التذكّر</span><span class="ab-editable" data-field="takeaway"' + ce + ' style="flex:1;text-align:center;">' +
        formatSignaledText(sl.takeaway) +
        '</span></div>'
      : '') +
    (vis.showSignature !== false
      ? '<div class="ab-sign-row"><span class="ab-foot-sub">' +
        esc($<HTMLInputElement>('st-subject')?.value.trim() || appState.settings.schoolName) +
        '</span>' +
        signHtml +
        '</div>'
      : '');

  const html =
    '<div id="st-artboard-root" dir="rtl" class="ab-root ab-modern ab-' + arch + densityCls + matCls + '" style="' + rootStyle + '">' +
    bgHtml +
    (editable ? '<div class="ab-grain"></div>' : '') +
    buildWorldSvgArtwork(arch, W, H, dynPrimary, dynAccent) +
    lightingHtml +
    '<div class="ab-layer"' + layerTransform + '>' +
    mastHtml +
    bodyHtml +
    (footInner ? '<div class="ab-foot">' + footInner + '</div>' : '') +
    '</div>' +
    freeLayersHtml +
    goldCornerHtml +
    safeGuidesHtml +
    '</div>';

  return { html, W, H };
}

export function mountLiveArtboard(
  slideIdx: number,
  onBeforeEdit?: () => void,
  onLiveMutate?: () => void
): void {
  const host = $('st-artboard-host');
  if (!host) return;
  const { html, W, H } = buildArtboardHtml(slideIdx, true);
  host.innerHTML = html;

  const root = $('st-artboard-root');
  if (!root) return;

  const fitScale = () => {
    const availW = Math.max(240, host.clientWidth || 340);
    const sc = availW / W;
    root.style.transform = 'scale(' + sc.toFixed(5) + ')';
    host.style.height = Math.round(H * sc) + 'px';
  };
  fitScale();
  requestAnimationFrame(fitScale);

  if (activeResizeObserver) activeResizeObserver.disconnect();
  if (typeof ResizeObserver !== 'undefined') {
    activeResizeObserver = new ResizeObserver(() => fitScale());
    activeResizeObserver.observe(host);
  }

  const sl = appState.studioSlides[slideIdx];
  if (sl) {
    root.querySelectorAll<HTMLElement>('.ab-editable').forEach((el) => {
      el.addEventListener('paste', (ev) => {
        ev.preventDefault();
        const plain = ev.clipboardData?.getData('text/plain') || '';
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
          const range = sel.getRangeAt(0);
          range.deleteContents();
          const txtNode = document.createTextNode(plain);
          range.insertNode(txtNode);
          range.setStartAfter(txtNode);
          range.collapse(true);
          sel.removeAllRanges();
          sel.addRange(range);
        } else {
          el.textContent = (el.textContent || '') + plain;
        }
      });
      el.addEventListener('focus', () => {
        onBeforeEdit?.();
        const raw = el.getAttribute('data-raw');
        if (raw !== null) el.textContent = raw;
      });
      el.addEventListener('blur', () => {
        const fld = el.getAttribute('data-field');
        const bidx = el.getAttribute('data-bidx');
        const bfld = el.getAttribute('data-bfield');
        const val = (el.textContent || '').trim();
        if (fld === 'heading') sl.heading = val;
        else if (fld === 'subtitle') sl.subtitle = val;
        else if (fld === 'tag') sl.tag = val;
        else if (fld === 'takeaway') sl.takeaway = val;
        else if (bidx !== null && bfld) {
          const i = Number(bidx);
          if (sl.blocks[i]) {
            if (bfld === 'title') sl.blocks[i].title = val;
            else if (bfld === 'text') sl.blocks[i].text = val;
            else if (bfld === 'example') sl.blocks[i].example = val;
          }
        }
        el.setAttribute('data-raw', val);
        el.innerHTML = formatSignaledText(val);
        onLiveMutate?.();
      });
    });
  }
}

export async function captureArtboardToDataUrl(
  slideIdx: number,
  mime: 'image/png' | 'image/jpeg' = 'image/png',
  pixelRatio = 2
): Promise<{ dataUrl: string; W: number; H: number }> {
  await ensureFontsLoaded();
  try {
    if (document.fonts) {
      await Promise.race([
        Promise.all([
          document.fonts.load('700 28px "IBM Plex Sans Arabic"'),
          document.fonts.load('700 32px Amiri'),
          document.fonts.ready
        ]),
        new Promise<void>((res) => setTimeout(res, 1000))
      ]);
    }
  } catch (_) {}

  const { html, W, H } = buildArtboardHtml(slideIdx, false);
  const sandbox = document.createElement('div');
  sandbox.style.cssText =
    'position:fixed;left:-99999px;top:0;width:' + W + 'px;height:' + H + 'px;overflow:hidden;pointer-events:none;z-index:-1;';
  sandbox.innerHTML = html;
  document.body.appendChild(sandbox);
  const node = sandbox.firstElementChild as HTMLElement | null;

  try {
    if (!node) throw new Error('Artboard node missing');
    return await captureDomNodeCrisp(node, W, H, pixelRatio, mime);
  } catch (_) {
    return renderPosterCanvas(slideIdx, Math.min(pixelRatio, 3), mime, 0.96);
  } finally {
    sandbox.remove();
  }
}

export async function captureWhatsAppStickerCutout(slideIdx: number): Promise<string> {
  await ensureFontsLoaded();
  const sl: PosterSlide | undefined = appState.studioSlides[slideIdx];
  const heading = (sl?.heading || 'مدرسة التوحيد').trim();
  const sub = (sl?.subtitle || sl?.blocks?.[0]?.title || '').trim();
  const dynAccent = appState.customBrandAccent || appState.extractedPalette?.accent || '#F5C451';
  const dynPrimary = appState.customBrandPrimary || appState.extractedPalette?.primary || '#DC2626';
  const titleFont = sl?.titleFont || 'Aref Ruqaa';

  const sandbox = document.createElement('div');
  sandbox.style.cssText = 'position:fixed;left:-99999px;top:0;width:512px;height:512px;pointer-events:none;z-index:-1;';
  sandbox.innerHTML =
    '<div dir="rtl" style="width:512px;height:512px;display:flex;align-items:center;justify-content:center;padding:26px;background:transparent;">' +
    '<div style="width:100%;padding:34px 28px;border-radius:42px;background:linear-gradient(145deg,' + dynPrimary + ' 0%,#0F172A 100%);border:9px solid #FFFFFF;box-shadow:0 18px 34px rgba(0,0,0,0.38);text-align:center;position:relative;">' +
    '<div style="font-family:\'' + titleFont + '\',Cairo,sans-serif;font-size:44px;font-weight:900;line-height:1.3;color:#FFFBEB;text-shadow:0 4px 0 rgba(0,0,0,0.45);">' +
    formatAccentHeading(heading) +
    '</div>' +
    (sub ? '<div style="margin-top:14px;font-family:Cairo,sans-serif;font-size:21px;font-weight:800;color:' + dynAccent + ';line-height:1.4;">' + esc(sub.slice(0, 72)) + '</div>' : '') +
    '<div style="margin-top:16px;font-family:\'Aref Ruqaa\',Cairo,serif;font-size:18px;font-weight:700;color:#FDE68A;">' + esc(appState.settings.signature || 'جمال خالد قطريب') + '</div>' +
    '</div></div>';
  document.body.appendChild(sandbox);
  const node = sandbox.firstElementChild as HTMLElement | null;
  try {
    if (!node) throw new Error('Missing sticker node');
    const out = await captureDomNodeCrisp(node, 512, 512, 1, 'image/png');
    return out.dataUrl;
  } finally {
    sandbox.remove();
  }
}
