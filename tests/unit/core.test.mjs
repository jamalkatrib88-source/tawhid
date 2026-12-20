import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('CSS .hidden !important rule MUST be the very last rule in components.css', () => {
  const css = fs.readFileSync('src/styles/components.css', 'utf8').trim();
  assert.ok(css.endsWith('.hidden { display: none !important; }'), 'components.css must end with .hidden !important');
});

test('Zero default password leaked in source or docs', () => {
  const forbidden = Buffer.from('VGF3aGlkQDIwMjY=', 'base64').toString('utf8');
  const files = ['src/main.ts', 'src/core/state.ts', 'docs/index.html', 'backend/Code_v300_2027.gs'];
  for (const f of files) {
    const txt = fs.readFileSync(f, 'utf8');
    assert.ok(!txt.includes(forbidden), 'Default password leaked in ' + f);
  }
});

test('Exam generator never truncates media digest to 128 tokens', () => {
  const gen = fs.readFileSync('src/ai/exam-generator.ts', 'utf8');
  assert.ok(gen.includes('maxTokens: 8192'), 'Must use 8192 tokens for full document extraction');
  assert.ok(gen.includes('sourceQuote'), 'Must enforce sourceQuote grounding');
});

test('Studio layout engine never truncates 7-item lessons to 4 or 5', () => {
  const layout = fs.readFileSync('src/studio/layout-engine.ts', 'utf8');
  assert.ok(!layout.includes('.slice(0, 4)'), 'Must not truncate blocks to 4');
  assert.ok(!layout.includes('.slice(0, 5)'), 'Must not truncate blocks to 5');
  assert.ok(layout.includes('.slice(0, 10)'), 'Must support up to 10 items');
});

test('Zero backdrop-filter or Uint32Array/DataView in built source', () => {
  const cssAll = ['tokens.css', 'layout.css', 'components.css'].map((f) => fs.readFileSync('src/styles/' + f, 'utf8')).join('\n');
  assert.ok(!cssAll.includes('backdrop-filter'), 'backdrop-filter causes Android WebView bleed');
  const qr = fs.readFileSync('src/core/crypto-qr.ts', 'utf8');
  assert.ok(!qr.includes('Uint32Array') && !qr.includes('DataView'), 'No Uint32Array/DataView allowed');
});
