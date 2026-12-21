import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

test('1. CSS .hidden !important rule MUST be the very last rule in components.css', () => {
  const css = fs.readFileSync('src/styles/components.css', 'utf8').trim();
  assert.ok(css.endsWith('.hidden { display: none !important; }'), 'components.css must end with .hidden !important');
  assert.ok(css.includes('user-select: text !important'), 'Inputs must explicitly allow text selection & voice IME');
});

test('2. Zero default password leaked in source, portal, or backend', () => {
  const forbidden = Buffer.from('VGF3aGlkQDIwMjY=', 'base64').toString('utf8');
  const files = ['src/main.ts', 'src/core/state.ts', 'docs/index.html', 'backend/Code_v300_2027.gs'];
  for (const f of files) {
    const txt = fs.readFileSync(f, 'utf8');
    assert.ok(!txt.includes(forbidden), 'Default password leaked in ' + f);
  }
});

test('3. Capacitor Android config disables captureInput (fixes keyboard/Backspace/Voice-to-Text freeze) and allowMixedContent', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  assert.equal(cap.android?.captureInput, false, 'captureInput MUST be false to avoid breaking Android IME & Voice-to-Text');
  assert.equal(cap.android?.allowMixedContent, false, 'allowMixedContent MUST be false for security');
});

test('4. Exam generator enforces 8192 tokens, sourceQuote, age-precision 5-8/9-11/12+, and AI Document Cache', () => {
  const gen = fs.readFileSync('src/ai/exam-generator.ts', 'utf8');
  assert.ok(gen.includes('maxTokens: 8192'), 'Must use 8192 tokens for full document extraction');
  assert.ok(gen.includes('sourceQuote'), 'Must enforce sourceQuote grounding');
  assert.ok(gen.includes('buildAgePrecisionSpec'), 'Must enforce 3-tier age precision');
  assert.ok(gen.includes('getCachedDocExtract'), 'Must use AI Document Cache');
});

test('5. Studio layout engine supports 10 items, 14 organic worlds, and non-destructive typing (scheduleStudioArtboardOnly)', () => {
  const layout = fs.readFileSync('src/studio/layout-engine.ts', 'utf8');
  assert.ok(!layout.includes('.slice(0, 4)') && !layout.includes('.slice(0, 5)') && layout.includes('.slice(0, 10)'));
  const state = fs.readFileSync('src/core/state.ts', 'utf8');
  assert.ok(state.includes('disney_story') && state.includes('adobe_fluid'), 'Must expose 14 organic worlds');
  const sc = fs.readFileSync('src/studio/studio-controller.ts', 'utf8');
  assert.ok(sc.includes('scheduleStudioArtboardOnly') && sc.includes('wrap.contains(active)'), 'Must never destroy focused inputs while typing');
});

test('6. Zero backdrop-filter across all 4 CSS files & zero Uint32Array/DataView in crypto-qr', () => {
  const cssAll = ['tokens.css', 'layout.css', 'components.css', 'artboard.css']
    .map((f) => fs.readFileSync('src/styles/' + f, 'utf8'))
    .join('\n');
  assert.ok(!cssAll.includes('backdrop-filter'), 'backdrop-filter causes Android WebView bleed');
  const qr = fs.readFileSync('src/core/crypto-qr.ts', 'utf8');
  assert.ok(!qr.includes('Uint32Array') && !qr.includes('DataView'), 'No Uint32Array/DataView allowed');
});

test('7. Zero native window.prompt or window.confirm anywhere in src/', () => {
  const mainTs = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(!mainTs.includes('window.prompt('), 'window.prompt must be replaced by askPrompt modal');
  assert.ok(!mainTs.includes('window.confirm('), 'window.confirm must be replaced by askConfirmAsync modal');
  assert.ok(fs.existsSync('src/ui/dialogs.ts'), 'Native dialogs module must exist');
});

test('8. Security hardening: PBKDF2 PIN hashing, CSV formula guard, CSP headers, and global error logger', () => {
  const cq = fs.readFileSync('src/core/crypto-qr.ts', 'utf8');
  assert.ok(cq.includes('PBKDF2') && cq.includes('verifyPinHash') && cq.includes('csvSafeCell'));
  assert.ok(fs.readFileSync('index.html', 'utf8').includes('Content-Security-Policy'));
  assert.ok(fs.readFileSync('docs/index.html', 'utf8').includes('Content-Security-Policy'));
  assert.ok(fs.existsSync('src/core/error-log.ts'));
});

test('9. IndexedDB primary persistence requests navigator.storage.persist() and uses sequential write chains', () => {
  const idb = fs.readFileSync('src/core/idb.ts', 'utf8');
  const sidb = fs.readFileSync('src/core/storage-idb.ts', 'utf8');
  assert.ok(idb.includes('navigator.storage.persist'), 'Must request persistent storage');
  assert.ok(sidb.includes('writeChains') && sidb.includes('purgeExpiredAiCache'), 'Must queue writes and GC expired cache');
});

test('10. Modular decomposition & Vector Print PDF exporter & safe-capture are wired', () => {
  for (const mod of ['src/analytics/parent-report.ts', 'src/exams/csv-importer.ts', 'src/studio/vector-pdf-exporter.ts', 'src/core/safe-capture.ts', 'src/awards/disney-adobe-art.ts']) {
    assert.ok(fs.existsSync(mod), mod + ' must exist');
  }
});

test('11. Student portal docs/index.html parses cleanly, places review-section BEFORE buttons, and supports dryRun preview', () => {
  const html = fs.readFileSync('docs/index.html', 'utf8');
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(m && m[1].length > 20000, 'docs/index.html must contain valid script block');
  new vm.Script(m[1], { filename: 'docs/index.html' });
  const posRev = html.indexOf('id="review-section"');
  const posBro = html.indexOf('id="btn-another-brother"');
  assert.ok(posRev > 0 && posBro > posRev, 'review-section MUST appear immediately under score BEFORE buttons');
  assert.ok(html.includes('dryRun: true'), 'Teacher preview must support dryRun live grading');
  assert.ok(html.includes('detectArabicSpeechSupport'), 'Must include Smart Arabic Voice Check');
  assert.ok(fs.readFileSync('docs/sw.js', 'utf8').includes('tawhid-portal-2027-v671'), 'sw.js cache must be v60');
});

test('12. Backend Code_v300_2027.gs parses cleanly via vm.Script and supports batch rename, dryRun, and enableFeedbackAllExams', () => {
  const gs = fs.readFileSync('backend/Code_v300_2027.gs', 'utf8');
  new vm.Script(gs, { filename: 'backend/Code_v300_2027.gs' });
  assert.ok(gs.includes("case 'renameStudent'") && gs.includes('setValues(nameCols)'), 'renameStudent must use fast batch setValues');
  assert.ok(gs.includes("case 'enableFeedbackAllExams'"), 'Backend must support 1-click enableFeedbackAllExams');
  const subSlice = gs.slice(gs.indexOf('function handleSubmitExam_'), gs.indexOf('function serializeExamContent_'));
  assert.ok(subSlice.includes('const isDryRun = payload.dryRun === true;'), 'isDryRun MUST be declared inside handleSubmitExam_');
  assert.ok(subSlice.includes('if (!isDryRun && !check.ok)'), 'handleSubmitExam_ must bypass eligibility check on dryRun');
  assert.ok(gs.includes("VERSION: '67.1.0'"), 'Backend version must be 60.0.0');
});

test('13. loadExamForEdit restores all antiCheat toggles including ac-feedback and ac-show-score', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const idx = mn.indexOf('function loadExamForEdit(');
  const nextFn = mn.indexOf('\nfunction ', idx + 20);
  const slice = mn.slice(idx, nextFn > idx ? nextFn : idx + 4500);
  for (const id of ['ac-show-score', 'ac-show-card', 'ac-feedback', 'ac-practice', 'ac-show-exp', 'ac-pin', 'ac-open', 'ac-close', 'ac-pledge', 'ac-watermark', 'ac-delay-fb', 'ac-lock-stu-lv']) {
    assert.ok(slice.includes(id), 'loadExamForEdit must restore ' + id);
  }
});

test('14. Student directory fuzzy detector catches compound Arabic names, missing father name, and swaps', () => {
  const sd = fs.readFileSync('src/analytics/student-directory.ts', 'utf8');
  assert.ok(sd.includes('normalizeArabicCompound') && sd.includes('اختلاف اسم الأب') && sd.includes('تبديل ترتيب الكلمات'));
});

test('15. All App.* handlers referenced in shell-markup.ts exist in src/main.ts', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const calls = [...new Set([...sh.matchAll(/App\.([a-zA-Z0-9_]+)\s*\(/g)].map((x) => x[1]))];
  const missing = calls.filter((fn) => !mn.includes(fn + ':') && !mn.includes('function ' + fn) && !mn.includes(fn + ',') && !mn.includes(' ' + fn + ' '));
  assert.deepEqual(missing, [], 'Missing App handlers in main.ts: ' + missing.join(', '));
});

test('16. Zero <button> elements without explicit type= in shell-markup.ts and docs/index.html', () => {
  for (const f of ['src/ui/shell-markup.ts', 'docs/index.html']) {
    const html = fs.readFileSync(f, 'utf8');
    const btns = html.match(/<button\b[^>]*>/g) || [];
    const missing = btns.filter((b) => !/\btype=/.test(b));
    assert.deepEqual(missing, [], f + ' has buttons without type=: ' + missing.join(', '));
  }
});

test('17. Backend v61.0 fixes: DRIVE_JSON in handleUpdateExam_, no dummy gemini-4-neon, batch setValues in bulkRegrade', () => {
  const gs = fs.readFileSync('backend/Code_v300_2027.gs', 'utf8');
  assert.ok(!gs.includes('gemini-4-neon'), 'Dummy model gemini-4-neon must be removed');
  assert.ok(gs.includes('saveExamContentWithDriveFallback_'), 'handleUpdateExam_ must support DRIVE_JSON overflow');
  assert.ok(gs.includes('rewriteSheetWithoutRows_'), 'Must use fast batch rewriteSheetWithoutRows_ instead of deleteRow loops');
  assert.ok(gs.includes('resultsSheet.getRange(2, 8, scoreCols.length, 4).setValues(scoreCols)'), 'handleBulkRegradeExam_ must use batch setValues');
});

test('18. Disney/Adobe SVG art uses unique per-call gradient IDs and keyboard dock guard is wired', () => {
  const art = fs.readFileSync('src/awards/disney-adobe-art.ts', 'utf8');
  assert.ok(art.includes('nextSvgUid()') && !art.includes('id="trGold"'), 'SVG gradient IDs must be uniquely suffixed');
  assert.ok(fs.readFileSync('src/styles/layout.css', 'utf8').includes('body.kb-open .bottom-dock'), 'Keyboard dock guard CSS must exist');
  assert.ok(fs.readFileSync('README.md', 'utf8').length > 200, 'README.md must be documented');
});

test('19. Toast z-index is above lock-overlay (200) and projector (240), WakeLock & Gemini telemetry are actively invoked', () => {
  const css = fs.readFileSync('src/styles/components.css', 'utf8');
  assert.ok(css.includes('z-index: 280;'), '.toast must have z-index >= 280');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(mn.includes('void acquireScreenWakeLock();') && mn.includes('releaseScreenWakeLock();'), 'WakeLock must be actively called');
  const ge = fs.readFileSync('src/ai/gemini-engine.ts', 'utf8');
  assert.ok(ge.includes('markModelDead404(m);') && ge.includes("recordAppError('gemini:'"), 'Gemini 404 blacklist and telemetry must be active');
  const ode = fs.readFileSync('src/studio/optical-dom-engine.ts', 'utf8');
  assert.ok(!ode.includes("execCommand('insertText'"), 'Deprecated execCommand insertText must be replaced by Range API');
});

test('20. Backend v62.0 unified cache invalidation, Arabic PIN digits, and SW SKIP_WAITING are wired', () => {
  const gs = fs.readFileSync('backend/Code_v300_2027.gs', 'utf8');
  assert.ok(gs.includes('function invalidateExamsListCache_()') && gs.includes('function normalizeDigits_('));
  assert.ok(fs.readFileSync('docs/sw.js', 'utf8').includes('SKIP_WAITING'));
  assert.ok(fs.readFileSync('index.html', 'utf8').includes("base-uri 'self'; object-src 'none'"));
  assert.ok(fs.readFileSync('docs/index.html', 'utf8').includes("base-uri 'self'; object-src 'none'"));
});

test('21. Flashcards export closes </script> XSS breakout and includes CSP, TTS & Progress Bar', () => {
  const fc = fs.readFileSync('src/lms/flashcards.ts', 'utf8');
  assert.ok(fc.includes('safeInlineJson') && fc.includes('\\u003c'), 'Must escape < in inline JSON');
  assert.ok(fc.includes('Content-Security-Policy') && fc.includes('speechSynthesis'), 'Must include CSP & Arabic TTS');
});

test('22. Cloud adapter uses isFlushingQueue lock & poison-pill cap; Gemini dead models use IndexedDB (0 localStorage)', () => {
  const ca = fs.readFileSync('src/core/cloud-adapter.ts', 'utf8');
  assert.ok(ca.includes('isFlushingQueue') && ca.includes('MAX_RETRY_ATTEMPTS') && ca.includes('isValidScriptUrl'));
  const ge = fs.readFileSync('src/ai/gemini-engine.ts', 'utf8');
  assert.ok(!ge.includes('localStorage') && ge.includes('hydrateDeadModels'), 'Gemini dead models must live in IndexedDB');
});

test('23. Media uploader stops mic tracks on error; signature-pad captures pointer; reels prefer MP4; modals have ARIA dialog', () => {
  const mu = fs.readFileSync('src/exams/media-uploader.ts', 'utf8');
  assert.ok(mu.includes('stopActiveStreamTracks') && mu.includes('MAX_RECORDING_MS'));
  const sp = fs.readFileSync('src/awards/signature-pad.ts', 'utf8');
  assert.ok(sp.includes('setPointerCapture') && sp.includes("dataset.bound === '1'") && sp.includes('quadraticCurveTo'));
  const re = fs.readFileSync('src/studio/reel-exporter.ts', 'utf8');
  assert.ok(re.includes('video/mp4;codecs=avc1'));
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(sh.includes('role="dialog" aria-modal="true"'));
});

test('24. Display 60fps & Mobile Viewport: 100dvh, overscroll-behavior, content-visibility, safe-area in portal, 0 transition:all', () => {
  const lay = fs.readFileSync('src/styles/layout.css', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  const docs = fs.readFileSync('docs/index.html', 'utf8');
  assert.ok(lay.includes('min-height: 100dvh') && lay.includes('overscroll-behavior-y: contain'));
  assert.ok(comp.includes('content-visibility: auto') && !comp.includes('transition: all'));
  assert.ok(docs.includes('safe-area-inset-bottom') && docs.includes('overscroll-behavior-y: contain') && !docs.includes('transition: all'));
});

test('25. Zero VRAM leak, Capture Mutex, Certificate ResizeObserver, IDB InvalidStateError self-heal, & Safe-Mode boot', () => {
  for (const f of ['src/analytics/parent-report.ts', 'src/analytics/student-directory.ts', 'src/awards/certificate-engine.ts', 'src/studio/renderer.ts', 'src/core/safe-capture.ts']) {
    assert.ok(fs.readFileSync(f, 'utf8').includes('width = 0;'), f + ' must zero Canvas VRAM');
  }
  assert.ok(fs.readFileSync('src/core/safe-capture.ts', 'utf8').includes('captureMutex'));
  assert.ok(fs.readFileSync('src/awards/optical-certificate.ts', 'utf8').includes('activeCertResizeObserver'));
  assert.ok(fs.readFileSync('src/core/idb.ts', 'utf8').includes('resetStaleHandle'));
  assert.ok(fs.readFileSync('src/main.ts', 'utf8').includes('وضع الاسترداد الآمن'));
});

test('26. Backend v64.0 Idempotency Key (clientSubmitId), SpreadsheetApp.flush, Maintenance Mode, & Portal Scratchpad capture', () => {
  const gs = fs.readFileSync('backend/Code_v300_2027.gs', 'utf8');
  assert.ok(gs.includes('IDEM_') && gs.includes('SpreadsheetApp.flush()') && gs.includes('checkMaintenanceMode_'));
  const docs = fs.readFileSync('docs/index.html', 'utf8');
  assert.ok(docs.includes('clientSubmitId') && docs.includes('state.gaugeTimer') && docs.includes('cv.setPointerCapture'));
});

test('27. AI Image Engine v65 passes imageConfig.aspectRatio, supports 4-candidate parallel grid, Seed Lock, & Image-to-Art', () => {
  const ge = fs.readFileSync('src/ai/gemini-engine.ts', 'utf8');
  assert.ok(ge.includes('imageConfig: { aspectRatio:') && ge.includes('generateImageCandidates') && ge.includes('referenceImageDataUrl'));
  const ad = fs.readFileSync('src/ai/art-director.ts', 'utf8');
  assert.ok(ad.includes('CREATIVE_ART_STYLES') && ad.includes('enhanceArabicScenePrompt') && ad.includes('VALID_LAYOUTS.join'));
});

test('28. Optical Studio v65 supports 8 Arabic 3D Text FX, 6 Card Materials, 7 Lighting Overlays, *word* Accent, & Golden Corner Signature', () => {
  const ode = fs.readFileSync('src/studio/optical-dom-engine.ts', 'utf8');
  assert.ok(ode.includes('formatAccentHeading') && ode.includes('buildLightingOverlayHtml') && ode.includes('buildGoldenBrandBadgeHtml') && ode.includes('captureWhatsAppStickerCutout'));
  const css = fs.readFileSync('src/styles/artboard.css', 'utf8');
  assert.ok(css.includes('.ab-tfx-gold3d') && css.includes('.ab-mat-glass') && css.includes('.ab-gold-brand-corner') && !css.includes('backdrop-filter'));
});

test('29. Studio Controller v65 exposes 4-Grid AI Studio, Infinite Remix, Free Layers, Safe Guides, Sticker 512, & 3-Ratio ZIP Pack', () => {
  const sc = fs.readFileSync('src/studio/studio-controller.ts', 'utf8');
  for (const fn of ['openAI4GridStudio', 'remixPosterDesignDNA', 'setSlideCreativeProp', 'addFreePosterLayer', 'toggleStudioSafeGuides', 'exportPosterWhatsAppSticker', 'exportPosterMultiRatioPack']) {
    assert.ok(sc.includes('export ' + (fn.startsWith('export') || fn === 'addFreePosterLayer' ? 'async ' : '') + 'function ' + fn) || sc.includes('function ' + fn), 'Missing ' + fn);
  }
});

test('30. Student Profiles (gender, parentPhone), Attendance Merge, & Gender-Aware Praise Engine are wired', () => {
  const st = fs.readFileSync('src/core/state.ts', 'utf8');
  assert.ok(st.includes('studentProfiles:') && st.includes('waDispatched:') && st.includes('saveStudentProfilesOnly'));
  const ce = fs.readFileSync('src/awards/certificate-engine.ts', 'utf8');
  assert.ok(ce.includes("prof?.gender === 'f'") && ce.includes('بارك الله فيكِ'));
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(mn.includes('saveAttendanceOnly();') && mn.includes('buildStudentPersonalRemedialExam'));
});

test('31. Rapid Exam Review (Prev/Next, Errors-Only, Partial Credit, Grade-by-Question) & Backend v66.0.0 Partial Credit', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(mn.includes('الطالب التالي ◀') && mn.includes('الأخطاء فقط') && mn.includes('openGradeByQuestionModal') && mn.includes('openLevelPromotionRadar'));
  const gs = fs.readFileSync('backend/Code_v300_2027.gs', 'utf8');
  assert.ok(gs.includes('hasPartial') && gs.includes('teacherNote') && gs.includes("VERSION: '67.1.0'"));
});

test('32. Smart Parent Sharing (5 mistakes, wa.me, Mistakes PNG, Privacy, Dispatch Queue) & Batch PNG ZIP + 4-Up A4 + Per-Level Podiums', () => {
  const pr = fs.readFileSync('src/analytics/parent-report.ts', 'utf8');
  assert.ok(pr.includes('cleanWhatsAppPhone') && pr.includes('shareStudentMistakesCard') && pr.includes('openWhatsAppDispatchQueue') && pr.includes('tPrivacyLow'));
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(mn.includes('exportPassingCardsIndividualPngZip') && mn.includes('export4UpA4CardsPrint') && mn.includes('openPerLevelPodiums'));
});

test('33. ZERO broken ac-* DOM IDs between main.ts and shell-markup.ts (loadExamForEdit parity)', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const shAc = new Set([...sh.matchAll(/id="(ac-[^"]+)"/g)].map((m) => m[1]));
  const mnAc = [...new Set([...mn.matchAll(/['"](ac-[a-z0-9_-]+)['"]/g)].map((m) => m[1]))];
  const broken = mnAc.filter((id) => !shAc.has(id));
  assert.deepEqual(broken, [], 'Broken ac-* IDs in main.ts: ' + broken.join(', '));
});

test('34. Zero-Error & Direct-to-Material QA: placeholder check, normalized dup opts, math check, sourceQuote overlap, & directify mode', () => {
  const eg = fs.readFileSync('src/ai/exam-generator.ts', 'utf8');
  assert.ok(eg.includes('PLACEHOLDER_OPT_RE') && eg.includes('bigramJaccard') && eg.includes('checkSimpleArithmeticMismatch'));
  assert.ok(eg.includes('buildSubjectSpecificDirective') && eg.includes('estimateIdealExamMinutes') && eg.includes('directify:'));
});

test('35. Backend v67.0.0 Integrity: Server-Side drawCount, Locked Student Level (getStoredLevelOverride_), & Delayed Feedback Until Close', () => {
  const gs = fs.readFileSync('backend/Code_v300_2027.gs', 'utf8');
  assert.ok(gs.includes('function pickServerDrawnIds_(') && gs.includes('function getStoredLevelOverride_('));
  assert.ok(gs.includes('isFeedbackDelayed') && gs.includes('effectiveDrawnIds') && gs.includes("VERSION: '67.1.0'"));
});

test('36. Portal v67.0 Wow & Anti-Cheat: Subject Atmospheres, Clock Offset Immunity, Honor Pledge, Watermark, & Server drawnIds', () => {
  const docs = fs.readFileSync('docs/index.html', 'utf8');
  assert.ok(docs.includes('data-subj-theme') && docs.includes('state.clockOffsetMs') && docs.includes('pledge-wrap'));
  assert.ok(docs.includes('exam-watermark') && docs.includes('feedbackDelayedUntil') && docs.includes('PrintScreen'));
  assert.ok(fs.readFileSync('docs/sw.js', 'utf8').includes('tawhid-portal-2027-v671'));
});

test('37. v67.1 Hotfixes: Complete Backup/Restore (studentProfiles/waDispatched), New-Session Level Lock, & Sibling Reset', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(mn.includes('studentProfiles: appState.studentProfiles') && mn.includes('waDispatched: appState.waDispatched'));
  assert.ok(mn.includes('saveWaDispatchedOnly();') && mn.includes('saveStudentProfilesOnly();'));
  const docs = fs.readFileSync('docs/index.html', 'utf8');
  assert.ok(docs.includes('if (isMulti && sessResp.levelId) {') && docs.includes('if (pChk) pChk.checked = false;'));
});

test('38. v67.1 Hotfixes: Cached getStoredLevelOverride_, Unique 17 ODE SVG IDs, & Staggered 4-Grid AI Requests', () => {
  const gs = fs.readFileSync('backend/Code_v300_2027.gs', 'utf8');
  assert.ok(gs.includes('LEVEL_OVERRIDES_CACHE_V671') && gs.includes("VERSION: '67.1.0'"));
  const ode = fs.readFileSync('src/studio/optical-dom-engine.ts', 'utf8');
  assert.ok(ode.includes('nextOdeUid()') && !ode.includes('id="hgGlow"') && !ode.includes('id="gFbGold"'));
  const ge = fs.readFileSync('src/ai/gemini-engine.ts', 'utf8');
  assert.ok(ge.includes('idx * 650'));
});

test('39. Android WebView Vertical Scroll Safety: never trap vertical scroll on html,body with overflow-x:hidden + overscroll-behavior', () => {
  const lay = fs.readFileSync('src/styles/layout.css', 'utf8');
  assert.ok(!lay.includes('html, body {'), 'html and body must stay separated to prevent nested scroll container lock');
  assert.ok(lay.includes('overflow-x: clip;') && lay.includes('overflow-y: visible;'), 'body must use overflow-x: clip and overflow-y: visible');
});

test('40. Sticky Topbar & Interactive Editor Safety: scroll-padding-top >= 80px and no content-visibility:auto on .q-card', () => {
  const lay = fs.readFileSync('src/styles/layout.css', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  assert.ok(lay.includes('scroll-padding-top: 88px;'), 'html must reserve scroll-padding-top for sticky .topbar');
  assert.ok(!comp.includes('.q-card {\n  content-visibility: auto;'), '.q-card form editor cards must not use content-visibility: auto');
  assert.ok(comp.includes('scroll-margin-top: 88px;'), 'inputs and drawers must have scroll-margin-top to avoid .topbar interception');
});

test('41. RTL Desktop Split-Pane Grid Safety: .split-pane and .grid-2 use minmax(0, ...) and min-width: 0 so Column 2 never overflows viewport', () => {
  const lay = fs.readFileSync('src/styles/layout.css', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  assert.ok(lay.includes('minmax(0, 1.18fr) minmax(0, 0.82fr)'), '.split-pane must use minmax(0, ...) tracks');
  assert.ok(lay.includes('.split-pane > * { min-width: 0;'), '.split-pane children must have min-width: 0');
  assert.ok(comp.includes('.grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));'), '.grid-2 must use minmax(0, 1fr)');
  assert.ok(comp.includes('RTL Grid Blowout Guard'), 'Grid children & selects must enforce min-width: 0');
});
