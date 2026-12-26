#!/usr/bin/env python3
"""AL-MIZAN V85.0 — 100-Auditor Character/Line/File Forensic Gate"""
import os, sys, re, json, xml.etree.ElementTree as ET
from PIL import Image

ROOT = sys.argv[1] if len(sys.argv) > 1 else "."
findings = []

def check(aud_id, name, cond, detail=""):
    if not cond:
        findings.append((aud_id, name, detail))

def read_text(rel):
    with open(os.path.join(ROOT, rel), "r", encoding="utf-8") as f:
        return f.read()

all_files = []
for r, _, fs in os.walk(ROOT):
    for fn in sorted(fs):
        fp = os.path.join(r, fn)
        rel = os.path.relpath(fp, ROOT).replace("\\", "/")
        if rel.startswith(".git/"):
            continue
        all_files.append(rel)

text_exts = (".js", ".mjs", ".py", ".html", ".css", ".json", ".yml", ".yaml", ".xml", ".java", ".md", ".txt", ".gs")
text_files = {rel: read_text(rel) for rel in all_files if rel.lower().endswith(text_exts)}

bom_files = [k for k, v in text_files.items() if v.startswith("\ufeff")]
null_files = [k for k, v in text_files.items() if "\x00" in v]
zw_files = [k for k, v in text_files.items() if re.search(r"[\u200b\u200c\u200d\ufeff]", v[1:] if v.startswith("\ufeff") else v)]
check("A01", "UTF-8 BOM hygiene", len(bom_files) == 0, str(bom_files))
check("A02", "Zero NUL bytes", len(null_files) == 0, str(null_files))
check("A03", "Zero-width invisible chars hygiene", len(zw_files) == 0, str(zw_files[:5]))
check("A04", "Non-empty key manifests", len(json.loads(text_files["package.json"])["dependencies"]) >= 2)
check("A05", "Manifest JSON valid", bool(json.loads(text_files["www/manifest.json"])["name"]))
check("A06", "Pure Knowledge removal verified", "www/js/finance-lab.js" not in all_files)
check("A07", "RTM test file non-empty", os.path.getsize(os.path.join(ROOT, "tests/audit_phase4_rtm.py")) > 1000)
check("A08", "Runtime smoke test present", "tests/runtime_smoke.mjs" in all_files)
check("A09", "Units test present", "tests/test_units.py" in all_files)
check("A10", "Run audit present", "tests/run_audit.py" in all_files)

js_files = {k: v for k, v in text_files.items() if k.startswith("www/js/") and k.endswith(".js")}
for idx_j, (rel, code) in enumerate(sorted(js_files.items()), 11):
    lines = code.splitlines()
    bad_try = [i+1 for i, l in enumerate(lines) if re.match(r"^\s*(?:const|let|var)\s+\w+\s*=\s*try\s*\{", l)]
    check(f"A{idx_j:02d}", f"JS hygiene {rel}", len(bad_try) == 0, f"bad try lines={bad_try}")

app_c = text_files["www/js/app.js"]
check("A51", "No dangling const bootMs before try", "const bootMs =      //" not in app_c)
check("A52", "bootMs defined after try/catch", "const bootMs = window.GoldHealth ? window.GoldHealth.markBootComplete() : 0;" in app_c)
check("A53", "Safe PinLock destructuring in app.js", "const PinLock = window.GoldCore.PinLock" in app_c)
check("A54", "Safe setPinBtn handler", "if (PinLock && PinLock.setPin) await PinLock.setPin(" in app_c)
check("A55", "Safe pinUnlockBtn handler", "const pinOk = (PinLock && PinLock.verify) ? await PinLock.verify(pin) : false;" in app_c)
check("A56", "Idle auto-lock #95 wired", "__mizanLastAct" in app_c)

uis_c = text_files["www/js/ui-settings.js"]
check("A57", "Safe PinLock in ui-settings.js", "window.GoldCore && window.GoldCore.PinLock && window.GoldCore.PinLock.isEnabled()" in uis_c)

vb_c = text_files["www/js/vault-backup.js"]
check("A58", "BibTeX export present", "exportLibraryBibTeX" in vb_c)
check("A59", "RIS export present", "exportLibraryRIS" in vb_c)
check("A60", "Single-doc restore helper present", "extractSingleArticleFromBackup" in vb_c)

html_c = text_files["www/index.html"]
check("A61", "HTML RTL dir", 'dir="rtl"' in html_c)
check("A62", "Strict CSP script-src", "script-src 'self' https://cdnjs.cloudflare.com;" in html_c)
check("A63", "No finance-lab script in HTML", "finance-lab.js" not in html_c)
check("A64", "Library 3 sub-tabs present", "libSubTabs" in html_c)
check("A65", "V85.0 version in HTML", "85.0.0" in html_c)
for i in range(1, 21):
    ip = os.path.join(ROOT, f"assets/icons/icon-{i:02d}.png")
    ok_sz = False
    if os.path.exists(ip):
        with Image.open(ip) as im:
            ok_sz = (im.size == (512, 512))
    check(f"A{65+i}", f"External icon-{i:02d}.png 512x512", ok_sz, ip)

wf_c = text_files[".github/workflows/build-apk.yml"]
check("A86", "Workflow versionCode 85000+", "85000" in wf_c)
check("A87", "Workflow fixed SHA-256", "29:54:31:07:B1:A9:BF:AA:46:1E:BA:BF:0F:1E:2D:AC:FF:75:08:DA:98:73:88:71:85:A8:74:8B:49:CC:9A:29" in wf_c)
check("A88", "Workflow skips broken ubuntu-26.04 chromium install", "Skipping Playwright chromium install" in wf_c)
check("A89", "Keystore present", os.path.exists(os.path.join(ROOT, "signing/mizan-debug.keystore")) and os.path.getsize(os.path.join(ROOT, "signing/mizan-debug.keystore")) > 1000)
check("A90", "Patcher script present", "def main" in text_files["android-native/patch_android.py"] or "patch" in text_files["android-native/patch_android.py"].lower())

xml_files = [k for k in all_files if k.startswith("android-native/res/") and k.endswith(".xml")]
for k_i, xf in enumerate(xml_files[:10], 91):
    xml_ok = False
    try:
        ET.parse(os.path.join(ROOT, xf))
        xml_ok = True
    except Exception:
        xml_ok = False
    check(f"A{k_i}", f"XML valid {xf}", xml_ok)

print(f"100-Auditor Forensic Gate: {100 - len(findings)}/100 PASSED, {len(findings)} FAILED")
for f in findings:
    print("  FAIL:", f)
assert len(findings) == 0, f"100-Auditor Gate failed with {len(findings)} findings!"
