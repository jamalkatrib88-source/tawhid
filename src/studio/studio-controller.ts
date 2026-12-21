import { appState, POSTER_ARCHS, $, esc, debounce, getPreferredExportQuality, resolveExportPixelRatio } from '../core/state';
import { idbDelete, idbGetAll, idbPut } from '../core/idb';
import { buildPdfUint8FromJpegPages, buildZipUint8, dataUrlToUint8, uint8ToBase64Chunked } from '../core/crypto-qr';
import { copyText, haptic, setBusy, shareBase64File, showAlert, toast, triggerBlobDownload } from '../core/native-bridge';
import { callGeminiSmart, safeParseAIJson } from '../ai/gemini-engine';
import { getCachedStudioScan, setCachedStudioScan } from '../ai/doc-cache';
import { buildDefault3DPrompt, buildStylePrompt, CREATIVE_ART_STYLES, enhanceArabicScenePrompt, generateBackdropQuadGrid, generateCinematicBackdrop, suggestArtDirections } from '../ai/art-director';
import { parseTextToSinglePoster, parseTextToSmartCarousel, dimsForRatio } from './layout-engine';
import { extractPaletteFromImage } from './palette-extractor';
import { CONCEPT_ICONS, ICON_KEYS } from './concept-icons';
import { DIAGRAM_MODES } from './diagram-visuals';
import { ensureFontsLoaded } from './renderer';
import { captureArtboardToDataUrl, captureWhatsAppStickerCutout, mountLiveArtboard } from './optical-dom-engine';
import { exportAnimatedStoryReel } from './reel-exporter';
import { askPrompt } from '../ui/dialogs';
import type { CreativeDirectorMode, DetectedLessonItem, DiagramType, PosterArchId, PosterBrandSigMode, PosterCardMaterial, PosterLightingFx, PosterPhotoLut, PosterScrimMode, PosterSlide, PosterTextFx, StudioProject, VisualSchematicId } from '../core/types';

export function bindStudioTouchGestures(): void {
  // Gesture drag disabled on contenteditable nodes so direct tap-to-edit works cleanly without keyboard conflicts
}

export function renderQuickWorldStrip(): void {
  const w = $('st-quick-worlds'); if (!w) return; w.innerHTML = '';
  POSTER_ARCHS.forEach((a) => {
    const b = document.createElement('button'); b.type = 'button';
    b.className = 'chip-btn' + (appState.studioArch === a.id ? ' active' : '');
    b.textContent = a.name;
    b.onclick = () => {
      haptic();
      appState.studioArch = a.id;
      const dd = $<HTMLSelectElement>('st-arch-sel'); if (dd) dd.value = a.id;
      renderQuickWorldStrip();
      void refreshStudioStage();
    };
    w.appendChild(b);
  });
}

export function setSlideFontScale(val: number): void {
  const sl = appState.studioSlides[appState.studioSlideIdx]; if (!sl) return;
  sl.fontScale = Math.max(0.82, Math.min(1.25, val));
  const lbl = $('st-fscale-lbl'); if (lbl) lbl.textContent = Math.round(sl.fontScale * 100) + '%';
  scheduleStudioRender();
}

export function setStudioArea(area: 'create' | 'gallery'): void {
  appState.studioArea = area;
  $('st-mode-create')?.classList.toggle('active', area === 'create');
  $('st-mode-gallery')?.classList.toggle('active', area === 'gallery');
  $('studio-area-create')?.classList.toggle('hidden', area !== 'create');
  $('studio-area-gallery')?.classList.toggle('hidden', area !== 'gallery');
  if (area === 'gallery') renderProjectsGallery();
}

export function setStudioStep(step: number): void {
  const s = Math.max(1, Math.min(3, Number(step) || 1));
  if (s === 3 && !appState.studioSlides.length) { toast('أنشئ التصور أولاً من الخطوة 2.'); return; }
  appState.studioStep = s;
  appState.studioImmersive = s === 3;
  // Pillar 1 Viewport Reclamation: collapse redundant top chrome on Step 3 so the poster fills 75% of viewport!
  $('st-mode-seg')?.classList.toggle('hidden', s === 3);
  $('st-stepper')?.classList.toggle('hidden', s === 3);

  [1, 2, 3].forEach((k) => {
    $('studio-step-' + k)?.classList.toggle('hidden', k !== s);
    const b = $('st-s' + k + '-btn');
    b?.classList.toggle('active', k === s);
    b?.classList.toggle('done', k < s);
  });
  if (s === 2) renderPosterArchCards();
  if (s === 3) void refreshStudioStage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

export function setStudioOutMode(m: 'single' | 'carousel'): void {
  appState.studioOutMode = m;
  $('st-out-single')?.classList.toggle('active', m === 'single');
  $('st-out-carousel')?.classList.toggle('active', m === 'carousel');
  renderPosterArchCards();
}

export function renderPosterArchCards(): void {
  const g = $('st-arch-grid'); if (!g) return; g.innerHTML = '';
  POSTER_ARCHS.forEach((a) => {
    const b = document.createElement('button'); b.type = 'button';
    b.className = 'arch-card' + (a.light ? ' light' : '') + (appState.studioArch === a.id ? ' active' : '');
    b.style.background = a.g;
    b.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;"><span class="arch-tag">' + a.tag + '</span></div>' +
      '<div style="margin:2px 0 6px;border-radius:8px;overflow:hidden;">' + a.previewSvg + '</div>' +
      '<div><div class="arch-name">' + a.name + '</div><div class="arch-desc">' + a.desc + '</div></div>';
    b.onclick = () => {
      haptic();
      appState.studioArch = a.id;
      const dd = $<HTMLSelectElement>('st-arch-sel');
      if (dd) dd.value = a.id;
      renderPosterArchCards();
      toast('تم اختيار الأسلوب: ' + a.name);
    };
    g.appendChild(b);
  });
}

export function pushStudioHistory(): void {
  appState.studioUndoStack.push(JSON.stringify(appState.studioSlides));
  if (appState.studioUndoStack.length > 25) appState.studioUndoStack.shift();
  appState.studioRedoStack = [];
  updateUndoRedoBtns();
}

export function updateUndoRedoBtns(): void {
  const u = $<HTMLButtonElement>('btn-undo'), r = $<HTMLButtonElement>('btn-redo');
  if (u) u.disabled = appState.studioUndoStack.length === 0;
  if (r) r.disabled = appState.studioRedoStack.length === 0;
}

export function studioUndo(): void {
  if (!appState.studioUndoStack.length) return;
  appState.studioRedoStack.push(JSON.stringify(appState.studioSlides));
  appState.studioSlides = JSON.parse(appState.studioUndoStack.pop()!);
  appState.studioSlideIdx = Math.min(appState.studioSlideIdx, Math.max(0, appState.studioSlides.length - 1));
  updateUndoRedoBtns(); void refreshStudioStage(); toast('تم التراجع.');
}

export function studioRedo(): void {
  if (!appState.studioRedoStack.length) return;
  appState.studioUndoStack.push(JSON.stringify(appState.studioSlides));
  appState.studioSlides = JSON.parse(appState.studioRedoStack.pop()!);
  updateUndoRedoBtns(); void refreshStudioStage(); toast('تمت الإعادة.');
}

export function loadDemoPosterSample(): void {
  const tit = $<HTMLInputElement>('st-title'), sub = $<HTMLInputElement>('st-subject'), txt = $<HTMLTextAreaElement>('st-text');
  if (tit) tit.value = 'اجتنبوا السبع الموبقات';
  if (sub) sub.value = 'التربية الإسلامية • الحديث الشريف';
  if (txt) {
    txt.value =
      '1. الشرك بالله: **أعظم الكبائر** وصرف شيء من العبادة لغير الله.\n' +
      '2. السحر: الاستعانة بالشياطين لإيذاء الناس وهو **كفر مخرج من الملة**.\n' +
      '3. قتل النفس بغير حق: الاعتداء على **الأرواح المعصومة** التي حرّمها الله.\n' +
      '4. أكل الربا: التعامل بـ **الزيادة المحرّمة** في القروض والبيوع.\n' +
      '5. أكل مال اليتيم: التعدّي على **حقوق اليتامى** وأموالهم ظلماً وعدواناً.\n' +
      '6. التولي يوم الزحف: **الفرار من القتال** عند التقاء الصفوف بلا عذر.\n' +
      '7. قذف المحصنات: رمي **العفيفات المؤمنات** بالبهتان والزور دون برهان.';
  }
  generatePosterInstant();
  if (appState.studioSlides[0]) {
    appState.studioSlides[0].takeaway = 'اختبر نفسك الآن: أيّ الموبقات السبع تتعلّق بحفظ المال، وأيّها تتعلّق بحفظ الأعراض؟';
    void refreshStudioStage();
  }
}

export function generatePosterInstant(): void {
  const title = ($<HTMLInputElement>('st-title')?.value || '').trim() || 'ملخّص بصري تعليمي';
  const raw = ($<HTMLTextAreaElement>('st-text')?.value || '').trim();
  const subj = ($<HTMLInputElement>('st-subject')?.value || '').trim() || 'مادة تعليمية';
  if (!raw && !title) { toast('اكتب عنوان الدرس أو نصه أولاً.'); return; }
  pushStudioHistory();
  appState.studioSlides = appState.studioOutMode === 'carousel'
    ? parseTextToSmartCarousel(raw || title, title, subj, $<HTMLSelectElement>('st-slide-count')?.value || 'auto')
    : [parseTextToSinglePoster(raw || title, title, subj)];
  const rSel = $<HTMLSelectElement>('st-ratio');
  if (appState.studioOutMode === 'single' && appState.studioSlides[0].blocks.length >= 6 && rSel && rSel.value === '1:1') {
    rSel.value = '4:5';
  }
  appState.studioSlideIdx = 0;
  setStudioStep(3);
  toast('تم التصميم بكامل العناصر (' + (appState.studioSlides[0].blocks || []).length + ' بطاقات).');
}

export async function generatePosterWithAI(): Promise<void> {
  showAlert('studio-alert', '', '');
  const raw = ($<HTMLTextAreaElement>('st-text')?.value || '').trim();
  const title = ($<HTMLInputElement>('st-title')?.value || '').trim();
  const focus = ($<HTMLTextAreaElement>('st-focus-prompt')?.value || '').trim();
  const selectedLessons = (appState.studioDetectedLessons || []).filter((x) => x.selected);
  if (!appState.studioFiles.length && raw.length < 4 && !title && !focus) {
    toast('أرفق ملفاً أو صورة كتاب أو اكتب موضوع الدرس أولاً.');
    return;
  }
  const media = appState.studioFiles.map((f) => ({ inline_data: { mime_type: f.mimeType, data: f.data } }));
  setBusy(true, 'جارٍ استخراج الدرس وبناء الإنفوغرافيك التعليمي بـ Gemini...');
  try {
    const isCar = appState.studioOutMode === 'carousel';
    const slidePref = $<HTMLSelectElement>('st-slide-count')?.value || 'auto';
    const slideDirective = isCar
      ? (slidePref === 'per_item'
          ? '7) صمّم شريحة غلاف + شريحة مستقلة ومريحة لكل محور من محاور الدرس + شريحة خاتمة وتحدي تذكّر.\n'
          : (Number(slidePref) >= 4
              ? '7) قسّم المحتوى بدقة إلى ' + slidePref + ' شرائح متوازنة (شريحة غلاف + شرائح شرح غير مزدحمة + خلاصة).\n'
              : '7) قسّم المحتوى إلى سلسلة شرائح مريحة (غلاف + 2 إلى 3 نقاط في كل شريحة كحد أقصى حتى لا يزدحم التصميم).\n'))
      : '';

    const selectionDirective = [
      selectedLessons.length
        ? 'توجيه استخراج انتقائي صارم: ركّز حصراً على هذه الدروس/الأجزاء التي اختارها المعلم من الملف المرفق وتجاهل بقية الملف تماماً:\n' +
          selectedLessons.map((l, i) => (i + 1) + '. ' + l.title + (l.scope ? (' (' + l.scope + ')') : '')).join('\n')
        : '',
      focus
        ? 'طلب المعلم الخاص حول ما يريد استخراجه تحديداً:\n' + focus
        : ''
    ].filter(Boolean).join('\n\n');

    const countRule =
      'قواعد تربوية وبصرية صارمة (مخالفتها خطأ فادح):\n' +
      '1) استنتج تلقائياً من الملف المرفق عنوان الدرس (title) والمادة (subject) والصف (grade) بدقة إذا لم يكتبها المعلم.\n' +
      '2) حافظ على العدد الدقيق لكل العناصر دون دمج أو حذف (مثال: السبع الموبقات = 7 بطاقات منفصلة، حتى 10).\n' +
      '3) يُمنع منعاً باتاً كتابة عناوين جوفاء مثل "النقطة الأولى" أو "المحور الأول" — اجعل عنوان كل بطاقة هو المفهوم الحقيقي المختصر.\n' +
      '4) اجعل الشرح مكثفاً وواضحاً (8–16 كلمة) وميّز الكلمة المفتاحية بوضعها بين **نجمتين**، وأضف لكل بطاقة حقل "example" بمثال واقعي قصير يرسّخ الفهم (أو اتركه فارغاً إن لم يلزم).\n' +
      '5) اختر لكل شريحة أنسب مخطط بصري شارح "diagramType" من: flow_arrows (مسار خطوات بأسهم)، compare_vs (مقارنة VS)، mind_map (خريطة مفاهيم مركزية)، cause_effect (قاعدة ومثال/سبب ونتيجة بأسهم)، hierarchy_steps (سلم متدرج)، visual_cards (بطاقات بصرية). واختر أنسب رسم توضيحي "visualId" من: process, cycle, balance, pyramid, tree, timeline, spotlight, shield_warn, none.\n' +
      '6) اختر لكل بطاقة قيمة "icon" من: shield, warning, spark, book, scale, heart, sun, globe, compass, star, flame, leaf, award, eye, clock, target, coins, sword, users, check, brain, flask, calculator, pen, graduation, trophy, rocket, atom, chart, laptop, moon, lightbulb, layers, mic, flag, key, microscope, dna, palette, scroll, mosque, mountain, droplet, battery, magnet, puzzle, bell, gift, crown, anchor.\n' +
      '7) اجعل حقل "takeaway" سؤال استرجاع نشط ذكي يختبر فهم الطالب للدرس في 10 ثوانٍ.';

    const ctxStr = [
      selectionDirective,
      title ? ('عنوان الدرس: ' + title) : '',
      raw ? ('نص إضافي من المعلم:\n' + raw) : ''
    ].filter(Boolean).join('\n\n');

    const pr = isCar
      ? ('أنت مدير فني ومصمم إنفوغرافيك تعليمي عالمي.\n' + countRule + '\n' + slideDirective + 'أرجع JSON فقط:\n{"title":"","subject":"","grade":"","slides":[{"layout":"cover","diagramType":"flow_arrows","visualId":"process","tag":"","heading":"","subtitle":"","heroStat":"","blocks":[{"title":"","text":"","example":"","icon":"shield"}],"takeaway":""}]}\n' + ctxStr)
      : ('أنت مدير فني ومصمم إنفوغرافيك تعليمي عالمي.\n' + countRule + '\nأرجع JSON فقط:\n{"title":"","subject":"","grade":"","diagramType":"flow_arrows","visualId":"process","tag":"","heading":"","subtitle":"","heroStat":"","blocks":[{"title":"","text":"","example":"","icon":"shield"}],"takeaway":""}\n' + ctxStr);

    const res = await callGeminiSmart([{ text: pr }, ...media], { isJson: true, maxTokens: 16384, onProgress: (m) => setBusy(true, m) });
    const p = safeParseAIJson<Record<string, unknown>>(res.text);
    if (!p) throw new Error('لم يُرجع الذكاء الاصطناعي بنية صالحة.');

    // Auto-fill Title / Subject / Grade inputs cleanly from AI output!
    const setIfBlank = (id: string, val: unknown) => {
      const el = $<HTMLInputElement>(id);
      const s = String(val || '').trim();
      if (el && s && !el.value.trim()) el.value = s;
    };
    setIfBlank('st-title', p.title || p.heading);
    setIfBlank('st-subject', p.subject || p.tag);
    setIfBlank('st-grade', p.grade);

    pushStudioHistory();
    if (isCar && Array.isArray(p.slides) && p.slides.length) {
      appState.studioSlides = (p.slides as Partial<PosterSlide>[]).map((sl) => ({
        layout: sl.layout || 'slide',
        diagramType: sl.diagramType || 'auto',
        visualId: sl.visualId || 'auto',
        tag: sl.tag || String(p.subject || ''),
        heading: sl.heading || '',
        subtitle: sl.subtitle || '',
        heroStat: sl.heroStat || '',
        blocks: Array.isArray(sl.blocks) ? sl.blocks.slice(0, 10) : [],
        takeaway: sl.takeaway || ''
      }));
    } else {
      const bks = Array.isArray(p.blocks) ? (p.blocks as PosterSlide['blocks']).slice(0, 10) : [];
      appState.studioSlides = [{
        layout: 'single',
        diagramType: (p.diagramType as DiagramType) || 'auto',
        visualId: (p.visualId as VisualSchematicId) || 'auto',
        tag: String(p.tag || p.subject || 'مرجع بصري'),
        heading: String(p.heading || p.title || title || 'ملخص الدرس'),
        subtitle: String(p.subtitle || ''),
        heroStat: String(p.heroStat || (bks.length + ' محاور')),
        blocks: bks,
        takeaway: String(p.takeaway || '')
      }];
      const rSel = $<HTMLSelectElement>('st-ratio');
      if (bks.length >= 6 && rSel && rSel.value === '1:1') rSel.value = '4:5';
    }
    appState.studioSlideIdx = 0;
    setStudioStep(3);
    toast('اكتمل الإخراج البصري (' + (appState.studioSlides[0].blocks || []).length + ' بطاقة) عبر ' + res.model);
  } catch (err) {
    showAlert('studio-alert', 'bad', (err as Error).message || 'تعذّر التوليد بـ AI.');
  } finally { setBusy(false); }
}

/**
 * AI Art Director + Direct In-App 3D Cinematic Backdrop Generation!
 */
export async function runAIArtDirector(): Promise<void> {
  const topic = ($<HTMLInputElement>('st-title')?.value || '').trim() || 'درس تعليمي';
  const subj = ($<HTMLInputElement>('st-subject')?.value || '').trim();
  const ratio = ($<HTMLSelectElement>('st-ratio')?.value) || '4:5';
  const titleEl = $('ms-title'), bodyEl = $('ms-body');
  setBusy(true, 'وكيل المخرج الفني يقترح 3 تصورات سينمائية 3D لدرسك...');
  try {
    const concepts = await suggestArtDirections(topic, subj, ratio);
    if (titleEl && bodyEl) {
      titleEl.textContent = 'وكيل المخرج الفني — 3 تصورات 3D لـ: ' + topic.slice(0, 26);
      bodyEl.innerHTML = '<p class="muted" style="margin-bottom:10px;">اختر فكرة سينمائية لتوليد مشهدها ثلاثي الأبعاد ودمجه مع البوستر فوراً:</p>';
      concepts.forEach((c) => {
        const card = document.createElement('div'); card.className = 'q-card';
        card.innerHTML = '<div style="font-weight:900;color:var(--accent);margin-bottom:4px;font-size:0.9rem;">' + esc(c.title) + '</div>' +
          '<div class="muted" style="margin-bottom:9px;">' + esc(c.metaphor) + '</div>';
        const row = document.createElement('div'); row.className = 'btn-row';
        const bGen = document.createElement('button'); bGen.type = 'button'; bGen.className = 'btn btn-gold btn-xs';
        bGen.textContent = 'توليد المشهد 3D وإخراج البوستر';
        bGen.onclick = () => {
          $('modal-sheet')?.classList.add('hidden');
          void applyDirectAI3DBackdrop(c.imagePrompt, c.recommendedLayout);
        };
        const bCopy = document.createElement('button'); bCopy.type = 'button'; bCopy.className = 'btn btn-outline btn-xs';
        bCopy.textContent = 'نسخ الوصف لـ Gemini Neon';
        bCopy.onclick = () => void copyText(c.imagePrompt, 'تم نسخ الوصف الاحترافي — الصقه في تطبيق Gemini المدفوع!');
        row.append(bGen, bCopy); card.appendChild(row); bodyEl.appendChild(card);
      });
      $('modal-sheet')?.classList.remove('hidden');
    }
  } catch (err) {
    showAlert('studio-alert', 'bad', (err as Error).message);
  } finally { setBusy(false); }
}

export async function applyDirectAI3DBackdrop(customPrompt?: string, layoutHint?: PosterArchId): Promise<void> {
  showAlert('studio-alert', '', '');
  const topic = ($<HTMLInputElement>('st-title')?.value || '').trim() || 'درس تعليمي';
  const ratio = ($<HTMLSelectElement>('st-ratio')?.value) || '4:5';
  const prompt = customPrompt || buildDefault3DPrompt(topic, ratio);
  setBusy(true, 'جارٍ توليد المشهد السينمائي 3D بالذكاء الاصطناعي...');
  try {
    const { dataUrl, provider } = await generateCinematicBackdrop(prompt, ratio, (m) => setBusy(true, m));
    await setStudioBackdropDataUrl(dataUrl);
    if (layoutHint && POSTER_ARCHS.some((a) => a.id === layoutHint)) appState.studioArch = layoutHint;
    else appState.studioArch = 'keynote_3d';
    const dd = $<HTMLSelectElement>('st-arch-sel'); if (dd) dd.value = appState.studioArch;

    // Auto-build slides if we were on Step 2 so the user IMMEDIATELY sees their new 3D poster on Step 3!
    if (!appState.studioSlides.length) {
      const raw = ($<HTMLTextAreaElement>('st-text')?.value || '').trim();
      const subj = ($<HTMLInputElement>('st-subject')?.value || '').trim() || 'مرجع بصري';
      appState.studioSlides = appState.studioOutMode === 'carousel'
        ? parseTextToSmartCarousel(raw || topic, topic, subj, $<HTMLSelectElement>('st-slide-count')?.value || 'auto')
        : [parseTextToSinglePoster(raw || topic, topic, subj)];
      appState.studioSlideIdx = 0;
    }
    setStudioStep(3);
    await refreshStudioStage();
    toast('تم توليد المشهد السينمائي 3D (' + provider + ') واستخراج ألوانه تلقائياً!');
  } catch (err) {
    showAlert('studio-alert', 'bad', (err as Error).message);
    toast((err as Error).message);
  } finally { setBusy(false); }
}

export async function setStudioBackdropDataUrl(dataUrl: string): Promise<void> {
  appState.studioBgDataUrl = dataUrl;
  const img = await new Promise<HTMLImageElement>((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = dataUrl; });
  appState.studioBgImg = img;
  appState.extractedPalette = extractPaletteFromImage(img);
  await idbPut('kv', { key: 'studio_bg', dataUrl });
}

export async function clearStudioBgImage(): Promise<void> {
  appState.studioBgImg = null; appState.studioBgDataUrl = ''; appState.extractedPalette = null;
  await idbDelete('kv', 'studio_bg');
  toast('تمت إزالة المشهد الخلفي.');
  if (appState.studioSlides.length) await refreshStudioStage();
}

export function copyNeonScenePrompt(): void {
  const topic = ($<HTMLInputElement>('st-title')?.value || '').trim() || 'درس تعليمي';
  const ratio = ($<HTMLSelectElement>('st-ratio')?.value) || '4:5';
  void copyText(buildDefault3DPrompt(topic, ratio), 'تم نسخ وصف المشهد 3D — الصقه في تطبيق Gemini المدفوع ثم أدرج الصورة هنا.');
}

export async function refreshStudioStage(skipEditorSync = false): Promise<void> {
  if (!appState.studioSlides.length) return;
  await ensureFontsLoaded();
  if (appState.studioSlideIdx >= appState.studioSlides.length) appState.studioSlideIdx = appState.studioSlides.length - 1;
  const tot = appState.studioSlides.length, idx = appState.studioSlideIdx;
  const cnt = $('st-counter'); if (cnt) cnt.textContent = (idx + 1) + ' من ' + tot;
  $('st-pager')?.classList.toggle('hidden', tot <= 1);
  $('st-dots')?.classList.toggle('hidden', tot <= 1);
  $('st-multi-row')?.classList.toggle('hidden', tot <= 1);
  const pl = $('st-pager-lbl'); if (pl) pl.textContent = 'شريحة ' + (idx + 1) + ' من ' + tot;

  const dots = $('st-dots');
  if (dots) {
    dots.innerHTML = '';
    for (let i = 0; i < tot; i++) {
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'dot-btn' + (i === idx ? ' active' : ''); b.textContent = String(i + 1);
      b.onclick = () => { appState.studioSlideIdx = i; void refreshStudioStage(); };
      dots.appendChild(b);
    }
  }

  renderQuickWorldStrip();
  renderStudioDiagramStrip();
  mountLiveArtboard(idx, () => pushStudioHistory(), () => syncSlideEditorInputs());
  if (!skipEditorSync) syncSlideEditorInputs();
  updateUndoRedoBtns();
}
export const scheduleStudioRender = debounce(() => { void refreshStudioStage(false); }, 180);
export const scheduleStudioArtboardOnly = debounce(() => { void refreshStudioStage(true); }, 260);

export function toggleStudioDrawer(name: '' | 'edit' | 'style' | 'director'): void {
  haptic();
  appState.studioDrawer = appState.studioDrawer === name ? '' : name;
  $('st-drawer-edit')?.classList.toggle('hidden', appState.studioDrawer !== 'edit');
  $('st-drawer-style')?.classList.toggle('hidden', appState.studioDrawer !== 'style');
  $('st-drawer-director')?.classList.toggle('hidden', appState.studioDrawer !== 'director');
  $('dock-edit')?.classList.toggle('active', appState.studioDrawer === 'edit');
  $('dock-style')?.classList.toggle('active', appState.studioDrawer === 'style');
  if (appState.studioDrawer) {
    const targetId = appState.studioDrawer === 'edit'
      ? 'st-drawer-edit'
      : appState.studioDrawer === 'style'
        ? 'st-drawer-style'
        : 'st-drawer-director';
    const targetEl = $(targetId);
    if (targetEl && typeof targetEl.scrollIntoView === 'function') {
      requestAnimationFrame(() => targetEl.scrollIntoView({ behavior: 'auto', block: 'start' }));
    }
  }
}

export function syncSlideEditorInputs(): void {
  const sl = appState.studioSlides[appState.studioSlideIdx]; if (!sl) return;
  const active = document.activeElement as HTMLElement | null;
  const setV = (id: string, v: string) => {
    const el = $<HTMLInputElement>(id);
    if (el && el !== active) el.value = v;
  };
  setV('pe-tag', sl.tag || ''); setV('pe-stat', sl.heroStat || '');
  setV('pe-heading', sl.heading || ''); setV('pe-subtitle', sl.subtitle || ''); setV('pe-takeaway', sl.takeaway || '');
  const vsel = $<HTMLSelectElement>('st-visual-sel'); if (vsel && vsel !== active) vsel.value = sl.visualId || 'auto';
  const setSel = (id: string, val: string) => { const el = $<HTMLSelectElement>(id); if (el && el !== active) el.value = val; };
  setSel('st-title-font', sl.titleFont || '');
  setSel('st-text-fx', sl.textFx || 'none');
  setSel('st-light-fx', sl.lightingFx || 'none');
  setSel('st-card-mat', sl.cardMaterial || 'default');
  setSel('st-photo-lut', sl.photoLut || 'none');
  setSel('st-scrim-mode', sl.scrimMode || 'smart_local');
  setSel('st-bg-focus', sl.bgFocusY || 'center');
  setSel('st-brand-sig', sl.brandSignatureMode || 'school');
  const wrap = $('pe-blocks-wrap');
  if (!wrap) return;
  if (active && wrap.contains(active)) return;
  wrap.innerHTML = '';
  (sl.blocks || []).forEach((bk, bi) => {
    const d = document.createElement('div'); d.className = 'q-card';
    const hd = document.createElement('div'); hd.className = 'card-hd'; hd.style.marginBottom = '6px';
    hd.innerHTML = '<span class="badge b-accent">بطاقة ' + (bi + 1) + '</span>';
    const del = document.createElement('button'); del.type = 'button'; del.className = 'btn btn-danger btn-xs'; del.textContent = 'حذف';
    del.onclick = () => { pushStudioHistory(); sl.blocks.splice(bi, 1); void refreshStudioStage(); };
    const actGrp = document.createElement('div'); actGrp.style.cssText = 'display:flex;gap:4px;flex-wrap:wrap;';
    const upBtn = document.createElement('button'); upBtn.type = 'button'; upBtn.className = 'btn btn-outline btn-xs'; upBtn.textContent = '▲';
    upBtn.onclick = () => { if (bi > 0) { pushStudioHistory(); const t = sl.blocks[bi - 1]; sl.blocks[bi - 1] = sl.blocks[bi]; sl.blocks[bi] = t; void refreshStudioStage(); } };
    const dnBtn = document.createElement('button'); dnBtn.type = 'button'; dnBtn.className = 'btn btn-outline btn-xs'; dnBtn.textContent = '▼';
    dnBtn.onclick = () => { if (bi < sl.blocks.length - 1) { pushStudioHistory(); const t = sl.blocks[bi + 1]; sl.blocks[bi + 1] = sl.blocks[bi]; sl.blocks[bi] = t; void refreshStudioStage(); } };
    const icoBtn = document.createElement('button'); icoBtn.type = 'button'; icoBtn.className = 'btn btn-outline btn-xs';
    icoBtn.textContent = bk.icon ? ('أيقونة: ' + bk.icon) : 'أيقونة (50)';
    icoBtn.onclick = () => openBlockIconPicker(bi);
    actGrp.append(upBtn, dnBtn, icoBtn, del);
    hd.appendChild(actGrp);
    const tIn = document.createElement('input'); tIn.className = 'input'; tIn.style.marginBottom = '6px'; tIn.placeholder = 'عنوان البطاقة...'; tIn.value = bk.title || '';
    tIn.oninput = () => { bk.title = tIn.value; scheduleStudioArtboardOnly(); };
    const bIn = document.createElement('textarea'); bIn.className = 'textarea'; bIn.style.cssText = 'min-height:52px;margin-bottom:6px;'; bIn.placeholder = 'الشرح المختصر...'; bIn.value = bk.text || '';
    bIn.oninput = () => { bk.text = bIn.value; scheduleStudioArtboardOnly(); };
    const exIn = document.createElement('input'); exIn.className = 'input'; exIn.placeholder = 'مثال تطبيقي قصير (اختياري)...'; exIn.value = bk.example || '';
    exIn.oninput = () => { bk.example = exIn.value; scheduleStudioArtboardOnly(); };
    d.append(hd, tIn, bIn, exIn); wrap.appendChild(d);
  });
}

export function resetSlideOffsets(): void {
  const sl = appState.studioSlides[appState.studioSlideIdx];
  if (!sl) return;
  sl.offsetX = 0; sl.offsetY = 0; sl.fontScale = 1;
  void refreshStudioStage(); toast('تمت إعادة توسيط التكوين.');
}

export async function saveProjectToGallery(): Promise<void> {
  if (!appState.studioSlides.length) return;
  setBusy(true, 'جارٍ حفظ المشروع وصورته المصغّرة...');
  try {
    const cap = await captureArtboardToDataUrl(appState.studioSlideIdx, 'image/jpeg', 0.6);
    appState.studioPreviewUrl = cap.dataUrl;
    const proj: StudioProject = {
      id: 'P_' + Date.now().toString(36),
      title: ($<HTMLInputElement>('st-title')?.value || '').trim() || appState.studioSlides[0].heading || 'مشروع بدون عنوان',
      subject: ($<HTMLInputElement>('st-subject')?.value || '').trim(),
      arch: appState.studioArch,
      ratio: ($<HTMLSelectElement>('st-ratio')?.value) || '4:5',
      outMode: appState.studioOutMode,
      slides: JSON.parse(JSON.stringify(appState.studioSlides)),
      bgDataUrl: appState.studioBgDataUrl || '',
      thumb: cap.dataUrl,
      savedAt: new Date().toLocaleDateString('ar-SY')
    };
    await idbPut('projects', proj);
    await loadSavedProjects();
    toast('تم حفظ المشروع في معرضك الدائم (IndexedDB).');
  } finally { setBusy(false); }
}

export async function loadSavedProjects(): Promise<void> {
  const all = await idbGetAll<StudioProject>('projects');
  appState.savedProjects = all.sort((a, b) => String(b.id).localeCompare(String(a.id)));
  const gc = $('gal-count'); if (gc) gc.textContent = String(appState.savedProjects.length);
}

export function renderProjectsGallery(): void {
  const w = $('gallery-list'); if (!w) return; w.innerHTML = '';
  if (!appState.savedProjects.length) {
    w.innerHTML = '<div class="empty" style="grid-column:1/-1;">معرضك فارغ — اضغط «حفظ بالمعرض» بعد أي تصميم.</div>';
    return;
  }
  appState.savedProjects.forEach((p) => {
    const item = document.createElement('div'); item.className = 'gal-item';
    const im = document.createElement('img'); im.className = 'gal-thumb'; im.src = p.thumb || '';
    im.onclick = () => void openSavedProject(p);
    const meta = document.createElement('div'); meta.className = 'gal-meta';
    meta.innerHTML = '<div class="gal-t">' + esc(p.title) + '</div>';
    const row = document.createElement('div'); row.className = 'btn-row';
    const bOpen = document.createElement('button'); bOpen.type = 'button'; bOpen.className = 'btn btn-primary btn-xs'; bOpen.textContent = 'فتح';
    bOpen.onclick = () => void openSavedProject(p);
    const bDel = document.createElement('button'); bDel.type = 'button'; bDel.className = 'btn btn-danger btn-xs'; bDel.textContent = 'حذف';
    bDel.onclick = async () => { await idbDelete('projects', p.id); await loadSavedProjects(); renderProjectsGallery(); };
    row.append(bOpen, bDel); meta.appendChild(row); item.append(im, meta); w.appendChild(item);
  });
}

async function openSavedProject(p: StudioProject): Promise<void> {
  const tit = $<HTMLInputElement>('st-title'), sub = $<HTMLInputElement>('st-subject'), rat = $<HTMLSelectElement>('st-ratio');
  if (tit) tit.value = p.title; if (sub) sub.value = p.subject; if (rat) rat.value = p.ratio || '4:5';
  appState.studioArch = p.arch || 'swiss_editorial'; appState.studioOutMode = p.outMode || 'single';
  appState.studioSlides = JSON.parse(JSON.stringify(p.slides || [])); appState.studioSlideIdx = 0;
  if (p.bgDataUrl) await setStudioBackdropDataUrl(p.bgDataUrl);
  else { appState.studioBgImg = null; appState.studioBgDataUrl = ''; }
  setStudioArea('create'); setStudioStep(3); toast('تم فتح المشروع.');
}

function currentStudioExportRatio(): { pr: number; label: string } {
  const q = getPreferredExportQuality('st-export-res');
  const { W, H } = dimsForRatio($<HTMLSelectElement>('st-ratio')?.value || '4:5');
  const pr = resolveExportPixelRatio(W, H, q);
  return { pr, label: q.toUpperCase() };
}

export async function sharePosterPng(): Promise<void> {
  const { pr, label } = currentStudioExportRatio();
  setBusy(true, 'جارٍ تصدير الصورة بدقة ' + label + ' فائقة (Optical Engine)...');
  try {
    const out = await captureArtboardToDataUrl(appState.studioSlideIdx, 'image/png', pr);
    appState.studioPreviewUrl = out.dataUrl;
    setBusy(false);
    toast('جاهزة بدقة ' + out.W + '×' + out.H + ' (' + label + ')');
    await shareBase64File('Tawhid_Poster_' + label + '_' + out.W + 'x' + out.H + '.png', out.dataUrl.split(',')[1], 'image/png', appState.settings.schoolName, ($<HTMLInputElement>('st-title')?.value) || appState.settings.schoolName);
  } catch (_) { setBusy(false); toast('تعذّرت مشاركة الصورة.'); }
}

export async function downloadPosterPng(): Promise<void> {
  const { pr, label } = currentStudioExportRatio();
  setBusy(true, 'جارٍ تصيير الصورة بدقة ' + label + ' فائقة...');
  try {
    const out = await captureArtboardToDataUrl(appState.studioSlideIdx, 'image/png', pr);
    appState.studioPreviewUrl = out.dataUrl;
    triggerBlobDownload(new Blob([dataUrlToUint8(out.dataUrl) as BlobPart], { type: 'image/png' }), 'Tawhid_Poster_' + label + '_' + out.W + 'x' + out.H + '.png');
    toast('تم حفظ الصورة بدقة حقيقية: ' + out.W + '×' + out.H + ' (' + label + ') ✓');
  } finally { setBusy(false); }
}

export async function sharePosterPdf(allSlides: boolean): Promise<void> {
  const q = getPreferredExportQuality('st-export-res');
  const { W, H } = dimsForRatio($<HTMLSelectElement>('st-ratio')?.value || '4:5');
  const pr = Math.min(resolveExportPixelRatio(W, H, q), allSlides ? 3.2 : 4.5);
  setBusy(true, 'جارٍ بناء ملف PDF فائق الوضوح (' + q.toUpperCase() + ' — 0% ضغط)...');
  try {
    const idxs = allSlides ? appState.studioSlides.map((_, i) => i) : [appState.studioSlideIdx];
    const pages: Array<{ bytes: Uint8Array; w: number; h: number }> = [];
    for (const i of idxs) {
      const o = await captureArtboardToDataUrl(i, 'image/jpeg', pr);
      pages.push({ bytes: dataUrlToUint8(o.dataUrl), w: o.W, h: o.H });
    }
    const pdf = buildPdfUint8FromJpegPages(pages);
    setBusy(false);
    await shareBase64File('Tawhid_Poster_' + q.toUpperCase() + '.pdf', uint8ToBase64Chunked(pdf), 'application/pdf', appState.settings.schoolName, 'ملف PDF فائق الوضوح');
  } catch (_) { setBusy(false); toast('تعذّر تصدير PDF.'); }
}

export async function downloadPosterZip(): Promise<void> {
  const { pr, label } = currentStudioExportRatio();
  const safePr = Math.min(pr, 4.5);
  setBusy(true, 'جارٍ تصيير وضغط جميع الشرائح بدقة ' + label + '...');
  try {
    const files: Array<{ name: string; bytes: Uint8Array }> = [];
    for (let i = 0; i < appState.studioSlides.length; i++) {
      const o = await captureArtboardToDataUrl(i, 'image/png', safePr);
      files.push({ name: 'slide_' + (i + 1) + '.png', bytes: dataUrlToUint8(o.dataUrl) });
    }
    const zip = buildZipUint8(files);
    setBusy(false);
    triggerBlobDownload(new Blob([zip as BlobPart], { type: 'application/zip' }), 'Tawhid_Slides_4K_2027.zip');
    toast('تم تصدير ملف ZIP بدقة 4K.');
  } catch (_) { setBusy(false); toast('تعذّر إنشاء ZIP.'); }
}

export async function captureCurrentZoomUrl(): Promise<string> {
  const o = await captureArtboardToDataUrl(appState.studioSlideIdx, 'image/png', 1.6);
  appState.studioPreviewUrl = o.dataUrl;
  return o.dataUrl;
}

export function startNewPosterProject(): void {
  appState.studioSlides = [];
  appState.studioSlideIdx = 0;
  appState.studioFiles = [];
  appState.studioDetectedLessons = [];
  appState.studioFocusPrompt = '';
  appState.studioUndoStack = [];
  appState.studioRedoStack = [];
  ['st-title', 'st-text', 'st-subject', 'st-grade', 'st-focus-prompt'].forEach((id) => {
    const el = $<HTMLInputElement>(id); if (el) el.value = '';
  });
  renderStudioFileChips();
  renderDetectedLessons();
  setStudioArea('create');
  setStudioStep(1);
  toast('بدء مشروع جديد.');
}

export function renderStudioFileChips(): void {
  const w = $('st-files-chips'); if (!w) return; w.innerHTML = '';
  appState.studioFiles.forEach((f, i) => {
    const d = document.createElement('div'); d.className = 'file-chip';
    d.innerHTML = '<span>' + esc(f.name) + ' (' + f.sizeKB + ' KB)</span>';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-danger btn-xs'; b.textContent = 'حذف';
    b.onclick = () => { appState.studioFiles.splice(i, 1); renderStudioFileChips(); };
    d.appendChild(b); w.appendChild(d);
  });
}

export function addPosterBlock(): void {
  const sl = appState.studioSlides[appState.studioSlideIdx]; if (!sl) return;
  pushStudioHistory();
  if (!Array.isArray(sl.blocks)) sl.blocks = [];
  sl.blocks.push({ title: 'محور جديد', text: 'اكتب الفكرة المركّزة هنا...' });
  void refreshStudioStage();
}

export function addPosterSlide(): void {
  pushStudioHistory();
  appState.studioSlides.push({
    layout: 'slide',
    tag: ($<HTMLInputElement>('st-subject')?.value) || 'شرح',
    heading: 'شريحة جديدة', subtitle: '', heroStat: '',
    blocks: [{ title: 'نقطة رئيسية', text: 'اكتب الشرح هنا...' }],
    takeaway: ''
  });
  appState.studioSlideIdx = appState.studioSlides.length - 1;
  void refreshStudioStage();
}

export function deletePosterSlide(): void {
  if (appState.studioSlides.length <= 1) { toast('يجب بقاء شريحة واحدة على الأقل.'); return; }
  pushStudioHistory();
  appState.studioSlides.splice(appState.studioSlideIdx, 1);
  appState.studioSlideIdx = Math.max(0, appState.studioSlideIdx - 1);
  void refreshStudioStage();
}


export function setBrandMoodColors(primary: string, accent: string): void {
  appState.customBrandPrimary = primary;
  appState.customBrandAccent = accent;
  const pIn = $<HTMLInputElement>('st-col-pri'), aIn = $<HTMLInputElement>('st-col-acc');
  if (pIn && primary) pIn.value = primary;
  if (aIn && accent) aIn.value = accent;
  scheduleStudioRender();
  toast(primary ? 'تم تطبيق المزاج اللوني المخصّص.' : 'تمت استعادة ألوان النظام الأصلية.');
}

export async function exportStudioReel(): Promise<void> {
  if (!appState.studioSlides.length) { toast('أنشئ بوستراً أو سلسلة شرائح أولاً.'); return; }
  await exportAnimatedStoryReel(undefined, 'Tawhid_Poster_Reel');
}


export function toggleStudioElement(key: 'showHeader' | 'showStatBox' | 'showTakeaway' | 'showSignature', val: boolean): void {
  if (!appState.studioElements) {
    appState.studioElements = { showHeader: true, showStatBox: true, showTakeaway: true, showSignature: true };
  }
  appState.studioElements[key] = val;
  scheduleStudioRender();
}

export function exportPosterToExamDraft(onReady?: () => void): void {
  const slides = appState.studioSlides || [];
  if (!slides.length) {
    toast('صمّم بوستراً أولاً قبل تحويله إلى اختبار.');
    return;
  }
  const title = ($<HTMLInputElement>('st-title')?.value || slides[0].heading || 'اختبار الدرس').trim();
  const subject = ($<HTMLInputElement>('st-subject')?.value || slides[0].tag || '').trim();
  const grade = ($<HTMLInputElement>('st-grade')?.value || '').trim();

  const lines: string[] = [];
  slides.forEach((sl) => {
    if (sl.heading) lines.push(sl.heading);
    if (sl.subtitle) lines.push(sl.subtitle);
    (sl.blocks || []).forEach((bk, i) => {
      const cleanT = String(bk.title || '').replace(/\*\*/g, '');
      const cleanB = String(bk.text || '').replace(/\*\*/g, '');
      lines.push((i + 1) + '. ' + cleanT + (cleanB ? ': ' + cleanB : ''));
    });
    if (sl.takeaway) lines.push('خلاصة: ' + String(sl.takeaway).replace(/\*\*/g, ''));
  });

  const exTitle = $<HTMLInputElement>('ex-title');
  const exSubj = $<HTMLInputElement>('ex-subject');
  const exGrade = $<HTMLInputElement>('ex-grade');
  const exSrc = $<HTMLTextAreaElement>('ex-source');
  if (exTitle) exTitle.value = title;
  if (exSubj && subject) exSubj.value = subject;
  if (exGrade && grade) exGrade.value = grade;
  if (exSrc) exSrc.value = lines.filter(Boolean).join('\n');

  onReady?.();
  toast('تم نقل محتوى البوستر إلى صانع الاختبارات بنجاح! اضغط «توليد أسئلة» الآن.');
}


export function openBlockIconPicker(blockIdx: number): void {
  const sl = appState.studioSlides[appState.studioSlideIdx];
  if (!sl || !sl.blocks || !sl.blocks[blockIdx]) return;
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = 'اختر أيقونة للبطاقة ' + (blockIdx + 1) + ' (50 أيقونة تعليمية)';
  b.innerHTML = '';
  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(5,1fr);gap:8px;';
  ICON_KEYS.forEach((key) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn ' + (sl.blocks[blockIdx].icon === key ? 'btn-primary' : 'btn-outline');
    btn.style.cssText = 'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:10px 4px;border-radius:14px;';
    btn.innerHTML = (CONCEPT_ICONS[key] || '') + '<span style="font-size:0.65rem;opacity:0.85;">' + key + '</span>';
    btn.onclick = () => {
      pushStudioHistory();
      sl.blocks[blockIdx].icon = key;
      $('modal-sheet')?.classList.add('hidden');
      void refreshStudioStage();
      toast('تم تعيين الأيقونة: ' + key);
    };
    grid.appendChild(btn);
  });
  b.appendChild(grid);
  $('modal-sheet')?.classList.remove('hidden');
}

export function movePosterSlide(dir: -1 | 1): void {
  const idx = appState.studioSlideIdx;
  const target = idx + dir;
  if (target < 0 || target >= appState.studioSlides.length) {
    toast(dir < 0 ? 'هذه هي الشريحة الأولى بالفعل.' : 'هذه هي الشريحة الأخيرة بالفعل.');
    return;
  }
  pushStudioHistory();
  const tmp = appState.studioSlides[idx];
  appState.studioSlides[idx] = appState.studioSlides[target];
  appState.studioSlides[target] = tmp;
  appState.studioSlideIdx = target;
  void refreshStudioStage();
  toast('تم نقل الشريحة إلى الموضع ' + (target + 1) + '.');
}

export function duplicatePosterSlide(): void {
  const cur = appState.studioSlides[appState.studioSlideIdx];
  if (!cur) return;
  pushStudioHistory();
  const clone = JSON.parse(JSON.stringify(cur)) as PosterSlide;
  appState.studioSlides.splice(appState.studioSlideIdx + 1, 0, clone);
  appState.studioSlideIdx += 1;
  void refreshStudioStage();
  toast('تم نسخ الشريحة بنجاح (' + appState.studioSlides.length + ' شرائح).');
}


export function renderDetectedLessons(): void {
  const box = $('st-detected-lessons');
  const wrap = $('st-detected-wrap');
  if (!box || !wrap) return;
  const list = appState.studioDetectedLessons || [];
  wrap.classList.toggle('hidden', !list.length);
  box.innerHTML = '';
  list.forEach((item, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip-btn' + (item.selected ? ' active' : '');
    b.style.cssText = 'text-align:right;white-space:normal;line-height:1.35;padding:7px 11px;';
    b.textContent = (item.selected ? '✓ ' : '+ ') + item.title + (item.scope ? (' (' + item.scope + ')') : '');
    b.onclick = () => toggleDetectedLesson(idx);
    box.appendChild(b);
  });
}

export function toggleDetectedLesson(idx: number): void {
  const item = appState.studioDetectedLessons[idx];
  if (!item) return;
  haptic();
  item.selected = !item.selected;
  renderDetectedLessons();
  const chosen = appState.studioDetectedLessons.filter((x) => x.selected);
  const tit = $<HTMLInputElement>('st-title');
  if (tit && chosen.length === 1) tit.value = chosen[0].title;
}

export function setStudioFocusPreset(promptText: string): void {
  haptic();
  const el = $<HTMLTextAreaElement>('st-focus-prompt');
  if (!el) return;
  const cur = el.value.trim();
  if (!cur) el.value = promptText;
  else if (!cur.includes(promptText)) el.value = cur + ' — ' + promptText;
  toast('تمت إضافة توجيه الاستخراج.');
}

export async function scanStudioFilesWithAI(): Promise<void> {
  if (!appState.studioFiles.length) {
    toast('ارفع ملف PDF أو صورة كتاب أولاً ليقرأه الذكاء تلقائياً.');
    return;
  }
  const hasKey = !!String(appState.settings.geminiKey || '').trim() || appState.settings.useServerGeminiKey;
  if (!hasKey) {
    toast('أدخل مفتاح Gemini في الإعدادات لتفعيل التعبئة التلقائية من الملف.');
    return;
  }
  const cachedScan = await getCachedStudioScan(appState.studioFiles);
  if (cachedScan) {
    const setV = (id: string, val?: string) => { const el = $<HTMLInputElement>(id); if (el && val && val.trim()) el.value = val.trim(); };
    setV('st-title', cachedScan.title);
    setV('st-subject', cachedScan.subject);
    setV('st-grade', cachedScan.grade);
    appState.studioDetectedLessons = (cachedScan.lessons || []).slice(0, 10).map((l, i): DetectedLessonItem => ({
      title: l.title, scope: l.scope, summary: l.summary, selected: cachedScan.lessons.length === 1 && i === 0
    }));
    renderDetectedLessons();
    showAlert('studio-alert', 'ok', '⚡ تم استرجاع فهرس الملف والعنوان والمادة من الذاكرة المحلية فوراً بدون استهلاك رصيد!');
    toast('تمت التعبئة من الذاكرة الذكية فوراً ⚡');
    return;
  }

  const media = appState.studioFiles.map((f) => ({ inline_data: { mime_type: f.mimeType, data: f.data } }));
  setBusy(true, 'جارٍ قراءة الملف واكتشاف العنوان والمادة والدروس تلقائياً...');
  try {
    const pr =
      'افحص الملف أو الصور المرفقة بسرعة ودقة واستخرج الفهرس والمعلومات الأساسية فقط:\n' +
      '1) title: عنوان رئيسي مختصر للمحتوى.\n' +
      '2) subject: المادة الدراسية.\n' +
      '3) grade: الصف أو الفئة العمرية إن وُجدت.\n' +
      '4) lessons: قائمة الدروس أو العناوين الفرعية الموجودة داخل الملف (من 1 إلى 10 عناصر) ليختار المعلم منها درساً محدداً فقط بدل تحويل كامل الملف.\n' +
      'أرجع JSON صالحاً فقط:\n' +
      '{"title":"","subject":"","grade":"","lessons":[{"title":"اسم الدرس","scope":"الصفحة أو القسم","summary":"سطر مختصر"}]}';

    const res = await callGeminiSmart([{ text: pr }, ...media], {
      isJson: true,
      maxTokens: 4096,
      temperature: 0.1,
      timeoutMs: 65000,
      onProgress: (m) => setBusy(true, 'قراءة الملف تلقائياً — ' + m)
    });
    const parsed = safeParseAIJson<{
      title?: string;
      subject?: string;
      grade?: string;
      lessons?: Array<{ title?: string; scope?: string; summary?: string }>;
    }>(res.text);

    if (!parsed) throw new Error('تعذّر استخراج بيانات الملف.');
    const setV = (id: string, val?: string) => {
      const el = $<HTMLInputElement>(id);
      if (el && val && val.trim()) el.value = val.trim();
    };
    setV('st-title', parsed.title);
    setV('st-subject', parsed.subject);
    setV('st-grade', parsed.grade);

    const rawLessons = Array.isArray(parsed.lessons) ? parsed.lessons : [];
    appState.studioDetectedLessons = rawLessons
      .filter((l) => l && l.title && String(l.title).trim())
      .slice(0, 10)
      .map((l, i): DetectedLessonItem => ({
        title: String(l.title || '').trim(),
        scope: String(l.scope || '').trim(),
        summary: String(l.summary || '').trim(),
        selected: rawLessons.length === 1 && i === 0
      }));
    await setCachedStudioScan(appState.studioFiles, {
      title: parsed.title,
      subject: parsed.subject,
      grade: parsed.grade,
      lessons: appState.studioDetectedLessons.map((l) => ({ title: l.title, scope: l.scope, summary: l.summary }))
    });
    renderDetectedLessons();
    showAlert(
      'studio-alert',
      'ok',
      'تمت قراءة الملف وتعبئة الحقول تلقائياً (' +
        (parsed.subject || 'الدرس') +
        '). ' +
        (appState.studioDetectedLessons.length > 1
          ? 'اختر الدرس المطلوب فقط من القائمة أدناه أو اكتب طلبك الخاص ثم اضغط «توليد البطاقات».'
          : 'اضغط «توليد البطاقات بالذكاء» مباشرة!')
    );
    toast('تمت قراءة الملف وتعبئة البيانات تلقائياً ✓');
  } catch (err) {
    showAlert('studio-alert', 'warn', 'تم إرفاق الملف بنجاح، لكن تعذّر المسح التلقائي السريع: ' + (err as Error).message);
  } finally {
    setBusy(false);
  }
}

export function renderStudioDiagramStrip(): void {
  const bar = $('st-diagram-strip');
  const sl = appState.studioSlides[appState.studioSlideIdx];
  if (!bar || !sl) return;
  bar.innerHTML = '';
  const cur = sl.diagramType || 'auto';
  DIAGRAM_MODES.forEach((m) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip-btn' + (cur === m.id ? ' active' : '');
    b.textContent = m.label;
    b.onclick = () => setSlideDiagramType(m.id);
    bar.appendChild(b);
  });
}

export function setSlideDiagramType(dt: DiagramType): void {
  const sl = appState.studioSlides[appState.studioSlideIdx];
  if (!sl) return;
  haptic();
  pushStudioHistory();
  sl.diagramType = dt;
  renderStudioDiagramStrip();
  void refreshStudioStage();
  toast('تم تغيير المخطط البصري للشريحة.');
}

export function setSlideVisualSchematic(vid: VisualSchematicId): void {
  const sl = appState.studioSlides[appState.studioSlideIdx];
  if (!sl) return;
  haptic();
  pushStudioHistory();
  sl.visualId = vid;
  void refreshStudioStage();
  toast(vid === 'none' ? 'تم إخفاء الرسم العلوي لتكبير النص.' : 'تم تحديث الرسم التوضيحي للدرس.');
}

// ==================== v65.0 CREATIVE AI POSTER STUDIO CONTROLLERS ====================

export function setSlideCreativeProp(prop: string, val: string): void {
  const sl = appState.studioSlides[appState.studioSlideIdx];
  if (!sl) return;
  pushStudioHistory();
  if (prop === 'titleFont') sl.titleFont = val || undefined;
  else if (prop === 'textFx') sl.textFx = (val || 'none') as PosterTextFx;
  else if (prop === 'lightingFx') sl.lightingFx = (val || 'none') as PosterLightingFx;
  else if (prop === 'cardMaterial') sl.cardMaterial = (val || 'default') as PosterCardMaterial;
  else if (prop === 'photoLut') sl.photoLut = (val || 'none') as PosterPhotoLut;
  else if (prop === 'scrimMode') sl.scrimMode = (val || 'smart_local') as PosterScrimMode;
  else if (prop === 'bgFocusY') sl.bgFocusY = (val === 'top' || val === 'bottom' ? val : 'center');
  else if (prop === 'brandSignatureMode') sl.brandSignatureMode = (val || 'school') as PosterBrandSigMode;
  void refreshStudioStage(true);
}

export function toggleStudioSafeGuides(on?: boolean): void {
  appState.studioSafeGuides = typeof on === 'boolean' ? on : !appState.studioSafeGuides;
  toast(appState.studioSafeGuides ? 'تم إظهار خطوط أمان فيسبوك وريلز (لا تظهر في التصدير).' : 'تم إخفاء خطوط الأمان.');
  void refreshStudioStage(true);
}

export function remixPosterDesignDNA(): void {
  const sl = appState.studioSlides[appState.studioSlideIdx];
  if (!sl) { toast('أنشئ بوستراً أولاً ثم جرّب الخلطة الإبداعية.'); return; }
  pushStudioHistory();
  haptic();

  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const worlds: PosterArchId[] = [
    'keynote_3d', 'swiss_editorial', 'visual_explainer', 'arabic_editorial',
    'heritage_gold', 'visual_roadmap', 'bento_modern', 'minimal_pastel',
    'bold_typo', 'dark_neon_pro', 'infographic_ribbon', 'chalkboard_pro',
    'disney_story', 'adobe_fluid'
  ];
  const brightPalettes: Array<[string, string]> = [
    ['#F5C451', '#F97316'], ['#DC2626', '#F5C451'], ['#F97316', '#FDE047'],
    ['#38BDF8', '#F5C451'], ['#10B981', '#FBBF24'], ['#EC4899', '#F59E0B'],
    ['#A855F7', '#FACC15'], ['#0EA5E9', '#F43F5E'], ['#D4A037', '#FFF5CC']
  ];
  const textFxs: PosterTextFx[] = ['gold3d', 'chrome', 'neon', 'glass', 'extrude', 'mural', 'none'];
  const lights: PosterLightingFx[] = ['rim', 'godrays', 'bokeh', 'aurora', 'gold_dust', 'none'];
  const mats: PosterCardMaterial[] = ['glass', 'clay', 'metal', 'paper', 'outline', 'default'];
  const titleFonts = ['Aref Ruqaa', 'Amiri', 'Reem Kufi', 'Cairo', 'Tajawal'];

  if (!appState.studioRemixLockBg) {
    appState.studioArch = pick(worlds);
    const dd = $<HTMLSelectElement>('st-arch-sel');
    if (dd) dd.value = appState.studioArch;
    const [p, a] = pick(brightPalettes);
    appState.customBrandPrimary = p;
    appState.customBrandAccent = a;
    sl.lightingFx = pick(lights);
    sl.cardMaterial = pick(mats);
  }
  if (!appState.studioRemixLockFont) {
    sl.titleFont = pick(titleFonts);
    sl.textFx = pick(textFxs);
  }
  sl.scrimMode = 'smart_local';
  void refreshStudioStage(false);
  toast('🎲 تم تطبيق خلطة إبداعية جديدة! اضغط مجدداً لتوليفة أخرى لا نهائية.');
}

export async function addFreePosterLayer(): Promise<void> {
  const sl = appState.studioSlides[appState.studioSlideIdx];
  if (!sl) { toast('أنشئ بوستراً أولاً.'); return; }
  const txt = await askPrompt({
    title: 'إضافة شارة أو نص حر عائم',
    message: 'اكتب العبارة أو الشارة (مثلاً: «حكمة اليوم ✨» أو «حصري 2027» أو «مراجعة شاملة»):',
    defaultValue: 'فكرة ذهبية ✨',
    placeholder: 'اكتب النص هنا...',
    okText: 'إضافة للبوستر'
  });
  if (!txt || !txt.trim()) return;
  pushStudioHistory();
  if (!Array.isArray(sl.customLayers)) sl.customLayers = [];
  const count = sl.customLayers.length;
  sl.customLayers.push({
    id: 'FL_' + Date.now(),
    text: txt.trim().slice(0, 60),
    x: 24 + ((count * 17) % 52),
    y: 16 + ((count * 13) % 58),
    size: 26,
    color: '#FFFBEB',
    bg: 'rgba(15, 23, 42, 0.86)',
    rotate: count % 2 === 0 ? -3 : 3
  });
  void refreshStudioStage(true);
  toast('تمت إضافة الطبقة الحرة بنجاح ✓');
}

export function clearFreePosterLayers(): void {
  const sl = appState.studioSlides[appState.studioSlideIdx];
  if (!sl || !sl.customLayers?.length) { toast('لا توجد طبقات حرة لمسحها.'); return; }
  pushStudioHistory();
  sl.customLayers = [];
  void refreshStudioStage(true);
  toast('تم مسح الطبقات الحرة من هذه الشريحة.');
}

export async function applyStyleBackdropToSlide(
  dataUrl: string,
  styleId: string,
  perSlideOnly: boolean,
  seed?: number
): Promise<void> {
  const style = CREATIVE_ART_STYLES.find((s) => s.id === styleId);
  if (seed) appState.studioLockedSeed = seed;

  if (perSlideOnly && appState.studioSlides[appState.studioSlideIdx]) {
    pushStudioHistory();
    const sl = appState.studioSlides[appState.studioSlideIdx];
    sl.bgDataUrl = dataUrl;
    if (style) {
      sl.textFx = style.textFx;
      sl.lightingFx = style.lightingFx;
      sl.cardMaterial = style.cardMaterial;
      sl.scrimMode = 'smart_local';
    }
    const img = await new Promise<HTMLImageElement>((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = dataUrl; });
    appState.extractedPalette = extractPaletteFromImage(img);
  } else {
    await setStudioBackdropDataUrl(dataUrl);
    if (style) {
      appState.studioArch = style.layout;
      const dd = $<HTMLSelectElement>('st-arch-sel'); if (dd) dd.value = style.layout;
      appState.customBrandPrimary = style.primary;
      appState.customBrandAccent = style.accent;
      const sl = appState.studioSlides[appState.studioSlideIdx];
      if (sl) {
        sl.bgDataUrl = undefined;
        sl.textFx = style.textFx;
        sl.lightingFx = style.lightingFx;
        sl.cardMaterial = style.cardMaterial;
        sl.scrimMode = 'smart_local';
      }
    }
  }
  if (!appState.studioSlides.length) {
    const topic = ($<HTMLInputElement>('st-title')?.value || '').trim() || 'بوستر إبداعي';
    const raw = ($<HTMLTextAreaElement>('st-text')?.value || '').trim();
    const subj = ($<HTMLInputElement>('st-subject')?.value || '').trim() || 'إبداع';
    appState.studioSlides = [parseTextToSinglePoster(raw || topic, topic, subj)];
    appState.studioSlideIdx = 0;
  }
  setStudioStep(3);
  await refreshStudioStage(false);
}

export function openAI4GridStudio(): void {
  const titleEl = $('ms-title'), bodyEl = $('ms-body');
  if (!titleEl || !bodyEl) return;
  const topic = ($<HTMLInputElement>('st-title')?.value || appState.studioSlides[appState.studioSlideIdx]?.heading || '').trim();
  const ratio = $<HTMLSelectElement>('st-ratio')?.value || '4:5';

  titleEl.textContent = '🎨 استوديو الذكاء الصنعي (4 بدائل + 20 مدرسة فنية)';
  bodyEl.innerHTML = '';

  const wrap = document.createElement('div');
  wrap.innerHTML =
    '<div class="field"><label>صف فكرة الصورة بالعربية (سيحوّلها الذكاء لوصف سينمائي 8K):</label>' +
    '<textarea id="ai4-idea" class="textarea" rows="2" placeholder="مثال: الصبر مفتاح الفرج بإضاءة ذهبية دافئة وباب معماري مضيء...">' + esc(topic) + '</textarea></div>' +
    '<div class="grid-2">' +
    '<div class="field"><label>المدرسة الفنية (20 أسلوباً)</label><select id="ai4-style" class="select">' +
    CREATIVE_ART_STYLES.map((s) => '<option value="' + s.id + '">' + esc(s.name) + ' (' + esc(s.tag) + ')</option>').join('') +
    '</select></div>' +
    '<div class="field"><label>نمط الإخراج والضوابط</label><select id="ai4-mode" class="select">' +
    '<option value="abstract">تجريدي معماري نظيف</option>' +
    '<option value="quote_editorial">بوستر حكمة واقتباس مشرق</option>' +
    '<option value="mural_3d">جدارية فنية ونحت 3D</option>' +
    '<option value="story_modest">قصة تربوية (بضوابط محتشمة)</option>' +
    '</select></div></div>' +
    '<div class="grid-2">' +
    '<div class="field"><label>قفل البذرة Seed (لتوحيد السلسلة)</label><input id="ai4-seed" class="input ltr" dir="ltr" inputmode="numeric" type="number" placeholder="تلقائي" value="' + (appState.studioLockedSeed || '') + '" /></div>' +
    '<div class="field"><label>تطبيق الصورة على:</label><select id="ai4-scope" class="select"><option value="all">المشروع كاملاً</option><option value="slide">هذه الشريحة فقط</option></select></div>' +
    '</div>';

  const btnRow = document.createElement('div');
  btnRow.className = 'btn-row';
  btnRow.style.marginBottom = '10px';

  const gridHost = document.createElement('div');
  gridHost.id = 'ai4-results-grid';
  gridHost.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;';

  const btnGen4 = document.createElement('button');
  btnGen4.type = 'button';
  btnGen4.className = 'btn btn-gold btn-sm';
  btnGen4.textContent = '✨ ولّد 4 بدائل فنية للمقارنة';
  btnGen4.onclick = async () => {
    const idea = ($<HTMLTextAreaElement>('ai4-idea')?.value || '').trim() || 'إبداع ومعرفة';
    const styleId = $<HTMLSelectElement>('ai4-style')?.value || 'glass_arch';
    const mode = ($<HTMLSelectElement>('ai4-mode')?.value || 'abstract') as CreativeDirectorMode;
    const seedNum = Number($<HTMLInputElement>('ai4-seed')?.value || '0') || undefined;
    const perSlide = ($<HTMLSelectElement>('ai4-scope')?.value) === 'slide';
    setBusy(true, 'جارٍ ترجمة الفكرة لوصف سينمائي وتوليد 4 بدائل فنية...');
    try {
      const enhancedPrompt = await enhanceArabicScenePrompt(idea, styleId, mode, ratio);
      const cands = await generateBackdropQuadGrid(enhancedPrompt, ratio, seedNum, (m) => setBusy(true, m));
      gridHost.innerHTML = '';
      cands.forEach((cand) => {
        const card = document.createElement('div');
        card.className = 'q-card';
        card.style.padding = '6px';
        card.style.marginBottom = '0';
        const img = document.createElement('img');
        img.src = cand.dataUrl;
        img.alt = cand.label;
        img.style.cssText = 'width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:10px;display:block;margin-bottom:6px;';
        const cap = document.createElement('div');
        cap.className = 'muted';
        cap.style.cssText = 'font-size:0.72rem;font-weight:800;margin-bottom:5px;text-align:center;';
        cap.textContent = cand.label + ' • #' + cand.seed;
        const pickBtn = document.createElement('button');
        pickBtn.type = 'button';
        pickBtn.className = 'btn btn-primary btn-block btn-xs';
        pickBtn.textContent = '✓ اعتماد هذه الصورة';
        pickBtn.onclick = async () => {
          $('modal-sheet')?.classList.add('hidden');
          await applyStyleBackdropToSlide(cand.dataUrl, styleId, perSlide, cand.seed);
          toast('تم اعتماد الصورة الفنية وتنسيق ألوان البوستر تلقائياً ✓');
        };
        card.append(img, cap, pickBtn);
        gridHost.appendChild(card);
      });
      toast('تم توليد ' + cands.length + ' بدائل فنية — اختر الأجمل!');
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const btnTransform = document.createElement('button');
  btnTransform.type = 'button';
  btnTransform.className = 'btn btn-outline btn-sm';
  btnTransform.textContent = '🖼️ حوّل الخلفية الحالية للوحة فنية';
  btnTransform.onclick = async () => {
    const curBg = appState.studioSlides[appState.studioSlideIdx]?.bgDataUrl || appState.studioBgDataUrl;
    if (!curBg) { toast('ارفع صورة من هاتفك أولاً ثم اضغط لتحويلها إلى لوحة فنية.'); return; }
    const idea = ($<HTMLTextAreaElement>('ai4-idea')?.value || '').trim() || 'تحويل فني مبهر';
    const styleId = $<HTMLSelectElement>('ai4-style')?.value || 'glass_arch';
    const mode = ($<HTMLSelectElement>('ai4-mode')?.value || 'abstract') as CreativeDirectorMode;
    const perSlide = ($<HTMLSelectElement>('ai4-scope')?.value) === 'slide';
    setBusy(true, 'جارٍ تحويل صورتك إلى عمل فني بالذكاء الصنعي...');
    try {
      const { prompt } = buildStylePrompt(idea, styleId, ratio, mode);
      const out = await generateCinematicBackdrop(
        'Transform the attached reference image into this exact artistic style while preserving its core composition and leaving clean space for Arabic title: ' + prompt,
        ratio,
        (m) => setBusy(true, m),
        { referenceImageDataUrl: curBg }
      );
      $('modal-sheet')?.classList.add('hidden');
      await applyStyleBackdropToSlide(out.dataUrl, styleId, perSlide, out.seed);
      toast('تم تحويل صورتك إلى عمل فني بنجاح (' + out.provider + ') ✓');
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  btnRow.append(btnGen4, btnTransform);
  wrap.append(btnRow, gridHost);
  bodyEl.appendChild(wrap);
  $('modal-sheet')?.classList.remove('hidden');
}

export async function exportPosterWhatsAppSticker(): Promise<void> {
  if (!appState.studioSlides.length) { toast('أنشئ بوستراً أو حكمة أولاً.'); return; }
  setBusy(true, 'جارٍ تجهيز ملصق واتساب الشفاف (512×512 PNG)...');
  try {
    const dataUrl = await captureWhatsAppStickerCutout(appState.studioSlideIdx);
    setBusy(false);
    const fname = 'Tawhid_Sticker_512_' + Date.now() + '.png';
    const shared = await shareBase64File(fname, dataUrl.split(',')[1], 'image/png', 'ملصق واتساب', 'ملصق واتساب شفاف 512×512');
    if (!shared) {
      triggerBlobDownload(new Blob([dataUrlToUint8(dataUrl) as BlobPart], { type: 'image/png' }), fname);
    }
    toast('تم تجهيز ملصق واتساب 512×512 الشفاف بنجاح ✓');
  } catch (err) {
    setBusy(false);
    toast('تعذّر تصدير الملصق: ' + (err as Error).message);
  }
}

export async function exportPosterMultiRatioPack(): Promise<void> {
  if (!appState.studioSlides.length) { toast('أنشئ بوستراً أولاً.'); return; }
  const sel = $<HTMLSelectElement>('st-ratio');
  const origRatio = sel?.value || '4:5';
  const packRatios: Array<{ r: string; name: string }> = [
    { r: '1:1', name: '01_Facebook_Square_1x1.png' },
    { r: '4:5', name: '02_Portrait_Feed_4x5.png' },
    { r: '9:16', name: '03_Story_Reels_9x16.png' }
  ];
  setBusy(true, 'جارٍ تكييف وتصدير البوستر بـ 3 مقاسات متقنة (ZIP)...');
  try {
    const files: Array<{ name: string; bytes: Uint8Array }> = [];
    for (let i = 0; i < packRatios.length; i++) {
      const item = packRatios[i];
      setBusy(true, 'جارٍ تصيير المقاس (' + (i + 1) + '/3): ' + item.r + '...');
      if (sel) sel.value = item.r;
      const out = await captureArtboardToDataUrl(appState.studioSlideIdx, 'image/png', 2);
      files.push({ name: item.name, bytes: dataUrlToUint8(out.dataUrl) });
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 20)));
    }
    if (sel) sel.value = origRatio;
    const zipBytes = buildZipUint8(files);
    const fname = 'Tawhid_MultiRatio_Pack_' + Date.now() + '.zip';
    setBusy(false);
    const shared = await shareBase64File(fname, uint8ToBase64Chunked(zipBytes), 'application/zip', 'حزمة 3 مقاسات', 'حزمة النشر (1:1 + 4:5 + 9:16)');
    if (!shared) triggerBlobDownload(new Blob([zipBytes as BlobPart], { type: 'application/zip' }), fname);
    toast('تم تصدير حزمة الـ 3 مقاسات بنجاح ✓');
  } catch (err) {
    if (sel) sel.value = origRatio;
    setBusy(false);
    toast('تعذّر تصدير حزمة المقاسات: ' + (err as Error).message);
  }
}
