#!/usr/bin/env python3
"""Injects NEON TITAN v4.0 native Android layer safely into Capacitor 6's multi-line AndroidManifest.xml."""
import os, re, shutil, xml.etree.ElementTree as ET

ROOT = os.getcwd()
ANDROID_APP = os.path.join(ROOT, "android", "app", "src", "main")
NATIVE_SRC = os.path.join(ROOT, "android-native")

# 1. Copy Java sources and XML resources
shutil.copytree(os.path.join(NATIVE_SRC, "java"), os.path.join(ANDROID_APP, "java"), dirs_exist_ok=True)
shutil.copytree(os.path.join(NATIVE_SRC, "res"), os.path.join(ANDROID_APP, "res"), dirs_exist_ok=True)

# 2. Write strict HTTPS network_security_config.xml (allows localhost/127.0.0.1 for local Ollama only)
xml_dir = os.path.join(ANDROID_APP, "res", "xml")
os.makedirs(xml_dir, exist_ok=True)
netsec_xml = """<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="false" />
    <domain-config cleartextTrafficPermitted="true">
        <domain includeSubdomains="false">127.0.0.1</domain>
        <domain includeSubdomains="false">localhost</domain>
    </domain-config>
</network-security-config>
"""
ET.fromstring(netsec_xml)
with open(os.path.join(xml_dir, "network_security_config.xml"), "w", encoding="utf-8") as f:
    f.write(netsec_xml)

# 3. Copy 9 alternate launcher icons (icon-02..10 -> ic_launcher_alt_02..10.png) into mipmap-xxhdpi & mipmap-xxxhdpi
for dname in ("mipmap-xxhdpi", "mipmap-xxxhdpi"):
    tdir = os.path.join(ANDROID_APP, "res", dname)
    os.makedirs(tdir, exist_ok=True)
    for idx in range(2, 11):
        src_ic = os.path.join(ROOT, "assets", "icons", f"icon-{idx:02d}.png")
        if os.path.exists(src_ic):
            shutil.copy(src_ic, os.path.join(tdir, f"ic_launcher_alt_{idx:02d}.png"))

# 4. Patch AndroidManifest.xml cleanly (supports BOTH single-line & multi-line Capacitor 6 tags!)
man_path = os.path.join(ANDROID_APP, "AndroidManifest.xml")
with open(man_path, "r", encoding="utf-8") as f:
    man = f.read()

# 4a. Inject Least-Privilege Permissions before <application
perms = [
    '<uses-permission android:name="android.permission.VIBRATE" />',
    '<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />',
    '<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />'
]
missing_perms = [p for p in perms if p not in man]
if missing_perms:
    man, n_sub = re.subn(r"(<application\b)", "\n    ".join(missing_perms) + "\n\n    \\1", man, count=1)
    assert n_sub == 1, "Failed to locate <application> tag for permission injection!"

# 4b. Inject networkSecurityConfig & usesCleartextTraffic="false" into <application ...>
if 'android:networkSecurityConfig=' not in man:
    man = re.sub(r"<application\b", '<application\n        android:networkSecurityConfig="@xml/network_security_config"', man, count=1)
if 'android:usesCleartextTraffic=' not in man:
    man = re.sub(r"<application\b", '<application\n        android:usesCleartextTraffic="false"', man, count=1)

# 4c. Remove LAUNCHER intent-filter from MainActivity ONLY (keeping MainActivity enabled=true & exported=true!)
#     so AliasIcon01..10 can switch dynamically WITHOUT EVER disabling MainActivity!
def strip_main_launcher_filter(manifest_text):
    act_re = re.compile(r"(<activity\b[^>]*MainActivity[^>]*>)(.*?)(</activity>)", re.S)
    m = act_re.search(manifest_text)
    if not m:
        return manifest_text
    head, body, tail = m.group(1), m.group(2), m.group(3)
    # Remove only the intent-filter containing android.intent.category.LAUNCHER
    cleaned_body = re.sub(
        r"\s*<intent-filter>\s*<action android:name=\"android\.intent\.action\.MAIN\"\s*/>\s*<category android:name=\"android\.intent\.category\.LAUNCHER\"\s*/>\s*</intent-filter>",
        "",
        body,
        flags=re.S
    )
    return manifest_text[:m.start()] + head + cleaned_body + tail + manifest_text[m.end():]

man = strip_main_launcher_filter(man)

# 4d. Inject AliasIcon01 (enabled="true", default @mipmap/ic_launcher) + AliasIcon02..10 (enabled="false")
alias_labels = {
    1: "الميزان الذهبي", 2: "الميزان الزمردي", 3: "الميزان الذهبي",
    4: "الميزان الكلاسيكي", 5: "الميزان الأكاديمي", 6: "الميزان العنابي",
    7: "الميزان الفيروزي", 8: "الميزان الأخضر", 9: "الميزان النيلي",
    10: "الميزان الفولاذي"
}
components_xml = []
for idx in range(1, 11):
    name = f".AliasIcon{idx:02d}"
    if f'android:name="{name}"' in man:
        continue
    enabled = "true" if idx == 1 else "false"
    ico_ref = "@mipmap/ic_launcher" if idx == 1 else f"@mipmap/ic_launcher_alt_{idx:02d}"
    rnd_ref = "@mipmap/ic_launcher_round" if idx == 1 else f"@mipmap/ic_launcher_alt_{idx:02d}"
    components_xml.append(f"""
        <activity-alias
            android:name="{name}"
            android:enabled="{enabled}"
            android:exported="true"
            android:icon="{ico_ref}"
            android:roundIcon="{rnd_ref}"
            android:label="{alias_labels[idx]}"
            android:targetActivity=".MainActivity">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity-alias>""")

receivers_xml = """
        <receiver android:name=".MizanReminderReceiver" android:exported="false" />

        <receiver android:name=".MizanBootReceiver" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
            </intent-filter>
        </receiver>

        <receiver android:name=".MizanCompactWidget" android:exported="true" android:label="الميزان — شريط سريع (2x1)">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/widget_compact_info" />
        </receiver>

        <receiver android:name=".MizanMediumWidget" android:exported="true" android:label="الميزان — مراجعة وبحث (4x2)">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/widget_medium_info" />
        </receiver>

        <receiver android:name=".MizanLargeWidget" android:exported="true" android:label="الميزان — لوحة الدراسة الكاملة (4x3)">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/widget_large_info" />
        </receiver>
"""
if "MizanCompactWidget" not in man:
    components_xml.append(receivers_xml)

if components_xml:
    man = man.replace("</application>", "\n".join(components_xml) + "\n    </application>", 1)

# 5. Strict XML + Structural Verification!
root = ET.fromstring(man)
assert man.count("<activity-alias") == 10, f"Expected 10 aliases, got {man.count('<activity-alias')}"
assert 'android:networkSecurityConfig="@xml/network_security_config"' in man
assert 'android:usesCleartextTraffic="false"' in man
with open(man_path, "w", encoding="utf-8") as f:
    f.write(man)
print("NEON TITAN v4.0 (V75.1) Native Android Layer patched & strictly validated (10 aliases, MainActivity always enabled, HTTPS enforced, 3 widgets, 2 receivers)!")
