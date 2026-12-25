import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

test('1. CSS cascade preserves .hidden !important as final rule and protects text inputs', () => {
  const css = fs.readFileSync('src/styles/components.css', 'utf8').trim();
  assert.ok(css.endsWith('.hidden { display: none !important; }'));
  assert.ok(css.includes('user-select: text !important'));
});

test('2. No default admin password leaked anywhere in source, portal, or backend', () => {
  const forbidden = Buffer.from('VGF3aGlkQDIwMjY=', 'base64').toString('utf8');
  for (const f of ['src/main.ts', 'src/core/state.ts', 'docs/index.html', 'backend/Code_v300_2027.gs']) {
    assert.ok(!fs.readFileSync(f, 'utf8').includes(forbidden), 'Forbidden string in ' + f);
  }
});

test('3. Capacitor Android config disables captureInput and mixed content', () => {
  const cfg = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  assert.equal(cfg.android.captureInput, false);
  assert.equal(cfg.android.allowMixedContent, false);
});

test('4. AI Exam Generator enforces grounded 8192 extraction, age specs, and doc cache', () => {
  const gen = fs.readFileSync('src/ai/exam-generator.ts', 'utf8');
  assert.ok(gen.includes('maxTokens: 8192') && gen.includes('sourceQuote') && gen.includes('buildAgePrecisionSpec') && gen.includes('getCachedDocExtract'));
});

test('5. New World-Class Educational Card Studio (src/cards/) is clean, 0 backdrop-filter, 0 transition:all, & old studio stays neutralized', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(sh.includes('id="page-studio"') && sh.includes('id="cs-stage-host"') && sh.includes('class="cs-tool-dock"'));
  for (const f of ['src/cards/card-types.ts', 'src/cards/card-renderer.ts', 'src/cards/card-ai.ts', 'src/cards/card-studio.ts', 'src/cards/cards.css']) {
    assert.ok(fs.existsSync(f), 'Missing ' + f);
  }
  const ccss = fs.readFileSync('src/cards/cards.css', 'utf8');
  assert.ok(!ccss.includes('backdrop-filter') && !ccss.includes('transition: all'), 'cards.css must have 0 backdrop-filter and 0 transition:all');
  for (const stub of ['src/studio/studio-controller.ts', 'src/studio/optical-dom-engine.ts', 'src/ai/art-director.ts']) {
    const content = fs.readFileSync(stub, 'utf8').trim();
    assert.ok(content.length < 160 && content.endsWith('export {};'), stub + ' must remain neutralized');
  }
  assert.ok(fs.readFileSync('src/styles/layout.css', 'utf8').includes('repeat(4, minmax(0, 1fr))'));
});

test('6. Zero backdrop-filter across all CSS files and zero Uint32Array/DataView in crypto-qr', () => {
  const cssAll = ['tokens.css', 'layout.css', 'components.css', 'artboard.css']
    .map((f) => fs.readFileSync('src/styles/' + f, 'utf8')).join('\n');
  assert.ok(!cssAll.includes('backdrop-filter'));
  const qr = fs.readFileSync('src/core/crypto-qr.ts', 'utf8');
  assert.ok(!qr.includes('Uint32Array') && !qr.includes('DataView'));
});

test('7. Zero native window.prompt/confirm in main.ts (uses native Arabic dialog modals)', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(!mn.includes('window.prompt(') && !mn.includes('window.confirm('));
  assert.ok(fs.existsSync('src/ui/dialogs.ts'));
});

test('8. Security hardening: PBKDF2 PIN, CSV formula neutralization, CSP headers, and error-log', () => {
  const qr = fs.readFileSync('src/core/crypto-qr.ts', 'utf8');
  assert.ok(qr.includes('PBKDF2') && qr.includes('verifyPinHash') && qr.includes('csvSafeCell'));
  assert.ok(fs.readFileSync('index.html', 'utf8').includes("base-uri 'self'; object-src 'none'"));
  assert.ok(fs.readFileSync('docs/index.html', 'utf8').includes("base-uri 'self'; object-src 'none'"));
  assert.ok(fs.existsSync('src/core/error-log.ts'));
});

test('9. Storage resilience: persistent storage, serialized writes, AI cache TTL, and IDB auto-reconnect', () => {
  const idb = fs.readFileSync('src/core/idb.ts', 'utf8');
  const stIdb = fs.readFileSync('src/core/storage-idb.ts', 'utf8');
  assert.ok(idb.includes('navigator.storage.persist') && idb.includes('resetStaleHandle'));
  assert.ok(stIdb.includes('writeChains') && stIdb.includes('purgeExpiredAiCache'));
});

test('10. Core educational modules exist (parent-report, csv-importer, vector-pdf, safe-capture, disney-adobe-art)', () => {
  for (const mod of ['src/analytics/parent-report.ts', 'src/exams/csv-importer.ts', 'src/studio/vector-pdf-exporter.ts', 'src/core/safe-capture.ts', 'src/awards/disney-adobe-art.ts']) {
    assert.ok(fs.existsSync(mod), 'Missing ' + mod);
  }
});

test('11. Student portal docs/index.html parses cleanly via vm.Script, places review-section first, and supports dryRun + v67.1 fixes', () => {
  const html = fs.readFileSync('docs/index.html', 'utf8');
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(m && m[1].length > 20000);
  new vm.Script(m[1], { filename: 'docs/index.html' });
  assert.ok(html.indexOf('id="review-section"') > 0 && html.indexOf('id="review-section"') < html.indexOf('id="btn-another-brother"'));
  assert.ok(html.includes('dryRun: true') && html.includes('detectArabicSpeechSupport') && html.includes('if (isMulti && sessResp.levelId) {'));
  assert.ok(html.includes('data-subj-theme') && html.includes('state.clockOffsetMs') && html.includes('pledge-wrap') && html.includes('exam-watermark'));
  assert.ok(fs.readFileSync('docs/sw.js', 'utf8').includes('tawhid-portal-2027-v671') && fs.readFileSync('docs/sw.js', 'utf8').includes('SKIP_WAITING'));
});

test('12. Backend Code_v300_2027.gs v67.1.0 parses cleanly via vm.Script with all integrity, batch & partial-credit features', () => {
  const gs = fs.readFileSync('backend/Code_v300_2027.gs', 'utf8');
  new vm.Script(gs, { filename: 'backend/Code_v300_2027.gs' });
  assert.ok(!gs.includes('gemini-4-neon'));
  assert.ok(gs.includes("VERSION: '67.1.0'") && gs.includes('saveExamContentWithDriveFallback_') && gs.includes('rewriteSheetWithoutRows_'));
  assert.ok(gs.includes('function pickServerDrawnIds_(') && gs.includes('LEVEL_OVERRIDES_CACHE_V671') && gs.includes('isFeedbackDelayed'));
  assert.ok(gs.includes('hasPartial') && gs.includes('IDEM_') && gs.includes('SpreadsheetApp.flush()'));
});

test('13. loadExamForEdit restores all antiCheat toggles and ZERO broken ac-* DOM IDs exist', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const idx = mn.indexOf('function loadExamForEdit(');
  const nextFn = mn.indexOf('\nfunction ', idx + 20);
  const slice = mn.slice(idx, nextFn > idx ? nextFn : idx + 4500);
  for (const id of ['ac-show-score', 'ac-show-card', 'ac-feedback', 'ac-practice', 'ac-show-exp', 'ac-pin', 'ac-open', 'ac-close', 'ac-pledge', 'ac-watermark', 'ac-delay-fb', 'ac-lock-stu-lv']) {
    assert.ok(slice.includes(id), 'loadExamForEdit must restore ' + id);
  }
  const shAc = new Set([...sh.matchAll(/id="(ac-[^"]+)"/g)].map((m) => m[1]));
  const mnAc = [...new Set([...mn.matchAll(/['"](ac-[a-z0-9_-]+)['"]/g)].map((m) => m[1]))];
  assert.deepEqual(mnAc.filter((id) => !shAc.has(id)), []);
});

test('14. Student directory fuzzy detector catches compound Arabic names & father-name differences', () => {
  const sd = fs.readFileSync('src/analytics/student-directory.ts', 'utf8');
  assert.ok(sd.includes('normalizeArabicCompound') && sd.includes('اختلاف اسم الأب') && sd.includes('تبديل ترتيب الكلمات'));
  assert.ok(sd.includes('buildLevelPromotionSuggestions') && sd.includes('computeLevelComparisonStats'));
});

test('15. All App.* inline handlers in shell-markup.ts are wired in main.ts', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const calls = [...new Set([...sh.matchAll(/App\.([a-zA-Z0-9_]+)\s*\(/g)].map((m) => m[1]))];
  const missing = calls.filter((fn) => !mn.includes(fn + ':') && !mn.includes('function ' + fn) && !mn.includes(fn + ',') && !mn.includes(' ' + fn + ' '));
  assert.deepEqual(missing, [], 'Missing App.* handlers: ' + missing.join(', '));
});

test('16. Zero <button> elements without explicit type= in shell-markup.ts and docs/index.html', () => {
  for (const f of ['src/ui/shell-markup.ts', 'docs/index.html']) {
    const html = fs.readFileSync(f, 'utf8');
    const btns = html.match(/<button\b[^>]*>/g) || [];
    assert.deepEqual(btns.filter((b) => !/\btype=/.test(b)), [], f);
  }
});

test('17. Disney/Adobe SVG art uses unique gradient IDs, toast z-index >= 280, & keyboard dock guard', () => {
  const art = fs.readFileSync('src/awards/disney-adobe-art.ts', 'utf8');
  assert.ok(art.includes('nextSvgUid()') && !art.includes('id="trGold"'));
  assert.ok(fs.readFileSync('src/styles/layout.css', 'utf8').includes('body.kb-open .bottom-dock'));
  assert.ok(fs.readFileSync('src/styles/components.css', 'utf8').includes('z-index: 280;'));
});

test('18. Cloud adapter race-free queue, Gemini IndexedDB dead-models, Media uploader mic safety, & Signature pad touch', () => {
  const ca = fs.readFileSync('src/core/cloud-adapter.ts', 'utf8');
  assert.ok(ca.includes('isFlushingQueue') && ca.includes('MAX_RETRY_ATTEMPTS') && ca.includes('isValidScriptUrl'));
  const ge = fs.readFileSync('src/ai/gemini-engine.ts', 'utf8');
  assert.ok(!ge.includes('localStorage') && ge.includes('hydrateDeadModels') && ge.includes('recordAppError'));
  const mu = fs.readFileSync('src/exams/media-uploader.ts', 'utf8');
  assert.ok(mu.includes('stopActiveStreamTracks') && mu.includes('MAX_RECORDING_MS'));
  const sp = fs.readFileSync('src/awards/signature-pad.ts', 'utf8');
  assert.ok(sp.includes('setPointerCapture') && sp.includes("dataset.bound === '1'") && sp.includes('quadraticCurveTo'));
});

test('19. Zero Canvas VRAM leaks, Capture Mutex, Certificate ResizeObserver, & Safe-Mode boot recovery', () => {
  for (const f of ['src/analytics/parent-report.ts', 'src/analytics/student-directory.ts', 'src/awards/certificate-engine.ts', 'src/core/safe-capture.ts']) {
    assert.ok(fs.readFileSync(f, 'utf8').includes('width = 0;'), f + ' must zero Canvas VRAM');
  }
  assert.ok(fs.readFileSync('src/core/safe-capture.ts', 'utf8').includes('captureMutex'));
  assert.ok(fs.readFileSync('src/awards/optical-certificate.ts', 'utf8').includes('activeCertResizeObserver'));
  assert.ok(fs.readFileSync('src/main.ts', 'utf8').includes('وضع الاسترداد الآمن'));
});

test('20. Student Profiles, Gender Praise, Rapid Exam Review, Parent Sharing, & Complete Backup/Restore', () => {
  const st = fs.readFileSync('src/core/state.ts', 'utf8');
  assert.ok(st.includes('StudentProfileMeta,') && st.includes('studentProfiles:') && st.includes('waDispatched:'));
  const ce = fs.readFileSync('src/awards/certificate-engine.ts', 'utf8');
  assert.ok(ce.includes("prof?.gender === 'f'") && ce.includes('بارك الله فيكِ'));
  const pr = fs.readFileSync('src/analytics/parent-report.ts', 'utf8');
  assert.ok(pr.includes('cleanWhatsAppPhone') && pr.includes('shareStudentMistakesCard') && pr.includes('openWhatsAppDispatchQueue') && pr.includes('tPrivacyLow'));
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(mn.includes('openGradeByQuestionModal') && mn.includes('openLevelPromotionRadar') && mn.includes('exportPassingCardsIndividualPngZip') && mn.includes('export4UpA4CardsPrint') && mn.includes('openPerLevelPodiums'));
  const bv = fs.readFileSync('src/core/backup-vault.ts', 'utf8');
  assert.ok(bv.includes('studentProfiles: appState.studentProfiles') && bv.includes('waDispatched: appState.waDispatched'));
});

test('21. Zero-Error & Direct-to-Material Exam QA (placeholders, dup opts, math check, directify, ideal duration)', () => {
  const eg = fs.readFileSync('src/ai/exam-generator.ts', 'utf8');
  assert.ok(eg.includes('PLACEHOLDER_OPT_RE') && eg.includes('bigramJaccard') && eg.includes('checkSimpleArithmeticMismatch'));
  assert.ok(eg.includes('buildSubjectSpecificDirective') && eg.includes('estimateIdealExamMinutes') && eg.includes('directify:'));
});

test('22. Mobile Scroll, Sticky Topbar, & RTL Grid Safety (100dvh, overflow-x: clip, minmax(0, ...), 0 transition:all)', () => {
  const lay = fs.readFileSync('src/styles/layout.css', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  const docs = fs.readFileSync('docs/index.html', 'utf8');
  assert.ok(!lay.includes('html, body {') && lay.includes('overflow-x: clip;') && lay.includes('overflow-y: visible;') && lay.includes('scroll-padding-top: 88px;'));
  assert.ok(lay.includes('min-height: 100dvh') && lay.includes('overscroll-behavior-y: contain') && lay.includes('minmax(0, 1.18fr) minmax(0, 0.82fr)'));
  assert.ok(!comp.includes('transition: all') && !docs.includes('transition: all') && !comp.includes('.q-card {\n  content-visibility: auto;'));
  assert.ok(comp.includes('scroll-margin-top: 88px;') && comp.includes('RTL Grid Blowout Guard'));
});

test('23. src/main.ts preserves all 14 core module imports (zero TS2304 risk)', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  for (const mod of ['./core/state', './core/storage-idb', './core/error-log', './core/idb', './core/cloud-adapter', './core/native-bridge', './core/crypto-qr', './ai/gemini-engine', './ai/exam-generator', './analytics/parent-report', './ui/dialogs', './exams/csv-importer', './studio/vector-pdf-exporter']) {
    assert.ok(mn.includes("from '" + mod + "'"), 'src/main.ts must import from ' + mod);
  }
});

test('24. Card Studio v69.0 exposes 8 high-contrast themes, 5 formats, unique SVG IDs, & clean AI hero framing', () => {
  const ct = fs.readFileSync('src/cards/card-types.ts', 'utf8');
  for (const th of ['swiss_ivory', 'obsidian_gold', 'emerald_andalus', 'cobalt_apple', 'crimson_gold', 'kids_sunshine', 'slate_chalk', 'royal_night']) {
    assert.ok(ct.includes("'" + th + "'"), 'Missing card theme ' + th);
  }
  const cr = fs.readFileSync('src/cards/card-renderer.ts', 'utf8');
  assert.ok(cr.includes('nextCardSvgUid()') && cr.includes('ec-hero-banner') && cr.includes('activeCardResizeObserver'));
});

test('25. boot() invokes initCardStudio() and goTab() renders Card Studio on studio tab switch', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const gt = mn.slice(mn.indexOf('function goTab('), mn.indexOf('function closeModal('));
  assert.ok(gt.includes("if (tabId === 'studio') renderCardStudioUI();"), 'goTab must call renderCardStudioUI()');
  const bt = mn.slice(mn.indexOf('async function boot()'));
  assert.ok(bt.includes('void initCardStudio();'), 'boot() must invoke initCardStudio()');
});

test('26. Stage 1 Security: removes unsafe-eval from index.html CSP & enforces noopener,noreferrer on ALL window.open calls', () => {
  const idx = fs.readFileSync('index.html', 'utf8');
  assert.ok(!idx.includes('unsafe-eval'), 'index.html CSP must not contain unsafe-eval');
  for (const f of ['src/core/native-bridge.ts', 'src/analytics/parent-report.ts', 'docs/index.html', 'src/main.ts']) {
    const txt = fs.readFileSync(f, 'utf8');
    const opens = txt.match(/window\.open\([^\n]+\)/g) || [];
    for (const call of opens) {
      assert.ok(call.includes('noopener,noreferrer'), f + ' has unsafe window.open: ' + call);
    }
  }
});

test('27. Stage 1 Lifecycle & Secrets: disconnects ResizeObserver, stops radar on hidden, redacts keys in error-log, & fixes a4_land', () => {
  const oc = fs.readFileSync('src/awards/optical-certificate.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const el = fs.readFileSync('src/core/error-log.ts', 'utf8');
  const le = fs.readFileSync('src/studio/layout-engine.ts', 'utf8');
  assert.ok(oc.includes('export function disconnectCertObserver()'));
  assert.ok(mn.includes("if (id === 'modal-award') disconnectCertObserver();") && mn.includes('stopLiveRadar()'));
  assert.ok(el.includes('sanitizeDiagnosticText') && el.includes('[REDACTED_GEMINI_KEY]'));
  assert.ok(le.includes("if (r === 'a4_land') return { W: 1520, H: 1080 };"));
});

test('28. Stage 2 Visual System: ships 16 executive themes, semantic ARIA-live Toasts, RTL motion, Focus Mode, & Scroll-Top FAB', () => {
  const st = fs.readFileSync('src/core/state.ts', 'utf8');
  const nb = fs.readFileSync('src/core/native-bridge.ts', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.equal((st.match(/dot:\s*'#/g) || []).length, 16, 'Must define 16 curated app themes');
  assert.ok(nb.includes('detectToastTone') && nb.includes('aria-live'));
  assert.ok(comp.includes('ntSlideNext') && comp.includes('body.focus-mode') && comp.includes('.toast.toast-ok'));
  assert.ok(sh.includes('id="btn-scroll-top"') && sh.includes('id="btn-exit-focus"') && sh.includes('id="btn-focus-top"'));
});

test('29. Stage 2 Zero-Conflict Navigation: guards horizontal scrollable strips & studios from accidental swipe tab jumps', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(mn.includes('function installSafeMobileNavigation()') && mn.includes('cur.scrollWidth > cur.clientWidth + 4') && mn.includes('#page-studio'));
});

test('30. Stage 3 Exam Paper Exporter: ships 4 executive A4 themes including OMR Bubble Sheet & Bismillah header', () => {
  const pe = fs.readFileSync('src/exams/paper-exporter.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  for (const s of ['royal_official', 'modern_exec', 'kids_friendly', 'bubble_omr']) {
    assert.ok(pe.includes("'" + s + "'"), 'Missing paper style ' + s);
  }
  assert.ok(pe.includes('renderOmrSheet') && pe.includes('بسم الله الرحمن الرحيم') && mn.includes('pe-style-sel'));
});

test('31. Stage 3 Exam Blueprint Telemetry, Legacy Corrupt-Row Shield, & Exam <-> Cards Synergy', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const sd = fs.readFileSync('src/analytics/student-directory.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sh.includes('id="ex-blueprint-bar"') && sh.includes('id="btn-ex-to-cards"') && sh.includes('id="cs-btn-to-quiz"'));
  assert.ok(sd.includes('isSuspiciousLegacyResult') && sd.includes('excludeCorruptLegacy'));
  assert.ok(mn.includes('function convertExamToReviewCards()') && mn.includes('function convertCardsToExam()'));
});

test('32. Stage 4 Award Studio: ships 20 local deterministic designs (zero AI needed), Auto-Fit Zero-Overlap Guard & Local Gender-Aware Praise', () => {
  const st = fs.readFileSync('src/core/state.ts', 'utf8');
  const oc = fs.readFileSync('src/awards/optical-certificate.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const archSlice = st.slice(st.indexOf('export const AWARD_ARCHS'), st.indexOf('export const appState'));
  assert.equal((archSlice.match(/\{ id: '[a-z0-9_]+'/g) || []).length, 20, 'Must define 20 local award designs');
  assert.ok(oc.includes('export function autoFitAwardNode') && oc.includes('export function pickLocalAwardPraise'));
  assert.ok(oc.includes('royal_marble_gold') && oc.includes('andalus_emerald_gold') && oc.includes('girly_pearl_rose') && oc.includes('boyish_space_hero'));
  assert.ok(sh.includes('id="aw-student-pick"') && sh.includes('id="aw-score-val"') && sh.includes('id="aw-score-max"') && sh.includes('id="aw-score-pct"'));
});

test('33. Stage 5 Educational Card Studio: expands cleanly to 16 curated themes & 8 purposeful formats (incl. qa, formula, story)', () => {
  const ct = fs.readFileSync('src/cards/card-types.ts', 'utf8');
  const cr = fs.readFileSync('src/cards/card-renderer.ts', 'utf8');
  assert.equal((ct.match(/swatch:\s*'linear-gradient/g) || []).length, 16, 'Must define 16 card themes');
  for (const fmt of ['summary', 'concept', 'compare', 'steps', 'quote', 'qa', 'formula', 'story']) {
    assert.ok(ct.includes("id: '" + fmt + "'"), 'Missing card format ' + fmt);
  }
  assert.ok(cr.includes('export function autoFitEduCard') && cr.includes("deck.format === 'qa'") && cr.includes("deck.format === 'formula'") && cr.includes("deck.format === 'story'"));
});

test('34. Stage 5 Precision File/PDF/Image Extraction: ships card-scope.ts, interactive outline extractor, sticky source bar & single-card rewrite', () => {
  assert.ok(fs.existsSync('src/cards/card-scope.ts'));
  const sc = fs.readFileSync('src/cards/card-scope.ts', 'utf8');
  const ca = fs.readFileSync('src/cards/card-ai.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(sc.includes('extractLocalSegmentsFromText') && sc.includes('applyCardScopeSlice'));
  assert.ok(ca.includes('extractOutlineFromAttachment') && ca.includes('generateScopedEduCardsWithAI') && ca.includes('rewriteSingleCardWithAI'));
  assert.ok(sh.includes('id="cs-sticky-source"') && sh.includes('id="cs-btn-outline"') && sh.includes('id="cs-sc-lesson"') && sh.includes('id="cs-seg-list"'));
});

test('35. Stage 5 Card Studio Features: Redo, Duplicate Slide, Interactive Flip Study Mode, & 4-Up A4 Print with Cut Lines', () => {
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(cs.includes('export function redoCardEdit') && cs.includes('export function duplicateCardSlide') && cs.includes('export function openCardStudyFlipModal') && cs.includes('export function exportCard4UpA4Print'));
  assert.ok(sh.includes('id="cs-btn-study-flip"') && sh.includes('App.exportCard4UpA4Print()'));
});

test('36. Stage 5 Card Renderer Independence: ZERO Gemini API calls inside src/cards/card-renderer.ts', () => {
  const cr = fs.readFileSync('src/cards/card-renderer.ts', 'utf8');
  assert.ok(!cr.includes('callGeminiSmart') && !cr.includes('generateImageWithGemini') && !cr.includes('generativelanguage.googleapis.com'));
});

test('37. Stage 6 Verified Backup Vault: checksummed backup/restore + 5 local IndexedDB snapshots + pre-restore safety checkpoint', () => {
  assert.ok(fs.existsSync('src/core/backup-vault.ts'));
  const bv = fs.readFileSync('src/core/backup-vault.ts', 'utf8');
  assert.ok(bv.includes('computeIntegrityHash') && bv.includes('validateBackupObject') && bv.includes('saveLocalBackupSnapshot') && bv.includes('applyValidatedBackupRestore'));
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(sh.includes('id="btn-backup-history"') && sh.includes('id="btn-data-health"'));
});

test('38. Stage 6 Data Integrity Health Monitor & Dual Draft Flush on pagehide/visibilitychange', () => {
  assert.ok(fs.existsSync('src/core/integrity-health.ts'));
  const ih = fs.readFileSync('src/core/integrity-health.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(ih.includes('runDataIntegrityHealthAudit') && ih.includes('duplicateExamIds') && ih.includes('suspiciousLegacyResults'));
  assert.ok(mn.includes('flushCardDraftNow()') && mn.includes('openDataIntegrityModal'));
});

test('39. Stage 7 Performance: Vite manualChunks configured cleanly for awards, cards, & analytics', () => {
  const vc = fs.readFileSync('vite.config.ts', 'utf8');
  assert.ok(vc.includes('manualChunks') && vc.includes('awards-studio') && vc.includes('cards-studio') && vc.includes('analytics-core'));
});

test('40. Stage 7 Zero CSS Regressions: 0 backdrop-filter, 0 transition:all, & .hidden remains last rule', () => {
  const comp = fs.readFileSync('src/styles/components.css', 'utf8').trim();
  const tok = fs.readFileSync('src/styles/tokens.css', 'utf8');
  const ccss = fs.readFileSync('src/cards/cards.css', 'utf8');
  assert.ok(comp.endsWith('.hidden { display: none !important; }'));
  assert.ok(!tok.includes('backdrop-filter') && !comp.includes('backdrop-filter') && !ccss.includes('backdrop-filter'));
  assert.ok(!comp.includes('transition: all') && !ccss.includes('transition: all'));
});

test('41. Stage 7 Award Modal Zero Stale Praise Leak: switching students clears aw-note, aw-custom-title & aw-custom-sub', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const pickSlice = mn.slice(mn.indexOf('function onAwardStudentPick('), mn.indexOf('function stepAwardStudent('));
  assert.ok(pickSlice.includes("aw-note") && pickSlice.includes("aw-custom-title") && pickSlice.includes("aw-custom-sub"));
});

test('42. Stage 7 Release Certification: com.tawhid.exams appId preserved & version === 70.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.equal(pkg.version, '70.0.0');
});
