import { $, esc, getPreferredExportQuality, resolveExportPixelRatio } from '../core/state';
import { idbGet, idbPut } from '../core/idb';
import { buildPdfUint8FromJpegPages, buildZipUint8, dataUrlToUint8, uint8ToBase64Chunked } from '../core/crypto-qr';
import { haptic, setBusy, shareBase64File, streamBatchShareCards, toast, triggerBlobDownload } from '../core/native-bridge';
import type { UploadedFile } from '../core/types';
import {
  CARD_AI_STYLES,
  CARD_FORMATS,
  CARD_THEMES,
  cardDimsForRatio,
  type CardFormat,
  type CardHeroStyle,
  type CardRatio,
  type CardSignMode,
  type EduCardDeck
} from './card-types';
import { buildEduCardHtml, captureEduCardToDataUrl, mountLiveEduCard } from './card-renderer';
import { extractOutlineFromAttachment, generateCardHeroIllustration, generateScopedEduCardsWithAI, parseTextToEduSlides, rewriteSingleCardWithAI } from './card-ai';
import { applyCardScopeSlice, defaultCardScope, type CardScopeConfig, type ExtractedSegment, type ExtractionMode } from './card-scope';
import cardsCssRaw from './cards.css?raw';

const GALLERY_IDB_KEY = 'edu_card_gallery_v1';
const CARD_TRASH_KEY = 'edu_card_trash_v1';
const DRAFT_IDB_KEY = 'edu_card_draft_v1';

let activeDeck: EduCardDeck = createDefaultShowcaseDeck('summary');
let activeSlideIdx = 0;
let activePanel: '' | 'ai' | 'design' | 'edit' | 'export' = '';
let undoStack: string[] = [];
let redoStack: string[] = [];
let activeScope: CardScopeConfig = defaultCardScope();
let extractedSegments: ExtractedSegment[] = [];
let extractedFullDocText = '';
let stickySourcePreviewDataUrl = '';
let stickySourceVisible = true;
let cardFiles: UploadedFile[] = [];

export function createDefaultShowcaseDeck(preset: 'summary' | 'compare' | 'quote' = 'summary'): EduCardDeck {
  if (preset === 'compare') {
    return {
      id: 'DK_' + Date.now().toString(36),
      title: 'الفرق بين الجملة الاسمية والفعلية',
      subject: 'قواعد اللغة العربية',
      format: 'compare',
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
    if (undoStack.length > 15) undoStack.shift();
  } catch (_) {}
}

let saveDraftTimer: ReturnType<typeof setTimeout> | null = null;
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
      activeSlideIdx = 0;
    }
  } catch (_) {}
  renderCardStudioUI();
}

export function renderCardStudioUI(): void {
  if (!activeDeck.slides.length) activeDeck = createDefaultShowcaseDeck('summary');
  if (activeSlideIdx >= activeDeck.slides.length) activeSlideIdx = activeDeck.slides.length - 1;
  if (activeSlideIdx < 0) activeSlideIdx = 0;

  const cntEl = $('cs-slide-counter');
  if (cntEl) cntEl.textContent = 'بطاقة ' + (activeSlideIdx + 1) + ' / ' + activeDeck.slides.length;

  const pager = $('cs-pager');
  if (pager) pager.classList.toggle('hidden', activeDeck.slides.length <= 1);
  const pagerLbl = $('cs-pager-lbl');
  if (pagerLbl) pagerLbl.textContent = 'الشريحة ' + (activeSlideIdx + 1) + ' من ' + activeDeck.slides.length;

  mountLiveEduCard(activeDeck, activeSlideIdx, () => {
    scheduleSaveDraft();
    syncCardTextInputsIfIdle();
  });
  renderCardDesignSwatches();
  syncCardTextInputsIfIdle();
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
  if (activePanel) {
    const el = $('cs-panel-' + activePanel);
    if (el && typeof el.scrollIntoView === 'function') {
      requestAnimationFrame(() => el.scrollIntoView({ behavior: 'auto', block: 'nearest' }));
    }
  }
}

function renderCardDesignSwatches(): void {
  const thBox = $('cs-theme-grid');
  if (thBox) {
    if (thBox.dataset.built !== '1') {
      thBox.innerHTML = '';
      const frag = document.createDocumentFragment();
      CARD_THEMES.forEach((t) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.themeId = t.id;
        b.className = 'cs-theme-btn';
        b.innerHTML = '<span class="cs-swatch" style="background:' + t.swatch + ';"></span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(t.name) + '</span>';
        b.onclick = () => {
          pushUndo();
          activeDeck.theme = t.id;
          scheduleSaveDraft();
          renderCardStudioUI();
        };
        frag.appendChild(b);
      });
      thBox.appendChild(frag);
      thBox.dataset.built = '1';
    }
    thBox.querySelectorAll<HTMLButtonElement>('.cs-theme-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.themeId === activeDeck.theme);
    });
  }
  const fmBox = $('cs-fmt-grid');
  if (fmBox) {
    if (fmBox.dataset.built !== '1') {
      fmBox.innerHTML = '';
      const frag = document.createDocumentFragment();
      CARD_FORMATS.forEach((f) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.fmtId = f.id;
        b.className = 'cs-fmt-btn';
        b.innerHTML = '<span style="font-size:1.1rem;">' + f.icon + '</span><span>' + esc(f.name) + '</span>';
        b.onclick = () => {
          pushUndo();
          activeDeck.format = f.id;
          scheduleSaveDraft();
          renderCardStudioUI();
        };
        frag.appendChild(b);
      });
      fmBox.appendChild(frag);
      fmBox.dataset.built = '1';
    }
    fmBox.querySelectorAll<HTMLButtonElement>('.cs-fmt-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.fmtId === activeDeck.format);
    });
  }
  const qStrip = $('cs-quick-fmt-strip');
  if (qStrip) {
    qStrip.querySelectorAll<HTMLButtonElement>('.chip-btn[data-qfmt]').forEach((b) => {
      b.classList.toggle('active', b.dataset.qfmt === activeDeck.format);
    });
  }
  const setSel = (id: string, val: string) => { const el = $<HTMLSelectElement>(id); if (el) el.value = val; };
  setSel('cs-ratio', activeDeck.ratio);
  setSel('cs-font', activeDeck.font);
  setSel('cs-sign-mode', activeDeck.signMode);
  setSel('cs-hero-style', activeDeck.heroStyle);
  const fRng = $<HTMLInputElement>('cs-fscale');
  if (fRng) fRng.value = String(activeDeck.fontScale || 1);
  const fLbl = $('cs-fscale-lbl');
  if (fLbl) fLbl.textContent = Math.round((activeDeck.fontScale || 1) * 100) + '%';

  const aiStyleSel = $<HTMLSelectElement>('cs-ai-style');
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

  const wrap = $('cs-ed-items');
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
  else if (prop === 'format') activeDeck.format = (val as CardFormat) || 'summary';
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
  activeDeck.subject = $<HTMLInputElement>('cs-ed-subject')?.value || '';
  sl.badge = $<HTMLInputElement>('cs-ed-badge')?.value || '';
  sl.heading = $<HTMLInputElement>('cs-ed-heading')?.value || '';
  sl.subtitle = $<HTMLInputElement>('cs-ed-subtitle')?.value || '';
  sl.takeaway = $<HTMLInputElement>('cs-ed-takeaway')?.value || '';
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
    activeDeck = JSON.parse(prev) as EduCardDeck;
    scheduleSaveDraft();
    renderCardStudioUI();
    toast('↩ تم التراجع.');
  } catch (_) {}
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
  const firstImg = cardFiles.find((f) => String(f.mimeType || '').toLowerCase().startsWith('image/'));
  stickySourcePreviewDataUrl = firstImg ? ('data:' + firstImg.mimeType + ';base64,' + firstImg.data) : '';
  stickySourceVisible = true;
  syncStickySourceBarUI();
  renderExtractedSegmentsUI();
  const box = $('cs-files-chips');
  if (!box) return;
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

export function getCardFilesRef(): UploadedFile[] {
  return cardFiles;
}

export function buildCardInstantOffline(): void {
  const title = ($<HTMLInputElement>('cs-ai-title')?.value || activeScope.lessonOrTopic || '').trim();
  const subj = ($<HTMLInputElement>('cs-ai-subject')?.value || '').trim();
  const rawSrc = extractedFullDocText || ($<HTMLTextAreaElement>('cs-ai-source')?.value || '').trim();
  const sliced = applyCardScopeSlice(rawSrc, activeScope, extractedSegments);
  const effective = sliced.effectiveText || rawSrc;
  if (!title && !effective) { toast('اكتب عنوان الدرس أو نقاطه أولاً.', 'warn'); return; }
  pushUndo();
  activeDeck.title = title || activeDeck.title;
  activeDeck.subject = subj || activeDeck.subject;
  activeDeck.slides = parseTextToEduSlides(effective, title, subj, activeDeck.format);
  activeSlideIdx = 0;
  activePanel = '';
  scheduleSaveDraft();
  renderCardStudioUI();
  toast('✅ تم تنسيق ' + activeDeck.slides.length + ' بطاقة محلياً فوراً (0 إنترنت)!', 'ok');
}

export async function generateCardsFromAI(): Promise<void> {
  const title = ($<HTMLInputElement>('cs-ai-title')?.value || '').trim();
  const subj = ($<HTMLInputElement>('cs-ai-subject')?.value || '').trim();
  const src = ($<HTMLTextAreaElement>('cs-ai-source')?.value || '').trim();
  const slideCnt = Number($<HTMLSelectElement>('cs-ai-slides')?.value || 1);
  if (!title && !src && !cardFiles.length) {
    toast('اكتب موضوع الدرس أو أرفق صورة صفحة كتاب / PDF أولاً.');
    return;
  }
  setBusy(true, '✨ جارٍ بناء بطاقات تعليمية احترافية بالذكاء الصنعي...');
  try {
    const out = await generateScopedEduCardsWithAI({
      title, subject: subj, sourceText: extractedFullDocText || src, files: cardFiles,
      format: activeDeck.format, slideCount: slideCnt,
      scope: activeScope, segments: extractedSegments,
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
    toast('✅ تم تصميم ' + out.slides.length + ' بطاقة تعليمية احترافية!');
  } catch (err) {
    toast((err as Error).message);
  } finally {
    setBusy(false);
  }
}

export async function generateCardHeroAI(): Promise<void> {
  const sl = activeDeck.slides[activeSlideIdx];
  if (!sl) return;
  const topic = ($<HTMLInputElement>('cs-ai-title')?.value || sl.heading || activeDeck.title || 'درس تعليمي').trim();
  const styleId = $<HTMLSelectElement>('cs-ai-style')?.value || 'glass_3d';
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
    emp.textContent = 'لا توجد بطاقات محفوظة بعد — صمّم بطاقة واضغط «حفظ بالمعرض».';
    b.appendChild(emp);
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
      const removedDeck = list[idx];
      list.splice(idx, 1);
      await idbPut('kv', { key: GALLERY_IDB_KEY, list, updatedAt: Date.now() });
      if (removedDeck) {
        try {
          const trRec = await idbGet<{ key: string; list?: Array<{ deletedAt: number; deck: EduCardDeck }> }>('kv', CARD_TRASH_KEY);
          const cutoff = Date.now() - 30 * 86400000;
          const curTr = (trRec && Array.isArray(trRec.list) ? trRec.list : []).filter((x) => x.deletedAt > cutoff);
          await idbPut('kv', { key: CARD_TRASH_KEY, list: [{ deletedAt: Date.now(), deck: removedDeck }, ...curTr].slice(0, 15), updatedAt: Date.now() });
        } catch (_) {}
      }
      toast('تم نقل البطاقة إلى سلة محذوفات البطاقات (قابلة للاستعادة 30 يوماً).', 'info');
      void openCardGalleryModal();
    };
    br.append(bOpen, bDel);
    card.appendChild(br);
    b.appendChild(card);
  });

  try {
    const trRec = await idbGet<{ key: string; list?: Array<{ deletedAt: number; deck: EduCardDeck }> }>('kv', CARD_TRASH_KEY);
    const cutoff = Date.now() - 30 * 86400000;
    const rawTrashed = trRec && Array.isArray(trRec.list) ? trRec.list : [];
    const trashed = rawTrashed.filter((x) => x.deletedAt > cutoff);
    if (trashed.length) {
      const thd = document.createElement('div');
      thd.style.cssText = 'font-weight:900;font-size:0.78rem;margin:12px 0 6px;';
      thd.textContent = '🗑️ سلة محذوفات البطاقات (' + trashed.length + '):';
      b.appendChild(thd);
      trashed.forEach((tr) => {
        const card = document.createElement('div'); card.className = 'snap-card';
        card.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;';
        card.innerHTML = '<div><strong>' + esc(tr.deck.title) + '</strong><div class="muted" style="font-size:0.7rem;">' + tr.deck.slides.length + ' شرائح</div></div>';
        const rb = document.createElement('button');
        rb.type = 'button'; rb.className = 'btn btn-success btn-xs'; rb.textContent = '↩ استعادة';
        rb.onclick = async () => {
          const curG = await idbGet<{ key: string; list?: EduCardDeck[] }>('kv', GALLERY_IDB_KEY);
          const gList = curG && Array.isArray(curG.list) ? curG.list : [];
          await idbPut('kv', { key: GALLERY_IDB_KEY, list: [tr.deck, ...gList.filter((x) => x.id !== tr.deck.id)].slice(0, 30), updatedAt: Date.now() });
          await idbPut('kv', { key: CARD_TRASH_KEY, list: trashed.filter((x) => x.deck.id !== tr.deck.id), updatedAt: Date.now() });
          toast('✅ تمت استعادة البطاقة «' + tr.deck.title + '»!', 'ok');
          void openCardGalleryModal();
        };
        card.appendChild(rb);
        b.appendChild(card);
      });
    }
  } catch (_) {}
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
    const isJpg = out.dataUrl.startsWith('data:image/jpeg');
    const mime = isJpg ? 'image/jpeg' : 'image/png';
    const ext = isJpg ? 'jpg' : 'png';
    const fname = 'Tawhid_Card_' + label + '_' + out.W + 'x' + out.H + '.' + ext;
    await shareBase64File(fname, (out.dataUrl.split(',')[1] || ''), mime, activeDeck.title, activeDeck.slides[activeSlideIdx]?.heading || activeDeck.title);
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
    const isJpg = out.dataUrl.startsWith('data:image/jpeg');
    const mime = isJpg ? 'image/jpeg' : 'image/png';
    const ext = isJpg ? 'jpg' : 'png';
    const fname = 'Tawhid_Card_' + label + '_' + out.W + 'x' + out.H + '.' + ext;
    triggerBlobDownload(new Blob([dataUrlToUint8(out.dataUrl) as BlobPart], { type: mime }), fname);
    toast('✅ تم حفظ البطاقة بدقة ' + out.W + '×' + out.H + ' بنجاح!');
  } catch (err) {
    toast('تعذّر الحفظ: ' + (err as Error).message);
  } finally {
    setBusy(false);
  }
}

export async function shareCardDeckBatchImages(): Promise<void> {
  const total = activeDeck.slides.length;
  if (!total) { toast('لا توجد شرائح للمشاركة.', 'warn'); return; }
  setBusy(true, 'جارٍ تجهيز ' + total + ' بطاقات تعليمية للمشاركة دفعة واحدة...');
  try {
    await streamBatchShareCards(
      total,
      async (idx) => {
        const out = await captureEduCardToDataUrl(activeDeck, idx, 'image/jpeg', 1.6);
        const isJpg = out.dataUrl.startsWith('data:image/jpeg');
        return {
          filename: 'card_' + String(idx + 1).padStart(2, '0') + '.' + (isJpg ? 'jpg' : 'png'),
          b64Data: out.dataUrl.split(',')[1] || '',
          mime: isJpg ? 'image/jpeg' : 'image/png'
        };
      },
      {
        title: activeDeck.title || 'بطاقات تعليمية',
        caption: (activeDeck.title || 'بطاقات مدرسة التوحيد') + ' (' + total + ' بطاقات)',
        zipFallbackName: 'Tawhid_Cards_' + total + '.zip',
        onProgress: (d, tot) => setBusy(true, 'جارٍ تصدير البطاقة ' + d + ' من ' + tot + '...')
      }
    );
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

export function getActiveCardDeck(): EduCardDeck {
  return activeDeck;
}

// ==================== v70.0 STAGE 5: SCOPED FILE EXTRACTION, STICKY SOURCE BAR, REDO, REWRITE, FLIP STUDY & 4-UP PRINT ====================
function syncStickySourceBarUI(): void {
  const bar = $('cs-sticky-source');
  if (!bar) return;
  const hasFile = cardFiles.length > 0;
  bar.classList.toggle('hidden', !hasFile || !stickySourceVisible);
  const img = $<HTMLImageElement>('cs-sticky-thumb');
  if (img) {
    img.classList.toggle('hidden', !stickySourcePreviewDataUrl);
    if (stickySourcePreviewDataUrl) img.src = stickySourcePreviewDataUrl;
  }
  const lbl = $('cs-sticky-lbl');
  if (lbl) {
    const names = cardFiles.map((f) => f.name).slice(0, 2).join(' + ');
    lbl.textContent = '📎 ' + (names || 'ملف مرفق') + (extractedSegments.length ? (' • ' + extractedSegments.length + ' فقرة مستخرجة') : '');
  }
}

export function hideStickySourceBar(): void {
  stickySourceVisible = false;
  syncStickySourceBarUI();
}

export function updateCardScopeField(field: 'lessonOrTopic' | 'pageStart' | 'pageEnd' | 'extractionMode' | 'strictScope' | 'vocalizeArabic', val: string | boolean): void {
  if (field === 'lessonOrTopic') activeScope.lessonOrTopic = String(val || '');
  else if (field === 'pageStart') activeScope.pageStart = Number(val) > 0 ? Math.floor(Number(val)) : undefined;
  else if (field === 'pageEnd') activeScope.pageEnd = Number(val) > 0 ? Math.floor(Number(val)) : undefined;
  else if (field === 'extractionMode') activeScope.extractionMode = (val as ExtractionMode) || 'literal';
  else if (field === 'strictScope') activeScope.strictScope = Boolean(val);
  else if (field === 'vocalizeArabic') activeScope.vocalizeArabic = Boolean(val);
  const sumEl = $('cs-scope-summary');
  if (sumEl) {
    const s = applyCardScopeSlice(extractedFullDocText || ($<HTMLTextAreaElement>('cs-ai-source')?.value || ''), activeScope, extractedSegments);
    sumEl.textContent = '🎯 ' + s.scopeSummary;
  }
}

function renderExtractedSegmentsUI(): void {
  const box = $('cs-seg-list');
  if (!box) return;
  box.innerHTML = '';
  if (!extractedSegments.length) {
    box.classList.add('hidden');
    return;
  }
  box.classList.remove('hidden');
  extractedSegments.forEach((seg) => {
    const picked = activeScope.selectedSegmentIds.includes(seg.id);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cs-seg-card' + (picked ? ' picked' : '');
    b.innerHTML =
      '<div style="display:flex;justify-content:space-between;gap:6px;font-size:0.78rem;font-weight:900;"><span>' + (picked ? '✅ ' : '📄 ') + esc(seg.title) + '</span>' +
      (seg.pageHint ? '<span class="badge b-primary">' + esc(seg.pageHint) + '</span>' : '') + '</div>' +
      '<div class="muted" style="font-size:0.72rem;line-height:1.45;">' + esc(seg.excerpt) + '</div>';
    b.onclick = () => {
      haptic();
      activeScope.selectedSegmentIds = picked
        ? activeScope.selectedSegmentIds.filter((x) => x !== seg.id)
        : [...activeScope.selectedSegmentIds, seg.id];
      renderExtractedSegmentsUI();
      updateCardScopeField('lessonOrTopic', activeScope.lessonOrTopic);
    };
    box.appendChild(b);
  });
}

export async function extractCardFileOutline(): Promise<void> {
  const src = ($<HTMLTextAreaElement>('cs-ai-source')?.value || '').trim();
  if (!src && !cardFiles.length) {
    toast('أرفق ملف PDF/صورة أو الصق نص الدرس أولاً.', 'warn');
    return;
  }
  setBusy(true, '📑 جارٍ استخراج فهرس الدروس والفقرات بدقة...');
  try {
    const out = await extractOutlineFromAttachment({
      sourceText: src,
      files: cardFiles,
      onProgress: (m) => setBusy(true, m)
    });
    extractedFullDocText = out.fullText;
    extractedSegments = out.segments;
    activeScope.selectedSegmentIds = [];
    renderExtractedSegmentsUI();
    syncStickySourceBarUI();
    toast('✅ تم استخراج ' + extractedSegments.length + ' فقرة — اضغط على الفقرات المطلوبة ثم اضغط «توليد»!', 'ok');
  } catch (err) {
    toast((err as Error).message, 'err');
  } finally {
    setBusy(false);
  }
}

export async function rewriteActiveCardAI(mode: 'simplify' | 'vocalize' | 'deepen' | 'qa'): Promise<void> {
  const sl = activeDeck.slides[activeSlideIdx];
  if (!sl) return;
  setBusy(true, '🪄 جارٍ تحسين البطاقة الحالية بالذكاء الصنعي...');
  try {
    const updated = await rewriteSingleCardWithAI(sl, mode, (m) => setBusy(true, m));
    pushUndo();
    activeDeck.slides[activeSlideIdx] = updated;
    scheduleSaveDraft();
    renderCardStudioUI();
    toast('✅ تم تطوير البطاقة الحالية (يمكنك التراجع ↩ في أي لحظة)!', 'ok');
  } catch (err) {
    toast((err as Error).message, 'err');
  } finally {
    setBusy(false);
  }
}

export function flushCardDraftNow(): void {
  if (saveDraftTimer) { clearTimeout(saveDraftTimer); saveDraftTimer = null; }
  void idbPut('kv', { key: DRAFT_IDB_KEY, deck: activeDeck, updatedAt: Date.now() }).catch(() => {});
}

export function redoCardEdit(): void {
  const next = redoStack.pop();
  if (!next) { toast('لا يوجد تعديل لإعادته.', 'info'); return; }
  try {
    undoStack.push(JSON.stringify(activeDeck));
    activeDeck = JSON.parse(next) as EduCardDeck;
    scheduleSaveDraft();
    renderCardStudioUI();
    toast('↪ تمت إعادة التعديل.', 'ok');
  } catch (_) {}
}

export function duplicateCardSlide(): void {
  if (activeDeck.slides.length >= 10) { toast('الحد الأقصى 10 بطاقات في السلسلة.', 'warn'); return; }
  const cur = activeDeck.slides[activeSlideIdx];
  if (!cur) return;
  pushUndo();
  activeDeck.slides.splice(activeSlideIdx + 1, 0, JSON.parse(JSON.stringify(cur)));
  activeSlideIdx += 1;
  scheduleSaveDraft();
  renderCardStudioUI();
  toast('✅ تم تكرار الشريحة الحالية بنجاح.', 'ok');
}

export function openCardStudyFlipModal(): void {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  const units: Array<{ q: string; a: string; topic: string }> = [];
  (activeDeck.slides || []).forEach((sl) => {
    (sl.items || []).forEach((it) => {
      const q = String(it.title || sl.heading).replace(/\*/g, '').trim();
      const a = String(it.text || sl.takeaway || sl.subtitle).replace(/\*/g, '').trim();
      if (q || a) units.push({ q, a: a || 'راجع تفاصيل الشريحة.', topic: sl.badge || activeDeck.subject || 'مراجعة' });
    });
    if (!(sl.items || []).length && sl.heading) {
      units.push({ q: sl.heading.replace(/\*/g, ''), a: (sl.subtitle || sl.takeaway || 'مفهوم مركّز.').replace(/\*/g, ''), topic: sl.badge || activeDeck.subject || 'مراجعة' });
    }
  });
  t.textContent = '🧠 وضع الدراسة والمراجعة (قلب البطاقة)';
  if (!units.length) {
    b.innerHTML = '<div class="empty">أضف بطاقة واحدة على الأقل لبدء المراجعة.</div>';
    $('modal-sheet')?.classList.remove('hidden');
    return;
  }
  let idx = 0;
  let flipped = false;
  const draw = () => {
    const u = units[idx];
    b.innerHTML =
      '<div style="display:flex;justify-content:space-between;font-size:0.78rem;font-weight:800;margin-bottom:6px;">' +
        '<span>بطاقة <bdi dir="ltr">' + (idx + 1) + ' / ' + units.length + '</bdi></span>' +
        '<span class="badge b-primary">' + esc(u.topic) + '</span>' +
      '</div>';
    const card = document.createElement('div');
    card.id = 'study-flip-card';
    card.className = 'study-flip-card' + (flipped ? ' is-flipped' : '');
    card.innerHTML =
      '<div class="muted" style="font-size:0.74rem;font-weight:800;">' + (flipped ? '✅ الإجابة' : '❓ السؤال (اضغط على البطاقة للقلب)') + '</div>' +
      '<div class="study-q-txt">' + esc(u.q) + '</div>' +
      (flipped
        ? '<div id="study-answer-box" class="study-a-txt">' + esc(u.a) + '</div>'
        : '<div class="muted" style="text-align:center;font-size:0.74rem;">تذكّر الإجابة ذهنياً ثم اضغط للكشف 👆</div>');
    card.onclick = () => { haptic(); flipped = !flipped; draw(); };
    b.appendChild(card);

    const nav = document.createElement('div');
    nav.className = 'pager-row';
    const pB = document.createElement('button');
    pB.type = 'button'; pB.className = 'btn btn-outline btn-xs'; pB.textContent = '▶ السابقة';
    pB.onclick = () => { flipped = false; idx = (idx - 1 + units.length) % units.length; draw(); };
    const fB = document.createElement('button');
    fB.id = 'study-reveal-btn'; fB.type = 'button'; fB.className = 'btn btn-primary btn-xs';
    fB.textContent = flipped ? 'إخفاء الإجابة' : 'كشف الإجابة ↺';
    fB.onclick = () => { flipped = !flipped; draw(); };
    const nB = document.createElement('button');
    nB.type = 'button'; nB.className = 'btn btn-outline btn-xs'; nB.textContent = 'التالية ◀';
    nB.onclick = () => { flipped = false; idx = (idx + 1) % units.length; draw(); };
    nav.append(pB, fB, nB);
    b.appendChild(nav);
  };
  draw();
  $('modal-sheet')?.classList.remove('hidden');
}

export function exportCard4UpA4Print(): void {
  const idxs = activeDeck.slides.length >= 2 ? activeDeck.slides.map((_, i) => i) : [activeSlideIdx, activeSlideIdx, activeSlideIdx, activeSlideIdx];
  let W = 1080, H = 1350;
  const cells = idxs.map((i) => {
    const o = buildEduCardHtml(activeDeck, i, false);
    W = o.W; H = o.H;
    return o.html;
  });
  const sc = Math.min((92 * 3.7795) / W, (132 * 3.7795) / H);
  const pages: string[] = [];
  for (let p = 0; p < cells.length; p += 4) {
    const chunk = cells.slice(p, p + 4);
    pages.push(
      '<section class="sheet4">' +
      chunk.map((inner) =>
        '<div class="cell4"><div class="vf" style="width:' + Math.round(W * sc) + 'px;height:' + Math.round(H * sc) + 'px;"><div style="width:' + W + 'px;height:' + H + 'px;transform:scale(' + sc.toFixed(5) + ');transform-origin:top right;position:relative;">' + inner + '</div></div></div>'
      ).join('') +
      '</section>'
    );
  }
  const html =
    '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>' + esc(activeDeck.title) + ' — 4 بطاقات A4</title>' +
    '<style>@page{size:A4 portrait;margin:6mm;}' + cardsCssRaw +
    'body{margin:0;padding:10px;background:#E2E8F0;font-family:Cairo,sans-serif;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}' +
    '.vb{position:sticky;top:0;z-index:50;padding:10px;background:#0F172A;color:#fff;text-align:center;margin-bottom:10px;}.vb button{padding:8px 20px;border:none;border-radius:10px;background:#10B981;color:#fff;font-weight:900;font-family:inherit;cursor:pointer;}' +
    '.sheet4{width:196mm;min-height:278mm;margin:0 auto 12px;background:#fff;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:4mm;padding:4mm;box-sizing:border-box;page-break-after:always;}' +
    '.cell4{border:1px dashed #94A3B8;display:flex;align-items:center;justify-content:center;overflow:hidden;}' +
    '.vf{overflow:hidden;border-radius:10px;}.ec-root{position:relative!important;transform:none!important;}' +
    '@media print{.vb{display:none!important;}body{background:#fff;padding:0;}}</style></head><body>' +
    '<div class="vb"><button type="button" onclick="window.print()">🖨️ طباعة 4 بطاقات في صفحة A4 بخطوط قص</button></div>' +
    pages.join('') + '</body></html>';
  triggerBlobDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), 'Tawhid_4Up_Cards_A4_' + Date.now() + '.html');
  toast('🖨️ تم تجهيز ورقة A4 (4 بطاقات بخطوط قص)!', 'ok');
}

export function loadReviewDeckFromQuestions(title: string, subject: string, qaPairs: Array<{ q: string; a: string }>): void {
  const clean = qaPairs.filter((x) => x.q || x.a).slice(0, 20);
  if (!clean.length) { toast('لا توجد أسئلة كافية لتحويلها إلى بطاقات.', 'warn'); return; }
  pushUndo();
  const slides: EduCardDeck['slides'] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const chunk = clean.slice(i, i + 4);
    slides.push({
      badge: subject || 'بطاقة مراجعة',
      heading: title + (clean.length > 4 ? ' — الجزء ' + (Math.floor(i / 4) + 1) : ''),
      subtitle: 'مراجعة مركّزة لأسئلة الاختبار',
      items: chunk.map((p) => ({ title: p.q, text: p.a })),
      takeaway: 'جرّب الإجابة شفهياً قبل قراءة الحل.'
    });
  }
  activeDeck = {
    id: 'DK_' + Date.now().toString(36),
    title: title || 'بطاقات مراجعة',
    subject: subject || 'عام',
    format: 'qa',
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
  toast('✅ تم تحويل ' + clean.length + ' سؤالاً إلى ' + slides.length + ' بطاقة مراجعة!', 'ok');
}
