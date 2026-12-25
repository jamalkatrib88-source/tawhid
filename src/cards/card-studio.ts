import { $, esc, getPreferredExportQuality, resolveExportPixelRatio , appState } from '../core/state';
import { idbGet, idbPut } from '../core/idb';
import { askConfirmAsync, askPrompt } from '../ui/dialogs';
import { buildPdfUint8FromJpegPages, buildZipUint8, dataUrlToUint8, uint8ToBase64Chunked } from '../core/crypto-qr';
import { haptic, setBusy, shareBase64File, toast, triggerBlobDownload } from '../core/native-bridge';
import type { UploadedFile } from '../core/types';
import {
  CARD_AI_STYLES,
  computeNextSm2Progress,
  CONTENT_KIND_GOVERNANCE,
  EDU_TEMPLATES_20,
  EDU_TPL20_CATS,
  FULL_ART_EDU_STYLES_10,
  type FullArtPosterRecord,
  STUDY_DIRECTIONS_15,
  type EduTpl20Cat,
  validateTemplateManifestQuality,
  type FlashcardStudyProgress,
  type StudyMasteryRating,
  type CardQualityReport,
  type EduContentKind,
  type AiDesignActionId,
  type BrandIdentityProfile,
  type CardDesignOverrides,
  type CardLayerId,
  type CardSectionLayerId,
  type CardShadowDepth,
  type DeckVersionSnapshot,
  type DesignVariationOption,
  type EduDifficulty,
  type HybridCreationMode,
  cardDimsForRatio,
  type CardHeroStyle,
  type CardRatio,
  type CardSignMode,
  type EduCardDeck
, type EduCardSlide } from './card-types';
import {
  CARD_PALETTES_100,
  CARD_PALETTE_CATS,
  type CardPaletteCat
, getCardPaletteById } from './card-palettes-100';
import {
  CARD_STYLES_100,
  CARD_STYLE_FAMILIES,
  getCardStyleById,
  type CardStyleFamily
} from './card-styles-100';
import {
  applyCardScopeSlice,
  defaultCardScope,
  extractLocalSegmentsFromText,
  formatNumberedLinesPreview,
  type CardScopeConfig,
  type ExtractedSegment,
  type ExtractionMode
} from './card-scope';
import { buildEduCardHtml, captureEduCardToDataUrl, mountLiveEduCard } from './card-renderer';
import {
  analyzeContentForDesign,
  applyAiDesignActionToDeck,
  auditEduCardDeckQuality,
  buildDesignVariationsForDeck,
  convertEduDeckToExamQuestions,
  buildFullArtEduPosterPrompt,
  extractOutlineFromAttachment,
  extractPosterPointsFromSourceAI,
  generateFullArtEduPosterAI,
  generateCardHeroIllustration,
  generateScopedEduCardsWithAI,
  parseTextToEduSlide,
  rewriteSingleCardWithAI,
  suggestBestStyleAndPalette
} from './card-ai';
import cardsCssRaw from './cards.css?raw';

const GALLERY_IDB_KEY = 'edu_card_gallery_v1';
const DRAFT_IDB_KEY = 'edu_card_draft_v1';
const FAVS_IDB_KEY = 'edu_card_favs_v1';
const BRANDS_IDB_KEY = 'edu_card_brands_v1';
const VERSIONS_IDB_KEY = 'edu_card_versions_v1';
const STUDY_PROGRESS_IDB_KEY = 'edu_study_progress_v1';

let activeDeck: EduCardDeck = createDefaultShowcaseDeck('summary');
let activeSlideIdx = 0;
let activePanel: '' | 'ai' | 'design' | 'edit' | 'export' = 'design';
let activeEduTpl20Cat: EduTpl20Cat = 'all';
let undoStack: string[] = [];
let redoStack: string[] = [];
let cardFiles: UploadedFile[] = [];

let activePaletteCat: CardPaletteCat = 'all';
let paletteSearchQuery = '';
let activeStyleFamily: CardStyleFamily = 'all';
let styleSearchQuery = '';
let lastStyleRenderKey = '';
let lastPaletteRenderKey = '';
let favCombos: Array<{ id: string; styleId: string; paletteId: string; label: string }> = [];
let brandProfiles: BrandIdentityProfile[] = [];
let deckVersions: DeckVersionSnapshot[] = [];
let studyProgressMap: Record<string, FlashcardStudyProgress> = {};
let copiedCardStyleSnap: { format: EduCardDeck['format']; styleId?: string; theme: string; font: string; fontScale: number; signMode: CardSignMode; overrides?: CardDesignOverrides } | null = null;

let activeScope: CardScopeConfig = defaultCardScope();
let extractedSegments: ExtractedSegment[] = [];
let extractedFullDocText = '';

export function createDefaultShowcaseDeck(preset: 'summary' | 'compare' | 'quote' = 'summary'): EduCardDeck {
  if (preset === 'compare') {
    return {
      id: 'DK_' + Date.now().toString(36),
      title: 'الفرق بين الجملة الاسمية والفعلية',
      subject: 'قواعد اللغة العربية',
      format: 'compare',
      styleId: 'st_021',
      theme: 'cobalt_apple',
      ratio: '4:5',
      font: 'Cairo',
      fontScale: 1,
      signMode: 'school',
      heroStyle: 'top_banner',
      slides: [{
        badge: 'مقارنة نحوية سريعة',
        heading: 'الجملة *الاسمية* مقابل *الفعلية*',
        subtitle: 'ميّز بين نوعي الجملة العربية في 30 ثانية',
        rightTitle: 'الجملة الاسمية',
        leftTitle: 'الجملة الفعلية',
        items: [
          { title: 'بمَ تبدأ؟', text: 'تبدأ باسم صريح أو ضمير.' },
          { title: 'أركانها الأساسية', text: 'تتكون من *المبتدأ* و*الخبر*.' },
          { title: 'مثال واضح', text: 'العلمُ نورٌ يهدي العقول.' },
          { title: 'بمَ تبدأ؟', text: 'تبدأ بفعل ماضٍ أو مضارع أو أمر.' },
          { title: 'أركانها الأساسية', text: 'تتكون من *الفعل* و*الفاعل*.' },
          { title: 'مثال واضح', text: 'يقرأُ الطالبُ الدرسَ بإتقان.' }
        ],
        takeaway: 'انظر دائماً إلى أول كلمة في الجملة لتعرف نوعها فوراً!'
      }]
    };
  }
  if (preset === 'quote') {
    return {
      id: 'DK_' + Date.now().toString(36),
      title: 'حكمة في طلب العلم',
      subject: 'إضاءة تربوية',
      format: 'quote',
      styleId: 'st_041',
      theme: 'obsidian_gold',
      ratio: '1:1',
      font: 'Amiri',
      fontScale: 1,
      signMode: 'fb_gold',
      heroStyle: 'top_banner',
      slides: [{
        badge: 'حكمة اليوم',
        heading: 'مَن سلك طريقاً يلتمسُ فيه *علماً* سهّل اللهُ له به طريقاً إلى الجنة',
        subtitle: 'كل دقيقة تقضيها في تعلّم نافع هي خطوة مباركة ترفع قدرك في الدنيا والآخرة.',
        items: [],
        takeaway: ''
      }]
    };
  }
  return {
    id: 'DK_' + Date.now().toString(36),
    title: 'أحكام الذبح وأنواعه',
    subject: 'التربية الإسلامية',
    format: 'summary',
    styleId: 'st_002',
    theme: 'emerald_andalus',
    ratio: '4:5',
    font: 'Cairo',
    fontScale: 1,
    signMode: 'school',
    heroStyle: 'top_banner',
    slides: [{
      badge: 'أحكام العقيدة والفقه',
      heading: 'الذبح *عبادة عظيمة* لله وحده',
      subtitle: 'خلاصة منظّمة وواضحة لأهم أحكام الذبح الشرعي',
      items: [
        { title: 'حكم الذبح لله', text: 'عبادة جليلة يتقرّب بها المسلم لربه، لقوله تعالى: *فصلِّ لربّك وانحر*.' },
        { title: 'الذبح لله مع ذكر اسمه', text: 'تقرّب مشروع وعبادة مقبولة، مثل *الأضحية والعقيقة*.' },
        { title: 'الذبح لغير الله', text: 'صرف العبادة لغير الله *شرك أكبر* يخرج من الملة والعياذ بالله.' },
        { title: 'آداب الذبح الشرعي', text: 'التسمية، وإحسان الذبحة، والرفق بالذبيحة وإحداد الشفرة.' }
      ],
      takeaway: 'الذبح عبادة قلبية وبدنية لا تُصرف إلا لله وحده لا شريك له.'
    }]
  };
}

function pushUndo(): void {
  try {
    undoStack.push(JSON.stringify(activeDeck));
    if (undoStack.length > 20) undoStack.shift();
    redoStack = [];
  } catch (_) {}
}

let saveDraftTimer: ReturnType<typeof setTimeout> | null = null;
export function flushCardDraftNow(): void {
  if (saveDraftTimer) { clearTimeout(saveDraftTimer); saveDraftTimer = null; }
  void idbPut('kv', { key: DRAFT_IDB_KEY, deck: activeDeck, updatedAt: Date.now() });
}

function scheduleSaveDraft(): void {
  if (saveDraftTimer) clearTimeout(saveDraftTimer);
  saveDraftTimer = setTimeout(() => {
    void idbPut('kv', { key: DRAFT_IDB_KEY, deck: activeDeck, updatedAt: Date.now() });
  }, 600);
}

export async function initCardStudio(): Promise<void> {
  try {
    const saved = await idbGet<{ key: string; deck?: EduCardDeck }>('kv', DRAFT_IDB_KEY);
    if (saved?.deck && Array.isArray(saved.deck.slides) && saved.deck.slides.length) {
      activeDeck = saved.deck;
      if (!activeDeck.styleId) activeDeck.styleId = 'st_001';
      activeSlideIdx = 0;
    }
  } catch (_) {}
  try {
    const fRec = await idbGet<{ key: string; list?: typeof favCombos }>('kv', FAVS_IDB_KEY);
    if (Array.isArray(fRec?.list)) favCombos = fRec.list;
  } catch (_) {}
  renderCardStudioUI();
}

export function renderCardStudioUI(): void {
  if (!activeDeck.slides.length) activeDeck = createDefaultShowcaseDeck('summary');
  if (activeSlideIdx >= activeDeck.slides.length) activeSlideIdx = activeDeck.slides.length - 1;
  if (activeSlideIdx < 0) activeSlideIdx = 0;

  const cntEl = document.getElementById('cs-slide-counter');
  if (cntEl) cntEl.textContent = 'بطاقة ' + (activeSlideIdx + 1) + ' / ' + activeDeck.slides.length;

  const pager = document.getElementById('cs-pager');
  if (pager) pager.classList.toggle('hidden', activeDeck.slides.length <= 1);
  const pagerLbl = document.getElementById('cs-pager-lbl');
  if (pagerLbl) pagerLbl.textContent = 'الشريحة ' + (activeSlideIdx + 1) + ' من ' + activeDeck.slides.length;

  mountLiveEduCard(activeDeck, activeSlideIdx, () => {
    scheduleSaveDraft();
    syncCardTextInputsIfIdle();
  });
  renderCardDesignSwatches();
  syncCardTextInputsIfIdle();
  syncHybridModeBarUI();
  renderCardProInspectorUI();
  if (activePanel === 'design') renderCardDesignSwatches();
  syncCardPanelVisibility();
}

function syncCardPanelVisibility(): void {
  (['ai', 'design', 'edit', 'export'] as const).forEach((p) => {
    $('cs-panel-' + p)?.classList.toggle('hidden', activePanel !== p);
    $('cs-btn-' + p)?.classList.toggle('active', activePanel === p);
  });
}

export function toggleCardPanel(panel: '' | 'ai' | 'design' | 'edit' | 'export'): void {
  haptic();
  activePanel = activePanel === panel ? '' : panel;
  syncCardPanelVisibility();

  if (activePanel === 'edit') syncCardTextInputsIfIdle(true);
  if (activePanel === 'design') renderCardDesignSwatches();
  if (activePanel === 'ai') refreshScopePreviewUI();
  if (activePanel) {
    const el = $('cs-panel-' + activePanel);
    if (el && typeof el.scrollIntoView === 'function') {
      requestAnimationFrame(() => el.scrollIntoView({ behavior: 'auto', block: 'nearest' }));
    }
  }
}

export function filterCardPaletteCat(cat: CardPaletteCat): void {
  activePaletteCat = cat;
  renderCardDesignSwatches();
}

export function searchCardPalettes(q: string): void {
  paletteSearchQuery = String(q || '').trim().toLowerCase();
  renderCardDesignSwatches();
}

export function filterCardStyleFamily(fam: CardStyleFamily): void {
  activeStyleFamily = fam;
  renderCardDesignSwatches();
}

export function searchCardStyles(q: string): void {
  styleSearchQuery = String(q || '').trim().toLowerCase();
  renderCardDesignSwatches();
}

export function applySmartCardMatch(): void {
  haptic();
  const sl = activeDeck.slides[activeSlideIdx];
  const topic = ((document.getElementById('cs-ai-title') as HTMLInputElement | null)?.value || sl?.heading || activeDeck.title || '').trim();
  const subj = ((document.getElementById('cs-ai-subject') as HTMLInputElement | null)?.value || activeDeck.subject || '').trim();
  const pick = suggestBestStyleAndPalette(topic, subj);
  pushUndo();
  activeDeck.styleId = pick.styleId;
  activeDeck.format = pick.format;
  activeDeck.theme = pick.paletteId;
  scheduleSaveDraft();
  renderCardStudioUI();
  const stObj = getCardStyleById(pick.styleId);
  toast('✨ اقتراح ذكي: ' + stObj.name);
}

export function randomizeCardStyleAndColor(): void {
  haptic();
  const st = CARD_STYLES_100[Math.floor(Math.random() * CARD_STYLES_100.length)];
  const pal = CARD_PALETTES_100[Math.floor(Math.random() * CARD_PALETTES_100.length)];
  pushUndo();
  activeDeck.styleId = st.id;
  activeDeck.format = st.family;
  activeDeck.theme = pal.id;
  scheduleSaveDraft();
  renderCardStudioUI();
  toast('🎲 ' + st.name + ' • ' + pal.name);
}

function renderFavoritesBar(): void {
  const bar = document.getElementById('cs-fav-bar');
  if (!bar) return;
  bar.innerHTML = '';
  if (!favCombos.length) {
    bar.classList.add('hidden');
    return;
  }
  bar.classList.remove('hidden');
  favCombos.forEach((fav) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cs-fav-chip';
    b.textContent = '⭐ ' + fav.label;
    b.onclick = () => {
      haptic();
      pushUndo();
      const st = getCardStyleById(fav.styleId);
      activeDeck.styleId = st.id;
      activeDeck.format = st.family;
      activeDeck.theme = fav.paletteId;
      scheduleSaveDraft();
      renderCardStudioUI();
      toast('⭐ تم تطبيق التوليفة المفضلة: ' + fav.label, 'ok');
    };
    bar.appendChild(b);
  });
}

export function toggleCurrentCardFavorite(): void {
  haptic();
  const stId = activeDeck.styleId || 'st_001';
  const palId = activeDeck.theme || 'swiss_ivory';
  const comboKey = stId + '__' + palId;
  const idx = favCombos.findIndex((f) => f.id === comboKey);
  if (idx >= 0) {
    favCombos.splice(idx, 1);
    toast('تمت إزالة التوليفة من المفضلة.', 'info');
  } else {
    const st = getCardStyleById(stId);
    const pal = CARD_PALETTES_100.find((p) => p.id === palId) || CARD_PALETTES_100[0];
    favCombos.unshift({ id: comboKey, styleId: stId, paletteId: palId, label: st.name.slice(0, 16) + ' • ' + pal.name.slice(0, 14) });
    if (favCombos.length > 16) favCombos = favCombos.slice(0, 16);
    toast('⭐ تم حفظ التوليفة في مفضلتك الخاصة!', 'ok');
  }
  void idbPut('kv', { key: FAVS_IDB_KEY, list: favCombos, updatedAt: Date.now() });
  renderFavoritesBar();
}

export function filterEduTpl20Cat(cat: EduTpl20Cat): void {
  haptic();
  activeEduTpl20Cat = cat;
  renderCardDesignSwatches();
}

export function applyEduTemplate20(tplId: string): void {
  const tpl = EDU_TEMPLATES_20.find((x) => x.id === tplId);
  if (!tpl) return;
  haptic();
  pushUndo();
  activeDeck.contentKind = tpl.contentKind;
  activeDeck.format = tpl.format;
  activeDeck.styleId = tpl.styleId;
  activeDeck.theme = tpl.paletteId;
  activeDeck.font = tpl.font;
  activeDeck.ratio = tpl.ratio;
  scheduleSaveDraft();
  renderCardStudioUI();
  toast('🎨 تم تطبيق قالب «' + tpl.name + '» بألوانه المدمجة ✓', 'ok');
}

function renderCardDesignSwatches(): void {
  const catsEl = document.getElementById('cs-tpl20-cats');
  const gridEl = document.getElementById('cs-tpl20-grid');
  if (catsEl) {
    catsEl.innerHTML = '';
    EDU_TPL20_CATS.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cs-cat-pill' + (activeEduTpl20Cat === c.id ? ' active' : '');
      b.textContent = c.name;
      b.onclick = () => filterEduTpl20Cat(c.id);
      catsEl.appendChild(b);
    });
  }
  if (gridEl) {
    const list = EDU_TEMPLATES_20.filter((t) => activeEduTpl20Cat === 'all' || t.cat === activeEduTpl20Cat);
    const cntEl = document.getElementById('cs-tpl20-count');
    if (cntEl) cntEl.textContent = list.length + ' قالب';
    gridEl.innerHTML = '';
    const frag = document.createDocumentFragment();
    list.forEach((tpl) => {
      const pal = getCardPaletteById(tpl.paletteId);
      const isAct = activeDeck.styleId === tpl.styleId && activeDeck.theme === tpl.paletteId;
      const card = document.createElement('button');
      card.type = 'button';
      card.dataset.etId = tpl.id;
      card.className = 'tpl20-card' + (isAct ? ' active' : '');
      card.innerHTML =
        '<div class="tpl20-preview" style="background:linear-gradient(135deg,' + pal.bg + ' 0%,' + pal.bg2 + ' 100%);border-color:' + pal.accent + ';">' +
          '<span class="tpl20-ico">' + tpl.icon + '</span>' +
          '<span class="tpl20-dots">' +
            '<span class="tpl20-dot" style="background:' + pal.accent + ';"></span>' +
            '<span class="tpl20-dot" style="background:' + pal.accent2 + ';"></span>' +
            '<span class="tpl20-dot" style="background:' + pal.cardBg + ';"></span>' +
          '</span>' +
        '</div>' +
        '<div class="tpl20-name">' + esc(tpl.name) + '</div>' +
        '<div class="tpl20-sub">' + esc(tpl.subtitle) + '</div>';
      card.onclick = () => applyEduTemplate20(tpl.id);
      frag.appendChild(card);
    });
    gridEl.appendChild(frag);
  }
  const fSel = (document.getElementById('cs-font') as HTMLSelectElement | null); if (fSel) fSel.value = activeDeck.font || 'Cairo';
  const rSel = (document.getElementById('cs-ratio') as HTMLSelectElement | null); if (rSel) rSel.value = activeDeck.ratio || '4:5';
  const sSel = (document.getElementById('cs-sign-mode') as HTMLSelectElement | null); if (sSel) sSel.value = activeDeck.signMode || 'school';
  const fsIn = (document.getElementById('cs-fscale') as HTMLInputElement | null); if (fsIn) fsIn.value = String(activeDeck.fontScale || 1);
  const fsLbl = document.getElementById('cs-fscale-lbl'); if (fsLbl) fsLbl.textContent = Math.round((activeDeck.fontScale || 1) * 100) + '%';

  const aiStyleSel = (document.getElementById('cs-ai-style') as HTMLSelectElement | null);
  if (aiStyleSel && !aiStyleSel.options.length) {
    CARD_AI_STYLES.forEach((s) => {
      const o = document.createElement('option');
      o.value = s.id; o.textContent = s.name;
      aiStyleSel.appendChild(o);
    });
  }
}

function syncCardTextInputsIfIdle(force = false): void {
  const sl = activeDeck.slides[activeSlideIdx];
  if (!sl) return;
  const active = document.activeElement as HTMLElement | null;
  const setV = (id: string, val: string) => {
    const el = $<HTMLInputElement>(id);
    if (el && (force || el !== active)) el.value = val;
  };
  setV('cs-ed-subject', activeDeck.subject || '');
  setV('cs-ed-badge', sl.badge || '');
  setV('cs-ed-heading', sl.heading || '');
  setV('cs-ed-subtitle', sl.subtitle || '');
  setV('cs-ed-takeaway', sl.takeaway || '');

  const wrap = document.getElementById('cs-ed-items');
  if (!wrap) return;
  if (!force && active && wrap.contains(active)) return;
  wrap.innerHTML = '';
  (sl.items || []).forEach((it, idx) => {
    const row = document.createElement('div');
    row.className = 'q-card';
    row.style.padding = '10px';
    const hd = document.createElement('div');
    hd.className = 'card-hd';
    hd.style.marginBottom = '6px';
    hd.innerHTML = '<span class="badge b-primary">نقطة ' + (idx + 1) + '</span>';
    const del = document.createElement('button');
    del.type = 'button'; del.className = 'btn btn-danger btn-xs'; del.textContent = 'حذف';
    del.onclick = () => { pushUndo(); sl.items.splice(idx, 1); scheduleSaveDraft(); renderCardStudioUI(); };
    hd.appendChild(del);

    const tIn = document.createElement('input');
    tIn.type = 'text'; tIn.className = 'input'; tIn.style.marginBottom = '6px';
    tIn.placeholder = 'عنوان النقطة...'; tIn.value = it.title || '';
    tIn.oninput = () => { it.title = tIn.value; scheduleSaveDraft(); mountLiveEduCard(activeDeck, activeSlideIdx); };

    const bIn = document.createElement('textarea');
    bIn.className = 'textarea'; bIn.style.minHeight = '54px';
    bIn.placeholder = 'الشرح المختصر (ضع كلمة بين *نجمتين* لإبرازها)...'; bIn.value = it.text || '';
    bIn.oninput = () => { it.text = bIn.value; scheduleSaveDraft(); mountLiveEduCard(activeDeck, activeSlideIdx); };

    row.append(hd, tIn, bIn);
    wrap.appendChild(row);
  });
}

export function onCardDesignChange(prop: string, val: string): void {
  pushUndo();
  if (prop === 'ratio') activeDeck.ratio = (val as CardRatio) || '4:5';
  else if (prop === 'font') activeDeck.font = val || 'Cairo';
  else if (prop === 'signMode') activeDeck.signMode = (val as CardSignMode) || 'school';
  else if (prop === 'heroStyle') activeDeck.heroStyle = (val === 'subtle_bg' ? 'subtle_bg' : 'top_banner') as CardHeroStyle;
  else if (prop === 'fontScale') activeDeck.fontScale = Math.max(0.75, Math.min(1.35, Number(val) || 1));
  scheduleSaveDraft();
  renderCardStudioUI();
}

export function onCardFieldEdit(): void {
  const sl = activeDeck.slides[activeSlideIdx];
  if (!sl) return;
  activeDeck.subject = (document.getElementById('cs-ed-subject') as HTMLInputElement | null)?.value || '';
  sl.badge = (document.getElementById('cs-ed-badge') as HTMLInputElement | null)?.value || '';
  sl.heading = (document.getElementById('cs-ed-heading') as HTMLInputElement | null)?.value || '';
  sl.subtitle = (document.getElementById('cs-ed-subtitle') as HTMLInputElement | null)?.value || '';
  sl.takeaway = (document.getElementById('cs-ed-takeaway') as HTMLInputElement | null)?.value || '';
  scheduleSaveDraft();
  mountLiveEduCard(activeDeck, activeSlideIdx);
}

export function addCardItem(): void {
  const sl = activeDeck.slides[activeSlideIdx];
  if (!sl) return;
  if (sl.items.length >= 8) { toast('الحد الأقصى للوضوح البصري هو 8 نقاط في البطاقة الواحدة.'); return; }
  pushUndo();
  sl.items.push({ title: 'نقطة جديدة ' + (sl.items.length + 1), text: 'شرح مختصر ومباشر للفكرة.' });
  scheduleSaveDraft();
  renderCardStudioUI();
}

export function addCardSlide(): void {
  if (activeDeck.slides.length >= 10) { toast('الحد الأقصى 10 بطاقات في السلسلة.'); return; }
  pushUndo();
  activeDeck.slides.push({
    badge: activeDeck.subject || 'بطاقة جديدة',
    heading: 'عنوان البطاقة ' + (activeDeck.slides.length + 1),
    subtitle: '',
    items: [{ title: 'الفكرة الأولى', text: 'شرح واضح ومباشر.' }, { title: 'الفكرة الثانية', text: 'مثال تطبيقي بسيط.' }],
    takeaway: ''
  });
  activeSlideIdx = activeDeck.slides.length - 1;
  scheduleSaveDraft();
  renderCardStudioUI();
}

export function deleteCardSlide(): void {
  if (activeDeck.slides.length <= 1) { toast('يجب بقاء بطاقة واحدة على الأقل.'); return; }
  pushUndo();
  activeDeck.slides.splice(activeSlideIdx, 1);
  activeSlideIdx = Math.max(0, activeSlideIdx - 1);
  scheduleSaveDraft();
  renderCardStudioUI();
}

export function stepCardSlide(delta: number): void {
  const next = activeSlideIdx + delta;
  if (next >= 0 && next < activeDeck.slides.length) {
    activeSlideIdx = next;
    renderCardStudioUI();
  }
}

export function undoCardEdit(): void {
  const prev = undoStack.pop();
  if (!prev) { toast('لا يوجد تعديل سابق للتراجع عنه.'); return; }
  try {
    redoStack.push(JSON.stringify(activeDeck));
    if (redoStack.length > 20) redoStack.shift();
    activeDeck = JSON.parse(prev) as EduCardDeck;
    scheduleSaveDraft();
    renderCardStudioUI();
    toast('↩ تم التراجع.');
  } catch (_) {}
}

export function redoCardEdit(): void {
  const next = redoStack.pop();
  if (!next) { toast('لا يوجد تعديل لإعادته.'); return; }
  try {
    undoStack.push(JSON.stringify(activeDeck));
    activeDeck = JSON.parse(next) as EduCardDeck;
    scheduleSaveDraft();
    renderCardStudioUI();
    toast('↪ تمت إعادة التعديل.');
  } catch (_) {}
}

export function toggleCardStageZoom(): void {
  haptic();
  const fr = document.querySelector('#page-studio .cs-stage-frame');
  if (fr) {
    const zoomed = fr.classList.toggle('cs-zoomed');
    toast(zoomed ? '🔍 تم تكبير المعاينة.' : '🔎 عادت المعاينة للحجم الطبيعي.');
    requestAnimationFrame(() => mountLiveEduCard(activeDeck, activeSlideIdx));
  }
}

export function onCardContentKindChange(kindVal: string): void {
  const k = (kindVal === 'flashcards' || kindVal === 'infographic' || kindVal === 'poster' ? kindVal : 'summary') as EduContentKind;
  pushUndo();
  const gov = CONTENT_KIND_GOVERNANCE[k];
  activeDeck.contentKind = k;
  const pick = suggestBestStyleAndPalette(
    (document.getElementById('cs-ai-title') as HTMLInputElement | null)?.value || activeDeck.title,
    (document.getElementById('cs-ai-subject') as HTMLInputElement | null)?.value || activeDeck.subject,
    k
  );
  activeDeck.format = pick.format;
  activeDeck.styleId = pick.styleId;
  activeDeck.theme = pick.paletteId;
  activeDeck.ratio = pick.ratio;
  activeStyleFamily = pick.format;
  scheduleSaveDraft();
  renderCardStudioUI();
  toast('🎯 تم ضبط الاستوديو على: ' + gov.name, 'ok');
}

export function onCardDifficultyChange(diffVal: string): void {
  const d = (diffVal === 'beginner' || diffVal === 'advanced' || diffVal === 'expert' ? diffVal : 'intermediate') as EduDifficulty;
  activeDeck.difficulty = d;
  scheduleSaveDraft();
}

export function runCardDeckQualityAudit(): CardQualityReport {
  const src = extractedFullDocText || ((document.getElementById('cs-ai-source') as HTMLTextAreaElement | null)?.value || '').trim();
  const rep = auditEduCardDeckQuality(activeDeck, src);
  const t = $('ms-title'), b = $('ms-body');
  if (t && b) {
    t.textContent = '🩺 تقرير جودة المحتوى التعليمي (' + rep.score + '%)';
    b.innerHTML =
      '<div class="alert ' + (rep.score >= 85 ? 'alert-ok' : 'alert-warn') + '" style="margin-bottom:10px;">' +
        '<strong>التقييم العام: ' + rep.score + '% — ' + esc(rep.gradeAr) + '</strong>' +
        ' • عدد الشرائح: ' + activeDeck.slides.length +
        (rep.duplicateCount ? ' • مكررات: ' + rep.duplicateCount : '') +
      '</div>' +
      rep.checks.map((c) =>
        '<div class="snap-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
          '<div><strong>' + (c.passed ? '✅ ' : '⚠️ ') + esc(c.label) + '</strong><div class="muted" style="font-size:0.72rem;">' + esc(c.detail) + '</div></div>' +
          '<span class="badge ' + (c.passed ? 'b-ok' : 'b-warn') + '">' + (c.passed ? 'ناجح' : 'تحسين') + '</span>' +
        '</div>'
      ).join('') +
      (rep.warnings.length
        ? '<div class="alert alert-warn" style="margin-top:8px;font-size:0.74rem;">' + rep.warnings.map((w) => '• ' + esc(w)).join('<br/>') + '</div>'
        : '');
    $('modal-sheet')?.classList.remove('hidden');
  }
  return rep;
}

export function getConvertedQuizFromCardDeck() {
  return {
    title: activeDeck.title || 'اختبار من البطاقات التعليمية',
    subject: activeDeck.subject || 'عام',
    questions: convertEduDeckToExamQuestions(activeDeck)
  };
}

export async function downloadCardJpeg(): Promise<void> {
  const { pr, label } = resolveCardExportPR();
  setBusy(true, 'جارٍ حفظ البطاقة بصيغة JPEG (' + label + ')...');
  try {
    const out = await captureEduCardToDataUrl(activeDeck, activeSlideIdx, 'image/jpeg', Math.min(pr, 3));
    const fname = 'Tawhid_Card_' + label + '_' + out.W + 'x' + out.H + '.jpg';
    triggerBlobDownload(new Blob([dataUrlToUint8(out.dataUrl) as BlobPart], { type: 'image/jpeg' }), fname);
    toast('✅ تم حفظ صورة JPEG بنجاح!', 'ok');
  } catch (err) {
    toast('تعذّر الحفظ: ' + (err as Error).message, 'err');
  } finally {
    setBusy(false);
  }
}

export function exportCardPrintPdf(paperSize: 'A4' | 'A5' = 'A4'): void {
  const idxs = activeDeck.slides.map((_, i) => i);
  let W = 1080, H = 1350;
  const pages = idxs.map((i) => {
    const o = buildEduCardHtml(activeDeck, i, false);
    W = o.W; H = o.H;
    return o.html;
  });
  const isLand = W > H;
  const mmW = paperSize === 'A5' ? (isLand ? 198 : 136) : (isLand ? 285 : 198);
  const mmH = paperSize === 'A5' ? (isLand ? 136 : 198) : (isLand ? 198 : 285);
  const scale = Math.min((mmW * 3.7795) / W, (mmH * 3.7795) / H);
  const sheets = pages.map((inner) =>
    '<section class="vs"><div class="vf" style="width:' + Math.round(W * scale) + 'px;height:' + Math.round(H * scale) + 'px;"><div style="width:' + W + 'px;height:' + H + 'px;transform:scale(' + scale.toFixed(5) + ');transform-origin:top right;position:relative;">' +
    inner + '</div></div></section>'
  ).join('');
  const cssTxt = Array.from(document.styleSheets)
    .map((ss) => { try { return Array.from(ss.cssRules).map((r) => r.cssText).join('\n'); } catch (_) { return ''; } })
    .join('\n');
  const html =
    '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>' + esc(activeDeck.title) + ' — ' + paperSize + '</title>' +
    '<style>@page{size:' + paperSize + (isLand ? ' landscape' : ' portrait') + ';margin:6mm;}' + cssTxt +
    'body{margin:0;padding:12px;background:#F1F5F9;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}' +
    '.pbar{position:sticky;top:0;z-index:20;background:#1E293B;color:#fff;padding:10px 14px;border-radius:12px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;}' +
    '.pbar button{padding:8px 18px;border:none;border-radius:10px;background:#D97706;color:#fff;font-family:inherit;font-weight:900;cursor:pointer;}' +
    '.vs{page-break-after:always;display:flex;align-items:center;justify-content:center;padding:6px 0;}' +
    '.vf{overflow:hidden;border-radius:14px;box-shadow:0 8px 26px rgba(0,0,0,0.14);}' +
    '@media print{.pbar{display:none!important;}body{background:#fff;padding:0;}.vf{box-shadow:none;}}</style></head><body>' +
    '<div class="pbar"><span>🖨️ طباعة ' + paperSize + ' متجهة للبطاقات (' + pages.length + ' صفحة)</span><button type="button" onclick="window.print()">طباعة / حفظ PDF</button></div>' +
    sheets + '</body></html>';
  triggerBlobDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), 'Tawhid_Cards_' + paperSize + '_' + Date.now() + '.html');
  toast('✅ تم تجهيز ملف الطباعة المتجه (' + paperSize + ')!', 'ok');
}

export function loadCardDemoPreset(preset: 'summary' | 'compare' | 'quote'): void {
  pushUndo();
  activeDeck = createDefaultShowcaseDeck(preset);
  activeSlideIdx = 0;
  scheduleSaveDraft();
  renderCardStudioUI();
  toast('تم تحميل النموذج الجاهز — انقر على أي نص لتعديله مباشرةً.');
}

export function setCardFiles(files: UploadedFile[]): void {
  cardFiles = files;
  extractedSegments = [];
  extractedFullDocText = '';
  activeScope.selectedSegmentIds = [];
  const box = document.getElementById('cs-files-chips');
  if (box) {
    box.innerHTML = '';
    cardFiles.forEach((f, idx) => {
      const ch = document.createElement('div');
      ch.className = 'file-chip';
      ch.innerHTML = '<span>📎 ' + esc(f.name.slice(0, 22)) + ' (' + f.sizeKB + 'KB)</span>';
      const x = document.createElement('button');
      x.type = 'button'; x.textContent = '✕';
      x.onclick = () => { cardFiles.splice(idx, 1); setCardFiles(cardFiles); };
      ch.appendChild(x);
      box.appendChild(ch);
    });
  }
  renderExtractedSegmentsUI();
  refreshScopePreviewUI();
}

export function getCardFilesRef(): UploadedFile[] {
  return cardFiles;
}

export async function extractCardFileOutline(): Promise<void> {
  const src = ((document.getElementById('cs-ai-source') as HTMLTextAreaElement | null)?.value || '').trim();
  if (!src && !cardFiles.length) {
    toast('أرفق ملف كتاب / صور صفحات أو الصق نص الدرس أولاً.');
    return;
  }
  setBusy(true, '📑 جارٍ استخراج فهرس الدروس والفقرات التفاعلي...');
  try {
    const res = await extractOutlineFromAttachment({
      sourceText: src,
      files: cardFiles,
      onProgress: (m) => setBusy(true, m)
    });
    extractedFullDocText = res.fullText;
    extractedSegments = res.segments;
    activeScope.selectedSegmentIds = [];
    renderExtractedSegmentsUI();
    refreshScopePreviewUI();
    toast('✅ تم استخراج ' + extractedSegments.length + ' درساً وفقرة — اضغط على الفقرة التي تريدها!');
  } catch (err) {
    toast((err as Error).message);
  } finally {
    setBusy(false);
  }
}

function renderExtractedSegmentsUI(): void {
  const box = document.getElementById('cs-seg-list');
  if (!box) return;
  box.innerHTML = '';
  if (!extractedSegments.length) {
    box.classList.add('hidden');
    return;
  }
  box.classList.remove('hidden');
  const kindLbl: Record<ExtractedSegment['kind'], string> = {
    lesson: '📘 درس',
    paragraph: '📄 فقرة',
    rule: '💡 قاعدة',
    example: '✦ مثال'
  };

  extractedSegments.forEach((seg) => {
    const picked = activeScope.selectedSegmentIds.includes(seg.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cs-seg-card' + (picked ? ' picked' : '');
    btn.innerHTML =
      '<div class="cs-seg-ttl"><span>' + (picked ? '✅ ' : '') + esc(seg.title) + '</span>' +
      '<span class="cs-scope-chip">' + kindLbl[seg.kind] + (seg.pageHint ? ' • ' + esc(seg.pageHint) : '') + '</span></div>' +
      '<div class="cs-seg-ex">' + esc(seg.excerpt) + '</div>';
    btn.onclick = () => {
      haptic();
      if (activeScope.selectedSegmentIds.includes(seg.id)) {
        activeScope.selectedSegmentIds = activeScope.selectedSegmentIds.filter((x) => x !== seg.id);
      } else {
        activeScope.selectedSegmentIds = [...activeScope.selectedSegmentIds, seg.id];
      }
      renderExtractedSegmentsUI();
      refreshScopePreviewUI();
    };
    box.appendChild(btn);
  });
}

export function clearSelectedSegments(): void {
  activeScope.selectedSegmentIds = [];
  renderExtractedSegmentsUI();
  refreshScopePreviewUI();
}

export function buildCardInstantOffline(): void {
  const title = ((document.getElementById('cs-ai-title') as HTMLInputElement | null)?.value || activeScope.lessonOrTopic || '').trim();
  const subj = ((document.getElementById('cs-ai-subject') as HTMLInputElement | null)?.value || '').trim();
  const rawSrc = extractedFullDocText || ((document.getElementById('cs-ai-source') as HTMLTextAreaElement | null)?.value || '').trim();
  const sliced = applyCardScopeSlice(rawSrc, activeScope, extractedSegments);
  const effective = sliced.selectedLines.map((l) => l.text).join('\n') || rawSrc;
  if (!title && !effective) { toast('اكتب عنوان الدرس أو نقاطه أولاً.'); return; }
  pushUndo();
  activeDeck.title = title || activeDeck.title;
  activeDeck.subject = subj || activeDeck.subject;
  const sl = parseTextToEduSlide(effective, title, subj);
  sl.sourceRef = sliced.scopeSummary;
  activeDeck.slides = [sl];
  activeSlideIdx = 0;
  activePanel = '';
  scheduleSaveDraft();
  renderCardStudioUI();
  toast('✅ تم تنسيق بطاقتك فوراً من النطاق المحدد!');
}

export async function generateCardsFromAI(): Promise<void> {
  await generateScopedCardsFromStudio();
}

export async function rewriteActiveCardAI(mode: 'simplify' | 'deepen' | 'vocalize' | 'kids' | 'qa'): Promise<void> {
  const sl = activeDeck.slides[activeSlideIdx];
  if (!sl) return;
  setBusy(true, '✨ جارٍ تطوير البطاقة الحالية بالذكاء الصنعي...');
  try {
    const updated = await rewriteSingleCardWithAI(sl, mode, (m) => setBusy(true, m));
    openSingleCardDiffModal(sl, updated);
  } catch (err) {
    toast((err as Error).message);
  } finally {
    setBusy(false);
  }
}

export async function generateCardHeroAI(): Promise<void> {
  const sl = activeDeck.slides[activeSlideIdx];
  if (!sl) return;
  const topic = ((document.getElementById('cs-ai-title') as HTMLInputElement | null)?.value || sl.heading || activeDeck.title || 'درس تعليمي').trim();
  const styleId = (document.getElementById('cs-ai-style') as HTMLSelectElement | null)?.value || 'glass_3d';
  setBusy(true, '🎨 جارٍ توليد صورة إيضاحية نظيفة لإطار البطاقة...');
  try {
    const { dataUrl, provider } = await generateCardHeroIllustration(topic, styleId, (m) => setBusy(true, m));
    pushUndo();
    sl.heroImage = dataUrl;
    activeDeck.heroStyle = 'top_banner';
    scheduleSaveDraft();
    renderCardStudioUI();
    toast('✅ تم دمج الصورة الإيضاحية بأمان (' + provider + ') مع الحفاظ على نقاء النص 100%!');
  } catch (err) {
    toast((err as Error).message);
  } finally {
    setBusy(false);
  }
}

export function setCardHeroImageDataUrl(dataUrl: string): void {
  const sl = activeDeck.slides[activeSlideIdx];
  if (!sl) return;
  pushUndo();
  sl.heroImage = dataUrl;
  scheduleSaveDraft();
  renderCardStudioUI();
  toast('✅ تم إدراج الصورة في البطاقة.');
}

export function clearCardHeroImage(): void {
  const sl = activeDeck.slides[activeSlideIdx];
  if (!sl || !sl.heroImage) { toast('لا توجد صورة لإزالتها.'); return; }
  pushUndo();
  sl.heroImage = undefined;
  scheduleSaveDraft();
  renderCardStudioUI();
  toast('تمت إزالة الصورة.');
}

export async function saveCurrentCardDeck(): Promise<void> {
  try {
    const rec = await idbGet<{ key: string; list?: EduCardDeck[] }>('kv', GALLERY_IDB_KEY);
    const list = Array.isArray(rec?.list) ? rec.list.slice() : [];
    const snap: EduCardDeck = JSON.parse(JSON.stringify(activeDeck));
    snap.id = 'DK_' + Date.now().toString(36);
    snap.savedAt = new Date().toLocaleDateString('ar-SY');
    list.unshift(snap);
    await idbPut('kv', { key: GALLERY_IDB_KEY, list: list.slice(0, 30), updatedAt: Date.now() });
    toast('💾 تم حفظ البطاقة في معرض بطاقاتك بنجاح ✓');
  } catch (_) {
    toast('تعذّر الحفظ في المعرض.');
  }
}

export async function openCardGalleryModal(): Promise<void> {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = '🗂️ معرض البطاقات التعليمية المحفوظة';
  b.innerHTML = '<div class="muted">جارٍ فتح المعرض...</div>';
  $('modal-sheet')?.classList.remove('hidden');

  const rec = await idbGet<{ key: string; list?: EduCardDeck[] }>('kv', GALLERY_IDB_KEY);
  const list = Array.isArray(rec?.list) ? rec.list : [];
  b.innerHTML = '';

  const demoRow = document.createElement('div');
  demoRow.className = 'btn-row';
  demoRow.style.marginBottom = '10px';
  const mkDemo = (lbl: string, p: 'summary' | 'compare' | 'quote') => {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn btn-outline btn-xs'; btn.textContent = lbl;
    btn.onclick = () => { $('modal-sheet')?.classList.add('hidden'); loadCardDemoPreset(p); };
    return btn;
  };
  demoRow.append(mkDemo('نموذج ملخص', 'summary'), mkDemo('نموذج مقارنة VS', 'compare'), mkDemo('نموذج حكمة', 'quote'));
  b.appendChild(demoRow);

  if (!list.length) {
    const emp = document.createElement('div');
    emp.className = 'empty';
    emp.textContent = 'لا توجد بطاقات محفوظة بعد — صمّم بطاقة واضغط «حفظ».';
    b.appendChild(emp);
    return;
  }

  list.forEach((dk, idx) => {
    const card = document.createElement('div');
    card.className = 'q-card';
    card.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">' +
      '<strong>' + esc(dk.slides[0]?.heading || dk.title) + '</strong>' +
      '<span class="badge b-primary">' + dk.slides.length + ' بطاقة</span></div>' +
      '<div class="muted" style="font-size:0.74rem;margin-bottom:8px;">' + esc(dk.subject || '') + (dk.savedAt ? ' • ' + esc(dk.savedAt) : '') + '</div>';
    const br = document.createElement('div');
    br.className = 'btn-row';
    const bOpen = document.createElement('button');
    bOpen.type = 'button'; bOpen.className = 'btn btn-primary btn-xs'; bOpen.textContent = 'فتح وتحرير';
    bOpen.onclick = () => {
      pushUndo();
      activeDeck = JSON.parse(JSON.stringify(dk));
      activeSlideIdx = 0;
      $('modal-sheet')?.classList.add('hidden');
      renderCardStudioUI();
      toast('تم فتح البطاقة.');
    };
    const bDel = document.createElement('button');
    bDel.type = 'button'; bDel.className = 'btn btn-danger btn-xs'; bDel.textContent = 'حذف';
    bDel.onclick = async () => {
      list.splice(idx, 1);
      await idbPut('kv', { key: GALLERY_IDB_KEY, list, updatedAt: Date.now() });
      void openCardGalleryModal();
      toast('تم حذف البطاقة من المعرض.');
    };
    br.append(bOpen, bDel);
    card.appendChild(br);
    b.appendChild(card);
  });
}

function resolveCardExportPR(): { pr: number; label: string } {
  const q = getPreferredExportQuality();
  const { W, H } = cardDimsForRatio(activeDeck.ratio);
  return { pr: resolveExportPixelRatio(W, H, q), label: q.toUpperCase() };
}

export async function shareCardPng(): Promise<void> {
  const { pr, label } = resolveCardExportPR();
  setBusy(true, 'جارٍ تصدير البطاقة بدقة ' + label + '...');
  try {
    const out = await captureEduCardToDataUrl(activeDeck, activeSlideIdx, 'image/png', pr);
    setBusy(false);
    const fname = 'Tawhid_Card_' + label + '_' + out.W + 'x' + out.H + '.png';
    await shareBase64File(fname, out.dataUrl.split(',')[1], 'image/png', activeDeck.title, activeDeck.slides[activeSlideIdx]?.heading || activeDeck.title);
  } catch (err) {
    setBusy(false);
    toast('تعذّرت المشاركة: ' + (err as Error).message);
  }
}

export async function downloadCardPng(): Promise<void> {
  const { pr, label } = resolveCardExportPR();
  setBusy(true, 'جارٍ حفظ البطاقة بدقة ' + label + '...');
  try {
    const out = await captureEduCardToDataUrl(activeDeck, activeSlideIdx, 'image/png', pr);
    const fname = 'Tawhid_Card_' + label + '_' + out.W + 'x' + out.H + '.png';
    triggerBlobDownload(new Blob([dataUrlToUint8(out.dataUrl) as BlobPart], { type: 'image/png' }), fname);
    toast('✅ تم حفظ البطاقة بدقة ' + out.W + '×' + out.H + ' بنجاح!');
  } catch (err) {
    toast('تعذّر الحفظ: ' + (err as Error).message);
  } finally {
    setBusy(false);
  }
}

export function exportCardVectorPdf(allSlides = false): void {
  const idxs = allSlides ? activeDeck.slides.map((_, i) => i) : [activeSlideIdx];
  let W = 1080, H = 1350;
  const pages = idxs.map((i) => {
    const o = buildEduCardHtml(activeDeck, i, false);
    W = o.W; H = o.H;
    return o.html;
  });
  const isLand = W > H;
  const mmW = isLand ? 285 : 198, mmH = isLand ? 198 : 285;
  const scale = Math.min((mmW * 3.7795) / W, (mmH * 3.7795) / H);
  const sheets = pages.map((inner) =>
    '<section class="vs"><div class="vf" style="width:' + Math.round(W * scale) + 'px;height:' + Math.round(H * scale) + 'px;"><div style="width:' + W + 'px;height:' + H + 'px;transform:scale(' + scale.toFixed(5) + ');transform-origin:top right;position:relative;">' +
    inner + '</div></div></section>'
  ).join('');

  const html =
    '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>' + esc(activeDeck.title) + ' — PDF متجه</title>' +
    '<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@700&family=Aref+Ruqaa:wght@700&family=Cairo:wght@600;700;800;900&display=swap" rel="stylesheet"/>' +
    '<style>' + cardsCssRaw +
    '\n@page{size:A4 ' + (isLand ? 'landscape' : 'portrait') + ';margin:6mm;}body{margin:0;background:#0F172A;font-family:Cairo,sans-serif;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}' +
    '.vb{position:sticky;top:0;z-index:50;padding:12px;background:#0B1220;color:#fff;text-align:center;}.vb button{padding:9px 22px;border:none;border-radius:10px;background:#10B981;color:#fff;font-weight:900;font-family:inherit;cursor:pointer;}' +
    '.vs{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:16px;page-break-after:always;}.vf{position:relative;overflow:hidden;border-radius:14px;}.ec-root{position:relative!important;transform:none!important;}' +
    '@media print{.vb{display:none!important;}body{background:#fff;}.vs{min-height:auto;padding:0;}}' +
    '</style></head><body><div class="vb"><button type="button" onclick="window.print()">🖨️ حفظ كملف PDF متجه (دقة طباعة ∞)</button></div>' + sheets + '</body></html>';

  triggerBlobDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), 'Tawhid_Vector_Card_' + Date.now() + '.html');
  toast('✅ تم تصدير البطاقة المتجهة (افتحها واضغط حفظ PDF بدقة طباعة ∞).');
}

export async function shareCardDeckPdf(): Promise<void> {
  setBusy(true, 'جارٍ بناء ملف PDF (' + activeDeck.slides.length + ' بطاقة)...');
  try {
    const pages: Array<{ bytes: Uint8Array; w: number; h: number }> = [];
    for (let i = 0; i < activeDeck.slides.length; i++) {
      setBusy(true, 'تجهيز الصفحة ' + (i + 1) + ' / ' + activeDeck.slides.length + '...');
      const o = await captureEduCardToDataUrl(activeDeck, i, 'image/jpeg', 2);
      pages.push({ bytes: dataUrlToUint8(o.dataUrl), w: o.W, h: o.H });
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 16)));
    }
    const pdf = buildPdfUint8FromJpegPages(pages);
    setBusy(false);
    await shareBase64File('Tawhid_Cards_' + Date.now() + '.pdf', uint8ToBase64Chunked(pdf), 'application/pdf', activeDeck.title, 'بطاقات تعليمية PDF (0% ضغط)');
  } catch (err) {
    setBusy(false);
    toast('تعذّر تصدير PDF: ' + (err as Error).message);
  }
}

export async function downloadCardDeckZip(): Promise<void> {
  setBusy(true, 'جارٍ حزم ' + activeDeck.slides.length + ' بطاقة PNG في ZIP...');
  try {
    const files: Array<{ name: string; bytes: Uint8Array }> = [];
    for (let i = 0; i < activeDeck.slides.length; i++) {
      setBusy(true, 'تصيير بطاقة ' + (i + 1) + ' / ' + activeDeck.slides.length + '...');
      const o = await captureEduCardToDataUrl(activeDeck, i, 'image/png', 2);
      files.push({ name: 'Card_' + String(i + 1).padStart(2, '0') + '.png', bytes: dataUrlToUint8(o.dataUrl) });
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 16)));
    }
    const zipBytes = buildZipUint8(files);
    setBusy(false);
    triggerBlobDownload(new Blob([zipBytes as BlobPart], { type: 'application/zip' }), 'Tawhid_Cards_Deck_' + Date.now() + '.zip');
    toast('✅ تم حفظ حزمة البطاقات (' + files.length + ' صورة PNG)!');
  } catch (err) {
    setBusy(false);
    toast('تعذّر التصدير: ' + (err as Error).message);
  }
}

export function getActiveCardScope(): CardScopeConfig {
  return activeScope;
}

export function updateCardScopeField(field: keyof CardScopeConfig, value: string | boolean | number): void {
  switch (field) {
    case 'strictScope':
      activeScope.strictScope = Boolean(value);
      break;
    case 'vocalizeArabic':
      activeScope.vocalizeArabic = Boolean(value);
      break;
    case 'includeSourceQuote':
      activeScope.includeSourceQuote = Boolean(value);
      break;
    case 'pageStart': {
      const n = Number(value);
      activeScope.pageStart = n > 0 ? Math.floor(n) : undefined;
      break;
    }
    case 'pageEnd': {
      const n = Number(value);
      activeScope.pageEnd = n > 0 ? Math.floor(n) : undefined;
      break;
    }
    case 'lineStart': {
      const n = Number(value);
      activeScope.lineStart = n > 0 ? Math.floor(n) : undefined;
      break;
    }
    case 'lineEnd': {
      const n = Number(value);
      activeScope.lineEnd = n > 0 ? Math.floor(n) : undefined;
      break;
    }
    case 'extractionMode':
      activeScope.extractionMode = (value as ExtractionMode) || 'literal';
      break;
    case 'bookLabel':
      activeScope.bookLabel = String(value || '');
      break;
    case 'lessonOrTopic':
      activeScope.lessonOrTopic = String(value || '');
      break;
    case 'anchorStart':
      activeScope.anchorStart = String(value || '');
      break;
    case 'anchorEnd':
      activeScope.anchorEnd = String(value || '');
      break;
    case 'selectedSegmentIds':
      break;
  }
  refreshScopePreviewUI();
}

export function refreshScopePreviewUI(): void {
  const src = extractedFullDocText || ((document.getElementById('cs-ai-source') as HTMLTextAreaElement | null)?.value || '').trim();
  if (!extractedSegments.length && src.length > 60 && !cardFiles.length) {
    extractedSegments = extractLocalSegmentsFromText(src);
    renderExtractedSegmentsUI();
  }
  const sliced = applyCardScopeSlice(src, activeScope, extractedSegments);
  const badge = document.getElementById('cs-scope-summary');
  if (badge) badge.textContent = sliced.scopeSummary;
  const prev = document.getElementById('cs-scope-preview');
  if (prev) {
    prev.textContent = sliced.selectedLines.length
      ? formatNumberedLinesPreview(sliced.selectedLines, 40)
      : 'أرفق ملف كتاب أو الصق النص ثم اضغط «استخراج فهرس الدروس والفقرات» أو اكتب اسم الدرس/الفقرة أعلاه.';
  }
  const warnEl = document.getElementById('cs-scope-warnings');
  if (warnEl) {
    if (sliced.warnings.length) {
      warnEl.textContent = '⚠️ ' + sliced.warnings.join(' | ');
      warnEl.classList.remove('hidden');
    } else {
      warnEl.classList.add('hidden');
    }
  }
}

export async function generateScopedCardsFromStudio(): Promise<void> {
  const title = ((document.getElementById('cs-ai-title') as HTMLInputElement | null)?.value || activeScope.lessonOrTopic || '').trim();
  const subj = ((document.getElementById('cs-ai-subject') as HTMLInputElement | null)?.value || '').trim();
  const src = extractedFullDocText || ((document.getElementById('cs-ai-source') as HTMLTextAreaElement | null)?.value || '').trim();
  const slideCnt = Number((document.getElementById('cs-ai-slides') as HTMLSelectElement | null)?.value || 1);
  const files = getCardFilesRef();
  if (!title && !src && !files.length && !activeScope.lessonOrTopic.trim()) {
    toast('أرفق ملفاً أو اكتب اسم الدرس/الفقرة أو الصق النص أولاً.');
    return;
  }
  setBusy(true, '🎯 جارٍ استخراج البطاقات وفق الدرس/الفقرة المحددة بدقة...');
  try {
    const out = await generateScopedEduCardsWithAI({
      title,
      subject: subj,
      sourceText: src,
      files,
      format: activeDeck.format,
      slideCount: slideCnt,
      contentKind: ((document.getElementById('cs-content-kind') as HTMLSelectElement | null)?.value || activeDeck.contentKind || 'summary') as EduContentKind,
      difficulty: ((document.getElementById('cs-difficulty') as HTMLSelectElement | null)?.value || activeDeck.difficulty || 'intermediate') as EduDifficulty,
      scope: activeScope,
      segments: extractedSegments,
      onProgress: (m) => setBusy(true, m)
    });
    pushUndo();
    activeDeck.title = out.title;
    activeDeck.subject = out.subject;
    activeDeck.slides = out.slides;
    activeSlideIdx = 0;
    activePanel = '';
    scheduleSaveDraft();
    renderCardStudioUI();
    toast('✅ تم توليد ' + out.slides.length + ' بطاقة من النطاق: ' + out.scopeSummary);
  } catch (err) {
    toast((err as Error).message);
  } finally {
    setBusy(false);
  }
}

export function getActiveCardDeck(): EduCardDeck {
  return activeDeck;
}


export function duplicateCardSlide(): void {
  if (activeDeck.slides.length >= 10) { toast('الحد الأقصى 10 بطاقات في السلسلة.', 'warn'); return; }
  const cur = activeDeck.slides[activeSlideIdx];
  if (!cur) return;
  pushUndo();
  const clone = JSON.parse(JSON.stringify(cur));
  activeDeck.slides.splice(activeSlideIdx + 1, 0, clone);
  activeSlideIdx += 1;
  scheduleSaveDraft();
  renderCardStudioUI();
  toast('✅ تم تكرار الشريحة الحالية بنجاح.', 'ok');
}

export function moveCardSlide(delta: number): void {
  const target = activeSlideIdx + delta;
  if (target < 0 || target >= activeDeck.slides.length) return;
  pushUndo();
  const [item] = activeDeck.slides.splice(activeSlideIdx, 1);
  activeDeck.slides.splice(target, 0, item);
  activeSlideIdx = target;
  scheduleSaveDraft();
  renderCardStudioUI();
}

export async function exportCardStudioBackupData(): Promise<{
  gallery: EduCardDeck[];
  draft: EduCardDeck;
  favorites: Array<{ id: string; styleId: string; paletteId: string; label: string }>;
}> {
  let gallery: EduCardDeck[] = [];
  try {
    const rec = await idbGet<{ key: string; list?: EduCardDeck[] }>('kv', GALLERY_IDB_KEY);
    if (Array.isArray(rec?.list)) gallery = rec.list;
  } catch (_) {}
  return {
    gallery,
    draft: JSON.parse(JSON.stringify(activeDeck)) as EduCardDeck,
    favorites: favCombos.slice()
  };
}

export async function restoreCardStudioBackupData(data: {
  gallery?: EduCardDeck[];
  draft?: EduCardDeck;
  favorites?: Array<{ id: string; styleId: string; paletteId: string; label: string }>;
}): Promise<void> {
  try {
    if (Array.isArray(data?.gallery)) {
      await idbPut('kv', { key: GALLERY_IDB_KEY, list: data.gallery.slice(0, 30), updatedAt: Date.now() });
    }
    if (Array.isArray(data?.favorites)) {
      favCombos = data.favorites.slice(0, 16);
      await idbPut('kv', { key: FAVS_IDB_KEY, list: favCombos, updatedAt: Date.now() });
    }
    if (data?.draft && Array.isArray(data.draft.slides) && data.draft.slides.length) {
      activeDeck = data.draft;
      activeSlideIdx = 0;
      await idbPut('kv', { key: DRAFT_IDB_KEY, deck: activeDeck, updatedAt: Date.now() });
      renderCardStudioUI();
    }
  } catch (_) {}
}

export function loadReviewDeckFromQuestions(
  title: string,
  subject: string,
  qaPairs: Array<{ q: string; a: string }>
): void {
  const clean = qaPairs.filter((x) => x.q || x.a).slice(0, 24);
  if (!clean.length) {
    toast('لا توجد أسئلة كافية لتحويلها إلى بطاقات مراجعة.', 'warn');
    return;
  }
  pushUndo();
  const slides: EduCardDeck['slides'] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const chunk = clean.slice(i, i + 4);
    slides.push({
      badge: subject || 'بطاقة مراجعة',
      heading: title + (clean.length > 4 ? ' — الجزء ' + (Math.floor(i / 4) + 1) : ''),
      subtitle: 'مراجعة سريعة لأهم أسئلة وإجابات الاختبار',
      items: chunk.map((pair) => ({ title: pair.q, text: pair.a })),
      takeaway: 'تدرّب على الإجابة شفهياً قبل قراءة الحل النموذجي.'
    });
  }
  activeDeck = {
    id: 'DK_' + Date.now().toString(36),
    title: title || 'بطاقات مراجعة الاختبار',
    subject: subject || 'مراجعة شاملة',
    format: 'qa',
    styleId: 'st_061',
    theme: 'emerald_andalus',
    ratio: '4:5',
    font: 'Cairo',
    fontScale: 1,
    signMode: 'school',
    heroStyle: 'top_banner',
    slides
  };
  activeSlideIdx = 0;
  activePanel = '';
  scheduleSaveDraft();
  renderCardStudioUI();
  toast('✅ تم تحويل ' + clean.length + ' سؤالاً إلى ' + slides.length + ' بطاقة مراجعة جاهزة للنشر!', 'ok');
}

// ==================== V6.1 HYBRID CREATIVE STUDIO: MODES A/B/C/D, 10 AI ACTIONS, VARIATIONS, PRO LAYERS, BRANDS & VERSIONS ====================
function syncHybridModeBarUI(): void {
  const mode: HybridCreationMode = activeDeck.hybridMode || 'template_ai';
  (['ready_made', 'ai_design', 'template_ai', 'manual_ai'] as const).forEach((m) => {
    $('cs-mode-' + m)?.classList.toggle('active', m === mode);
  });
}

export function setHybridCreationMode(modeVal: string): void {
  const m = (modeVal === 'ready_made' || modeVal === 'ai_design' || modeVal === 'manual_ai' ? modeVal : 'template_ai') as HybridCreationMode;
  haptic();
  activeDeck.hybridMode = m;
  scheduleSaveDraft();
  syncHybridModeBarUI();
  if (m === 'ready_made') {
    activePanel = '';
    toggleCardPanel('design');
    toast('📐 وضع القالب الجاهز (Mode A): اختر القالب واللون مباشرةً دون فقدان محتواك.', 'info');
  } else if (m === 'ai_design') {
    activePanel = '';
    toggleCardPanel('ai');
    toast('✨ وضع التصميم بالذكاء (Mode B): صف الموضوع والذكاء يحلّل ويصمّم بدائل متعددة.', 'info');
  } else if (m === 'template_ai') {
    activePanel = '';
    toggleCardPanel('ai');
    toast('🧩 وضع القالب + الذكاء (Mode C): يُكيّف الذكاء المحتوى مع الحفاظ على بنية القالب.', 'info');
  } else {
    activePanel = '';
    toggleCardPanel('edit');
    toast('✏️ الوضع اليدوي + مساعد AI (Mode D): تحكّم كامل بكل نص وطبقة مع مساعدة عند الطلب.', 'info');
  }
}

export function openCreativeDirectorBriefModal(): void {
  const brief = analyzeContentForDesign(activeDeck);
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = '🎬 تقرير المدير الفني الذكي (AI Creative Director)';
  b.innerHTML =
    '<div class="alert alert-ok" style="margin-bottom:10px;">' +
      '<strong>التحليل البصري:</strong> ' + esc(brief.visualMoodAr) +
      ' • الكثافة: ' + (brief.densityLevel === 'dense' ? 'عالية (' : (brief.densityLevel === 'light' ? 'خفيفة (' : 'متوازنة (')) + brief.wordCount + ' كلمة)' +
    '</div>' +
    '<div class="snap-card"><strong>القالب الموصى به:</strong> ' + esc(brief.recommendedFormat) + ' (' + esc(brief.recommendedStyleId) + ') • <strong>الخط:</strong> ' + esc(brief.recommendedFont) + '</div>' +
    '<div class="snap-card"><strong>توصيات تحسين القراءة ومنع الازدحام:</strong><br/>' + brief.suggestions.map((s) => '• ' + esc(s)).join('<br/>') + '</div>';
  const row = document.createElement('div');
  row.className = 'btn-row';
  row.style.marginTop = '10px';
  const applyBtn = document.createElement('button');
  applyBtn.type = 'button';
  applyBtn.className = 'btn btn-primary btn-sm';
  applyBtn.textContent = '✨ اعتماد توصية المدير الفني';
  applyBtn.onclick = () => {
    $('modal-sheet')?.classList.add('hidden');
    runCardAiDesignAction('design_for_me');
  };
  const varBtn = document.createElement('button');
  varBtn.type = 'button';
  varBtn.className = 'btn btn-gold btn-sm';
  varBtn.textContent = '🔀 مقارنة 3 بدائل مختلفة';
  varBtn.onclick = () => openDesignVariationsModal();
  row.append(applyBtn, varBtn);
  b.appendChild(row);
  $('modal-sheet')?.classList.remove('hidden');
}

export function openDesignVariationsModal(): void {
  const vars: DesignVariationOption[] = buildDesignVariationsForDeck(activeDeck);
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = '🔀 مقارنة 3 اتجاهات تصميمية مختلفة (قبل الاعتماد)';
  b.innerHTML = '<p class="muted" style="font-size:0.74rem;margin-bottom:10px;">لن يُستبدل تصميمك الحالي إلا بعد اختيارك الصريح — يمكنك تطبيق الاتجاه كاملاً أو ألوانه وخطه فقط:</p>';
  const grid = document.createElement('div');
  grid.className = 'cs-var-grid';

  vars.forEach((v) => {
    const pal = CARD_PALETTES_100.find((p) => p.id === v.paletteId) || CARD_PALETTES_100[0];
    const card = document.createElement('div');
    card.className = 'cs-var-card';
    card.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
        '<strong>' + esc(v.title) + '</strong>' +
        '<span class="badge b-primary">' + esc(v.format) + ' • ' + esc(v.font) + '</span>' +
      '</div>' +
      '<div class="cs-var-preview-bar" style="background:' + pal.bg + ';color:' + pal.titleInk + ';border:2px solid ' + pal.accent + ';">' +
        '<span style="width:14px;height:14px;border-radius:50%;background:' + pal.accent + ';flex-shrink:0;"></span>' +
        '<span>' + esc(activeDeck.title || 'معاينة الاتجاه') + ' — ' + esc(pal.name) + '</span>' +
      '</div>' +
      '<div class="muted" style="font-size:0.73rem;margin-bottom:8px;line-height:1.5;">' + esc(v.rationale) + '</div>';

    const acts = document.createElement('div');
    acts.className = 'btn-row';
    const bFull = document.createElement('button');
    bFull.type = 'button';
    bFull.className = 'btn btn-primary btn-xs';
    bFull.textContent = '✓ تطبيق التصميم كاملاً';
    bFull.onclick = () => {
      pushUndo();
      activeDeck.format = v.format;
      activeDeck.styleId = v.styleId;
      activeDeck.theme = v.paletteId;
      activeDeck.font = v.font;
      activeDeck.ratio = v.ratio;
      activeDeck.overrides = { ...(activeDeck.overrides || {}), ...v.overrides };
      scheduleSaveDraft();
      renderCardStudioUI();
      $('modal-sheet')?.classList.add('hidden');
      toast('✅ تم تطبيق اتجاه «' + v.title + '» مع حفظ النسخة السابقة في التراجع.', 'ok');
    };
    const bMerge = document.createElement('button');
    bMerge.type = 'button';
    bMerge.className = 'btn btn-outline btn-xs';
    bMerge.textContent = '🎨 دمج الألوان والخط فقط';
    bMerge.onclick = () => {
      pushUndo();
      activeDeck.theme = v.paletteId;
      activeDeck.font = v.font;
      scheduleSaveDraft();
      renderCardStudioUI();
      $('modal-sheet')?.classList.add('hidden');
      toast('🎨 تم دمج ألوان وخط «' + v.title + '» مع الإبقاء على قالبك الحالي.', 'ok');
    };
    acts.append(bFull, bMerge);
    card.appendChild(acts);
    grid.appendChild(card);
  });

  b.appendChild(grid);
  $('modal-sheet')?.classList.remove('hidden');
}

export function runCardAiDesignAction(actionId: string): void {
  const act = actionId as AiDesignActionId;
  haptic();
  if (act === 'generate_variations') {
    openDesignVariationsModal();
    return;
  }
  pushUndo();
  const res = applyAiDesignActionToDeck(activeDeck, act);
  activeDeck = res.deck;
  if (activeSlideIdx >= activeDeck.slides.length) activeSlideIdx = activeDeck.slides.length - 1;
  scheduleSaveDraft();
  renderCardStudioUI();
  toast(res.message, 'ok');
}

export function copyCardDesignStyle(): void {
  copiedCardStyleSnap = {
    format: activeDeck.format,
    styleId: activeDeck.styleId,
    theme: activeDeck.theme,
    font: activeDeck.font,
    fontScale: activeDeck.fontScale,
    signMode: activeDeck.signMode,
    overrides: activeDeck.overrides ? JSON.parse(JSON.stringify(activeDeck.overrides)) as CardDesignOverrides : undefined
  };
  toast('📋 تم نسخ نمط التصميم والألوان والخط والهوامش.', 'ok');
}

export function pasteCardDesignStyle(): void {
  if (!copiedCardStyleSnap) { toast('انسخ نمطاً أولاً قبل اللصق.', 'warn'); return; }
  pushUndo();
  activeDeck.format = copiedCardStyleSnap.format;
  activeDeck.styleId = copiedCardStyleSnap.styleId;
  activeDeck.theme = copiedCardStyleSnap.theme;
  activeDeck.font = copiedCardStyleSnap.font;
  activeDeck.fontScale = copiedCardStyleSnap.fontScale;
  activeDeck.signMode = copiedCardStyleSnap.signMode;
  if (copiedCardStyleSnap.overrides) {
    activeDeck.overrides = JSON.parse(JSON.stringify(copiedCardStyleSnap.overrides)) as CardDesignOverrides;
  }
  scheduleSaveDraft();
  renderCardStudioUI();
  toast('✅ تم لصق النمط التصميمي على المشروع الحالي دون المساس بالمحتوى!', 'ok');
}

export function updateCardOverride(key: string, val: string | boolean): void {
  pushUndo();
  const ov: CardDesignOverrides = { ...(activeDeck.overrides || {}) };
  if (key === 'textAlign') ov.textAlign = (val === 'center' || val === 'left' ? val : 'right');
  else if (key === 'lineHeight') ov.lineHeight = Math.max(1.35, Math.min(1.9, Number(val) || 1.58));
  else if (key === 'spacingScale') ov.spacingScale = Math.max(0.75, Math.min(1.4, Number(val) || 1));
  else if (key === 'radiusPx') ov.radiusPx = Math.max(6, Math.min(36, Number(val) || 20));
  else if (key === 'borderWidth') ov.borderWidth = Math.max(0, Math.min(4, Number(val) || 1.5));
  else if (key === 'shadowDepth') ov.shadowDepth = (val === 'none' || val === 'soft' || val === '3d' ? val : 'rich') as CardShadowDepth;
  else if (key === 'safeMarginPx') ov.safeMarginPx = Math.max(28, Math.min(72, Number(val) || 48));
  else if (key === 'bgOpacity') ov.bgOpacity = Math.max(0.2, Math.min(1, Number(val) || 0.88));
  else if (key === 'showGuides') ov.showGuides = Boolean(val);
  activeDeck.overrides = ov;
  scheduleSaveDraft();
  renderCardStudioUI();
}

export function toggleCardLayerHidden(layerId: CardLayerId): void {
  pushUndo();
  const ov: CardDesignOverrides = { ...(activeDeck.overrides || {}) };
  const set = new Set<CardLayerId>(ov.hiddenLayers || []);
  if (set.has(layerId)) set.delete(layerId);
  else set.add(layerId);
  ov.hiddenLayers = Array.from(set);
  activeDeck.overrides = ov;
  scheduleSaveDraft();
  renderCardStudioUI();
}

export function toggleCardLayerLocked(layerId: CardLayerId): void {
  const ov: CardDesignOverrides = { ...(activeDeck.overrides || {}) };
  const set = new Set<CardLayerId>(ov.lockedLayers || []);
  if (set.has(layerId)) set.delete(layerId);
  else set.add(layerId);
  ov.lockedLayers = Array.from(set);
  activeDeck.overrides = ov;
  scheduleSaveDraft();
  renderCardProInspectorUI();
}

export function moveCardSectionLayer(layerId: CardSectionLayerId, delta: -1 | 1): void {
  pushUndo();
  const ov: CardDesignOverrides = { ...(activeDeck.overrides || {}) };
  const baseOrd: CardSectionLayerId[] = ['hero', 'header', 'items', 'takeaway'];
  const ord: CardSectionLayerId[] = Array.isArray(ov.sectionOrder) && ov.sectionOrder.length ? ov.sectionOrder.slice() : baseOrd.slice();
  baseOrd.forEach((k) => { if (!ord.includes(k)) ord.push(k); });
  const idx = ord.indexOf(layerId);
  const nx = idx + delta;
  if (idx < 0 || nx < 0 || nx >= ord.length) return;
  [ord[idx], ord[nx]] = [ord[nx], ord[idx]];
  ov.sectionOrder = ord;
  activeDeck.overrides = ov;
  scheduleSaveDraft();
  renderCardStudioUI();
}

export function resetCardOverrides(): void {
  pushUndo();
  activeDeck.overrides = {};
  scheduleSaveDraft();
  renderCardStudioUI();
  toast('↩ تمت استعادة ضبط الطبقات والهوامش الافتراضية.', 'ok');
}

export function renderCardProInspectorUI(): void {
  const ov = activeDeck.overrides || {};
  const setV = (id: string, v: string) => { const el = $<HTMLInputElement | HTMLSelectElement>(id); if (el) el.value = v; };
  const setC = (id: string, v: boolean) => { const el = $<HTMLInputElement>(id); if (el) el.checked = v; };

  setV('cs-pro-align', ov.textAlign || 'right');
  setV('cs-pro-shadow', ov.shadowDepth || 'rich');
  setV('cs-pro-lh', String(ov.lineHeight || 1.58));
  setV('cs-pro-pad', String(ov.safeMarginPx || 48));
  setV('cs-pro-rad', String(ov.radiusPx || 20));
  setC('cs-pro-guides', Boolean(ov.showGuides));

  const layersHost = document.getElementById('cs-layers-list');
  if (layersHost) {
    const hiddenSet = new Set<CardLayerId>(ov.hiddenLayers || []);
    const lockedSet = new Set<CardLayerId>(ov.lockedLayers || []);
    const names: Record<CardLayerId, string> = {
      hero: '🖼️ طبقة الصورة الإيضاحية',
      header: '🏷️ طبقة العنوان والشارة',
      items: '📋 طبقة النقاط والمحتوى',
      takeaway: '💡 طبقة الخلاصة',
      footer: '✍️ طبقة التذييل والتوقيع'
    };
    const secOrd: CardSectionLayerId[] = Array.isArray(ov.sectionOrder) && ov.sectionOrder.length
      ? ov.sectionOrder
      : ['hero', 'header', 'items', 'takeaway'];
    const allLayers: CardLayerId[] = [...secOrd, 'footer'];

    layersHost.innerHTML = '';
    allLayers.forEach((lid) => {
      const row = document.createElement('div');
      row.className = 'cs-layer-row';
      const lbl = document.createElement('span');
      lbl.textContent = names[lid];
      if (hiddenSet.has(lid)) lbl.style.opacity = '0.45';

      const grp = document.createElement('div');
      grp.style.cssText = 'display:flex;gap:4px;';

      if (lid !== 'footer') {
        const up = document.createElement('button');
        up.type = 'button'; up.className = 'btn btn-outline btn-xs'; up.style.cssText = 'min-height:26px;padding:1px 6px;'; up.textContent = '↑';
        up.onclick = () => moveCardSectionLayer(lid, -1);
        const dn = document.createElement('button');
        dn.type = 'button'; dn.className = 'btn btn-outline btn-xs'; dn.style.cssText = 'min-height:26px;padding:1px 6px;'; dn.textContent = '↓';
        dn.onclick = () => moveCardSectionLayer(lid, 1);
        grp.append(up, dn);
      }

      const visB = document.createElement('button');
      visB.type = 'button'; visB.className = 'btn btn-outline btn-xs'; visB.style.cssText = 'min-height:26px;padding:1px 7px;';
      visB.textContent = hiddenSet.has(lid) ? '🙈' : '👁️';
      visB.onclick = () => toggleCardLayerHidden(lid);

      const lkB = document.createElement('button');
      lkB.type = 'button'; lkB.className = 'btn btn-outline btn-xs'; lkB.style.cssText = 'min-height:26px;padding:1px 7px;';
      lkB.textContent = lockedSet.has(lid) ? '🔒' : '🔓';
      lkB.onclick = () => toggleCardLayerLocked(lid);

      grp.append(visB, lkB);
      row.append(lbl, grp);
      layersHost.appendChild(row);
    });
  }

  const brandsHost = document.getElementById('cs-brands-bar');
  if (brandsHost) {
    if (!brandProfiles.length) {
      brandsHost.innerHTML = '<span class="muted" style="font-size:0.72rem;">لا توجد هويات شخصية محفوظة بعد — اضغط «حفظ الهوية الحالية».</span>';
    } else {
      brandsHost.innerHTML = '';
      brandProfiles.forEach((bp) => {
        const wrap = document.createElement('span');
        wrap.style.cssText = 'display:inline-flex;align-items:center;gap:4px;';
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cs-fav-chip';
        b.textContent = '🏛️ ' + bp.name;
        b.onclick = () => applyBrandIdentityById(bp.id);
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'btn btn-outline btn-xs';
        del.style.cssText = 'min-height:24px;padding:1px 6px;';
        del.textContent = '×';
        del.onclick = () => void deleteBrandIdentityById(bp.id);
        wrap.append(b, del);
        brandsHost.appendChild(wrap);
      });
    }
  }
}

export async function saveCurrentAsBrandIdentity(): Promise<void> {
  const name = await askPrompt({
    title: 'حفظ هوية بصرية شخصية',
    message: 'أدخل اسماً للهوية البصرية (تُحفظ الألوان والخط والقالب ونمط التوقيع لتطبيقها على أي مشروع):',
    defaultValue: 'هويتي التعليمية',
    okText: 'حفظ الهوية'
  });
  if (!name || !name.trim()) return;
  const prof: BrandIdentityProfile = {
    id: 'BRD_' + Date.now().toString(36),
    name: name.trim().slice(0, 28),
    paletteId: activeDeck.theme,
    font: activeDeck.font,
    styleId: activeDeck.styleId || 'st_001',
    signMode: activeDeck.signMode,
    radiusPx: activeDeck.overrides?.radiusPx || 20,
    headerLabel: activeDeck.overrides?.brandHeader || '',
    footerLabel: activeDeck.overrides?.brandFooter || '',
    createdAtIso: new Date().toISOString()
  };
  brandProfiles = [prof, ...brandProfiles.filter((x) => x.name !== prof.name)].slice(0, 10);
  await idbPut('kv', { key: BRANDS_IDB_KEY, list: brandProfiles, updatedAt: Date.now() }).catch(() => {});
  renderCardProInspectorUI();
  toast('🏛️ تم حفظ الهوية البصرية «' + prof.name + '» بنجاح!', 'ok');
}

export function applyBrandIdentityById(id: string): void {
  const bp = brandProfiles.find((x) => x.id === id);
  if (!bp) return;
  pushUndo();
  activeDeck.brandId = bp.id;
  activeDeck.theme = bp.paletteId;
  activeDeck.font = bp.font;
  activeDeck.styleId = bp.styleId;
  activeDeck.signMode = bp.signMode;
  activeDeck.overrides = {
    ...(activeDeck.overrides || {}),
    radiusPx: bp.radiusPx,
    brandHeader: bp.headerLabel || undefined,
    brandFooter: bp.footerLabel || undefined
  };
  scheduleSaveDraft();
  renderCardStudioUI();
  toast('🏛️ تم تطبيق الهوية البصرية «' + bp.name + '» مع الحفاظ على كامل المحتوى!', 'ok');
}

export async function deleteBrandIdentityById(id: string): Promise<void> {
  const bp = brandProfiles.find((x) => x.id === id);
  if (!bp) return;
  const ok = await askConfirmAsync('حذف الهوية البصرية', 'حذف الهوية «' + bp.name + '»؟', 'حذف');
  if (!ok) return;
  brandProfiles = brandProfiles.filter((x) => x.id !== id);
  await idbPut('kv', { key: BRANDS_IDB_KEY, list: brandProfiles, updatedAt: Date.now() }).catch(() => {});
  renderCardProInspectorUI();
  toast('تم حذف الهوية البصرية.');
}

export async function saveDeckVersionSnapshot(): Promise<void> {
  const label = await askPrompt({
    title: 'حفظ إصدار من المشروع',
    message: 'أدخل وصفاً قصيراً لهذا الإصدار للرجوع إليه في أي وقت:',
    defaultValue: 'نسخة ' + (deckVersions.length + 1) + ' — ' + (activeDeck.title || 'بطاقة').slice(0, 18),
    okText: 'حفظ الإصدار'
  });
  if (!label || !label.trim()) return;
  const snap: DeckVersionSnapshot = {
    id: 'VER_' + Date.now().toString(36),
    label: label.trim().slice(0, 42),
    savedAtIso: new Date().toISOString(),
    deck: JSON.parse(JSON.stringify(activeDeck)) as EduCardDeck
  };
  deckVersions = [snap, ...deckVersions].slice(0, 15);
  await idbPut('kv', { key: VERSIONS_IDB_KEY, list: deckVersions, updatedAt: Date.now() }).catch(() => {});
  toast('🕒 تم حفظ إصدار المشروع «' + snap.label + '» بنجاح!', 'ok');
}

export function openDeckVersionsModal(): void {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = '🕒 إصدارات المشروع المحفوظة (' + deckVersions.length + ')';
  b.innerHTML = '';
  if (!deckVersions.length) {
    b.innerHTML = '<div class="empty">لا توجد إصدارات محفوظة بعد — اضغط «حفظ إصدار» لإنشاء نقطة رجوع.</div>';
  } else {
    deckVersions.forEach((v) => {
      const row = document.createElement('div');
      row.className = 'snap-card';
      row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;';
      row.innerHTML =
        '<div><strong>🕒 ' + esc(v.label) + '</strong><div class="muted" style="font-size:0.71rem;">' + esc(v.deck.format) + ' • ' + v.deck.slides.length + ' شريحة</div></div>';
      const restoreB = document.createElement('button');
      restoreB.type = 'button';
      restoreB.className = 'btn btn-primary btn-xs';
      restoreB.textContent = 'استعادة';
      restoreB.onclick = () => {
        pushUndo();
        activeDeck = JSON.parse(JSON.stringify(v.deck)) as EduCardDeck;
        activeSlideIdx = 0;
        scheduleSaveDraft();
        renderCardStudioUI();
        $('modal-sheet')?.classList.add('hidden');
        toast('✅ تمت استعادة الإصدار «' + v.label + '» (نسختك السابقة محفوظة في التراجع).', 'ok');
      };
      row.appendChild(restoreB);
      b.appendChild(row);
    });
  }
  $('modal-sheet')?.classList.remove('hidden');
}

// ==================== v90.0 STUDIO A: START HUB, 15 STUDY DIRECTIONS, SINGLE-CARD DIFF & ACTIVE RECALL SM-2 FLIP MODE ====================
export function studioStartFrom(action: 'file' | 'text' | 'ai' | 'template' | 'gallery' | 'study'): void {
  haptic();
  if (action === 'gallery') {
    void openCardGalleryModal();
    return;
  }
  if (action === 'study') {
    openFlashcardStudyModeModal();
    return;
  }
  if (action === 'template') {
    activePanel = '';
    toggleCardPanel('design');
    toast('🎨 اختر أحد الـ 15 اتجاهاً تعليمياً أو الـ 100 قالب.', 'info');
    return;
  }
  activePanel = '';
  toggleCardPanel('ai');
  if (action === 'file') {
    ((document.getElementById('cs-ai-file') as HTMLInputElement | null))?.click();
  } else if (action === 'text') {
    ((document.getElementById('cs-ai-source') as HTMLTextAreaElement | null))?.focus();
  } else if (action === 'ai') {
    ((document.getElementById('cs-ai-title') as HTMLInputElement | null))?.focus();
  }
}

export function renderStudyDirectionsStrip(): void {
  const strip = document.getElementById('cs-study-dirs');
  if (!strip) return;
  strip.innerHTML = '';
  STUDY_DIRECTIONS_15.forEach((dir) => {
    const qa = validateTemplateManifestQuality({
      templateId: dir.id,
      version: '2.0',
      studio: 'flashcards',
      name: dir.name,
      direction: dir.directionEn,
      category: dir.contentKind,
      supportedContentTypes: [dir.contentKind, dir.format],
      paletteId: dir.paletteId,
      font: dir.font,
      aspectRatios: [dir.ratio],
      rtlCompliant: true
    });
    if (!qa.passed) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cs-dir-chip' + (activeDeck.styleId === dir.styleId && activeDeck.theme === dir.paletteId ? ' active' : '');
    b.title = dir.desc;
    b.textContent = dir.icon + ' ' + dir.name;
    b.onclick = () => applyStudyDirectionById(dir.id);
    strip.appendChild(b);
  });
}

export function applyStudyDirectionById(dirId: string): void {
  const dir = STUDY_DIRECTIONS_15.find((d) => d.id === dirId);
  if (!dir) return;
  haptic();
  pushUndo();
  activeDeck.contentKind = dir.contentKind;
  activeDeck.format = dir.format;
  activeDeck.styleId = dir.styleId;
  activeDeck.theme = dir.paletteId;
  activeDeck.font = dir.font;
  activeDeck.ratio = dir.ratio;
  activeStyleFamily = dir.format;
  scheduleSaveDraft();
  renderCardStudioUI();
  toast('🎓 تم تطبيق اتجاه «' + dir.name + '» مع الحفاظ على كامل محتواك.', 'ok');
}

function openSingleCardDiffModal(original: EduCardSlide, proposed: EduCardSlide): void {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) {
    pushUndo();
    activeDeck.slides[activeSlideIdx] = proposed;
    scheduleSaveDraft();
    renderCardStudioUI();
    return;
  }
  t.textContent = '🔍 مقارنة النسخة الأصلية بالمقترحة (بطاقة واحدة فقط)';
  const fmtItems = (sl: EduCardSlide) =>
    (sl.items || []).map((it) => '• <strong>' + esc(it.title) + ':</strong> ' + esc(it.text)).join('<br/>') || '—';

  b.innerHTML =
    '<div class="muted" style="font-size:0.73rem;margin-bottom:8px;">لن تتأثر بقية شرائح المشروع — قارن ثم اختر الاعتماد أو الإبقاء على الأصل:</div>' +
    '<div class="snap-card" style="border-right:4px solid var(--muted);">' +
      '<div style="font-weight:900;font-size:0.76rem;color:var(--muted);margin-bottom:4px;">النسخة الأصلية الحالية</div>' +
      '<div style="font-weight:900;margin-bottom:4px;">' + esc(original.heading) + '</div>' +
      '<div style="font-size:0.76rem;line-height:1.55;">' + fmtItems(original) + '</div>' +
    '</div>' +
    '<div class="snap-card" style="border-right:4px solid var(--success);">' +
      '<div style="font-weight:900;font-size:0.76rem;color:var(--success);margin-bottom:4px;">✨ النسخة المقترحة بالذكاء الاصطناعي</div>' +
      '<div style="font-weight:900;margin-bottom:4px;">' + esc(proposed.heading) + '</div>' +
      '<div style="font-size:0.76rem;line-height:1.55;">' + fmtItems(proposed) + '</div>' +
    '</div>';

  const row = document.createElement('div');
  row.className = 'grid-2';
  row.style.marginTop = '10px';
  const okB = document.createElement('button');
  okB.type = 'button';
  okB.className = 'btn btn-success btn-sm';
  okB.textContent = '✓ اعتماد النسخة المقترحة';
  okB.onclick = () => {
    pushUndo();
    activeDeck.slides[activeSlideIdx] = proposed;
    scheduleSaveDraft();
    renderCardStudioUI();
    $('modal-sheet')?.classList.add('hidden');
    toast('✅ تم اعتماد النسخة المطوّرة للبطاقة الحالية!', 'ok');
  };
  const keepB = document.createElement('button');
  keepB.type = 'button';
  keepB.className = 'btn btn-outline btn-sm';
  keepB.textContent = '✕ الإبقاء على الأصلية';
  keepB.onclick = () => $('modal-sheet')?.classList.add('hidden');
  row.append(okB, keepB);
  b.appendChild(row);
  $('modal-sheet')?.classList.remove('hidden');
}

/**
 * STUDIO A6: ACTIVE RECALL 3D FLIP STUDY & SM-2 SPACED REPETITION MODE
 * Flattens all slides & Q&A items into interactive study cards with real SM-2 scheduling saved in IndexedDB!
 */
export function openFlashcardStudyModeModal(): void {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;

  interface StudyCardUnit {
    key: string;
    topic: string;
    question: string;
    answer: string;
    takeaway: string;
    sourceRef: string;
  }

  const units: StudyCardUnit[] = [];
  (activeDeck.slides || []).forEach((sl, sIdx) => {
    const items = Array.isArray(sl.items) ? sl.items : [];
    if (items.length) {
      items.forEach((it, iIdx) => {
        const q = String(it.title || sl.heading).replace(/\*/g, '').trim();
        const a = String(it.text || sl.takeaway || sl.subtitle).replace(/\*/g, '').trim();
        if (q || a) {
          units.push({
            key: activeDeck.id + ':' + sIdx + ':' + iIdx,
            topic: sl.badge || activeDeck.subject || 'مراجعة',
            question: q,
            answer: a || 'راجع تفاصيل الشريحة.',
            takeaway: sl.takeaway || '',
            sourceRef: sl.sourceRef || ''
          });
        }
      });
    } else if (sl.heading) {
      units.push({
        key: activeDeck.id + ':' + sIdx + ':0',
        topic: sl.badge || activeDeck.subject || 'مراجعة',
        question: sl.heading.replace(/\*/g, ''),
        answer: (sl.subtitle || sl.takeaway || 'مفهوم مركّز للمراجعة.').replace(/\*/g, ''),
        takeaway: sl.takeaway || '',
        sourceRef: sl.sourceRef || ''
      });
    }
  });

  t.textContent = '🧠 وضع الدراسة والمراجعة (Active Recall + SM-2)';
  if (!units.length) {
    b.innerHTML = '<div class="empty">أضف بطاقة تعليمية واحدة على الأقل لبدء جلسة الدراسة والقلب.</div>';
    $('modal-sheet')?.classList.remove('hidden');
    return;
  }

  let curIdx = 0;
  let revealed = false;

  const drawStudyCard = () => {
    const u = units[curIdx];
    const prog = studyProgressMap[u.key];
    const masteredCnt = units.filter((x) => (studyProgressMap[x.key]?.repetitions || 0) >= 1).length;
    const pctDone = Math.round((masteredCnt / units.length) * 100);

    b.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;font-size:0.75rem;font-weight:800;">' +
        '<span>بطاقة <bdi dir="ltr">' + (curIdx + 1) + ' / ' + units.length + '</bdi> • ' + esc(u.topic) + '</span>' +
        '<span class="badge b-ok">إتقان الجلسة: ' + pctDone + '%</span>' +
      '</div>' +
      '<div style="height:7px;border-radius:999px;background:var(--surface-3);overflow:hidden;margin-bottom:8px;">' +
        '<div style="width:' + pctDone + '%;height:100%;background:var(--success);"></div>' +
      '</div>';

    const stage = document.createElement('div');
    stage.className = 'study-stage';
    const card = document.createElement('div');
    card.id = 'study-flip-card';
    card.className = 'study-flip-card' + (revealed ? ' is-flipped' : '');
    card.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;font-size:0.72rem;font-weight:800;color:var(--muted);">' +
        '<span>' + (revealed ? '✅ الإجابة والشرح' : '❓ السؤال / المفهوم (اضغط للقلب)') + '</span>' +
        (prog ? '<span class="badge b-primary">المراجعة القادمة: بعد ' + prog.intervalDays + ' يوم</span>' : '<span class="badge b-accent">جديدة</span>') +
      '</div>' +
      '<div class="study-q-txt">' + esc(u.question) + '</div>' +
      (revealed
        ? '<div id="study-answer-box" class="study-a-txt">' + esc(u.answer) +
          (u.sourceRef ? '<div class="muted" style="font-size:0.7rem;margin-top:6px;">📌 المصدر: ' + esc(u.sourceRef) + '</div>' : '') +
          '</div>'
        : '<div class="muted" style="text-align:center;font-size:0.75rem;">اختبر استرجاعك ذهنياً أولاً ثم اضغط على البطاقة لكشف الإجابة 👆</div>');

    card.onclick = () => {
      haptic();
      revealed = !revealed;
      drawStudyCard();
    };
    stage.appendChild(card);
    b.appendChild(stage);

    if (revealed) {
      const rateLbl = document.createElement('div');
      rateLbl.className = 'muted';
      rateLbl.style.cssText = 'font-size:0.73rem;font-weight:800;text-align:center;margin-bottom:4px;';
      rateLbl.textContent = 'قيّم مستوى فهمك لجدولة التكرار المتباعد (SM-2):';
      const rGrid = document.createElement('div');
      rGrid.className = 'study-rate-grid';

      const rateDefs: Array<{ id: StudyMasteryRating; lbl: string; cls: string }> = [
        { id: 'again', lbl: '🔄 أعدها', cls: 'r-again' },
        { id: 'hard',  lbl: '😓 صعبة',  cls: 'r-hard' },
        { id: 'good',  lbl: '✅ جيدة',  cls: 'r-good' },
        { id: 'easy',  lbl: '🚀 سهلة',  cls: 'r-easy' }
      ];
      rateDefs.forEach((rd) => {
        const rb = document.createElement('button');
        rb.type = 'button';
        rb.className = 'study-rate-btn ' + rd.cls;
        rb.textContent = rd.lbl;
        rb.onclick = () => {
          haptic();
          const nextP = computeNextSm2Progress(studyProgressMap[u.key], u.key, rd.id);
          studyProgressMap[u.key] = nextP;
          void idbPut('kv', { key: STUDY_PROGRESS_IDB_KEY, map: studyProgressMap, updatedAt: Date.now() }).catch(() => {});
          revealed = false;
          curIdx = (curIdx + 1) % units.length;
          drawStudyCard();
          toast('🧠 حُفظ تقييمك (المراجعة القادمة بعد ' + nextP.intervalDays + ' يوم).', 'ok');
        };
        rGrid.appendChild(rb);
      });
      b.append(rateLbl, rGrid);
    }

    const nav = document.createElement('div');
    nav.className = 'pager-row';
    nav.style.marginTop = '10px';
    const prevB = document.createElement('button');
    prevB.type = 'button'; prevB.className = 'btn btn-outline btn-xs'; prevB.textContent = '▶ السابقة';
    prevB.onclick = () => { revealed = false; curIdx = (curIdx - 1 + units.length) % units.length; drawStudyCard(); };
    const flipB = document.createElement('button');
    flipB.id = 'study-reveal-btn';
    flipB.type = 'button'; flipB.className = 'btn btn-primary btn-xs'; flipB.textContent = revealed ? 'إخفاء الإجابة' : 'كشف الإجابة ↺';
    flipB.onclick = () => { revealed = !revealed; drawStudyCard(); };
    const nextB = document.createElement('button');
    nextB.type = 'button'; nextB.className = 'btn btn-outline btn-xs'; nextB.textContent = 'التالية ◀';
    nextB.onclick = () => { revealed = false; curIdx = (curIdx + 1) % units.length; drawStudyCard(); };
    nav.append(prevB, flipB, nextB);
    b.appendChild(nav);
  };

  drawStudyCard();
  $('modal-sheet')?.classList.remove('hidden');
}

// ==================== v92.0 AI FULL-ART ILLUSTRATED POSTER STUDIO CONTROLLER (ZERO OLD HTML BOXES!) ====================
const FULL_ART_GALLERY_IDB_KEY = 'tawhid_full_art_posters_v1';
const FULL_ART_DRAFT_IDB_KEY = 'tawhid_full_art_draft_v1';

interface FullArtStudioState {
  title: string;
  subject: string;
  ageGroup: 'kids' | 'junior' | 'youth';
  styleId: string;
  ratio: '4:5' | '1:1' | '9:16';
  pointsText: string;
  takeaway: string;
  signMode: 'gold_fb' | 'gold_cam' | 'text_only' | 'none';
  imageDataUrl: string;
  promptUsed: string;
  provider: string;
}

let apState: FullArtStudioState = {
  title: 'أركان الإسلام الخمسة',
  subject: 'التربية الإسلامية',
  ageGroup: 'junior',
  styleId: 'art_hijri_grid',
  ratio: '4:5',
  pointsText:
    'الشهادتان: أشهد أن لا إله إلا الله وأن محمداً رسول الله\n' +
    'إقام الصلاة: خمس صلوات في اليوم والليلة صلة بين العبد وربه\n' +
    'إيتاء الزكاة: إخراج جزء من المال للمحتاجين تطهيراً وبركة\n' +
    'صوم رمضان: الامتناع عن الطعام والشراب من الفجر إلى المغرب\n' +
    'حج البيت: زيارة بيت الله الحرام لمن استطاع إليه سبيلاً',
  takeaway: 'بُني الإسلام على خمسة أركان عظيمة هي أساس ديننا.',
  signMode: 'gold_fb',
  imageDataUrl: '',
  promptUsed: '',
  provider: ''
};

let apFiles: UploadedFile[] = [];
let apGalleryCache: FullArtPosterRecord[] = [];

export async function initFullArtPosterStudio(): Promise<void> {
  try {
    const dr = await idbGet<{ key: string; state?: Partial<FullArtStudioState> }>('kv', FULL_ART_DRAFT_IDB_KEY);
    if (dr?.state) apState = { ...apState, ...dr.state };
    const gl = await idbGet<{ key: string; list?: FullArtPosterRecord[] }>('kv', FULL_ART_GALLERY_IDB_KEY);
    if (Array.isArray(gl?.list)) apGalleryCache = gl.list;
  } catch (_) {}
  renderFullArtStudioUI();
}

function saveFullArtDraftNow(): void {
  void idbPut('kv', { key: FULL_ART_DRAFT_IDB_KEY, state: apState, updatedAt: Date.now() }).catch(() => {});
}

export function renderFullArtStudioUI(): void {
  // 1. Sync inputs if idle
  const syncVal = (id: string, val: string) => {
    const el = $<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(id);
    if (el && document.activeElement !== el) el.value = val;
  };
  syncVal('ap-title', apState.title);
  syncVal('ap-subject', apState.subject);
  syncVal('ap-age', apState.ageGroup);
  syncVal('ap-ratio', apState.ratio);
  syncVal('ap-sign', apState.signMode);
  syncVal('ap-points', apState.pointsText);
  syncVal('ap-takeaway', apState.takeaway);

  // 2. Render 10 Full-Art Style Cards
  const grid = $('ap-styles-grid');
  if (grid) {
    grid.innerHTML = '';
    const frag = document.createDocumentFragment();
    FULL_ART_EDU_STYLES_10.forEach((st) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.artId = st.id;
      b.className = 'ap-style-card' + (apState.styleId === st.id ? ' active' : '');
      b.innerHTML =
        '<div class="ap-style-banner" style="background:linear-gradient(135deg,' + st.swatchA + ' 0%,' + st.swatchB + ' 100%);border-color:' + st.accent + ';">' +
          '<span style="font-size:1.2rem;line-height:1;">' + st.icon + '</span>' +
          '<span style="width:12px;height:12px;border-radius:50%;background:' + st.accent + ';"></span>' +
        '</div>' +
        '<div class="ap-style-name">' + esc(st.name) + '</div>' +
        '<div class="ap-style-sub">' + esc(st.subtitle) + '</div>';
      b.onclick = () => selectFullArtEduStyle(st.id);
      frag.appendChild(b);
    });
    grid.appendChild(frag);
  }

  // 3. Render Live Poster Stage (ONLY the full-art illustrated image — ZERO old HTML boxes!)
  const stage = $('ap-stage');
  if (stage) {
    if (apState.imageDataUrl) {
      stage.innerHTML =
        '<img id="ap-poster-img" class="ap-stage-img" src="' + apState.imageDataUrl + '" alt="' + esc(apState.title) + '" />';
    } else {
      const curSt = FULL_ART_EDU_STYLES_10.find((s) => s.id === apState.styleId) || FULL_ART_EDU_STYLES_10[0];
      stage.innerHTML =
        '<div class="ap-empty-hero">' +
          '<div class="ap-empty-ico">' + curSt.icon + '</div>' +
          '<div class="ap-empty-ttl">بوستر مصوّر كامل بالذكاء: ' + esc(curSt.name) + '</div>' +
          '<div class="ap-empty-sub">اكتب عنوان درسك (أو أرفق ملف PDF/صورة) واضغط <b>«✨ توليد البوستر المصوّر»</b> لتوليد تصميم فني متكامل برسوم وخط عربي واضح، أو انسخ الأمر لـ Gemini وأدرج الصورة هنا.</div>' +
        '</div>';
    }
  }

  // 4. Toggle Export/Share Actions Bar
  $('ap-ready-actions')?.classList.toggle('hidden', !apState.imageDataUrl);
  const provEl = $('ap-provider-badge');
  if (provEl) {
    provEl.textContent = apState.provider ? '✓ ' + apState.provider : 'جاهز للتوليد';
  }
}

export function selectFullArtEduStyle(styleId: string): void {
  const st = FULL_ART_EDU_STYLES_10.find((s) => s.id === styleId);
  if (!st) return;
  haptic();
  apState.styleId = st.id;
  apState.ratio = st.defaultRatio;
  saveFullArtDraftNow();
  renderFullArtStudioUI();
}

export function onFullArtFieldChange(): void {
  apState.title = ($<HTMLInputElement>('ap-title')?.value || '').trim();
  apState.subject = ($<HTMLInputElement>('ap-subject')?.value || '').trim();
  apState.ageGroup = ($<HTMLSelectElement>('ap-age')?.value || 'junior') as FullArtStudioState['ageGroup'];
  apState.ratio = ($<HTMLSelectElement>('ap-ratio')?.value || '4:5') as FullArtStudioState['ratio'];
  apState.signMode = ($<HTMLSelectElement>('ap-sign')?.value || 'gold_fb') as FullArtStudioState['signMode'];
  apState.pointsText = $<HTMLTextAreaElement>('ap-points')?.value || '';
  apState.takeaway = ($<HTMLInputElement>('ap-takeaway')?.value || '').trim();
  saveFullArtDraftNow();
}

export function setFullArtSourceFiles(files: UploadedFile[]): void {
  apFiles = files;
  const box = $('ap-files-chips');
  if (!box) return;
  box.innerHTML = '';
  apFiles.forEach((f, idx) => {
    const ch = document.createElement('span');
    ch.className = 'file-chip';
    ch.textContent = '📎 ' + f.name;
    const x = document.createElement('button');
    x.type = 'button';
    x.textContent = '×';
    x.onclick = () => {
      apFiles.splice(idx, 1);
      setFullArtSourceFiles(apFiles);
    };
    ch.appendChild(x);
    box.appendChild(ch);
  });
}

export async function extractFullArtPointsFromFiles(): Promise<void> {
  onFullArtFieldChange();
  if (!apFiles.length && !apState.title && !apState.pointsText.trim()) {
    toast('أرفق ملف PDF/صورة أو اكتب عنوان الدرس أولاً.', 'warn');
    return;
  }
  setBusy(true, '📑 جارٍ استخراج نقاط الدرس بدقة وتدقيق الحروف العربية...');
  try {
    const out = await extractPosterPointsFromSourceAI({
      title: apState.title,
      subject: apState.subject,
      ageGroup: apState.ageGroup,
      sourceText: apState.pointsText,
      files: apFiles,
      onProgress: (m) => setBusy(true, m)
    });
    apState.title = out.title;
    apState.subject = out.subject;
    apState.pointsText = out.pointsText;
    apState.takeaway = out.takeaway;
    saveFullArtDraftNow();
    renderFullArtStudioUI();
    toast('✅ تم استخراج النقاط بدقة — راجع النص ثم اضغط «✨ توليد البوستر المصوّر»!', 'ok');
  } catch (err) {
    toast((err as Error).message, 'err');
  } finally {
    setBusy(false);
  }
}

export async function generateFullArtPosterNow(): Promise<void> {
  onFullArtFieldChange();
  if (!apState.title && !apState.pointsText.trim()) {
    toast('اكتب عنوان الدرس والنقاط أولاً قبل التوليد.', 'warn');
    return;
  }
  setBusy(true, '🎨 جارٍ رسم البوستر التعليمي المصوّر بالذكاء الاصطناعي (Nano Banana Pro)...');
  try {
    const res = await generateFullArtEduPosterAI({
      title: apState.title,
      subject: apState.subject,
      ageGroup: apState.ageGroup,
      styleId: apState.styleId,
      ratio: apState.ratio,
      pointsText: apState.pointsText,
      takeaway: apState.takeaway,
      signMode: apState.signMode,
      signatureName: appState.settings.signature || 'جمال خالد قطريب',
      schoolName: appState.settings.schoolName || 'مدرسة التوحيد',
      onProgress: (m) => setBusy(true, m)
    });
    apState.imageDataUrl = res.dataUrl;
    apState.promptUsed = res.promptUsed;
    apState.provider = res.provider;
    saveFullArtDraftNow();
    renderFullArtStudioUI();
    toast('✅ تم توليد البوستر التعليمي المصوّر بنجاح!', 'ok');
  } catch (err) {
    toast((err as Error).message, 'err');
  } finally {
    setBusy(false);
  }
}

export async function copyFullArtPromptForGemini(): Promise<void> {
  onFullArtFieldChange();
  const prompt = buildFullArtEduPosterPrompt({
    title: apState.title,
    subject: apState.subject,
    ageGroup: apState.ageGroup,
    styleId: apState.styleId,
    ratio: apState.ratio,
    pointsText: apState.pointsText,
    takeaway: apState.takeaway,
    signMode: apState.signMode,
    signatureName: appState.settings.signature || 'جمال خالد قطريب',
    schoolName: appState.settings.schoolName || 'مدرسة التوحيد'
  });
  try {
    await navigator.clipboard.writeText(prompt);
    toast('📋 تم نسخ الأمر الاحترافي — الصقه في تطبيق Gemini ثم أدرج الصورة هنا!', 'ok');
  } catch (_) {
    const ta = document.createElement('textarea');
    ta.value = prompt;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    toast('📋 تم نسخ الأمر الاحترافي لـ Gemini!', 'ok');
  }
}

export async function importFullArtPosterFromPhone(input: HTMLInputElement): Promise<void> {
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result || ''));
    fr.onerror = () => reject(new Error('تعذّرت قراءة الصورة.'));
    fr.readAsDataURL(file);
  });
  apState.imageDataUrl = dataUrl;
  apState.provider = 'صورة مخصّصة من الهاتف';
  saveFullArtDraftNow();
  renderFullArtStudioUI();
  toast('✅ تم إدراج البوستر المصوّر بنجاح — جاهز للمشاركة والحفظ!', 'ok');
}

export async function shareFullArtPosterPng(): Promise<void> {
  if (!apState.imageDataUrl) { toast('ولّد أو أدرج بوستراً أولاً.', 'warn'); return; }
  const b64 = apState.imageDataUrl.split(',')[1] || '';
  const mime = apState.imageDataUrl.startsWith('data:image/jpeg') ? 'image/jpeg' : 'image/png';
  const ext = mime === 'image/jpeg' ? '.jpg' : '.png';
  await shareBase64File('Tawhid_Poster_' + Date.now() + ext, b64, mime, apState.title || 'بوستر تعليمي', apState.title || 'بوستر تعليمي — مدرسة التوحيد');
}

export function downloadFullArtPosterPng(): void {
  if (!apState.imageDataUrl) { toast('ولّد أو أدرج بوستراً أولاً.', 'warn'); return; }
  const mime = apState.imageDataUrl.startsWith('data:image/jpeg') ? 'image/jpeg' : 'image/png';
  const ext = mime === 'image/jpeg' ? '.jpg' : '.png';
  triggerBlobDownload(new Blob([dataUrlToUint8(apState.imageDataUrl) as BlobPart], { type: mime }), 'Tawhid_Poster_' + Date.now() + ext);
  toast('💾 تم حفظ البوستر المصوّر بأعلى جودة!', 'ok');
}

export async function saveFullArtPosterToGallery(): Promise<void> {
  if (!apState.imageDataUrl) { toast('ولّد أو أدرج بوستراً أولاً لحفظه.', 'warn'); return; }
  const rec: FullArtPosterRecord = {
    id: 'AP_' + Date.now().toString(36),
    title: apState.title || 'بوستر تعليمي',
    subject: apState.subject || 'عام',
    ageGroup: apState.ageGroup,
    styleId: apState.styleId,
    ratio: apState.ratio,
    pointsText: apState.pointsText,
    takeaway: apState.takeaway,
    signMode: apState.signMode,
    imageDataUrl: apState.imageDataUrl,
    promptUsed: apState.promptUsed,
    provider: apState.provider,
    createdAtIso: new Date().toISOString()
  };
  apGalleryCache = [rec, ...apGalleryCache].slice(0, 24);
  await idbPut('kv', { key: FULL_ART_GALLERY_IDB_KEY, list: apGalleryCache, updatedAt: Date.now() }).catch(() => {});
  toast('⭐ تم حفظ البوستر في معرض بوستراتك!', 'ok');
}

export async function openFullArtGalleryModal(): Promise<void> {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  try {
    const gl = await idbGet<{ key: string; list?: FullArtPosterRecord[] }>('kv', FULL_ART_GALLERY_IDB_KEY);
    if (Array.isArray(gl?.list)) apGalleryCache = gl.list;
  } catch (_) {}
  t.textContent = '🗂️ معرض البوسترات المصوّرة (' + apGalleryCache.length + ')';
  b.innerHTML = '';
  if (!apGalleryCache.length) {
    b.innerHTML = '<div class="empty">لا توجد بوسترات محفوظة بعد — ولّد بوسترك الأول واضغط «⭐ حفظ بالمعرض».</div>';
  } else {
    const g = document.createElement('div');
    g.className = 'ap-gal-grid';
    apGalleryCache.forEach((rec) => {
      const it = document.createElement('div');
      it.className = 'ap-gal-item';
      it.innerHTML = '<img src="' + rec.imageDataUrl + '" alt="' + esc(rec.title) + '"/><div class="ap-gal-meta">' + esc(rec.title) + '</div>';
      it.onclick = () => {
        apState = { ...apState, ...rec };
        saveFullArtDraftNow();
        renderFullArtStudioUI();
        $('modal-sheet')?.classList.add('hidden');
        toast('تم تحميل البوستر من المعرض.', 'ok');
      };
      g.appendChild(it);
    });
    b.appendChild(g);
  }
  $('modal-sheet')?.classList.remove('hidden');
}

export function getFullArtQuizPayload() {
  onFullArtFieldChange();
  const lines = apState.pointsText.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
  const items = lines.map((ln) => {
    const parts = ln.split(/[:：—]/);
    return parts.length > 1
      ? { title: parts[0].trim(), text: parts.slice(1).join(' — ').trim() }
      : { title: ln, text: ln };
  });
  const tmpDeck: EduCardDeck = {
    ...activeDeck,
    title: apState.title || 'اختبار من البوستر التعليمي',
    subject: apState.subject || 'عام',
    slides: [{ badge: apState.subject, heading: apState.title, subtitle: '', items, takeaway: apState.takeaway }]
  };
  return {
    title: tmpDeck.title,
    subject: tmpDeck.subject,
    questions: convertEduDeckToExamQuestions(tmpDeck)
  };
}
