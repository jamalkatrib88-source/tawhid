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
  type EduCardSlide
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
