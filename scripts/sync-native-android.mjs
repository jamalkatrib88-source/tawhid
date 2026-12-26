import fs from "node:fs";
import path from "node:path";

function findFileRecursive(dir, filename) {
  if (!fs.existsSync(dir)) return null;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      const hit = findFileRecursive(full, filename);
      if (hit) return hit;
    } else if (e.isFile() && e.name === filename) {
      return full;
    }
  }
  return null;
}

const mainJavaRoot = path.join("android", "app", "src", "main", "java");
const mainActivityPath = findFileRecursive(mainJavaRoot, "MainActivity.java");
if (!mainActivityPath) {
  console.error("[SyncNativeV48] ERROR: MainActivity.java not found under", mainJavaRoot);
  process.exit(1);
}

let mainJava = fs.readFileSync(mainActivityPath, "utf8");
const pkgMatch = mainJava.match(/^\s*package\s+([a-zA-Z0-9_.]+)\s*;/m);
if (!pkgMatch) {
  console.error("[SyncNativeV48] ERROR: Could not determine package name");
  process.exit(1);
}
const pkg = pkgMatch[1];
const pkgDir = path.dirname(mainActivityPath);

let rImportLine = "";
const gradlePath = path.join("android", "app", "build.gradle");
if (fs.existsSync(gradlePath)) {
  const gText = fs.readFileSync(gradlePath, "utf8");
  const nsMatch = gText.match(/namespace\s+['"]([a-zA-Z0-9_.]+)['"]/);
  if (nsMatch && nsMatch[1] !== pkg) rImportLine = `import ${nsMatch[1]}.R;\n`;
}

const srcResRoot = path.join("native-android", "res");
const dstResRoot = path.join("android", "app", "src", "main", "res");
for (const sub of ["drawable", "layout", "xml"]) {
  const sDir = path.join(srcResRoot, sub);
  const dDir = path.join(dstResRoot, sub);
  fs.mkdirSync(dDir, { recursive: true });
  if (fs.existsSync(sDir)) {
    for (const file of fs.readdirSync(sDir)) {
      if (file.endsWith(".xml")) fs.copyFileSync(path.join(sDir, file), path.join(dDir, file));
    }
  }
}

const srcJavaRoot = path.join("native-android", "java");
let javaCount = 0;
if (fs.existsSync(srcJavaRoot)) {
  for (const file of fs.readdirSync(srcJavaRoot)) {
    if (!file.endsWith(".java")) continue;
    let code = fs.readFileSync(path.join(srcJavaRoot, file), "utf8");
    code = code.replace(/__PKG__/g, pkg).replace(/__R_IMPORT__/g, rImportLine);
    fs.writeFileSync(path.join(pkgDir, file), code, "utf8");
    javaCount++;
  }
}
console.log(`[SyncNativeV48] Installed ${javaCount} standalone Java classes into ${pkg}.`);

for (const pluginCls of ["WidgetBridgePlugin", "OfficesFocusPlugin", "OfficesVaultPlugin"]) {
  const reReg = new RegExp(`registerPlugin\\s*\\(\\s*${pluginCls}\\.class\\s*\\)`);
  if (!reReg.test(mainJava)) {
    if (/super\.onCreate\s*\([^;]*\)\s*;/.test(mainJava)) {
      mainJava = mainJava.replace(
        /([ \t]*)(super\.onCreate\s*\([^;]*\)\s*;)/,
        `$1registerPlugin(${pluginCls}.class);\n$1$2`
      );
    } else {
      const clsRe = /(class\s+MainActivity\s+extends\s+[^{]+\{)/;
      mainJava = mainJava.replace(
        clsRe,
        `$1\n    @Override\n    public void onCreate(android.os.Bundle savedInstanceState) {\n        registerPlugin(${pluginCls}.class);\n        super.onCreate(savedInstanceState);\n    }\n`
      );
    }
  }
}
fs.writeFileSync(mainActivityPath, mainJava, "utf8");

const manifestPath = path.join("android", "app", "src", "main", "AndroidManifest.xml");
let manifest = fs.readFileSync(manifestPath, "utf8");

const widgetReceivers = [
  { cls: "OfficesWidgetProvider", label: "المكاتب 11 — متوسط تفاعلي", info: "off11_widget_info" },
  { cls: "OfficesCompactWidgetProvider", label: "المكاتب 11 — مصغّر تفاعلي", info: "off11_widget_compact_info" },
  { cls: "OfficesLargeWidgetProvider", label: "المكاتب 11 — تفصيلي تفاعلي", info: "off11_widget_large_info" },
  { cls: "OfficesGlassWidgetProvider", label: "المكاتب 11 — زجاجي تفاعلي", info: "off11_widget_glass_info" },
  { cls: "OfficesTasksWidgetProvider", label: "المكاتب 11 — مهام اليوم الـ 3", info: "off11_widget_tasks_info" },
  { cls: "OfficesSleepWidgetProvider", label: "المكاتب 11 — عدّاد النوم 11:00", info: "off11_widget_sleep_info" },
  { cls: "OfficesFinanceWidgetProvider", label: "المكاتب 11 — بيت المال الشهري", info: "off11_widget_finance_info" }
];

let injectXml = "";
for (const r of widgetReceivers) {
  if (!manifest.includes(r.cls)) {
    injectXml += `        <receiver
            android:name="${pkg}.${r.cls}"
            android:exported="true"
            android:label="${r.label}">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/${r.info}" />
        </receiver>\n\n`;
  }
}

if (!manifest.includes("OfficesActionReceiver")) {
  injectXml += `        <receiver android:name="${pkg}.OfficesActionReceiver" android:exported="false" />\n\n`;
}
if (!manifest.includes("OfficesAlarmReceiver")) {
  injectXml += `        <receiver android:name="${pkg}.OfficesAlarmReceiver" android:exported="false" />\n\n`;
}
if (!manifest.includes("OfficesBootReceiver")) {
  injectXml += `        <receiver android:name="${pkg}.OfficesBootReceiver" android:exported="false">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
        </receiver>\n\n`;
}
if (!manifest.includes("OfficesFocusService")) {
  injectXml += `        <service android:name="${pkg}.OfficesFocusService" android:exported="false" android:foregroundServiceType="specialUse">
            <property android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE" android:value="Live countdown notification for personal deep focus sessions" />
        </service>\n\n`;
}
if (!manifest.includes("OfficesQuickTileService")) {
  injectXml += `        <service android:name="${pkg}.OfficesQuickTileService" android:exported="true" android:label="درع المكاتب 11" android:icon="@android:drawable/ic_lock_idle_alarm" android:permission="android.permission.BIND_QUICK_SETTINGS_TILE">
            <intent-filter>
                <action android:name="android.service.quicksettings.action.QS_TILE" />
            </intent-filter>
            <meta-data android:name="android.service.quicksettings.ACTIVE_TILE" android:value="true" />
        </service>\n\n`;
}

if (!manifest.includes("OfficesFocusTileService")) {
  injectXml += `        <service android:name="${pkg}.OfficesFocusTileService" android:exported="true" android:label="تركيز 25د" android:icon="@android:drawable/ic_media_play" android:permission="android.permission.BIND_QUICK_SETTINGS_TILE">
            <intent-filter>
                <action android:name="android.service.quicksettings.action.QS_TILE" />
            </intent-filter>
            <meta-data android:name="android.service.quicksettings.ACTIVE_TILE" android:value="true" />
        </service>\n\n`;
}

if (injectXml) {
  if (!manifest.includes("</application>")) throw new Error("</application> missing");
  manifest = manifest.replace("</application>", injectXml + "    </application>");
  fs.writeFileSync(manifestPath, manifest, "utf8");
}
console.log("[SyncNativeV48] Completed cleanly.");
