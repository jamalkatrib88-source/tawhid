# CHANGELOG — AL-MIZAN

## [84.0.0] - 2026-12-26 (Phase 3 Roadmap: Multi-Tags, Smart Collections, FSRS, Translation Glossary, Audio Bookmark & Daily Session)
### Knowledge Depth, Reading & Active Learning (#22, #23, #52, #63, #71, #72)
- Added `#22` Multi-Tags (`getDocTags`, `setDocTags`, `getAllTags` in `encyclopedia-core.js` + `#وسم` button & tag search on saved library cards).
- Added `#23` Smart Collections filter chips in `#libFilterChips` (`لم تُقرأ`, `بها تظليلات`, `ملفات أصلية`).
- Added `#52` Custom Translation Glossary (`getTranslationGlossary`, `setTranslationTerm`, `formatGlossaryForPrompt`) injected automatically into `translateChunkedResumable` in `gemini-studio.js`.
- Added `#63` 1-Tap Audio Bookmark (`#audBookmarkBtn`) in Reader audio bar saving the currently spoken paragraph without stopping playback.
- Upgraded `#71` Spaced Repetition to FSRS-lite (`computeFsrsNextDue`) adapting interval by stability & difficulty while staying 100% compatible with `prefs.sm2DueMap`.
- Added `#72` Daily 10-Minute Knowledge Session (`#dailySessionBtn`) on Home launching due FSRS cards or resuming the last in-progress document.
- Added `PASS 32`, Unit Suite 18, and `V8 PASS 10` in `tests/runtime_smoke.mjs`.

## [83.0.0] - 2026-12-26 (Phase 2 Roadmap: Architectural Performance, Storage Manager, Persistent Queue & Delta Sync)
### Performance, Memory & Storage Architecture (#5, #7, #96)
- Added `GoldVault.NativeBinFS` (`www/js/core.js`) progressive native Android Filesystem adapter (`mizan_raw/`) with seamless automatic fallback to `IndexedDB STORES.RAW_FILES`.
- Added `releasePdfResources()` (`www/js/reader-clean.js`) clearing `#rdrPdfCanvas` buffers and destroying `pdfDoc` on close/toggle/switch to prevent mobile RAM leaks.
- Added `#96` Detailed Storage Space Manager (`getDetailedStorageBreakdown` & `deleteRawBinaryKeepText` in `vault-backup.js` + `#storageRawFilesBox` in Settings) showing exact MB footprints per store and top 8 largest original files with safe 1-click binary removal while preserving extracted text, notes & highlights.
### Persistent Download Queue, Wi-Fi Guard & Delta Sync (#41, #42, #81)
- Added `#42` Wi-Fi-Only download policy (`#dlWifiOnlyChk` + `isCellularConnection()`) deferring mobile-data downloads safely as `Pending`, plus `#41` Persistent Queue Resume (`resumePendingQueue` + `#resumePendingDlBtn`).
- Added `#81` Delta Sync Fingerprinting (`computeSyncDelta` + `commitSyncSnapshot` in `sync-offline.js`) skipping redundant Google Drive uploads when `0` local/remote changes exist and embedding `_deltaMeta` while keeping 100% compatibility with existing Google Apps Script.
- Added `PASS 31`, Unit Suite 17, and `V8 PASS 9` in `tests/runtime_smoke.mjs`.

## [82.5.0] - 2026-12-26 (Phase 1B Roadmap: 6-Controller Modular Split, 3-SubTab Library, Micro-Help, Ops Bar, Pinned Shelf & Playwright 360×800 RTL CI)
### Modular Stability & CI Hardening (#3, #91, #92)
- Extracted `www/js/ui-sections.js` (`GoldUISections`) and `www/js/ui-settings.js` (`GoldUISettings`), reducing monolithic `app.js` to 1,819 lines (-50% since V80.0) across 6 clean UI controllers with automated zero-scope-leak guards in `PASS 2`.
- Added real headless Chromium 360×800 RTL E2E test (`tests/playwright_mobile_rtl.mjs`) wired into GitHub Actions step `3c` verifying RTL layout, 0 console/page errors, 0 horizontal overflow, all 4 dock tabs, all 3 Library sub-tabs, and Command Palette.
- Expanded `tests/runtime_smoke.mjs` (`V8 PASS 8`) to execute `GoldUISections`, `GoldUISettings`, and `GoldCore.setOpsStatus`.
### UI Clarity & Organization (#12, #16, #19, #20, #26, #100)
- Organized `#tab-library` into 3 clean sub-tabs (`#libSubTabs`: المراجع | التنظيم والتقدّم | الاستيراد والربط) with automatic sub-tab routing from shortcuts & specialty filters.
- Added `#16` contextual `?` micro-help buttons (`.help-dot`), `#19` quiet sticky Global Ops Status Bar (`#globalOpsBar`), `#20` comfortable mobile touch targets (`>=40–42px`), `#26` Pinned Daily Reference Shelf (`#pinnedShelfBox`), and `#100` In-App Stability & In-Place Update Guide (`#stabilityGuideDetails`).

## [82.0.0] - 2026-12-26 (Phase 1 Roadmap + Pure Knowledge Edition — Zero Calculators & Zero Measurement Tools)
### Pure Knowledge Cleanup
- Deleted `www/js/finance-lab.js` and removed `#libCalcDetails`, `#libLedgerDetails`, and `#searchBenchmarkDetails` from `www/index.html`, plus all ledger/bank/IAS2 calculator functions from `www/js/accounting-university.js`.
- Replaced `'calc'` shortcut, 7 calculator commands, and Android Large Widget `حاسبات` button (`widget_mizan_large.xml` / `MizanLargeWidget.java`) with Unified Glossary (`gloss` / `المعجم`), with automatic migration for existing users.
### Phase 1 Stability, Clarity & Reader Expansion (Roadmap Items #1, #8, #10, #11, #13, #15, #18, #31, #32, #36, #40, #60, #92, #97)
- Added `#8` Safe Boot consecutive-crash guard (`boot-guard.js` + `__mizanMarkBootOk`) and `#97` automatic Pre-Upgrade Local Checkpoint on version change.
- Added `#10` Feature Flags Registry (`GoldCore.getFeatureFlags` / `isFeatureEnabled` / `setFeatureFlag`).
- Added `#11` Simple vs Advanced UI Mode (`#uiModeSel`), `#18` Card Density (`#uiDensitySel`), `#13` Section Breadcrumb (`#secBreadcrumb`), and `#15` Actionable Empty States in Library.
- Upgraded Reader with `#31` Offline 100% PDF.js badge, `#32` per-document Arabic reversal (`⇄`) preference memory, `#36` Focus Reading Line (`#rdrFocusLineBtn`), `#40` 1-Click Study Notebook Markdown Export (`#rdrExportNotebookBtn`), and `#60` Copy Paragraph with APA 7 Citation (`data-psa="copy_cite"`).
- Added `PASS 29` in `tests/run_audit.py` and updated `tests/runtime_smoke.mjs`, `tests/test_units.py`, and `tests/audit_phase4_rtm.py`.

## [81.1.0] - 2026-12-25 (Critical Hotfix: `savedArticles is not defined` in Modular UI Controllers)
### Root Cause & Permanent Prevention
- Fixed all 5 bare spread references (`...savedArticles` → `...C.getSaved()`) in `ui-studio.js` (L39), `ui-library.js` (L86, L335), and `ui-search.js` (L476, L640) that triggered `ReferenceError: savedArticles is not defined` on startup KPI refresh.
- Hardened `tests/run_audit.py` PASS 2 to detect bare outer-state reads (including after `...` spread operators) in all modular UI controllers.
- Expanded `tests/runtime_smoke.mjs` (PASS 7) to actually execute `GoldUIStudio.updateHomeKpiStrip()`, `GoldUILibrary.renderReadingProgressDashboard()`, and `GoldUISearch.renderMegaEnginesChecklist()` in Node 22 V8 during CI.

## [81.0.0] - 2026-12-25 (Offline PDF.js Bundling, Modular UI Split, Dead-Code Pruning & V8 CI Smoke Tests)
### 100% Offline PDF.js Integration
- Added `pdfjs-dist@3.11.174` to `package.json` and wired `.github/workflows/build-apk.yml` to bundle `pdf.min.js` + `pdf.worker.min.js` into `www/vendor/` before `npx cap sync android`.
- Upgraded `ensurePdfJs()` in `www/js/importers.js` to load `./vendor/pdf.min.js` & `./vendor/pdf.worker.min.js` first (100% offline inside built APK), with graceful CDN fallback only outside the APK, plus `getPdfJsMode()` telemetry.
### Modular Refactoring & Dead-Code Pruning
- Split monolithic `www/js/app.js` (-39.4% size: 3,624 → 2,211 lines) into 4 clean controllers: `app.js` (core orchestrator), `ui-studio.js` (`GoldUIStudio`), `ui-library.js` (`GoldUILibrary`), and `ui-search.js` (`GoldUISearch`), and added `favoriteIds: []` to `defaultPrefs`.
- Pruned 13 provably dead V45 legacy functions from `www/js/core.js` (-35.9% raw size: 51.6 KB → 33.1 KB).
### Real Node.js V8 Runtime Verification
- Created `tests/runtime_smoke.mjs` (6 live V8 execution suites running inside GitHub Actions on Node 22) + Unit Suite 15 + dirty-repo-safe `PASS 28` in `tests/run_audit.py`.

## [80.0.0] - 2026-12-25 (Phase 4: Comprehensive Audit, Integration Closure & Certification)
### 9 Real Integration & Functional Bugs Closed (BUG-01..BUG-09)
- Added `#dlgInput3` to `openCustomDialog()` so editing saved document title + author + category works cleanly.
- Connected `google-search-engine.js` direct PDF downloads through `GoldBinaryDownloader.downloadAndArchiveDocument()` (full Download Manager logging + Magic Bytes + SHA-256 dedupe).
- Unified `binary-downloader.js` & `#importFileInp` classification to use `GoldEncyclopedia.classifyHierarchy()` (3 domains / 32 editable specialties + narrow-study flag).
- Fixed `reader-clean.js` state reset (`transViewMode = 'ar'`, hide `#rdrEditTransBtn`) on opening new docs, wired `ctx.reloadVault()` after creating an editable copy, and added `'paraSmartModal'` to `handleHardwareBack()`.
- Added full Favorites system (`prefs.favoriteIds`, `#rdrFavBtn`, star buttons on library cards, `★ المفضلة` filter chip).
- Included `knowledgeTree` & `paraHighlights` in Google Drive Smart Sync push & pull.
- Added `tests/audit_phase4_rtm.py` (24-requirement RTM auditor), Unit Suite 14, `PASS 27`, and `PHASE4_AUDIT_REPORT.md`.

## [79.0.0] - 2026-12-25 (Phase 3: Knowledge Encyclopedia & Smart Reading System)
### Editable 3-Domain / 32-Specialty Encyclopedia & Quality Filter
- Created `www/js/encyclopedia-core.js` (`GoldEncyclopedia`): 3 core domains & 32 exact specialties (Accounting 12, Finance 10, Economics 10) with runtime Add/Rename/Reorder/Delete CRUD persisted in `localStorage` & backed up via `vault-backup.js`.
- Added `isNarrowEmpiricalStudy()` & `classifyHierarchy()` separating narrow empirical studies (`أثر / دور`) into a dedicated sub-category (`#excludeNarrowStudiesChk`) without deleting useful papers.
### Smart Reading, 17 Paragraph Tools, 4-Color Highlights & 3-Way Translation
- Upgraded `www/js/reader-clean.js` & `www/index.html`: added `#paraSmartModal` with all 17 contextual paragraph actions (passing surrounding `prev + selected + next` paragraphs + epistemic separation of Document vs AI vs External), 4-color highlights (`yellow/green/blue/pink`) + per-paragraph personal comments stored in a separate non-destructive layer, 3-way translation toggle (`AR / Both / Original`), manual translation editor (`#rdrEditTransBtn`), non-destructive editable copy (`#rdrEditCopyBtn`), and reader width/background/fullscreen controls.
### Reading Progress Dashboard, Batch Library Manager & Phase 3 Tests
- Added `#libProgressDetails` (in-progress vs completed docs, progress %, total time, 1-click resume) and `#libManageDetails` (multi-select batch delete to 7-day Trash with linked-notes warning, batch reclassify across 32 specialties, metadata editor, and safe duplicate cleaner).
- Added `tests/acceptance_v79.py` (16 mandatory Phase 3 scenarios), Unit Suite 13, and `PASS 26` in `tests/run_audit.py`.

## [78.0.0] - 2026-12-25 (Master Prompt V2 — Universal Document Intelligence Platform)
### Universal Acquisition Engine & Integrity Validator
- Upgraded `www/js/binary-downloader.js`: configurable download policy (`maxSizeMB`, `timeoutSec`, `maxRetries`, `maxConcurrent`), real PKZIP header inspection (`validateZipArchiveSafety`) blocking Path Traversal (`../`) and ZIP Bombs (`>600` entries or `>120x` ratio), webpage document link extractor (`discoverDocumentLinksFromPage`), extensible `CONNECTOR_REGISTRY` + `registerConnector()`, and `downloadWithFallbackSources()`.
### Plugin Parsers, Universal Import Center, GitHub & Learn-From-My-Library
- Upgraded `www/js/importers.js` with `PARSER_REGISTRY` + `registerParser()` supporting `JSON`, `XML`, `XLSX`, `PPTX`, and `ZIP` with archive safety validation.
- Upgraded `www/index.html` & `www/js/app.js`: Drag & Drop zone (`#impDropZone`), multi-file & full folder import (`#importFolderInp` `webkitdirectory` preserving `folderPath`), webpage PDF scanner UI, GitHub Repository document importer (`listGitHubRepoDocuments`), **"Learn From My Library"** generator (`buildLearnFromBookPlan` → study units + 1-click SM-2 flashcards), and failed/pending downloads KPI on Home Dashboard.
- Added `tests/acceptance_v78.py` (20-case Axis-15 acceptance matrix), Unit Suite 12, and `PASS 25` in `tests/run_audit.py`.

## [77.0.0] - 2026-12-25 (AI Accounting Encyclopedia & Personal University — Complete Master Release)
### Binary Acquisition & Integrity Engine
- Upgraded `www/js/binary-downloader.js`: wired `HTTP Range (206)` partial resume inside `fetchBinaryVerified`, added native Android `CapacitorHttp` CORS-free binary fallback, multi-format signature validation (`PDF`, `DOCX/XLSX/PPTX/ZIP/EPUB`, `OLE2`, `PNG/JPG/WEBP/TIFF`, `TXT/CSV/JSON/XML`), strict HTML-as-PDF rejection, and unified `archiveVerifiedBinary()` separating untouched original binary (`STORES.RAW_FILES`) from indexed searchable document (`STORES.SAVED`).
### Smart Library, 4-Tab Applied Accounting Lab, Gmail & QR
- Upgraded `www/js/accounting-university.js`: added `autoClassifyAccountingDomain()` + interactive clickable 18-category chips, 4-tab Applied Accounting Lab (Journal+Adjusting+Closing Entries, T-Accounts General Ledger, Trial Balance + Income Statement + Balance Sheet + IAS 7 Cash Flow, and Interactive Bank Reconciliation + IAS 2 FIFO/Weighted Average inventory), real `Gmail OAuth 2.0` (`gmail.readonly`) Base64URL binary attachment importer (`importGmailAttachmentBinary`), and native `BarcodeDetector` QR image scanner (`scanQrFromImageFile`).
### Professional PDF Reader, Home Dashboard & RAG Security
- Upgraded `www/js/reader-clean.js`: added Original Binary Download (`#rdrDownloadOrigBtn`), Dual Split View (`#rdrSplitBtn`: original rendered PDF alongside extracted text), and Per-Document QR card (`#rdrDocQrBox`).
- Added Prompt Injection neutralization (`sanitizeUntrustedDocument`) in `rag-engine.js` and `<untrusted_document_excerpt>` delimiters + Fact/Inference/Example separation in `gemini-studio.js`.
- Added live Home Dashboard KPI strip (`#homeKpiStrip`) in `index.html` & `app.js`.
- Added `tests/acceptance_v77.py` (15 Phase-13 acceptance cases), Unit Suite 11, and `PASS 24` in `tests/run_audit.py`.

## [75.1.0] - 2026-12-25 (Zero-Defect Deep Forensic Audit & Hardening — 14 Real Bugs Fixed)
### Critical Native Android & Manifest Fixes
- **Fixed Dynamic Launcher Icon Brick Bug:** Kept `.MainActivity` permanently `enabled="true"` & `exported="true"` (stripped `LAUNCHER` filter from `MainActivity`), and added `.AliasIcon01` (`enabled="true"` by default) alongside `.AliasIcon02..10` (`enabled="false"`), preventing `ActivityNotFoundException` when switching icons!
- **Fixed Multi-Line Capacitor 6 `AndroidManifest.xml` Patching:** Rewrote `android-native/patch_android.py` using `<application\b` regex to reliably inject `network_security_config.xml`, `usesCleartextTraffic="false"`, permissions, 10 aliases, 3 widgets, and 2 receivers on real Capacitor 6 multi-line manifests; removed fragile `sed` in `build-apk.yml`.
- **Fixed Java Null-Safety & Security Guards:** Added `safeInt/safeFloat/safeBool/safeStr` null-safe extractors in `MizanExperiencePlugin.java`, explicit `JSObject` returns, Android 13+ `POST_NOTIFICATIONS` guard before `nm.notify()` in plugin & `MizanReminderReceiver`, and `activeRingtone` + `AudioFocusRequest` management to prevent overlapping ringtones.
### Critical JavaScript, Audio, UX & Data Persistence Fixes
- **Fixed Audio Resume & "Read from Here" Parameter Mismatch:** Unified `startWordIdx` / `startWi` between `reader-clean.js` and `audio-engine.js`.
- **Fixed Background Resume Deep-Links:** Added `Capacitor.Plugins.App.addListener('appStateChange')` + `visibilitychange` route polling in `app.js` so tapping notifications/widgets while app is already open navigates immediately.
- **Wired Global Button Tap Sound & Haptics:** Connected delegated click handler to `GoldExperience.playSound('tap')` & `vibrate('tap')` honoring user toggles.
- **Fixed Custom Icon Overwrite & Duplicate `keydown`:** Protected `mizan_v75_custom_app_icon` inside `applyTypographyFast()`, removed duplicate `#offlineSearchInp` keydown handler, synced `resetLookBtn` with `GoldStudio`, and included `experiencePrefs`, `studioCfg`, and `customPresets` in SHA-256 backups & Google Drive Smart Sync.
- **Added Android 9–11 WebView CSS Fallbacks** before every `color-mix()` rule and delegated `iaIdentifier`/`wsPageId` inside `GoldAcademic.resolveFullItem()`.

## [75.0.0] - 2026-12-25 (NEON TITAN v4.0 — Android Experience Revolution)
### Native Android Layer (`android-native/`)
- Added `MizanExperiencePlugin.java` (Capacitor 6 native plugin registered in `MainActivity.java`): Android 8+ Notification Channels (`study`, `sm2`, `alerts`), Android 13+ `POST_NOTIFICATIONS` permission flow, daily background reminders (`MizanReminderReceiver` + `MizanBootReceiver`), `AudioManager` diagnostics + `RingtoneManager`, `VibratorManager`/`VibrationEffect` 7-pattern engine with real `hasAmplitudeControl()` check, dynamic runtime Launcher Icon switcher (`AliasIcon02..AliasIcon10` strict ASCII), and live `AppWidgetManager` sync.
- Added 3 real Android Home Screen Widgets (`MizanCompactWidget` 2x1, `MizanMediumWidget` 4x2, `MizanLargeWidget` 4x3) with `PendingIntent` deep-link routing (`mizan_route`) and customizable theme/opacity/stats.
- Added `android-native/patch_android.py` integrated cleanly into `.github/workflows/build-apk.yml`.
### WebView Experience Engines
- Created `www/js/experience-audio-haptics.js` (`GoldExperience`): 6 offline WebAudio acoustic tones + custom device audio import + per-category volume/repeat + `MediaSession` lockscreen/headset controls + vibration & notification control center.
- Created `www/js/customization-motion-3d.js` (`GoldStudio`): 6 visual styles, full custom color pickers, custom theme preset CRUD, shape/radius/shadow controls, GPU-friendly 3D depth & pointer tilt, horizontal/vertical page transitions, swipe tab navigation, dynamic launcher icon picker, and live widget preview/sync.

## [74.0.0] - 2026-12-25 (NEON TITAN v3.1 — Hardening, Dead-Code Pruning, Strict CSP, Unified Key Vault & Performance)
### Zero-Regression Refactor & Performance
- Pruned 41 provably dead legacy exports from `www/js/gemini-studio.js` (-72% raw size) while preserving all 13 active exports with identical signatures.
- Removed obsolete `www/js/gen-ui.js` (-20.5 KB) and extracted `THEMES_20`/`ICONS_20` from `app.js` into `www/js/look-catalog.js`.
- Optimized 20 in-app WebView icon previews (`www/icons/icon-01..20.png`) to crisp `144x144` (-75% WebView icon payload) while preserving all 20 external Android launcher icons in `assets/icons/` at full `512x512`.
- Added safe post-migration pruning of ancient pre-V72 `localStorage` preference keys (retaining `mizan_v73_prefs` for rollback safety).
### Security Hardening (OWASP MASVS v2.1.0)
- Extracted inline boot error listener to `www/js/boot-guard.js` and removed `'unsafe-inline'` from `script-src` in `Content-Security-Policy`.
- Extended AES-GCM PIN encryption (`unlockEncryptedKeys` / `saveConfig`) to all external API keys in `ai-providers.js` (`OpenRouter`, `OpenAI`, `Claude`) and `google-search-engine.js` (`Serper`, `SerpApi`).
- Hardened `system-health.js` `redactSecrets()` to scrub query-param keys (`?api_key=`, `?key=`), auth headers, and 32–64 char hex keys.
### Bug Fixes & Verification
- Fixed offline search bug in `app.js` (`runUnifiedSearch`) where selecting Google modes while offline ran 0 jobs; now gracefully searches local library.
- Added native Android `CapacitorHttp` CORS-free PDF binary downloader (`fetchPdfBinaryNativeSafe`) in `google-search-engine.js` + expanded Provider Evidence Registry to 10 providers (adding Google Books, Internet Archive, DOAB, World Bank).
- Added `TECHNICAL_DEBT.md`, `TESTING_STRATEGY.md`, Unit Suite 7, and `PASS 21` in `tests/run_audit.py`.

## [73.0.0] - 2026-12-25 (Mega 15-Engine Google + Full-Book Harvester, Anti-Cooking Firewall & Full-Option Controls)
### 15-Engine Parallel Research & Full-Book Harvester
- Created `www/js/mega-search-engines.js` (`GoldMegaEngines`) adding 8 real free keyless APIs: Internet Archive (`archive.org` full Arabic/English PDF books + `resolveArchiveDirectPdf`), DOAB (open-access peer-reviewed books), World Bank Documents API (Arabic/English economic/financial PDF reports & books), Semantic Scholar, HAL Open Archive (theses & books), arXiv (`econ.*`/`q-fin.*`), OpenAIRE, and Wikisource Arabic.
- Upgraded `google-search-engine.js` with multi-page pagination (2–3 pages), strict anti-cooking/recipes/fiction/sports firewall, and Internet Archive direct PDF link resolution.
- Added Full-Option Search controls: 15-engine interactive checklist (`الكل` / `الكتب`), target volume (`80 / 150 / 240 / 320` results), 4 sort modes (`الأعلى صلة وأهمية`, `الكتب و PDF أولاً`, `الأكثر تحميلاً واستشهاداً`, `الأحدث نشراً`), **"كتب كاملة و PDF فقط (استبعاد الملخصات القصيرة)"**, and **"حصر التخصص المحاسبي والمالي والاقتصادي"** (ON by default).
- Enhanced Batch Download Toolbar with `تحديد الكتب فقط`, `تحديد 25`, offline parallel download, HTML reference index export, and `روابط ADM ↓` (.txt direct download list for Android Download Manager / IDM).
- Updated CSP for all 8 new API domains + added `PASS 20` audit + unit tests.

## [72.0.0] - 2026-12-25 (Google Search Integration, Advanced Operators, Auto-Classification & Batch Archiving)
### Google Search & Archiving Engine
- Created `www/js/google-search-engine.js` (`GoldGoogleSearch`) integrating Serper.dev (Google Web + Google Scholar), SerpApi (Google Web + Google Scholar), Gemini Google Search Grounding (`google_search: {}`), and free keyless Google Books API — intentionally avoiding the retiring Google Custom Search JSON API (discontinued Jan 1, 2027).
- Added advanced Google Search options inside Search tab (`filetype:pdf/docx/pptx/xlsx`, domain presets for `.edu/ASJP`, `IFRS/IFAC/SOCPA/AAOIFI`, Arabic libraries, custom `site:`, language, date range, year, exact phrase `"..."`, and `intitle:`).
- Added automatic 5-class result classifier (`ملفات PDF`, `أبحاث جامعية`, `كتب ومراجع`, `هيئات ومعايير`, `مقالات ويب`) with interactive count chips.
- Added full Individual & Batch Download toolbar (`تحديد الكل`, `تحديد PDF فقط`, `تحديد 10`, `تحميل المحدد أوفلاين`, and `تصدير المحدد HTML ↓`) supporting both HTML article extraction and direct PDF offline storage in `STORES.RAW_FILES`.
- Added Google Search settings card inside Settings -> AI & Audio + CSP allow-list + `PASS 19` audit + unit test coverage.

## [71.0.0] - 2026-12-24 (100-Item Engineering Protocol — Phase 3 Final Completion: Items 61–100)
### Offline Data, Recycle Bin & Safe Import (Items 61–70, 86, 90)
- Added 7-day soft-delete Recycle Bin (`moveToTrash`, `listTrash`, `restoreFromTrash`, `emptyTrash`) in `vault-backup.js` + collapsible Trash UI inside Library (`#libTrashDetails`).
- Added explicit Restore Mode selector (`Smart Merge` vs `Full Replace` with automatic pre-restore safety checkpoint) in Settings.
- Added persistent Offline Sync Queue (`getSyncQueue`, `enqueueOfflineOp`, `prepareSafeCloudPayload`) in `sync-offline.js`.
- Added cooperative main-thread yielding (`yieldToMain`) during multi-page PDF/EPUB parsing + strict `25 MB` limit, extension allow-list, and `sanitizeFilename()` in `importers.js`.
### Performance, Battery & Audio Cleanup (Items 71–80)
- Added `mountProgressiveList()` (`IntersectionObserver`, 25-card batches) for large lists (`Unified Glossary` 196 items, Search Results) to minimize initial DOM nodes and battery draw.
- Added `pagehide`/`beforeunload` TTS & WakeLock cleanup in `audio-engine.js` and `!document.hidden` guard on the reading-time timer in `reader-clean.js`.
### Security, Unit Tests & CI Gate (Items 81–100)
- Created `tests/test_units.py` covering Arabic normalization, `smartClip`, `formatArabicDuration`, XSS/URL sanitization, all 7 calculators + edge cases, Fisher-Yates fairness, 7-day Trash expiry, and semantic chunking overlap.
- Added `npm audit --omit=dev --audit-level=high || true` and `tests/test_units.py` to `.github/workflows/build-apk.yml` + `PASS 18` (including `< 250 KB` gzipped logic bundle budget check) in `tests/run_audit.py`.

## [70.0.0] - 2026-12-24 (100-Item Engineering Protocol — Phase 2 Execution: Items 31–60)
### Learning Science & Pedagogy (Items 31–40)
- Created `www/js/quiz-arena.js` (`GoldQuizArena`): offline interactive self-tests for 26 `IAS/IFRS` standards and 170 bilingual terms using Fisher-Yates shuffling, realistic timer, post-submission scientific justification + source citation, persistent attempt history, and Markdown report export.
- Upgraded tap-paragraph quote saving in `reader-clean.js` to Active Recall Q&A cards + capped daily SM-2 session display calmly at 15 cards.
- Added 3-level Cognitive Scaffolding AI button (`scaffold`) in Reader, Markdown export for all 7 calculators in `finance-lab.js`, effective reference year (`2026`) on IFRS standards, and 5 fixed comparison axes in `intel-dashboard.js`.
### Search Contract & Academic Reliability (Items 41–50)
- Enforced strict `kind` filter contract (`books` vs `papers`) in `research-protocol.js` + Query Pushdown (`type:book|monograph` / `type:article`) directly to OpenAlex API in `academic-engine.js`.
- Added immediate local-corpus streaming (`onPartial` before network requests), 24-hour query cache TTL, logical consistency guard on bibliographic badges, and one-click APA copy (`p-cite-btn`) on every search card.
### AI Governance & Anti-Hallucination (Items 51–60)
- Added explicit anti-fabrication grounding disclaimer on `summarizeBookByNameBtn` and explicit AI badges on chat replies.
- Added Circuit Breaker (`checkCircuitOpen`, `recordCircuitFailure`, `getCircuitStatus`) with exponential backoff in `ai-providers.js`.
- Added `sanitizeRenderedHtml()` (auto-applied to all rendered Markdown/AI outputs) and `validateAiJsonSchema()` in `core.js`.
- Added `chunkTextSemantically()` (480 words, 15% overlap) in `importers.js` and expanded `tests/benchmark_search.py` to a 30-query Golden Evaluation Set.

## [69.0.0] - 2026-12-24 (100-Item Engineering Protocol — Phase 1 Execution: Items 1–30 + 36, 76, 82)
### Scope, Anti-Bloat & Mobile-First UX (Items 1–20)
- Isolated developer diagnostics (`searchBudgetDetails`, `providerRegistryDetails`, `searchBenchmarkDetails`) from `#tab-search` into collapsed `devDiagDetails` in Settings, bringing search results above the fold.
- Removed `.ver-pill` from top header into a clean About footer at bottom of Settings.
- Applied progressive disclosure to themes: 4 curated core themes immediately visible + 16 additional themes inside collapsible drawer; removed raw `.png` filenames from the 20-icon picker.
- Reduced search result card badges from 7 to 3 high-signal primary chips (keeping all 6 separated dimensions inside the expandable provenance drawer).
- Upgraded interactive touch targets (`44–48px`), added instant clear (`×`) buttons to all 5 search inputs, and added live Arabic/BiDi typography preview (`#fontPreviewBox`) with full-width sliders and `−`/`+` steppers.
### Arabic RTL, BiDi & Reading Ergonomics (Items 21–30)
- Added `smartClip()`, `formatArabicDuration()`, and `wrapBiDiHtml()` in `core.js`; fixed Arabic waw spacing (`و IFRS`, `و WACC`, `و IAS`).
- Added one-tap Distraction-Free Zen Reading Mode (`#rdrZenBtn` / `#rdrExitZenBtn`, `62ch` line measure) in `reader-clean.js`.
- Strengthened `--muted` contrast ratios for WCAG 2.2 AA compliance across light and dark modes.
### Academic Integrity, Lifecycle & Security (Items 36, 76, 82)
- Added statistical caveat (panel data, sample size, `p-value`) to Cost Stickiness calculator in `finance-lab.js`.
- Added `visibilitychange` lifecycle auto-save in `app.js` and `reader-clean.js`.
- Enforced strict HTTPS (`usesCleartextTraffic="false"` + `network_security_config.xml` permitting localhost for Ollama) in `build-apk.yml`.

## [68.0.0] - 2026-12-24 (Critical Precision Search, Provenance, Arabic Gate & Benchmark Upgrade)
### Precision Retrieval & Anti-Fabrication Protocol
- Created `www/js/research-protocol.js` (`GoldProtocol`): expanded bilingual query analyzer (`63` concepts + `170` glossary terms), precomputed hybrid inverted+vector index (`buildHybridIndex`), transparent Hybrid Exact + Arabic BM25 + Cosine Vector ranking with `inclusionReasons[]`, calibrated mandatory 6-state Arabic document verification gate, per-field provenance with conflict preservation (`discrepancies[]`), edition/translation-preserving conservative deduplication, and 6 separated evaluation dimensions.
- Upgraded `www/js/academic-engine.js`: integrated 6 evidence-tracked providers (`OpenAlex`, `DOAJ`, `Crossref`, `Open Library`, `Gutendex`, `Wikipedia AR`), live provider connectivity prober (`probeProvider` / `probeAllProviders`), real citation graph discovery (`discoverCitationReferences`), and budget-controlled pausable/resumable incremental search (`executePrecisionSearch`).
- Updated `www/index.html` CSP to allow `doaj.org`, `api.crossref.org`, and `openlibrary.org` and added Strict Arabic-Only gate, budget controls, live Pause/Resume/Stop bar, expandable Provenance & Citation Graph drawer, Provider Evidence panel, and In-App Benchmark.
- Created `tests/benchmark_search.py` (12 Arabic queries across 7 categories + 10 adversarial edge cases comparing V67.0 baseline vs V68.0 with precomputed indexing) and added `PASS 15` to `tests/run_audit.py`.

## [67.0.0] - 2026-12-24 (Next-Generation Visual, Information & Interaction Transformation)
### Visual Identity & Iconography
- Created `www/js/icons-svg.js` (38 cohesive 1.85px stroke SVG icons replacing raw UI emojis across header, navigation, shortcuts, reader, and empty states).
- Crafted 20 upgraded adaptive-safe 512x512 sovereign launcher icons with double filigree medallion rings and matched adaptive backgrounds.
- Added adaptive multi-device shell: crisp single-column floating dock on mobile + right-side RTL executive sidebar rail on desktop/tablet (`>=920px`).
### Information Architecture & Intelligence
- Added Editorial Hero Brief (`buildEditorialBriefHtml`) with interactive circular SVG mastery ring and dynamic Next-Best-Action CTA.
- Added 3 presentation modes for Disciplines (`Grid`, `Compact Index`, `Chronological Timeline`) + clickable Discipline Matrix.
- Added offline Semantic Backlinks (`findRelatedMaterials`) inside the Reader linking related studies and `IAS/IFRS` standards automatically.
- Added Side-by-Side Comparison Matrix (`buildSideBySideComparisonHtml`) inside Library.
- Upgraded Spotlight Command Palette with keyboard `ArrowUp/ArrowDown/Enter` navigation, suggested queries, and categorized results.
### Quality Gate
- Added `PASS 14` in `tests/run_audit.py` + V8 `node --check` + strict YAML indentation verification in `.github/workflows/build-apk.yml`.

## [66.0.0] - 2026-12-24 (Level 4 Final Master Engineering)
### Security & Supply Chain
- Added strict `Content-Security-Policy` meta tag in `www/index.html` and set `allowMixedContent: false` in `capacitor.config.json`.
- Added `sanitizeUrl()` in `core.js` blocking `javascript:`/`data:` URI injection in reader links and footnotes.
- Removed unused native dependencies (`@capacitor/local-notifications`, `@capacitor/haptics`) from `package.json`.
### Reliability, Data Integrity & Observability
- Created `www/js/system-health.js` (`bootMs` telemetry, `error` + `unhandledrejection` ring buffer with automatic secret redaction, data integrity scan, sanitized diagnostic export).
- Hardened `core.js` `put()` with `keyPath` validation, `tx.onabort`, and automatic retry on closed DB.
- Added `isSyncInFlight` idempotency guard on cloud sync, `QuotaExceededError` recovery in `savePrefs()`, lean `STORES.HISTORY` storage, and strict record validation in `vault-backup.js`.
- Hardened `finance-lab.js` against `-100%` discount rates and extreme inputs + added `runSelfTest()`.
### Search & Epistemic Transparency
- Added recent search history chips (`searchHistory`) in offline & online search.
- Added `retrievedAt` timestamps and clear badges distinguishing local offline, cached, live online, and AI-generated content.
- Added `ARCHITECTURE.md`, `RECOVERY_AND_BACKUP.md`, and `CHANGELOG.md`.

## [65.0.0] - Level 3
- Added `vault-backup.js` (`SHA-256` backups, 3 scopes, 6 local checkpoints), `sync-offline.js` (conflict-aware two-way sync), and `intel-dashboard.js` (`SVG` analytics, offline NL commands, smart recs, custom shortcuts).
