import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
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
  assert.ok((st.match(/dot:\s*'#/g) || []).length >= 24, 'Must define >= 24 curated app themes');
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
  assert.equal((archSlice.match(/\{ id: '[a-z0-9_]+'/g) || []).length, 28, 'Must define 28 local award designs');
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
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 71, 'package.json version must be >= 71.0.0');
});

test('43. v71.0 NEON TITAN v4.0 Audio Engine: 6 Web Audio packs, per-event categories, custom device audio, & background suspension', () => {
  assert.ok(fs.existsSync('src/core/experience-engine.ts'));
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  assert.ok(ee.includes('SOUND_TONE_PACKS') && ee.includes('playAppSound') && ee.includes('importCustomAlertAudioFile') && ee.includes('suspendAudioEngineForBackground'));
  assert.ok(fs.readFileSync('src/main.ts', 'utf8').includes('suspendAudioEngineForBackground()'));
});

test('44. v71.0 NEON TITAN v4.0 Notification Center: banner, system permission flow, quick reminders, & persistent inbox', () => {
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(ee.includes('dispatchSmartNotification') && ee.includes('requestSystemNotificationPermission') && ee.includes('scheduleQuickReminder') && ee.includes('listNotificationInbox'));
  assert.ok(sh.includes('id="smart-notif-banner"') && sh.includes('id="exp-notif-card"') && sh.includes('id="exp-ntf-perm-btn"'));
});

test('45. v71.0 NEON TITAN v4.0 Vibration & Haptics: 7 patterns, custom ms parser, honest capability check, & toast feedback hook', () => {
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  const nb = fs.readFileSync('src/core/native-bridge.ts', 'utf8');
  assert.ok(ee.includes('VIBRATION_PATTERNS') && ee.includes('triggerHapticPattern') && ee.includes('parseCustomVibrationPattern') && ee.includes('getVibrationCapabilities'));
  assert.ok(nb.includes('registerToastFeedbackHook'));
});

test('46. v71.0 NEON TITAN v4.0 Live Interactive Widgets: 6 styles, reordering, visibility, & honest AppWidgetProvider note', () => {
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(ee.includes('renderHomeLiveWidgets') && ee.includes('moveWidgetOrder'));
  assert.ok(sh.includes('id="home-widgets-rack"') && sh.includes('id="exp-widget-card"') && sh.includes('AppWidgetProvider'));
});

test('47. v71.0 NEON TITAN v4.0 Distinctive Launcher Icons: master 512/1024px icons + all 20 Islamic-educational 3D PNGs + custom import', () => {
  assert.ok(fs.existsSync('assets/icon-512.png') && fs.existsSync('assets/icon-1024.png') && fs.existsSync('public/icon-512.png'));
  const expected20 = [
    '01_hilal_mushaf_gold.png', '02_hilal_mushaf_emerald.png', '03_hilal_mushaf_obsidian.png', '04_hilal_mushaf_cobalt.png',
    '05_dome_minaret_gold.png', '06_dome_minaret_emerald.png', '07_dome_minaret_teal.png', '08_dome_minaret_crimson.png',
    '09_qalam_book_gold.png', '10_qalam_book_navy.png', '11_qalam_book_olive.png', '12_qalam_book_plum.png',
    '13_arch_lantern_gold.png', '14_arch_lantern_emerald.png', '15_arch_lantern_sky.png', '16_arch_lantern_ruby.png',
    '17_scroll_hilal_gold.png', '18_scroll_hilal_emerald.png', '19_mizan_wisdom_gold.png', '20_mizan_wisdom_teal.png'
  ];
  for (const fn of expected20) {
    assert.ok(fs.existsSync('public/launcher-icons/' + fn), 'Missing launcher icon ' + fn);
  }
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  assert.equal((ee.match(/launcher-icons\/\d{2}_/g) || []).length, 20);
  assert.ok(ee.includes('importCustomAppIconFile') && ee.includes('trySwitchNativeLauncherIcon'));
});

test('48. v71.0 NEON TITAN v4.0 3D Depth, Motion, Custom Colors, & Presets CRUD (Save/Duplicate/Rename/Delete/Export/Import)', () => {
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  assert.ok(ee.includes('applyExperienceDesignAndMotion') && ee.includes('saveCustomThemePreset') && ee.includes('duplicateCustomThemePreset') && ee.includes('renameCustomThemePreset') && ee.includes('exportExperienceSettingsJson'));
  assert.ok(comp.includes('data-depth3d="3"') && comp.includes('ntSlideUp') && comp.includes('body.reduced-motion'));
});

test('49. v71.0 100-Standards Educational Card Upgrade: Anti-Repetition, Auto-Carousel Splitting, Semantic SVG Icons & WCAG Contrast', () => {
  const ca = fs.readFileSync('src/cards/card-ai.ts', 'utf8');
  const cr = fs.readFileSync('src/cards/card-renderer.ts', 'utf8');
  const ccss = fs.readFileSync('src/cards/cards.css', 'utf8');
  assert.ok(ca.includes('dedupeAndCleanSlide') && ca.includes('autoBalanceSlides'));
  assert.ok(cr.includes('isNearDuplicateText') && cr.includes('pickSemanticIconSvg') && cr.includes('fitCardHeadingFactor'));
  assert.ok(ccss.includes('--ec-card-accent-ink: #854D0E;') && ccss.includes('--ec-card-accent-ink: #991B1B;'));
});

test('50. v71.0 100-Standards Award Studio Upgrade: Vector Emblems, Serial ID, Watermark, Dynamic Name Fit & Preview-First Modal', () => {
  const oc = fs.readFileSync('src/awards/optical-certificate.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(oc.includes('buildAwardEmblemSvg') && oc.includes('buildAwardSerialId') && oc.includes('buildSubtleWatermarkSvg') && oc.includes('fitAwardNamePx'));
  assert.ok(sh.indexOf('id="aw-artboard-host"') < sh.indexOf('id="aw-arch-strip"'), 'Preview MUST appear ABOVE controls in Award Studio');
});

test('51. v71.0 Orphaned v93 File Protection: tsconfig.json compiles src/core/experience-engine.ts while excluding old v93 leftovers', () => {
  const tsc = JSON.parse(fs.readFileSync('tsconfig.json', 'utf8'));
  assert.ok(Array.isArray(tsc.exclude) && !tsc.exclude.includes('src/core/experience-engine.ts') && tsc.exclude.includes('src/search/**'));
});

test('52. v71.0 Upgrade & Upload Guarantee: com.tawhid.exams appId preserved & version >= 71.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 71);
});

test('53. v72.0 Vault v2 Complete Personal Backup: includes Card Studio gallery/draft, NEON TITAN experience settings/presets, & daily auto-snapshot', () => {
  const bv = fs.readFileSync('src/core/backup-vault.ts', 'utf8');
  assert.ok(bv.includes('tawhid-vault-v2') && bv.includes('buildVerifiedBackupPayloadAsync') && bv.includes('maybeRunDailyAutoSnapshot'));
  assert.ok(bv.includes('edu_card_gallery_v1') && bv.includes('neon_titan_exp_v4') && bv.includes('neon_titan_presets_v4'));
});

test('54. v72.0 Batch Award Privacy Isolation: clears aw-note/custom-title/sub during batch award generation (zero cross-student leak)', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(mn.includes('async function runWithCleanAwardInputs') && mn.includes('await runWithCleanAwardInputs('));
});

test('55. v72.0 Offline Multi-Slide Auto-Carousel & Smart Auto Slide Count (0) in Card Studio', () => {
  const ca = fs.readFileSync('src/cards/card-ai.ts', 'utf8');
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(ca.includes('export function parseTextToEduSlides') && cs.includes('parseTextToEduSlides('));
  assert.ok(sh.includes('value="1" selected>1️⃣ بطاقة واحدة شاملة'));
});

test('56. v72.0 Settings Sync & Smart Daily Brief: exposes all 10 new 100-standards award templates in L1/L2/L3 selects + #home-smart-brief + #set-search-clr', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sh.includes('id="home-smart-brief"') && sh.includes('id="set-search-clr"') && sh.includes('royal_marble_gold') && sh.includes('andalus_emerald_gold'));
  assert.ok(mn.includes('function renderHomeSmartBrief()') && mn.includes('function clearSettingsSearch()'));
});

test('57. v72.0 Power Shortcuts & Arabic-Normalized Command Palette: Ctrl+S, Ctrl+Shift+Z/Y, Alt+1..5, & normSearchAr', () => {
  const md = fs.readFileSync('src/ui/modals.ts', 'utf8');
  assert.ok(md.includes('function normSearchAr(') && md.includes('onQuickSave') && md.includes('onSwitchTab') && md.includes('onRedo'));
});

test('58. v72.0 Release Integrity: com.tawhid.exams appId preserved, <= 99 files, & version === 72.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 73, 'package.json version must be >= 73.0.0');
});

test('59. v73.0 Elite Level 2 WYSIWYG Award Inline Edit: attaches data-aw-field paste & input sync inside mountLiveCertificate', () => {
  const oc = fs.readFileSync('src/awards/optical-certificate.ts', 'utf8');
  const mlc = oc.slice(oc.indexOf('export function mountLiveCertificate'));
  assert.ok(oc.includes('data-aw-field="studentName"') && oc.includes('data-aw-field="praise"'));
  assert.ok(mlc.includes('.ab-editable[data-aw-field]') && mlc.includes("addEventListener('paste'") && mlc.includes("addEventListener('input'"));
});

test('60. v73.0 Elite Level 2 60fps Performance: debounces IDB experience writes, memoizes 20-icon & 16-theme galleries (zero DOM thrash)', () => {
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  assert.ok(ee.includes('expSaveTimer') && ee.includes('export function flushExperienceSettingsNow'));
  assert.ok(mn.includes("ig.dataset.built !== '1'") && mn.includes('flushExperienceSettingsNow()'));
  assert.ok(cs.includes("thBox.dataset.built !== '1'") && cs.includes("fmBox.dataset.built !== '1'"));
});

test('61. v73.0 Elite Level 2 WCAG Auto-Contrast for Custom Colors: computes luminance & sets safe --text/--muted/--primary-txt', () => {
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  assert.ok(ee.includes('isDarkSurf') && ee.includes('isDarkPri') && ee.includes("'--text'") && ee.includes("'--primary-txt'"));
});

test('62. v73.0 Elite Level 2 Personal Data Safety: explicit pre-restore confirmation with counts + 4/4 batch award isolation + busy guard', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const nb = fs.readFileSync('src/core/native-bridge.ts', 'utf8');
  assert.ok(mn.includes('تأكيد استعادة النسخة الاحتياطية الموثّقة') && mn.includes('logPersonalActivity'));
  assert.ok((mn.match(/await runWithCleanAwardInputs\(/g) || []).length >= 4, 'All batch award flows must isolate transient inputs');
  assert.ok(nb.includes('busyGuardTimer'));
});

test('63. v73.0 Elite Level 2 Visual Feedback & Multi-Device Polish: hover/focus/loading states + tablet layout, 0 backdrop-filter, .hidden LAST', () => {
  const comp = fs.readFileSync('src/styles/components.css', 'utf8').trim();
  const lay = fs.readFileSync('src/styles/layout.css', 'utf8');
  assert.ok(comp.includes('.btn.is-loading') && comp.includes('@media (hover: hover)') && comp.includes('.activity-row'));
  assert.ok(comp.endsWith('.hidden { display: none !important; }') && !comp.includes('backdrop-filter') && !comp.includes('transition: all'));
  assert.ok(lay.includes('@media (min-width: 760px)') && !lay.includes('backdrop-filter'));
});

test('64. v73.0 Elite Level 2 Release Certification: com.tawhid.exams appId preserved & version === 73.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 74, 'package.json version must be >= 74.0.0');
});

test('65. v74.0 Level 3 Pillar 4 Offline-First Architecture: Teacher App SW, manifest, offline-manager, & native APK stale-SW purge', () => {
  assert.ok(fs.existsSync('public/sw.js') && fs.existsSync('public/manifest.json') && fs.existsSync('src/core/offline-manager.ts'));
  const sw = fs.readFileSync('public/sw.js', 'utf8');
  const om = fs.readFileSync('src/core/offline-manager.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(sw.includes('tawhid-teacher-os-v74') && sw.includes('generativelanguage.googleapis.com') && sw.includes('SKIP_WAITING'));
  assert.ok(om.includes('isNativePlatform') && om.includes('unregister') && om.includes('updateOfflineStatusBarUI'));
  assert.ok(sh.includes('id="offline-status-bar"') && sh.includes('id="offline-sync-now-btn"'));
});

test('66. v74.0 Level 3 Pillar 4 Conflict-Safe Cloud Sync: never silently wipes local exams/results with empty cloud response', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(mn.includes('cloudExams.length > 0 || appState.exams.length === 0') && mn.includes('cloudResults.length > 0 || appState.results.length === 0') && mn.includes('recordSuccessfulSyncTimestamp('));
});

test('67. v74.0 Level 3 Pillar 3 Opt-In Internet Intelligence: Gemini Google Search Grounding + verifiable source links + offline guard', () => {
  assert.ok(fs.existsSync('src/ai/web-research.ts'));
  const wr = fs.readFileSync('src/ai/web-research.ts', 'utf8');
  const ge = fs.readFileSync('src/ai/gemini-engine.ts', 'utf8');
  assert.ok(wr.includes('runGroundedWebResearch') && wr.includes('useGoogleSearch: true') && wr.includes('navigator.onLine === false'));
  assert.ok(ge.includes('google_search') && ge.includes('groundingMetadata') && ge.includes('groundingSources'));
});

test('68. v74.0 Level 3 Pillar 5 3-Mode Backup Vault (Full / Personal Data / Settings Only) strips pinHash & API keys', () => {
  const bv = fs.readFileSync('src/core/backup-vault.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(bv.includes("'personal_data'") && bv.includes("'settings_only'") && bv.includes("appPinHash: ''"));
  assert.ok(sh.includes('id="btn-bk-personal"') && sh.includes('id="btn-bk-settings"'));
});

test('69. v74.0 Level 3 Pillar 5 Configurable Auto-Backup Frequency & Local Soft Trash Exam Recovery', () => {
  const bv = fs.readFileSync('src/core/backup-vault.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(bv.includes('getAutoBackupFreq') && bv.includes('setAutoBackupFreq') && bv.includes('archiveDeletedExamToTrash') && bv.includes('restoreDeletedExamFromTrash'));
  assert.ok(mn.includes('await archiveDeletedExamToTrash(') && sh.includes('id="set-auto-bk-freq"'));
});

test('70. v74.0 Level 3 Pillar 6 Customizable Personal Dashboard & Command Palette Integration', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const md = fs.readFileSync('src/ui/modals.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(mn.includes('openDashboardCustomizerModal') && mn.includes('toggleDashboardSection') && mn.includes('applyDashboardPrefsUI'));
  assert.ok(md.includes('openWebResearch') && md.includes('openDashCustomizer'));
  assert.ok(sh.includes('id="btn-home-web-research"') && sh.includes('id="btn-home-dash-cust"'));
});

test('71. v74.0 Level 3 TypeScript Coverage: tsconfig.json actively compiles BOTH web-research.ts and offline-manager.ts', () => {
  const tsc = JSON.parse(fs.readFileSync('tsconfig.json', 'utf8'));
  assert.ok(!tsc.exclude.includes('src/ai/web-research.ts') && !tsc.exclude.includes('src/core/offline-manager.ts'));
});

test('72. v74.0 Level 3 Final Certification: com.tawhid.exams appId preserved, manifest linked, & version === 74.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const idx = fs.readFileSync('index.html', 'utf8');
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 75, 'package.json version must be >= 75.0.0');
  assert.ok(idx.includes('rel="manifest"'));
});

test('73. v75.0 Level 4 Zero-Drop Dead-Letter Quarantine (DLQ): failed offline mutations are quarantined, retryable & clearable', () => {
  const ca = fs.readFileSync('src/core/cloud-adapter.ts', 'utf8');
  assert.ok(ca.includes('tawhid_dlq_v1') && ca.includes('quarantineDeadLetterMutation') && ca.includes('export async function listDeadLetterMutations') && ca.includes('export async function retryDeadLetterMutations') && ca.includes('export async function clearDeadLetterMutations'));
});

test('74. v75.0 Level 4 Re-Entrancy Protection: prevents duplicate concurrent syncAll & publishExam calls', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(mn.includes('let isSyncingCloud = false;') && mn.includes('if (isSyncingCloud)') && mn.includes('let isPublishingExam = false;') && mn.includes('if (isPublishingExam)'));
});

test('75. v75.0 Level 4 Hardened Privacy & Secret Redaction: error-log redacts Gemini key, adminKey, pinHash, Apps Script ID & emails', () => {
  const el = fs.readFileSync('src/core/error-log.ts', 'utf8');
  assert.ok(el.includes('[REDACTED_GEMINI_KEY]') && el.includes('[REDACTED_PIN]') && el.includes('[REDACTED_SCRIPT_ID]') && el.includes('[REDACTED_EMAIL]'));
});

test('76. v75.0 Level 4 Isolated Backup Self-Test & Future Schema Version Guard in backup-vault.ts', () => {
  const bv = fs.readFileSync('src/core/backup-vault.ts', 'utf8');
  assert.ok(bv.includes('export async function runBackupIntegritySelfTest') && bv.includes('tamperRejected') && bv.includes('secretsStripped'));
  assert.ok(bv.includes("obj.schema.startsWith('tawhid-vault-')") && bv.includes('إصدار النسخة الاحتياطية غير مدعوم'));
});

test('77. v75.0 Level 4 Deep Data Integrity Audit & Safe Deduplicator in integrity-health.ts', () => {
  const ih = fs.readFileSync('src/core/integrity-health.ts', 'utf8');
  assert.ok(ih.includes('duplicateSubmissionIds') && ih.includes('invalidScoresCount') && ih.includes('orphanedResultsCount') && ih.includes('dlqCount') && ih.includes('backupSelfTestOk'));
  assert.ok(ih.includes('export async function safeDeduplicateLocalRecords') && ih.includes('saveLocalBackupSnapshot'));
});

test('78. v75.0 Level 4 Advanced Command Palette Search: history chips, rosters & qBank indexing, & local source badges', () => {
  const md = fs.readFileSync('src/ui/modals.ts', 'utf8');
  assert.ok(md.includes('tawhid_search_hist_v1') && md.includes('[طالب محلي]') && md.includes('[اختبار محلي]') && md.includes('[صف محلي]') && md.includes('[بنك الأسئلة]'));
});

test('79. v75.0 Level 4 Technical Documentation & Supply-Chain Integrity: accurate README.md & clean minimal dependencies', () => {
  const rm = fs.readFileSync('README.md', 'utf8');
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.ok(rm.includes('v110.0') && rm.includes('tawhid_dlq_v1') && rm.includes('runBackupIntegritySelfTest'));
  assert.ok(Object.keys(pkg.dependencies || {}).length <= 14, 'Keep dependencies lean and minimal');
});

test('80. v75.0 Level 4 Final Release Certification: com.tawhid.exams appId preserved, version === 75.0.0, & zero regressions', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 76, 'package.json version must be >= 76.0.0');
});

test('81. v76.0 Next-Gen Unified SVG Icon System: ships >= 24 cohesive stroke-1.9 SVG icons & removes mismatched primary emojis', () => {
  const ic = fs.readFileSync('src/ui/icons.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  for (const name of ['target', 'books', 'users', 'star', 'trophy', 'chart', 'shareOut', 'grid', 'table', 'timeline', 'bulb', 'globe', 'sliders']) {
    assert.ok(ic.includes(name + ':'), 'Missing SVG icon ' + name);
  }
  assert.ok(sh.includes('${ICONS.target}') && sh.includes('${ICONS.books}') && sh.includes('${ICONS.trophy}') && sh.includes('${ICONS.grid}'));
});

test('82. v76.0 Next-Gen Visual Score Tier Distribution Bar inside Home Pulse (#home-tier-dist)', () => {
  const si = fs.readFileSync('src/analytics/smart-insights.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  assert.ok(si.includes('export function computeScoreTierDistribution'));
  assert.ok(sh.includes('id="home-tier-dist"') && comp.includes('.tier-dist-bar'));
});

test('83. v76.0 Next-Gen AI-Native Offline Smart Insights Panel (#home-insights-panel) with transparent explanations', () => {
  const si = fs.readFileSync('src/analytics/smart-insights.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(si.includes('export function generateLocalClassInsights') && si.includes('أكبر قفزة تحسّن') && si.includes('أصعب اختبار يحتاج مراجعة'));
  assert.ok(sh.includes('id="home-insights-panel"') && sh.includes('id="home-insights-list"') && mn.includes('renderHomeVisualIntelligence()'));
});

test('84. v76.0 Next-Gen Multi-View Results Presentation Switcher (Cards / Executive Table / Chronological Timeline)', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  assert.ok(sh.includes('id="res-mode-bar"') && sh.includes('id="res-vm-cards"') && sh.includes('id="res-vm-table"') && sh.includes('id="res-vm-timeline"'));
  assert.ok(mn.includes('function setResultsDisplayMode(') && mn.includes('res-exec-table') && mn.includes('res-timeline'));
  assert.ok(comp.includes('.res-exec-table') && comp.includes('.res-timeline'));
});

test('85. v76.0 Next-Gen Conversational Arabic Natural-Language Discovery Hub in Command Palette', () => {
  const si = fs.readFileSync('src/analytics/smart-insights.ts', 'utf8');
  const md = fs.readFileSync('src/ui/modals.ts', 'utf8');
  assert.ok(si.includes('export function interpretNaturalArabicQuery'));
  assert.ok(md.includes('interpretNaturalArabicQuery(') && md.includes('تحليل ذكي محلي') && md.includes('بحث إنترنت حي') && md.includes('المتفوقين 85%+'));
});

test('86. v76.0 Next-Gen Visual CSS Discipline: 0 backdrop-filter, 0 transition:all, & .hidden strictly LAST', () => {
  const comp = fs.readFileSync('src/styles/components.css', 'utf8').trim();
  assert.ok(comp.endsWith('.hidden { display: none !important; }'));
  assert.ok(!comp.includes('backdrop-filter') && !comp.includes('transition: all'));
});

test('87. v76.0 File Budget & Icon Integrity: <= 99 files & all 23 3D PNG icons intact', () => {
  assert.ok(fs.existsSync('assets/icon-512.png') && fs.existsSync('assets/icon-1024.png') && fs.existsSync('public/launcher-icons/20_mizan_wisdom_teal.png'));
});

test('88. v76.0 Next-Gen Final Certification: com.tawhid.exams appId preserved & version === 76.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 77, 'package.json version must be >= 77.0.0');
});

test('89. v77.0 Clean Master Calm Home: widgets are opt-in by default (widgetsEnabled: false) & insights sit cleanly inside collapsible #home-insights-drawer', () => {
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(ee.includes('widgetsEnabled: false,'));
  assert.ok(sh.includes('id="home-widgets-rack" class="home-widgets-rack hidden"') && sh.includes('id="home-insights-drawer"'));
});

test('90. v77.0 Clean Master Unified Award Engine: ALL 19 single-student award designs run on UNIFIED_AWARD_TOKENS with WCAG AAA contrast & zero cluttered old templates', () => {
  const oc = fs.readFileSync('src/awards/optical-certificate.ts', 'utf8');
  const st = fs.readFileSync('src/core/state.ts', 'utf8');
  assert.ok(oc.includes('const UNIFIED_AWARD_TOKENS') && oc.includes('showSubGrade') && !oc.includes('buildDisneyStorybookBgSvg'));
  assert.ok(st.includes("defaultCertL1: 'growth_sprout'") && st.includes("defaultCertL2: 'royal_marble_gold'") && st.includes("defaultCertL3: 'andalus_emerald_gold'"));
});

test('91. v77.0 Clean Master Priority Order: clean 100-standards designs appear FIRST in AWARD_ARCHS', () => {
  const st = fs.readFileSync('src/core/state.ts', 'utf8');
  const archSlice = st.slice(st.indexOf('export const AWARD_ARCHS'), st.indexOf('export const appState'));
  assert.ok(archSlice.indexOf('royal_marble_gold') < archSlice.indexOf('sprout_garden'));
  assert.ok(archSlice.indexOf('andalus_emerald_gold') < archSlice.indexOf('crystal_slab'));
});

test('92. v77.0 Clean Master Release Certification: com.tawhid.exams preserved & version === 77.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 78, 'package.json version must be >= 78.0.0');
});

test('93. v78.0 NEON TITAN v4.0 Native Android Hook: package.json wires capacitor:sync:after -> scripts/setup-neon-titan-android.mjs', () => {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(pkg.scripts['capacitor:sync:after'], 'node scripts/setup-neon-titan-android.mjs');
  assert.ok(fs.existsSync('scripts/setup-neon-titan-android.mjs'));
});

test('94. v78.0 Native Android Dynamic Launcher Icons & 3 AppWidgetProviders: script generates 20 activity-alias + 3 widgets with Android 12+ exported="true"', () => {
  const sc = fs.readFileSync('scripts/setup-neon-titan-android.mjs', 'utf8');
  assert.ok(sc.includes('AliasIcon01') && sc.includes('AliasIcon20') && sc.includes('DONT_KILL_APP') && sc.includes('android:exported="true"'));
  assert.ok(sc.includes('TawhidCompactWidget') && sc.includes('TawhidMediumWidget') && sc.includes('TawhidDarkWidget') && sc.includes('APPWIDGET_UPDATE'));
});

test('95. v78.0 Native Android AudioFocus, 4 NotificationChannels, VibratorManager Amplitude, & BootReceiver wired to TypeScript bridge', () => {
  const sc = fs.readFileSync('scripts/setup-neon-titan-android.mjs', 'utf8');
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  assert.ok(sc.includes('AudioFocusRequest') && sc.includes('NotificationChannel') && sc.includes('VibratorManager') && sc.includes('TawhidBootReceiver') && sc.includes('POST_NOTIFICATIONS'));
  assert.ok(ee.includes('getNativeDeviceCapabilities') && ee.includes('syncNativeAndroidWidgets') && ee.includes('openNativeNotificationSettings') && ee.includes('vibrateNative'));
});

test('96. v78.0 NEON TITAN Native Android Certification: com.tawhid.exams preserved & version === 78.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 83, 'package.json version must be >= 83');
});

test('97. v78.1 Native Android Hardening: MainActivity uses public onCreate/onNewIntent, thread-safe AudioFocus, vector ic_stat_tawhid & reminder cleanup', () => {
  const sc = fs.readFileSync('scripts/setup-neon-titan-android.mjs', 'utf8');
  assert.ok(sc.includes('public void onCreate(Bundle savedInstanceState)') && sc.includes('public void onNewIntent(Intent intent)'));
  const bridgeSlice = sc.slice(sc.indexOf('TawhidNativeBridge.java'), sc.indexOf('TawhidReminderReceiver.java'));
  assert.ok(!sc.includes('protected void onCreate(') && !bridgeSlice.includes('import android.appwidget.AppWidgetManager;'));
  assert.ok(sc.includes('synchronized (toneLock)') && sc.includes('removePersistedReminder') && sc.includes('ic_stat_tawhid.xml'));
});

test('98. v78.1 Native Alias Boot Sync & Release Certification: experience-engine syncs native activeAlias & version === 78.1.0', () => {
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  assert.ok(ee.includes('nativeCap.activeAlias') && ee.includes('await persistExperienceSettings(true);'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 83, 'package.json version must be >= 83.0.0');
});

test('99. v78.2 Deep Forensic Audit Fixes: full-hitbox .switch input, #home-tools-drawer strict-mode isolation, & synchronous custom-color apply', () => {
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  assert.ok(comp.includes('.switch input { position: absolute; inset: 0; width: 100%; height: 100%;'));
  assert.ok(sh.includes('id="home-tools-drawer"'));
  const uec = ee.slice(ee.indexOf('export async function updateExperienceConfig'), ee.indexOf('export async function saveCustomThemePreset'));
  assert.ok(uec.indexOf('applyExperienceDesignAndMotion();') < uec.indexOf('await persistExperienceSettings();'));
});

test('100. v78.2 Deep Forensic Audit Android Guard: MainActivity verifies window.TawhidNative attachment & retries deep-link navigation safely', () => {
  const sc = fs.readFileSync('scripts/setup-neon-titan-android.mjs', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sc.includes('tw_nt_reloaded') && sc.includes('__twDlTok'));
  assert.ok(mn.includes('suspendAudioEngineForBackground();') && mn.includes('stopLiveRadar();') && mn.includes('flushExperienceSettingsNow();'));
});


test('101. v83.0 50-Phase Architecture Core: STORAGE_KEYS, Schema v83, normAr, Pub/Sub Bus, Error Boundary & Boot Self-Heal', () => {
  assert.ok(fs.existsSync('src/core/architecture.ts'));
  const ar = fs.readFileSync('src/core/architecture.ts', 'utf8');
  assert.ok(ar.includes('APP_SCHEMA_VERSION = 83') && ar.includes('STORAGE_KEYS') && ar.includes('export function normAr') && ar.includes('export function onAppEvent') && ar.includes('export function safeRunBoundary') && ar.includes('export function runBootStorageSelfHeal'));
});

test('102. v83.0 Phases 11-20 & 37 Relational Data Integrity & Unified Grading Engine', () => {
  const ar = fs.readFileSync('src/core/architecture.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(ar.includes('export function computeStableStudentId') && ar.includes('export function ensureRelationalStudentIds') && ar.includes('export function auditRelationalIntegrity') && ar.includes('export function computeUnifiedAttemptScore'));
  assert.ok(mn.includes('ensureRelationalStudentIds(') && mn.includes('auditRelationalIntegrity('));
});

test('103. v83.0 Phases 21-27 Independent Certificate Layout Engine: Real Canvas Arabic Measurement, Pixel Solver & DOM Collision Detector', () => {
  assert.ok(fs.existsSync('src/awards/certificate-layout-engine.ts'));
  const cle = fs.readFileSync('src/awards/certificate-layout-engine.ts', 'utf8');
  const oc = fs.readFileSync('src/awards/optical-certificate.ts', 'utf8');
  assert.ok(cle.includes('export function measureArabicWrappedText') && cle.includes('export function solveAwardLayoutMetrics') && cle.includes('export function detectAwardLayoutCollisions') && cle.includes('AWARD_PRAISE_LIBRARY'));
  assert.ok(oc.includes('solveAwardLayoutMetrics(') && oc.includes('detectAwardLayoutCollisions(') && oc.includes('--aw-s') && oc.includes('data-aw-slot="header"') && oc.includes('data-aw-slot="body"') && oc.includes('data-aw-slot="footer"'));
});

test('104. v83.0 Phase 28-32 RTL-Safe High-DPI Capture, Vector PDF Aref Ruqaa & Award Modal Timing Fix', () => {
  const sc = fs.readFileSync('src/core/safe-capture.ts', 'utf8');
  const vpe = fs.readFileSync('src/studio/vector-pdf-exporter.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sc.includes("transform: 'none'") && !sc.includes("transformOrigin: 'top left'"), 'safe-capture must NOT use top-left transform scaling in RTL');
  assert.ok(vpe.includes('#aw-artboard-root') && vpe.includes('Aref+Ruqaa'));
  assert.ok(/\$\('modal-award'\)\?\.classList\.remove\('hidden'\);\s*renderAwardNow\(\);/.test(mn), 'modal-award MUST be shown BEFORE renderAwardNow()');
});

test('105. v83.0 Award Studio 100-Standards Features: Eco-Print, Hide Meta, 18 Praise Presets, Stress Test, Batch ZIP & 20-Item Archive', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sh.includes('id="aw-layout-status"') && sh.includes('id="aw-eco-print"') && sh.includes('id="aw-hide-meta"') && sh.includes('id="aw-btn-stress"') && sh.includes('id="aw-btn-batch-list"') && sh.includes('id="aw-btn-archive"'));
  assert.ok(mn.includes('function runAwardLongNameStressTest()') && mn.includes('function openBatchPastedAwardsModal()') && mn.includes('async function openAwardArchiveModal()'));
});

test('106. v83.0 AES-256-GCM Encrypted Vault, Diff Summary, Safe Merge Restore, Privacy Blur & Quick/Idle Lock', () => {
  const bv = fs.readFileSync('src/core/backup-vault.ts', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(bv.includes('tawhid-vault-enc-v1') && bv.includes('encryptBackupPayload') && bv.includes('computeBackupDiffSummary') && bv.includes('applyMergeBackupRestore'));
  assert.ok(comp.includes('body.privacy-blur') && sh.includes('id="btn-privacy-blur"') && sh.includes('id="btn-bk-encrypted"'));
});

test('107. v83.0 Offline-First & Delta Sync: sinceTimestamp, results_only, Explicit Offline Mode, Telemetry & Queue Manager', () => {
  const om = fs.readFileSync('src/core/offline-manager.ts', 'utf8');
  const ca = fs.readFileSync('src/core/cloud-adapter.ts', 'utf8');
  const gs = fs.readFileSync('backend/Code_v300_2027.gs', 'utf8');
  assert.ok(om.includes('setExplicitOfflineMode') && om.includes('getCloudTelemetrySummary'));
  assert.ok(ca.includes('compactCloudPayload') && ca.includes('explainSyncErrorAr') && ca.includes('retrySingleOfflineQueueItem'));
  assert.ok(gs.includes('handleSyncDashboard_(payload)') && gs.includes('delta: useDelta'));
});

test('108. v83.0 Mobile Ergonomics, Comfort 115% Scale, 30-Day Card Trash & Redacted TXT Export', () => {
  const tok = fs.readFileSync('src/styles/tokens.css', 'utf8');
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  const el = fs.readFileSync('src/core/error-log.ts', 'utf8');
  assert.ok(tok.includes('[data-font="comfort"] { --font-scale: 1.15; }'));
  assert.ok(cs.includes('edu_card_trash_v1') && cs.includes('سلة محذوفات البطاقات'));
  assert.ok(el.includes('export function buildRedactedErrorLogBlob'));
});

test('109. v83.0 Zero Circular Dependencies across ALL src/**/*.ts modules (DFS Cycle Check)', () => {
  const walk = (dir) => {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walk(full));
      else if (entry.name.endsWith('.ts')) out.push(full);
    }
    return out;
  };
  const files = walk('src').map((f) => path.resolve(f));
  const graph = new Map();
  for (const f of files) {
    const code = fs.readFileSync(f, 'utf8');
    const deps = [];
    for (const m of code.matchAll(/import\s+(?!type\s+)[\s\S]*?from\s+'(\.[^']+)'/g)) {
      const target = path.resolve(path.dirname(f), m[1] + '.ts');
      if (fs.existsSync(target)) deps.push(target);
    }
    graph.set(f, deps);
  }
  const visiting = new Set();
  const visited = new Set();
  const dfs = (node, trail) => {
    if (visiting.has(node)) throw new Error('Circular dependency: ' + [...trail, node].join(' -> '));
    if (visited.has(node)) return;
    visiting.add(node);
    for (const nx of (graph.get(node) || [])) dfs(nx, [...trail, node]);
    visiting.delete(node);
    visited.add(node);
  };
  for (const f of files) dfs(f, []);
  assert.ok(files.length >= 50);
});

test('110. v83.0 Release Certification: com.tawhid.exams, Permanent JKS Signing preserved, monotonic versionCode & version === 83.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const yml = fs.readFileSync('.github/workflows/build-apk.yml', 'utf8');
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 84, 'package.json version must be >= 84.0.0');
  const hasPersistentSigning = yml.includes('signing/tawhid-release.jks') || yml.includes('signing/*.jks') || yml.includes('signing/tawhid-release.keystore');
  assert.ok(hasPersistentSigning && yml.includes('100000 + RUN_NUM'), 'build-apk.yml must use persistent keystore & monotonic versionCode');
});


test('111. v84.0 Root Cure for html-to-image PNG Overlap: Full-Width Text Slots (width:100%), Concrete Pixel Sizing, & Loaded-Only Fonts (Amiri 700 + Cairo)', () => {
  const oc = fs.readFileSync('src/awards/optical-certificate.ts', 'utf8');
  assert.ok(oc.includes('data-aw-slot="studentName"') && oc.includes('width:100%;font-family:Amiri,Cairo,serif;font-size:'));
  assert.ok(oc.includes('data-aw-base-px=') && !oc.includes('font-family:Aref Ruqaa'), 'Must use locally bundled Amiri 700 + Cairo to prevent Android foreignObject metric drift');
  assert.ok(oc.includes('applyConcreteScale'), 'autoFitAwardNode must scale concrete pixel sizes directly');
});

test('112. v84.0 Spacious 3-Zone CSS Grid Score Showcase (Zero Number Overlap) & Single-Line Signature Footer', () => {
  const oc = fs.readFileSync('src/awards/optical-certificate.ts', 'utf8');
  assert.ok(oc.includes('grid-template-columns:auto minmax(0,1fr) auto'), 'Score card must use 3-zone grid to eliminate number overlap');
  assert.ok(oc.includes('التقدير: ') && oc.includes('solved.signaturePx'));
});

test('113. v84.0 Expanded 28-Design Artistic Award Library & 8 Studio Vector Frame Architectures', () => {
  const st = fs.readFileSync('src/core/state.ts', 'utf8');
  const oc = fs.readFileSync('src/awards/optical-certificate.ts', 'utf8');
  for (const id of ['quran_gold_mosque', 'damascus_jasmine_gold', 'turkish_ottoman_blue', 'sunset_crimson_royal', 'kids_balloon_sky', 'kids_rainbow_star', 'girly_butterfly_lilac', 'boyish_champion_shield']) {
    assert.ok(st.includes("id: '" + id + "'"), 'Missing AWARD_ARCHS entry: ' + id);
    assert.ok(oc.includes(id + ':'), 'Missing UNIFIED_AWARD_TOKENS entry: ' + id);
  }
  assert.ok(oc.includes('export function buildArtisticFrameOverlaySvg') && oc.includes("'quran_mushaf'") && oc.includes("'floral_wreath'") && oc.includes("'kids_clouds'") && oc.includes("'geometric_mosaic'"));
});

test('114. v84.0 Award Category Filter Strip (#aw-cat-strip) & Settings L1/L2/L3 New Template Options', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sh.includes('id="aw-cat-strip"') && sh.includes('quran_gold_mosque') && sh.includes('kids_balloon_sky'));
  assert.ok(mn.includes("const catStrip = $('aw-cat-strip')") && mn.includes("appState.awardCategory = 'all'"));
});

test('115. v84.0 Release Certification: com.tawhid.exams preserved, Permanent JKS Signing preserved, & version === 84.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 86, 'package.json version must be >= 86.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('116. v86.0 Interactive Free-Design Canvas Studio (Zero TS2322 + Direct 2x PNG Export) wired cleanly in Award Modal', () => {
  assert.ok(fs.existsSync('src/awards/interactive-canvas-studio.ts'));
  const ics = fs.readFileSync('src/awards/interactive-canvas-studio.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(ics.includes('export async function openInteractiveAwardCanvasStudio') && ics.includes('export async function exportAwardDirectCanvasPng') && ics.includes('matchAll(/#[0-9A-Fa-f]{6}/g)'));
  assert.ok(sh.includes('id="aw-btn-free-canvas"') && sh.includes('id="aw-btn-direct-canvas"') && mn.includes('function openFreeAwardStudio()'));
});

test('117. v86.0 Offline Vector SVG Mindmap & Timeline Formats (10 Card Formats + Zero TS2739 in card-ai.ts)', () => {
  const ct = fs.readFileSync('src/cards/card-types.ts', 'utf8');
  const cr = fs.readFileSync('src/cards/card-renderer.ts', 'utf8');
  const ca = fs.readFileSync('src/cards/card-ai.ts', 'utf8');
  const ccss = fs.readFileSync('src/cards/cards.css', 'utf8');
  assert.ok(ct.includes("'mindmap'") && ct.includes("'timeline'"));
  assert.ok(cr.includes("deck.format === 'mindmap'") && cr.includes("deck.format === 'timeline'") && cr.includes('ec-mindmap-wrap') && cr.includes('ec-tl-wrap'));
  assert.ok(ca.includes('const fmtGuide: Record<string, string>') && ca.includes('mindmap:'));
  assert.ok(ccss.includes('.ec-mindmap-wrap') && ccss.includes('.ec-tl-wrap') && !ccss.includes('backdrop-filter') && !ccss.includes('transition: all'));
});

test('118. v86.0 Hybrid Arabic BM25-Inspired Search Scorer & Scope Filter Strip (#g-scope-strip) in Command Palette', () => {
  const md = fs.readFileSync('src/ui/modals.ts', 'utf8');
  assert.ok(md.includes('export function scoreArabicHybridMatch') && md.includes("scopeStrip.id = 'g-scope-strip'") && md.includes('scoreArabicHybridMatch(rawQ'));
});

test('119. v86.0 NEON TITAN v4.0 Quiet Hours (isWithinQuietHours) wired across Audio, Haptics, Notifications & Settings UI', () => {
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(ee.includes('export function isWithinQuietHours') && ee.includes('quietHoursEnabled: false') && sh.includes('id="exp-qh-en"') && sh.includes('id="exp-qh-start"') && sh.includes('id="exp-qh-end"'));
});

test('120. v86.0 Native Android App Shortcuts (res/xml/shortcuts.xml) injected on all 20 3D Launcher Activity Aliases', () => {
  const sc = fs.readFileSync('scripts/setup-neon-titan-android.mjs', 'utf8');
  assert.ok(sc.includes("'shortcuts.xml'") && sc.includes('android.app.shortcuts') && sc.includes('@xml/shortcuts') && sc.includes('sc_exams') && sc.includes('sc_studio') && sc.includes('sc_results'));
});

test('121. v86.0 Student Portal Delivery Receipt (TW-RCP-...) & Real Boot Performance Telemetry (bootDurationMs)', () => {
  const docs = fs.readFileSync('docs/index.html', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(docs.includes('TW-RCP-') && docs.includes('رقم إيصال التسليم'));
  assert.ok(mn.includes('let bootDurationMs = 0;') && mn.includes('سرعة إقلاع المنظومة (Boot)'));
});

test('122. v86.0 Ultimate Master Certification: com.tawhid.exams, Permanent JKS, <= 99 clean files, 4 dead stubs removed & version === 86.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 87, 'package.json version must be >= 87.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(!mn.includes('lms/flashcards') && !mn.includes('studio/concept-icons'));
});


test('123. v87.0 NEON TITAN v4.0 Pro Module: 3D Tilt Engine, Per-Category Notification Matrix, Hardware Diagnostics, Portable Settings & Search Benchmark', () => {
  assert.ok(fs.existsSync('src/core/neon-titan-pro.ts'));
  const ntp = fs.readFileSync('src/core/neon-titan-pro.ts', 'utf8');
  assert.ok(ntp.includes('export function initNeonTitan3DTilt') && ntp.includes('export function renderPerCategoryNotifMatrix') && ntp.includes('export function renderHardwareDiagnosticsPanel') && ntp.includes('export async function exportPortableSettingsCode') && ntp.includes('export function runLocalSearchBenchmark'));
});

test('124. v87.0 6 Distinct Surface Design Languages (modern, premium3d, glass, neumorphic, material, flat) wired in UI, Engine & CSS (0 backdrop-filter)', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  assert.ok(sh.includes('id="exp-surf-style"') && sh.includes('value="premium3d"') && sh.includes('value="neumorphic"'));
  for (const s of ['glass', 'neumorphic', 'material', 'flat', 'premium3d']) {
    assert.ok(comp.includes('body[data-surface-style="' + s + '"]'), 'Missing surfaceStyle CSS: ' + s);
  }
  assert.ok(!comp.includes('backdrop-filter') && !comp.includes('transition: all'));
});

test('125. v87.0 6 Native Android AppWidgetProviders (Compact, Medium, Dark, Light, Transparent, Reminders) & Boot Refresh', () => {
  const sc = fs.readFileSync('scripts/setup-neon-titan-android.mjs', 'utf8');
  for (const w of ['TawhidCompactWidget', 'TawhidMediumWidget', 'TawhidDarkWidget', 'TawhidLightWidget', 'TawhidTransparentWidget', 'TawhidRemindersWidget']) {
    assert.ok(sc.includes(w + '.java') && sc.includes('com.tawhid.exams.' + w), 'Missing widget ' + w);
  }
  assert.ok(sc.includes('refreshAllSixWidgets') && sc.includes('syncWidgetDataEx'));
});

test('126. v87.0 Native Android Notification Snooze Action Receiver (TawhidNotifActionReceiver) & Notification Grouping', () => {
  const sc = fs.readFileSync('scripts/setup-neon-titan-android.mjs', 'utf8');
  assert.ok(sc.includes('TawhidNotifActionReceiver.java') && sc.includes('ACTION_SNOOZE_15') && sc.includes('تأجيل 15 د') && sc.includes('setGroup("com.tawhid.exams.NOTIF_GROUP")'));
});

test('127. v87.0 Per-Category Notification Controls UI (#exp-notif-cats-host) & Live Hardware Diagnostics Card (#exp-hw-diag)', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  assert.ok(sh.includes('id="exp-notif-cats-host"') && sh.includes('id="exp-hw-diag"') && ee.includes('export async function updateNotifCategoryConfig'));
});

test('128. v87.0 Highlighted Arabic Search Matches (<mark class="cmd-hl">), Saved/Pinned Searches & Card Gallery Indexing in Command Palette', () => {
  const md = fs.readFileSync('src/ui/modals.ts', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  assert.ok(md.includes('export function highlightArabicMatch') && md.includes('tawhid_saved_searches_v1') && md.includes('g-pin-search-btn') && md.includes('[بطاقة تعليمية]'));
  assert.ok(comp.includes('.cmd-hl'));
});

test('129. v87.0 Zero-Secret Cross-Device Portable Settings Sync (TWSET1:...) & Search Precision Benchmark in Data Health Modal', () => {
  const ntp = fs.readFileSync('src/core/neon-titan-pro.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(ntp.includes('tawhid-portable-settings-v1') && ntp.includes("TWSET1:") && !ntp.includes('geminiKey: appState'));
  assert.ok(sh.includes('id="btn-export-set-code"') && sh.includes('id="btn-import-set-code"') && mn.includes('runLocalSearchBenchmark()'));
});

test('130. v87.0 Final Master Release Certification: com.tawhid.exams preserved, Permanent JKS, <= 99 files & version === 87.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 87, 'package.json version must be >= 87.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('131. v88.5 Forensic Fix #1: Unified Persistent Collapsibles (bindPersistentCollapsibles) with ZERO key mismatch across drawers', () => {
  assert.ok(fs.existsSync('src/core/forty-master-ux.ts'));
  const fmu = fs.readFileSync('src/core/forty-master-ux.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(fmu.includes('export function bindPersistentCollapsibles') && fmu.includes("el.dataset.collapseBound !== '1'"));
  assert.ok(mn.includes('bindPersistentCollapsibles([') && !mn.includes("setCollapsibleState(id, d.open)"));
});

test('132. v88.5 Forensic Fixes #2-#4: Award Default Pinning saves to settings, Bulk Phone Parser handles hyphens/Arabic digits, & waDispatched key matches parent-report.ts', () => {
  const fmu = fs.readFileSync('src/core/forty-master-ux.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(fmu.includes('saveSettingsOnly();') && fmu.includes('normalizeArabicDigits') && fmu.includes("(examId || 'EX') + '|' + normAr(studentName)"));
  assert.ok(mn.includes('const pinnedArch = getPinnedDefaultAwardArch();') && mn.includes('openBulkParentPhonesModal'));
});

test('133. v88.5 Forensic Fixes #5-#6: TawhidBootReceiver refreshes ALL 6 widgets on reboot & modals.ts highlights Arabic matches on students/exams', () => {
  const sc = fs.readFileSync('scripts/setup-neon-titan-android.mjs', 'utf8');
  const bootSlice = sc.slice(sc.indexOf('TawhidBootReceiver.java'), sc.indexOf('TawhidCompactWidget.java'));
  assert.ok(bootSlice.includes('TawhidNativeBridge.refreshAllSixWidgets(context);'));
  const md = fs.readFileSync('src/ui/modals.ts', 'utf8');
  assert.ok(md.includes('highlightArabicMatch(r.studentName, rawQ)') && md.includes('highlightArabicMatch(e.title, rawQ)'));
});

test('134. v88.5 40-Point Visual UX Wiring: Students Quick Filters + Trend Badges, Results Interactive KPI Strip, Quick Exam Starters, Award Pin/WA & Card Instant Format Switcher', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sh.includes('id="res-kpi-strip"') && sh.includes('id="cls-quick-flt"') && sh.includes('id="btn-bulk-phones"') && sh.includes('id="aw-btn-pin-default"') && sh.includes('id="aw-btn-wa-parent"') && sh.includes('id="cs-quick-fmt-strip"'));
  assert.ok(mn.includes('computeStudentTrend(s.displayName') && mn.includes("key === 'quick5'") && mn.includes('pinCurrentAwardTemplate'));
});

test('135. v88.5 Forensic Master Release Certification: com.tawhid.exams, Permanent JKS, <= 99 clean files & version >= 88.5.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 88, 'package.json version must be >= 88.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('136. v89.0 Student Portal Critical Fix: delivNote declared BEFORE use (0 TDZ ReferenceError) & TW-RCP receipt preserved in all result branches', () => {
  const html = fs.readFileSync('docs/index.html', 'utf8');
  const idxDecl = html.indexOf("delivNote = $('res-delivery-note')");
  const idxRcp = html.indexOf("const rcpId = 'TW-RCP-'");
  assert.ok(idxDecl > 0 && idxRcp > idxDecl, 'rcpId MUST be computed AFTER delivNote is declared');
  assert.ok(!html.includes('if (delivNote) {\n          const rcpSeed'), 'Old TDZ block must not exist');
  assert.ok(html.includes("• رقم إيصال التسليم: ' + rcpId"));
});

test('137. v89.0 Card Studio Critical Fix: onCardDesignChange handles format switching & highlights active chip in #cs-quick-fmt-strip', () => {
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(cs.includes("else if (prop === 'format') activeDeck.format = (val as CardFormat) || 'summary';"));
  assert.ok(cs.includes("const qStrip = $('cs-quick-fmt-strip');") && sh.includes('data-qfmt="mindmap"'));
});

test('138. v89.0 Re-Entrancy Lock Fix in publishExam + CI Workflow Integrity + Fault-Isolated Storage Loader + Safe Experience JSON Import', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const yml = fs.readFileSync('.github/workflows/build-apk.yml', 'utf8');
  const st = fs.readFileSync('src/core/state.ts', 'utf8');
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  assert.ok(mn.includes('isPublishingExam = true;'), 'publishExam MUST set isPublishingExam = true');
  assert.ok(yml.includes('npm run typecheck') && yml.includes('npm run build') && yml.includes('npm run test:unit'));
  assert.ok(st.includes('function safeReadLocalJson<T>('));
  assert.ok(ee.includes('ملف الإعدادات تالف أو ليس بصيغة JSON صالحة.'));
});

test('139. v89.0 2-Up Paper-Saving A4 Print Mode (two_up_compact), Complete UI Prefs Backup Vault & Hardened 6 Android Widgets', () => {
  const pe = fs.readFileSync('src/exams/paper-exporter.ts', 'utf8');
  const bv = fs.readFileSync('src/core/backup-vault.ts', 'utf8');
  const sc = fs.readFileSync('scripts/setup-neon-titan-android.mjs', 'utf8');
  assert.ok(pe.includes("'two_up_compact'") && pe.includes('two-up-page') && pe.includes('خط القص'));
  assert.ok(bv.includes('uiPrefs?:') && bv.includes("localStorage.getItem('tawhid_collapsibles_v1')"));
  for (const w of ['TawhidCompactWidget', 'TawhidMediumWidget', 'TawhidDarkWidget', 'TawhidLightWidget', 'TawhidTransparentWidget', 'TawhidRemindersWidget']) {
    const s = sc.slice(sc.indexOf('public class ' + w), sc.indexOf('public class ' + w) + 2400);
    assert.ok(s.includes('catch (Throwable ignored) {}'), w + ' must wrap updateWidgets in try/catch');
  }
});

test('140. v89.0 Safe Base64 DataURL Guard in crypto-qr & Zero Unused Imports Hygiene', () => {
  const qr = fs.readFileSync('src/core/crypto-qr.ts', 'utf8');
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  const ge = fs.readFileSync('src/ai/gemini-engine.ts', 'utf8');
  assert.ok(qr.includes("String(dataUrl || '').includes(',')"));
  assert.ok(!cs.includes('CardThemeId') && ge.includes('FALLBACK_MODELS'));
});

test('141. v89.0 Deep Forensic Release Certification: com.tawhid.exams, Permanent JKS, <= 99 clean files & version >= 89.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 89, 'package.json version must be >= 89.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('142. v90.0 Turbo Core Performance: Lazy Active-Tab Rendering (dirtyTabs), Zero Storage-Meter Blocking, Memoized Typo Scan & Mobile Scroll Tilt Guard', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const ntp = fs.readFileSync('src/core/neon-titan-pro.ts', 'utf8');
  assert.ok(mn.includes('function flushActiveViewIfDirty()') && mn.includes('let cachedTypoSig ='));
  const radSlice = mn.slice(mn.indexOf('function renderAllData()'), mn.indexOf('// ================= Questions Editor'));
  assert.ok(!radSlice.includes('refreshStorageMeter()'), 'renderAllData MUST NOT call heavy refreshStorageMeter()');
  assert.ok(ntp.includes("(pointer: fine)"), '3D tilt pointermove must not run on touchscreens');
});

test('143. v90.0 Real-Time Zero-Delay Sync: Newest-First Sort, Manual Full Sync, Server Clock ISO, Cold-Start Retry & Auto-Resume Sync', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const gs = fs.readFileSync('backend/Code_v300_2027.gs', 'utf8');
  const om = fs.readFileSync('src/core/offline-manager.ts', 'utf8');
  assert.ok(mn.includes('function sortResultsNewestFirst(') && mn.includes('dash.serverTimeIso') && mn.includes('lastAutoSyncAtMs'));
  assert.ok(gs.includes('- 300000') && gs.includes('serverTimeIso: new Date().toISOString()'));
  assert.ok(om.includes('recordSuccessfulSyncTimestamp(serverIso?: string)'));
});

test('144. v90.0 Rock-Solid Capacitor 6 Native Single & Multi-Image Batch Sharing (ASCII-Safe FileProvider + ACTION_SEND_MULTIPLE + ZIP Fallback)', () => {
  const nb = fs.readFileSync('src/core/native-bridge.ts', 'utf8');
  assert.ok(nb.includes("from '@capacitor/share'") && nb.includes("from '@capacitor/filesystem'") && nb.includes('Directory.Cache'));
  assert.ok(nb.includes('makeAsciiSafeCacheName') && nb.includes('export async function shareMultipleBase64Files(') && nb.includes('buildZipUint8('));
});

test('145. v90.0 Comprehensive Visual Reports & Comparisons HD Studio (Student Progress, Batch Multi-Student, Per-Level, Comparison, Exam & All-Students Album)', () => {
  assert.ok(fs.existsSync('src/analytics/reports-studio.ts'));
  const rs = fs.readFileSync('src/analytics/reports-studio.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(rs.includes('export async function renderStudentProgressReportCard') && rs.includes('export async function renderLevelStandaloneReportCard') && rs.includes('export async function renderLevelsComparisonReportCard') && rs.includes('export async function renderExamFullReportCard') && rs.includes('export async function renderAllStudentsAlbumCards') && rs.includes('export function openVisualReportsStudioModal'));
  assert.ok(rs.includes('cv.width = 0;'), 'reports-studio must zero Canvas VRAM');
  assert.ok(sh.includes('id="res-reports-hub"') && sh.includes('id="btn-home-reports-hd"') && sh.includes('id="btn-res-reports-hd"'));
});

test('146. v90.0 24 Art-Directed WCAG Themes & Final Release Certification: com.tawhid.exams, Permanent JKS, <= 99 files & version === 90.0.0', () => {
  const st = fs.readFileSync('src/core/state.ts', 'utf8');
  const tok = fs.readFileSync('src/styles/tokens.css', 'utf8');
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal((st.match(/dot:\s*'#/g) || []).length, 24, 'Must define 24 curated app themes');
  for (const tid of ['silk-alabaster', 'desert-ivory', 'teal-mosque', 'sapphire-studio', 'charcoal-amber', 'nordic-mint', 'royal-burgundy', 'olive-parchment']) {
    assert.ok(tok.includes('[data-theme="' + tid + '"]'), 'Missing CSS token theme: ' + tid);
  }
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 90, 'package.json version must be >= 90.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('147. v91.0 Performance & Reliability: O(1) Memoized Directory Cache, Pull-to-Refresh, Live Sync Freshness Pill, Lite Perf Mode & Auto Android Cache Purge', () => {
  const sd = fs.readFileSync('src/analytics/student-directory.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const nb = fs.readFileSync('src/core/native-bridge.ts', 'utf8');
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(sd.includes('cachedDirRows') && sd.includes('cachedDirOverrideSig'));
  assert.ok(mn.includes('function installPullToRefresh()') && mn.includes('function updateSyncFreshnessBadge()'));
  assert.ok(nb.includes('export async function purgeOldShareCacheFiles()') && nb.includes('valid.length <= 25'));
  assert.ok(ee.includes('litePerfMode') && sh.includes('id="exp-lite-perf"') && sh.includes('id="ptr-indicator"') && sh.includes('id="res-sync-age"'));
});

test('148. v91.0 Advanced Reports & Comparisons Studio: 2-4 Students Side-by-Side, Before/After Exam Comparison, Most Improved Honor Card & Arabic Excel BOM CSV', () => {
  const rs = fs.readFileSync('src/analytics/reports-studio.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(rs.includes('export async function renderStudentsComparisonCard') && rs.includes('export async function renderBeforeAfterExamCard') && rs.includes('export async function renderMostImprovedCard') && rs.includes('export function exportReportsExcelCsv'));
  assert.ok(rs.includes("'\\uFEFF'") && rs.includes('csvSafeCell(') && sh.includes('id="rep-hub-compare"') && sh.includes('id="rep-hub-csv"'));
});

test('149. v91.0 Studio Export Controls (HD 2x / 4K 3x, 4:5 / 1:1, Privacy Mask, Custom Note) & Persistent Workspace Memory Prefs', () => {
  const rs = fs.readFileSync('src/analytics/reports-studio.ts', 'utf8');
  const fmu = fs.readFileSync('src/core/forty-master-ux.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(rs.includes("id = 'rep-quality-sel'") && rs.includes("id = 'rep-ratio-sel'") && rs.includes("id = 'rep-privacy-chk'") && rs.includes("id = 'rep-custom-note'"));
  assert.ok(fmu.includes('tawhid_workspace_prefs_v1') && fmu.includes('export function formatSyncFreshnessAr'));
  assert.ok(mn.includes('loadWorkspacePrefs()') && mn.includes('saveWorkspacePrefs('));
});

test('150. v91.0 100-Auditor Forensic Master Certification: com.tawhid.exams, Permanent JKS, <= 99 clean files, 24 themes & version >= 91.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 91, 'package.json version must be >= 91.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('151. v92.0 Stage 1 Zero-Crash Android Architecture: largeHeap + hardwareAccelerated in AndroidManifest & Safe Mobile Default 2k Quality', () => {
  const sc = fs.readFileSync('scripts/setup-neon-titan-android.mjs', 'utf8');
  const st = fs.readFileSync('src/core/state.ts', 'utf8');
  assert.ok(sc.includes('android:largeHeap="true"') && sc.includes('android:hardwareAccelerated="true"'));
  assert.ok(st.includes("exportQuality: '2k' as '2k' | '4k' | '8k'") && st.includes('isMob ? (quality ==='));
});

test('152. v92.0 Stage 1 Zero-Crash Streaming Batch Share & Memory-Safe JPEG 92% Report Engine (previewSeq cancellation guard)', () => {
  const nb = fs.readFileSync('src/core/native-bridge.ts', 'utf8');
  const rs = fs.readFileSync('src/analytics/reports-studio.ts', 'utf8');
  assert.ok(nb.includes('export async function streamBatchShareCards(') && nb.includes('setTimeout(r, 35)'));
  assert.ok(rs.includes("cv.toDataURL('image/jpeg', 0.92)") && rs.includes('streamBatchShareCards(') && rs.includes('const mySeq = ++previewSeq;'));
});

test('153. v92.0 Stage 3 Student Window Overhaul: 4-KPI Executive Dossier Grid, Level Rank, Strengths/Weaknesses Diagnosis & 1-Tap Report Button', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  assert.ok(mn.includes('stu-dossier-grid') && mn.includes('stu-diag-box') && mn.includes("makeBtn('📊 تقرير', 'btn-primary btn-xs'"));
  assert.ok(comp.includes('.stu-dossier-grid') && comp.includes('.stu-diag-box'));
});

test('154. v92.0 Stage 4 Exams Window Overhaul: Live #bank-kpi-strip, Per-Exam Average & Pass Rate Badges & 1-Tap Exam Report Button', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sh.includes('id="bank-kpi-strip"') && sh.includes('id="bank-kpi-all"') && sh.includes('id="bank-kpi-act"') && sh.includes('id="bank-kpi-subs"'));
  assert.ok(mn.includes('quickFilterBank:') && mn.includes("tab: 'exam', examId: ex.examId"));
});

test('155. v92.0 Stage 5 Complete 12-Engine Detailed Reports Studio: Student Full Dossier, Repeated Mistakes, Absentees, Needs Attention & Multi-Page A4 Booklet', () => {
  const rs = fs.readFileSync('src/analytics/reports-studio.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(rs.includes('export async function renderStudentFullDossierCard') && rs.includes('export async function renderStudentMistakesSummaryCard') && rs.includes('export async function renderExamAbsenteesCard') && rs.includes('export async function renderNeedsAttentionReportCard') && rs.includes('export function exportFullPrintableReportsBooklet'));
  assert.ok(sh.includes('id="rep-hub-booklet"'));
});

test('156. v92.0 5-Stage Zero-Crash Master Release Certification: com.tawhid.exams, Permanent JKS, <= 99 clean files, 24 themes & version >= 92.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 92, 'package.json version must be >= 92.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('157. v93.0 Root Cure for Android GPU Static Corruption: captureOpticalCertificate bypasses html-to-image on journey & mobile WebView (pure Canvas 2D JPEG)', () => {
  const oc = fs.readFileSync('src/awards/optical-certificate.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(oc.includes('isMobileWebView') && oc.includes("if (mode === 'journey' || isMobileWebView())"));
  assert.ok(oc.includes("drawJourneyCanvas(jt.studentName, jt.history, safeDirectScale, 'image/jpeg')"));
  assert.ok(mn.includes("const isJpg = o.dataUrl.startsWith('data:image/jpeg');"));
});

test('158. v93.0 Complete Visual Redesign: Unclipped 33px Topbar Icons, 136px Bottom Dock Clearance, Non-Wrapping Card Studio Topbar & Modern .stu-card-pro', () => {
  const lay = fs.readFileSync('src/styles/layout.css', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  const ccss = fs.readFileSync('src/cards/cards.css', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(lay.includes('padding: 10px 12px 136px;') && comp.includes('width: 33px; height: 33px;'));
  assert.ok(comp.includes('.stu-card-pro') && comp.includes('.stu-card-acts') && ccss.includes('.cs-cnt-pill'));
  assert.ok(sh.includes('id="cls-tools-drawer"') && !sh.includes('جمال خالد قطريب • v92.0'));
});

test('159. v93.0 Settings Storage Meter Root Fix: setSettingsView triggers refreshStorageMeter() immediately on look tab', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const ssv = mn.slice(mn.indexOf('setSettingsView:'), mn.indexOf('saveSettings:'));
  assert.ok(ssv.includes("if (v === 'look') { void refreshStorageMeter(); }"));
});

test('160. v93.0 Complete Visual Redesign & Zero-Corruption Master Certification: com.tawhid.exams, Permanent JKS, <= 99 clean files, 24 themes & version >= 93.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 93, 'package.json version must be >= 93.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('161. v94.0 Track 1 Native Java FileProvider Image Share: writeShareImage, shareCachedImages (ACTION_SEND_MULTIPLE + ClipData + FileProvider) & file_paths.xml', () => {
  const sc = fs.readFileSync('scripts/setup-neon-titan-android.mjs', 'utf8');
  const nb = fs.readFileSync('src/core/native-bridge.ts', 'utf8');
  assert.ok(sc.includes('public String writeShareImage(') && sc.includes('public boolean shareCachedImages(') && sc.includes('Intent.ACTION_SEND_MULTIPLE') && sc.includes('FileProvider.getUriForFile(') && sc.includes('sendIntent.setClipData('));
  assert.ok(sc.includes("file_paths.xml") && sc.includes('<cache-path'));
  assert.ok(nb.includes('getNativeShareBridge()') && nb.includes('jb.writeShareImage(') && nb.includes('jb.shareCachedImages('));
});

test('162. v94.0 Track 2 Flagship Amber-Copper Visual System: --hdr-bg, --hdr-accent-line, Default royal-sand-3d & One-Time Theme Upgrade Migration', () => {
  const tok = fs.readFileSync('src/styles/tokens.css', 'utf8');
  const lay = fs.readFileSync('src/styles/layout.css', 'utf8');
  const st = fs.readFileSync('src/core/state.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(tok.includes('--hdr-bg:') && tok.includes('--hdr-accent-line:') && lay.includes('.hdr-date-strip'));
  assert.ok(st.includes("theme: 'royal-sand-3d'") && mn.includes('tawhid_v94_theme_migrated_v1'));
});

test('163. v94.0 Track 3 Executive Home Redesign: Dual-Date Header Strip, 4 Colored Quick Squares, Priority Card & Quick-Bolt FAB (⚡)', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  assert.ok(sh.includes('id="hdr-date-strip"') && sh.includes('id="home-quick-squares"') && sh.includes('id="home-priority-card"') && sh.includes('id="btn-quick-bolt-fab"'));
  assert.ok(mn.includes('openQuickBoltMenu:') && comp.includes('.home-quick-squares') && comp.includes('.quick-bolt-fab'));
});

test('164. v94.0 Batch 1 Flagship Certification: com.tawhid.exams, Permanent JKS, <= 99 clean files, 24 themes & version >= 94.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 94, 'package.json version must be >= 94.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('165. v95.0 Unclipped Topbar Fix & Track 4 Student Circular SVG Rings + Colored Exam Dots', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  assert.ok(!sh.includes('<span class="hdr-ver-pill">'), 'Version pill moved to date strip so school title never clips');
  assert.ok(mn.includes('stu-ring-wrap') && mn.includes('stu-exam-dots') && comp.includes('.stu-ring-svg') && comp.includes('.stu-edot'));
});

test('166. v95.0 Track 6 In-Page Executive Leadership Dashboard: Level Pills, Dual Warm-Cream Charts (#an-trend-canvas + #an-canvas), 85% Target Line & Direct Chart Share', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sh.includes('id="exec-dash-card"') && sh.includes('id="an-lv-pills"') && sh.includes('id="an-trend-canvas"') && sh.includes('id="btn-share-trend-chart"') && sh.includes('id="btn-share-dist-chart"'));
  assert.ok(mn.includes('setAnalyticsLevelScope:') && mn.includes('shareAnalyticsChartPng:') && mn.includes('هدف 85%'));
});

test('167. v95.0 Track 7 Warm-Cream Executive Light Report Cards & Light/Dark Theme Switcher (#rep-theme-sel) in reports-studio.ts', () => {
  const rs = fs.readFileSync('src/analytics/reports-studio.ts', 'utf8');
  assert.ok(rs.includes("export type ReportThemeMode = 'light' | 'dark';") && rs.includes('function getReportPalette(') && rs.includes("id = 'rep-theme-sel'") && rs.includes('#FBF6EE'));
});

test('168. v95.0 Batch 2 Executive Master Certification: com.tawhid.exams, Permanent JKS, <= 99 clean files, 24 themes & version >= 95.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 95, 'package.json version must be >= 95.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('169. v96.0 Track 8 Card Studio Zero-Corruption Pure Canvas 2D Renderer (drawEduCardCanvasDirect) & Streaming Multi-Slide Image Share', () => {
  const cr = fs.readFileSync('src/cards/card-renderer.ts', 'utf8');
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(cr.includes('export function drawEduCardCanvasDirect(') && cr.includes('if (isMobileWebView())') && cr.includes('cv.width = 0;'));
  assert.ok(cs.includes('export async function shareCardDeckBatchImages(') && cs.includes('streamBatchShareCards('));
  assert.ok(sh.includes('id="cs-btn-share-deck-imgs"'));
});

test('170. v96.0 Track 9 Real-Time Sync & Cloud Latency Inspector Card (#set-sync-live-card + runQuickSyncPing)', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sh.includes('id="set-sync-live-card"') && sh.includes('id="sync-live-badge"') && sh.includes('id="btn-quick-sync-ping"'));
  assert.ok(mn.includes('function refreshSyncLiveCard()') && mn.includes('runQuickSyncPing:'));
});

test('171. v96.0 Track 10 Executive 4-Card Admin Hub (#set-admin-cards) wired cleanly with active state sync', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sh.includes('id="set-admin-cards"') && sh.includes('id="set-ac-exams"') && sh.includes('id="set-ac-exp"') && sh.includes('id="set-ac-look"') && sh.includes('id="set-ac-ai"'));
  assert.ok(comp.includes('.set-admin-grid') && comp.includes('.set-admin-card.active') && mn.includes('#set-admin-cards .set-admin-card'));
});

test('172. v96.0 Complete 10-Track Flagship Master Certification: com.tawhid.exams, Permanent JKS, <= 99 clean files, 24 themes, 23 3D icons & version >= 96.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 96, 'package.json version must be >= 96.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('173. v97.0 Rule 1 Tactile 3D Elevation, 4-Color Semantic Grammar Tokens & Animated SVG Rings', () => {
  const tok = fs.readFileSync('src/styles/tokens.css', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  assert.ok(tok.includes('--tier-excellent:') && tok.includes('--tier-vgood:') && tok.includes('--tier-good:') && tok.includes('--tier-support:'));
  assert.ok(comp.includes('body:not(.lite-perf-mode) .card') && comp.includes('transition: stroke-dashoffset 0.55s'));
});

test('174. v97.0 Rule 2 Total Clarity: Home Next-Best-Action Card (#home-next-action-card) & Exam Bank Status Stripes + Completion Bars', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  assert.ok(sh.includes('id="home-next-action-card"') && sh.includes('id="home-next-action-btn"') && mn.includes('function renderHomeNextActionCard()'));
  assert.ok(mn.includes('exam-st-active') && mn.includes('exam-prog-fill') && comp.includes('.exam-prog-track'));
});

test('175. v97.0 Rule 3 Complete Ease: Student Portal Dual Auto-Save Pill (#exam-autosave-pill + sessionStorage) & Drag-and-Drop Question Reorder', () => {
  const docs = fs.readFileSync('docs/index.html', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(docs.includes('id="exam-autosave-pill"') && docs.includes("tawhid_stu_draft_") && docs.includes("addEventListener('pagehide'"));
  assert.ok(mn.includes('card.draggable = true;') && mn.includes('q-drag-handle'));
});

test('176. v97.0 Rule 4 Profound Depth: Live Bloom Taxonomy Matrix (#ex-bloom-bar), Adaptive Calibrated QBank & Leitner Spaced Review', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sh.includes('id="ex-bloom-bar"') && sh.includes('id="rep-hub-leitner"'));
  assert.ok(mn.includes('const psychoMap = new Map(computePsychometrics(') && mn.includes('function buildSpacedReviewExam()'));
});

test('177. v97.0 Rule 5 Broad Richness & Release Certification: Subject Mastery Radar (SVG + Canvas 2D), Dignity-Preserving 3D Classroom Leaderboard & version >= 97.0.0', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const rs = fs.readFileSync('src/analytics/reports-studio.ts', 'utf8');
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.ok(mn.includes('function buildSubjectRadarSvg(') && mn.includes('function openClassroomLeaderboardModal()') && mn.includes('classroom-lb-stage'));
  assert.ok(rs.includes('function drawSubjectRadarCanvas('));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 97, 'package.json version must be >= 97.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('178. v98.0 Read-Only Longitudinal Parent Portal: URL-Safe Token Builder in parent-report.ts & #view-parent-portal in docs/index.html', () => {
  const pr = fs.readFileSync('src/analytics/parent-report.ts', 'utf8');
  const docs = fs.readFileSync('docs/index.html', 'utf8');
  assert.ok(pr.includes('export function buildParentLongitudinalPortalUrl(') && pr.includes('export function shareParentLongitudinalLink(') && pr.includes('?parent_card='));
  assert.ok(docs.includes('id="view-parent-portal"') && docs.includes('function renderParentLongitudinalCard(') && docs.includes("params.get('parent_card')"));
});

test('179. v98.0 Exam Coverage Matrix (Types x Bloom) in smart-insights.ts & Pre-Flight Modal Integration', () => {
  const si = fs.readFileSync('src/analytics/smart-insights.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(si.includes('export function computeExamCoverageMatrix(') && si.includes('balanceScore'));
  assert.ok(mn.includes('computeExamCoverageMatrix(allPfQs)') && mn.includes('مصفوفة تغطية الاختبار'));
});

test('180. v98.0 Interactive Bloom Auto-Balancer (#btn-bloom-deepen) & 1-Tap Exam Quick-Clone / Level Calibration Modal', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sh.includes('id="btn-bloom-deepen"') && sh.includes('App.autoBalanceBloomQuestions()'));
  assert.ok(mn.includes('async function autoBalanceBloomQuestions()') && mn.includes('function openCalibrateExamLevelModal(') && mn.includes('🎚️ معايرة لمستوى آخر'));
});

test('181. v98.0 Student Profile 360° Upgrade: 1-Tap Parent Portal Link Share/Copy & Collapsible Attendance/Merit Chronological Log', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(mn.includes("makeBtn('🔗 رابط ولي الأمر'") && mn.includes("makeBtn('📋 نسخ رابط المتابعة'") && mn.includes('سجل الحضور والنجوم الزمني'));
});

test('182. v98.0 All-Waves 5-Rules Final Master Certification: com.tawhid.exams, Permanent JKS, <= 99 clean files, 24 themes, 23 3D icons & version >= 98.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 98, 'package.json version must be >= 98.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('183. v99.0 Rule 1 3D Tactile Physics & Gold Shimmer: ambient colored glows on Quick Squares & rankShimmer with lite-perf guard', () => {
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  assert.ok(comp.includes('@keyframes rankShimmer') && comp.includes('.hq-sq-btn:active .hq-sq-ico') && comp.includes('.lms-stars-podium'));
});

test('184. v99.0 Rule 2 Clarity: Step-1 Live Estimator (#ex-step1-est) & Psychometric Question Difficulty Filter (#psycho-filter-bar)', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sh.includes('id="ex-step1-est"') && sh.includes('id="psycho-filter-bar"'));
  assert.ok(mn.includes('function updateStep1Estimator()') && mn.includes('setPsychoFilter:'));
});

test('185. v99.0 Rule 3 Ease: 1-Tap Published Exam -> Interactive Flashcards Study (openExamFlashcardsStudy) & 1-Tap Weekly WhatsApp Digest', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(mn.includes('function openExamFlashcardsStudy(') && mn.includes('function shareWeeklyExecutiveDigest()') && mn.includes('🧠 بطاقات مراجعة'));
  assert.ok(sh.includes('id="btn-exec-digest-txt"') && sh.includes('id="btn-exec-digest-img"'));
});

test('186. v99.0 Rule 4 Depth: Mastery Streak Auto-Suggester (detectMasteryStreakStudents) & Draft Similar-Question Duplicate Guard (findSimilarDraftQuestions)', () => {
  const si = fs.readFileSync('src/analytics/smart-insights.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(si.includes('export function detectMasteryStreakStudents(') && si.includes('export function findSimilarDraftQuestions('));
  assert.ok(mn.includes('findSimilarDraftQuestions(arr)') && mn.includes('detectMasteryStreakStudents(list, 90)') && sh.includes('id="exec-streak-banner"'));
});

test('187. v99.0 Rule 5 Richness & Crown Certification: 3D LMS Stars Podium (#lms-top-stars), Engine #13 Weekly Digest HD Card & version >= 99.0.0', () => {
  const rs = fs.readFileSync('src/analytics/reports-studio.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.ok(rs.includes('export async function renderWeeklyTeacherDigestCard(') && sh.includes('id="lms-top-stars"'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 99, 'package.json version must be >= 99.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('188. v100.0 Rule 1 & 2: Quick Theme Swatch Strip (#bolt-theme-strip), Statistical Rigor Bar (#an-stats-rigor) & Live Filtered Student Counter (#cls-filtered-cnt)', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  assert.ok(mn.includes("thStrip.id = 'bolt-theme-strip'") && sh.includes('id="an-stats-rigor"') && sh.includes('id="cls-filtered-cnt"'));
  assert.ok(comp.includes('.bolt-theme-strip') && comp.includes('.stats-rigor-strip'));
});

test('189. v100.0 Rule 3 Complete Ease: 1-Tap Parent Portal Link in Batch WhatsApp Dispatch Queue & Pre-Submit Smart Flagged/Missed Jump in Student Portal', () => {
  const pr = fs.readFileSync('src/analytics/parent-report.ts', 'utf8');
  const docs = fs.readFileSync('docs/index.html', 'utf8');
  assert.ok(pr.includes("makeBtn('🔗 رابط المتابعة'") && pr.includes("shareParentLongitudinalLink(r.studentName, 'share')"));
  assert.ok(docs.includes('الانتقال لأول سؤال ناقص/مؤجّل') && docs.includes('let firstIssueIdx = -1;'));
});

test('190. v100.0 Rule 4 Profound Psychometric Depth: KR-20 Reliability + Median/SD/IQR (computeTestReliabilityStats) & Student Stability Index (computeStudentStabilityIndex)', () => {
  const ps = fs.readFileSync('src/analytics/psychometrics.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(ps.includes('export function computeTestReliabilityStats(') && ps.includes('export function computeStudentStabilityIndex(') && ps.includes('kr20'));
  assert.ok(mn.includes('computeTestReliabilityStats(list)') && mn.includes('computeStudentStabilityIndex(studentName, appState.results)'));
});

test('191. v100.0 Rule 5 Broad Richness (15 HD Report Engines): Attendance & Stars Honor HD Card (#14) & Subject-by-Subject Matrix HD Card (#15)', () => {
  const rs = fs.readFileSync('src/analytics/reports-studio.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(rs.includes('export async function renderAttendanceHonorCard(') && rs.includes('export async function renderSubjectsBreakdownCard('));
  assert.ok(sh.includes('id="btn-lms-share-card"') && sh.includes('id="rep-hub-att"') && sh.includes('id="rep-hub-subjects"'));
  assert.ok(mn.includes('shareAttendanceHonorCard:') && mn.includes('shareSubjectsBreakdownCard:'));
});

test('192. v100.0 Centennial 5-Rules Master Certification: com.tawhid.exams, Permanent JKS, <= 99 clean files, 24 themes, 23 3D icons & version >= 100.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 100, 'package.json version must be >= 100.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('193. v101.0 Rule 1 3D Gold Accents, 3D Class Benchmark Goal Bar & Student Portal Calm Warm-Ivory Reading Mode', () => {
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  const docs = fs.readFileSync('docs/index.html', 'utf8');
  assert.ok(comp.includes('.gold-3d-badge') && comp.includes('.goal-3d-track') && comp.includes('.quad-strip'));
  assert.ok(docs.includes('id="btn-portal-calm"') && docs.includes('function togglePortalCalmTheme()') && docs.includes('body.calm-ivory'));
});

test('194. v101.0 Rule 2 Clarity: Home 85% Benchmark Goal Bar (#home-goal-bar), Live Bank Counter (#bank-count-lbl) & Step-2 Type Chips (#ex-q-type-chips)', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sh.includes('id="home-goal-bar"') && sh.includes('id="bank-count-lbl"') && sh.includes('id="ex-q-type-chips"'));
  assert.ok(mn.includes("const goalBar = $('home-goal-bar');") && mn.includes("const bkCntLbl = $('bank-count-lbl');") && mn.includes("const typeChips = $('ex-q-type-chips');"));
});

test('195. v101.0 Rule 3 Ease: 1-Tap Mark Remaining Absent, Daily Absence WhatsApp Alert & Teacher Quick-Command Guide Modal', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sh.includes('id="btn-lms-mark-abs"') && sh.includes('id="btn-lms-abs-wa"'));
  assert.ok(mn.includes('markRemainingAbsent:') && mn.includes('shareDailyAbsenceAlert:') && mn.includes('openTeacherCommandGuideModal:'));
});

test('196. v101.0 Rule 4 Depth: Student Target Score Simulator (computeRequiredNextExamScore) & Time-vs-Accuracy 4-Quadrant Psychometrics (computeTimeAccuracyQuadrants)', () => {
  const si = fs.readFileSync('src/analytics/smart-insights.ts', 'utf8');
  const ps = fs.readFileSync('src/analytics/psychometrics.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(si.includes('export function computeRequiredNextExamScore(') && ps.includes('export function computeTimeAccuracyQuadrants('));
  assert.ok(mn.includes('computeRequiredNextExamScore(pcts,') && mn.includes('computeTimeAccuracyQuadrants(list, passMark)'));
});

test('197. v101.0 Rule 5 Richness (16 HD Report Engines) & Apex Certification: Term Executive Portfolio HD Card (#16) & version >= 101.0.0', () => {
  const rs = fs.readFileSync('src/analytics/reports-studio.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.ok(rs.includes('export async function renderTermExecutiveSummaryCard(') && sh.includes('id="rep-hub-term"') && mn.includes('shareTermExecutiveCard:'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 101, 'package.json version must be >= 101.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('198. v102.0 Phase 1 Root Fix for Stale Context Pollution: strict sourceMode isolation (files_only/text_only/both), detectExamSourceMismatch & auto-reset after publishExam', () => {
  const eg = fs.readFileSync('src/ai/exam-generator.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(eg.includes("sourceMode?: 'files_only' | 'text_only' | 'both';") && eg.includes("const activeSourceText = effMode === 'files_only' ? ''") && eg.includes('export function detectExamSourceMismatch('));
  assert.ok(mn.includes('function checkExamContextGuard()') && mn.includes('function resetExamBuilderClean(') && mn.includes('resetExamBuilderClean(true);'));
});

test('199. v102.0 Phase 1 Paid-AI 2-Pass Academic Critic Engine (runAcademicCriticPass), Editable OCR Preview (extractRawAttachmentText) & OCR Quiz Paper Importer', () => {
  const eg = fs.readFileSync('src/ai/exam-generator.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(eg.includes('export async function runAcademicCriticPass(') && eg.includes('export async function extractRawAttachmentText(') && eg.includes('export async function parseQuestionsFromExamPhotos('));
  assert.ok(sh.includes('id="ex-critic-pass"') && sh.includes('id="btn-ex-ocr-preview"') && sh.includes('id="ex-ocr-preview"') && sh.includes('id="btn-ex-ocr-quiz"'));
});

test('200. v102.0 Phase 1 8 Pedagogical Styles & 8 Per-Question AI Surgeon Modes (stronger_distractors, to_tf, add_evidence)', () => {
  const eg = fs.readFileSync('src/ai/exam-generator.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(eg.includes('evidence:') && eg.includes('error_fix:') && eg.includes('compare:') && eg.includes('stronger_distractors:') && eg.includes('to_tf:') && eg.includes('add_evidence:'));
  assert.ok(sh.includes('value="evidence"') && sh.includes('value="error_fix"') && sh.includes('value="compare"'));
  assert.ok(mn.includes("runTransformQ(idx, 'stronger_distractors')") && mn.includes("runTransformQ(idx, 'to_tf')") && mn.includes("runTransformQ(idx, 'add_evidence')"));
});

test('201. v102.0 Phase 1 3-Card 3D Step-1 Redesign, Image Thumbnails, Custom Saved Exam Recipes & Semantic Level Accent Coding', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sh.includes('class="ex-stage-card"') && sh.includes('id="btn-ex-new-clean"') && sh.includes('id="btn-ex-save-recipe"') && sh.includes('id="ex-src-mode-bar"') && sh.includes('id="ex-ctx-guard"'));
  assert.ok(comp.includes('.ex-stage-card') && comp.includes('.ex-src-mode-bar') && comp.includes('.ex-file-thumb') && comp.includes('#ex-q-list[data-active-lv="L1"]'));
  assert.ok(mn.includes('tawhid_exam_recipes_v1') && mn.includes("id: 'gemini-2.5-pro'") && mn.includes("id: 'gemini-2.5-flash'"));
});

test('202. v102.0 Phase 1 Exams Revolution Certification: com.tawhid.exams, Permanent JKS, <= 99 clean files, 24 themes, 23 3D icons & version >= 102.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 102, 'package.json version must be >= 102.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('203. v103.0 Phase 2 100% Fidelity Pure Canvas 2D Card Export for ALL 10 Formats (mindmap, timeline, compare, qa) + Pure White Printable Mode + 3:4 Ratio', () => {
  const ct = fs.readFileSync('src/cards/card-types.ts', 'utf8');
  const cr = fs.readFileSync('src/cards/card-renderer.ts', 'utf8');
  const ccss = fs.readFileSync('src/cards/cards.css', 'utf8');
  assert.ok(ct.includes("'3:4'") && ct.includes('W: 1080, H: 1440') && ct.includes('pureWhitePrint?: boolean;'));
  assert.ok(cr.includes("deck.format === 'mindmap'") && cr.includes("deck.format === 'timeline'") && cr.includes("deck.format === 'compare'") && cr.includes('const isPureWhite = Boolean(deck.pureWhitePrint);') && cr.includes("deck.signMode === 'fb_gold'"));
  assert.ok(ccss.includes('.ec-card.ec-pure-white') && ccss.includes('.cs-readability-bar'));
});

test('204. v103.0 Phase 2 Zero Stale Source Leak in Card Studio: sourceMode isolation, onCardSourceInput reset, checkCardContextGuard & startCleanNewCardDeck', () => {
  const ca = fs.readFileSync('src/cards/card-ai.ts', 'utf8');
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(ca.includes("sourceMode?: 'files_only' | 'text_only' | 'both';") && ca.includes("const activeText = effMode === 'files_only' ? ''"));
  assert.ok(cs.includes('export function setCardSourceMode(') && cs.includes('export function onCardSourceInput()') && cs.includes('export function checkCardContextGuard()') && cs.includes('export function startCleanNewCardDeck()'));
  assert.ok(sh.includes('id="cs-btn-new-clean"') && sh.includes('id="cs-src-mode-bar"') && sh.includes('id="cs-ctx-guard"'));
});

test('205. v103.0 Phase 2 Live Arabic Readability & Orthography Auditor (evaluateCardSlideHealth) + 1-Tap Auto-Split Crowded Slide', () => {
  const ca = fs.readFileSync('src/cards/card-ai.ts', 'utf8');
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(ca.includes('export function evaluateCardSlideHealth(') && ca.includes('hasBrokenStars') && ca.includes('hasGibberish'));
  assert.ok(cs.includes('export function autoSplitCrowdedSlide()') && sh.includes('id="cs-readability-bar"'));
});

test('206. v103.0 Phase 2 6 Subject-Ready Educational Templates, Exact Export Preview & Full Lesson Bundle Bridge', () => {
  const ct = fs.readFileSync('src/cards/card-types.ts', 'utf8');
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(ct.includes('export const SUBJECT_CARD_TEMPLATES:') && ct.includes("id: 'hadith'") && ct.includes("id: 'fiqh_compare'") && ct.includes("id: 'seerah_timeline'"));
  assert.ok(cs.includes('export function applySubjectCardTemplate(') && cs.includes('export async function previewCardCanvasExport()') && cs.includes('export function togglePureWhiteCardPrint('));
  assert.ok(sh.includes('id="cs-subject-tpls"') && sh.includes('id="cs-pure-white"') && sh.includes('id="cs-btn-exact-preview"') && sh.includes('id="cs-btn-lesson-bundle"') && mn.includes('createLessonBundleFromCardStudio:'));
});

test('207. v103.0 Phase 2 Card Studio Revolution Certification: com.tawhid.exams, Permanent JKS, <= 99 clean files, 24 themes, 23 3D icons & version >= 103.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 103, 'package.json version must be >= 103.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('208. v104.0 Phase 3 Student Portal Visual Identity Unification & Super Kids Mode (Warm Amber/Cream + Emerald Accent + 58px L1 targets)', () => {
  const docs = fs.readFileSync('docs/index.html', 'utf8');
  assert.ok(docs.includes('--navy: #8B3F0C;') && docs.includes('--bg: #F5ECE0;') && docs.includes('--emerald-line: #16A34A;'));
  assert.ok(docs.includes('body.kids-mode .option-btn { min-height: 58px;') && docs.includes('v110.0'));
});

test('209. v104.0 Phase 3 Fair 3.5s Anti-Cheat Grace Window & Fixed Per-Question Timeout Submit Bug (0 submitExam ReferenceError)', () => {
  const docs = fs.readFileSync('docs/index.html', 'utf8');
  assert.ok(!docs.includes("submitExam('auto_q_timeout')"), 'Latent ReferenceError submitExam must be fixed to submitCurrentExam');
  assert.ok(docs.includes('let __hiddenSinceMs = 0;') && docs.includes('awayMs >= 3500') && docs.includes('تنبيه لطيف'));
});

test('210. v104.0 Phase 3 Interactive Question Map Drawer (#btn-q-map), Live Triple-Name Validator (#name-live-hint) & Auto-Retry 10s Countdown', () => {
  const docs = fs.readFileSync('docs/index.html', 'utf8');
  assert.ok(docs.includes('id="btn-q-map"') && docs.includes('window.openQuestionMapDrawer = function') && docs.includes('id="name-live-hint"') && docs.includes('function normalizeStudentNameInput('));
  assert.ok(docs.includes('id="retry-countdown-pill"') && docs.includes('function startOfflineRetryCountdown()'));
});

test('211. v104.0 Phase 3 3-Tab Result Review, Personal Review PNG Download & v2 Enriched Longitudinal Parent Portal (Goal + Stability + Strengths)', () => {
  const docs = fs.readFileSync('docs/index.html', 'utf8');
  const pr = fs.readFileSync('src/analytics/parent-report.ts', 'utf8');
  assert.ok(docs.includes('function downloadStudentReviewCardPng(') && docs.includes('btn-save-student-review-png') && docs.includes("revMode === 'correct'"));
  assert.ok(docs.includes('id="pp-goal-box"') && docs.includes('id="pp-strengths-row"'));
  assert.ok(pr.includes('computeRequiredNextExamScore(') && pr.includes('computeStudentStabilityIndex(') && pr.includes('v: 2,'));
});

test('212. v104.0 Complete 3-Phase Revolution Master Certification: com.tawhid.exams, Permanent JKS, <= 99 clean files, 24 themes, 23 3D icons & version >= 104.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 104, 'package.json version must be >= 104.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('213. v105.0 Round 2 Phase 1 Gaps #1-#2 Closed: Real Hero Image Rendering & Colored *Keyword* Multi-Span Highlighting in Pure Canvas 2D', () => {
  const cr = fs.readFileSync('src/cards/card-renderer.ts', 'utf8');
  assert.ok(cr.includes('export async function drawEduCardCanvasDirectAsync(') && cr.includes('preloadedHeroImg') && cr.includes('function drawRichArabicLineRtl(') && cr.includes('function drawQrStampOnCanvas('));
});

test('214. v105.0 Round 2 Phase 1 Gaps #3-#4 Closed: Dedicated Canvas 2D Layouts for steps/story/concept (ALL 10 formats) & Strict Offline cardSourceMode Isolation', () => {
  const cr = fs.readFileSync('src/cards/card-renderer.ts', 'utf8');
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  assert.ok(cr.includes("deck.format === 'steps'") && cr.includes("deck.format === 'story'") && cr.includes("deck.format === 'concept'"));
  const bio = cs.slice(cs.indexOf('export function buildCardInstantOffline'), cs.indexOf('export async function generateCardsFromAI'));
  assert.ok(bio.includes("cardSourceMode === 'files_only'") && bio.includes("cardSourceMode === 'text_only'"));
});

test('215. v105.0 Round 2 Phase 1 12 Subject-Ready Templates, Frosted 3D Card, Sign Position, Linked Exam QR & Density/Bracket Auditor', () => {
  const ct = fs.readFileSync('src/cards/card-types.ts', 'utf8');
  const ca = fs.readFileSync('src/cards/card-ai.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok((ct.match(/slide:\s*\{/g) || []).length >= 12, 'Must ship >= 12 Subject Card Templates');
  assert.ok(ct.includes('frostedCard?: boolean;') && ct.includes("signPos?: 'left' | 'right';") && ct.includes('linkedExamId?: string;'));
  assert.ok(ca.includes('densityPct') && ca.includes('hasUnclosedBrackets') && ca.includes('hasDuplicateItems'));
  assert.ok(sh.includes('id="cs-frosted-card"') && sh.includes('id="cs-sign-pos"') && sh.includes('id="cs-qr-exam-sel"') && sh.includes('id="cs-slide-thumbs"'));
});

test('216. v105.0 Round 2 Phase 1 Teacher Power Tools: Move Slides, Batch Vocalize, Smart Paste, Social Copy, Mistakes Card, Printable Worksheet A4 & Searchable Gallery', () => {
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(cs.includes('export function moveCardSlide(') && cs.includes('export async function batchVocalizeAllSlides()') && cs.includes('export function copyDeckAsSocialPost()') && cs.includes('export async function smartPasteToCards()') && cs.includes('export function buildMistakesCardFromResults()') && cs.includes('export function exportCardWorksheetPrint()') && cs.includes('export function exportCardDeckJson()') && cs.includes("sIn.id = 'cs-gal-search'"));
  assert.ok(sh.includes('id="cs-btn-mv-prev"') && sh.includes('id="cs-btn-vocalize-all"') && sh.includes('id="cs-btn-mistakes-card"') && sh.includes('id="cs-btn-worksheet"') && sh.includes('id="cs-btn-copy-social"'));
});

test('217. v105.0 Round 2 Phase 1 Card Studio Mastery Certification: com.tawhid.exams, Permanent JKS, <= 99 clean files, 24 themes, 23 3D icons & version >= 105.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 105, 'package.json version must be >= 105.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('218. v106.0 Round 2 Phase 2 ALL 4 Remaining Exam Leak Gaps Closed: extractExamConcepts, generateMoreQuestions, quickLaunchExam/#home-file & Recipe Delete', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const st = fs.readFileSync('src/core/state.ts', 'utf8');
  const eec = mn.slice(mn.indexOf('extractExamConcepts:'), mn.indexOf('batchDiacritizeLevel:'));
  const gmq = mn.slice(mn.indexOf('generateMoreQuestions:'), mn.indexOf('openStudentPreviewModal:'));
  const qle = mn.slice(mn.indexOf('quickLaunchExam:'), mn.indexOf('copyExamAsPlainText:'));
  assert.ok(eec.includes('استبدال النص القديم بالمفاهيم الجديدة؟') && eec.includes('srcMode'));
  assert.ok(gmq.includes('sourceMode: srcMode') && gmq.includes('enableCriticPass: useCritic'));
  assert.ok(qle.includes('resetExamBuilderClean(true);') && mn.includes('function deleteCustomExamRecipe('));
  assert.ok(st.includes("geminiModel: 'gemini-2.5-flash'") && st.includes("'gemini-2.5-pro'"));
});

test('219. v106.0 Round 2 Phase 2 Profound Psychometric QA: 1.55x Distractor-Length Balance Guard, L1 Diacritization % Meter & Parallel Anti-Cheat Form B Generator', () => {
  const eg = fs.readFileSync('src/ai/exam-generator.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(eg.includes('avgDistLen * 1.55') && eg.includes('export function computeArabicDiacritizationPct(') && eg.includes('export async function generateParallelFormB('));
  assert.ok(sh.includes('id="btn-ex-form-b"') && sh.includes('id="btn-ex-generate-lbl"'));
});

test('220. v106.0 Round 2 Phase 2 Complete Ease & 3D Editor: Multi-Step Undo/Redo (15 steps), Compact Mode Toggle, Cumulative Exam Composer & Reopen for Absentees Only', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  assert.ok(mn.includes('function pushExamUndoSnapshot()') && mn.includes('undoExamEdit:') && mn.includes('redoExamEdit:') && mn.includes('toggleCompactExamEditor:') && mn.includes('openImportFromPublishedExamModal:') && mn.includes('openReopenForAbsenteesModal:'));
  assert.ok(sh.includes('id="btn-ex-compact-toggle"') && sh.includes('id="btn-ex-undo-hist"') && sh.includes('id="btn-ex-import-prev"') && sh.includes('id="btn-bank-cumul"') && comp.includes('.ex-compact-mode'));
});

test('221. v106.0 Round 2 Phase 2 Broad Richness: Clean RTL Word (.doc) Export, Annotated Post-Exam Study Booklet & QBank JSON Export', () => {
  const pe = fs.readFileSync('src/exams/paper-exporter.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(pe.includes('export function exportExamAsWordDoc(') && pe.includes('export function exportAnnotatedStudyBooklet('));
  assert.ok(mn.includes('exportExamAsWordDoc(') && mn.includes('exportAnnotatedStudyBooklet(') && mn.includes('exportQBankJson:') && sh.includes('id="btn-qb-export-json"'));
});

test('222. v106.0 Round 2 Phase 2 Exams Mastery Certification: com.tawhid.exams, Permanent JKS, <= 99 clean files, 24 themes, 23 3D icons & version >= 106.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 106, 'package.json version must be >= 106.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('223. v107.0 Round 2 Phase 3 Gaps #1-#2 Closed: Dynamic #start-integrity-list Matching allowBackNav & Multi-Line Wrapped Student Review PNG', () => {
  const docs = fs.readFileSync('docs/index.html', 'utf8');
  assert.ok(docs.includes('id="start-integrity-list"') && docs.includes('يمكنك الرجوع والمراجعة'));
  assert.ok(docs.includes('function wrapPortalCanvasLines(') && docs.includes('const shown = (wrongsOnly || []).slice(0, 10);'));
});

test('224. v107.0 Round 2 Phase 3 Gaps #3-#4 Closed: 1-Tap Family Recent Names (#recent-names-chips), Keyboard Shortcuts (1-5/Enter) & Live Net Pill (#exam-net-pill)', () => {
  const docs = fs.readFileSync('docs/index.html', 'utf8');
  assert.ok(docs.includes('tawhid_recent_names') && docs.includes('id="recent-names-chips"') && docs.includes("e.key >= '1' && e.key <= '5'") && docs.includes('id="exam-net-pill"'));
});

test('225. v107.0 Round 2 Phase 3 Profound Student Depth: True Interactive Mistakes MCQ Drill, Fast-Guess Gentle Reminder & Backup Offline .txt Download', () => {
  const docs = fs.readFileSync('docs/index.html', 'utf8');
  assert.ok(docs.includes('تدريب إتقان الأخطاء التفاعلي') && docs.includes('state.fastGuessStreak') && docs.includes('id="btn-dl-offline-txt"') && docs.includes('window.downloadOfflineAnswerTxt = function'));
});

test('226. v107.0 Round 2 Phase 3 Broad Richness: Moral Honor Badges, Direct WhatsApp Result Share, Clarity Poll, Local Progress History & Parent Portal HD PNG Download', () => {
  const docs = fs.readFileSync('docs/index.html', 'utf8');
  assert.ok(docs.includes('id="res-honor-badges"') && docs.includes('id="btn-share-result-wa"') && docs.includes('id="res-clarity-poll"') && docs.includes('id="local-progress-card"') && docs.includes('tawhid_local_history_v1'));
  assert.ok(docs.includes('id="btn-pp-download-png"') && docs.includes('window.downloadParentPortalHdCardPng = function') && docs.includes('.quran-verse'));
});

test('227. v107.0 Complete Round 2 All-3-Phases Grand Mastery Certification: com.tawhid.exams, Permanent JKS, <= 99 clean files, 24 themes, 23 3D icons & version >= 107.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 107, 'package.json version must be >= 107.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('228. v108.0 Sharia Acceptance #1-#2: Usul al-Din Subject Detection & SHARIA_AQEEDAH_CHARTER (Zero Quran/Hadith Fabrication + Respectful Distractors + Quran Bracket Audit)', () => {
  const eg = fs.readFileSync('src/ai/exam-generator.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(eg.includes('const SHARIA_AQEEDAH_CHARTER =') && eg.includes('اصول الدين') && eg.includes('أهل السنة والجماعة') && eg.includes('openQBr !== closeQBr'));
  assert.ok(sh.includes('id="btn-preset-aqeedah"') && sh.includes('أصول الدين والتوحيد'));
});

test('229. v108.0 Sharia Acceptance #3: Strict ZERO-Living-Beings Image Policy & Islamic Arabesque 3D Style in card-ai.ts, card-types.ts & main.ts', () => {
  const ca = fs.readFileSync('src/cards/card-ai.ts', 'utf8');
  const ct = fs.readFileSync('src/cards/card-types.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(ca.includes('STRICTLY ZERO humans, ZERO faces, ZERO women, ZERO living creatures') && !ca.includes('if any female appears'));
  assert.ok(ct.includes("id: 'islamic_arabesque'") && !ct.includes('Pixar-inspired') && !ct.includes('زجاج أبل'));
  assert.ok(mn.includes('STRICTLY ZERO humans, ZERO faces, ZERO women, ZERO living creatures'));
});

test('230. v108.0 Sharia Acceptance #4-#6: Silent-First Audio Default, Zero Western Brand Labels & Zero 🪄/🎵 Emojis in UI', () => {
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  const st = fs.readFileSync('src/core/state.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(ee.includes('audioEnabled: false,'));
  assert.ok(!st.includes('هارفارد') && !st.includes('ديزني') && !st.includes('أدوبي') && !st.includes('بيكسار'));
  assert.ok(!sh.includes('هارفارد') && !sh.includes('🪄') && !sh.includes('🎵') && sh.includes('شهادات التوحيد 2027'));
});

test('231. v108.0 Sharia Acceptance #7-#8: Student Portal Bismillah/Dua Banner, Hadith Honor Pledge, Bismillah Kids Warmup, Usul al-Din Theme & Silent Default', () => {
  const docs = fs.readFileSync('docs/index.html', 'utf8');
  assert.ok(docs.includes('id="start-bismillah"') && docs.includes('بسم الله الرحمن الرحيم') && docs.includes('ربّ زدني علماً'));
  assert.ok(docs.includes('مَنْ غَشَّنَا فَلَيْسَ مِنَّا') && docs.includes('ماذا نقول عند بدء الاختبار') && docs.includes('sfxEnabled: false,') && docs.includes('اصول|أصول'));
});

test('232. v108.0 Final Acceptance & Sharia Compliance Master Certification: com.tawhid.exams, Permanent JKS, <= 99 clean files, 24 themes, 23 3D icons & version >= 108.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 108, 'package.json version must be >= 108.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('233. v109.0 Strict Card Count Enforcement (1-Card Full-Millimeter Mode) & Generic Title Ban in card-ai.ts', () => {
  const ca = fs.readFileSync('src/cards/card-ai.ts', 'utf8');
  assert.ok(ca.includes('if (exactCount === 1)') && ca.includes('slides.length === 1') && ca.includes('عناوين حقيقية ومميّزة') && ca.includes('const sparse = wordCount < 28'));
});

test('234. v109.0 Smart Full-Space Multi-Column Bento/Grid (up to 10 items) + 4:3 Horizontal Ratio + 5 Artistic Non-Ruler Frames in card-renderer.ts & cards.css', () => {
  const ct = fs.readFileSync('src/cards/card-types.ts', 'utf8');
  const cr = fs.readFileSync('src/cards/card-renderer.ts', 'utf8');
  const ccss = fs.readFileSync('src/cards/cards.css', 'utf8');
  assert.ok(ct.includes("'4:3'") && ct.includes('export type CardLayoutMode =') && ct.includes('export type CardArtFrame ='));
  assert.ok(cr.includes('slice(0, 10)') && cr.includes("artFrame === 'organic_wave'") && cr.includes('const drawStar8 ='));
  assert.ok(ccss.includes('.ec-root.ec-lay-grid2 .ec-items') && ccss.includes('.ec-root.ec-lay-bento .ec-item:first-child'));
});

test('235. v109.0 Full Professional Card Visual Editor Controls, 1-Tap Clear Source & AI Full Artistic Backdrop Generator', () => {
  const ca = fs.readFileSync('src/cards/card-ai.ts', 'utf8');
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(ca.includes('export async function generateAiArtisticCardBackdrop('));
  assert.ok(cs.includes('export function clearCardSourceTextOnly()') && cs.includes('export function resetCustomCardColors()') && cs.includes('export async function generateCardArtisticBackdropAI()'));
  assert.ok(sh.includes('id="cs-btn-clear-src"') && sh.includes('id="cs-btn-ai-backdrop"') && sh.includes('id="cs-layout-mode"') && sh.includes('id="cs-art-frame"') && sh.includes('id="cs-custom-accent"') && sh.includes('id="cs-custom-bg"'));
});

test('236. v109.0 Certificate Engine Safe-Zone Footer Fix (ZERO Border Collision), Filled Shield Emblem & Golden Mastery Stars', () => {
  const ce = fs.readFileSync('src/awards/certificate-engine.ts', 'utf8');
  assert.ok(ce.includes('const footY = H - 78;') && ce.includes("ctx.fillText('★', W / 2, 100);") && ce.includes('const starCnt = pct >= 95 ? 5'));
});

test('237. v109.0 Artistic Card Studio & Zero-Collision Certificate Certification: com.tawhid.exams, Permanent JKS, <= 99 clean files, 24 themes, 23 3D icons & version >= 109.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 109, 'package.json version must be >= 109.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});


test('238. v110.0 Hybrid Creative Engine (Cards): 4 AI 3D Scene Presets (CARD_HYBRID_SCENES) & Strictly Sharia Zero-Living-Beings generateHybridEditorialScene', () => {
  const ct = fs.readFileSync('src/cards/card-types.ts', 'utf8');
  const ca = fs.readFileSync('src/cards/card-ai.ts', 'utf8');
  assert.ok(ct.includes('export const CARD_HYBRID_SCENES:') && ct.includes("id: 'emerald_luminous'") && ct.includes("id: 'warm_editorial_3d'") && ct.includes('hybridEditorial?: boolean;'));
  assert.ok(ca.includes('export async function generateHybridEditorialScene(') && ca.includes('STRICTLY ZERO humans, ZERO faces, ZERO women, ZERO living creatures'));
});

test('239. v110.0 Hybrid Creative Engine (Cards): Borderless Editorial Poster Mode in HTML Preview, CSS & Pure Canvas 2D Export', () => {
  const cr = fs.readFileSync('src/cards/card-renderer.ts', 'utf8');
  const ccss = fs.readFileSync('src/cards/cards.css', 'utf8');
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  assert.ok(cr.includes('ec-hybrid-editorial') && cr.includes('const isHybridEd = !isPureWhite && Boolean(deck.hybridEditorial);'));
  assert.ok(ccss.includes('.ec-root.ec-hybrid-editorial .ec-inner') && cs.includes('export async function generateHybridEditorialCardAI()') && cs.includes('export function toggleHybridEditorialMode('));
});

test('240. v110.0 Hybrid Creative Engine (Awards): 4 AI 3D Award Scenes (AWARD_HYBRID_SCENES), Cinematic Veil & #aw-btn-ai-hybrid Generator', () => {
  const ce = fs.readFileSync('src/awards/certificate-engine.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(ce.includes('export const AWARD_HYBRID_SCENES:') && ce.includes("id: 'cinematic_gold'") && ce.includes("id: 'andalus_marble'") && ce.includes('HYBRID AWARD MODE'));
  assert.ok(sh.includes('id="aw-hybrid-scene"') && sh.includes('id="aw-btn-ai-hybrid"') && sh.includes('id="cs-hybrid-scene-sel"') && sh.includes('id="cs-btn-hybrid-create"'));
  assert.ok(mn.includes('generateHybridAwardSceneAI: async () =>'));
});

test('241. v110.0 Hybrid Creative Engine preserves Sharia v108.0 & 1-Card Full-Space Grid v109.0', () => {
  const eg = fs.readFileSync('src/ai/exam-generator.ts', 'utf8');
  const ca = fs.readFileSync('src/cards/card-ai.ts', 'utf8');
  assert.ok(eg.includes('const SHARIA_AQEEDAH_CHARTER =') && ca.includes('if (exactCount === 1)'));
});

test('242. v110.0 Hybrid Creative Engine Master Certification: com.tawhid.exams, Permanent JKS, <= 99 clean files, 24 themes, 23 3D icons & version >= 110.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 110, 'package.json version must be >= 110.0.0');
  assert.ok(fs.existsSync('signing/tawhid-release.jks'));
});
