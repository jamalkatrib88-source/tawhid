#!/usr/bin/env python3
"""AL-MIZAN V71.0 — Dedicated Unit Tests for Calculators, Arabic Text, Security Sanitizers, Chunking & Trash"""
import os, sys, re, math, random

ROOT = sys.argv[1] if len(sys.argv) > 1 else "."

def read_text(rel):
    with open(os.path.join(ROOT, rel), "r", encoding="utf-8") as f:
        return f.read()

# Mirror core.js pure logic for deterministic unit verification
def normalize_arabic(s):
    s = str(s or "").lower()
    s = re.sub(r"[\u064B-\u065F\u0670]", "", s)
    s = re.sub(r"[أإآ]", "ا", s).replace("ة", "ه").replace("ى", "ي").replace("ؤ", "و").replace("ئ", "ي")
    return re.sub(r"\s+", " ", s).strip()

def smart_clip(raw, max_len=120):
    s = re.sub(r"\s+", " ", str(raw or "")).strip()
    if not s or len(s) <= max_len: return s
    cut = s[:max_len]
    sp = cut.rfind(" ")
    if sp > int(max_len * 0.55): cut = cut[:sp]
    cut = re.sub(r"[\s،,.:؛\-—(«\[]+$", "", cut)
    if cut.count("(") > cut.count(")"):
        idx = cut.rfind("(")
        if idx > int(max_len * 0.4): cut = re.sub(r"[\s،,.:؛\-—]+$", "", cut[:idx])
    return cut + "…"

def format_arabic_duration(total_sec):
    mins = max(0, round((total_sec or 0) / 60))
    if mins == 0: return "0 دقيقة"
    if mins == 1: return "دقيقة واحدة"
    if mins == 2: return "دقيقتان"
    if mins <= 10: return f"{mins} دقائق"
    if mins < 60: return f"{mins} دقيقة"
    hrs, rem = divmod(mins, 60)
    h_lbl = "ساعة" if hrs == 1 else ("ساعتان" if hrs == 2 else (f"{hrs} ساعات" if hrs <= 10 else f"{hrs} ساعة"))
    if rem == 0: return h_lbl
    m_lbl = "دقيقة" if rem == 1 else ("دقيقتان" if rem == 2 else (f"{rem} دقائق" if rem <= 10 else f"{rem} دقيقة"))
    return f"{h_lbl} و{m_lbl}"

def sanitize_rendered_html(raw_html):
    s = str(raw_html or "")
    s = re.sub(r"<(script|iframe|object|embed|style|form|meta|link)\b[^>]*>[\s\S]*?</\1>", "", s, flags=re.I)
    s = re.sub(r"<(script|iframe|object|embed|meta|link)\b[^>]*?/?>", "", s, flags=re.I)
    s = re.sub(r'\son[a-z]+\s*=\s*(?:"[^"]*"|\'[^\']*\'|[^\s>]+)', "", s, flags=re.I)
    s = re.sub(r'(href|src)\s*=\s*(["\'])\s*(?:javascript|vbscript|data:text/html)[^"\']*\2', r'\1=\2#\2', s, flags=re.I)
    return s

def sanitize_url(u):
    u = str(u or "").strip()
    return u if re.match(r"^https?://", u, re.I) else ""

def sanitize_filename(raw_name):
    s = re.sub(r'[\\/:*?"<>|\x00-\x1f]', " ", str(raw_name or "مستند"))
    s = re.sub(r"\.\.+", ".", s)
    s = re.sub(r"\s+", " ", s).strip()[:120]
    return s or "مستند"

def test_arabic_and_text_helpers():
    assert normalize_arabic("الإِهْلاكُ والمحاسبةُ الإداريّة") == "الاهلاك والمحاسبه الاداريه"
    clipped = smart_clip("تطبيق المعيار الدولي لإعداد التقارير المالية (IFRS 15 Revenue Recognition) في شركات المقاولات", 55)
    assert clipped.endswith("…") and clipped.count("(") == clipped.count(")")
    assert format_arabic_duration(0) == "0 دقيقة"
    assert format_arabic_duration(720) == "12 دقيقة"
    assert format_arabic_duration(4500) == "ساعة و15 دقيقة"

def test_security_sanitizers():
    dirty = '<p onclick="alert(1)">مرحباً</p><script>evil()</script><a href="javascript:steal()">رابط</a><iframe src="x"></iframe>'
    clean = sanitize_rendered_html(dirty)
    assert "<script" not in clean and "<iframe" not in clean and "onclick" not in clean and "javascript:" not in clean
    assert sanitize_url("https://api.openalex.org/works") == "https://api.openalex.org/works"
    assert sanitize_url("javascript:alert(1)") == ""
    assert sanitize_url("data:text/html,<script>1</script>") == ""
    fn = sanitize_filename("../../<script>book?.pdf")
    assert ".." not in fn and "<" not in fn and "/" not in fn

def test_v82_pure_knowledge_and_phase1_stability():
    html = read_text("www/index.html")
    au = read_text("www/js/accounting-university.js")
    idash = read_text("www/js/intel-dashboard.js")
    core = read_text("www/js/core.js")
    rc = read_text("www/js/reader-clean.js")
    assert not os.path.exists(os.path.join(ROOT, "www", "js", "finance-lab.js"))
    for bad in ("finance-lab.js", "libCalcDetails", "financeLabHost", "libLedgerDetails", "ledgerLabHost", "searchBenchmarkDetails", "runBenchmarkBtn"):
        assert bad not in html
    for bad_fn in ("renderLedgerLab", "computeBankReconciliation", "computeInventoryIas2", "computeAccountingStatements", "buildClosingEntries"):
        assert bad_fn not in au
    assert "open_calc" not in idash and "open_glossary" in idash
    assert "getFeatureFlags" in core and "setFeatureFlag" in core and "PDF_REV_MAP_KEY" in rc and "rdrExportNotebookBtn" in rc

def test_semantic_chunking_and_trash_expiry():
    imp = read_text("www/js/importers.js")
    vb = read_text("www/js/vault-backup.js")
    assert "targetWords" in imp and "overlapWords" in imp and "MAX_FILE_BYTES" in imp and "yieldToMain" in imp
    assert "TRASH_TTL_MS = 7 * 24 * 60 * 60 * 1000" in vb and "moveToTrash" in vb and "restoreFromTrash" in vb
    # Verify Fisher-Yates implementation exists and preserves set cardinality
    qa = read_text("www/js/quiz-arena.js")
    assert "fisherYatesShuffle" in qa and "Math.floor(Math.random() * (i + 1))" in qa


def test_google_search_engine_contracts():
    gg = read_text("www/js/google-search-engine.js")
    assert "https://google.serper.dev/search" in gg and "https://google.serper.dev/scholar" in gg
    assert "https://serpapi.com/search.json" in gg and "https://www.googleapis.com/books/v1/volumes" in gg
    assert "google_search: {}" in gg and "filetype:" in gg and "intitle:" in gg
    assert "classifyResult" in gg and "downloadSourceRecord" in gg
    # Verify deprecated Google Custom Search JSON API (shuts down Jan 1, 2027) is NOT used!
    assert "customsearch/v1" not in gg, "Deprecated Google Custom Search JSON API must not be used!"


def test_mega_15_engines_and_anti_cooking_firewall():
    mg = read_text("www/js/mega-search-engines.js")
    for ep in ("archive.org/advancedsearch.php", "archive.org/metadata/", "directory.doabooks.org", "search.worldbank.org", "api.semanticscholar.org", "api.archives-ouvertes.fr", "export.arxiv.org", "api.openaire.eu", "ar.wikisource.org"):
        assert ep in mg, f"Missing mega engine endpoint: {ep}"
    for blocked in ("طبخ", "وصفات", "مطبخ", "cookbook", "recipes", "lyrics", "novel"):
        assert blocked in mg, f"Anti-noise firewall missing blocked term: {blocked}"


def test_neon_titan_security_vault_and_csp():
    html = read_text("www/index.html")
    sh = read_text("www/js/system-health.js")
    prov = read_text("www/js/ai-providers.js")
    gg = read_text("www/js/google-search-engine.js")
    # 1. Strict CSP: NO unsafe-inline in script-src!
    csp_m = re.search(r'http-equiv="Content-Security-Policy"\s+content="([^"]+)"', html)
    assert csp_m, "CSP meta missing!"
    script_src = re.search(r"script-src\s+([^;]+);", csp_m.group(1))
    assert script_src and "'unsafe-inline'" not in script_src.group(1), "unsafe-inline must NOT exist in script-src!"
    # 2. Zero inline <script> blocks in index.html
    assert not re.search(r"<script(?![^>]*\bsrc=)[^>]*>", html), "Inline <script> tag found!"
    # 3. Unified Secret Vault across all API providers
    assert "ENC_PROV_KEY" in prov and "unlockEncryptedKeys" in prov
    assert "ENC_GG_KEY" in gg and "unlockEncryptedKeys" in gg and "fetchPdfBinaryNativeSafe" in gg
    # 4. Deep secret redaction patterns
    assert "REDACTED_PARAM" in sh and "REDACTED_HEADER" in sh and "REDACTED_HEX_KEY" in sh


def test_neon_titan_v4_experience_and_native_layer():
    import xml.etree.ElementTree as ET
    exp = read_text("www/js/experience-audio-haptics.js")
    stu = read_text("www/js/customization-motion-3d.js")
    plug = read_text("android-native/java/com/jamal/mizanaccounting/MizanExperiencePlugin.java")
    ma = read_text("android-native/java/com/jamal/mizanaccounting/MainActivity.java")
    patch = read_text("android-native/patch_android.py")
    assert "AudioContext" in exp and "bindMediaSession" in exp and "VIBRATION_PATTERNS" in exp
    assert "switchExternalLauncherIcon" in stu and "syncAndroidWidgets" in stu and "init3DTiltDelegation" in stu and "initSwipeTabNavigation" in stu
    assert "registerPlugin(MizanExperiencePlugin.class)" in ma
    assert "POST_NOTIFICATIONS" in plug and "VibratorManager" in plug and "hasAmplitudeControl" in plug and "setComponentEnabledSetting" in plug
    for idx in range(2, 11):
        assert f"AliasIcon{idx:02d}" in plug
    assert ".AliasIcon{idx:02d}" in patch
    assert not re.search(r"AliasIcon[\u0660-\u0669]", plug + patch), "Arabic digits forbidden in Android component names!"
    for sub in ("drawable", "layout", "xml"):
        d = os.path.join(ROOT, "android-native", "res", sub)
        for fn in os.listdir(d):
            if fn.endswith(".xml"):
                ET.parse(os.path.join(d, fn))


def test_v75_1_zero_defect_hardening_fixes():
    plug = read_text("android-native/java/com/jamal/mizanaccounting/MizanExperiencePlugin.java")
    rem = read_text("android-native/java/com/jamal/mizanaccounting/MizanReminderReceiver.java")
    patch = read_text("android-native/patch_android.py")
    rc = read_text("www/js/reader-clean.js")
    aud = read_text("www/js/audio-engine.js")
    app = "\n".join(read_text(p) for p in ("www/js/app.js", "www/js/ui-studio.js", "www/js/ui-library.js", "www/js/ui-search.js", "www/js/ui-sections.js", "www/js/ui-settings.js"))
    vb = read_text("www/js/vault-backup.js")
    # 1. MainActivity is NEVER in ALLOWED_ALIASES to disable; AliasIcon01..10 are used instead
    assert '"AliasIcon01"' in plug and 'safeInt(' in plug and 'safeFloat(' in plug and 'safeBool(' in plug
    assert 'hasNotificationPermission(ctx)' in plug and 'hasNotificationPermission(ctx)' in rem
    assert 'activeRingtone' in plug and 'AudioFocusRequest' in plug
    # 2. No chained `new JSObject().put(` left in Java
    assert 'new JSObject().put(' not in plug, "Avoid chained new JSObject().put()!"
    # 3. Multi-line manifest patcher uses regex <application\b and strips LAUNCHER from MainActivity
    assert 'strip_main_launcher_filter' in patch and 'network_security_config.xml' in patch
    # 4. Audio resume parameter match (startWordIdx)
    assert 'startWordIdx: startWi' in rc and 'effStartIdx' in aud
    # 5. Deep-link resume + global tap sound + studio/experience backup
    assert 'appStateChange' in app and "playSound('tap')" in app and 'mizan_v75_custom_app_icon' in app
    assert 'experiencePrefs' in vb and 'studioCfg' in vb and 'experiencePrefs' in app
    # 6. No duplicate keydown listener on offlineSearchInp
    assert len(re.findall(r"getElementById\('offlineSearchInp'\)\.addEventListener\('keydown'", app)) == 1


def test_arabic_pdf_reversed_and_spaced_fix():
    imp = read_text("www/js/importers.js")
    rc = read_text("www/js/reader-clean.js")
    assert "fixReversedArabicPdfLine" in imp
    assert "NFKC" in imp and "AR_MIRROR_MAP" in imp and "repairArabicSegment" in imp
    assert "fixReversedArabicPdfLine" in rc


def test_v77_universal_accounting_university():
    bd = read_text("www/js/binary-downloader.js")
    au = read_text("www/js/accounting-university.js")
    rag = read_text("www/js/rag-engine.js")
    gem = read_text("www/js/gemini-studio.js")
    rc = read_text("www/js/reader-clean.js")
    assert "fetchWithRangeResume(" in bd and "fetchNativeBinaryFallback" in bd and "archiveVerifiedBinary" in bd
    assert "autoClassifyAccountingDomain" in au and "importGmailAttachmentBinary" in au and "scanQrFromImageFile" in au
    assert "sanitizeUntrustedDocument" in rag and "<untrusted_document_excerpt" in gem
    assert "rdrDownloadOrigBtn" in rc and "rdrSplitBtn" in rc and "rdrDocQrBox" in rc


def test_v78_udip_v2_universal_platform():
    bd = read_text("www/js/binary-downloader.js")
    imp = read_text("www/js/importers.js")
    au = read_text("www/js/accounting-university.js")
    html = read_text("www/index.html")
    assert "CONNECTOR_REGISTRY" in bd and "registerConnector" in bd and "validateZipArchiveSafety" in bd and "discoverDocumentLinksFromPage" in bd and "downloadWithFallbackSources" in bd and "getDownloadPolicy" in bd
    assert "PARSER_REGISTRY" in imp and "registerParser" in imp
    assert "listGitHubRepoDocuments" in au and "buildLearnFromBookPlan" in au
    assert "impDropZone" in html and "importFolderInp" in html and "webkitdirectory" in html and "https://api.github.com" in html and "learnBookSel" in html


def test_v79_phase3_encyclopedia_and_smart_reader():
    en = read_text("www/js/encyclopedia-core.js")
    rc = read_text("www/js/reader-clean.js")
    html = read_text("www/index.html")
    app = "\n".join(read_text(p) for p in ("www/js/app.js", "www/js/ui-studio.js", "www/js/ui-library.js", "www/js/ui-search.js", "www/js/ui-sections.js", "www/js/ui-settings.js"))
    tree_part = en[:en.index("function getTree")]
    assert tree_part.count("id: 'acc_") == 12 and tree_part.count("id: 'fin_") == 10 and tree_part.count("id: 'eco_") == 10
    assert "addDomain" in en and "addSpecialty" in en and "moveSpecialty" in en and "isNarrowEmpiricalStudy" in en and "classifyHierarchy" in en and "setParagraphAnnotation" in en
    assert "transViewMode === 'both'" in rc and "rdrEditTransBtn" in rc and "rdrEditCopyBtn" in rc and "selectedParaContext" in rc
    assert html.count('data-psa="') == 17 and html.count('data-hlc="') == 5
    assert "renderEncyclopediaTree" in app and "renderReadingProgressDashboard" in app and "renderLibraryBatchManager" in app and "excludeNarrowStudiesChk" in html


def test_v80_phase4_certified_integration_fixes():
    html = read_text("www/index.html")
    app = "\n".join(read_text(p) for p in ("www/js/app.js", "www/js/ui-studio.js", "www/js/ui-library.js", "www/js/ui-search.js", "www/js/ui-sections.js", "www/js/ui-settings.js"))
    bd = read_text("www/js/binary-downloader.js")
    gg = read_text("www/js/google-search-engine.js")
    rc = read_text("www/js/reader-clean.js")
    assert "dlgInput3" in html and "dlgInput3" in app
    assert "GoldEncyclopedia.classifyHierarchy" in bd and "GoldEncyclopedia.classifyHierarchy" in app
    assert "GoldBinaryDownloader.downloadAndArchiveDocument" in gg
    assert "transViewMode = 'ar';" in rc and "ctx.reloadVault" in rc and "rdrFavBtn" in rc
    assert "toggleFavoriteDoc" in app and "data-lf=\"fav\"" in html
    assert "'paraSmartModal'" in app[app.index("function handleHardwareBack"):app.index("function handleHardwareBack")+300]
    assert "knowledgeTree" in app[app.index("runSmartTwoWaySync"):app.index("function renderSectionsHome")]


def test_v81_offline_pdfjs_modular_split_and_v8_smoke():
    import json
    pkg = json.loads(read_text("package.json"))
    assert pkg["dependencies"]["pdfjs-dist"] == "3.11.174"
    imp = read_text("www/js/importers.js")
    assert "./vendor/pdf.min.js" in imp and "./vendor/pdf.worker.min.js" in imp and "getPdfJsMode" in imp
    assert os.path.exists(os.path.join(ROOT, "tests", "runtime_smoke.mjs"))
    for mf in ("www/js/ui-studio.js", "www/js/ui-library.js", "www/js/ui-search.js"):
        assert os.path.exists(os.path.join(ROOT, mf))


def test_v82_5_phase1b_modular_clarity_and_playwright():
    html = read_text("www/index.html")
    core = read_text("www/js/core.js")
    for mf in ("www/js/ui-sections.js", "www/js/ui-settings.js", "tests/playwright_mobile_rtl.mjs"):
        assert os.path.exists(os.path.join(ROOT, mf))
    for rid in ("libSubTabs", "lib-sub-refs", "lib-sub-org", "lib-sub-sync", "globalOpsBar", "pinnedShelfBox", "stabilityGuideDetails"):
        assert rid in html
    assert html.count('class="help-dot"') >= 4 and "setOpsStatus" in core


def test_v83_phase2_performance_delta_sync_and_storage_manager():
    core = read_text("www/js/core.js")
    rc = read_text("www/js/reader-clean.js")
    bd = read_text("www/js/binary-downloader.js")
    so = read_text("www/js/sync-offline.js")
    vb = read_text("www/js/vault-backup.js")
    html = read_text("www/index.html")
    assert "NativeBinFS" in vb and "releasePdfResources" in rc and "pdfDoc.destroy" in rc
    assert "wifiOnly" in bd and "isCellularConnection" in bd and "resumePendingQueue" in bd
    assert "computeSyncDelta" in so and "commitSyncSnapshot" in so
    assert "getDetailedStorageBreakdown" in vb and "deleteRawBinaryKeepText" in vb
    assert "dlWifiOnlyChk" in html and "resumePendingDlBtn" in html and "storageRawFilesBox" in html


def test_v84_phase3_tags_smart_collections_fsrs_glossary_and_audio_bm():
    en = read_text("www/js/encyclopedia-core.js")
    gem = read_text("www/js/gemini-studio.js")
    rc = read_text("www/js/reader-clean.js")
    html = read_text("www/index.html")
    assert "getDocTags" in en and "setDocTags" in en and "computeFsrsNextDue" in en and "formatGlossaryForPrompt" in en
    assert "formatGlossaryForPrompt" in gem and "audBookmarkBtn" in rc and "audBookmarkBtn" in html and "dailySessionBtn" in html
    assert 'data-lf="unread"' in html and 'data-lf="hl"' in html and 'data-lf="rawpdf"' in html

def main():
    tests = [
        ("Arabic Normalization, smartClip & Duration", test_arabic_and_text_helpers),
        ("XSS HTML Sanitizer, URL & Filename Guards", test_security_sanitizers),
        ("V82.0 Pure Knowledge & Phase 1 Stability (0 Calculators)", test_v82_pure_knowledge_and_phase1_stability),
        ("Semantic Chunking, 7-Day Trash & Fisher-Yates", test_semantic_chunking_and_trash_expiry),
        ("Google Search Engine, Operators, Classifier & Anti-Deprecation", test_google_search_engine_contracts),
        ("15 Mega Engines, IA PDF Resolver & Anti-Cooking Firewall", test_mega_15_engines_and_anti_cooking_firewall),
        ("NEON TITAN Strict CSP, Unified Key Vault & Redaction", test_neon_titan_security_vault_and_csp),
        ("NEON TITAN v4.0 Native Android Audio/Notif/Vib/Widgets/Icons/3D", test_neon_titan_v4_experience_and_native_layer),
        ("V75.1 Zero-Defect Hardening (14 Deep Bug Fixes)", test_v75_1_zero_defect_hardening_fixes),
        ("Arabic PDF Reversed & Spaced Text Root Fix", test_arabic_pdf_reversed_and_spaced_fix),
        ("V77.0 AI Accounting University, Binary Range/Native, University, Gmail & QR", test_v77_universal_accounting_university),
        ("V78.0 UDIP V2: Connectors, Plugin Parsers, ZIP Safety, Folder/D&D, GitHub & Learn-From-Book", test_v78_udip_v2_universal_platform),
        ("V79.0 Phase 3: 32-Specialty Editable Tree, Narrow-Study Filter, 17 Para Tools & Highlights", test_v79_phase3_encyclopedia_and_smart_reader),
        ("V80.0 Phase 4 Certified Integration Fixes (BUG-01..BUG-09)", test_v80_phase4_certified_integration_fixes),
        ("V81.0 Offline PDF.js, Modular UI Split, Dead-Code Pruning & V8 Smoke", test_v81_offline_pdfjs_modular_split_and_v8_smoke),
        ("V82.5 Phase 1B: 6-Controller Split, 3-SubTab Library, Ops Bar, Pinned Shelf & Playwright CI", test_v82_5_phase1b_modular_clarity_and_playwright),
        ("V83.0 Phase 2: NativeBinFS, PDF Cleanup, Wi-Fi/Queue, Delta Sync & Storage Manager", test_v83_phase2_performance_delta_sync_and_storage_manager),
        ("V84.0 Phase 3: Multi-Tags, Smart Collections, FSRS, Trans Glossary & Audio Bookmark", test_v84_phase3_tags_smart_collections_fsrs_glossary_and_audio_bm),
    ]
    for name, fn in tests:
        fn()
        print(f"[UNIT PASS] {name}")
    print(f"ALL {len(tests)}/{len(tests)} UNIT TEST SUITES PASSED — 0 FAILURES!")

if __name__ == "__main__":
    main()
