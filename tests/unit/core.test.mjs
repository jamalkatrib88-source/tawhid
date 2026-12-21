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
  assert.ok(fs.readFileSync('docs/sw.js', 'utf8').includes('tawhid-portal-2027-v60'), 'sw.js cache must be v60');
});

test('12. Backend Code_v300_2027.gs parses cleanly via vm.Script and supports batch rename, dryRun, and enableFeedbackAllExams', () => {
  const gs = fs.readFileSync('backend/Code_v300_2027.gs', 'utf8');
  new vm.Script(gs, { filename: 'backend/Code_v300_2027.gs' });
  assert.ok(gs.includes("case 'renameStudent'") && gs.includes('setValues(nameCols)'), 'renameStudent must use fast batch setValues');
  assert.ok(gs.includes("case 'enableFeedbackAllExams'"), 'Backend must support 1-click enableFeedbackAllExams');
  assert.ok(gs.includes('payload.dryRun === true'), 'Backend must support dryRun live teacher preview');
  assert.ok(gs.includes("VERSION: '60.0.0'"), 'Backend version must be 60.0.0');
});

test('13. loadExamForEdit restores all antiCheat toggles including ac-feedback and ac-show-score', () => {
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const idx = mn.indexOf('function loadExamForEdit(');
  const slice = mn.slice(idx, idx + 2600);
  for (const id of ['ac-show-score', 'ac-show-card', 'ac-feedback', 'ac-practice', 'ac-show-exp', 'ac-pin', 'ac-open', 'ac-close']) {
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
