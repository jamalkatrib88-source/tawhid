# TECHNICAL DEBT REGISTRY — AL-MIZAN V83.0

## Closed in V83.0 (Phase 2)
- **PDF Canvas RAM Cleanup (`#7`):** Clears `<canvas>` and destroys `pdfDoc` on reader close/toggle/open.
- **Progressive Native Filesystem Adapter (`#5`):** Transparent `@capacitor/filesystem` bridge with IndexedDB fallback.
- **Persistent Queue & Wi-Fi Guard (`#41`, `#42`):** Defers cellular downloads cleanly and resumes pending/failed jobs.
- **Delta Sync Engine (`#81`):** Per-record change fingerprinting skipping redundant cloud pushes while preserving GAS compatibility.
- **Detailed Storage Space Manager (`#96`):** Per-store MB breakdown and safe binary freeing without losing text/notes.

## Next Planned Phases (Phases 3–4)
1. **Phase 3 (`V84`):** Multi-Tags (`#22`), Smart Collections (`#23`), Book Series (`#24`), `FSRS` spaced repetition (`#71`), Custom Translation Glossary (`#52`), and Audio Reading Queue (`#62`).
2. **Phase 4 (`V85`):** Android `Share Intent` (`#93`), `BibTeX/RIS` export (`#85`), `BiometricPrompt` (`#94`), `OAuth 2.0 PKCE` (`#83`), and Offline Arabic `OCR` (`#99`).
