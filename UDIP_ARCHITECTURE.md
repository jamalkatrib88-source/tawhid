# Universal Document Intelligence Platform (AL-MIZAN V76.2)

- **Acquisition & Integrity (`binary-downloader.js`):** Streaming binary download, `HTTP Range` resume, `Exponential Backoff`, `SSRF` guard, `MIME` & Magic Bytes check (`%PDF-`, `PK..`, `OLE2`), HTML-as-PDF rejection, `SHA-256` deduplication, integrity score, and download queue manager.
- **15-Engine Parallel Discovery (`mega-search-engines.js`, `google-search-engine.js`, `academic-engine.js`, `research-protocol.js`):** Access-state separation (`original_binary_pdf`, `viewer_or_html_page`, `login_or_subscription`), anti-noise firewall, and provenance preservation.
- **Smart Library, Lab, QR & Gmail (`accounting-university.js`):** 18 accounting categories, double-entry ledger + closing entries + trial balance + statements, 3 learning paths, safe `QR` validation & SVG card preview, and `Gmail OAuth 2.0` (`gmail.readonly`) metadata/attachment search.
- **Verification Scope:** Static audit (`tests/run_audit.py`), unit suite (`tests/test_units.py`), and `ZIP CRC` pass in sandbox; live `Gradle APK`, `node --check`, and on-device `OCR`/Gmail OAuth tests run in CI or on device.
