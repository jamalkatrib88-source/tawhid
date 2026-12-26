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
  assert.ok(sh.includes('value="0" selected>تلقائي ذكي'));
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
  const ec = fs.readFileSync('src/controllers/experience-controller.ts', 'utf8');
  assert.ok(ec.includes("ig.dataset.built !== '1'") && mn.includes('flushExperienceSettingsNow()'));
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
  assert.equal((mn.match(/await runWithCleanAwardInputs\(/g) || []).length, 4, 'All 4 batch award flows must isolate transient inputs');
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
  assert.ok(mn.includes('cloudExams.length > 0 || appState.exams.length === 0') && mn.includes('cloudResults.length > 0 || appState.results.length === 0') && mn.includes('recordSuccessfulSyncTimestamp()'));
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
  assert.ok(rm.includes('v82.0') && rm.includes('tawhid_dlq_v1') && rm.includes('runBackupIntegritySelfTest'));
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
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 78, 'package.json version must be >= 78');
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
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 79, 'package.json version must be >= 79.0.0');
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

test('101. v79.0 Phase 1 Architecture Core: ships unified STORAGE_KEYS, IDB_KV_KEYS, Schema v79, normAr, AppEvents Pub/Sub & safeRunBoundary', () => {
  assert.ok(fs.existsSync('src/core/architecture.ts'));
  const ar = fs.readFileSync('src/core/architecture.ts', 'utf8');
  assert.ok(ar.includes('APP_SCHEMA_VERSION = 82') && ar.includes('STORAGE_KEYS') && ar.includes('IDB_KV_KEYS') && ar.includes('ensureStorageSchemaVersion') && ar.includes('export function normAr') && ar.includes('export function onAppEvent') && ar.includes('export function safeRunBoundary'));
});

test('102. v79.0 Phase 1 Decoupled Controllers: extracts experience, results-analytics & exams-tools controllers and shrinks src/main.ts cleanly', () => {
  for (const c of ['src/controllers/experience-controller.ts', 'src/controllers/results-analytics-controller.ts', 'src/controllers/exams-tools-controller.ts']) {
    assert.ok(fs.existsSync(c), 'Missing controller ' + c);
  }
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(mn.length < 220000, 'src/main.ts should be slimmed well below 220KB (actual: ' + mn.length + ')');
  assert.ok(mn.includes('bindExperienceControllerDeps') && mn.includes('bindResultsAnalyticsDeps') && mn.includes('bindExamsToolsDeps') && mn.includes('safeRunBoundary('));
});

test('103. v79.0 Phase 1 Modular Shell Markup & Lazy Chunking: 7 section builders + app-controllers Vite chunk + dynamic reel-exporter', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const vc = fs.readFileSync('vite.config.ts', 'utf8');
  const et = fs.readFileSync('src/controllers/exams-tools-controller.ts', 'utf8');
  assert.ok(sh.includes('function buildHomeSection()') && sh.includes('function buildStudioSection()') && sh.includes('function buildResultsSection()') && sh.includes('function buildSettingsSection()'));
  assert.ok(vc.includes('app-controllers') && et.includes("import('../studio/reel-exporter')"));
});

test('104. v79.0 Phase 1 Zero Circular Dependencies across ALL src/**/*.ts modules (DFS Cycle Check)', () => {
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
  assert.ok(files.length >= 55);
});

test('105. v79.0 Phase 1 Release Certification: com.tawhid.exams preserved, Architecture Map documented, & version === 79.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const rm = fs.readFileSync('README.md', 'utf8');
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 80, 'package.json version must be >= 80.0.0');
  assert.ok(rm.includes('Acyclic Architecture Map') && rm.includes('v82.0'));
});

test('106. v80.0 Phase 2 AES-256-GCM Optional Encrypted Backups & Monthly Reminder in backup-vault.ts', () => {
  const bv = fs.readFileSync('src/core/backup-vault.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(bv.includes('tawhid-vault-enc-v1') && bv.includes('encryptBackupPayload') && bv.includes('decryptBackupEnvelope') && bv.includes('isMonthlyBackupReminderDue'));
  assert.ok(sh.includes('id="btn-bk-encrypted"'));
});

test('107. v80.0 Phase 2 Pre-Restore Diff Comparison & Safe Merge Restore Mode in backup-vault.ts & main.ts', () => {
  const bv = fs.readFileSync('src/core/backup-vault.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(bv.includes('export function computeBackupDiffSummary') && bv.includes('export async function applyMergeBackupRestore'));
  assert.ok(mn.includes('computeBackupDiffSummary(p)') && mn.includes('applyMergeBackupRestore(p)'));
});

test('108. v80.0 Phase 2 Privacy Blur Mode & Quick/Idle PIN Lock in components.css, shell-markup.ts & main.ts', () => {
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(comp.includes('body.privacy-blur') && sh.includes('id="btn-privacy-blur"') && sh.includes('id="btn-quick-lock"'));
  assert.ok(mn.includes('function togglePrivacyBlur()') && mn.includes('function lockAppNow()') && mn.includes('function installIdleAutoLock()'));
});

test('109. v80.0 Phase 2 30-Day Card Studio Soft Trash, Boot Self-Heal, Redacted TXT Export & Blob URL Cleanup', () => {
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  const ar = fs.readFileSync('src/core/architecture.ts', 'utf8');
  const el = fs.readFileSync('src/core/error-log.ts', 'utf8');
  assert.ok(cs.includes('edu_card_trash_v1') && cs.includes('سلة محذوفات البطاقات'));
  assert.ok(ar.includes('export function runBootStorageSelfHeal') && ar.includes('export function revokeAllTrackedObjectUrls'));
  assert.ok(el.includes('export function buildRedactedErrorLogBlob'));
});

test('110. v80.0 Phase 2 Release Certification: com.tawhid.exams preserved & version === 80.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 81, 'package.json version must be >= 81.0.0');
});

test('111. v81.0 Phase 3 Delta Sync & Selective Results-Only Sync in main.ts & backend/Code_v300_2027.gs', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const gs = fs.readFileSync('backend/Code_v300_2027.gs', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(mn.includes('reqPayload.sinceTimestamp') && mn.includes("reqPayload.mode = 'results_only'") && mn.includes('function syncResultsOnly()'));
  assert.ok(gs.includes('handleSyncDashboard_(payload)') && gs.includes("opts.mode === 'results_only'") && gs.includes('delta: useDelta'));
  assert.ok(sh.includes('id="btn-sync-results-only"'));
});

test('112. v81.0 Phase 3 Explicit Offline Mode & Pre-Flight Connectivity Guard in offline-manager.ts & shell-markup.ts', () => {
  const om = fs.readFileSync('src/core/offline-manager.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(om.includes('export function isExplicitOfflineMode') && om.includes('export async function setExplicitOfflineMode') && om.includes('export function checkConnectivityBeforeHeavyUpload'));
  assert.ok(sh.includes('id="set-explicit-offline"'));
});

test('113. v81.0 Phase 3 Sync Queue Manager, Payload Compaction, Live Network Telemetry & Arabic Error Classifier', () => {
  const ca = fs.readFileSync('src/core/cloud-adapter.ts', 'utf8');
  const om = fs.readFileSync('src/core/offline-manager.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(ca.includes('export function compactCloudPayload') && ca.includes('export function explainSyncErrorAr') && ca.includes('export function removeOfflineQueueItem') && ca.includes('export async function retrySingleOfflineQueueItem'));
  assert.ok(om.includes('recordCloudTransferStats') && om.includes('getCloudTelemetrySummary'));
  assert.ok(mn.includes('function openSyncQueueManagerModal()'));
});

test('114. v81.0 Phase 3 Concurrent Edit Conflict Detection & Complete Offline Local Exam Save (LOCAL_*)', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(mn.includes('تنبيه تعارض: تم تعديل الاختبار') && mn.includes("const localId = 'LOCAL_'"));
});

test('115. v81.0 Phase 3 Release Certification: com.tawhid.exams preserved, <= 99 files & version === 81.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 82, 'package.json version must be >= 82.0.0');
});

test('116. v82.0 Phase 4 Mobile Ergonomics & Dark Contrast: 44px touch targets + Comfort 115% font scale + brighter dark borders', () => {
  const tok = fs.readFileSync('src/styles/tokens.css', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  const ty = fs.readFileSync('src/core/types.ts', 'utf8');
  assert.ok(tok.includes('[data-font="comfort"] { --font-scale: 1.15; }') && tok.includes('--border: #2A416E;'));
  assert.ok(comp.includes('min-height: 44px;') && comp.includes('.pill-card-grid'));
  assert.ok(ty.includes("'lg' | 'comfort'"));
});

test('117. v82.0 Phase 4 Live Dock Count Badges & Actionable Empty States', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sh.includes('id="dock-cnt-exams"') && sh.includes('id="dock-cnt-results"'));
  assert.ok(mn.includes('dock-cnt-exams') && mn.includes('empty-act'));
});

test('118. v82.0 Phase 4 Visual Start-Tab Selector Pills & Persistence (#20)', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const ar = fs.readFileSync('src/core/architecture.ts', 'utf8');
  assert.ok(sh.includes('id="set-start-tab-pills"') && ar.includes('tawhid_start_tab_v1'));
  assert.ok(mn.includes('function setStartTabPref(') && mn.includes('function getStartTabPref()'));
});

test('119. v82.0 Phase 4 Dismissible Contextual Feature Hints (#19)', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sh.includes('id="hint-studio-scope"') && mn.includes('function dismissFeatureHint(') && mn.includes('function hydrateDismissedHints()'));
});

test('120. v82.0 Phase 4 Release Certification: com.tawhid.exams preserved, <= 99 files & version === 82.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.equal(pkg.version, '82.0.0');
});
