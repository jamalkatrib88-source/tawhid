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

function buildWorldSvgArtwork(arch: PosterArchId, W: number, H: number): string {
  if (arch === 'heritage_gold') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;">' +
      '<rect x="18" y="18" width="' + (W - 36) + '" height="' + (H - 36) + '" rx="14" fill="none" stroke="rgba(245,196,81,0.58)" stroke-width="2.5"/>' +
      '<rect x="28" y="28" width="' + (W - 56) + '" height="' + (H - 56) + '" rx="8" fill="none" stroke="rgba(245,196,81,0.24)" stroke-width="1"/>' +
      '<g transform="translate(' + (W / 2) + ',230)" opacity="0.14" stroke="#F5C451" fill="none" stroke-width="1.5">' +
      '<circle r="200"/><circle r="145"/><rect x="-125" y="-125" width="250" height="250"/>' +
      '<rect x="-125" y="-125" width="250" height="250" transform="rotate(45)"/>' +
      '</g></svg>'
    );
  }
  if (arch === 'keynote_3d') {
    const pCol = appState.extractedPalette?.primary || '#38BDF8';
    const aCol = appState.extractedPalette?.accent || '#F5C451';
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;">' +
      '<defs>' +
      '<radialGradient id="knOrb" cx="35%" cy="30%" r="65%"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.88"/><stop offset="32%" stop-color="' + pCol + '" stop-opacity="0.65"/><stop offset="100%" stop-color="#0B1D42" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="knLine" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#E879F9" stop-opacity="0"/><stop offset="50%" stop-color="' + aCol + '" stop-opacity="0.85"/><stop offset="100%" stop-color="' + pCol + '" stop-opacity="0"/></linearGradient>' +
      '</defs>' +
      '<ellipse cx="180" cy="180" rx="185" ry="44" fill="none" stroke="' + aCol + '" stroke-width="2.5" opacity="0.42" transform="rotate(-15 180 180)"/>' +
      '<circle cx="180" cy="180" r="88" fill="url(#knOrb)" opacity="0.52"/>' +
      '<line x1="40" y1="' + (H - 68) + '" x2="' + (W - 40) + '" y2="' + (H - 68) + '" stroke="url(#knLine)" stroke-width="3"/>' +
      '</svg>'
    );
  }
  if (arch === 'visual_explainer') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;">' +
      '<circle cx="105" cy="135" r="170" fill="#38BDF8" opacity="0.09"/>' +
      '<circle cx="' + (W - 90) + '" cy="' + (H - 210) + '" r="210" fill="#E879F9" opacity="0.09"/>' +
      '</svg>'
    );
  }
  return '';
}

export function buildArtboardHtml(slideIdx: number, editable = true): { html: string; W: number; H: number } {
  const sl: PosterSlide | undefined = appState.studioSlides[slideIdx];
  const ratio = ($<HTMLSelectElement>('st-ratio')?.value) || '4:5';
  const { W, H } = dimsForRatio(ratio);
  if (!sl) return { html: '', W, H };

  const arch: PosterArchId = appState.studioArch || 'keynote_3d';
  const blocks = Array.isArray(sl.blocks) ? sl.blocks.slice(0, 10) : [];
  const total = appState.studioSlides.length;
  const fontChoice = ($<HTMLSelectElement>('st-font')?.value) || 'Cairo';
  const scrim = Number($<HTMLSelectElement>('st-scrim')?.value || 0.68);
  const fScale = sl.fontScale || 1;
  const offX = sl.offsetX || 0, offY = sl.offsetY || 0;
  const dynPrimary = appState.customBrandPrimary || appState.extractedPalette?.primary || '#38BDF8';
  const dynAccent = appState.customBrandAccent || appState.extractedPalette?.accent || '#F5C451';

  const denseCls = blocks.length >= 6 ? ' ab-dense-7' : '';
  const gridCols = blocks.length <= 3 || arch === 'visual_roadmap' ? 'c1' : 'c2';
  const hasOddHero = gridCols === 'c2' && blocks.length % 2 === 1;
  const ce = editable ? ' contenteditable="true" spellcheck="false"' : '';

  const bgHtml = appState.studioBgDataUrl
    ? (arch === 'keynote_3d'
        ? '<img class="ab-bg-photo" crossorigin="anonymous" style="height:44%;" src="' + appState.studioBgDataUrl + '" alt="" />' +
          '<div class="ab-bg-scrim" style="background:linear-gradient(180deg,rgba(5,10,22,' + (scrim * 0.45).toFixed(2) + ') 0%,rgba(5,10,22,0.96) 44%,#050912 100%);"></div>'
        : '<img class="ab-bg-photo" crossorigin="anonymous" src="' + appState.studioBgDataUrl + '" alt="" />' +
          '<div class="ab-bg-scrim" style="background:linear-gradient(180deg,rgba(5,10,22,' + (scrim * 0.72).toFixed(2) + ') 0%,rgba(5,10,22,' + Math.min(0.94, scrim + 0.14).toFixed(2) + ') 100%);"></div>')
    : '';

  const shieldSvg = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2L4 5v6c0 5.5 3.4 10.2 8 11 4.6-.8 8-5.5 8-11V5l-8-3z"/><path d="M9 12l2 2 4-4"/></svg>';

  let bodyHtml = '';
  if (sl.layout === 'cover') {
    bodyHtml =
      '<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:30px;">' +
      (sl.tag ? '<span class="ab-kicker">' + esc(sl.tag) + '</span>' : '') +
      '<h1 class="ab-h1 ab-editable" data-field="heading"' + ce + ' style="font-size:66px;margin-bottom:18px;">' + esc(sl.heading) + '</h1>' +
      '<p class="ab-sub ab-editable" data-field="subtitle"' + ce + ' style="font-size:26px;max-width:780px;">' + esc(sl.subtitle) + '</p>' +
      '</div>';
  } else {
    const cardsHtml = blocks.map((bk, idx) => {
      const isHero = hasOddHero && idx === 0;
      const icoSvg = pickConceptIconSvg(bk.icon, (bk.title || '') + ' ' + (bk.text || ''), idx);
      const numDisp = arch === 'swiss_editorial' ? String(idx + 1).padStart(2, '0') : String(idx + 1);
      return (
        '<div class="ab-card' + (isHero ? ' ab-item-hero' : '') + '">' +
        '<div class="ab-ico-badge">' + icoSvg + '<span class="ab-num-tag">' + numDisp + '</span></div>' +
        '<div class="ab-card-body">' +
        '<h3 class="ab-ctitle ab-editable" data-bidx="' + idx + '" data-bfield="title" data-raw="' + esc(bk.title) + '"' + ce + '>' + formatSignaledText(bk.title) + '</h3>' +
        (bk.text ? '<p class="ab-ctext ab-editable" data-bidx="' + idx + '" data-bfield="text" data-raw="' + esc(bk.text) + '"' + ce + '>' + formatSignaledText(bk.text) + '</p>' : '') +
        '</div></div>'
      );
    }).join('');

    bodyHtml =
      '<div class="ab-hero">' +
      '<div class="ab-hero-main">' +
      (sl.tag ? '<span class="ab-kicker ab-editable" data-field="tag"' + ce + '>' + esc(sl.tag) + '</span>' : '') +
      '<h1 class="ab-h1 ab-editable" data-field="heading"' + ce + '>' + esc(sl.heading) + '</h1>' +
      (sl.subtitle && blocks.length <= 5 ? '<p class="ab-sub ab-editable" data-field="subtitle"' + ce + '>' + esc(sl.subtitle) + '</p>' : '') +
      '</div>' +
      (blocks.length >= 2
        ? '<div class="ab-stat-box"><div class="ab-stat-num">' + String(blocks.length) + '</div><div class="ab-stat-lbl">' + esc((sl.heroStat || 'محاور أساسية').replace(/^\d+\s*/, '').slice(0, 16) || 'محاور') + '</div></div>'
        : '') +
      '</div>' +
      '<div class="ab-body"><div class="ab-grid ' + gridCols + (blocks.length >= 7 ? ' dense' : '') + '">' + cardsHtml + '</div></div>';
  }

  const signHtml = appState.settings.signatureDataUrl
    ? '<img class="ab-sign-img" src="' + appState.settings.signatureDataUrl + '" alt="توقيع المعلم" />'
    : '<span class="ab-sign-name">' + esc(appState.settings.signature) + '</span>';

  const issueLabel = total > 1 ? ((slideIdx + 1) + ' من ' + total) : 'إصدار ٢٠٢٧';
  const rootStyle =
    'width:' + W + 'px;height:' + H + 'px;' +
    '--ab-primary:' + dynPrimary + ';--ab-accent:' + dynAccent + ';--ab-fscale:' + fScale.toFixed(2) + ';' +
    'font-family:\'' + fontChoice + '\',\'Cairo\',\'IBM Plex Sans Arabic\',sans-serif;';

  const layerTransform = (offX || offY) ? (' style="transform:translate(' + offX + 'px,' + offY + 'px);"') : '';

  const html =
    '<div id="st-artboard-root" class="ab-root ab-' + arch + denseCls + '" style="' + rootStyle + '">' +
    bgHtml +
    '<div class="ab-grain"></div>' +
    buildWorldSvgArtwork(arch, W, H) +
    '<div class="ab-layer"' + layerTransform + '>' +
    '<div class="ab-mast">' +
    '<div class="ab-brand"><span class="ab-brand-badge">' + shieldSvg + '</span><span>' + esc(appState.settings.schoolName) + '</span></div>' +
    '<div class="ab-issue">' + issueLabel + '</div>' +
    '</div>' +
    bodyHtml +
    '<div class="ab-foot">' +
    (sl.takeaway
      ? '<div class="ab-recall"><span class="ab-recall-tag">تحدّي التذكّر</span><span class="ab-editable" data-field="takeaway"' + ce + ' style="flex:1;text-align:center;">' + formatSignaledText(sl.takeaway) + '</span></div>'
      : '') +
    '<div class="ab-sign-row"><span style="opacity:0.8;">' + esc(($<HTMLInputElement>('st-subject')?.value.trim()) || appState.settings.schoolName) + '</span>' + signHtml + '</div>' +
    '</div></div></div>';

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
      await Promise.all([
        document.fonts.load('700 28px "IBM Plex Sans Arabic"'),
        document.fonts.load('700 32px Amiri'),
        document.fonts.ready
      ]);
    }
  } catch (_) {}

  const { html, W, H } = buildArtboardHtml(slideIdx, false);
  const sandbox = document.createElement('div');
  sandbox.style.cssText = 'position:fixed;left:-99999px;top:0;width:' + W + 'px;height:' + H + 'px;overflow:hidden;pointer-events:none;z-index:-1;';
  sandbox.innerHTML = html;
  document.body.appendChild(sandbox);
  const node = sandbox.firstElementChild as HTMLElement | null;

  try {
    if (!node) throw new Error('Artboard node missing');
    const opts = { width: W, height: H, pixelRatio, quality: 0.96, cacheBust: false };
    const dataUrl = mime === 'image/jpeg' ? await toJpeg(node, opts) : await toPng(node, opts);
    if (!dataUrl || dataUrl.length < 2000) throw new Error('Empty capture');
    return { dataUrl, W: Math.round(W * pixelRatio), H: Math.round(H * pixelRatio) };
  } catch (_) {
    return renderPosterCanvas(slideIdx, pixelRatio, mime, 0.96);
  } finally {
    sandbox.remove();
  }
}
