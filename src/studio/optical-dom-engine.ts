import { toPng, toJpeg } from 'html-to-image';
import { appState, $, esc } from '../core/state';
import { dimsForRatio } from './layout-engine';
import { ensureFontsLoaded, renderPosterCanvas } from './renderer';
import { pickConceptIconSvg } from './concept-icons';
import type { PosterArchId, PosterSlide } from '../core/types';

let activeResizeObserver: ResizeObserver | null = null;

function formatSignaledText(raw: string): string {
  const safe = esc(raw || '');
  return safe.replace(/\*\*([^*]+)\*\*/g, '<span class="ab-hl">$1</span>');
}

function buildWorldSvgArtwork(
  arch: PosterArchId,
  W: number,
  H: number,
  pCol: string,
  aCol: string
): string {
  if (arch === 'heritage_gold') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;">' +
      '<defs>' +
      '<radialGradient id="hgGlow" cx="50%" cy="18%" r="60%"><stop offset="0%" stop-color="' + aCol + '" stop-opacity="0.22"/><stop offset="100%" stop-color="#000000" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="hgLine" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="' + aCol + '" stop-opacity="0"/><stop offset="50%" stop-color="' + aCol + '" stop-opacity="0.7"/><stop offset="100%" stop-color="' + aCol + '" stop-opacity="0"/></linearGradient>' +
      '</defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#hgGlow)"/>' +
      '<g transform="translate(' + (W - 140) + ',140)" opacity="0.12" stroke="' + aCol + '" fill="none" stroke-width="1.2">' +
      '<circle r="190"/><circle r="135"/><polygon points="0,-160 113,-113 160,0 113,113 0,160 -113,113 -160,0 -113,-113"/>' +
      '</g>' +
      '<line x1="64" y1="' + (H - 96) + '" x2="' + (W - 64) + '" y2="' + (H - 96) + '" stroke="url(#hgLine)" stroke-width="1.5"/>' +
      '</svg>'
    );
  }

  if (arch === 'keynote_3d') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;">' +
      '<defs>' +
      '<radialGradient id="knMesh1" cx="15%" cy="15%" r="55%"><stop offset="0%" stop-color="' + pCol + '" stop-opacity="0.34"/><stop offset="100%" stop-color="' + pCol + '" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="knMesh2" cx="88%" cy="82%" r="50%"><stop offset="0%" stop-color="' + aCol + '" stop-opacity="0.22"/><stop offset="100%" stop-color="' + aCol + '" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="knBeam" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="' + pCol + '" stop-opacity="0"/><stop offset="50%" stop-color="' + aCol + '" stop-opacity="0.85"/><stop offset="100%" stop-color="' + pCol + '" stop-opacity="0"/></linearGradient>' +
      '</defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#knMesh1)"/>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#knMesh2)"/>' +
      '<line x1="56" y1="' + (H - 92) + '" x2="' + (W - 56) + '" y2="' + (H - 92) + '" stroke="url(#knBeam)" stroke-width="2"/>' +
      '</svg>'
    );
  }

  if (arch === 'swiss_editorial' || arch === 'arabic_editorial') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;">' +
      '<defs>' +
      '<pattern id="edGrid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M 48 0 L 0 0 0 48" fill="none" stroke="currentColor" stroke-opacity="0.045" stroke-width="1"/></pattern>' +
      '</defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#edGrid)"/>' +
      '<circle cx="' + (W - 90) + '" cy="110" r="140" fill="' + pCol + '" opacity="0.08"/>' +
      '</svg>'
    );
  }

  if (arch === 'visual_roadmap') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;">' +
      '<defs>' +
      '<radialGradient id="rmGlow" cx="85%" cy="20%" r="55%"><stop offset="0%" stop-color="' + pCol + '" stop-opacity="0.28"/><stop offset="100%" stop-color="' + pCol + '" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#rmGlow)"/>' +
      '<path d="M ' + (W - 76) + ' 230 L ' + (W - 76) + ' ' + (H - 165) + '" stroke="' + pCol + '" stroke-opacity="0.28" stroke-width="3" stroke-dasharray="8 8"/>' +
      '</svg>'
    );
  }

  // visual_explainer & modern default
  return (
    '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;">' +
    '<defs>' +
    '<radialGradient id="veOrb1" cx="18%" cy="18%" r="45%"><stop offset="0%" stop-color="' + pCol + '" stop-opacity="0.26"/><stop offset="100%" stop-color="' + pCol + '" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="veOrb2" cx="85%" cy="85%" r="50%"><stop offset="0%" stop-color="' + aCol + '" stop-opacity="0.20"/><stop offset="100%" stop-color="' + aCol + '" stop-opacity="0"/></radialGradient>' +
    '</defs>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#veOrb1)"/>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#veOrb2)"/>' +
    '</svg>'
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

  const denseCls = blocks.length >= 6 ? ' ab-dense-7' : '';
  const gridCols = blocks.length <= 3 || arch === 'visual_roadmap' ? 'c1' : 'c2';
  const hasOddHero = gridCols === 'c2' && blocks.length % 2 === 1;
  const ce = editable ? ' contenteditable="true" spellcheck="false"' : '';

  const bgHtml = appState.studioBgDataUrl
    ? arch === 'keynote_3d'
      ? '<img class="ab-bg-photo" crossorigin="anonymous" style="height:48%;" src="' +
        appState.studioBgDataUrl +
        '" alt="" />' +
        '<div class="ab-bg-scrim" style="background:linear-gradient(180deg,rgba(7,11,22,' +
        (scrim * 0.42).toFixed(2) +
        ') 0%,rgba(7,11,22,0.92) 48%,#070B16 100%);"></div>'
      : '<img class="ab-bg-photo" crossorigin="anonymous" src="' +
        appState.studioBgDataUrl +
        '" alt="" />' +
        '<div
