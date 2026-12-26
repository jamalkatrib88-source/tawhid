# TESTING STRATEGY — AL-MIZAN V74.0

## Automated Quality Gates (Executed in CI & Pre-Release)
1. **Static & Structural Audit (`tests/run_audit.py` — 21 Layers):**
   - Full JS/GAS lexer syntax & undeclared strict-mode variable scan.
   - HTML tab structure, zero duplicate IDs, 100% DOM reference & button-handler wiring, cross-module API/export integrity.
   - CSS balance, zero `backdrop-filter`, 20 themes, 20 external 512×512 icons, 6 offline Arabic fonts, fixed keystore continuity.
   - Strict CSP (`0` inline scripts, no `'unsafe-inline'` in `script-src`), dead-code gate, YAML block-indent check, and gzipped logic bundle budget (`< 250 KB`).
2. **Unit Test Suite (`tests/test_units.py` — 7 Suites):**
   - Arabic normalization, `smartClip`, human duration formatting, XSS/URL/filename sanitizers, all 7 financial calculators + edge cases, semantic chunking, 7-day Recycle Bin, Fisher-Yates, 15 Mega Engines & anti-cooking firewall, Strict CSP & Unified Key Vault redaction.
3. **Search Precision Benchmark (`tests/benchmark_search.py` — 30-Query Golden Set + 10 Adversarial Traps):**
   - Measures bilingual expansion coverage, `Precision@10`, `Precision@20`, `Recall@20`, 6-state Arabic verification accuracy (`100%`), duplicate consolidation, edition preservation, metadata discrepancy retention, and pure indexed search latency.
4. **GitHub Actions Real V8 & Build Gates (`.github/workflows/build-apk.yml`):**
   - Real V8 syntax check (`node --check www/js/*.js`), `npm audit`, Android Gradle build (`./gradlew assembleDebug`), and mathematical `apksigner` SHA-256 signature verification (`EXPECTED_SHA256`).

## Environment Limitations (Not Verified Locally)
- No local Android Emulator, Chromium/Playwright runtime, or live internet egress in sandbox; live provider HTTP status (`Serper`, `Internet Archive`, `OpenAlex`, `Google Books`) and on-device touch ergonomics are verified on Android post-install.
