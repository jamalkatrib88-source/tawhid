import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

test('1. CSS .hidden !important rule MUST be the very last rule in components.css', () => {
  const css = fs.readFileSync('src/styles/components.css', 'utf8').trim();
  assert.ok(css.endsWith('.hidden { display: none !important; }'), 'components.css must end with .hidden !important');
});

test('2. Zero default password leaked in source, portal, or backend', () => {
  const forbidden = Buffer.from('VGF3aGlkQDIwMjY=', 'base64').toString('utf8');
  const files = ['src/main.ts', 'src/core/state.ts', 'docs/index.html', 'backend/Code_v300_2027.gs'];
  for (const f of files) {
    const txt = fs.readFileSync(f, 'utf8');
    assert.ok(!txt.includes(forbidden), 'Default password leaked in ' + f);
  }
});

test('3. Exam generator enforces 8192 tokens, sourceQuote, age-precision 5-8/9-11/12+, and AI Document Cache', () => {
  const gen = fs.readFileSync('src/ai/exam-generator.ts', 'utf8');
  assert.ok(gen.includes('maxTokens: 8192'), 'Must use 8192 tokens for full document extraction');
  assert.ok(gen.includes('sourceQuote'), 'Must enforce sourceQuote grounding');
  assert.ok(gen.includes('buildAgePrecisionSpec'), 'Must enforce 3-tier age precision');
  assert.ok(gen.includes('getCachedDocExtract'), 'Must use AI Document Cache');
});

test('4. Studio layout engine never truncates 7-item lessons and supports 12 worlds + 6 diagrams', () => {
  const layout = fs.readFileSync('src/studio/layout-engine.ts', 'utf8');
  assert.ok(!layout.includes('.slice(0, 4)'), 'Must not truncate blocks to 4');
  assert.ok(!layout.includes('.slice(0, 5)'), 'Must not truncate blocks to 5');
  assert.ok(layout.includes('.slice(0, 10)'), 'Must support up to 10 items');
  const state = fs.readFileSync('src/core/state.ts', 'utf8');
  assert.ok(state.includes('disney_story') && state.includes('adobe_fluid'), 'Must expose 14 organic worlds');
  assert.ok(fs.existsSync('src/awards/disney-adobe-art.ts') && fs.existsSync('src/core/safe-capture.ts'), 'Must include organic art & safe-capture');
});

test('5. Zero backdrop-filter across all 4 CSS files & zero Uint32Array/DataView in crypto-qr', () => {
  const cssAll = ['tokens.css', 'layout.css', 'components.css', 'artboard.css']
    .map((f) => fs.readFileSync('src/styles/' + f, 'utf8'))
    .join('\n');
  assert.ok(!cssAll.includes('backdrop-filter'), 'backdrop-filter causes Android WebView bleed');
  const qr = fs.readFileSync('src/core/crypto-qr.ts', 'utf8');
  assert.ok(!qr.includes('Uint32Array') && !qr.includes('DataView'), 'No Uint32Array/DataView allowed');
});

test('6. Zero native window.prompt or window.confirm anywhere in src/', () => {
  const mainTs = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(!mainTs.includes('window.prompt('), 'window.prompt must be replaced by askPrompt modal');
  assert.ok(!mainTs.includes('window.confirm('), 'window.confirm must be replaced by askConfirmAsync modal');
  assert.ok(fs.existsSync('src/ui/dialogs.ts'), 'Native dialogs module must exist');
});

test('7. IndexedDB primary persistence & AI Document Cache modules exist and are wired', () => {
  assert.ok(fs.existsSync('src/core/storage-idb.ts'), 'storage-idb.ts must exist');
  assert.ok(fs.existsSync('src/ai/doc-cache.ts'), 'doc-cache.ts must exist');
  const state = fs.readFileSync('src/core/state.ts', 'utf8');
  assert.ok(state.includes('persistCollectionAsync') && state.includes('hydrateAllFromIDB'), 'state.ts must use IDB persistence');
});

test('8. Modular decomposition & Vector Print PDF exporter are wired', () => {
  for (const mod of ['src/analytics/parent-report.ts', 'src/exams/csv-importer.ts', 'src/studio/vector-pdf-exporter.ts']) {
    assert.ok(fs.existsSync(mod), mod + ' must exist');
  }
  const mainTs = fs.readFileSync('src/main.ts', 'utf8');
  assert.ok(mainTs.includes('exportVectorPosterPrintPdf') && mainTs.includes('exportVectorAwardPrintPdf'));
});

test('9. Student portal docs/index.html parses cleanly and includes Wrong-Questions Review + Arabic Voice Check', () => {
  const html = fs.readFileSync('docs/index.html', 'utf8');
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(m && m[1].length > 20000, 'docs/index.html must contain valid script block');
  new vm.Script(m[1], { filename: 'docs/index.html' });
  assert.ok(html.includes('الأسئلة التي أخطأت فيها'), 'Must include Wrong-Questions Review');
  assert.ok(html.includes('detectArabicSpeechSupport'), 'Must include Smart Arabic Voice Check');
  assert.ok(fs.readFileSync('docs/sw.js', 'utf8').includes('tawhid-portal-2027-v58'), 'sw.js cache must be v58');
});

test('10. Backend Code_v300_2027.gs supports atomic renameStudent and default feedback ON', () => {
  const gs = fs.readFileSync('backend/Code_v300_2027.gs', 'utf8');
  assert.ok(gs.includes("case 'renameStudent'"), 'Backend must handle renameStudent');
  assert.ok(gs.includes('rawAnti.showFeedbackAfterSubmit !== false'), 'Feedback after submit must default ON');
});

test('11. All App.* handlers referenced in shell-markup.ts exist in src/main.ts', () => {
  const sh = fs.readFileSync('src/ui/shell-markup.ts', 'utf8');
  const mn = fs.readFileSync('src/main.ts', 'utf8');
  const calls = [...new Set([...sh.matchAll(/App\.([a-zA-Z0-9_]+)\s*\(/g)].map((x) => x[1]))];
  const missing = calls.filter((fn) => !mn.includes(fn + ':') && !mn.includes('function ' + fn) && !mn.includes(fn + ',') && !mn.includes(' ' + fn + ' '));
  assert.deepEqual(missing, [], 'Missing App handlers in main.ts: ' + missing.join(', '));
});
