# ARCHITECTURE — AL-MIZAN V74.0 (NEON TITAN v3.1 Hardened)

## 1. Stack & Continuity
- **Core:** Modular Vanilla ES6 (IIFE), HTML5, CSS3 (20 themes, RTL/BiDi `<bdi>`, zero `backdrop-filter`, `prefers-reduced-motion`).
- **Android Shell:** Capacitor `6.2.0` (`@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, `@capacitor/app`, `@capacitor-community/text-to-speech`) + `CapacitorHttp` native bridge + strict `network_security_config.xml` (HTTPS only, localhost allowed for Ollama).
- **In-Place Update Identity:** `appId: com.jamal.mizanaccounting` • persistent keystore `signing/mizan-debug.keystore` (`SHA-256: 29:54:31:07...`) • `versionCode: 74000 + run_number`.
- **Local Storage:** `IndexedDB v12` (`MizanGoldenV11DB`, 19 stores) + safe `localStorage` preferences with automatic pre-V72 key cleanup.

## 2. Active Modules (`www/js/` — 25 Active Scripts, 0 Dead Modules)
- `boot-guard.js`: External global boot error handler (enables strict CSP without `'unsafe-inline'` in `script-src`).
- `core.js`: IndexedDB v12 transactional wrapper (`keyPath` check, `tx.onabort`, closed-DB retry), `CryptoBox` (AES-GCM 256), `PinLock`, `sanitizeUrl`, `sanitizeRenderedHtml`, `smartClip`, `formatArabicDuration`, `wrapBiDiHtml`.
- `icons-svg.js` + `look-catalog.js`: 38 cohesive 1.85px SVG icons + 20 themes & 20 icons metadata catalog.
- `research-protocol.js` + `mega-search-engines.js` + `academic-engine.js` + `google-search-engine.js`: 15-engine parallel search (Google Web/Scholar/Books, Internet Archive + direct PDF resolver, DOAB, World Bank, OpenAlex, DOAJ, Crossref, Open Library, Semantic Scholar, HAL, arXiv, OpenAIRE, Wikisource/Wikipedia AR), precomputed hybrid BM25+Vector index, mandatory 6-state Arabic gate, provenance & discrepancy preservation, and native `CapacitorHttp` PDF binary downloader.
- `ai-providers.js` + `gemini-studio.js` (pruned -72%): Multi-provider AI with Circuit Breaker, `CapacitorHttp`, and Unified PIN-encrypted key vault.
- `reader-clean.js` + `audio-engine.js` + `arabic-speech-prep.js` + `importers.js`: Zen focus mode, TOC, Find `↑/↓`, tap-paragraph Active Recall, semantic chunking (`480w` + `15%` overlap), strict `25 MB` file guard, and local offline TTS.
- `finance-lab.js` + `quiz-arena.js` + `intel-dashboard.js`: 7 offline financial/managerial calculators (incl. Cost Stickiness ABJ), Fisher-Yates interactive quizzes, Hero Mastery Ring, 3 view modes, and 5-axis comparison.
- `vault-backup.js` + `sync-offline.js` + `system-health.js`: SHA-256 signed backups, 6 rolling checkpoints, 7-day Recycle Bin, conflict-aware two-way Google Apps Script sync, and deep secret-redacted diagnostics.
