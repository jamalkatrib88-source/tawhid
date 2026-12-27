import { appState, $, esc } from '../core/state';
import { normArAlnum } from '../core/architecture';
import { captureDomNodeCrisp } from '../core/safe-capture';
import { ensureFontsLoaded } from '../studio/renderer';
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
  const denseCls = (itemCount >= 5 || (sl.heroImage && deck.heroStyle === 'top_banner' && itemCount >= 4)) ? ' ec-dense' : '';
  const ratioCls = ' ec-ratio-' + deck.ratio.replace(':', '');
  const autoScale = (deck.fontScale || 1) * (deck.ratio === '16:9' ? 0.86 : 1);

  const bgHtml = sl.heroImage && deck.heroStyle === 'subtle_bg'
    ? '<img class="ec-bg-img" crossorigin="anonymous" src="' + sl.heroImage + '" alt="" /><div class="ec-bg-veil"></div>'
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
    '<div id="ec-card-root" dir="rtl" class="ec-root ec-t-' + deck.theme + denseCls + ratioCls + '" style="' + rootStyle + '">' +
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
    autoFitEduCard(node);
    return await captureDomNodeCrisp(node, W, H, pixelRatio, mime);
  } finally {
    sandbox.remove();
  }
}
