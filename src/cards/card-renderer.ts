import { appState, $, esc } from '../core/state';
import { captureDomNodeCrisp } from '../core/safe-capture';
import { ensureFontsLoaded } from '../studio/renderer';
import { getCardPaletteById, type CardPalette100 } from './card-palettes-100';
import { getCardStyleById, type CardOrnament, type CardStyle100 } from './card-styles-100';
import {
  cardDimsForRatio,
  type CardDesignOverrides,
  type CardLayerId,
  type CardSectionLayerId,
  type CardSignMode,
  type EduCardDeck,
  type EduCardSlide,
  computeHexContrastRatio,
  computeSafeAwardGrade,
  getEnterpriseTemplateById,
  pickLocalEncouragementPhrase,
  resolveStudioCanvasDims,
  type EnterpriseTemplate50,
  type StudioDesignTokens,
  type StudioLayerKey,
  type StudioLayerTransform,
  type StudioProjectDoc,
  type TemplateBgStyle,
  type TemplateFrameAsset,
  type TemplateMotifAsset
} from './card-types';

let cardSvgSeq = 0;
function nextCardSvgUid(): string {
  cardSvgSeq = (cardSvgSeq + 1) % 999999;
  return 'c' + cardSvgSeq;
}

let activeCardResizeObserver: ResizeObserver | null = null;

function formatRichArabic(raw: string): string {
  const safe = esc(raw || '');
  return safe
    .replace(/\*\*([^*\n]{1,50})\*\*/g, '<span class="ec-hl">$1</span>')
    .replace(/\*([^*\n]{1,42})\*/g, '<span class="ec-hl">$1</span>');
}

function buildPaletteCssVars(p: CardPalette100, st: CardStyle100, font: string, scale: number, ov?: CardDesignOverrides): string {
  return [
    '--ec-bg:' + p.bg,
    '--ec-bg2:' + p.bg2,
    '--ec-veil:' + p.veil,
    '--ec-ink:' + p.ink,
    '--ec-title-ink:' + p.titleInk,
    '--ec-muted:' + p.muted,
    '--ec-rule:' + p.rule,
    '--ec-accent:' + p.accent,
    '--ec-accent-2:' + p.accent2,
    '--ec-accent-soft:' + p.accentSoft,
    '--ec-accent-ink:' + p.accentInk,
    '--ec-hl-ink:' + p.hlInk,
    '--ec-hl-bg:' + p.hlBg,
    '--ec-pill-bg:' + p.pillBg,
    '--ec-pill-ink:' + p.pillInk,
    '--ec-card-bg:' + p.cardBg,
    '--ec-card-border:' + p.cardBorder,
    '--ec-card-title:' + p.cardTitle,
    '--ec-card-text:' + p.cardText,
    '--ec-num-bg:' + p.numBg,
    '--ec-num-ink:' + p.numInk,
    '--ec-take-bg:' + p.takeBg,
    '--ec-take-ink:' + p.takeInk,
    '--ec-take-border:' + p.takeBorder,
    '--ec-rad:' + (typeof ov?.radiusPx === 'number' ? ov.radiusPx : st.radius) + 'px',
    "--ec-font:'" + (font || 'Cairo') + "'",
    '--ec-scale:' + scale.toFixed(2),
    '--ec-align:' + (ov?.textAlign || 'right'),
    '--ec-lh:' + (typeof ov?.lineHeight === 'number' ? ov.lineHeight.toFixed(2) : '1.58'),
    '--ec-pad:' + (typeof ov?.safeMarginPx === 'number' ? ov.safeMarginPx : 48) + 'px',
    '--ec-gap:' + Math.round(18 * (typeof ov?.spacingScale === 'number' ? ov.spacingScale : 1)) + 'px',
    '--ec-bw:' + (typeof ov?.borderWidth === 'number' ? ov.borderWidth : 1.5) + 'px',
    '--ec-bg-op:' + (typeof ov?.bgOpacity === 'number' ? ov.bgOpacity.toFixed(2) : '0.88'),
    '--ec-card-shadow:' + (
      ov?.shadowDepth === 'none' ? 'none'
      : ov?.shadowDepth === 'soft' ? '0 6px 16px rgba(0,0,0,0.08)'
      : ov?.shadowDepth === '3d' ? '0 18px 38px rgba(0,0,0,0.22), 0 4px 0 rgba(0,0,0,0.08)'
      : '0 10px 24px rgba(0,0,0,0.12)'
    )
  ].join(';') + ';';
}

function buildOrnamentSvg(orn: CardOrnament, p: CardPalette100, W: number, H: number): string {
  if (orn === 'none') return '';
  const u = nextCardSvgUid();
  if (orn === 'top_bar') {
    return (
      '<svg class="ec-decor-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<rect x="0" y="0" width="' + W + '" height="14" fill="' + p.accent + '"/>' +
      '<circle cx="' + (W - 40) + '" cy="40" r="240" fill="' + p.accent + '" opacity="0.06"/>' +
      '<circle cx="60" cy="' + (H - 40) + '" r="280" fill="' + p.accent2 + '" opacity="0.05"/>' +
      '</svg>'
    );
  }
  if (orn === 'double_frame') {
    return (
      '<svg class="ec-decor-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<rect x="18" y="18" width="' + (W - 36) + '" height="' + (H - 36) + '" rx="34" fill="none" stroke="' + p.accent + '" stroke-opacity="0.42" stroke-width="3"/>' +
      '<rect x="30" y="30" width="' + (W - 60) + '" height="' + (H - 60) + '" rx="26" fill="none" stroke="' + p.accent2 + '" stroke-opacity="0.22" stroke-width="1.5"/>' +
      '</svg>'
    );
  }
  if (orn === 'andalus_arch') {
    return (
      '<svg class="ec-decor-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><radialGradient id="an_' + u + '" cx="50%" cy="6%" r="60%"><stop offset="0%" stop-color="' + p.accent + '" stop-opacity="0.24"/><stop offset="100%" stop-color="' + p.accent + '" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#an_' + u + ')"/>' +
      '<path d="M 28 110 Q ' + (W / 2) + ' 10 ' + (W - 28) + ' 110 L ' + (W - 28) + ' ' + (H - 28) + ' L 28 ' + (H - 28) + ' Z" fill="none" stroke="' + p.accent + '" stroke-opacity="0.38" stroke-width="3"/>' +
      '</svg>'
    );
  }
  if (orn === 'corner_brackets') {
    return (
      '<svg class="ec-decor-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M26 90 V26 H90 M' + (W - 90) + ' 26 H' + (W - 26) + ' V90 M26 ' + (H - 90) + ' V' + (H - 26) + ' H90 M' + (W - 90) + ' ' + (H - 26) + ' H' + (W - 26) + ' V' + (H - 90) + '" fill="none" stroke="' + p.accent + '" stroke-width="5" stroke-linecap="round" stroke-opacity="0.65"/>' +
      '</svg>'
    );
  }
  if (orn === 'chalk_dash') {
    return (
      '<svg class="ec-decor-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<rect x="24" y="24" width="' + (W - 48) + '" height="' + (H - 48) + '" rx="28" fill="none" stroke="' + p.ink + '" stroke-opacity="0.20" stroke-width="2.5" stroke-dasharray="12 9"/>' +
      '</svg>'
    );
  }
  if (orn === 'dots_confetti') {
    return (
      '<svg class="ec-decor-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<circle cx="95" cy="84" r="130" fill="' + p.accent + '" opacity="0.14"/>' +
      '<circle cx="' + (W - 80) + '" cy="' + (H - 85) + '" r="165" fill="' + p.accent2 + '" opacity="0.14"/>' +
      '<circle cx="' + (W - 115) + '" cy="135" r="44" fill="' + p.accent + '" opacity="0.18"/>' +
      '<circle cx="120" cy="' + (H - 140) + '" r="34" fill="' + p.accent2 + '" opacity="0.18"/>' +
      '</svg>'
    );
  }
  if (orn === 'editorial_grid') {
    return (
      '<svg class="ec-decor-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><pattern id="eg_' + u + '" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M 48 0 L 0 0 0 48" fill="none" stroke="' + p.accent + '" stroke-opacity="0.06" stroke-width="1"/></pattern></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#eg_' + u + ')"/>' +
      '<rect x="0" y="0" width="12" height="' + H + '" fill="' + p.accent + '"/>' +
      '</svg>'
    );
  }
  if (orn === 'ribbon_top') {
    return (
      '<svg class="ec-decor-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="rb_' + u + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="' + p.accent + '"/><stop offset="100%" stop-color="' + p.accent2 + '"/></linearGradient></defs>' +
      '<rect x="0" y="0" width="' + W + '" height="20" fill="url(#rb_' + u + ')"/>' +
      '<rect x="0" y="' + (H - 12) + '" width="' + W + '" height="12" fill="url(#rb_' + u + ')" opacity="0.7"/>' +
      '</svg>'
    );
  }
  return (
    '<svg class="ec-decor-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
    '<defs><radialGradient id="rg1_' + u + '" cx="15%" cy="10%" r="54%"><stop offset="0%" stop-color="' + p.accent + '" stop-opacity="0.24"/><stop offset="100%" stop-color="' + p.accent + '" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="rg2_' + u + '" cx="88%" cy="90%" r="50%"><stop offset="0%" stop-color="' + p.accent2 + '" stop-opacity="0.18"/><stop offset="100%" stop-color="' + p.accent2 + '" stop-opacity="0"/></radialGradient></defs>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#rg1_' + u + ')"/>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#rg2_' + u + ')"/>' +
    '</svg>'
  );
}

function buildSignRightHtml(signMode: CardSignMode, sigText: string): string {
  if (signMode === 'none') return '';
  if (signMode === 'school') {
    return '<span class="ec-school-sig">' + esc(sigText) + '</span>';
  }
  const u = nextCardSvgUid();
  const ico = signMode === 'fb_gold'
    ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><defs><linearGradient id="fb_' + u + '" x1="0" y1="0" x2="24" y2="24"><stop offset="0%" stop-color="#FDE68A"/><stop offset="100%" stop-color="#D97706"/></linearGradient></defs><circle cx="12" cy="12" r="11" fill="url(#fb_' + u + ')"/><path d="M13.5 19v-6.1h2l.3-2.3h-2.3V9.1c0-.7.2-1.1 1.2-1.1h1.2V5.9c-.2 0-.9-.1-1.8-.1-1.8 0-3 1.1-3 3.1v1.7H9.1v2.3h2V19h2.4z" fill="#0B1220"/></svg>'
    : '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="2" y="5" width="20" height="15" rx="4" stroke="#FDE68A" stroke-width="2" fill="rgba(245,196,81,0.16)"/><circle cx="12" cy="12.5" r="3.6" stroke="#F5C451" stroke-width="2"/><path d="M8.5 5L10 3h4l1.5 2" stroke="#FDE68A" stroke-width="1.8"/></svg>';
  return '<div class="ec-gold-corner" dir="rtl"><span class="ec-gold-corner-txt">' + esc(sigText) + '</span>' + ico + '</div>';
}

function buildBodyByFormat(deck: EduCardDeck, sl: EduCardSlide, st: CardStyle100, editable: boolean): string {
  const ce = editable ? ' contenteditable="true" spellcheck="false"' : '';
  const items = Array.isArray(sl.items) ? sl.items.slice(0, 8) : [];
  const fmt = deck.format || st.family;

  if (fmt === 'quote') {
    const mainQuote = sl.heading || items[0]?.title || 'العلم نور يضيء دروب الحياة';
    const subNote = sl.subtitle || items[0]?.text || sl.takeaway || '';
    return (
      '<div class="ec-quote-wrap">' +
      '<div class="ec-quote-mark" aria-hidden="true">❝</div>' +
      '<h1 class="ec-quote-main ab-editable" data-ec-field="heading"' + ce + '>' + formatRichArabic(mainQuote) + '</h1>' +
      '<div class="ec-quote-rule"></div>' +
      (subNote ? '<p class="ec-quote-note ab-editable" data-ec-field="subtitle"' + ce + '>' + formatRichArabic(subNote) + '</p>' : '') +
      '</div>'
    );
  }

  if (fmt === 'concept') {
    const defText = items[0]?.text || sl.subtitle || 'شرح المفهوم بأسلوب مبسّط وواضح.';
    const exTitle = items[1]?.title || 'مثال تطبيقي من واقع الحياة';
    const exText = items[1]?.text || items[0]?.tag || '';
    const extraNotes = items.slice(2, 4);
    return (
      '<div class="ec-concept-box">' +
      '<p class="ec-concept-def ab-editable" data-ec-item="0" data-ec-key="text"' + ce + '>' + formatRichArabic(defText) + '</p>' +
      (exText
        ? '<div class="ec-concept-ex"><div class="ec-concept-ex-lbl">✦ ' + esc(exTitle) + '</div>' +
          '<p class="ec-concept-ex-txt ab-editable" data-ec-item="1" data-ec-key="text"' + ce + '>' + formatRichArabic(exText) + '</p></div>'
        : '') +
      (extraNotes.length
        ? '<div class="ec-grid c2">' +
          extraNotes.map((it, k) =>
            '<div class="ec-card" style="padding:18px 20px;"><div class="ec-card-txt">' +
            '<h3 class="ec-ctitle ab-editable" data-ec-item="' + (k + 2) + '" data-ec-key="title"' + ce + '>' + formatRichArabic(it.title) + '</h3>' +
            '<p class="ec-ctext ab-editable" data-ec-item="' + (k + 2) + '" data-ec-key="text"' + ce + '>' + formatRichArabic(it.text) + '</p>' +
            '</div></div>'
          ).join('') + '</div>'
        : '') +
      '</div>'
    );
  }

  if (fmt === 'compare') {
    const half = Math.max(1, Math.ceil(items.length / 2));
    const colA = items.slice(0, half);
    const colB = items.slice(half);
    const titleA = sl.rightTitle || colA[0]?.tag || 'المفهوم الأول';
    const titleB = sl.leftTitle || colB[0]?.tag || 'المفهوم الثاني';
    const renderCol = (arr: typeof items, offset: number) =>
      arr.map((it, idx) =>
        '<div class="ec-cmp-item">' +
        '<strong class="ab-editable" data-ec-item="' + (offset + idx) + '" data-ec-key="title"' + ce + '>' + formatRichArabic(it.title) + '</strong>' +
        (it.text ? '<div class="ab-editable" data-ec-item="' + (offset + idx) + '" data-ec-key="text"' + ce + '>' + formatRichArabic(it.text) + '</div>' : '') +
        '</div>'
      ).join('');
    return (
      '<div class="ec-compare-wrap">' +
      '<div class="ec-cmp-col col-a"><div class="ec-cmp-hd">' + esc(titleA) + '</div>' + renderCol(colA, 0) + '</div>' +
      '<div class="ec-cmp-col col-b"><div class="ec-cmp-hd">' + esc(titleB) + '</div>' +
      (colB.length ? renderCol(colB, half) : '<div class="ec-cmp-item">أضف نقاط المقارنة الثانية من «النصوص»</div>') +
      '</div></div>'
    );
  }

  if (fmt === 'steps') {
    return (
      '<div class="ec-steps-list">' +
      items.slice(0, 5).map((it, idx, arr) =>
        '<div class="ec-step-row">' +
        '<div class="ec-step-rail"><div class="ec-step-circle">' + (idx + 1) + '</div>' +
        (idx < arr.length - 1 ? '<div class="ec-step-line"></div>' : '') + '</div>' +
        '<div class="ec-step-card">' +
        '<h3 class="ec-ctitle ab-editable" data-ec-item="' + idx + '" data-ec-key="title"' + ce + '>' + formatRichArabic(it.title) + '</h3>' +
        (it.text ? '<p class="ec-ctext ab-editable" data-ec-item="' + idx + '" data-ec-key="text"' + ce + '>' + formatRichArabic(it.text) + '</p>' : '') +
        '</div></div>'
      ).join('') +
      '</div>'
    );
  }

  if (fmt === 'mindmap') {
    return (
      '<div class="ec-mm-wrap">' +
      '<div class="ec-mm-hub">' + formatRichArabic(sl.badge || sl.heading) + '</div>' +
      '<div class="ec-mm-stem"></div>' +
      '<div class="ec-grid ' + (items.length >= 2 && deck.ratio !== '9:16' ? 'c2' : 'c1') + '">' +
      items.map((it, idx) =>
        '<div class="ec-card">' +
        '<div class="ec-num">◈</div>' +
        '<div class="ec-card-txt">' +
        '<h3 class="ec-ctitle ab-editable" data-ec-item="' + idx + '" data-ec-key="title"' + ce + '>' + formatRichArabic(it.title) + '</h3>' +
        (it.text ? '<p class="ec-ctext ab-editable" data-ec-item="' + idx + '" data-ec-key="text"' + ce + '>' + formatRichArabic(it.text) + '</p>' : '') +
        '</div></div>'
      ).join('') +
      '</div></div>'
    );
  }

  if (fmt === 'qa') {
    return (
      '<div class="ec-qa-list">' +
      items.slice(0, 4).map((it, idx) =>
        '<div class="ec-qa-item">' +
        '<div class="ec-qa-q"><span class="ec-num" style="width:42px;height:42px;font-size:20px;">س' + (idx + 1) + '</span>' +
        '<span class="ab-editable" data-ec-item="' + idx + '" data-ec-key="title"' + ce + '>' + formatRichArabic(it.title) + '</span></div>' +
        (it.text ? '<div class="ec-qa-a ab-editable" data-ec-item="' + idx + '" data-ec-key="text"' + ce + '>✦ ' + formatRichArabic(it.text) + '</div>' : '') +
        '</div>'
      ).join('') +
      '</div>'
    );
  }

  if (fmt === 'formula') {
    const law = items[0] || { title: sl.heading, text: sl.subtitle };
    const rest = items.slice(1, 5);
    return (
      '<div>' +
      '<div class="ec-formula-hero ab-editable" data-ec-item="0" data-ec-key="title"' + ce + '>' + formatRichArabic(law.title + (law.text ? ' — ' + law.text : '')) + '</div>' +
      '<div class="ec-grid ' + (rest.length >= 2 && st.gridMode === 'double' ? 'c2' : 'c1') + '">' +
      rest.map((it, idx) =>
        '<div class="ec-card">' +
        '<div class="ec-num">' + String(idx + 1) + '</div>' +
        '<div class="ec-card-txt">' +
        '<h3 class="ec-ctitle ab-editable" data-ec-item="' + (idx + 1) + '" data-ec-key="title"' + ce + '>' + formatRichArabic(it.title) + '</h3>' +
        (it.text ? '<p class="ec-ctext ab-editable" data-ec-item="' + (idx + 1) + '" data-ec-key="text"' + ce + '>' + formatRichArabic(it.text) + '</p>' : '') +
        '</div></div>'
      ).join('') +
      '</div></div>'
    );
  }

  if (fmt === 'story') {
    const stars = ['🌟', '🎈', '🧩', '🚀', '🎨', '🏆'];
    return (
      '<div class="ec-grid c1">' +
      items.slice(0, 5).map((it, idx) =>
        '<div class="ec-story-card">' +
        '<div class="ec-num" style="border-radius:50%;font-size:28px;">' + stars[idx % stars.length] + '</div>' +
        '<div class="ec-card-txt">' +
        '<h3 class="ec-ctitle ab-editable" data-ec-item="' + idx + '" data-ec-key="title"' + ce + '>' + formatRichArabic(it.title) + '</h3>' +
        (it.text ? '<p class="ec-ctext ab-editable" data-ec-item="' + idx + '" data-ec-key="text"' + ce + '>' + formatRichArabic(it.text) + '</p>' : '') +
        '</div></div>'
      ).join('') +
      '</div>'
    );
  }

  const use2Col =
    deck.ratio !== '9:16' &&
    (st.gridMode === 'double' || (st.gridMode === 'auto' && items.length >= 4));
  const oddHero = use2Col && items.length % 2 === 1;
  return (
    '<div class="ec-grid ' + (use2Col ? 'c2' : 'c1') + '">' +
    items.map((it, idx) =>
      '<div class="ec-card' + (oddHero && idx === 0 ? ' ec-span2' : '') + '">' +
      '<div class="ec-num">' + String(idx + 1).padStart(2, '0') + '</div>' +
      '<div class="ec-card-txt">' +
      '<h3 class="ec-ctitle ab-editable" data-ec-item="' + idx + '" data-ec-key="title"' + ce + '>' + formatRichArabic(it.title) + '</h3>' +
      (it.text ? '<p class="ec-ctext ab-editable" data-ec-item="' + idx + '" data-ec-key="text"' + ce + '>' + formatRichArabic(it.text) + '</p>' : '') +
      '</div></div>'
    ).join('') +
    '</div>'
  );
}

export function buildEduCardHtml(
  deck: EduCardDeck,
  slideIdx: number,
  editable = true
): { html: string; W: number; H: number } {
  const { W, H } = cardDimsForRatio(deck.ratio);
  const sl = deck.slides[slideIdx] || deck.slides[0];
  if (!sl) return { html: '', W, H };

  const pal = getCardPaletteById(deck.theme);
  const st = getCardStyleById(deck.styleId || 'st_001');
  const ce = editable ? ' contenteditable="true" spellcheck="false"' : '';
  const total = deck.slides.length;
  const itemCount = Array.isArray(sl.items) ? sl.items.length : 0;
  const denseCls = (itemCount >= 5 || (sl.heroImage && deck.heroStyle === 'top_banner' && itemCount >= 4)) ? ' ec-dense' : '';
  const ratioCls = ' ec-ratio-' + deck.ratio.replace(':', '');
  const styleCls =
    ' ec-el-' + st.elevation +
    ' ec-ns-' + st.numStyle +
    (st.headerAlign === 'center' ? ' ec-h-center' : '');
  const autoScale = (deck.fontScale || 1) * (deck.ratio === '16:9' ? 0.86 : 1);

  const bgHtml = sl.heroImage && deck.heroStyle === 'subtle_bg'
    ? '<img class="ec-bg-img" crossorigin="anonymous" src="' + sl.heroImage + '" alt="" /><div class="ec-bg-veil"></div>'
    : '';
  const heroBannerHtml = sl.heroImage && deck.heroStyle === 'top_banner'
    ? '<div class="ec-hero-banner"><img crossorigin="anonymous" src="' + sl.heroImage + '" alt="" /></div>'
    : '';

  const ov = deck.overrides || {};
  const hiddenSet = new Set<CardLayerId>(Array.isArray(ov.hiddenLayers) ? ov.hiddenLayers : []);
  const schoolName = (ov.brandHeader || appState.settings.schoolName || 'مدرسة التوحيد').trim();
  const sigName = (ov.brandFooter || appState.settings.signature || 'جمال خالد قطريب').trim();
  const slidePill = total > 1 ? ('بطاقة ' + (slideIdx + 1) + ' / ' + total) : (deck.subject || 'بطاقة تعليمية');

  const headerHtml = (deck.format === 'quote' || hiddenSet.has('header'))
    ? ''
    : '<div class="ec-header-block">' +
      (sl.badge ? '<span class="ec-kicker ab-editable" data-ec-field="badge"' + ce + '>' + esc(sl.badge) + '</span>' : '') +
      '<h1 class="ec-h1 ab-editable" data-ec-field="heading"' + ce + '>' + formatRichArabic(sl.heading) + '</h1>' +
      (sl.subtitle && itemCount <= 4 ? '<p class="ec-sub ab-editable" data-ec-field="subtitle"' + ce + '>' + formatRichArabic(sl.subtitle) + '</p>' : '') +
      '</div>';

  const heroBlock = hiddenSet.has('hero') ? '' : heroBannerHtml;
  const itemsBlock = hiddenSet.has('items') ? '' : '<div class="ec-body">' + buildBodyByFormat(deck, sl, st, editable) + '</div>';
  const takeawayBlock = (sl.takeaway && deck.format !== 'quote' && !hiddenSet.has('takeaway'))
    ? '<div class="ec-takeaway"><span class="ec-take-tag">الخلاصة</span><span class="ab-editable" data-ec-field="takeaway"' + ce + ' style="flex:1;">' + formatRichArabic(sl.takeaway) + '</span></div>'
    : '';

  const defaultOrder: CardSectionLayerId[] = ['hero', 'header', 'items', 'takeaway'];
  const secOrder: CardSectionLayerId[] = Array.isArray(ov.sectionOrder) && ov.sectionOrder.length
    ? ov.sectionOrder
    : defaultOrder;
  const sectionMap: Record<CardSectionLayerId, string> = {
    hero: heroBlock,
    header: headerHtml,
    items: itemsBlock,
    takeaway: takeawayBlock
  };
  const orderedSectionsHtml = secOrder.map((k) => sectionMap[k] || '').join('');

  const signHtml = buildSignRightHtml(deck.signMode, sigName);
  const footHtml = (!hiddenSet.has('footer') && deck.signMode !== 'none')
    ? '<div class="ec-foot"><div class="ec-sign-bar"><span class="ec-foot-meta">' + esc(sl.sourceRef || deck.subject || schoolName) + '</span>' + signHtml + '</div></div>'
    : '';

  const guidesHtml = editable && ov.showGuides
    ? '<div class="ec-safe-guides" aria-hidden="true"><div class="ec-guide-v"></div><div class="ec-guide-h"></div></div>'
    : '';

  const ovCls =
    (ov.textAlign ? ' ec-al-' + ov.textAlign : '') +
    (ov.shadowDepth ? ' ec-sh-' + ov.shadowDepth : '');

  const rootStyle =
    'width:' + W + 'px;height:' + H + 'px;' +
    buildPaletteCssVars(pal, st, deck.font || 'Cairo', autoScale, ov);

  const html =
    '<div id="ec-card-root" dir="rtl" class="ec-root ec-t-' + pal.id + denseCls + ratioCls + styleCls + ovCls + '" style="' + rootStyle + '">' +
    bgHtml +
    buildOrnamentSvg(st.ornament, pal, W, H) +
    guidesHtml +
    '<div class="ec-inner">' +
    '<div class="ec-mast">' +
    '<div class="ec-school"><span class="ec-school-dot"></span><span>' + esc(schoolName) + '</span></div>' +
    '<div class="ec-pill">' + esc(slidePill) + '</div>' +
    '</div>' +
    orderedSectionsHtml +
    footHtml +
    '</div></div>';

  return { html, W, H };
}

export function mountLiveEduCard(
  deck: EduCardDeck,
  slideIdx: number,
  onMutate?: () => void
): void {
  const host = document.getElementById('cs-stage-host');
  if (!host) return;
  const { html, W, H } = buildEduCardHtml(deck, slideIdx, true);
  host.innerHTML = html;

  const root = $('ec-card-root');
  if (!root) return;

  const fitScale = () => {
    const availW = Math.max(240, host.clientWidth || 340);
    const sc = availW / W;
    root.style.transform = 'scale(' + sc.toFixed(5) + ')';
    host.style.height = Math.round(H * sc) + 'px';
  };
  fitScale();
  requestAnimationFrame(fitScale);

  if (activeCardResizeObserver) {
    try { activeCardResizeObserver.disconnect(); } catch (_) {}
    activeCardResizeObserver = null;
  }
  if (typeof ResizeObserver !== 'undefined') {
    activeCardResizeObserver = new ResizeObserver(() => fitScale());
    activeCardResizeObserver.observe(host);
  }

  const sl = deck.slides[slideIdx];
  if (!sl) return;

  root.querySelectorAll<HTMLElement>('.ab-editable').forEach((el) => {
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
      const fld = el.getAttribute('data-ec-field');
      const itIdx = el.getAttribute('data-ec-item');
      const itKey = el.getAttribute('data-ec-key');
      if (fld === 'badge') sl.badge = val;
      else if (fld === 'heading') sl.heading = val;
      else if (fld === 'subtitle') sl.subtitle = val;
      else if (fld === 'takeaway') sl.takeaway = val;
      else if (itIdx !== null && itKey) {
        const i = Number(itIdx);
        if (sl.items[i]) {
          if (itKey === 'title') sl.items[i].title = val;
          else if (itKey === 'text') sl.items[i].text = val;
        }
      }
      onMutate?.();
    });
  });
}

export async function captureEduCardToDataUrl(
  deck: EduCardDeck,
  slideIdx: number,
  mime: 'image/png' | 'image/jpeg' = 'image/png',
  pixelRatio = 2
): Promise<{ dataUrl: string; W: number; H: number }> {
  await ensureFontsLoaded();
  const { html, W, H } = buildEduCardHtml(deck, slideIdx, false);
  document.querySelectorAll('.ec-cap-sandbox').forEach((n) => n.remove());
  const sandbox = document.createElement('div');
  sandbox.className = 'ec-cap-sandbox';
  sandbox.style.cssText = 'position:fixed;left:-99999px;top:0;width:' + W + 'px;height:' + H + 'px;overflow:hidden;pointer-events:none;z-index:-1;';
  sandbox.innerHTML = html;
  document.body.appendChild(sandbox);
  const node = sandbox.firstElementChild as HTMLElement | null;
  try {
    if (!node) throw new Error('Missing educational card root');
    return await captureDomNodeCrisp(node, W, H, pixelRatio, mime);
  } finally {
    sandbox.remove();
  }
}

// ==================== v93.0 ENTERPRISE DETERMINISTIC LOCAL DESIGN & EXPORT ENGINE (0 GEMINI DEPENDENCY) ====================
let activeStudioResizeObserver: ResizeObserver | null = null;

export function disconnectEnterpriseStudioObserver(): void {
  if (activeStudioResizeObserver) {
    try { activeStudioResizeObserver.disconnect(); } catch (_) {}
    activeStudioResizeObserver = null;
  }
}

export function resolveEffectiveStudioTokens(doc: StudioProjectDoc, tpl: EnterpriseTemplate50): StudioDesignTokens {
  return {
    ...tpl.palette,
    ...(doc.customColors || {})
  };
}

export function buildStudioBgSvg(bgStyle: TemplateBgStyle, t: StudioDesignTokens, W: number, H: number): string {
  const u = nextCardSvgUid();
  if (bgStyle === 'marble_gold') {
    return (
      '<svg class="es-bg-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="mb_' + u + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + t.bg + '"/><stop offset="100%" stop-color="' + t.bg2 + '"/></linearGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#mb_' + u + ')"/>' +
      '<path d="M0 ' + (H * 0.18) + ' Q ' + (W * 0.35) + ' ' + (H * 0.08) + ' ' + (W * 0.65) + ' ' + (H * 0.28) + ' T ' + W + ' ' + (H * 0.14) + '" fill="none" stroke="' + t.accent + '" stroke-opacity="0.22" stroke-width="3"/>' +
      '<path d="M0 ' + (H * 0.72) + ' Q ' + (W * 0.4) + ' ' + (H * 0.85) + ' ' + (W * 0.75) + ' ' + (H * 0.65) + ' T ' + W + ' ' + (H * 0.82) + '" fill="none" stroke="' + t.accent + '" stroke-opacity="0.18" stroke-width="2.5"/>' +
      '<path d="M' + (W * 0.15) + ' 0 Q ' + (W * 0.25) + ' ' + (H * 0.45) + ' ' + (W * 0.08) + ' ' + H + '" fill="none" stroke="' + t.accent2 + '" stroke-opacity="0.10" stroke-width="2"/>' +
      '</svg>'
    );
  }
  if (bgStyle === 'emerald_velvet' || bgStyle === 'obsidian_luxury') {
    return (
      '<svg class="es-bg-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><radialGradient id="ev_' + u + '" cx="50%" cy="22%" r="72%"><stop offset="0%" stop-color="' + t.accent + '" stop-opacity="0.26"/><stop offset="55%" stop-color="' + t.bg + '" stop-opacity="0.92"/><stop offset="100%" stop-color="' + t.bg2 + '"/></radialGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#ev_' + u + ')"/>' +
      '<circle cx="' + (W * 0.12) + '" cy="' + (H * 0.12) + '" r="180" fill="' + t.accent + '" opacity="0.09"/>' +
      '<circle cx="' + (W * 0.88) + '" cy="' + (H * 0.88) + '" r="220" fill="' + t.accent + '" opacity="0.08"/>' +
      '</svg>'
    );
  }
  if (bgStyle === 'arabesque_palace' || bgStyle === 'andalus_mosaic') {
    return (
      '<svg class="es-bg-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><pattern id="ar_' + u + '" width="88" height="88" patternUnits="userSpaceOnUse">' +
      '<path d="M44 4 L84 44 L44 84 L4 44 Z" fill="none" stroke="' + t.accent + '" stroke-opacity="0.14" stroke-width="1.5"/>' +
      '<circle cx="44" cy="44" r="14" fill="none" stroke="' + t.accent2 + '" stroke-opacity="0.12" stroke-width="1.2"/>' +
      '</pattern></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="' + t.bg + '"/>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#ar_' + u + ')"/>' +
      '</svg>'
    );
  }
  if (bgStyle === 'space_cosmos' || bgStyle === 'lantern_crescent') {
    return (
      '<svg class="es-bg-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="sp_' + u + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + t.bg + '"/><stop offset="100%" stop-color="' + t.bg2 + '"/></linearGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#sp_' + u + ')"/>' +
      '<circle cx="' + (W * 0.16) + '" cy="' + (H * 0.14) + '" r="4" fill="#FDE047" opacity="0.8"/>' +
      '<circle cx="' + (W * 0.82) + '" cy="' + (H * 0.18) + '" r="3" fill="#FFFFFF" opacity="0.7"/>' +
      '<circle cx="' + (W * 0.24) + '" cy="' + (H * 0.86) + '" r="3.5" fill="#FDE047" opacity="0.75"/>' +
      '<circle cx="' + (W * 0.78) + '" cy="' + (H * 0.78) + '" r="4.5" fill="' + t.accent + '" opacity="0.65"/>' +
      '<circle cx="' + (W * 0.88) + '" cy="' + (H * 0.12) + '" r="160" fill="' + t.accent + '" opacity="0.12"/>' +
      '</svg>'
    );
  }
  if (bgStyle === 'tech_circuit') {
    return (
      '<svg class="es-bg-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><pattern id="tc_' + u + '" width="64" height="64" patternUnits="userSpaceOnUse">' +
      '<path d="M0 32 H24 L32 24 H64 M32 0 V24" fill="none" stroke="' + t.accent + '" stroke-opacity="0.16" stroke-width="1.5"/>' +
      '<circle cx="32" cy="24" r="3" fill="' + t.accent + '" opacity="0.24"/>' +
      '</pattern></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="' + t.bg + '"/>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#tc_' + u + ')"/>' +
      '</svg>'
    );
  }
  if (bgStyle === 'sport_diagonal' || bgStyle === 'speed_track') {
    return (
      '<svg class="es-bg-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<rect width="' + W + '" height="' + H + '" fill="' + t.bg + '"/>' +
      '<polygon points="0,0 ' + (W * 0.42) + ',0 ' + (W * 0.18) + ',' + H + ' 0,' + H + '" fill="' + t.bg2 + '" opacity="0.85"/>' +
      '<polygon points="' + (W * 0.74) + ',0 ' + W + ',0 ' + W + ',' + H + ' ' + (W * 0.56) + ',' + H + '" fill="' + t.accent + '" opacity="0.16"/>' +
      '<line x1="' + (W * 0.44) + '" y1="0" x2="' + (W * 0.2) + '" y2="' + H + '" stroke="' + t.accent + '" stroke-width="6" opacity="0.45"/>' +
      '</svg>'
    );
  }
  if (bgStyle === 'botanical_blush' || bgStyle === 'garden_butterflies' || bgStyle === 'pearl_roses' || bgStyle === 'starry_pastel') {
    return (
      '<svg class="es-bg-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="bt_' + u + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + t.bg + '"/><stop offset="100%" stop-color="' + t.bg2 + '"/></linearGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#bt_' + u + ')"/>' +
      '<circle cx="90" cy="90" r="170" fill="' + t.accent + '" opacity="0.11"/>' +
      '<circle cx="' + (W - 80) + '" cy="' + (H - 90) + '" r="195" fill="' + t.accent2 + '" opacity="0.12"/>' +
      '<circle cx="' + (W - 110) + '" cy="130" r="56" fill="' + t.accent + '" opacity="0.10"/>' +
      '</svg>'
    );
  }
  if (bgStyle === 'clean_edu_grid' || bgStyle === 'geometric_pop') {
    return (
      '<svg class="es-bg-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><pattern id="gd_' + u + '" width="44" height="44" patternUnits="userSpaceOnUse"><path d="M44 0 L0 0 0 44" fill="none" stroke="' + t.accent + '" stroke-opacity="0.09" stroke-width="1"/></pattern></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="' + t.bg + '"/>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#gd_' + u + ')"/>' +
      '<rect x="0" y="0" width="' + W + '" height="16" fill="' + t.accent + '"/>' +
      '</svg>'
    );
  }
  return (
    '<svg class="es-bg-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
    '<defs><linearGradient id="gn_' + u + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + t.bg + '"/><stop offset="100%" stop-color="' + t.bg2 + '"/></linearGradient></defs>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#gn_' + u + ')"/>' +
    '</svg>'
  );
}

export function buildStudioFrameSvg(frame: TemplateFrameAsset, t: StudioDesignTokens, W: number, H: number): string {
  if (frame === 'gold_ornate' || frame === 'classic_diploma') {
    return (
      '<svg class="es-frame-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<rect x="20" y="20" width="' + (W - 40) + '" height="' + (H - 40) + '" rx="26" fill="none" stroke="' + t.border + '" stroke-width="4.5"/>' +
      '<rect x="34" y="34" width="' + (W - 68) + '" height="' + (H - 68) + '" rx="18" fill="none" stroke="' + t.accent + '" stroke-width="2" stroke-opacity="0.72"/>' +
      '<path d="M34 94 V34 H94 M' + (W - 94) + ' 34 H' + (W - 34) + ' V94 M34 ' + (H - 94) + ' V' + (H - 34) + ' H94 M' + (W - 94) + ' ' + (H - 34) + ' H' + (W - 34) + ' V' + (H - 94) + '" fill="none" stroke="' + t.accent + '" stroke-width="6" stroke-linecap="round"/>' +
      '</svg>'
    );
  }
  if (frame === 'arabesque_arch' || frame === 'islamic_dome') {
    return (
      '<svg class="es-frame-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M 28 135 Q ' + (W / 2) + ' 8 ' + (W - 28) + ' 135 L ' + (W - 28) + ' ' + (H - 28) + ' L 28 ' + (H - 28) + ' Z" fill="none" stroke="' + t.border + '" stroke-width="4.5"/>' +
      '<path d="M 42 146 Q ' + (W / 2) + ' 30 ' + (W - 42) + ' 146 L ' + (W - 42) + ' ' + (H - 42) + ' L 42 ' + (H - 42) + ' Z" fill="none" stroke="' + t.accent + '" stroke-width="1.8" stroke-opacity="0.65"/>' +
      '</svg>'
    );
  }
  if (frame === 'floral_border' || frame === 'ribbon_pastel') {
    return (
      '<svg class="es-frame-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<rect x="24" y="24" width="' + (W - 48) + '" height="' + (H - 48) + '" rx="38" fill="none" stroke="' + t.border + '" stroke-width="3.5" stroke-dasharray="14 8"/>' +
      '<circle cx="48" cy="48" r="14" fill="' + t.accent + '" opacity="0.55"/>' +
      '<circle cx="' + (W - 48) + '" cy="48" r="14" fill="' + t.accent2 + '" opacity="0.55"/>' +
      '<circle cx="48" cy="' + (H - 48) + '" r="14" fill="' + t.accent2 + '" opacity="0.55"/>' +
      '<circle cx="' + (W - 48) + '" cy="' + (H - 48) + '" r="14" fill="' + t.accent + '" opacity="0.55"/>' +
      '</svg>'
    );
  }
  if (frame === 'tech_corners' || frame === 'sport_shield') {
    return (
      '<svg class="es-frame-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M22 110 V22 H110 M' + (W - 110) + ' 22 H' + (W - 22) + ' V110 M22 ' + (H - 110) + ' V' + (H - 22) + ' H110 M' + (W - 110) + ' ' + (H - 22) + ' H' + (W - 22) + ' V' + (H - 110) + '" fill="none" stroke="' + t.accent + '" stroke-width="7" stroke-linecap="square"/>' +
      '<rect x="34" y="34" width="' + (W - 68) + '" height="' + (H - 68) + '" rx="16" fill="none" stroke="' + t.border + '" stroke-width="1.5" stroke-opacity="0.5"/>' +
      '</svg>'
    );
  }
  return (
    '<svg class="es-frame-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
    '<rect x="22" y="22" width="' + (W - 44) + '" height="' + (H - 44) + '" rx="26" fill="none" stroke="' + t.border + '" stroke-width="2.5"/>' +
    '</svg>'
  );
}

export function buildStudioMotifSvg(motif: TemplateMotifAsset, t: StudioDesignTokens, size = 104): string {
  if (motif === 'none') return '';
  const svgWrap = (inner: string) =>
    '<svg width="' + size + '" height="' + size + '" viewBox="0 0 120 120" aria-hidden="true" style="display:block;flex-shrink:0;">' + inner + '</svg>';

  if (motif === 'trophy_gold') {
    return svgWrap(
      '<circle cx="60" cy="60" r="54" fill="' + t.accent + '" opacity="0.14"/>' +
      '<path d="M36 28 H84 V52 C84 68 74 79 60 82 C46 79 36 68 36 52 Z" fill="' + t.accent + '" stroke="' + t.accent2 + '" stroke-width="3"/>' +
      '<path d="M36 36 H24 C24 52 30 58 38 58 M84 36 H96 C96 52 90 58 82 58" fill="none" stroke="' + t.accent + '" stroke-width="5" stroke-linecap="round"/>' +
      '<rect x="53" y="80" width="14" height="14" fill="' + t.accent2 + '"/><rect x="38" y="94" width="44" height="10" rx="5" fill="' + t.accent + '"/>' +
      '<polygon points="60,39 63,48 73,48 65,54 68,63 60,57 52,63 55,54 47,48 57,48" fill="#FFFBEB"/>'
    );
  }
  if (motif === 'crown_royal' || motif === 'princess_tiara') {
    return svgWrap(
      '<circle cx="60" cy="60" r="54" fill="' + t.accent + '" opacity="0.14"/>' +
      '<path d="M22 82 L28 40 L48 58 L60 30 L72 58 L92 40 L98 82 Z" fill="' + t.accent + '" stroke="' + t.accent2 + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="22" y="84" width="76" height="10" rx="5" fill="' + t.accent2 + '"/>' +
      '<circle cx="60" cy="27" r="5" fill="' + t.accent2 + '"/><circle cx="28" cy="37" r="4" fill="' + t.accent2 + '"/><circle cx="92" cy="37" r="4" fill="' + t.accent2 + '"/>'
    );
  }
  if (motif === 'medal_ribbon' || motif === 'academic_seal') {
    return svgWrap(
      '<path d="M40 72 L30 108 L48 98 L58 108 L54 74 Z" fill="' + t.accent2 + '"/>' +
      '<path d="M80 72 L90 108 L72 98 L62 108 L66 74 Z" fill="' + t.accent + '" opacity="0.85"/>' +
      '<circle cx="60" cy="50" r="32" fill="' + t.accent + '" stroke="' + t.surface + '" stroke-width="4"/>' +
      '<circle cx="60" cy="50" r="24" fill="none" stroke="#FFFBEB" stroke-width="2" stroke-dasharray="4 3"/>' +
      '<polygon points="60,33 64,44 76,44 66,51 70,62 60,55 50,62 54,51 44,44 56,44" fill="#FFFBEB"/>'
    );
  }
  if (motif === 'lantern_gold' || motif === 'crescent_star' || motif === 'mosque_dome') {
    return svgWrap(
      '<circle cx="60" cy="60" r="54" fill="' + t.accent + '" opacity="0.14"/>' +
      '<path d="M68 24 A28 28 0 1 0 92 78 A22 22 0 1 1 68 24 Z" fill="' + t.accent + '"/>' +
      '<polygon points="82,34 85,42 94,42 87,47 89,55 82,50 75,55 77,47 70,42 79,42" fill="' + t.accent2 + '"/>'
    );
  }
  if (motif === 'flower_bouquet' || motif === 'butterfly_garden') {
    return svgWrap(
      '<circle cx="60" cy="60" r="52" fill="' + t.accent + '" opacity="0.12"/>' +
      '<circle cx="60" cy="40" r="16" fill="' + t.accent + '" opacity="0.85"/>' +
      '<circle cx="42" cy="56" r="16" fill="' + t.accent2 + '" opacity="0.82"/>' +
      '<circle cx="78" cy="56" r="16" fill="' + t.accent2 + '" opacity="0.82"/>' +
      '<circle cx="49" cy="76" r="15" fill="' + t.accent + '" opacity="0.8"/>' +
      '<circle cx="71" cy="76" r="15" fill="' + t.accent + '" opacity="0.8"/>' +
      '<circle cx="60" cy="58" r="13" fill="#FEF08A" stroke="' + t.accent2 + '" stroke-width="2.5"/>'
    );
  }
  if (motif === 'rocket_space' || motif === 'robot_future' || motif === 'speed_car') {
    return svgWrap(
      '<circle cx="60" cy="60" r="52" fill="' + t.accent + '" opacity="0.16"/>' +
      '<path d="M60 18 C74 34 78 56 74 78 H46 C42 56 46 34 60 18 Z" fill="' + t.accent + '" stroke="' + t.accent2 + '" stroke-width="3"/>' +
      '<circle cx="60" cy="50" r="10" fill="#FFFFFF" stroke="' + t.accent2 + '" stroke-width="3"/>' +
      '<path d="M46 66 L32 82 L46 78 Z M74 66 L88 82 L74 78 Z" fill="' + t.accent2 + '"/>' +
      '<path d="M52 82 L60 102 L68 82 Z" fill="#F59E0B"/>'
    );
  }
  if (motif === 'book_qa' || motif === 'qalam_scroll' || motif === 'brain_steps' || motif === 'check_quiz') {
    return svgWrap(
      '<circle cx="60" cy="60" r="52" fill="' + t.accent + '" opacity="0.14"/>' +
      '<path d="M24 38 C38 32 52 34 60 42 C68 34 82 32 96 38 V84 C82 78 68 80 60 88 C52 80 38 78 24 84 Z" fill="' + t.surface + '" stroke="' + t.accent + '" stroke-width="4"/>' +
      '<line x1="60" y1="42" x2="60" y2="88" stroke="' + t.accent + '" stroke-width="3"/>' +
      '<circle cx="60" cy="30" r="8" fill="' + t.accent2 + '"/>'
    );
  }
  return svgWrap(
    '<circle cx="60" cy="60" r="50" fill="' + t.accent + '" opacity="0.16"/>' +
    '<polygon points="60,20 71,45 98,47 77,64 84,91 60,76 36,91 43,64 22,47 49,45" fill="' + t.accent + '" stroke="' + t.accent2 + '" stroke-width="3"/>'
  );
}

/**
 * Generates a REAL miniature visual preview card HTML for each of the 50 templates in the Gallery!
 */
export function buildEnterpriseThumbHtml(tpl: EnterpriseTemplate50): string {
  const t = tpl.palette;
  return (
    '<div class="es-thumb-art" style="background:linear-gradient(145deg,' + t.bg + ' 0%,' + t.bg2 + ' 100%);border-color:' + t.border + ';">' +
      '<div class="es-thumb-inner" style="background:' + t.surface + ';border-color:' + t.accent + ';color:' + t.titleInk + ';">' +
        '<div class="es-thumb-top">' +
          buildStudioMotifSvg(tpl.motifAsset, t, 26) +
          '<span class="es-thumb-pill" style="background:' + t.badgeBg + ';color:' + t.badgeInk + ';">' + (tpl.cardMode === 'flashcard' ? 'س/ج' : '100%') + '</span>' +
        '</div>' +
        '<div class="es-thumb-line" style="background:' + t.titleInk + ';width:78%;"></div>' +
        '<div class="es-thumb-line" style="background:' + t.accent + ';width:52%;height:4px;"></div>' +
        '<div class="es-thumb-line" style="background:' + t.muted + ';width:66%;opacity:0.45;"></div>' +
      '</div>' +
    '</div>'
  );
}

function layerStyleAttr(layers: StudioLayerTransform[], key: StudioLayerKey, extra = ''): { hidden: boolean; style: string } {
  const l = layers.find((x) => x.key === key);
  if (!l) return { hidden: false, style: extra };
  if (!l.visible) return { hidden: true, style: 'display:none;' };
  const tf =
    (l.x || l.y || l.scale !== 1 || l.rotate)
      ? 'transform:translate(' + l.x + 'px,' + l.y + 'px) scale(' + l.scale.toFixed(2) + ') rotate(' + l.rotate + 'deg);'
      : '';
  const col = l.color ? 'color:' + l.color + ';' : '';
  const al = l.align ? 'text-align:' + l.align + ';' : '';
  const op = l.opacity < 1 ? 'opacity:' + l.opacity.toFixed(2) + ';' : '';
  const zi = 'position:relative;z-index:' + l.zIndex + ';';
  return { hidden: false, style: zi + tf + col + al + op + extra };
}

/**
 * MASTER DETERMINISTIC ENTERPRISE CARD RENDERER (50 Templates x 12 Layout Architectures x Award & Flashcard Modes).
 * Works 100% locally and offline — ZERO Gemini API calls!
 */
export function renderEnterpriseStudioCardHtml(
  doc: StudioProjectDoc,
  editable = true
): { html: string; W: number; H: number; contrastWarn: string; gradeWarnings: string[] } {
  const tpl = getEnterpriseTemplateById(doc.templateId);
  const t = resolveEffectiveStudioTokens(doc, tpl);
  const { W, H } = resolveStudioCanvasDims(doc.sizeId, doc.customWidth, doc.customHeight);
  const isLand = W > H * 1.15;
  const fScale = Math.max(0.72, Math.min(1.35, Number(doc.fontScale) || 1));
  const fTitle = doc.fontTitle || tpl.fontTitle || 'Amiri';
  const fBody = doc.fontBody || tpl.fontBody || 'Cairo';
  const motif: TemplateMotifAsset = doc.motifOverride || tpl.motifAsset;
  const layers = doc.layers || [];

  const contrastVal = computeHexContrastRatio(t.titleInk, t.surface);
  const contrastWarn = contrastVal < 4.5
    ? '⚠️ تنبيه تباين لوني (' + contrastVal + ':1) — يُنصح باختيار لون نص أغمق أو خلفية أفتح لسهولة القراءة.'
    : '';

  const imgState = doc.image;
  const hasImg = Boolean(imgState?.dataUrl);
  const imgStyle =
    'object-fit:' + (imgState?.fit || 'cover') + ';transform:scale(' + (imgState?.zoom || 1).toFixed(2) + ') translate(' + (imgState?.panX || 0) + 'px,' + (imgState?.panY || 0) + 'px);';

  const bgImageLayer =
    hasImg && imgState.mode === 'background'
      ? '<div class="es-bg-photo"><img src="' + imgState.dataUrl + '" alt="" style="' + imgStyle + '"/><div class="es-bg-photo-veil" style="background:' + t.bg + ';"></div></div>'
      : '';

  const frameLayer = layerStyleAttr(layers, 'frame');
  const ornLayer = layerStyleAttr(layers, 'ornaments');
  const hdrLayer = layerStyleAttr(layers, 'header');
  const motifLayer = layerStyleAttr(layers, 'motif');
  const imgLayer = layerStyleAttr(layers, 'image');
  const titLayer = layerStyleAttr(layers, 'title');
  const subLayer = layerStyleAttr(layers, 'subtitle');
  const primLayer = layerStyleAttr(layers, 'primary_name');
  const bodyLayer = layerStyleAttr(layers, 'score_or_body');
  const encLayer = layerStyleAttr(layers, 'encouragement');
  const footLayer = layerStyleAttr(layers, 'footer');

  const inlineImageHtml =
    hasImg && (imgState.mode === 'inside' || imgState.mode === 'reference') && !imgLayer.hidden
      ? '<div class="es-photo-slot' + (isLand ? ' is-land' : '') + '" style="' + imgLayer.style + 'border-color:' + t.accent + ';"><img src="' + imgState.dataUrl + '" alt="" style="' + imgStyle + '"/></div>'
      : '';

  const motifHtml = !motifLayer.hidden && motif !== 'none'
    ? '<div class="es-motif-wrap" style="' + motifLayer.style + '">' + buildStudioMotifSvg(motif, t, isLand ? 86 : 98) + '</div>'
    : '';

  const bleedGuidesHtml = editable && (doc.showSafeGuides || doc.showBleed)
    ? '<div class="es-print-guides" aria-hidden="true">' +
        (doc.showBleed ? '<div class="es-bleed-box"><span>Bleed 3mm</span></div>' : '') +
        (doc.showSafeGuides ? '<div class="es-safe-box"><span>منطقة الأمان للطباعة</span></div>' : '') +
      '</div>'
    : '';

  let innerBodyHtml = '';
  let gradeWarnings: string[] = [];

  if (doc.mode === 'award') {
    const aw = doc.award;
    const calc = computeSafeAwardGrade(aw.score, aw.maxScore, doc.gradeThresholds);
    gradeWarnings = calc.warnings;
    const gradeText = (aw.customGradeLabel || '').trim() || calc.gradeLabel;
    const praiseText = (aw.encouragement || '').trim() || pickLocalEncouragementPhrase(calc.tier, aw.studentName + aw.subject);
    const starsFilled = calc.percentage >= 95 ? 5 : calc.percentage >= 85 ? 4 : calc.percentage >= 70 ? 3 : calc.percentage >= 50 ? 2 : 1;
    const starsHtml = '<div class="es-stars">' + [1, 2, 3, 4, 5].map((i) => '<span style="color:' + (i <= starsFilled ? '#F59E0B' : 'rgba(148,163,184,0.4)') + ';">' + (i <= starsFilled ? '★' : '☆') + '</span>').join('') + '</div>';

    const logoHtml = appState.settings.schoolLogoDataUrl
      ? '<img class="es-school-logo" src="' + appState.settings.schoolLogoDataUrl + '" alt=""/>'
      : '';

    const headerBlock = !hdrLayer.hidden
      ? '<div class="es-card-hdr" style="' + hdrLayer.style + '">' +
          logoHtml +
          '<span class="es-school-nm">' + esc(aw.schoolName || appState.settings.schoolName || 'مدرسة التوحيد') + '</span>' +
        '</div>'
      : '';

    const titleBlock = !titLayer.hidden
      ? '<div class="es-ribbon-title" style="' + titLayer.style + 'background:' + t.badgeBg + ';color:' + t.badgeInk + ';">' + esc(aw.title || 'شهادة تفوّق وتكريم') + '</div>'
      : '';

    const subBlock = !subLayer.hidden && aw.subtitle
      ? '<div class="es-sub-txt" style="' + subLayer.style + '">' + esc(aw.subtitle) + '</div>'
      : '';

    const nameBlock = !primLayer.hidden
      ? '<h1 class="es-student-name" style="' + primLayer.style + '">' + esc(aw.studentName || 'اسم الطالب المتميّز') + '</h1>'
      : '';

    const metaChips = [aw.subject ? ('📚 ' + aw.subject) : '', aw.gradeClass ? ('🎓 ' + aw.gradeClass) : ''].filter(Boolean);
    const metaLine = metaChips.length
      ? '<div class="es-meta-line">' + metaChips.map((m) => '<span class="es-meta-chip">' + esc(m) + '</span>').join('') + '</div>'
      : '';

    const scoreBlock = !bodyLayer.hidden
      ? '<div class="es-score-plaque" style="' + bodyLayer.style + '">' +
          (aw.hideNumericScore
            ? '<div class="es-grade-only">' + esc(gradeText) + '</div>' + starsHtml
            : '<div class="es-score-row">' +
                '<span class="es-pct-big"><bdi dir="ltr">' + calc.percentage + '%</bdi></span>' +
                '<div class="es-score-col">' +
                  '<span class="es-frac-pill" style="background:' + t.badgeBg + ';color:' + t.badgeInk + ';">الدرجة: <bdi dir="ltr">' + calc.score + ' / ' + calc.maxScore + '</bdi></span>' +
                  '<span class="es-grade-lbl">' + esc(gradeText) + '</span>' +
                '</div>' +
                starsHtml +
              '</div>') +
        '</div>'
      : '';

    const encBlock = !encLayer.hidden
      ? '<p class="es-praise-txt" style="' + encLayer.style + '">' + esc(praiseText) + '</p>'
      : '';

    const footerBlock = !footLayer.hidden
      ? '<div class="es-card-foot" style="' + footLayer.style + '">' +
          '<span class="es-foot-date">' + esc(aw.dateStr || new Date().toISOString().slice(0, 10)) + '</span>' +
          (aw.showSignature
            ? '<span class="es-foot-sig">' + esc(aw.teacherName || appState.settings.signature || 'جمال خالد قطريب') + '</span>'
            : '<span></span>') +
        '</div>'
      : '';

    innerBodyHtml =
      '<div class="es-surface es-arch-' + tpl.layoutArch + (isLand ? ' is-land' : '') + '">' +
        headerBlock +
        '<div class="es-center-stack">' +
          '<div class="es-visual-pair">' + motifHtml + inlineImageHtml + '</div>' +
          titleBlock +
          subBlock +
          nameBlock +
          metaLine +
          scoreBlock +
          encBlock +
        '</div>' +
        footerBlock +
      '</div>';
  } else {
    // EDUCATIONAL FLASHCARD MODE (Single-face, Two-face Front/Back Flip, MCQ, T/F, Terms, Steps, Hint!)
    const fc = doc.flashcard;
    const kindNames: Record<string, string> = {
      qa: 'سؤال وجواب', term_def: 'مصطلح وتعريف', concept: 'مفهوم وشرح',
      image_label: 'بطاقة مصوّرة', mcq: 'اختيار من متعدد', tf: 'صح أم خطأ',
      fill_blank: 'أكمل الفراغ', order_steps: 'رتّب الخطوات', hint_card: 'سؤال مع تلميح',
      review: 'بطاقة مراجعة', memorize: 'بطاقة حفظ', quiz: 'بطاقة اختبار',
      info: 'بطاقة معلومات', vocab: 'بطاقة مفردات', grammar: 'بطاقة قواعد'
    };

    const showBackOnly = fc.displayMode === 'two_sided' && fc.flipped;
    const hideAnswerInFront = (fc.displayMode === 'two_sided' || fc.displayMode === 'quiz') && !fc.flipped;

    const headerBlock = !hdrLayer.hidden
      ? '<div class="es-card-hdr" style="' + hdrLayer.style + '">' +
          '<span class="es-fc-badge" style="background:' + t.badgeBg + ';color:' + t.badgeInk + ';">' + esc(kindNames[fc.kind] || 'بطاقة تعليمية') + '</span>' +
          '<span class="es-school-nm">' + esc(fc.subject || 'تعليمي') + (fc.unit ? ' • ' + esc(fc.unit) : '') + '</span>' +
        '</div>'
      : '';

    const titleBlock = !titLayer.hidden && fc.title
      ? '<div class="es-fc-title" style="' + titLayer.style + '">' + esc(fc.title) + '</div>'
      : '';

    const qBlock = !primLayer.hidden && !showBackOnly
      ? '<div class="es-fc-qbox" style="' + primLayer.style + '">' +
          '<span class="es-fc-lbl">السؤال / المفهوم</span>' +
          '<h1 class="es-fc-qtxt">' + esc(fc.question || 'اكتب سؤالك أو المفهوم التعليمي هنا...') + '</h1>' +
        '</div>'
      : '';

    let optsHtml = '';
    if (!showBackOnly && (fc.kind === 'mcq' || fc.kind === 'tf')) {
      const opts = fc.kind === 'tf' ? ['صح ✓', 'خطأ ✗'] : (fc.options || []).filter((x) => x.trim());
      if (opts.length) {
        const letters = ['أ', 'ب', 'ج', 'د'];
        optsHtml =
          '<div class="es-fc-opts">' +
          opts.map((o, idx) => {
            const isAns = !hideAnswerInFront && idx === fc.correctIndex;
            return '<div class="es-fc-opt' + (isAns ? ' is-correct' : '') + '"><strong>' + (letters[idx] || String(idx + 1)) + ')</strong> ' + esc(o) + (isAns ? ' ✓' : '') + '</div>';
          }).join('') +
          '</div>';
      }
    }

    const hintHtml = fc.showHint && fc.hint
      ? '<div class="es-fc-hint">💡 تلميح: ' + esc(fc.hint) + '</div>'
      : '';

    const aBlock = !bodyLayer.hidden
      ? (hideAnswerInFront
          ? '<div class="es-fc-hidden-ans">↺ اضغط «كشف الإجابة / قلب البطاقة» لعرض الإجابة والشرح</div>'
          : '<div class="es-fc-abox" style="' + bodyLayer.style + '">' +
              '<span class="es-fc-lbl" style="background:' + t.badgeBg + ';color:' + t.badgeInk + ';">' + (showBackOnly ? 'الوجه الخلفي — الإجابة' : 'الإجابة النموذجية') + '</span>' +
              '<div class="es-fc-atxt">' + esc(fc.answer || 'اكتب الإجابة الدقيقة هنا...') + '</div>' +
            '</div>')
      : '';

    const expBlock = !encLayer.hidden && !hideAnswerInFront && fc.explanation
      ? '<div class="es-fc-exp" style="' + encLayer.style + '">📌 ' + esc(fc.explanation) + '</div>'
      : '';

    const footMeta = [fc.source ? ('المصدر: ' + fc.source) : '', fc.pageNumber ? ('ص ' + fc.pageNumber) : ''].filter(Boolean).join(' • ') || (appState.settings.schoolName || 'مدرسة التوحيد');
    const footerBlock = !footLayer.hidden
      ? '<div class="es-card-foot" style="' + footLayer.style + '">' +
          '<span class="es-foot-date">' + esc(footMeta) + '</span>' +
          '<span class="es-foot-sig">' + esc(appState.settings.signature || 'جمال خالد قطريب') + '</span>' +
        '</div>'
      : '';

    innerBodyHtml =
      '<div class="es-surface es-arch-' + tpl.layoutArch + (isLand ? ' is-land' : '') + '">' +
        headerBlock +
        '<div class="es-center-stack">' +
          '<div class="es-visual-pair">' + motifHtml + inlineImageHtml + '</div>' +
          titleBlock +
          qBlock +
          optsHtml +
          hintHtml +
          aBlock +
          expBlock +
        '</div>' +
        footerBlock +
      '</div>';
  }

  const vars = [
    '--es-bg:' + t.bg,
    '--es-bg2:' + t.bg2,
    '--es-surf:' + t.surface,
    '--es-ink:' + t.ink,
    '--es-title:' + t.titleInk,
    '--es-muted:' + t.muted,
    '--es-acc:' + t.accent,
    '--es-acc2:' + t.accent2,
    '--es-bdr:' + t.border,
    '--es-badge-bg:' + t.badgeBg,
    '--es-badge-ink:' + t.badgeInk,
    "--es-ftitle:'" + fTitle + "'",
    "--es-fbody:'" + fBody + "'",
    '--es-scale:' + fScale.toFixed(2)
  ].join(';') + ';';

  const html =
    '<div id="es-card-root" dir="rtl" class="es-card-root' + (t.dark ? ' is-dark' : '') + (isLand ? ' is-land' : '') + '" style="width:' + W + 'px;height:' + H + 'px;' + vars + '">' +
      buildStudioBgSvg(tpl.bgStyle, t, W, H) +
      bgImageLayer +
      (doc.showFrame && !frameLayer.hidden ? '<div class="es-layer-abs" style="' + frameLayer.style + '">' + buildStudioFrameSvg(tpl.frameAsset, t, W, H) + '</div>' : '') +
      (doc.showOrnaments && !ornLayer.hidden ? '<div class="es-orn-corner top-r" style="' + ornLayer.style + '">✦</div><div class="es-orn-corner bot-l" style="' + ornLayer.style + '">✦</div>' : '') +
      bleedGuidesHtml +
      innerBodyHtml +
    '</div>';

  return { html, W, H, contrastWarn, gradeWarnings };
}

/**
 * Automatic Arabic Overflow Guard:
 * Measures real scrollHeight vs clientHeight on mounted card and gracefully shrinks --es-scale down to 0.72 floor!
 */
export function autoFitEnterpriseCard(root: HTMLElement): { overflowed: boolean; appliedScale: number } {
  const surf = root.querySelector<HTMLElement>('.es-surface');
  if (!surf) return { overflowed: false, appliedScale: 1 };
  let curScale = Number(root.style.getPropertyValue('--es-scale')) || 1;
  let guard = 0;
  while (surf.scrollHeight > surf.clientHeight + 3 && curScale > 0.72 && guard < 12) {
    curScale = Number(Math.max(0.72, curScale - 0.04).toFixed(2));
    root.style.setProperty('--es-scale', String(curScale));
    guard++;
  }
  return { overflowed: surf.scrollHeight > surf.clientHeight + 4, appliedScale: curScale };
}

export function mountEnterpriseStudioCard(
  doc: StudioProjectDoc,
  hostId = 'es-stage-host'
): { contrastWarn: string; gradeWarnings: string[]; overflowed: boolean } {
  const host = $(hostId);
  const { html, W, H, contrastWarn, gradeWarnings } = renderEnterpriseStudioCardHtml(doc, true);
  if (!host) return { contrastWarn, gradeWarnings, overflowed: false };

  disconnectEnterpriseStudioObserver();
  host.innerHTML = html;
  const root = host.querySelector<HTMLElement>('#es-card-root');
  let overflowed = false;

  if (root) {
    overflowed = autoFitEnterpriseCard(root).overflowed;
    const fit = () => {
      const availW = Math.max(220, host.clientWidth || 320);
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
      activeStudioResizeObserver = new ResizeObserver(() => fit());
      activeStudioResizeObserver.observe(host);
    }
  }
  return { contrastWarn, gradeWarnings, overflowed };
}

/**
 * Independent Offline Export Engine (PNG / JPEG / PDF — 0 Gemini dependency!)
 */
export async function captureEnterpriseStudioCard(
  doc: StudioProjectDoc,
  mime: 'image/png' | 'image/jpeg' = 'image/png',
  qualityTier: 'normal' | 'high' | 'print' = 'high'
): Promise<{ dataUrl: string; W: number; H: number }> {
  await ensureFontsLoaded();
  const { html, W, H } = renderEnterpriseStudioCardHtml(doc, false);
  const pr = qualityTier === 'normal' ? 1.5 : (qualityTier === 'print' ? 3.2 : 2.2);

  document.querySelectorAll('.es-cap-sandbox').forEach((n) => n.remove());
  const sandbox = document.createElement('div');
  sandbox.className = 'es-cap-sandbox';
  sandbox.style.cssText = 'position:fixed;left:-99999px;top:0;width:' + W + 'px;height:' + H + 'px;overflow:hidden;pointer-events:none;z-index:-1;';
  sandbox.innerHTML = html;
  document.body.appendChild(sandbox);
  const node = sandbox.firstElementChild as HTMLElement | null;
  try {
    if (!node) throw new Error('تعذّر تجهيز لوحة التصدير.');
    autoFitEnterpriseCard(node);
    return await captureDomNodeCrisp(node, W, H, pr, mime);
  } finally {
    sandbox.remove();
  }
}

export function buildEnterprisePrintSheetHtml(
  title: string,
  cardHtmlList: string[],
  W: number,
  H: number,
  paper: 'A4' | 'A5' = 'A4',
  perPage: 1 | 4 = 1,
  cutLines = true
): string {
  const isLand = W > H;
  const cssTxt = Array.from(document.styleSheets)
    .map((ss) => { try { return Array.from(ss.cssRules).map((r) => r.cssText).join('\n'); } catch (_) { return ''; } })
    .join('\n');

  const pages: string[] = [];
  if (perPage === 4) {
    const cellW = 92 * 3.7795;
    const cellH = 132 * 3.7795;
    const sc = Math.min(cellW / W, cellH / H);
    for (let i = 0; i < cardHtmlList.length; i += 4) {
      const chunk = cardHtmlList.slice(i, i + 4);
      pages.push(
        '<section class="es-sheet-4up">' +
          chunk.map((inner) =>
            '<div class="es-4cell' + (cutLines ? ' has-cut' : '') + '"><div class="es-vf" style="width:' + Math.round(W * sc) + 'px;height:' + Math.round(H * sc) + 'px;"><div style="width:' + W + 'px;height:' + H + 'px;transform:scale(' + sc.toFixed(5) + ');transform-origin:top right;position:relative;">' + inner + '</div></div></div>'
          ).join('') +
        '</section>'
      );
    }
  } else {
    const mmW = paper === 'A5' ? (isLand ? 196 : 134) : (isLand ? 282 : 196);
    const mmH = paper === 'A5' ? (isLand ? 134 : 196) : (isLand ? 196 : 282);
    const sc = Math.min((mmW * 3.7795) / W, (mmH * 3.7795) / H);
    cardHtmlList.forEach((inner) => {
      pages.push(
        '<section class="es-sheet-1up"><div class="es-vf" style="width:' + Math.round(W * sc) + 'px;height:' + Math.round(H * sc) + 'px;"><div style="width:' + W + 'px;height:' + H + 'px;transform:scale(' + sc.toFixed(5) + ');transform-origin:top right;position:relative;">' + inner + '</div></div></section>'
      );
    });
  }

  return (
    '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>' + esc(title) + '</title>' +
    '<style>@page{size:' + paper + (perPage === 1 && isLand ? ' landscape' : ' portrait') + ';margin:6mm;}' + cssTxt +
    'body{margin:0;padding:12px;background:#E2E8F0;font-family:Cairo,sans-serif;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}' +
    '.pbar{position:sticky;top:0;z-index:30;background:#0F172A;color:#fff;padding:10px 14px;border-radius:12px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;}' +
    '.pbar button{background:#D97706;color:#fff;border:none;border-radius:10px;padding:8px 18px;font-weight:900;font-family:inherit;cursor:pointer;}' +
    '.es-sheet-1up{page-break-after:always;display:flex;align-items:center;justify-content:center;padding:8px 0;}' +
    '.es-sheet-4up{page-break-after:always;width:196mm;min-height:278mm;margin:8px auto;background:#fff;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:4mm;padding:4mm;box-sizing:border-box;}' +
    '.es-4cell{display:flex;align-items:center;justify-content:center;padding:2mm;overflow:hidden;}' +
    '.es-4cell.has-cut{border:1px dashed #94A3B8;}' +
    '.es-vf{overflow:hidden;border-radius:10px;}' +
    '@media print{.pbar{display:none!important;}body{background:#fff;padding:0;}.es-sheet-4up{margin:0;}}</style></head><body>' +
    '<div class="pbar"><span>🖨️ جاهز للطباعة الاحترافية (' + cardHtmlList.length + ' بطاقة • ' + paper + ')</span><button type="button" onclick="window.print()">طباعة / حفظ PDF</button></div>' +
    pages.join('') +
    '</body></html>'
  );
}
