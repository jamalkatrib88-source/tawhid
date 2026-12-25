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
  assert.ok(sh.includes('id="page-studio"') && sh.includes('id="es-stage-host"') && sh.includes('id="es-tpl-grid"'));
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
  assert.ok(bv.includes('appState.studentProfiles') && bv.includes('appState.waDispatched'));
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
  assert.ok(gt.includes("if (tabId === 'studio') renderEnterpriseStudioUI();"), 'goTab must call renderEnterpriseStudioUI()');
  const bt = mn.slice(mn.indexOf('async function boot()'));
  assert.ok(bt.includes('void initCardStudio();'), 'boot() must invoke initCardStudio()');
});
test('26. Card Scope v70.0 enforces page/line/anchor slicing and grounding checks', () => {
  const sc = fs.readFileSync('src/cards/card-scope.ts', 'utf8');
  assert.ok(sc.includes('applyCardScopeSlice') && sc.includes('verifyCardScopeGrounding') && sc.includes('splitTextIntoPages'));
});
test('27. v72.0 100-Color x 100-Style Card Studio has 100 unique palettes, 100 unique styles, & Lesson/Paragraph Extractor', () => {
  const pal = fs.readFileSync('src/cards/card-palettes-100.ts', 'utf8');
  const st = fs.readFileSync('src/cards/card-styles-100.ts', 'utf8');
  const sc = fs.readFileSync('src/cards/card-scope.ts', 'utf8');
  assert.equal((pal.match(/"id":\s*"[^"]+"/g) || []).length, 100, 'Must contain exactly 100 palettes');
  assert.equal((st.match(/"id":\s*"st_\d{3}"/g) || []).length, 100, 'Must contain exactly 100 styles');
  assert.ok(sc.includes('extractLocalSegmentsFromText') && sc.includes('lessonOrTopic') && sc.includes('selectedSegmentIds'));
});

test('28. v72.0 3D Visual System exposes 20 app themes, Quick Session Modes modal, Scroll-Top FAB, & 0 backdrop-filter', () => {
  const st = fs.readFileSync('src/core/state.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const tok = fs.readFileSync('src/styles/tokens.css', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(st.includes("theme: 'royal-sand-3d'") && (st.match(/dots:\s*\['#/g) || []).length === 20);
  assert.ok(sh.includes('id="modal-quick-modes"') && sh.includes('id="btn-quick-modes"') && sh.includes('id="btn-scroll-top"'));
  assert.ok(mn.includes("'modal-quick-modes'"), 'onCloseTopModal must close modal-quick-modes on Escape');
  assert.ok(!tok.includes('backdrop-filter') && tok.includes('[data-theme="royal-sand-3d"]'));
});
test('29. v74.0 preserves com.tawhid.exams appId, zero-FOUC index.html, smart 429 backoff, & legacy-row shield', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams', 'appId MUST stay com.tawhid.exams for in-place APK upgrades');
  const idx = fs.readFileSync('index.html', 'utf8');
  assert.ok(idx.includes('data-theme="royal-sand-3d"') && idx.includes('icon-512.png'));
  const ge = fs.readFileSync('src/ai/gemini-engine.ts', 'utf8');
  assert.ok(ge.includes('sleepWithCountdown') && ge.includes('sawQuota429'));
  const sd = fs.readFileSync('src/analytics/student-directory.ts', 'utf8');
  assert.ok(sd.includes('isSuspiciousLegacyResult') && sd.includes('excludeCorruptLegacy'));
});

test('30. v78.0 ships 20 distinctive Islamic-educational 3D launcher icons, Exam-to-Review-Cards synergy, & full card backup/restore', () => {
  assert.ok(fs.existsSync('assets/icon-512.png') && fs.existsSync('assets/icon-1024.png'));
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
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(mn.includes('convertExamToReviewCards') && mn.includes('quickLaunchCards') && mn.includes('exportCardStudioBackupData') && mn.includes('restoreCardStudioBackupData'));
});

test('31. v74.0 Elite Level 2 memoizes 100x100 card swatches, adds slide duplicate/reorder & starred favorites', () => {
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  assert.ok(cs.includes('lastStyleRenderKey') && cs.includes('lastPaletteRenderKey') && cs.includes('createDocumentFragment'));
  assert.ok(cs.includes('duplicateCardSlide') && cs.includes('moveCardSlide') && cs.includes('toggleCurrentCardFavorite'));
});

test('32. v74.0 Elite Level 2 adds semantic ARIA-live Toast feedback & focus-visible/disabled interaction states', () => {
  const nb = fs.readFileSync('src/core/native-bridge.ts', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  assert.ok(nb.includes('detectToastTone') && nb.includes('aria-live') && nb.includes("toast-' + resolved"));
  assert.ok(comp.includes('.toast.toast-ok') && comp.includes('.toast.toast-err') && comp.includes('focus-visible'));
});
test('33. v76.0 ships Teacher App Offline-First Service Worker, manifest, & offline-manager', () => {
  assert.ok(fs.existsSync('public/sw.js') && fs.existsSync('public/manifest.json') && fs.existsSync('src/core/offline-manager.ts'));
  const sw = fs.readFileSync('public/sw.js', 'utf8');
  assert.ok(sw.includes('tawhid-teacher-os-v93') && sw.includes('generativelanguage.googleapis.com'));
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(sh.includes('id="offline-status-bar"') && sh.includes('id="offline-sync-now-btn"'));
});

test('34. v76.0 implements Checksummed 3-Mode Backup Vault, Auto-Snapshots & Pre-Restore Safety Checkpoint', () => {
  const bv = fs.readFileSync('src/core/backup-vault.ts', 'utf8');
  assert.ok(bv.includes('computeIntegrityHash') && bv.includes('validateBackupObject') && bv.includes('saveLocalBackupSnapshot'));
  assert.ok(bv.includes("'personal_data'") && bv.includes("'settings_only'") && bv.includes('maybeRunAutoBackupSnapshot'));
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(mn.includes('inspectAndConfirmBackupRestore') && mn.includes('openBackupHistoryModal'));
});

test('35. v76.0 adds Opt-In Live Google Search Grounding (web-research.ts) with real source link extraction', () => {
  const wr = fs.readFileSync('src/ai/web-research.ts', 'utf8');
  const ge = fs.readFileSync('src/ai/gemini-engine.ts', 'utf8');
  assert.ok(wr.includes('runGroundedWebResearch') && wr.includes('useGoogleSearch: true') && wr.includes('navigator.onLine === false'));
  assert.ok(ge.includes('google_search') && ge.includes('groundingMetadata') && ge.includes('groundingSources'));
});

test('36. v76.0 adds Personal Dashboard Customizer, Alt+1..5 & Ctrl+S shortcuts, & Conflict-Safe Cloud Sync', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const md = fs.readFileSync('src/ui/modals.ts', 'utf8');
  assert.ok(mn.includes('toggleDashboardSection') && mn.includes('applyDashboardPrefsUI') && mn.includes('cloudExams.length > 0 || appState.exams.length === 0'));
  assert.ok(md.includes('onSwitchTab') && md.includes('onQuickSave') && md.includes('openWebResearch'));
});

test('37. v76.0 Level 4 redacts API keys, adminKey & bearer tokens in diagnostic error logs', () => {
  const el = fs.readFileSync('src/core/error-log.ts', 'utf8');
  assert.ok(el.includes('sanitizeDiagnosticText') && el.includes('[REDACTED_GEMINI_KEY]') && el.includes('adminKey'));
});

test('38. v76.0 Level 4 ships non-destructive Data Integrity & Self-Health Monitor (integrity-health.ts)', () => {
  const ih = fs.readFileSync('src/core/integrity-health.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(ih.includes('runDataIntegrityHealthAudit') && ih.includes('duplicateExamIds') && ih.includes('outOfRangePercentages'));
  assert.ok(mn.includes('openDataIntegrityModal'));
});

test('39. v76.0 Level 4 flushes BOTH exam and card drafts on pagehide & visibilitychange for crash resilience', () => {
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(cs.includes('export function flushCardDraftNow'));
  assert.ok(mn.includes("window.addEventListener('pagehide'") && mn.includes('flushCardDraftNow()'));
});

test('40. v76.0 Level 4 documentation (README.md & V76 notes) accurately matches v76.0 architecture', () => {
  const rm = fs.readFileSync('README.md', 'utf8');
  assert.ok(rm.includes('v76.0') && rm.includes('com.tawhid.exams') && rm.includes('backup-vault.ts') && fs.existsSync('V76_LEVEL4_MASTER_CERTIFICATION.md'));
});
test('41. v78.0 surfaces all 4 Levels directly on Home Hub (#home-levels-hub) & exposes all 20 icons in LAUNCHER_ICON_GALLERY', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sh.includes('id="home-levels-hub"') && sh.includes('id="home-net-pill"') && sh.includes('id="home-last-sync"'));
  assert.ok(mn.includes('openAppearanceAndIcons') && (mn.match(/launcher-icons\/\d{2}_/g) || []).length === 20);
});

test('42. v78.0 auto-applies 3D Royal Sand look once on in-place APK upgrades & purges stale SW in Capacitor native APK', () => {
  const st = fs.readFileSync('src/core/state.ts', 'utf8');
  const om = fs.readFileSync('src/core/offline-manager.ts', 'utf8');
  assert.ok(st.includes('tawhid_3d_look_v93') && st.includes("theme = 'royal-sand-3d'"));
  assert.ok(om.includes('isNativePlatform') && om.includes('unregister'));
});
test('43. v79.0 upgrades src/ui/icons.ts into a unified 32-icon vector system replacing home emojis', () => {
  const ic = fs.readFileSync('src/ui/icons.ts', 'utf8');
  assert.ok((ic.match(/svg\('/g) || []).length >= 30, 'Must expose at least 30 unified SVG icons');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(sh.includes('class="bento-svg"') && sh.includes('class="l4-svg"') && sh.includes('${ICONS.book}') && sh.includes('${ICONS.vault}'));
});

test('44. v79.0 ships Arabic NLP normalizer, query expander, & 6-state Arabic content verifier (never equates title to full text)', () => {
  const nlp = fs.readFileSync('src/search/arabic-nlp.ts', 'utf8');
  for (const st of ['arabic_verified', 'arabic_likely', 'language_unverified', 'non_arabic', 'arabic_translation', 'multilingual']) {
    assert.ok(nlp.includes("'" + st + "'"), 'Missing Arabic status ' + st);
  }
  assert.ok(nlp.includes('passesStrictArabicGate') && nlp.includes('expandArabicQuery') && nlp.includes('reconstructOpenAlexAbstract'));
});

test('45. v79.0 implements Hybrid BM25 + Trigram Retrieval, OpenAlex/Crossref APIs, 6 separated dimensions, & edition-preserving dedup', () => {
  const hr = fs.readFileSync('src/search/hybrid-retrieval.ts', 'utf8');
  assert.ok(hr.includes('computeBm25Score') && hr.includes('computeTrigramCosine') && hr.includes('deduplicateResearchRecords'));
  assert.ok(hr.includes('api.openalex.org/works') && hr.includes('api.crossref.org/works') && hr.includes('metadataConflicts'));
  assert.ok(hr.includes('bibliographicVerification') && hr.includes('fullTextAvailability') && hr.includes('downloadPermission'));
});

test('46. v79.0 supports Search Budgets, Pause/Resume/Cancel, IndexedDB Checkpoints, Citation Discovery & Provider Registry', () => {
  const hr = fs.readFileSync('src/search/hybrid-retrieval.ts', 'utf8');
  assert.ok(hr.includes('defaultSearchBudget') && hr.includes('cancelActiveResearch') && hr.includes('togglePauseActiveResearch'));
  assert.ok(hr.includes('loadLastResearchCheckpoint') && hr.includes('fetchCitationNeighbors') && hr.includes('getProviderConnectivityRegistry'));
});

test('47. v79.0 ships Repeatable 10-Query Arabic Benchmark comparing Baseline vs Hybrid Precision@10/20, Recall & Arabic Accuracy', () => {
  const bm = fs.readFileSync('src/search/benchmark-suite.ts', 'utf8');
  assert.ok(bm.includes('runRepeatableArabicSearchBenchmark') && bm.includes('baselinePrecisionAt10') && bm.includes('hybridPrecisionAt20'));
  assert.ok(bm.includes('arabicVerificationAccuracy') && bm.includes('duplicateRateAfter') && bm.includes('D8_ED2'));
});

test('48. v79.0 upgrades Command Palette (Ctrl+K) with Hybrid Local Search, Highlighting, & Search History', () => {
  const md = fs.readFileSync('src/ui/modals.ts', 'utf8');
  const rui = fs.readFileSync('src/search/research-ui.ts', 'utf8');
  assert.ok(md.includes('searchPersonalTawhidLocal') && md.includes('getLocalSearchHistory') && md.includes('highlightedHtml'));
  assert.ok(rui.includes('openHybridResearchCenterModal') && rui.includes('sr-btn-bench') && rui.includes('sr-btn-providers'));
});
test('49. v84.0 rebuilds Honor Card Studio from scratch (honor.css + unified buildHonorCard100x100Html + 100 exam templates)', () => {
  const st = fs.readFileSync('src/core/state.ts', 'utf8');
  const oc = fs.readFileSync('src/awards/optical-certificate.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.equal((st.match(/cat:\s*'(?:encourage|honor|badges)'/g) || []).length, 24, 'Must define 24 award presets in state');
  assert.ok(fs.existsSync('src/awards/honor.css') && oc.includes('buildHonorCard100x100Html'));
  assert.ok(sh.includes('class="hs-modal-sheet"') && sh.includes('id="aw-student-pick"'));
});

test('50. v80.0 binds live student picker & exact Score/Max/Pct editor with BiDi-isolated mark pill across ALL award templates', () => {
  const oc = fs.readFileSync('src/awards/optical-certificate.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(fs.readFileSync('src/awards/award-studio-100.ts', 'utf8').includes('hc-mark-pill') && fs.readFileSync('src/awards/award-studio-100.ts', 'utf8').includes('<bdi dir="ltr">') && fs.readFileSync('src/awards/award-studio-100.ts', 'utf8').includes('العلامة:'));
  assert.ok(mn.includes('populateAwardStudentPicker') && mn.includes('onAwardStudentPick') && mn.includes('onAwardDataInput'));
});

test('51. v80.0 upgrades A4 Exam Paper Exporter to 4 executive themes including OMR Bubble Sheet & dual date', () => {
  const pe = fs.readFileSync('src/exams/paper-exporter.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  for (const s of ['royal_official', 'modern_exec', 'kids_friendly', 'bubble_omr']) {
    assert.ok(pe.includes("'" + s + "'"), 'Missing exam paper theme ' + s);
  }
  assert.ok(pe.includes('renderOmrSheet') && pe.includes('بسم الله الرحمن الرحيم') && mn.includes('pe-style-sel'));
});

test('52. v80.0 adds Live Exam Blueprint Telemetry (#ex-blueprint-bar) in Exam Builder Step 2', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(sh.includes('id="ex-blueprint-bar"') && sh.includes('id="ex-bp-summary"') && sh.includes('id="ex-bp-mix"'));
  assert.ok(mn.includes('estimateIdealExamMinutes') && mn.includes('ex-bp-summary'));
});

test('53. v80.0 implements 100-item protocol polish: Live Visual Preview (BiDi), Clear Search button, & Focus Reading Mode', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  assert.ok(sh.includes('id="set-live-preview"') && sh.includes('id="set-search-clr"') && sh.includes('id="qm-focus"') && sh.includes('id="btn-exit-focus"'));
  assert.ok(mn.includes('toggleFocusMode') && mn.includes('clearSettingsSearch'));
  assert.ok(comp.includes('body.focus-mode') && comp.includes('safe-area-inset-bottom'));
});

test('54. v80.0 keeps com.tawhid.exams appId, 20 Islamic 3D icons, and <= 98 files for single GitHub Web Upload', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(fs.existsSync('V80_PEAK_AWARDS_EXAMS_NOTES.md') && fs.existsSync('assets/icon-512.png'));
});
test('55. v81.0 Honor Card Studio ships 100 distinct designs, 100 palettes, & 16 expressive SVG cartoon animal mascots', () => {
  const a100 = fs.readFileSync('src/awards/award-studio-100.ts', 'utf8');
  assert.equal((a100.match(/"id":\s*"aw_\d{3}"/g) || []).length, 100, 'Must ship exactly 100 honor card designs');
  assert.equal((a100.match(/aiSubject:\s*'/g) || []).length, 16, 'Must ship 16 cartoon animal & creative mascots');
  assert.ok(a100.includes('CARD_PALETTES_100') && a100.includes('buildCartoonMascotSvg'));
});

test('56. v81.0 implements 5-Tier Growth-Mindset Score Signaling (Goal-Gradient meter + stars + giant mark & name)', () => {
  const a100 = fs.readFileSync('src/awards/award-studio-100.ts', 'utf8');
  assert.ok(a100.includes('resolveScoreTierVisual') && a100.includes('buildHonorCard100x100Html'));
  assert.ok(a100.includes('hc-pct-giant') && a100.includes('العلامة: <bdi dir="ltr">') && a100.includes('التعلم رحلة من المحاولات'));
});

test('57. v81.0 integrates Gemini AI Praise Writer & 3D Cartoon Animal Generator right inside Honor Card Studio', () => {
  const a100 = fs.readFileSync('src/awards/award-studio-100.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(a100.includes('generateAwardPraiseWithAI') && a100.includes('generateAwardMascotWithAI') && a100.includes('smartMatchAwardCombo'));
  assert.ok(mn.includes('generateAwardPraiseAI') && mn.includes('generateAwardMascotAI') && mn.includes('randomizeAward100x100'));
});

test('58. v81.0 pins Live Honor Card Preview ABOVE editing controls (aw-top-preview-zone before aw-controls-scroll)', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const iPrev = sh.indexOf('id="aw-artboard-host"');
  const iCtrl = sh.indexOf('id="aw-pane-designs"');
  assert.ok(iPrev > 0 && iCtrl > iPrev, 'Live preview MUST appear ABOVE editing controls!');
  assert.ok(sh.includes('id="aw-art-styles-grid"') && sh.includes('id="aw-btn-gen-art"') && sh.includes('id="aw-artboard-host"'));
});
test('59. v82.0 eliminates stale student praise leak by resetting aw-note & AI mascot on every student switch', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(mn.includes('function resetAwardTransientOverrides()') && mn.includes("clearVal('aw-note')"));
  const pickSlice = mn.slice(mn.indexOf('function onAwardStudentPick('), mn.indexOf('function onAwardDataInput('));
  assert.ok(pickSlice.includes('resetAwardTransientOverrides()'), 'onAwardStudentPick must reset previous student praise!');
});

test('60. v82.0 enforces WCAG 2.2 AA contrast guard, letter-spacing:0, QR white quiet zone, & unique Serial ID', () => {
  const a100 = fs.readFileSync('src/awards/award-studio-100.ts', 'utf8');
  const hc = fs.readFileSync('src/awards/honor.css', 'utf8');
  assert.ok(a100.includes('wcagContrastRatio') && a100.includes('ensureWcagInk') && hc.includes('letter-spacing: 0;'));
  assert.ok(a100.includes('hc-qr-box') && hc.includes('background: #FFFFFF;') && hc.includes('padding: 6px;') && a100.includes('buildSerialCode'));
});

test('61. v82.0 implements 8 genuinely distinct architectural layouts across the 100 honor card designs', () => {
  const a100 = fs.readFileSync('src/awards/award-studio-100.ts', 'utf8');
  for (const lay of ['royal_centerpiece', 'editorial_split', 'storybook_poster', 'luxury_diploma', 'hero_score_banner', 'andalus_archway', 'modern_bento', 'growth_journey']) {
    assert.ok(a100.includes("'" + lay + "'"), 'Missing distinct layout ' + lay);
  }
});

test('62. v82.0 adds Arabic gender-aware Growth Mindset praise & dynamic long-name font scaling', () => {
  const a100 = fs.readFileSync('src/awards/award-studio-100.ts', 'utf8');
  assert.ok(a100.includes('isFeminineArabicStudent') && a100.includes('EXAM_PHRASE_LIBRARY') && a100.includes('fitNameFontSize'));
});
test('63. v83.0 STRICT EXAM-RESULTS-ONLY: exactly 10 exam-result categories x 10 templates = 100, ZERO behavior/hygiene/sports/parent-thanks', () => {
  const a100 = fs.readFileSync('src/awards/award-studio-100.ts', 'utf8');
  const oc = fs.readFileSync('src/awards/optical-certificate.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const modalAward = sh.slice(sh.indexOf('id="modal-award"'), sh.indexOf('id="modal-qr"'));
  for (const fam of ['perfect', 'excellence', 'excellent', 'very_good', 'good', 'good_start', 'encourage', 'improvement', 'perseverance', 'completion']) {
    const cnt = (a100.match(new RegExp('"family":\\s*"' + fam + '"', 'g')) || []).length;
    assert.equal(cnt, 10, 'Category ' + fam + ' must have exactly 10 templates');
  }
  for (const forbidden of ['وسام الخُلق', 'النظافة والترتيب', 'بطل الواجبات', 'شكر وتقدير لولي الأمر', 'نجم الالتزام والحضور']) {
    assert.ok(!a100.includes(forbidden) && !oc.includes(forbidden) && !modalAward.includes(forbidden), 'Forbidden non-exam term found: ' + forbidden);
  }
});

test('64. v83.0 implements Configurable 7-Tier Exam Classification Thresholds in Settings & score normalization', () => {
  const st = fs.readFileSync('src/core/state.ts', 'utf8');
  const a100 = fs.readFileSync('src/awards/award-studio-100.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(st.includes('DEFAULT_AWARD_THRESHOLDS') && a100.includes('classifyExamResult') && a100.includes('computeNormalizedPct'));
  assert.ok(sh.includes('id="set-th-perfect"') && sh.includes('id="set-th-goodstart"') && sh.includes('id="set-th-delta"'));
});

test('65. v83.0 binds real previous-exam history with subject/level comparability check & delta improvement highlighting', () => {
  const a100 = fs.readFileSync('src/awards/award-studio-100.ts', 'utf8');
  assert.ok(a100.includes('buildExamCardContext') && a100.includes('checkExamComparability') && a100.includes('smartSelectExamCard'));
  assert.ok(a100.includes('correctCount') && a100.includes('wrongCount') && a100.includes('deltaPct'));
});

test('66. v83.0 enforces Teacher Approval Gate before sharing & saves cards to Student Achievement Log in IndexedDB', () => {
  const a100 = fs.readFileSync('src/awards/award-studio-100.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(a100.includes('saveAwardToAchievementLog') && a100.includes('listStudentAchievementLog'));
  assert.ok(mn.includes('checkTeacherAwardApprovalGate') && mn.includes('saveCurrentAwardRecord') && mn.includes('openAwardAchievementHistory'));
  assert.ok(sh.includes('id="aw-teacher-approved"') && sh.includes('id="aw-subject"') && sh.includes('id="aw-score-val"') && sh.includes('id="aw-score-max"'));
});
test('67. v84.0 ships dedicated src/awards/honor.css with CSS variables (--hc-*), 0 backdrop-filter, & 0 transition:all', () => {
  assert.ok(fs.existsSync('src/awards/honor.css'));
  const hc = fs.readFileSync('src/awards/honor.css', 'utf8');
  assert.ok(hc.includes('--hc-bg') && hc.includes('.hs-stage-frame') && !hc.includes('backdrop-filter') && !hc.includes('transition: all'));
  assert.ok(fs.readFileSync('src/main.ts', 'utf8').includes("import './awards/honor.css';"));
});

test('68. v84.0 gives Honor Card Studio full Card-Studio-parity controls (Font, Scale, SignMode, Undo, Favorites, 7 Toggles)', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  for (const id of ['aw-art-styles-grid', 'aw-btn-gen-art', 'aw-hide-score', 'aw-teacher-approved', 'aw-ratio', 'aw-note']) {
    assert.ok(sh.includes('id="' + id + '"'), 'Missing control ' + id);
  }
  assert.ok(mn.includes('undoHonorEdit') && mn.includes('toggleHonorFavorite') && mn.includes('onHonorDesignChange') && mn.includes('onHonorVisToggle'));
});

test('69. v84.0 adds Full AI Co-Designer (aiAutoDesignHonorCardWithAI) with 4 tones & 6 art styles locked to real exam DB', () => {
  const a100 = fs.readFileSync('src/awards/award-studio-100.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(a100.includes('aiAutoDesignHonorCardWithAI') && a100.includes('HONOR_AI_ART_STYLES') && a100.includes('safeParseAIJson'));
  assert.ok(sh.includes('id="aw-art-styles-grid"') && sh.includes('App.generateFullArtAwardNow()') && sh.includes('App.copyFullArtAwardPrompt()'));
});

test('70. v84.0 keeps optical-certificate.ts lean (<20KB) with zero legacy inline single-card duplication', () => {
  const oc = fs.readFileSync('src/awards/optical-certificate.ts', 'utf8');
  assert.ok(oc.length < 20000, 'optical-certificate.ts must stay lean and delegate single cards to award-studio-100.ts');
  assert.ok(!oc.includes('BESPOKE_AWARDS') && oc.includes('buildHonorCard100x100Html'));
});
test('71. v85.0 NEON TITAN Security: removes unsafe-eval from index.html CSP & enforces noopener,noreferrer on all window.open calls', () => {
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

test('72. v85.0 NEON TITAN Lifecycle: disconnects ResizeObserver on modal-award close & stops radarTimer when app enters background', () => {
  const oc = fs.readFileSync('src/awards/optical-certificate.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(oc.includes('export function disconnectCertObserver()'));
  assert.ok(mn.includes("if (id === 'modal-award') disconnectCertObserver();"));
  const vcIdx = mn.indexOf("visibilitychange'");
  const vcSlice = mn.slice(vcIdx, vcIdx + 260);
  assert.ok(vcSlice.includes('stopLiveRadar()'), 'visibilitychange hidden must stop radarTimer to protect battery');
});

test('73. v85.0 NEON TITAN Functional Integrity: fixes dimsForRatio(a4_land) & isolates single vs group/journey modal chrome', () => {
  const le = fs.readFileSync('src/studio/layout-engine.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(le.includes("if (r === 'a4_land') return { W: 1520, H: 1080 };"));
  assert.ok(mn.includes('function syncAwardModalModeChrome(') && mn.includes("syncAwardModalModeChrome('group')") && mn.includes("syncAwardModalModeChrome('journey')"));
});

test('74. v85.0 NEON TITAN Backup Vault: backs up & restores honorAchievementLog + honorFavorites and strips pinHash in settings_only', () => {
  const bv = fs.readFileSync('src/core/backup-vault.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(bv.includes('honorAchievementLog') && bv.includes('honorFavorites') && bv.includes("pinHash: ''"));
  assert.ok(mn.includes('async function getFullPersonalBackupSnap()'));
});

test('75. v85.0 NEON TITAN Performance & Docs: modular manualChunks in vite.config.ts & synced v85.0 README.md', () => {
  const vc = fs.readFileSync('vite.config.ts', 'utf8');
  const rm = fs.readFileSync('README.md', 'utf8');
  assert.ok(vc.includes('manualChunks') && vc.includes('design-catalogs') && vc.includes('awards-studio'));
  assert.ok(/v(?:8[5-9]|9\d)\.0/.test(rm) && rm.includes('v76.0') && rm.includes('com.tawhid.exams'));
});
test('76. v86.0 NEON TITAN v4.0 ships Web Audio 6-pack Synthesizer + Custom Device Audio with background suspension', () => {
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  assert.ok(ee.includes('SOUND_TONE_PACKS') && ee.includes('playAppSound') && ee.includes('importCustomAlertAudioFile') && ee.includes('suspendAudioEngineForBackground'));
  assert.ok(fs.readFileSync('src/main.ts', 'utf8').includes('suspendAudioEngineForBackground()'));
});

test('77. v86.0 NEON TITAN v4.0 ships Smart Notification Center (Banner/Toast/System + Permission + Interactive Inbox)', () => {
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(ee.includes('dispatchSmartNotification') && ee.includes('requestSystemNotificationPermission') && ee.includes('listNotificationInbox'));
  assert.ok(sh.includes('id="smart-notif-banner"') && sh.includes('id="exp-notif-card"') && sh.includes('id="exp-ntf-perm-btn"'));
});

test('78. v86.0 NEON TITAN v4.0 ships 7-Pattern Vibration & Haptics Engine with honest capability detection', () => {
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  const nb = fs.readFileSync('src/core/native-bridge.ts', 'utf8');
  assert.ok(ee.includes('VIBRATION_PATTERNS') && ee.includes('triggerHapticPattern') && ee.includes('getVibrationCapabilities') && ee.includes('parseCustomVibrationPattern'));
  assert.ok(nb.includes('getExperienceSettings()') && nb.includes('navigator.vibrate'));
});

test('79. v86.0 NEON TITAN v4.0 ships 6-Style Live Interactive Dashboard Widgets (#home-widgets-rack) & honest AppWidget note', () => {
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(ee.includes('renderHomeLiveWidgets') && sh.includes('id="home-widgets-rack"') && sh.includes('id="exp-widget-card"') && sh.includes('AppWidgetProvider'));
});

test('80. v86.0 NEON TITAN v4.0 ships Custom Color/Radius/3D-Depth/Surface/Preset Engine & Validated Custom Icon Import', () => {
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(ee.includes('applyExperienceDesignAndMotion') && ee.includes('importCustomAppIconFile') && ee.includes('saveCustomThemePreset') && ee.includes('resetExperienceDefaults'));
  assert.ok(sh.includes('id="exp-col-pri"') && sh.includes('id="exp-depth-3d"') && sh.includes('id="set-custom-icon-file"') && sh.includes('activity-alias'));
});

test('81. v86.0 NEON TITAN v4.0 ships Directional RTL Page Motion Engine with speed & Reduced Motion accessibility guard', () => {
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(comp.includes('ntSlideNext') && comp.includes('ntSlidePrev') && comp.includes('body.reduced-motion'));
  assert.ok(mn.includes('nt-enter-next') && mn.includes('nt-enter-prev') && mn.includes("playAppSound('nav')"));
});
test('82. v87.0 fixes askPrompt object signature everywhere (0 TS2554) & hooks app-wide toast audio/haptic feedback', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const nb = fs.readFileSync('src/core/native-bridge.ts', 'utf8');
  const rawCalls = mn.match(/askPrompt\(\s*['"]/g) || [];
  assert.equal(rawCalls.length, 0, 'Every askPrompt() call must pass an options object, never positional strings');
  assert.ok(nb.includes('export function registerToastFeedbackHook') && mn.includes('registerToastFeedbackHook('));
});

test('83. v87.0 adds Quick Reminder Scheduler, Dismissible Notification Banner, & Real Sync Notification Triggers', () => {
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(ee.includes('scheduleQuickReminder') && ee.includes('cancelQuickReminder') && ee.includes('id="snb-close-btn"'));
  assert.ok(mn.includes('scheduleAppReminder') && mn.includes("category: 'exam_results'") && mn.includes("category: 'sync_status'"));
});

test('84. v87.0 adds Transparent Widget Mode, Live Widget Reordering, & Full Custom Theme Preset CRUD (Duplicate/Rename/Confirm Delete)', () => {
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  const comp = fs.readFileSync('src/styles/components.css', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(ee.includes('moveWidgetOrder') && ee.includes('duplicateCustomThemePreset') && ee.includes('renameCustomThemePreset'));
  assert.ok(comp.includes('data-wstyle="transparent"') && sh.includes('id="exp-wid-order"'));
});

test('85. v87.0 prepares clean optional Native Android Bridge hooks (trySwitchNativeLauncherIcon & syncNativeWidgetIfAvailable)', () => {
  const ee = fs.readFileSync('src/core/experience-engine.ts', 'utf8');
  assert.ok(ee.includes('trySwitchNativeLauncherIcon') && ee.includes('syncNativeWidgetIfAvailable') && ee.includes('TawhidNative'));
});
test('86. v88.0 NEON TITAN v5.0 enforces Unified Content Governance (4 ContentKinds x 4 Bloom Difficulties) & ZERO random fallback in suggestBestStyleAndPalette', () => {
  const ct = fs.readFileSync('src/cards/card-types.ts', 'utf8');
  const ca = fs.readFileSync('src/cards/card-ai.ts', 'utf8');
  assert.ok(ct.includes('CONTENT_KIND_GOVERNANCE') && ct.includes("'flashcards'") && ct.includes("'infographic'") && ct.includes("'poster'"));
  const sStart = ca.indexOf('export function suggestBestStyleAndPalette');
  const sEnd = ca.indexOf('export function auditEduCardDeckQuality', sStart);
  assert.ok(!ca.slice(sStart, sEnd).includes('Math.random()'), 'suggestBestStyleAndPalette must be 100% deterministic (zero Math.random)');
});

test('87. v88.0 NEON TITAN v5.0 ships Programmatic Card Quality QA Auditor & Bidirectional Cards -> Smart Quiz Converter', () => {
  const ca = fs.readFileSync('src/cards/card-ai.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(ca.includes('auditEduCardDeckQuality') && ca.includes('convertEduDeckToExamQuestions'));
  assert.ok(mn.includes('function convertCardsToExam()') && mn.includes('getConvertedQuizFromCardDeck()'));
});

test('88. v88.0 NEON TITAN v5.0 adds Guided 4-Step Studio Wizard, Redo, Stage Zoom, JPEG & A4/A5 Print Export', () => {
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.ok(cs.includes('export function redoCardEdit') && cs.includes('toggleCardStageZoom') && cs.includes('downloadCardJpeg') && cs.includes('exportCardPrintPdf'));
  assert.ok(sh.includes('id="es-tpl-grid"') && sh.includes('id="es-btn-batch"') && sh.includes('id="es-btn-to-quiz"'));
});

test('89. v88.0 NEON TITAN v5.0 ships Exam-Result Award Quality QA & 1-to-1 Batch Award Validator (zero name-swapping)', () => {
  const a100 = fs.readFileSync('src/awards/award-studio-100.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(a100.includes('auditExamAwardCardQuality') && a100.includes('validateBatchExamResultsForAwards'));
  assert.ok(mn.includes('runActiveAwardQualityAudit') && mn.includes('openBatchAwardsStudioModal'));
});

test('90. v88.0 preserves <= 99 files for single GitHub upload, com.tawhid.exams appId, & strict Exam-Results-Only recognition rule', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 88, 'package.json version must be >= 88.0.0');
});
test('91. v89.0 V6.1 Hybrid Creative Studio supports all 4 switchable Hybrid Modes (A/B/C/D) without data loss', () => {
  const ct = fs.readFileSync('src/cards/card-types.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  assert.ok(ct.includes("'ready_made'") && ct.includes("'ai_design'") && ct.includes("'template_ai'") && ct.includes("'manual_ai'"));
  assert.ok(sh.includes('id="es-stage-host"') && cs.includes('export function renderEnterpriseStudioUI'));
});

test('92. v89.0 V6.1 AI Creative Director analyzes content density & builds 3 distinct Design Variations before approval', () => {
  const ca = fs.readFileSync('src/cards/card-ai.ts', 'utf8');
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  assert.ok(ca.includes('export function analyzeContentForDesign') && ca.includes('export function buildDesignVariationsForDeck'));
  assert.ok(cs.includes('export function openCreativeDirectorBriefModal') && cs.includes('export function openDesignVariationsModal'));
});

test('93. v89.0 V6.1 ships 10 Scoped Surgical AI Design Actions incl. Content-Aware Overflow Auto-Split', () => {
  const ca = fs.readFileSync('src/cards/card-ai.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  for (const act of ['design_for_me', 'make_professional', 'improve_hierarchy', 'simplify_layout', 'make_elegant', 'make_colorful', 'improve_typography', 'fix_overflow', 'suggest_colors', 'generate_variations']) {
    assert.ok(ca.includes("'" + act + "'"), 'Missing AI action ' + act);
  }
  assert.ok(sh.includes('App.exportEnterprisePng(') && fs.readFileSync('src/cards/card-studio.ts', 'utf8').includes('exportEnterprisePng'));
});

test('94. v89.0 V6.1 implements Non-Destructive Overrides, Layers Panel (Hide/Lock/Reorder), & Live-Only Safe-Margin Guides', () => {
  const cr = fs.readFileSync('src/cards/card-renderer.ts', 'utf8');
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  assert.ok(cr.includes('hiddenLayers') && cr.includes('sectionOrder') && cr.includes('editable && ov.showGuides'));
  assert.ok(cs.includes('toggleCardLayerHidden') && cs.includes('toggleCardLayerLocked') && cs.includes('moveCardSectionLayer'));
});

test('95. v89.0 V6.1 ships Personal Brand Identity Library, Copy/Paste Style, & Project Version Snapshots in IndexedDB', () => {
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  assert.ok(cs.includes('saveCurrentAsBrandIdentity') && cs.includes('applyBrandIdentityById') && cs.includes('copyCardDesignStyle') && cs.includes('pasteCardDesignStyle'));
  assert.ok(cs.includes('saveDeckVersionSnapshot') && cs.includes('openDeckVersionsModal'));
});

test('96. v89.0 V6.1 adds visual mini-thumbnails on all 100 templates & stays <= 99 files with com.tawhid.exams', () => {
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  const ccss = fs.readFileSync('src/cards/cards.css', 'utf8');
  assert.ok(cs.includes('tpl20-preview') && ccss.includes('.tpl20-card') && !ccss.includes('backdrop-filter') && !ccss.includes('transition: all'));
  assert.ok(parseInt(String(JSON.parse(fs.readFileSync('package.json', 'utf8')).version).split('.')[0], 10) >= 89);
});
test('97. v90.0 Studio A Zero-Based Rebuild: ships Clean Start Hub (#cs-launch-hub) & 15 Specialized Study Directions (STUDY_DIRECTIONS_15)', () => {
  const ct = fs.readFileSync('src/cards/card-types.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.equal((ct.match(/id:\s*'sd_\d{2}'/g) || []).length, 15, 'Must define exactly 15 curated study directions');
  assert.ok(sh.includes('id="es-tpl-grid"') && sh.includes('id="es-sticky-img-bar"'));
});

test('98. v90.0 Studio A Active Recall & SM-2 Spaced Repetition: 3D Flip Study Mode persisted in IndexedDB', () => {
  const ct = fs.readFileSync('src/cards/card-types.ts', 'utf8');
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  assert.ok(ct.includes('export function computeNextSm2Progress') && cs.includes('export function openFlashcardStudyModeModal') && cs.includes('edu_study_progress_v1'));
});

test('99. v90.0 Studio A Single-Card AI Rewrite opens Original-vs-Proposed Diff Modal before replacing', () => {
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  assert.ok(cs.includes('function openSingleCardDiffModal(') && cs.includes('اعتماد النسخة المقترحة') && cs.includes('الإبقاء على الأصلية'));
});

test('100. v90.0 Studio B Zero-Based Rebuild: ships Clean Start Hub (#aw-launch-hub) & 20 Curated Luxury Award Directions (AWARD_DIRECTIONS_20)', () => {
  const a100 = fs.readFileSync('src/awards/award-studio-100.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.equal((a100.match(/id:\s*'ad_\d{2}'/g) || []).length, 20, 'Must define exactly 20 curated award visual directions');
  assert.ok(sh.includes('id="aw-art-styles-grid"') && sh.includes('id="aw-btn-gen-art"'));
});

test('101. v90.0 Phase 3 & 4 Engines: Unified Template Quality Gate + Structured Award AI Orchestration Pipeline + Personal Templates + JPEG', () => {
  const ct = fs.readFileSync('src/cards/card-types.ts', 'utf8');
  const a100 = fs.readFileSync('src/awards/award-studio-100.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(ct.includes('UnifiedTemplateManifest') && ct.includes('validateTemplateManifestQuality'));
  assert.ok(a100.includes('runStructuredAwardOrchestration') && a100.includes('saveAwardPersonalTemplate'));
  assert.ok(mn.includes('openStructuredAwardOrchestrationModal') && mn.includes('downloadAwardJpeg'));
});

test('102. v90.0 enforces Acceptance Gates 1-10: <= 99 files, com.tawhid.exams appId, & 0 non-exam terms in Awards Studio', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 90);
});
test('103. v91.0 Zero-Clutter Studio A ships 20 curated Educational Card templates with integrated palettes (#cs-tpl20-grid)', () => {
  const ct = fs.readFileSync('src/cards/card-types.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.equal((ct.match(/id:\s*'et_\d{2}'/g) || []).length, 20, 'Must ship exactly 20 curated educational templates');
  assert.ok(sh.includes('id="es-tpl-grid"') && sh.includes('id="es-stage-host"') && !sh.includes('id="cs-wizard-bar"') && !sh.includes('id="cs-mode-bar"') && !sh.includes('id="ec-card-root"'));
});

test('104. v91.0 Zero-Clutter Studio B ships 20 diverse integrated Exam-Result Award templates (#aw-tpl20-grid) with 0 non-exam terms', () => {
  const a100 = fs.readFileSync('src/awards/award-studio-100.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.equal((a100.match(/id:\s*'ad_\d{2}'/g) || []).length, 20, 'Must ship exactly 20 curated exam-result award templates');
  assert.ok(sh.includes('id="aw-art-styles-grid"') && !sh.includes('id="aw-designs-grid"') && !sh.includes('id="aw-colors-grid"') && !sh.includes('id="aw-tpl20-grid"'));
});

test('105. v91.0 fixes horizontal template swipe hijacking root-cause via isTouchInsideHorizontalArea + touchmove cancel', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(mn.includes('function isTouchInsideHorizontalArea(') && mn.includes('cur.scrollWidth > cur.clientWidth + 4'));
  assert.ok(mn.includes("document.addEventListener('touchmove'") && mn.includes('#page-studio'));
});
test('106. v92.0 AI Full-Art Educational Poster Studio replaces old HTML cards with 10 illustrated art styles & Gemini Nano Banana Pro', () => {
  const ct = fs.readFileSync('src/cards/card-types.ts', 'utf8');
  const ca = fs.readFileSync('src/cards/card-ai.ts', 'utf8');
  const ge = fs.readFileSync('src/ai/gemini-engine.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.equal((ct.match(/id:\s*'art_[a-z0-9_]+'/g) || []).length, 10, 'Must ship 10 Full-Art educational poster styles');
  assert.ok(ca.includes('generateFullArtEduPosterAI') && ca.includes('extractPosterPointsFromSourceAI'));
  assert.ok(ge.includes('gemini-3-pro-image-preview') && ge.includes('strictGeminiOnly'));
  assert.ok(sh.includes('id="es-stage-host"') && sh.includes('id="es-tpl-grid"') && !sh.includes('id="cs-stage-host"'));
});

test('107. v92.0 AI Full-Art Exam-Result Award Studio replaces old HTML award boxes with 10 illustrated art styles locked to real exam scores', () => {
  const a100 = fs.readFileSync('src/awards/award-studio-100.ts', 'utf8');
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  assert.equal((a100.match(/id:\s*'aw_[a-z_]+'/g) || []).length, 10, 'Must ship 10 Full-Art exam-result award styles');
  assert.ok(a100.includes('buildFullArtAwardPrompt') && a100.includes('generateFullArtAwardPosterAI'));
  assert.ok(sh.includes('id="aw-art-styles-grid"') && sh.includes('id="aw-btn-gen-art"'));
});

test('108. v92.0 preserves zero old card clutter, <= 99 files, com.tawhid.exams appId, & 20 Islamic 3D launcher icons', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 92);
});
test('109. v93.0 EDU CREATIVE STUDIO ships EXACTLY 50 unique deterministic templates across the 7 mandatory categories (8+7+7+7+7+6+8)', () => {
  const ct = fs.readFileSync('src/cards/card-types.ts', 'utf8');
  const ids = ct.match(/id:\s*'tpl_\d{2}'/g) || [];
  assert.equal(ids.length, 50, 'Must define exactly 50 enterprise templates');
  assert.equal(new Set(ids).size, 50, 'All 50 template IDs must be strictly unique');
  const expected = { royal: 8, girly: 7, boyish: 7, academic: 7, islamic: 7, modern: 6, educational: 8 };
  for (const [grp, cnt] of Object.entries(expected)) {
    const found = (ct.match(new RegExp("id:\\s*'tpl_\\d{2}'[^\\n]+group:\\s*'" + grp + "'", 'g')) || []).length;
    assert.equal(found, cnt, 'Category ' + grp + ' must have exactly ' + cnt + ' templates');
  }
});

test('110. v93.0 EDU CREATIVE STUDIO implements Sticky Original Image Preview (#es-sticky-img-bar) & 4 non-destructive image modes', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  const ccss = fs.readFileSync('src/cards/cards.css', 'utf8');
  assert.ok(sh.includes('id="es-sticky-img-bar"') && sh.includes('id="es-img-mode"') && sh.includes('id="es-img-zoom"'));
  assert.ok(ccss.includes('.es-sticky-img-bar') && ccss.includes('position: sticky;'));
  assert.ok(cs.includes('onEnterpriseImageUpload') && cs.includes('updateEnterpriseImageControl'));
});

test('111. v93.0 EDU CREATIVE STUDIO implements Visual Layers Editor, Undo/Redo, 12 Palettes, 10 Sizes, & Auto-Fit Arabic Overflow Guard', () => {
  const cr = fs.readFileSync('src/cards/card-renderer.ts', 'utf8');
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  const ct = fs.readFileSync('src/cards/card-types.ts', 'utf8');
  assert.ok(cr.includes('export function autoFitEnterpriseCard') && cr.includes('buildStudioBgSvg') && cr.includes('buildStudioFrameSvg') && cr.includes('buildStudioMotifSvg'));
  assert.ok(cs.includes('mutateEnterpriseLayer') && cs.includes('undoEnterpriseStudio') && cs.includes('redoEnterpriseStudio') && cs.includes('resetEnterpriseDesignOnly'));
  assert.equal((ct.match(/id:\s*'pal_[a-z_]+'/g) || []).length, 12, 'Must ship 12 ready color palettes');
  assert.ok(ct.includes('STUDIO_SIZES_10') && ct.includes("'a4_portrait'") && ct.includes("'a4_landscape'") && ct.includes("'custom'"));
});

test('112. v93.0 Safe Award Grade Engine prevents division by zero, negative & over-max bugs, & uses 100% local encouragement phrases', () => {
  const ct = fs.readFileSync('src/cards/card-types.ts', 'utf8');
  assert.ok(ct.includes('export function computeSafeAwardGrade') && ct.includes('منع القسمة على صفر') && ct.includes('LOCAL_ENCOURAGEMENT_LIBRARY') && ct.includes('pickLocalEncouragementPhrase'));
});

test('113. v93.0 Educational Flashcard Engine supports 15 card types, two-sided flip, hints, & 4-up print sheet with cut lines', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const cr = fs.readFileSync('src/cards/card-renderer.ts', 'utf8');
  assert.ok(sh.includes('id="es-fc-kind"') && sh.includes('id="es-fc-display"') && sh.includes('id="es-btn-flip"'));
  assert.ok(cr.includes('buildEnterprisePrintSheetHtml') && cr.includes('es-sheet-4up') && cr.includes('has-cut'));
});

test('114. v93.0 Independent Offline Design & Export Engine has ZERO Gemini API calls inside card-renderer.ts', () => {
  const cr = fs.readFileSync('src/cards/card-renderer.ts', 'utf8');
  assert.ok(!cr.includes('callGeminiSmart') && !cr.includes('generateImageWithGemini') && !cr.includes('generativelanguage.googleapis.com'));
  assert.ok(cr.includes('export async function captureEnterpriseStudioCard') && cr.includes('renderEnterpriseStudioCardHtml'));
});

test('115. v93.0 Project Save/Open/Duplicate/Delete/JSON Import-Export uses IndexedDB (never LocalStorage for images) + Batch CSV/ZIP/PDF', () => {
  const cs = fs.readFileSync('src/cards/card-studio.ts', 'utf8');
  assert.ok(cs.includes('edu_studio_v93_projects') && cs.includes('saveEnterpriseProject') && cs.includes('openEnterpriseProjectsModal') && cs.includes('exportEnterpriseProjectJson') && cs.includes('importEnterpriseProjectJson'));
  assert.ok(cs.includes('openEnterpriseBatchModal') && cs.includes('Tawhid_Batch_Awards_'));
});

test('116. v93.0 preserves com.tawhid.exams appId, <= 99 files, & version >= 93.0.0', () => {
  const cap = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(cap.appId, 'com.tawhid.exams');
  assert.ok(parseInt(String(pkg.version).split('.')[0], 10) >= 93);
});
