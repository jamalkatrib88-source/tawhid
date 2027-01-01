import { appState, DEFAULTS, $, esc } from '../core/state';
import { buildQrMatrix } from '../core/crypto-qr';
import { normArAlnum } from '../core/architecture';
import { captureDomNodeCrisp, isMobileWebView } from '../core/safe-capture';
import { ensureFontsLoaded, roundRect } from '../studio/renderer';
import {
  cardDimsForRatio,
  type CardSignMode,
  type CardThemeId,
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

function buildThemeDecorSvg(theme: CardThemeId, W: number, H: number): string {
  const u = nextCardSvgUid();
  if (theme === 'swiss_ivory' || theme === 'cobalt_apple') {
    const col = theme === 'swiss_ivory' ? '#C81E1E' : '#1D4ED8';
    return (
      '<svg class="ec-decor-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<rect x="0" y="0" width="' + W + '" height="14" fill="' + col + '"/>' +
      '<circle cx="' + (W - 40) + '" cy="40" r="240" fill="' + col + '" opacity="0.045"/>' +
      '<circle cx="60" cy="' + (H - 40) + '" r="280" fill="' + col + '" opacity="0.035"/>' +
      '</svg>'
    );
  }
  if (theme === 'emerald_andalus' || theme === 'obsidian_gold' || theme === 'crimson_gold') {
    const g1 = theme === 'obsidian_gold' ? '#F5C451' : '#EAB308';
    return (
      '<svg class="ec-decor-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><radialGradient id="eg_' + u + '" cx="18%" cy="10%" r="58%"><stop offset="0%" stop-color="' + g1 + '" stop-opacity="0.22"/><stop offset="100%" stop-color="' + g1 + '" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#eg_' + u + ')"/>' +
      '<rect x="22" y="22" width="' + (W - 44) + '" height="' + (H - 44) + '" rx="34" fill="none" stroke="' + g1 + '" stroke-opacity="0.34" stroke-width="2.5"/>' +
      '</svg>'
    );
  }
  if (theme === 'kids_sunshine') {
    return (
      '<svg class="ec-decor-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<circle cx="90" cy="80" r="140" fill="#FDE047" opacity="0.26"/>' +
      '<circle cx="' + (W - 70) + '" cy="' + (H - 90) + '" r="170" fill="#6EE7B7" opacity="0.22"/>' +
      '<circle cx="' + (W - 110) + '" cy="130" r="55" fill="#7DD3FC" opacity="0.25"/>' +
      '</svg>'
    );
  }
  if (theme === 'royal_night') {
    return (
      '<svg class="ec-decor-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><radialGradient id="rn1_' + u + '" cx="14%" cy="12%" r="52%"><stop offset="0%" stop-color="#38BDF8" stop-opacity="0.26"/><stop offset="100%" stop-color="#38BDF8" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="rn2_' + u + '" cx="88%" cy="88%" r="48%"><stop offset="0%" stop-color="#F5C451" stop-opacity="0.20"/><stop offset="100%" stop-color="#F5C451" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#rn1_' + u + ')"/>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#rn2_' + u + ')"/>' +
      '</svg>'
    );
  }
  if (theme === 'slate_chalk') {
    return (
      '<svg class="ec-decor-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<rect x="24" y="24" width="' + (W - 48) + '" height="' + (H - 48) + '" rx="28" fill="none" stroke="#FFFFFF" stroke-opacity="0.14" stroke-width="2" stroke-dasharray="10 8"/>' +
      '</svg>'
    );
  }
  const lightAccentMap: Record<string, string> = {
    royal_marble: '#B48332',
    andalus_mint: '#0F766E',
    damascus_blush: '#BE185D',
    violet_scholar: '#6D28D9',
    warm_parchment: '#9A3412',
    ocean_science: '#0284C7',
    forest_calm: '#15803D',
    sunset_coral: '#EA580C'
  };
  const acc = lightAccentMap[theme] || '#0F766E';
  return (
    '<svg class="ec-decor-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
    '<rect x="0" y="0" width="' + W + '" height="12" fill="' + acc + '"/>' +
    '<rect x="24" y="24" width="' + (W - 48) + '" height="' + (H - 48) + '" rx="34" fill="none" stroke="' + acc + '" stroke-opacity="0.20" stroke-width="2"/>' +
    '<circle cx="' + (W - 36) + '" cy="48" r="210" fill="' + acc + '" opacity="0.045"/>' +
    '<circle cx="48" cy="' + (H - 48) + '" r="230" fill="' + acc + '" opacity="0.035"/>' +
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
  return (
    '<div class="ec-gold-corner" dir="rtl">' +
    '<span class="ec-gold-corner-txt">' + esc(sigText) + '</span>' +
    ico +
    '</div>'
  );
}

function normCardText(s: string): string {
  return normArAlnum(s);
}

function isNearDuplicateText(a: string, b: string): boolean {
  const stop = new Set(['في', 'من', 'على', 'الي', 'عن', 'هو', 'هي', 'ان', 'او', 'مع', 'هذا', 'هذه', 'التي', 'الذي']);
  const ta = new Set(normCardText(a).split(' ').filter((w) => w.length >= 2 && !stop.has(w)));
  const tb = new Set(normCardText(b).split(' ').filter((w) => w.length >= 2 && !stop.has(w)));
  if (!ta.size || !tb.size) return false;
  let inter = 0;
  ta.forEach((w) => { if (tb.has(w)) inter++; });
  return inter / Math.min(ta.size, tb.size) >= 0.62;
}


function pickSemanticIconSvg(title: string): string {
  const t = String(title || '');
  const open = '<svg class="ec-sem-ico" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  if (/دليل|آية|حديث|قرآن|قال/.test(t)) return open + '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>';
  if (/قسم|أقسام|أنواع|نوع|فرع|تصنيف/.test(t)) return open + '<line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>';
  if (/شرط|شروط|أركان|ركن|ضابط|قاعدة|حكم/.test(t)) return open + '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>';
  if (/مثال|تطبيق|واقع|نموذج/.test(t)) return open + '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>';
  if (/تنبيه|تحذير|خطر|ممنوع|احذر/.test(t)) return open + '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
  if (/فرق|مقارنة|بين/.test(t)) return open + '<line x1="12" y1="3" x2="12" y2="21"/><path d="M5 7h14"/><path d="M4 14l3-7 3 7a3 3 0 0 1-6 0z"/><path d="M14 14l3-7 3 7a3 3 0 0 1-6 0z"/></svg>';
  return open + '<polyline points="20 6 9 17 4 12"/></svg>';
}

function fitCardHeadingFactor(heading: string): number {
  const len = String(heading || '').trim().length;
  if (len <= 24) return 1;
  if (len <= 42) return 0.88;
  return 0.78;
}

function buildBodyByFormat(deck: EduCardDeck, sl: EduCardSlide, editable: boolean): string {
  const ce = editable ? ' contenteditable="true" spellcheck="false"' : '';
  const items = Array.isArray(sl.items) ? sl.items.slice(0, 12) : [];

  if (deck.format === 'quote') {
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

  if (deck.format === 'concept') {
    const leadItem = items[0];
    const leadTitle = leadItem?.title && !isNearDuplicateText(leadItem.title, sl.heading) ? leadItem.title : '';
    const defText = leadItem?.text || leadItem?.title || sl.subtitle || 'شرح المفهوم بأسلوب مبسّط وواضح.';
    const distinctRest = items
      .map((it, origIdx) => ({ it, origIdx }))
      .slice(1)
      .filter(({ it }) => {
        const body = it.text || it.title;
        return Boolean(body) && !isNearDuplicateText(body, defText);
      });

    const firstRest = distinctRest[0];
    const useCallout = Boolean(firstRest && (distinctRest.length === 1 || /مثال|دليل|آية|حديث|قاعدة|تنبيه|حكم/.test(firstRest.it.title || '')));
    const calloutEntry = useCallout ? firstRest : null;
    const gridEntries = useCallout ? distinctRest.slice(1) : distinctRest;
    const use2ColConcept = gridEntries.length >= 2 && deck.ratio !== '9:16' && gridEntries.every((e) => (e.it.text || '').length < 110);
    const oddConcept = use2ColConcept && gridEntries.length % 2 === 1;

    return (
      '<div class="ec-concept-box">' +
      (leadTitle ? '<div class="ec-concept-lead-tag ab-editable" data-ec-item="0" data-ec-key="title"' + ce + '>' + formatRichArabic(leadTitle) + '</div>' : '') +
      '<p class="ec-concept-def ab-editable" data-ec-item="0" data-ec-key="text"' + ce + '>' + formatRichArabic(defText) + '</p>' +
      (calloutEntry
        ? '<div class="ec-concept-ex">' +
          (calloutEntry.it.title ? '<div class="ec-concept-ex-lbl ab-editable" data-ec-item="' + calloutEntry.origIdx + '" data-ec-key="title"' + ce + '>' + pickSemanticIconSvg(calloutEntry.it.title) + '<span>' + esc(calloutEntry.it.title) + '</span></div>' : '') +
          '<p class="ec-concept-ex-txt ab-editable" data-ec-item="' + calloutEntry.origIdx + '" data-ec-key="text"' + ce + '>' + formatRichArabic(calloutEntry.it.text || calloutEntry.it.title) + '</p>' +
          '</div>'
        : '') +
      (gridEntries.length
        ? '<div class="ec-grid ' + (use2ColConcept ? 'c2' : 'c1') + '">' +
          gridEntries.map(({ it, origIdx }, k) =>
            '<div class="ec-card' + (oddConcept && k === 0 ? ' ec-span2' : '') + '" style="padding:18px 20px;">' +
            '<div class="ec-card-txt">' +
            (it.title ? '<h3 class="ec-ctitle ab-editable" data-ec-item="' + origIdx + '" data-ec-key="title"' + ce + '>' + formatRichArabic(it.title) + '</h3>' : '') +
            (it.text ? '<p class="ec-ctext ab-editable" data-ec-item="' + origIdx + '" data-ec-key="text"' + ce + '>' + formatRichArabic(it.text) + '</p>' : '') +
            '</div></div>'
          ).join('') +
          '</div>'
        : '') +
      '</div>'
    );
  }

  if (deck.format === 'compare') {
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
      '<div class="ec-cmp-col col-a">' +
      '<div class="ec-cmp-hd">' + esc(titleA) + '</div>' +
      renderCol(colA, 0) +
      '</div>' +
      '<div class="ec-cmp-col col-b">' +
      '<div class="ec-cmp-hd">' + esc(titleB) + '</div>' +
      (colB.length ? renderCol(colB, half) : '<div class="ec-cmp-item">أضف نقاط المقارنة الثانية من «النصوص»</div>') +
      '</div>' +
      '</div>'
    );
  }

  if (deck.format === 'steps') {
    return (
      '<div class="ec-steps-list">' +
      items.slice(0, 10).map((it, idx, arr) =>
        '<div class="ec-step-row">' +
        '<div class="ec-step-rail">' +
        '<div class="ec-step-circle">' + (idx + 1) + '</div>' +
        (idx < arr.length - 1 ? '<div class="ec-step-line"></div>' : '') +
        '</div>' +
        '<div class="ec-step-card">' +
        '<h3 class="ec-ctitle ab-editable" data-ec-item="' + idx + '" data-ec-key="title"' + ce + '>' + formatRichArabic(it.title) + '</h3>' +
        (it.text ? '<p class="ec-ctext ab-editable" data-ec-item="' + idx + '" data-ec-key="text"' + ce + '>' + formatRichArabic(it.text) + '</p>' : '') +
        '</div></div>'
      ).join('') +
      '</div>'
    );
  }

  if (deck.format === 'qa') {
    return (
      '<div class="ec-qa-list">' +
      items.slice(0, 8).map((it, idx) =>
        '<div class="ec-qa-item">' +
        '<div class="ec-qa-q"><span class="ec-num" style="width:42px;height:42px;font-size:20px;">س' + (idx + 1) + '</span>' +
        '<span class="ab-editable" data-ec-item="' + idx + '" data-ec-key="title"' + ce + '>' + formatRichArabic(it.title) + '</span></div>' +
        (it.text ? '<div class="ec-qa-a ab-editable" data-ec-item="' + idx + '" data-ec-key="text"' + ce + '>✦ ' + formatRichArabic(it.text) + '</div>' : '') +
        '</div>'
      ).join('') +
      '</div>'
    );
  }

  if (deck.format === 'formula') {
    const law = items[0] || { title: sl.heading, text: sl.subtitle };
    const rest = items.slice(1, 9);
    return (
      '<div>' +
      '<div class="ec-formula-hero ab-editable" data-ec-item="0" data-ec-key="title"' + ce + '>' + formatRichArabic(law.title + (law.text ? ' — ' + law.text : '')) + '</div>' +
      '<div class="ec-grid c1">' +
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

  if (deck.format === 'story') {
    return (
      '<div class="ec-grid c1">' +
      items.slice(0, 8).map((it, idx) =>
        '<div class="ec-story-card">' +
        '<div class="ec-num" style="border-radius:50%;">' + pickSemanticIconSvg(it.title) + '</div>' +
        '<div class="ec-card-txt">' +
        '<h3 class="ec-ctitle ab-editable" data-ec-item="' + idx + '" data-ec-key="title"' + ce + '>' + formatRichArabic(it.title) + '</h3>' +
        (it.text ? '<p class="ec-ctext ab-editable" data-ec-item="' + idx + '" data-ec-key="text"' + ce + '>' + formatRichArabic(it.text) + '</p>' : '') +
        '</div></div>'
      ).join('') +
      '</div>'
    );
  }


  if (deck.format === 'mindmap') {
    const branches = items.slice(0, 6);
    const cols = branches.length >= 4 ? 'c2' : 'c1';
    const uid = nextCardSvgUid();
    const stemSvg =
      '<svg viewBox="0 0 600 44" style="width:100%;height:34px;display:block;margin:-2px auto 4px;" aria-hidden="true">' +
      '<defs><linearGradient id="mm_' + uid + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="var(--ec-accent)"/><stop offset="100%" stop-color="var(--ec-accent-2, var(--ec-accent))"/></linearGradient></defs>' +
      '<path d="M300 2 V20 M300 20 C300 32 130 22 130 42 M300 20 C300 32 470 22 470 42 M300 20 V42" fill="none" stroke="url(#mm_' + uid + ')" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="300" cy="20" r="6" fill="var(--ec-accent)"/></svg>';
    return (
      '<div class="ec-mindmap-wrap">' +
        '<div class="ec-mm-root">' +
          '<span class="ec-mm-root-icon">' + pickSemanticIconSvg(sl.heading) + '</span>' +
          '<span class="ec-mm-root-txt">' + formatRichArabic(sl.heading) + '</span>' +
        '</div>' +
        stemSvg +
        '<div class="ec-grid ' + cols + '">' +
        branches.map((it, idx) =>
          '<div class="ec-mm-node">' +
            '<div class="ec-num" style="border-radius:50%;">' + String(idx + 1) + '</div>' +
            '<div class="ec-card-txt">' +
              '<h3 class="ec-ctitle ab-editable" data-ec-item="' + idx + '" data-ec-key="title"' + ce + '>' + formatRichArabic(it.title) + '</h3>' +
              (it.text ? '<p class="ec-ctext ab-editable" data-ec-item="' + idx + '" data-ec-key="text"' + ce + '>' + formatRichArabic(it.text) + '</p>' : '') +
            '</div>' +
          '</div>'
        ).join('') +
        '</div>' +
      '</div>'
    );
  }

  if (deck.format === 'timeline') {
    return (
      '<div class="ec-tl-wrap">' +
      items.slice(0, 6).map((it, idx) =>
        '<div class="ec-tl-row">' +
          '<div class="ec-tl-rail"><span class="ec-tl-node">' + String(idx + 1) + '</span>' + (idx < Math.min(items.length, 6) - 1 ? '<span class="ec-tl-line"></span>' : '') + '</div>' +
          '<div class="ec-tl-card">' +
            '<h3 class="ec-ctitle ab-editable" data-ec-item="' + idx + '" data-ec-key="title"' + ce + '>' + formatRichArabic(it.title) + '</h3>' +
            (it.text ? '<p class="ec-ctext ab-editable" data-ec-item="' + idx + '" data-ec-key="text"' + ce + '>' + formatRichArabic(it.text) + '</p>' : '') +
          '</div>' +
        '</div>'
      ).join('') +
      '</div>'
    );
  }

  // Default: 'summary' Bento Grid (smart 1-col for <=3 items, 2-col for >=4 items)
  const use2Col = items.length >= 4 && deck.ratio !== '9:16';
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

  const ce = editable ? ' contenteditable="true" spellcheck="false"' : '';
  const total = deck.slides.length;
  const itemCount = Array.isArray(sl.items) ? sl.items.length : 0;
  const isHoriz = deck.ratio === '16:9' || deck.ratio === '4:3';
  const effLayout = deck.layoutMode && deck.layoutMode !== 'auto'
    ? deck.layoutMode
    : (itemCount >= 4 ? (itemCount >= 6 && isHoriz ? 'grid3' : 'grid2') : 'stacked');
  const effFrame = deck.artFrame || 'islamic_arch';
  const denseCls = (itemCount >= 5 || (sl.heroImage && deck.heroStyle === 'top_banner' && itemCount >= 4)) ? ' ec-dense' : '';
  const layoutCls = ' ec-lay-' + effLayout + ' ec-art-' + effFrame + (deck.textAlign === 'center' ? ' ec-align-center' : '');
  const ratioCls = ' ec-ratio-' + deck.ratio.replace(':', '');
  const autoScale = (deck.fontScale || 1) * (isHoriz ? 0.86 : (itemCount >= 7 ? 0.84 : 1));
  const bgOp = Math.max(0.10, Math.min(0.80, Number(deck.bgOpacity ?? 0.32)));

  const bgHtml = sl.heroImage && deck.heroStyle === 'subtle_bg'
    ? '<img class="ec-bg-img" crossorigin="anonymous" src="' + sl.heroImage + '" style="opacity:' + bgOp.toFixed(2) + ';" alt="" /><div class="ec-bg-veil" style="opacity:' + (1 - bgOp * 0.45).toFixed(2) + ';"></div>'
    : '';
  const heroBannerHtml = sl.heroImage && deck.heroStyle === 'top_banner'
    ? '<div class="ec-hero-banner"><img crossorigin="anonymous" src="' + sl.heroImage + '" alt="" /></div>'
    : '';

  const schoolName = appState.settings.schoolName || 'مدرسة التوحيد';
  const sigName = appState.settings.signature || 'جمال خالد قطريب';
  const slidePillHtml = total > 1 ? ('بطاقة <bdi dir="ltr">' + (slideIdx + 1) + ' / ' + total + '</bdi>') : esc(deck.subject || 'بطاقة تعليمية');

  const headerHtml = deck.format === 'quote'
    ? ''
    : '<div class="ec-header-block">' +
      (sl.badge ? '<span class="ec-kicker ab-editable" data-ec-field="badge"' + ce + '>' + esc(sl.badge) + '</span>' : '') +
      '<h1 class="ec-h1 ab-editable" data-ec-field="heading" style="font-size:calc(' + Math.round(52 * fitCardHeadingFactor(sl.heading)) + 'px * var(--ec-scale, 1));"' + ce + '>' + formatRichArabic(sl.heading) + '</h1>' +
      (sl.subtitle && itemCount <= 6 && !isNearDuplicateText(sl.subtitle, sl.heading) ? '<p class="ec-sub ab-editable" data-ec-field="subtitle"' + ce + '>' + formatRichArabic(sl.subtitle) + '</p>' : '') +
      '</div>';

  const showTakeaway = Boolean(
    sl.takeaway &&
    deck.format !== 'quote' &&
    !isNearDuplicateText(sl.takeaway, sl.items?.[0]?.text || '') &&
    !isNearDuplicateText(sl.takeaway, sl.heading || '')
  );
  const signHtml = buildSignRightHtml(deck.signMode, sigName);
  const footHtml =
    '<div class="ec-foot">' +
    (showTakeaway
      ? '<div class="ec-takeaway"><span class="ec-take-tag">الخلاصة</span><span class="ab-editable" data-ec-field="takeaway"' + ce + ' style="flex:1;">' + formatRichArabic(sl.takeaway) + '</span></div>'
      : '') +
    (deck.signMode !== 'none'
      ? '<div class="ec-sign-bar"><span class="ec-foot-meta">' + esc(deck.subject || schoolName) + '</span>' + signHtml + '</div>'
      : '') +
    '</div>';

  const rootStyle =
    'width:' + W + 'px;height:' + H + 'px;' +
    '--ec-font:' + "'" + (deck.font || 'Cairo') + "';" +
    '--ec-scale:' + autoScale.toFixed(2) + ';';

  const html =
    ((deck.customAccent ? '' : '') + '') +
    '<div id="ec-card-root" dir="rtl" class="ec-root ec-t-' + deck.theme + denseCls + layoutCls + ratioCls + (deck.pureWhitePrint ? ' ec-pure-white' : '') + (deck.frostedCard ? ' ec-frosted' : '') + (deck.hybridEditorial ? ' ec-hybrid-editorial' : '') + '" style="' + rootStyle +
    (deck.customAccent ? ('--ec-accent:' + deck.customAccent + ';') : '') +
    (deck.customBg && !deck.pureWhitePrint ? ('--ec-bg:' + deck.customBg + ';') : '') +
    (deck.padScale ? ('--ec-pad-scale:' + Number(deck.padScale).toFixed(2) + ';') : '') +
    (deck.radiusScale ? ('--ec-rad-scale:' + Number(deck.radiusScale).toFixed(2) + ';') : '') + '">' +
    bgHtml +
    buildThemeDecorSvg(deck.theme, W, H) +
    '<div class="ec-inner">' +
    '<div class="ec-mast">' +
    '<div class="ec-school"><span class="ec-school-dot"></span><span>' + esc(schoolName) + '</span></div>' +
    '<div class="ec-pill">' + slidePillHtml + '</div>' +
    '</div>' +
    heroBannerHtml +
    headerHtml +
    '<div class="ec-body">' + buildBodyByFormat(deck, sl, editable) + '</div>' +
    footHtml +
    '</div></div>';

  return { html, W, H };
}

export function autoFitEduCard(root: HTMLElement): boolean {
  if (root.scrollHeight > root.clientHeight + 3) {
    root.classList.add('ec-dense');
  }
  let sc = Number(root.style.getPropertyValue('--ec-scale')) || 1;
  let guard = 0;
  while (root.scrollHeight > root.clientHeight + 3 && sc > 0.64 && guard < 14) {
    sc = Number(Math.max(0.64, sc - 0.035).toFixed(3));
    root.style.setProperty('--ec-scale', String(sc));
    guard++;
  }
  return root.scrollHeight > root.clientHeight + 4;
}

export function mountLiveEduCard(
  deck: EduCardDeck,
  slideIdx: number,
  onMutate?: () => void
): void {
  const host = $('cs-stage-host');
  if (!host) return;
  const { html, W, H } = buildEduCardHtml(deck, slideIdx, true);
  host.innerHTML = html;

  const root = $('ec-card-root');
  if (!root) return;
  autoFitEduCard(root);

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


function wrapCanvasArabicLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  maxLines = 4
): string[] {
  const words = String(text || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let cur = '';
  for (let i = 0; i < words.length; i++) {
    const test = cur ? (cur + ' ' + words[i]) : words[i];
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = words[i];
      if (lines.length >= maxLines - 1) {
        const rest = words.slice(i).join(' ');
        lines.push(rest.slice(0, 64));
        return lines;
      }
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/**
 * v96.0 Zero-Corruption Pure Canvas 2D Educational Card Renderer:
 * Bypasses Android WebView html-to-image GPU static & OOM crashes with crisp warm/dark Arabic typography!
 */
function loadCanvasImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) { resolve(null); return; }
    try {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = src;
    } catch (_) {
      resolve(null);
    }
  });
}

function drawRichArabicLineRtl(
  ctx: CanvasRenderingContext2D,
  rawLine: string,
  x: number,
  y: number,
  maxW: number,
  align: 'right' | 'center',
  baseColor: string,
  hlColor: string,
  hlBg: string
): void {
  const segs: Array<{ txt: string; hl: boolean }> = [];
  const re = /\*\*([^*\n]{1,50})\*\*|\*([^*\n]{1,42})\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(rawLine)) !== null) {
    if (m.index > last) segs.push({ txt: rawLine.slice(last, m.index), hl: false });
    segs.push({ txt: m[1] || m[2] || '', hl: true });
    last = re.lastIndex;
  }
  if (last < rawLine.length) segs.push({ txt: rawLine.slice(last), hl: false });

  if (!segs.some((s) => s.hl)) {
    ctx.textAlign = align;
    ctx.fillStyle = baseColor;
    ctx.fillText(rawLine.replace(/\*/g, ''), x, y, maxW);
    return;
  }

  const widths = segs.map((s) => ctx.measureText(s.txt).width);
  const totalW = widths.reduce((a, b) => a + b, 0);
  const scaleX = totalW > maxW && totalW > 0 ? (maxW / totalW) : 1;
  ctx.save();
  let curRight = align === 'center' ? (x + (totalW * scaleX) / 2) : x;
  ctx.textAlign = 'right';
  segs.forEach((s, idx) => {
    const sw = widths[idx] * scaleX;
    if (s.hl && s.txt.trim()) {
      ctx.fillStyle = hlBg;
      roundRect(ctx, curRight - sw - 4, y - 16, sw + 8, 32, 8);
      ctx.fill();
      ctx.fillStyle = hlColor;
    } else {
      ctx.fillStyle = baseColor;
    }
    ctx.fillText(s.txt, curRight, y, Math.max(20, sw + 2));
    curRight -= sw;
  });
  ctx.restore();
}

function drawQrStampOnCanvas(
  ctx: CanvasRenderingContext2D,
  url: string,
  x: number,
  y: number,
  size: number
): void {
  try {
    const mat = buildQrMatrix(url);
    const N = mat.length;
    if (!N) return;
    const pad = 6;
    const cell = (size - pad * 2) / N;
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = 'rgba(180,114,42,0.38)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, size, size, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (mat[r][c]) {
          ctx.fillRect(x + pad + c * cell, y + pad + r * cell, Math.ceil(cell), Math.ceil(cell));
        }
      }
    }
    ctx.restore();
  } catch (_) {}
}

export function drawEduCardCanvasDirect(
  deck: EduCardDeck,
  slideIdx: number,
  pixelRatio = 1.5,
  mime: 'image/png' | 'image/jpeg' = 'image/jpeg',
  preloadedHeroImg: HTMLImageElement | null = null
): { dataUrl: string; W: number; H: number } {
  const { W, H } = cardDimsForRatio(deck.ratio || '4:5');
  const safePr = Math.max(1.25, Math.min(2, pixelRatio));
  const cv = document.createElement('canvas');
  cv.width = Math.round(W * safePr);
  cv.height = Math.round(H * safePr);
  const ctx = cv.getContext('2d')!;
  ctx.scale(safePr, safePr);

  const darkThemes: CardThemeId[] = ['obsidian_gold', 'emerald_andalus', 'crimson_gold', 'slate_chalk', 'royal_night', 'violet_scholar', 'ocean_science'];
  const isPureWhite = Boolean(deck.pureWhitePrint);
  const isFrosted = !isPureWhite && Boolean(deck.frostedCard);
  const isDark = !isPureWhite && darkThemes.includes(deck.theme);
  const accentMap: Partial<Record<CardThemeId, string>> = {
    swiss_ivory: '#C81E1E', obsidian_gold: '#F5C451', emerald_andalus: '#10B981', cobalt_apple: '#1D4ED8',
    crimson_gold: '#F5C451', kids_sunshine: '#D97706', slate_chalk: '#38BDF8', royal_night: '#F5C451',
    royal_marble: '#B45309', andalus_mint: '#0F766E', damascus_blush: '#BE185D', violet_scholar: '#A855F7',
    warm_parchment: '#9A4A0F', ocean_science: '#38BDF8', forest_calm: '#15803D', sunset_coral: '#EA580C'
  };
  const rawAccent = accentMap[deck.theme] || '#B85A14';
  const customAcc = String(deck.customAccent || '').trim();
  const accent = customAcc ? customAcc : (isPureWhite && (rawAccent === '#F5C451' || rawAccent === '#38BDF8') ? '#B45309' : rawAccent);
  const customBgHex = !isPureWhite && String(deck.customBg || '').trim() ? String(deck.customBg).trim() : '';
  const bgA = isPureWhite ? '#FFFFFF' : (customBgHex || (isDark ? '#081226' : '#FBF6EE'));
  const bgB = isPureWhite ? '#FFFFFF' : (customBgHex || (isDark ? '#101F3E' : '#F2E7D5'));
  const cardBg = isPureWhite
    ? '#FFFFFF'
    : (isFrosted
      ? (isDark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.82)')
      : (isDark ? 'rgba(255,255,255,0.065)' : 'rgba(255,253,249,0.92)'));
  const cardBd = isPureWhite ? '#CBD5E1' : (isDark ? 'rgba(255,255,255,0.20)' : 'rgba(180,114,42,0.30)');
  const ink = isPureWhite ? '#0F172A' : (isDark ? '#F8FAFC' : '#26170A');
  const muted = isPureWhite ? '#475569' : (isDark ? '#CBD5E1' : '#705338');
  const hlBg = isPureWhite ? 'rgba(217,119,6,0.14)' : (isDark ? 'rgba(245,196,81,0.18)' : 'rgba(184,90,20,0.13)');
  const fam = (deck.font || 'Cairo') + ', Cairo, Tahoma, sans-serif';
  const fScale = Math.max(0.82, Math.min(1.18, Number(deck.fontScale) || 1));

  const sl = deck.slides[slideIdx] || deck.slides[0] || { badge: '', heading: deck.title, subtitle: '', items: [], takeaway: '' };

  if (isPureWhite) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
  } else {
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, bgA);
    bgGrad.addColorStop(1, bgB);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Optional subtle background hero image (isolated with safe low opacity)
    if (preloadedHeroImg && deck.heroStyle === 'subtle_bg') {
      ctx.save();
      ctx.globalAlpha = Math.max(0.12, Math.min(0.72, Number(deck.bgOpacity ?? 0.30)));
      const sc = Math.max(W / Math.max(1, preloadedHeroImg.width), H / Math.max(1, preloadedHeroImg.height));
      const dw = preloadedHeroImg.width * sc, dh = preloadedHeroImg.height * sc;
      ctx.drawImage(preloadedHeroImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
      ctx.restore();
    }
    const artFrame = deck.artFrame || 'islamic_arch';
    ctx.save();
    if (artFrame === 'organic_wave') {
      ctx.globalAlpha = isDark ? 0.18 : 0.12;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 185);
      ctx.bezierCurveTo(W * 0.72, 245, W * 0.32, 110, 0, 210);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, H); ctx.lineTo(W, H); ctx.lineTo(W, H - 150);
      ctx.bezierCurveTo(W * 0.65, H - 220, W * 0.28, H - 90, 0, H - 175);
      ctx.closePath(); ctx.fill();
    } else if (artFrame === 'islamic_arch' || artFrame === 'royal_gold') {
      ctx.globalAlpha = isDark ? 0.22 : 0.14;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      const drawStar8 = (cx0: number, cy0: number, r0: number) => {
        ctx.save(); ctx.translate(cx0, cy0);
        for (let k = 0; k < 2; k++) {
          ctx.rotate(k * Math.PI / 4);
          ctx.strokeRect(-r0 * 0.7, -r0 * 0.7, r0 * 1.4, r0 * 1.4);
        }
        ctx.beginPath(); ctx.arc(0, 0, r0 * 0.34, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      };
      drawStar8(88, 92, 34);
      drawStar8(W - 88, 92, 34);
      drawStar8(88, H - 92, 30);
      drawStar8(W - 88, H - 92, 30);
    }
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = isDark ? 0.14 : 0.08;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(W - 95, 110, 210, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(100, H - 120, 190, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const isHybridEd = !isPureWhite && Boolean(deck.hybridEditorial);
  if (isHybridEd) {
    // HYBRID EDITORIAL POSTER MODE: Full-bleed AI 3D scene (100% vivid) + soft protective top/bottom scrims — ZERO ruler boxes!
    if (preloadedHeroImg) {
      ctx.save();
      const scFull = Math.max(W / Math.max(1, preloadedHeroImg.width), H / Math.max(1, preloadedHeroImg.height));
      const dw = preloadedHeroImg.width * scFull, dh = preloadedHeroImg.height * scFull;
      ctx.drawImage(preloadedHeroImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
      ctx.restore();
    }
    const scrim = ctx.createLinearGradient(0, 0, 0, H);
    if (isDark) {
      scrim.addColorStop(0, 'rgba(6, 15, 28, 0.78)');
      scrim.addColorStop(0.38, 'rgba(6, 15, 28, 0.24)');
      scrim.addColorStop(0.66, 'rgba(6, 15, 28, 0.36)');
      scrim.addColorStop(1, 'rgba(6, 15, 28, 0.86)');
    } else {
      scrim.addColorStop(0, 'rgba(255, 252, 246, 0.82)');
      scrim.addColorStop(0.40, 'rgba(255, 252, 246, 0.22)');
      scrim.addColorStop(0.70, 'rgba(255, 252, 246, 0.42)');
      scrim.addColorStop(1, 'rgba(255, 252, 246, 0.88)');
    }
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, H);
  } else {
    // Outer Frame
    ctx.fillStyle = isPureWhite
      ? '#FFFFFF'
      : (isFrosted ? (isDark ? 'rgba(13,25,51,0.88)' : 'rgba(255,253,249,0.88)') : (isDark ? '#0D1933' : '#FFFDF9'));
    ctx.strokeStyle = isPureWhite ? '#CBD5E1' : accent;
    ctx.lineWidth = isPureWhite ? 2 : 3;
    roundRect(ctx, 32, 32, W - 64, H - 64, 30);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    roundRect(ctx, 56, 48, W - 112, 10, 5);
    ctx.fill();
  }

  ctx.direction = 'rtl';
  ctx.textBaseline = 'middle';

  // Top metadata row
  ctx.textAlign = 'right';
  ctx.fillStyle = accent;
  ctx.font = '800 22px ' + fam;
  ctx.fillText('● ' + (appState.settings.schoolName || 'مدرسة التوحيد') + (deck.subject ? (' • ' + deck.subject) : ''), W - 64, 92, W - 260);

  if (!deck.hideSlideNum) {
    ctx.textAlign = 'left';
    ctx.fillStyle = muted;
    ctx.font = '800 20px ' + fam;
    ctx.fillText('بطاقة ' + (slideIdx + 1) + ' / ' + Math.max(1, deck.slides.length), 64, 92);
  }

  let y = 134;

  // Real Top Hero Banner Image in Canvas 2D (Closes Gap #1!)
  if (preloadedHeroImg && deck.heroStyle !== 'subtle_bg' && !isHybridEd) {
    const heroH = H <= 1080 ? 170 : 210;
    const heroW = W - 128;
    ctx.save();
    roundRect(ctx, 64, y, heroW, heroH, 20);
    ctx.clip();
    const sc = Math.max(heroW / Math.max(1, preloadedHeroImg.width), heroH / Math.max(1, preloadedHeroImg.height));
    const dw = preloadedHeroImg.width * sc;
    const dh = preloadedHeroImg.height * sc;
    ctx.drawImage(preloadedHeroImg, 64 + (heroW - dw) / 2, y + (heroH - dh) / 2, dw, dh);
    ctx.restore();
    ctx.strokeStyle = cardBd;
    ctx.lineWidth = 2;
    roundRect(ctx, 64, y, heroW, heroH, 20);
    ctx.stroke();
    y += heroH + 22;
  }

  if (sl.badge) {
    ctx.fillStyle = isPureWhite ? '#F8FAFC' : (isDark ? 'rgba(245,196,81,0.16)' : 'rgba(184,90,20,0.12)');
    roundRect(ctx, W - 400, y - 18, 336, 38, 19);
    ctx.fill();
    ctx.textAlign = 'right';
    ctx.fillStyle = accent;
    ctx.font = '800 19px ' + fam;
    ctx.fillText(sl.badge.replace(/\*/g, '').slice(0, 34), W - 82, y + 1, 300);
    y += 42;
  }

  // Heading with REAL colored *keyword* highlight (Closes Gap #2!)
  const centeredHead = deck.format === 'quote' || deck.format === 'formula' || deck.format === 'concept';
  const hPx = Math.round((centeredHead ? 46 : 40) * fScale);
  ctx.fillStyle = ink;
  ctx.font = '900 ' + hPx + 'px Amiri, ' + fam;
  const hX = centeredHead ? W / 2 : W - 64;
  const hAlign: 'right' | 'center' = centeredHead ? 'center' : 'right';
  const rawHead = sl.heading || deck.title || 'بطاقة تعليمية';
  if (rawHead.length <= 42) {
    drawRichArabicLineRtl(ctx, rawHead, hX, y + hPx * 0.5, W - 136, hAlign, ink, accent, hlBg);
    y += Math.round(hPx * 1.32);
  } else {
    const hLines = wrapCanvasArabicLines(ctx, rawHead, W - 136, 2);
    hLines.forEach((ln) => {
      ctx.textAlign = hAlign;
      ctx.fillStyle = ink;
      ctx.fillText(ln, hX, y + hPx * 0.5, W - 136);
      y += Math.round(hPx * 1.26);
    });
  }

  if (sl.subtitle) {
    const sPx = Math.round(21 * fScale);
    ctx.fillStyle = muted;
    ctx.font = '700 ' + sPx + 'px ' + fam;
    const sLines = wrapCanvasArabicLines(ctx, sl.subtitle, W - 136, 3);
    sLines.forEach((ln) => {
      ctx.textAlign = hAlign;
      ctx.fillText(ln, hX, y + sPx * 0.5, W - 136);
      y += Math.round(sPx * 1.36);
    });
    y += 10;
  }

  const footerTop = H - 118;
  const takeawayH = sl.takeaway ? 88 : 0;
  const availH = Math.max(170, footerTop - takeawayH - y - 16);
  const items = (sl.items || []).slice(0, 10);

  // Format-Aware Body Renderer covering ALL 10 Formats cleanly!
  if (deck.format === 'mindmap' && items.length) {
    const cx = W / 2, cy = y + availH / 2, hubW = 280, hubH = 90;
    const nodes = items.slice(0, 4);
    const nodeW = Math.min(390, Math.floor((W - 180) / 2));
    const nodeH = Math.min(150, Math.floor((availH - 36) / 2));
    const positions = [
      { x: W - 64 - nodeW, y: y + 8 },
      { x: 64,             y: y + 8 },
      { x: W - 64 - nodeW, y: y + availH - nodeH - 8 },
      { x: 64,             y: y + availH - nodeH - 8 }
    ];
    nodes.forEach((_, idx) => {
      const pos = positions[idx % 4];
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.quadraticCurveTo(cx, pos.y + nodeH / 2, pos.x + nodeW / 2, pos.y + nodeH / 2);
      ctx.stroke();
    });
    nodes.forEach((it, idx) => {
      const pos = positions[idx % 4];
      ctx.fillStyle = cardBg; ctx.strokeStyle = cardBd; ctx.lineWidth = 2;
      roundRect(ctx, pos.x, pos.y, nodeW, nodeH, 20); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillStyle = accent; ctx.font = '900 ' + Math.round(19 * fScale) + 'px ' + fam;
      ctx.fillText((idx + 1) + '. ' + String(it.title || '').replace(/\*/g, '').slice(0, 26), pos.x + nodeW - 18, pos.y + 32, nodeW - 36);
      ctx.fillStyle = ink; ctx.font = '700 ' + Math.round(16 * fScale) + 'px ' + fam;
      wrapCanvasArabicLines(ctx, it.text || '', nodeW - 36, 3).forEach((bl, bi) => {
        ctx.fillText(bl, pos.x + nodeW - 18, pos.y + 64 + bi * 24, nodeW - 36);
      });
    });
    const hubG = ctx.createLinearGradient(cx - hubW / 2, cy - hubH / 2, cx + hubW / 2, cy + hubH / 2);
    hubG.addColorStop(0, accent); hubG.addColorStop(1, isDark ? '#1D4ED8' : '#8B3F0C');
    ctx.fillStyle = hubG; roundRect(ctx, cx - hubW / 2, cy - hubH / 2, hubW, hubH, 24); ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = '#FFFFFF'; ctx.font = '900 22px ' + fam;
    ctx.fillText((sl.heading || deck.title || 'المحور الرئيسي').replace(/\*/g, '').slice(0, 24), cx, cy, hubW - 24);
  } else if (deck.format === 'timeline' && items.length) {
    const spineX = W - 100, gap = 14;
    const boxH = Math.max(76, Math.min(152, Math.floor((availH - gap * (items.length - 1)) / items.length)));
    ctx.strokeStyle = accent; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(spineX, y + 28); ctx.lineTo(spineX, y + (items.length - 1) * (boxH + gap) + 34); ctx.stroke();
    items.forEach((it, idx) => {
      const cy = y + idx * (boxH + gap);
      if (cy + boxH > footerTop - takeawayH) return;
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(spineX, cy + 34, 20, 0, Math.PI * 2); ctx.fill();
      ctx.textAlign = 'center'; ctx.fillStyle = '#FFFFFF'; ctx.font = '900 18px ' + fam; ctx.fillText(String(idx + 1), spineX, cy + 35);
      const bx = 64, bw = spineX - 96;
      ctx.fillStyle = cardBg; ctx.strokeStyle = cardBd; ctx.lineWidth = 1.5;
      roundRect(ctx, bx, cy, bw, boxH, 18); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillStyle = ink; ctx.font = '900 ' + Math.round(20 * fScale) + 'px ' + fam;
      ctx.fillText(String(it.title || '').replace(/\*/g, '').slice(0, 48), bx + bw - 20, cy + 30, bw - 40);
      ctx.fillStyle = muted; ctx.font = '700 ' + Math.round(17 * fScale) + 'px ' + fam;
      wrapCanvasArabicLines(ctx, it.text || '', bw - 40, boxH >= 115 ? 3 : 2).forEach((bl, bi) => {
        ctx.fillText(bl, bx + bw - 20, cy + 62 + bi * 25, bw - 40);
      });
    });
  } else if (deck.format === 'steps' && items.length) {
    // Dedicated Steps Ladder Layout with connecting chevron arrows (Closes Gap #4!)
    const gap = 20;
    const boxH = Math.max(72, Math.min(148, Math.floor((availH - gap * (items.length - 1)) / items.length)));
    items.forEach((it, idx) => {
      const cy = y + idx * (boxH + gap);
      if (cy + boxH > footerTop - takeawayH) return;
      ctx.fillStyle = cardBg; ctx.strokeStyle = accent; ctx.lineWidth = 2;
      roundRect(ctx, 64, cy, W - 128, boxH, 18); ctx.fill(); ctx.stroke();
      ctx.fillStyle = accent;
      roundRect(ctx, W - 168, cy + 12, 86, 36, 12); ctx.fill();
      ctx.textAlign = 'center'; ctx.fillStyle = '#FFFFFF'; ctx.font = '900 17px ' + fam;
      ctx.fillText('خطوة ' + (idx + 1), W - 125, cy + 31);
      ctx.font = '900 ' + Math.round(20 * fScale) + 'px ' + fam;
      drawRichArabicLineRtl(ctx, String(it.title || ''), W - 182, cy + 31, W - 266, 'right', ink, accent, hlBg);
      ctx.fillStyle = muted; ctx.font = '700 ' + Math.round(17 * fScale) + 'px ' + fam;
      wrapCanvasArabicLines(ctx, it.text || '', W - 180, 2).forEach((bl, bi) => {
        ctx.textAlign = 'right'; ctx.fillText(bl, W - 92, cy + 66 + bi * 25, W - 180);
      });
      if (idx < items.length - 1 && cy + boxH + 14 < footerTop - takeawayH) {
        ctx.textAlign = 'center'; ctx.fillStyle = accent; ctx.font = '900 18px sans-serif';
        ctx.fillText('▼', W / 2, cy + boxH + 10);
      }
    });
  } else if (deck.format === 'story' && items.length) {
    // Dedicated Narrative Story Frame (Closes Gap #4!)
    ctx.fillStyle = cardBg; ctx.strokeStyle = accent; ctx.lineWidth = 2;
    roundRect(ctx, 64, y, W - 128, availH, 24); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = accent; ctx.font = '900 92px Amiri, serif';
    ctx.textAlign = 'right'; ctx.fillText('❝', W - 82, y + 48);
    ctx.textAlign = 'left'; ctx.fillText('❞', 82, y + availH - 28);
    ctx.restore();
    const rowStep = Math.floor((availH - 44) / Math.max(1, items.length));
    items.forEach((it, idx) => {
      const ry = y + 36 + idx * rowStep;
      ctx.font = '900 ' + Math.round(21 * fScale) + 'px Amiri, ' + fam;
      drawRichArabicLineRtl(ctx, '✦ ' + String(it.title || ''), W - 110, ry, W - 220, 'right', accent, accent, hlBg);
      ctx.fillStyle = ink; ctx.font = '700 ' + Math.round(18 * fScale) + 'px ' + fam;
      wrapCanvasArabicLines(ctx, it.text || '', W - 220, 3).forEach((bl, bi) => {
        ctx.textAlign = 'right'; ctx.fillText(bl, W - 110, ry + 34 + bi * 26, W - 220);
      });
    });
  } else if (deck.format === 'concept' && items.length) {
    // Dedicated Concept Hero Definition + Attribute Grid (Closes Gap #4!)
    const heroH = Math.min(130, Math.floor(availH * 0.34));
    ctx.fillStyle = isPureWhite ? '#F8FAFC' : (isDark ? 'rgba(245,196,81,0.14)' : 'rgba(184,90,20,0.10)');
    ctx.strokeStyle = accent; ctx.lineWidth = 2;
    roundRect(ctx, 64, y, W - 128, heroH, 20); ctx.fill(); ctx.stroke();
    ctx.font = '900 ' + Math.round(22 * fScale) + 'px ' + fam;
    drawRichArabicLineRtl(ctx, String(items[0].title || ''), W / 2, y + 36, W - 170, 'center', accent, accent, hlBg);
    ctx.fillStyle = ink; ctx.font = '700 ' + Math.round(19 * fScale) + 'px ' + fam;
    wrapCanvasArabicLines(ctx, items[0].text || '', W - 170, 2).forEach((bl, bi) => {
      ctx.textAlign = 'center'; ctx.fillText(bl, W / 2, y + 74 + bi * 28, W - 170);
    });
    const rest = items.slice(1);
    if (rest.length) {
      const gy = y + heroH + 16;
      const gh = Math.max(80, availH - heroH - 16);
      const cols = Math.min(2, rest.length);
      const cw = Math.floor((W - 128 - (cols - 1) * 14) / cols);
      const rows = Math.ceil(rest.length / cols);
      const ch = Math.floor((gh - (rows - 1) * 14) / rows);
      rest.forEach((it, idx) => {
        const r = Math.floor(idx / cols), c = idx % cols;
        const bx = W - 64 - cw - c * (cw + 14);
        const by = gy + r * (ch + 14);
        ctx.fillStyle = cardBg; ctx.strokeStyle = cardBd; ctx.lineWidth = 1.5;
        roundRect(ctx, bx, by, cw, ch, 18); ctx.fill(); ctx.stroke();
        ctx.textAlign = 'right'; ctx.fillStyle = accent; ctx.font = '900 ' + Math.round(19 * fScale) + 'px ' + fam;
        ctx.fillText('◆ ' + String(it.title || '').replace(/\*/g, '').slice(0, 28), bx + cw - 18, by + 30, cw - 36);
        ctx.fillStyle = ink; ctx.font = '700 ' + Math.round(17 * fScale) + 'px ' + fam;
        wrapCanvasArabicLines(ctx, it.text || '', cw - 36, 3).forEach((bl, bi) => {
          ctx.fillText(bl, bx + cw - 18, by + 62 + bi * 25, cw - 36);
        });
      });
    }
  } else if (deck.format === 'compare' && items.length >= 2) {
    const half = Math.ceil(items.length / 2);
    const colGap = 18;
    const colW = Math.floor((W - 128 - colGap) / 2);
    const cols = [
      { x: W - 64 - colW, title: sl.rightTitle || 'الطرف الأول', col: '#16A34A', list: items.slice(0, half) },
      { x: 64,            title: sl.leftTitle  || 'الطرف الثاني', col: '#2563EB', list: items.slice(half) }
    ];
    cols.forEach((c) => {
      ctx.fillStyle = cardBg; ctx.strokeStyle = cardBd; ctx.lineWidth = 1.5;
      roundRect(ctx, c.x, y, colW, availH, 20); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.col; roundRect(ctx, c.x + 12, y + 12, colW - 24, 44, 12); ctx.fill();
      ctx.textAlign = 'center'; ctx.fillStyle = '#FFFFFF'; ctx.font = '900 20px ' + fam;
      ctx.fillText(c.title.slice(0, 24), c.x + colW / 2, y + 35, colW - 36);
      const rowStep = Math.floor((availH - 72) / Math.max(1, c.list.length));
      c.list.forEach((it, idx) => {
        const ry = y + 72 + idx * rowStep;
        ctx.textAlign = 'right'; ctx.fillStyle = c.col; ctx.font = '900 ' + Math.round(18 * fScale) + 'px ' + fam;
        ctx.fillText('◆ ' + String(it.title || '').replace(/\*/g, '').slice(0, 24), c.x + colW - 18, ry + 18, colW - 36);
        ctx.fillStyle = ink; ctx.font = '700 ' + Math.round(17 * fScale) + 'px ' + fam;
        wrapCanvasArabicLines(ctx, it.text || '', colW - 36, 3).forEach((bl, bi) => {
          ctx.fillText(bl, c.x + colW - 18, ry + 48 + bi * 25, colW - 36);
        });
      });
    });
  } else if (items.length) {
    const isQA = deck.format === 'qa';
    const isHorizCv = W > H;
    const radPx = Math.round(20 * Math.max(0.5, Math.min(1.6, Number(deck.radiusScale ?? 1))));
    const useGrid =
      deck.layoutMode === 'grid2' || deck.layoutMode === 'bento'
      || ((deck.layoutMode || 'auto') === 'auto' && items.length >= 4);
    const cols = useGrid ? (isHorizCv && items.length >= 6 ? 3 : 2) : 1;
    const rows = Math.ceil(items.length / cols);
    const gap = Math.round((cols > 1 ? 14 : 16) * Math.max(0.7, Math.min(1.3, Number(deck.padScale ?? 1))));
    const cellW = Math.floor((W - 128 - gap * (cols - 1)) / cols);
    const boxH = Math.max(82, Math.floor((availH - gap * (rows - 1)) / rows));
    const titleSz = Math.round((cols >= 3 ? 18 : (cols === 2 ? 19 : (items.length <= 2 ? 25 : 21))) * fScale);
    const bodySz = Math.round((cols >= 3 ? 15 : (cols === 2 ? 16 : (items.length <= 2 ? 21 : 18))) * fScale);

    items.forEach((it, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const isLastSolo = cols === 2 && idx === items.length - 1 && items.length % 2 === 1;
      const wHere = isLastSolo ? (W - 128) : cellW;
      const bx = isLastSolo ? 64 : (W - 64 - cellW - c * (cellW + gap));
      const cy = y + r * (boxH + gap);
      if (cy + boxH > footerTop - takeawayH + 8) return;

      if (isHybridEd) {
        ctx.fillStyle = isDark ? 'rgba(8, 18, 34, 0.56)' : 'rgba(255, 253, 249, 0.74)';
        roundRect(ctx, bx, cy, wHere, boxH, radPx);
        ctx.fill();
      } else if (!isPureWhite) {
        ctx.save();
        ctx.shadowColor = isDark ? 'rgba(0,0,0,0.34)' : 'rgba(120,62,16,0.10)';
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 6;
        ctx.fillStyle = cardBg;
        roundRect(ctx, bx, cy, wHere, boxH, radPx);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = cardBg;
        roundRect(ctx, bx, cy, wHere, boxH, radPx);
        ctx.fill();
      }
      ctx.strokeStyle = cardBd;
      ctx.lineWidth = 1.6;
      roundRect(ctx, bx, cy, wHere, boxH, radPx);
      ctx.stroke();

      ctx.fillStyle = isQA ? '#16A34A' : accent;
      roundRect(ctx, bx + wHere - 8, cy + 14, 5, Math.max(24, boxH - 28), 3);
      ctx.fill();

      ctx.fillStyle = isQA ? '#16A34A' : accent;
      roundRect(ctx, bx + wHere - 58, cy + 14, 40, 32, 11);
      ctx.fill();
      ctx.textAlign = 'center'; ctx.fillStyle = '#FFFFFF'; ctx.font = '900 16px ' + fam;
      ctx.fillText(isQA ? ('س' + (idx + 1)) : String(idx + 1), bx + wHere - 38, cy + 31);

      ctx.font = '900 ' + titleSz + 'px ' + fam;
      drawRichArabicLineRtl(ctx, String(it.title || '').slice(0, cols > 1 ? 34 : 58), bx + wHere - 70, cy + 31, wHere - 90, 'right', ink, accent, hlBg);

      if (it.text) {
        const textTop = cy + 62;
        const maxL = Math.max(2, Math.min(5, Math.floor((boxH - 64) / (bodySz + 7))));
        if (isQA && boxH >= 104) {
          ctx.fillStyle = isPureWhite ? '#F8FAFC' : (isDark ? 'rgba(16,185,129,0.12)' : 'rgba(22,163,74,0.08)');
          roundRect(ctx, bx + 14, cy + 52, wHere - 32, boxH - 62, 12);
          ctx.fill();
        }
        ctx.font = '700 ' + bodySz + 'px ' + fam;
        const bLines = wrapCanvasArabicLines(ctx, (isQA ? '✦ ' : '') + it.text, wHere - 44, maxL);
        bLines.forEach((bl, bi) => {
          ctx.textAlign = 'right'; ctx.fillStyle = isQA ? ink : muted;
          ctx.fillText(bl, bx + wHere - 26, textTop + bi * (bodySz + 8), wHere - 44);
        });
      }
    });
  }

  // Takeaway Banner
  if (sl.takeaway) {
    const ty = footerTop - takeawayH + 6;
    const qrSpace = deck.linkedExamId ? 96 : 0;
    ctx.fillStyle = isPureWhite ? '#F8FAFC' : (isDark ? 'rgba(245,196,81,0.14)' : 'rgba(184,90,20,0.11)');
    ctx.strokeStyle = accent; ctx.lineWidth = 1.5;
    roundRect(ctx, 64 + qrSpace, ty, W - 128 - qrSpace, 74, 16); ctx.fill(); ctx.stroke();
    ctx.font = '800 19px ' + fam;
    drawRichArabicLineRtl(ctx, '💡 الخلاصة: ' + sl.takeaway.slice(0, 70), W - 84, ty + 38, W - 172 - qrSpace, 'right', ink, accent, hlBg);
    if (deck.linkedExamId) {
      let base = String(appState.settings.portalUrl || DEFAULTS.portalUrl).trim();
      if (!base.endsWith('/')) base += '/';
      drawQrStampOnCanvas(ctx, base + '?id=' + encodeURIComponent(deck.linkedExamId), 64, ty - 4, 82);
    }
  } else if (deck.linkedExamId) {
    let base = String(appState.settings.portalUrl || DEFAULTS.portalUrl).trim();
    if (!base.endsWith('/')) base += '/';
    drawQrStampOnCanvas(ctx, base + '?id=' + encodeURIComponent(deck.linkedExamId), 64, footerTop - 86, 82);
  }

  // Footer + Soft Gold Signature (Configurable Left or Right Corner!)
  ctx.strokeStyle = cardBd; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(64, H - 102); ctx.lineTo(W - 64, H - 102); ctx.stroke();

  const sigOnRight = deck.signPos === 'right';
  ctx.textAlign = sigOnRight ? 'left' : 'right';
  ctx.fillStyle = muted; ctx.font = '700 18px ' + fam;
  ctx.fillText(deck.subject || appState.settings.schoolName || 'مدرسة التوحيد', sigOnRight ? 68 : W - 68, H - 68);

  if (deck.signMode !== 'none') {
    const sigName = appState.settings.signature || 'جمال خالد قطريب';
    const goldInk = isDark ? '#F5C451' : '#B88628';
    const hasBadge = deck.signMode === 'fb_gold' || deck.signMode === 'cam_gold';
    if (sigOnRight) {
      let tx = W - 68;
      if (hasBadge) {
        ctx.fillStyle = deck.signMode === 'fb_gold' ? '#1877F2' : goldInk;
        ctx.beginPath(); ctx.arc(W - 82, H - 68, 15, 0, Math.PI * 2); ctx.fill();
        ctx.textAlign = 'center'; ctx.fillStyle = '#FFFFFF'; ctx.font = '900 18px sans-serif';
        ctx.fillText(deck.signMode === 'fb_gold' ? 'f' : '◎', W - 82, H - 67);
        tx = W - 106;
      }
      ctx.textAlign = 'right'; ctx.fillStyle = goldInk; ctx.font = '700 25px Amiri, ' + fam;
      ctx.fillText(sigName, tx, H - 68);
    } else {
      let tx = 68;
      if (hasBadge) {
        ctx.fillStyle = deck.signMode === 'fb_gold' ? '#1877F2' : goldInk;
        ctx.beginPath(); ctx.arc(82, H - 68, 15, 0, Math.PI * 2); ctx.fill();
        ctx.textAlign = 'center'; ctx.fillStyle = '#FFFFFF'; ctx.font = '900 18px sans-serif';
        ctx.fillText(deck.signMode === 'fb_gold' ? 'f' : '◎', 82, H - 67);
        tx = 106;
      }
      ctx.textAlign = 'left'; ctx.fillStyle = goldInk; ctx.font = '700 25px Amiri, ' + fam;
      ctx.fillText(sigName, tx, H - 68);
    }
  }

  const outUrl = cv.toDataURL(mime, 0.92);
  const outW = cv.width;
  const outH = cv.height;
  cv.width = 0;
  cv.height = 0;
  return { dataUrl: outUrl, W: outW, H: outH };
}

export async function drawEduCardCanvasDirectAsync(
  deck: EduCardDeck,
  slideIdx: number,
  pixelRatio = 1.5,
  mime: 'image/png' | 'image/jpeg' = 'image/jpeg'
): Promise<{ dataUrl: string; W: number; H: number }> {
  await ensureFontsLoaded();
  const sl = deck.slides[slideIdx] || deck.slides[0];
  const heroImg = sl?.heroImage ? await loadCanvasImageSafe(sl.heroImage) : null;
  return drawEduCardCanvasDirect(deck, slideIdx, pixelRatio, mime, heroImg);
}

export async function captureEduCardToDataUrl(
  deck: EduCardDeck,
  slideIdx: number,
  mime: 'image/png' | 'image/jpeg' = 'image/png',
  pixelRatio = 2
): Promise<{ dataUrl: string; W: number; H: number }> {
  await ensureFontsLoaded();
  if (isMobileWebView()) {
    return await drawEduCardCanvasDirectAsync(deck, slideIdx, Math.min(2, pixelRatio), 'image/jpeg');
  }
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
    autoFitEduCard(node);
    return await captureDomNodeCrisp(node, W, H, pixelRatio, mime);
  } catch (_) {
    return await drawEduCardCanvasDirectAsync(deck, slideIdx, Math.min(2, pixelRatio), mime);
  } finally {
    sandbox.remove();
  }
}
