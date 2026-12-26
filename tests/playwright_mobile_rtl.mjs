#!/usr/bin/env node
/**
 * AL-MIZAN V82.5 — #91 Real Headless Playwright 360x800 Mobile RTL & Zero-Console-Error CI Test
 * Serves www/ over a local ephemeral HTTP port, opens Chromium at 360x800 RTL,
 * clicks all 4 bottom dock tabs + all 3 Library sub-tabs + Command Palette,
 * and fails CI on ANY uncaught pageerror, console.error, boot fallback, or horizontal overflow!
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const ROOT = path.resolve(process.argv[2] || '.');
const WWW_DIR = path.join(ROOT, 'www');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8'
};

function startStaticServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const safeRel = path.normalize(urlPath === '/' ? '/index.html' : urlPath).replace(/^(\.\.[/\\])+/, '');
      const fullPath = path.join(WWW_DIR, safeRel);
      if (!fullPath.startsWith(WWW_DIR) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404); res.end('Not Found'); return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      resolve({ srv, url: `http://127.0.0.1:${addr.port}/index.html` });
    });
  });
}

async function main() {
  const { chromium } = await import('playwright');
  const { srv, url } = await startStaticServer();
  const pageErrors = [];
  const consoleErrors = [];
  let browser;

  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 360, height: 800 }, locale: 'ar' });
    const page = await context.newPage();

    page.on('pageerror', (err) => pageErrors.push(String(err && err.stack ? err.stack : err)));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const t = msg.text();
        // Ignore expected offline network errors (e.g. external APIs or fonts when offline)
        if (!/Failed to load resource|ERR_INTERNET|net::ERR_/i.test(t)) consoleErrors.push(t);
      }
    });

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
    await page.waitForTimeout(900);

    // 1. Verify RTL direction & Zero Boot Fallback Error
    const dir = await page.evaluate(() => document.documentElement.dir);
    assert.equal(dir, 'rtl', 'Document dir must be rtl');
    const bootHidden = await page.evaluate(() => {
      const el = document.getElementById('bootErrorFallback');
      return !el || el.classList.contains('hidden');
    });
    assert.equal(bootHidden, true, 'bootErrorFallback MUST remain hidden after clean boot!');

    // 2. Verify Zero Horizontal Overflow at 360x800
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 4, `Horizontal overflow detected at 360px viewport: +${overflow}px`);

    // 3. Click all 4 bottom dock tabs & assert active states
    for (const tab of ['library', 'search', 'settings', 'sections']) {
      await page.click(`.dock-btn[data-tab="${tab}"]`);
      await page.waitForTimeout(180);
      const active = await page.evaluate((t) => document.getElementById(`tab-${t}`).classList.contains('active'), tab);
      assert.equal(active, true, `Tab ${tab} failed to activate!`);
    }

    // 4. Test all 3 organized Library sub-tabs (#libSubTabs)
    await page.click('.dock-btn[data-tab="library"]');
    await page.waitForTimeout(180);
    for (const sub of ['org', 'sync', 'refs']) {
      await page.click(`#libSubTabs .seg-tab[data-lsub="${sub}"]`);
      await page.waitForTimeout(150);
      const subOk = await page.evaluate((s) => document.getElementById(`lib-sub-${s}`).classList.contains('active'), sub);
      assert.equal(subOk, true, `Library sub-tab lib-sub-${sub} failed to activate!`);
    }

    // 5. Open & close Command Palette / Offline Search
    await page.click('#openOfflineSearchBtn');
    await page.waitForTimeout(150);
    const palVisible = await page.evaluate(() => !document.getElementById('offlineSearchModal').classList.contains('hidden'));
    assert.equal(palVisible, true, 'Offline command palette failed to open!');
    await page.click('#closeOfflineSearchBtn');

    assert.equal(pageErrors.length, 0, `Uncaught pageerrors:\n${pageErrors.join('\n')}`);
    assert.equal(consoleErrors.length, 0, `Console errors:\n${consoleErrors.join('\n')}`);
    console.log('[PLAYWRIGHT PASS] 360x800 RTL Boot, 4 Dock Tabs, 3 Library Sub-Tabs, Command Palette, Zero Overflow & 0 Runtime Errors VERIFIED!');
  } finally {
    if (browser) await browser.close();
    srv.close();
  }
}

main().catch((err) => {
  console.error('[PLAYWRIGHT FAIL]', err);
  process.exit(1);
});
