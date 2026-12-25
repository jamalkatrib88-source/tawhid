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
  computeSafeAwardGrade,
  createDefaultStudioLayers,
  DEFAULT_STUDIO_GRADE_THRESHOLDS,
  ENTERPRISE_TEMPLATES_50,
  FULL_ART_EDU_STYLES_10,
  getEnterpriseTemplateById,
  LOCAL_ENCOURAGEMENT_LIBRARY,
  pickLocalEncouragementPhrase,
  STUDIO_COLOR_PALETTES_12,
  STUDIO_SIZES_10,
  TEMPLATE_GROUPS_7,
  type EnterpriseTemplate50,
  type FlashcardKindId,
  type FullArtPosterRecord,
  type StudioCardMode,
  type StudioColorMood,
  type StudioImageFit,
  type StudioImageMode,
  type StudioLayerKey,
  type StudioOrientation,
  type StudioProjectDoc,
  type StudioSizeId,
  type TemplateGroupId,
  type TemplateMotifAsset,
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
import {
  buildEduCardHtml,
  buildEnterprisePrintSheetHtml,
  buildEnterpriseThumbHtml,
  captureEduCardToDataUrl,
  captureEnterpriseStudioCard,
  mountEnterpriseStudioCard,
  mountLiveEduCard,
  renderEnterpriseStudioCardHtml
} from './card-renderer';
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
  const grid = document.getElementById('ap-styles-grid');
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
  const stage = document.getElementById('ap-stage');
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
  document.getElementById('ap-ready-actions')?.classList.toggle('hidden', !apState.imageDataUrl);
  const provEl = document.getElementById('ap-provider-badge');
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
  apState.title = ((document.getElementById('ap-title') as HTMLInputElement | null)?.value || '').trim();
  apState.subject = ((document.getElementById('ap-subject') as HTMLInputElement | null)?.value || '').trim();
  apState.ageGroup = ((document.getElementById('ap-age') as HTMLSelectElement | null)?.value || 'junior') as FullArtStudioState['ageGroup'];
  apState.ratio = ((document.getElementById('ap-ratio') as HTMLSelectElement | null)?.value || '4:5') as FullArtStudioState['ratio'];
  apState.signMode = ((document.getElementById('ap-sign') as HTMLSelectElement | null)?.value || 'gold_fb') as FullArtStudioState['signMode'];
  apState.pointsText = (document.getElementById('ap-points') as HTMLTextAreaElement | null)?.value || '';
  apState.takeaway = ((document.getElementById('ap-takeaway') as HTMLInputElement | null)?.value || '').trim();
  saveFullArtDraftNow();
}

export function setFullArtSourceFiles(files: UploadedFile[]): void {
  apFiles = files;
  const box = document.getElementById('ap-files-chips');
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

// ==================== v93.0 EDU CREATIVE STUDIO — COMPLETE ENTERPRISE CONTROLLER (0 GEMINI DEPENDENCY FOR DESIGN) ====================
const ES_DRAFT_IDB_KEY = 'edu_studio_v93_draft';
const ES_PROJECTS_IDB_KEY = 'edu_studio_v93_projects';
const ES_FAVS_IDB_KEY = 'edu_studio_v93_favs';
const ES_RECENT_IDB_KEY = 'edu_studio_v93_recent';

let esDoc: StudioProjectDoc = createDefaultEnterpriseDoc();
let esUndoStack: string[] = [];
let esRedoStack: string[] = [];
let esActiveTab: 'templates' | 'content' | 'image' | 'editor' | 'export' = 'templates';
let esUiMode: 'simple' | 'advanced' = 'simple';

// Gallery Filters
let esFilterGroup: TemplateGroupId | 'all' = 'all';
let esFilterMood: StudioColorMood | 'all' = 'all';
let esFilterOrient: StudioOrientation | 'all' = 'all';
let esFilterMode: 'all' | 'award' | 'flashcard' = 'all';
let esSortBy: 'all' | 'favorites' | 'recent' = 'all';
let esSearchQ = '';

// Persisted Favorites, Recents & Saved Projects
let esFavTemplateIds: string[] = ['tpl_01', 'tpl_02', 'tpl_09', 'tpl_17', 'tpl_43'];
let esRecentTemplateIds: string[] = ['tpl_01'];
let esSavedProjects: StudioProjectDoc[] = [];
let esSelectedLayer: StudioLayerKey = 'primary_name';
let esBatchStudents: Array<{ name: string; score: number; maxScore: number; subject: string; gradeClass: string }> = [];

export function createDefaultEnterpriseDoc(): StudioProjectDoc {
  return {
    id: 'ES_' + Date.now().toString(36),
    name: 'مشروع استوديو التوحيد',
    mode: 'award',
    templateId: 'tpl_01',
    sizeId: 'digital_4_5',
    customWidth: 1080,
    customHeight: 1350,
    showBleed: false,
    showSafeGuides: false,
    fontTitle: 'Amiri',
    fontBody: 'Cairo',
    fontScale: 1,
    paletteId: '',
    customColors: undefined,
    motifOverride: undefined,
    showOrnaments: true,
    showFrame: true,
    layers: createDefaultStudioLayers(),
    image: {
      dataUrl: '',
      fileName: '',
      mode: 'pinned',
      fit: 'cover',
      zoom: 1,
      panX: 0,
      panY: 0,
      pinnedVisible: true
    },
    award: {
      title: 'شهادة تفوّق وتكريم',
      subtitle: 'تُمنح بكل فخر واعتزاز للطالب المتميّز:',
      studentName: 'خالد جمال قطريب',
      schoolName: 'مدرسة التوحيد',
      teacherName: 'جمال خالد قطريب',
      gradeClass: 'الصف السادس',
      subject: 'التربية الإسلامية',
      score: 19,
      maxScore: 20,
      customGradeLabel: '',
      encouragement: '',
      dateStr: new Date().toISOString().slice(0, 10),
      hideNumericScore: false,
      showSignature: true
    },
    flashcard: {
      kind: 'qa',
      title: 'مراجعة سريعة في العقيدة',
      question: 'ما هي أركان الإسلام الخمسة بالترتيب؟',
      answer: 'الشهادتان، إقام الصلاة، إيتاء الزكاة، صوم رمضان، وحج بيت الله الحرام لمن استطاع إليه سبيلاً.',
      explanation: 'بُني الإسلام على هذه الأركان الخمسة العظيمة التي تُقيم دين المسلم.',
      hint: 'تبدأ بالشهادتين وتنتهي بالحج.',
      options: ['الشهادتان والصلاة والزكاة والصوم والحج', 'الإيمان بالملائكة والكتب', 'بر الوالدين والصدق', 'طلب العلم والأخلاق'],
      correctIndex: 0,
      terms: 'أركان الإسلام',
      source: 'كتاب التربية الإسلامية',
      subject: 'التربية الإسلامية',
      unit: 'الوحدة الأولى',
      pageNumber: '14',
      displayMode: 'single',
      flipped: false,
      showHint: false
    },
    gradeThresholds: JSON.parse(JSON.stringify(DEFAULT_STUDIO_GRADE_THRESHOLDS)),
    updatedAtIso: new Date().toISOString()
  };
}

function esPushUndo(): void {
  try {
    esUndoStack.push(JSON.stringify(esDoc));
    if (esUndoStack.length > 30) esUndoStack.shift();
    esRedoStack = [];
  } catch (_) {}
}

let esDraftTimer: ReturnType<typeof setTimeout> | null = null;
function esScheduleDraftSave(): void {
  esDoc.updatedAtIso = new Date().toISOString();
  if (esDraftTimer) clearTimeout(esDraftTimer);
  esDraftTimer = setTimeout(() => {
    void idbPut('kv', { key: ES_DRAFT_IDB_KEY, doc: esDoc, updatedAt: Date.now() }).catch(() => {});
  }, 450);
}

export async function initEnterpriseStudio(): Promise<void> {
  try {
    const dr = await idbGet<{ key: string; doc?: StudioProjectDoc }>('kv', ES_DRAFT_IDB_KEY);
    if (dr?.doc && dr.doc.templateId) {
      esDoc = { ...createDefaultEnterpriseDoc(), ...dr.doc };
      if (!Array.isArray(esDoc.layers) || !esDoc.layers.length) esDoc.layers = createDefaultStudioLayers();
      if (!Array.isArray(esDoc.gradeThresholds) || !esDoc.gradeThresholds.length) {
        esDoc.gradeThresholds = JSON.parse(JSON.stringify(DEFAULT_STUDIO_GRADE_THRESHOLDS));
      }
    }
    const pr = await idbGet<{ key: string; list?: StudioProjectDoc[] }>('kv', ES_PROJECTS_IDB_KEY);
    if (Array.isArray(pr?.list)) esSavedProjects = pr.list;
    const fv = await idbGet<{ key: string; list?: string[] }>('kv', ES_FAVS_IDB_KEY);
    if (Array.isArray(fv?.list)) esFavTemplateIds = fv.list;
    const rc = await idbGet<{ key: string; list?: string[] }>('kv', ES_RECENT_IDB_KEY);
    if (Array.isArray(rc?.list)) esRecentTemplateIds = rc.list;
  } catch (_) {}

  // Default school/teacher from app settings if blank
  if (!esDoc.award.schoolName) esDoc.award.schoolName = appState.settings.schoolName || 'مدرسة التوحيد';
  if (!esDoc.award.teacherName) esDoc.award.teacherName = appState.settings.signature || 'جمال خالد قطريب';
  renderEnterpriseStudioUI();
}

export function loadStudentIntoEnterpriseStudio(r: {
  studentName?: string;
  examTitle?: string;
  score?: number;
  totalPoints?: number;
  subject?: string;
  grade?: string;
}): void {
  esPushUndo();
  esDoc.mode = 'award';
  esDoc.award.studentName = String(r.studentName || esDoc.award.studentName).trim();
  esDoc.award.title = 'شهادة تفوّق وتكريم';
  esDoc.award.subject = String(r.subject || r.examTitle || esDoc.award.subject).trim();
  esDoc.award.gradeClass = String(r.grade || esDoc.award.gradeClass).trim();
  esDoc.award.score = Number.isFinite(Number(r.score)) ? Number(r.score) : esDoc.award.score;
  esDoc.award.maxScore = Number(r.totalPoints) > 0 ? Number(r.totalPoints) : esDoc.award.maxScore;
  esDoc.award.encouragement = '';
  esDoc.award.schoolName = appState.settings.schoolName || esDoc.award.schoolName;
  esDoc.award.teacherName = appState.settings.signature || esDoc.award.teacherName;
  esScheduleDraftSave();
  renderEnterpriseStudioUI();
}

export function renderEnterpriseStudioUI(): void {
  // 1. Mount Live Deterministic Card & Inspect Contrast / Grade / Overflow Warnings
  const status = mountEnterpriseStudioCard(esDoc, 'es-stage-host');
  const warnBox = $('es-live-warnings');
  if (warnBox) {
    const msgs = [
      status.contrastWarn,
      ...status.gradeWarnings,
      status.overflowed ? '⚠️ النص طويل مقارنة بمساحة البطاقة — تم تقليص الخط تلقائياً؛ اختصر النص أو اختر مقاساً أكبر.' : ''
    ].filter(Boolean);
    if (msgs.length) {
      warnBox.innerHTML = msgs.map((m) => '<div>' + esc(m) + '</div>').join('');
      warnBox.classList.remove('hidden');
    } else {
      warnBox.classList.add('hidden');
      warnBox.innerHTML = '';
    }
  }

  // 2. Sync Sticky Original Image Preview Bar!
  const stickyBar = $('es-sticky-img-bar');
  if (stickyBar) {
    const showSticky = Boolean(esDoc.image.dataUrl && esDoc.image.pinnedVisible);
    stickyBar.classList.toggle('hidden', !showSticky);
    const thumb = $<HTMLImageElement>('es-sticky-thumb');
    if (thumb && esDoc.image.dataUrl) thumb.src = esDoc.image.dataUrl;
    const nm = $('es-sticky-name');
    if (nm) nm.textContent = esDoc.image.fileName || 'الصورة الأصلية المثبّتة';
    const mdLbl = $('es-sticky-mode-lbl');
    const modeAr: Record<StudioImageMode, string> = {
      pinned: 'مثبّتة للمقارنة فقط',
      inside: 'داخل البطاقة',
      background: 'خلفية للبطاقة',
      reference: 'صورة مرجعية تعليمية'
    };
    if (mdLbl) mdLbl.textContent = 'الوضع: ' + modeAr[esDoc.image.mode];
  }

  // 3. Sync Top Mode Switch & Tabs & Simple/Advanced toggle
  $('es-mode-award')?.classList.toggle('active', esDoc.mode === 'award');
  $('es-mode-flashcard')?.classList.toggle('active', esDoc.mode === 'flashcard');
  $('es-award-fields')?.classList.toggle('hidden', esDoc.mode !== 'award');
  $('es-flash-fields')?.classList.toggle('hidden', esDoc.mode !== 'flashcard');
  $('es-flip-bar')?.classList.toggle('hidden', esDoc.mode !== 'flashcard');

  (['templates', 'content', 'image', 'editor', 'export'] as const).forEach((t) => {
    $('es-nav-' + t)?.classList.toggle('active', esActiveTab === t);
    $('es-pane-' + t)?.classList.toggle('hidden', esActiveTab !== t);
  });

  const advBtn = $('es-btn-adv-mode');
  if (advBtn) advBtn.textContent = esUiMode === 'advanced' ? 'وضع متقدم ✓' : 'وضع بسيط';
  document.querySelectorAll<HTMLElement>('.es-adv-only').forEach((el) => {
    el.classList.toggle('hidden', esUiMode !== 'advanced');
  });

  // 4. Sync Form Inputs (idle-safe so cursor never jumps!)
  const syncV = (id: string, v: string) => {
    const el = $<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(id);
    if (el && document.activeElement !== el) el.value = v;
  };
  const syncC = (id: string, v: boolean) => {
    const el = $<HTMLInputElement>(id);
    if (el) el.checked = v;
  };

  syncV('es-proj-name', esDoc.name);
  syncV('es-size-sel', esDoc.sizeId);
  syncV('es-custom-w', String(esDoc.customWidth));
  syncV('es-custom-h', String(esDoc.customHeight));
  $('es-custom-size-row')?.classList.toggle('hidden', esDoc.sizeId !== 'custom');
  syncV('es-font-title', esDoc.fontTitle);
  syncV('es-font-body', esDoc.fontBody);
  syncV('es-font-scale', String(esDoc.fontScale));
  const fsLbl = $('es-font-scale-lbl'); if (fsLbl) fsLbl.textContent = Math.round(esDoc.fontScale * 100) + '%';
  syncC('es-chk-orn', esDoc.showOrnaments);
  syncC('es-chk-frame', esDoc.showFrame);
  syncC('es-chk-bleed', esDoc.showBleed);
  syncC('es-chk-guides', esDoc.showSafeGuides);

  // Award fields
  syncV('es-aw-title', esDoc.award.title);
  syncV('es-aw-sub', esDoc.award.subtitle);
  syncV('es-aw-student', esDoc.award.studentName);
  syncV('es-aw-school', esDoc.award.schoolName);
  syncV('es-aw-teacher', esDoc.award.teacherName);
  syncV('es-aw-class', esDoc.award.gradeClass);
  syncV('es-aw-subject', esDoc.award.subject);
  syncV('es-aw-score', String(esDoc.award.score));
  syncV('es-aw-max', String(esDoc.award.maxScore));
  syncV('es-aw-grade-custom', esDoc.award.customGradeLabel);
  syncV('es-aw-praise', esDoc.award.encouragement);
  syncV('es-aw-date', esDoc.award.dateStr);
  syncC('es-aw-hide-num', esDoc.award.hideNumericScore);
  syncC('es-aw-show-sig', esDoc.award.showSignature);
  const calc = computeSafeAwardGrade(esDoc.award.score, esDoc.award.maxScore, esDoc.gradeThresholds);
  const pctBadge = $('es-aw-pct-badge');
  if (pctBadge) pctBadge.textContent = calc.percentage + '% • ' + (esDoc.award.customGradeLabel || calc.gradeLabel);

  // Flashcard fields
  syncV('es-fc-kind', esDoc.flashcard.kind);
  syncV('es-fc-display', esDoc.flashcard.displayMode);
  syncV('es-fc-title', esDoc.flashcard.title);
  syncV('es-fc-q', esDoc.flashcard.question);
  syncV('es-fc-a', esDoc.flashcard.answer);
  syncV('es-fc-exp', esDoc.flashcard.explanation);
  syncV('es-fc-hint', esDoc.flashcard.hint);
  syncV('es-fc-subj', esDoc.flashcard.subject);
  syncV('es-fc-unit', esDoc.flashcard.unit);
  syncV('es-fc-source', esDoc.flashcard.source);
  syncV('es-fc-page', esDoc.flashcard.pageNumber);
  syncV('es-fc-opts', (esDoc.flashcard.options || []).join('\n'));
  syncV('es-fc-cidx', String(esDoc.flashcard.correctIndex || 0));

  // Image controls
  syncV('es-img-mode', esDoc.image.mode);
  syncV('es-img-fit', esDoc.image.fit);
  syncV('es-img-zoom', String(esDoc.image.zoom));
  syncV('es-img-panx', String(esDoc.image.panX));
  syncV('es-img-pany', String(esDoc.image.panY));

  // 5. Render Active Panel Sub-Views
  if (esActiveTab === 'templates') renderEnterpriseTemplateGallery();
  if (esActiveTab === 'editor') renderEnterpriseLayerAndPaletteEditor();
}

export function setEnterpriseStudioMode(mode: StudioCardMode): void {
  haptic();
  esPushUndo();
  esDoc.mode = mode;
  // Suggest a matching template only if current template doesn't support this mode
  const curTpl = getEnterpriseTemplateById(esDoc.templateId);
  if (mode === 'flashcard' && curTpl.cardMode === 'award') {
    esDoc.templateId = 'tpl_43';
    esDoc.sizeId = 'flash_std';
  } else if (mode === 'award' && curTpl.cardMode === 'flashcard') {
    esDoc.templateId = 'tpl_01';
    esDoc.sizeId = 'digital_4_5';
  }
  esScheduleDraftSave();
  renderEnterpriseStudioUI();
}

export function setEnterpriseStudioTab(tab: 'templates' | 'content' | 'image' | 'editor' | 'export'): void {
  haptic();
  esActiveTab = tab;
  renderEnterpriseStudioUI();
}

export function toggleEnterpriseUiComplexity(): void {
  haptic();
  esUiMode = esUiMode === 'simple' ? 'advanced' : 'simple';
  renderEnterpriseStudioUI();
  toast(esUiMode === 'advanced' ? '🎛️ تم فتح الوضع المتقدم (الطبقات، الألوان المخصّصة، الهوامش، Bleed).' : '✨ تم التبديل للوضع البسيط الهادئ.', 'info');
}

export function undoEnterpriseStudio(): void {
  const prev = esUndoStack.pop();
  if (!prev) { toast('لا توجد خطوة سابقة للتراجع.', 'info'); return; }
  haptic();
  esRedoStack.push(JSON.stringify(esDoc));
  esDoc = JSON.parse(prev) as StudioProjectDoc;
  esScheduleDraftSave();
  renderEnterpriseStudioUI();
  toast('↩ تم التراجع.', 'ok');
}

export function redoEnterpriseStudio(): void {
  const next = esRedoStack.pop();
  if (!next) { toast('لا توجد خطوة لإعادتها.', 'info'); return; }
  haptic();
  esUndoStack.push(JSON.stringify(esDoc));
  esDoc = JSON.parse(next) as StudioProjectDoc;
  esScheduleDraftSave();
  renderEnterpriseStudioUI();
  toast('↪ تمت الإعادة.', 'ok');
}

export function resetEnterpriseDesignOnly(): void {
  esPushUndo();
  const tpl = getEnterpriseTemplateById(esDoc.templateId);
  esDoc.fontTitle = tpl.fontTitle;
  esDoc.fontBody = tpl.fontBody;
  esDoc.fontScale = 1;
  esDoc.paletteId = '';
  esDoc.customColors = undefined;
  esDoc.motifOverride = undefined;
  esDoc.showOrnaments = true;
  esDoc.showFrame = true;
  esDoc.layers = createDefaultStudioLayers();
  esScheduleDraftSave();
  renderEnterpriseStudioUI();
  toast('↩ تمت إعادة التصميم للافتراضي مع الحفاظ على بيانات الطالب والصورة الأصلية!', 'ok');
}

// ==================== 50-TEMPLATE GALLERY (SEARCH, 7 GROUPS, FILTERS, FAVORITES, RECENTS, LARGER PREVIEW) ====================
export function filterEnterpriseTemplates(kind: 'group' | 'mood' | 'orient' | 'mode' | 'sort' | 'search', val: string): void {
  if (kind === 'group') esFilterGroup = (val as TemplateGroupId | 'all') || 'all';
  else if (kind === 'mood') esFilterMood = (val as StudioColorMood | 'all') || 'all';
  else if (kind === 'orient') esFilterOrient = (val as StudioOrientation | 'all') || 'all';
  else if (kind === 'mode') esFilterMode = (val as 'all' | 'award' | 'flashcard') || 'all';
  else if (kind === 'sort') esSortBy = (val as 'all' | 'favorites' | 'recent') || 'all';
  else if (kind === 'search') esSearchQ = String(val || '').trim().toLowerCase();
  renderEnterpriseTemplateGallery();
}

export function toggleEnterpriseTemplateFav(tplId: string): void {
  haptic();
  if (esFavTemplateIds.includes(tplId)) {
    esFavTemplateIds = esFavTemplateIds.filter((x) => x !== tplId);
  } else {
    esFavTemplateIds = [tplId, ...esFavTemplateIds].slice(0, 30);
  }
  void idbPut('kv', { key: ES_FAVS_IDB_KEY, list: esFavTemplateIds, updatedAt: Date.now() }).catch(() => {});
  renderEnterpriseTemplateGallery();
}

export function applyEnterpriseTemplate(tplId: string): void {
  const tpl = getEnterpriseTemplateById(tplId);
  haptic();
  esPushUndo();
  esDoc.templateId = tpl.id;
  esDoc.fontTitle = tpl.fontTitle;
  esDoc.fontBody = tpl.fontBody;
  esDoc.paletteId = '';
  esDoc.customColors = undefined;
  esDoc.motifOverride = undefined;
  // NEVER lose student data, flashcard content, or uploaded image!
  esRecentTemplateIds = [tpl.id, ...esRecentTemplateIds.filter((x) => x !== tpl.id)].slice(0, 12);
  void idbPut('kv', { key: ES_RECENT_IDB_KEY, list: esRecentTemplateIds, updatedAt: Date.now() }).catch(() => {});
  esScheduleDraftSave();
  renderEnterpriseStudioUI();
  toast('✅ تم تطبيق قالب «' + tpl.name + '» مع الحفاظ على كامل بياناتك وصورتك!', 'ok');
}

export function openEnterpriseTemplateZoomPreview(tplId: string): void {
  const tpl = getEnterpriseTemplateById(tplId);
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  const previewDoc: StudioProjectDoc = {
    ...esDoc,
    templateId: tpl.id,
    fontTitle: tpl.fontTitle,
    fontBody: tpl.fontBody,
    customColors: undefined,
    motifOverride: undefined
  };
  const { html, W, H } = renderEnterpriseStudioCardHtml(previewDoc, false);
  const sc = Math.min(340 / W, 420 / H);
  t.textContent = '👁️ معاينة القالب: ' + tpl.name;
  b.innerHTML =
    '<div style="display:flex;justify-content:center;margin-bottom:10px;">' +
      '<div style="width:' + Math.round(W * sc) + 'px;height:' + Math.round(H * sc) + 'px;overflow:hidden;border-radius:16px;border:1.5px solid var(--border);position:relative;">' +
        '<div style="width:' + W + 'px;height:' + H + 'px;transform:scale(' + sc.toFixed(5) + ');transform-origin:top right;position:relative;">' + html + '</div>' +
      '</div>' +
    '</div>' +
    '<div class="muted" style="font-size:0.74rem;text-align:center;margin-bottom:10px;">الفئة: ' + esc(TEMPLATE_GROUPS_7.find((g) => g.id === tpl.group)?.name || tpl.group) + ' • الخط: ' + esc(tpl.fontTitle) + ' • المعرّف: ' + esc(tpl.id) + '</div>';
  const row = document.createElement('div');
  row.className = 'grid-2';
  const bApply = document.createElement('button');
  bApply.type = 'button';
  bApply.className = 'btn btn-primary btn-sm';
  bApply.textContent = '✓ تطبيق هذا القالب الآن';
  bApply.onclick = () => {
    $('modal-sheet')?.classList.add('hidden');
    applyEnterpriseTemplate(tpl.id);
  };
  const bClose = document.createElement('button');
  bClose.type = 'button';
  bClose.className = 'btn btn-outline btn-sm';
  bClose.textContent = 'إغلاق';
  bClose.onclick = () => $('modal-sheet')?.classList.add('hidden');
  row.append(bApply, bClose);
  b.appendChild(row);
  $('modal-sheet')?.classList.remove('hidden');
}

export function renderEnterpriseTemplateGallery(): void {
  const grpStrip = $('es-tpl-groups');
  if (grpStrip) {
    grpStrip.innerHTML = '';
    const allB = document.createElement('button');
    allB.type = 'button';
    allB.className = 'cs-cat-pill' + (esFilterGroup === 'all' ? ' active' : '');
    allB.textContent = 'الكل (50)';
    allB.onclick = () => filterEnterpriseTemplates('group', 'all');
    grpStrip.appendChild(allB);

    TEMPLATE_GROUPS_7.forEach((g) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cs-cat-pill' + (esFilterGroup === g.id ? ' active' : '');
      b.textContent = g.icon + ' ' + g.name + ' (' + g.count + ')';
      b.onclick = () => filterEnterpriseTemplates('group', g.id);
      grpStrip.appendChild(b);
    });
  }

  let list: EnterpriseTemplate50[] = ENTERPRISE_TEMPLATES_50.filter((tpl) => {
    if (esFilterGroup !== 'all' && tpl.group !== esFilterGroup) return false;
    if (esFilterMood !== 'all' && tpl.colorMood !== esFilterMood) return false;
    if (esFilterOrient !== 'all' && tpl.orientation !== esFilterOrient) return false;
    if (esFilterMode !== 'all' && tpl.cardMode !== 'both' && tpl.cardMode !== esFilterMode) return false;
    if (esSortBy === 'favorites' && !esFavTemplateIds.includes(tpl.id)) return false;
    if (esSortBy === 'recent' && !esRecentTemplateIds.includes(tpl.id)) return false;
    if (esSearchQ) {
      const hay = (tpl.name + ' ' + tpl.slug + ' ' + tpl.keywords.join(' ')).toLowerCase();
      if (!hay.includes(esSearchQ)) return false;
    }
    return true;
  });

  if (esSortBy === 'recent') {
    list = list.slice().sort((a, b) => esRecentTemplateIds.indexOf(a.id) - esRecentTemplateIds.indexOf(b.id));
  }

  const cntEl = $('es-tpl-count');
  if (cntEl) cntEl.textContent = list.length + ' / 50 قالب';

  const grid = $('es-tpl-grid');
  if (!grid) return;
  grid.innerHTML = '';
  if (!list.length) {
    grid.innerHTML = '<div class="empty" style="grid-column:1/-1;">لا توجد قوالب مطابقة للتصفية الحالية — جرّب «الكل (50)».</div>';
    return;
  }

  const frag = document.createDocumentFragment();
  list.forEach((tpl) => {
    const isAct = esDoc.templateId === tpl.id;
    const isFav = esFavTemplateIds.includes(tpl.id);
    const card = document.createElement('div');
    card.className = 'es-tpl-card' + (isAct ? ' active' : '');
    card.dataset.tplId = tpl.id;
    card.innerHTML =
      buildEnterpriseThumbHtml(tpl) +
      '<div class="es-tpl-meta"><div class="es-tpl-name">' + esc(tpl.name) + '</div></div>';

    const acts = document.createElement('div');
    acts.className = 'es-tpl-acts';

    const bApply = document.createElement('button');
    bApply.type = 'button';
    bApply.className = 'es-mini-btn';
    bApply.style.cssText = isAct ? 'background:var(--primary);color:#fff;border-color:transparent;' : '';
    bApply.textContent = isAct ? 'مطبّق ✓' : 'تطبيق';
    bApply.onclick = (e) => { e.stopPropagation(); applyEnterpriseTemplate(tpl.id); };

    const bPrev = document.createElement('button');
    bPrev.type = 'button';
    bPrev.className = 'es-mini-btn';
    bPrev.textContent = '👁️';
    bPrev.title = 'معاينة بحجم أكبر';
    bPrev.onclick = (e) => { e.stopPropagation(); openEnterpriseTemplateZoomPreview(tpl.id); };

    const bFav = document.createElement('button');
    bFav.type = 'button';
    bFav.className = 'es-mini-btn';
    bFav.textContent = isFav ? '★' : '☆';
    bFav.title = 'المفضلة';
    bFav.onclick = (e) => { e.stopPropagation(); toggleEnterpriseTemplateFav(tpl.id); };

    acts.append(bApply, bPrev, bFav);
    card.appendChild(acts);
    card.onclick = () => applyEnterpriseTemplate(tpl.id);
    frag.appendChild(card);
  });
  grid.appendChild(frag);
}

// ==================== CONTENT, IMAGE, & LAYER VISUAL EDITOR HANDLERS ====================
export function onEnterpriseContentInput(): void {
  const gv = (id: string) => $<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(id)?.value ?? '';
  const gc = (id: string) => Boolean($<HTMLInputElement>(id)?.checked);

  esDoc.name = gv('es-proj-name').trim() || 'مشروع استوديو التوحيد';
  if (esDoc.mode === 'award') {
    esDoc.award.title = gv('es-aw-title');
    esDoc.award.subtitle = gv('es-aw-sub');
    esDoc.award.studentName = gv('es-aw-student');
    esDoc.award.schoolName = gv('es-aw-school');
    esDoc.award.teacherName = gv('es-aw-teacher');
    esDoc.award.gradeClass = gv('es-aw-class');
    esDoc.award.subject = gv('es-aw-subject');
    esDoc.award.score = Number(gv('es-aw-score'));
    esDoc.award.maxScore = Number(gv('es-aw-max'));
    esDoc.award.customGradeLabel = gv('es-aw-grade-custom');
    esDoc.award.encouragement = gv('es-aw-praise');
    esDoc.award.dateStr = gv('es-aw-date');
    esDoc.award.hideNumericScore = gc('es-aw-hide-num');
    esDoc.award.showSignature = gc('es-aw-show-sig');
  } else {
    esDoc.flashcard.kind = (gv('es-fc-kind') || 'qa') as FlashcardKindId;
    esDoc.flashcard.displayMode = (gv('es-fc-display') as 'single' | 'two_sided' | 'quiz') || 'single';
    esDoc.flashcard.title = gv('es-fc-title');
    esDoc.flashcard.question = gv('es-fc-q');
    esDoc.flashcard.answer = gv('es-fc-a');
    esDoc.flashcard.explanation = gv('es-fc-exp');
    esDoc.flashcard.hint = gv('es-fc-hint');
    esDoc.flashcard.subject = gv('es-fc-subj');
    esDoc.flashcard.unit = gv('es-fc-unit');
    esDoc.flashcard.source = gv('es-fc-source');
    esDoc.flashcard.pageNumber = gv('es-fc-page');
    esDoc.flashcard.options = gv('es-fc-opts').split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, 4);
    esDoc.flashcard.correctIndex = Math.max(0, Math.min(3, Number(gv('es-fc-cidx')) || 0));
  }
  esScheduleDraftSave();
  renderEnterpriseStudioUI();
}

export function pickEnterpriseLocalPraise(tierVal: string): void {
  const tier = (tierVal || computeSafeAwardGrade(esDoc.award.score, esDoc.award.maxScore, esDoc.gradeThresholds).tier) as keyof typeof LOCAL_ENCOURAGEMENT_LIBRARY;
  const pool = LOCAL_ENCOURAGEMENT_LIBRARY[tier] || LOCAL_ENCOURAGEMENT_LIBRARY.top;
  const curIdx = pool.indexOf(esDoc.award.encouragement);
  esPushUndo();
  esDoc.award.encouragement = pool[(curIdx + 1) % pool.length];
  esScheduleDraftSave();
  renderEnterpriseStudioUI();
}

export function toggleEnterpriseFlashcardFlip(): void {
  haptic();
  esDoc.flashcard.flipped = !esDoc.flashcard.flipped;
  renderEnterpriseStudioUI();
}

export function toggleEnterpriseFlashcardHint(): void {
  haptic();
  esDoc.flashcard.showHint = !esDoc.flashcard.showHint;
  renderEnterpriseStudioUI();
}

export async function onEnterpriseImageUpload(input: HTMLInputElement): Promise<void> {
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (!/^image\/(png|jpeg|webp|gif)$/i.test(file.type || '')) {
    toast('❌ صيغة الصورة غير مدعومة — استخدم PNG أو JPG أو WebP.', 'err');
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    toast('❌ حجم الصورة يتجاوز 10 ميغابايت.', 'err');
    return;
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result || ''));
    fr.onerror = () => reject(new Error('تعذّرت قراءة الصورة.'));
    fr.readAsDataURL(file);
  });
  esPushUndo();
  esDoc.image.dataUrl = dataUrl;
  esDoc.image.fileName = file.name.slice(0, 42);
  esDoc.image.pinnedVisible = true;
  if (esDoc.image.mode === 'pinned') esDoc.image.mode = 'inside';
  esScheduleDraftSave();
  renderEnterpriseStudioUI();
  toast('✅ تم تثبيت الصورة الأصلية أعلى الاستوديو — تبقى ظاهرة أثناء تصفح الـ 50 قالباً!', 'ok');
}

export function updateEnterpriseImageControl(field: 'mode' | 'fit' | 'zoom' | 'panX' | 'panY' | 'reset' | 'clear' | 'togglePin', val?: string): void {
  esPushUndo();
  if (field === 'mode') esDoc.image.mode = (val as StudioImageMode) || 'inside';
  else if (field === 'fit') esDoc.image.fit = (val === 'contain' ? 'contain' : 'cover') as StudioImageFit;
  else if (field === 'zoom') esDoc.image.zoom = Math.max(0.5, Math.min(2.5, Number(val) || 1));
  else if (field === 'panX') esDoc.image.panX = Math.max(-180, Math.min(180, Number(val) || 0));
  else if (field === 'panY') esDoc.image.panY = Math.max(-180, Math.min(180, Number(val) || 0));
  else if (field === 'reset') { esDoc.image.zoom = 1; esDoc.image.panX = 0; esDoc.image.panY = 0; esDoc.image.fit = 'cover'; }
  else if (field === 'clear') { esDoc.image.dataUrl = ''; esDoc.image.fileName = ''; }
  else if (field === 'togglePin') { esDoc.image.pinnedVisible = !esDoc.image.pinnedVisible; }
  esScheduleDraftSave();
  renderEnterpriseStudioUI();
}

export function onEnterpriseDesignControl(field: string, val: string | boolean): void {
  esPushUndo();
  if (field === 'sizeId') esDoc.sizeId = (val as StudioSizeId) || 'digital_4_5';
  else if (field === 'customWidth') esDoc.customWidth = Math.max(480, Math.min(2400, Number(val) || 1080));
  else if (field === 'customHeight') esDoc.customHeight = Math.max(480, Math.min(2400, Number(val) || 1350));
  else if (field === 'fontTitle') esDoc.fontTitle = String(val || 'Amiri');
  else if (field === 'fontBody') esDoc.fontBody = String(val || 'Cairo');
  else if (field === 'fontScale') esDoc.fontScale = Math.max(0.75, Math.min(1.3, Number(val) || 1));
  else if (field === 'showOrnaments') esDoc.showOrnaments = Boolean(val);
  else if (field === 'showFrame') esDoc.showFrame = Boolean(val);
  else if (field === 'showBleed') esDoc.showBleed = Boolean(val);
  else if (field === 'showSafeGuides') esDoc.showSafeGuides = Boolean(val);
  else if (field === 'motif') esDoc.motifOverride = (val as TemplateMotifAsset) || undefined;
  else if (field === 'paletteId') {
    const p = STUDIO_COLOR_PALETTES_12.find((x) => x.id === val);
    if (p) { esDoc.paletteId = p.id; esDoc.customColors = { ...p.tokens }; }
  } else if (field === 'colBg' || field === 'colSurface' || field === 'colTitle' || field === 'colAccent') {
    const tpl = getEnterpriseTemplateById(esDoc.templateId);
    const cur = { ...tpl.palette, ...(esDoc.customColors || {}) };
    if (field === 'colBg') cur.bg = String(val);
    if (field === 'colSurface') cur.surface = String(val);
    if (field === 'colTitle') cur.titleInk = String(val);
    if (field === 'colAccent') { cur.accent = String(val); cur.border = String(val); }
    esDoc.customColors = cur;
  }
  esScheduleDraftSave();
  renderEnterpriseStudioUI();
}

export function selectEnterpriseLayer(key: StudioLayerKey): void {
  esSelectedLayer = key;
  renderEnterpriseLayerAndPaletteEditor();
}

export function mutateEnterpriseLayer(op: 'x' | 'y' | 'scale' | 'rotate' | 'opacity' | 'visible' | 'locked' | 'align' | 'zUp' | 'zDown' | 'reset', val?: string | number): void {
  const layer = esDoc.layers.find((l) => l.key === esSelectedLayer);
  if (!layer) return;
  if (layer.locked && op !== 'locked') {
    toast('🔒 هذه الطبقة مقفلة — افتح القفل أولاً للتعديل.', 'warn');
    return;
  }
  esPushUndo();
  if (op === 'x') layer.x = Math.max(-220, Math.min(220, layer.x + Number(val || 0)));
  else if (op === 'y') layer.y = Math.max(-220, Math.min(220, layer.y + Number(val || 0)));
  else if (op === 'scale') layer.scale = Math.max(0.5, Math.min(1.6, Number(val) || 1));
  else if (op === 'rotate') layer.rotate = Math.max(-25, Math.min(25, Number(val) || 0));
  else if (op === 'opacity') layer.opacity = Math.max(0.15, Math.min(1, Number(val) || 1));
  else if (op === 'visible') layer.visible = !layer.visible;
  else if (op === 'locked') layer.locked = !layer.locked;
  else if (op === 'align') layer.align = (val === 'left' || val === 'right' ? val : 'center');
  else if (op === 'zUp') layer.zIndex = Math.min(25, layer.zIndex + 1);
  else if (op === 'zDown') layer.zIndex = Math.max(1, layer.zIndex - 1);
  else if (op === 'reset') { layer.x = 0; layer.y = 0; layer.scale = 1; layer.rotate = 0; layer.opacity = 1; layer.align = 'center'; }
  esScheduleDraftSave();
  renderEnterpriseStudioUI();
}

export function renderEnterpriseLayerAndPaletteEditor(): void {
  // 12 Color Palettes
  const palHost = $('es-palettes-grid');
  if (palHost) {
    palHost.innerHTML = '';
    STUDIO_COLOR_PALETTES_12.forEach((p) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'es-pal-btn' + (esDoc.paletteId === p.id ? ' active' : '');
      b.innerHTML = '<span class="es-pal-dot" style="background:' + p.tokens.accent + ';border-color:' + p.tokens.bg + ';"></span><span>' + esc(p.name) + '</span>';
      b.onclick = () => onEnterpriseDesignControl('paletteId', p.id);
      palHost.appendChild(b);
    });
  }

  // Layers List
  const lHost = $('es-layers-list');
  if (lHost) {
    lHost.innerHTML = '';
    esDoc.layers.forEach((l) => {
      const row = document.createElement('div');
      row.className = 'cs-layer-row';
      if (l.key === esSelectedLayer) row.style.borderColor = 'var(--primary)';
      const nm = document.createElement('span');
      nm.style.cursor = 'pointer';
      nm.textContent = (l.key === esSelectedLayer ? '▶ ' : '') + l.label + (l.x || l.y ? (' (' + l.x + ',' + l.y + ')') : '');
      nm.onclick = () => selectEnterpriseLayer(l.key);

      const grp = document.createElement('div');
      grp.style.cssText = 'display:flex;gap:4px;';
      const vB = document.createElement('button');
      vB.type = 'button'; vB.className = 'es-mini-btn'; vB.textContent = l.visible ? '👁️' : '🙈';
      vB.onclick = () => { esSelectedLayer = l.key; mutateEnterpriseLayer('visible'); };
      const lkB = document.createElement('button');
      lkB.type = 'button'; lkB.className = 'es-mini-btn'; lkB.textContent = l.locked ? '🔒' : '🔓';
      lkB.onclick = () => { esSelectedLayer = l.key; mutateEnterpriseLayer('locked'); };
      grp.append(vB, lkB);
      row.append(nm, grp);
      lHost.appendChild(row);
    });
  }

  const sel = esDoc.layers.find((l) => l.key === esSelectedLayer);
  const lbl = $('es-sel-layer-lbl');
  if (lbl && sel) lbl.textContent = sel.label + ' (Z:' + sel.zIndex + ' • X:' + sel.x + ' • Y:' + sel.y + ')';
}

// ==================== OPTIONAL DECOUPLED EXTRACTION BRIDGE (NEVER REQUIRED FOR DESIGN!) ====================
export async function extractToEnterpriseFlashcardAI(): Promise<void> {
  if (!esDoc.image.dataUrl && !esDoc.flashcard.question.trim()) {
    toast('ارفع صورة الدرس أو اكتب نصاً أولاً للاستخراج الاختياري، أو اكتب السؤال والإجابة يدوياً مباشرةً.', 'info');
    return;
  }
  setBusy(true, '📑 جارٍ استخراج السؤال والجواب من الصورة/النص (اختياري عبر Gemini)...');
  try {
    const files: UploadedFile[] = esDoc.image.dataUrl
      ? [{ name: esDoc.image.fileName || 'lesson.jpg', mimeType: 'image/jpeg', data: esDoc.image.dataUrl.split(',')[1] || '', sizeKB: Math.round((esDoc.image.dataUrl.length * 0.75) / 1024) }]
      : [];
    const out = await extractPosterPointsFromSourceAI({
      title: esDoc.flashcard.title || esDoc.flashcard.subject,
      subject: esDoc.flashcard.subject,
      ageGroup: 'junior',
      sourceText: esDoc.flashcard.question + '\n' + esDoc.flashcard.answer,
      files,
      onProgress: (m) => setBusy(true, m)
    });
    const firstLine = (out.pointsText.split(/\r?\n/)[0] || '').trim();
    const parts = firstLine.split(/[:：—]/);
    esPushUndo();
    esDoc.mode = 'flashcard';
    esDoc.flashcard.title = out.title;
    esDoc.flashcard.subject = out.subject;
    esDoc.flashcard.question = parts.length > 1 ? parts[0].trim() : out.title;
    esDoc.flashcard.answer = parts.length > 1 ? parts.slice(1).join(' — ').trim() : out.pointsText;
    esDoc.flashcard.explanation = out.takeaway;
    esScheduleDraftSave();
    renderEnterpriseStudioUI();
    toast('✅ تم استخراج المحتوى — يمكنك الآن تبديل أي من الـ 50 قالباً محلياً دون أي استدعاء إضافي للذكاء!', 'ok');
  } catch (err) {
    toast('⚠️ تعذّر الاستخراج السحابي (' + (err as Error).message + ') — الاستوديو يعمل 100% محلياً ويمكنك الإدخال اليدوي فوراً.', 'warn');
  } finally {
    setBusy(false);
  }
}

// ==================== INDEPENDENT OFFLINE EXPORT (PNG / PDF / PRINT / BATCH ZIP) ====================
export async function exportEnterprisePng(action: 'download' | 'share', tier: 'normal' | 'high' | 'print' = 'high'): Promise<void> {
  setBusy(true, 'جارٍ تصدير البطاقة محلياً بدقة ' + (tier === 'print' ? 'الطباعة 8K' : tier === 'high' ? 'عالية' : 'عادية') + '...');
  try {
    const out = await captureEnterpriseStudioCard(esDoc, 'image/png', tier);
    const bytes = dataUrlToUint8(out.dataUrl);
    if (!bytes.length) throw new Error('الملف الناتج فارغ.');
    const safeName = (esDoc.mode === 'award' ? esDoc.award.studentName : esDoc.flashcard.title || esDoc.name)
      .replace(/[^\u0600-\u06FFa-zA-Z0-9]+/g, '_').slice(0, 32) || 'Tawhid_Card';
    const fname = safeName + '_' + out.W + 'x' + out.H + '.png';
    const kb = Math.round(bytes.length / 1024);
    if (action === 'share') {
      await shareBase64File(fname, out.dataUrl.split(',')[1], 'image/png', esDoc.name, esDoc.name);
    } else {
      triggerBlobDownload(new Blob([bytes as BlobPart], { type: 'image/png' }), fname);
    }
    toast('✅ تم تصدير PNG بنجاح (' + out.W + '×' + out.H + ' • ' + kb + ' KB)!', 'ok');
  } catch (err) {
    toast('❌ فشل تصدير PNG: ' + (err as Error).message, 'err');
  } finally {
    setBusy(false);
  }
}

export async function exportEnterprisePdf(action: 'download' | 'share'): Promise<void> {
  setBusy(true, 'جارٍ بناء ملف PDF محلياً...');
  try {
    const out = await captureEnterpriseStudioCard(esDoc, 'image/jpeg', 'high');
    const pdfBytes = buildPdfUint8FromJpegPages([{ bytes: dataUrlToUint8(out.dataUrl), w: out.W, h: out.H }]);
    if (!pdfBytes.length) throw new Error('ملف PDF فارغ.');
    const safeName = (esDoc.mode === 'award' ? esDoc.award.studentName : esDoc.flashcard.title || esDoc.name)
      .replace(/[^\u0600-\u06FFa-zA-Z0-9]+/g, '_').slice(0, 32) || 'Tawhid_Card';
    const fname = safeName + '.pdf';
    if (action === 'share') {
      await shareBase64File(fname, uint8ToBase64Chunked(pdfBytes), 'application/pdf', esDoc.name, esDoc.name);
    } else {
      triggerBlobDownload(new Blob([pdfBytes as BlobPart], { type: 'application/pdf' }), fname);
    }
    toast('✅ تم إنشاء ملف PDF بنجاح (' + Math.round(pdfBytes.length / 1024) + ' KB)!', 'ok');
  } catch (err) {
    toast('❌ فشل تصدير PDF: ' + (err as Error).message, 'err');
  } finally {
    setBusy(false);
  }
}

export function printEnterpriseCardSheet(perPage: 1 | 4 = 1, paper: 'A4' | 'A5' = 'A4'): void {
  const { html, W, H } = renderEnterpriseStudioCardHtml(esDoc, false);
  const cards = perPage === 4 ? [html, html, html, html] : [html];
  const sheetHtml = buildEnterprisePrintSheetHtml(esDoc.name, cards, W, H, paper, perPage, true);
  triggerBlobDownload(new Blob([sheetHtml], { type: 'text/html;charset=utf-8' }), 'Tawhid_Print_' + paper + '_' + Date.now() + '.html');
  toast('🖨️ تم تجهيز ورقة الطباعة (' + paper + (perPage === 4 ? ' • 4 بطاقات بخطوط قص' : '') + ')!', 'ok');
}

// ==================== BATCH AWARD PRODUCTION (EXAM RESULTS OR CSV IMPORT — ISOLATED PER STUDENT!) ====================
export function openEnterpriseBatchModal(): void {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = '📦 الإنتاج الجماعي لبطاقات الطلاب (CSV أو نتائج الاختبارات)';
  b.innerHTML =
    '<div class="muted" style="font-size:0.74rem;margin-bottom:8px;line-height:1.5;">استورد نتائج الاختبارات مباشرةً أو الصق قائمة CSV بصيغة: <code>اسم الطالب, الدرجة, الدرجة النهائية</code> (كل طالب في سطر) لتوليد بطاقة معزولة باسم كل طالب.</div>' +
    '<div class="grid-2" style="margin-bottom:8px;">' +
      '<button id="es-batch-from-res" class="btn btn-gold btn-sm" type="button">📊 جلب من نتائج الاختبارات</button>' +
      '<button id="es-batch-sample" class="btn btn-outline btn-sm" type="button">👁️ معاينة أول طالب</button>' +
    '</div>' +
    '<textarea id="es-batch-csv" class="textarea" style="min-height:110px;margin-bottom:8px;" placeholder="خالد جمال قطريب, 20, 20\nآية خالد قطريب, 19, 20\nعمر محمد العلي, 17, 20"></textarea>' +
    '<div id="es-batch-status" class="muted" style="font-size:0.73rem;margin-bottom:8px;"></div>' +
    '<div class="grid-2">' +
      '<button id="es-batch-zip" class="btn btn-primary btn-sm" type="button">📦 تنزيل ZIP (PNG لكل طالب)</button>' +
      '<button id="es-batch-pdf" class="btn btn-success btn-sm" type="button">📄 تنزيل PDF متعدد الصفحات</button>' +
    '</div>';

  const parseCsv = () => {
    const raw = ($<HTMLTextAreaElement>('es-batch-csv')?.value || '').trim();
    const rows = raw.split(/\r?\n/).map((ln) => ln.trim()).filter(Boolean);
    const out: typeof esBatchStudents = [];
    rows.forEach((ln) => {
      const p = ln.split(/[,،;\t]+/).map((x) => x.trim());
      if (!p[0]) return;
      const calc = computeSafeAwardGrade(p[1] ?? esDoc.award.score, p[2] ?? esDoc.award.maxScore, esDoc.gradeThresholds);
      out.push({
        name: p[0],
        score: calc.score,
        maxScore: calc.maxScore,
        subject: p[3] || esDoc.award.subject,
        gradeClass: p[4] || esDoc.award.gradeClass
      });
    });
    esBatchStudents = out;
    const st = $('es-batch-status');
    if (st) st.textContent = '✓ جاهز للتوليد: ' + out.length + ' طالب (بيانات كل طالب معزولة تماماً).';
    return out;
  };

  $('es-batch-from-res')?.addEventListener('click', () => {
    const list = (appState.results || []).filter((r) => r.studentName && r.studentName.trim()).slice(0, 40);
    if (!list.length) { toast('لا توجد نتائج اختبارات محفوظة حالياً.', 'warn'); return; }
    const ta = $<HTMLTextAreaElement>('es-batch-csv');
    if (ta) {
      ta.value = list.map((r) => [r.studentName, r.score, r.totalPoints, r.examTitle].join(', ')).join('\n');
    }
    parseCsv();
  });

  $('es-batch-sample')?.addEventListener('click', () => {
    const rows = parseCsv();
    if (!rows.length) { toast('أدخل سطراً واحداً على الأقل.', 'warn'); return; }
    const first = rows[0];
    loadStudentIntoEnterpriseStudio({ studentName: first.name, score: first.score, totalPoints: first.maxScore, subject: first.subject, grade: first.gradeClass });
    $('modal-sheet')?.classList.add('hidden');
    toast('👁️ تم تحميل عينة الطالب الأول: ' + first.name, 'ok');
  });

  const runBatch = async (format: 'zip' | 'pdf') => {
    const rows = parseCsv().slice(0, 35);
    if (!rows.length) { toast('أدخل بيانات الطلاب أولاً.', 'warn'); return; }
    $('modal-sheet')?.classList.add('hidden');
    setBusy(true, 'جارٍ توليد ' + rows.length + ' بطاقة معزولة محلياً...');
    try {
      if (format === 'zip') {
        const files: Array<{ name: string; bytes: Uint8Array }> = [];
        for (let i = 0; i < rows.length; i++) {
          const st = rows[i];
          setBusy(true, 'بطاقة (' + (i + 1) + '/' + rows.length + '): ' + st.name);
          const isoDoc: StudioProjectDoc = JSON.parse(JSON.stringify(esDoc)) as StudioProjectDoc;
          isoDoc.mode = 'award';
          isoDoc.award.studentName = st.name;
          isoDoc.award.score = st.score;
          isoDoc.award.maxScore = st.maxScore;
          isoDoc.award.subject = st.subject;
          isoDoc.award.gradeClass = st.gradeClass;
          isoDoc.award.encouragement = '';
          const cap = await captureEnterpriseStudioCard(isoDoc, 'image/png', 'high');
          const safe = st.name.replace(/[^\u0600-\u06FFa-zA-Z0-9]+/g, '_').slice(0, 28) || ('student_' + (i + 1));
          files.push({ name: String(i + 1).padStart(2, '0') + '_' + safe + '.png', bytes: dataUrlToUint8(cap.dataUrl) });
        }
        const zip = buildZipUint8(files);
        triggerBlobDownload(new Blob([zip as BlobPart], { type: 'application/zip' }), 'Tawhid_Batch_Awards_' + rows.length + '.zip');
        toast('✅ تم تنزيل ملف ZIP يحتوي ' + rows.length + ' بطاقة باسم كل طالب!', 'ok');
      } else {
        const pages: Array<{ bytes: Uint8Array; w: number; h: number }> = [];
        for (let i = 0; i < rows.length; i++) {
          const st = rows[i];
          setBusy(true, 'صفحة PDF (' + (i + 1) + '/' + rows.length + '): ' + st.name);
          const isoDoc: StudioProjectDoc = JSON.parse(JSON.stringify(esDoc)) as StudioProjectDoc;
          isoDoc.mode = 'award';
          isoDoc.award.studentName = st.name;
          isoDoc.award.score = st.score;
          isoDoc.award.maxScore = st.maxScore;
          isoDoc.award.subject = st.subject;
          isoDoc.award.gradeClass = st.gradeClass;
          isoDoc.award.encouragement = '';
          const cap = await captureEnterpriseStudioCard(isoDoc, 'image/jpeg', 'high');
          pages.push({ bytes: dataUrlToUint8(cap.dataUrl), w: cap.W, h: cap.H });
        }
        const pdf = buildPdfUint8FromJpegPages(pages);
        triggerBlobDownload(new Blob([pdf as BlobPart], { type: 'application/pdf' }), 'Tawhid_Batch_Awards_' + rows.length + '.pdf');
        toast('✅ تم تنزيل ملف PDF متعدد الصفحات (' + rows.length + ' شهادة)!', 'ok');
      }
    } catch (err) {
      toast('❌ تعذّر التوليد الجماعي: ' + (err as Error).message, 'err');
    } finally {
      setBusy(false);
    }
  };

  $('es-batch-zip')?.addEventListener('click', () => void runBatch('zip'));
  $('es-batch-pdf')?.addEventListener('click', () => void runBatch('pdf'));
  $('modal-sheet')?.classList.remove('hidden');
}

// ==================== PROJECT MANAGEMENT (INDEXEDDB SAVE / OPEN / DUPLICATE / DELETE / JSON EXPORT-IMPORT) ====================
export async function saveEnterpriseProject(asNewCopy = false): Promise<void> {
  const name = await askPrompt({
    title: asNewCopy ? 'حفظ نسخة جديدة من التصميم' : 'حفظ مشروع التصميم في IndexedDB',
    message: 'أدخل اسماً واضحاً لمشروع التصميم:',
    defaultValue: asNewCopy ? (esDoc.name + ' (نسخة)') : esDoc.name,
    okText: 'حفظ المشروع'
  });
  if (!name || !name.trim()) return;
  const copy: StudioProjectDoc = JSON.parse(JSON.stringify(esDoc)) as StudioProjectDoc;
  copy.name = name.trim().slice(0, 48);
  copy.updatedAtIso = new Date().toISOString();
  if (asNewCopy) copy.id = 'ES_' + Date.now().toString(36);
  esDoc.name = copy.name;
  esDoc.id = copy.id;
  esSavedProjects = [copy, ...esSavedProjects.filter((p) => p.id !== copy.id)].slice(0, 30);
  await idbPut('kv', { key: ES_PROJECTS_IDB_KEY, list: esSavedProjects, updatedAt: Date.now() }).catch(() => {});
  esScheduleDraftSave();
  renderEnterpriseStudioUI();
  toast('💾 تم حفظ المشروع «' + copy.name + '» محلياً في IndexedDB!', 'ok');
}

export async function openEnterpriseProjectsModal(): Promise<void> {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  try {
    const pr = await idbGet<{ key: string; list?: StudioProjectDoc[] }>('kv', ES_PROJECTS_IDB_KEY);
    if (Array.isArray(pr?.list)) esSavedProjects = pr.list;
  } catch (_) {}

  t.textContent = '🗂️ مشاريع التصميم المحفوظة (' + esSavedProjects.length + ')';
  b.innerHTML =
    '<div class="muted" style="font-size:0.72rem;margin-bottom:8px;">ℹ️ تُحفظ المشاريع والصور في IndexedDB محلياً — يُنصح بتصدير ملف JSON احتياطي عند الحاجة للانتقال لهاتف آخر.</div>';

  const topActs = document.createElement('div');
  topActs.className = 'btn-row';
  topActs.style.marginBottom = '10px';
  const bExp = document.createElement('button');
  bExp.type = 'button'; bExp.className = 'btn btn-outline btn-xs'; bExp.textContent = '⬇️ تصدير إعدادات التصميم JSON';
  bExp.onclick = () => exportEnterpriseProjectJson();
  const bImp = document.createElement('button');
  bImp.type = 'button'; bImp.className = 'btn btn-outline btn-xs'; bImp.textContent = '⬆️ استيراد تصميم JSON';
  bImp.onclick = () => $<HTMLInputElement>('es-import-json')?.click();
  topActs.append(bExp, bImp);
  b.appendChild(topActs);

  if (!esSavedProjects.length) {
    const emp = document.createElement('div');
    emp.className = 'empty';
    emp.textContent = 'لا توجد مشاريع محفوظة بعد — اضغط «💾 حفظ» في الأعلى.';
    b.appendChild(emp);
  } else {
    esSavedProjects.forEach((proj) => {
      const row = document.createElement('div');
      row.className = 'snap-card';
      row.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px;">' +
          '<strong>' + esc(proj.name) + '</strong>' +
          '<span class="badge b-primary">' + (proj.mode === 'award' ? 'تكريم' : 'تعليمي') + ' • ' + esc(proj.templateId) + '</span>' +
        '</div>';
      const br = document.createElement('div');
      br.className = 'btn-row';
      const bOpen = document.createElement('button');
      bOpen.type = 'button'; bOpen.className = 'btn btn-primary btn-xs'; bOpen.textContent = 'فتح';
      bOpen.onclick = () => {
        esPushUndo();
        esDoc = JSON.parse(JSON.stringify(proj)) as StudioProjectDoc;
        esScheduleDraftSave();
        renderEnterpriseStudioUI();
        $('modal-sheet')?.classList.add('hidden');
        toast('✅ تم فتح المشروع: ' + proj.name, 'ok');
      };
      const bDup = document.createElement('button');
      bDup.type = 'button'; bDup.className = 'btn btn-outline btn-xs'; bDup.textContent = '⧉ نسخ';
      bDup.onclick = async () => {
        const dup = JSON.parse(JSON.stringify(proj)) as StudioProjectDoc;
        dup.id = 'ES_' + Date.now().toString(36);
        dup.name = (proj.name + ' (نسخة)').slice(0, 48);
        esSavedProjects = [dup, ...esSavedProjects].slice(0, 30);
        await idbPut('kv', { key: ES_PROJECTS_IDB_KEY, list: esSavedProjects, updatedAt: Date.now() }).catch(() => {});
        void openEnterpriseProjectsModal();
      };
      const bDel = document.createElement('button');
      bDel.type = 'button'; bDel.className = 'btn btn-danger btn-xs'; bDel.textContent = 'حذف';
      bDel.onclick = async () => {
        const ok = await askConfirmAsync('حذف مشروع التصميم', 'هل تريد حذف «' + proj.name + '» نهائياً؟', 'حذف');
        if (!ok) return;
        esSavedProjects = esSavedProjects.filter((x) => x.id !== proj.id);
        await idbPut('kv', { key: ES_PROJECTS_IDB_KEY, list: esSavedProjects, updatedAt: Date.now() }).catch(() => {});
        void openEnterpriseProjectsModal();
      };
      br.append(bOpen, bDup, bDel);
      row.appendChild(br);
      b.appendChild(row);
    });
  }
  $('modal-sheet')?.classList.remove('hidden');
}

export function exportEnterpriseProjectJson(): void {
  const safe = JSON.stringify({ schema: 'edu-creative-studio-v1', project: esDoc }, null, 2);
  triggerBlobDownload(new Blob([safe], { type: 'application/json;charset=utf-8' }), 'Tawhid_Studio_Design_' + Date.now() + '.json');
  toast('✅ تم تصدير إعدادات التصميم بصيغة JSON.', 'ok');
}

export async function importEnterpriseProjectJson(input: HTMLInputElement): Promise<void> {
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text) as { schema?: string; project?: StudioProjectDoc };
    const doc = parsed?.project || (parsed as unknown as StudioProjectDoc);
    if (!doc || !doc.templateId) throw new Error('ملف تصميم غير متوافق.');
    esPushUndo();
    esDoc = { ...createDefaultEnterpriseDoc(), ...doc };
    esScheduleDraftSave();
    renderEnterpriseStudioUI();
    $('modal-sheet')?.classList.add('hidden');
    toast('✅ تم استيراد التصميم بنجاح!', 'ok');
  } catch (err) {
    toast('❌ تعذّر استيراد ملف التصميم: ' + (err as Error).message, 'err');
  }
}

export function getEnterpriseFlashcardQuizPayload() {
  const fc = esDoc.flashcard;
  const tmpDeck: EduCardDeck = {
    ...activeDeck,
    title: fc.title || 'اختبار من استوديو البطاقات',
    subject: fc.subject || 'عام',
    slides: [{
      badge: fc.subject,
      heading: fc.title || fc.question,
      subtitle: '',
      items: [{ title: fc.question, text: fc.answer }],
      takeaway: fc.explanation,
      sourceRef: fc.source
    }]
  };
  return {
    title: tmpDeck.title,
    subject: tmpDeck.subject,
    questions: convertEduDeckToExamQuestions(tmpDeck)
  };
}
