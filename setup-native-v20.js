/**
 * setup-native-v20.js — V48.0 Idempotent AndroidManifest Permissions Patcher
 */
const fs = require("fs");
const path = require("path");

const manifestPath = path.join("android", "app", "src", "main", "AndroidManifest.xml");
if (!fs.existsSync(manifestPath)) {
  console.error("[NativeV48] ERROR: AndroidManifest.xml not found at", manifestPath);
  process.exit(1);
}

let xml = fs.readFileSync(manifestPath, "utf8");
const perms = [
  "android.permission.POST_NOTIFICATIONS",
  "android.permission.SCHEDULE_EXACT_ALARM",
  "android.permission.RECEIVE_BOOT_COMPLETED",
  "android.permission.VIBRATE",
  "android.permission.FOREGROUND_SERVICE",
  "android.permission.FOREGROUND_SERVICE_SPECIAL_USE",
  "android.permission.WAKE_LOCK"
];

let added = 0;
const insertBlock = [];
for (const p of perms) {
  if (!xml.includes(`android:name="${p}"`) && !xml.includes(`android:name='${p}'`)) {
    insertBlock.push(`    <uses-permission android:name="${p}" />`);
    added++;
  }
}

if (insertBlock.length > 0) {
  if (xml.includes("<application")) {
    xml = xml.replace("<application", `${insertBlock.join("\n")}\n\n    <application`);
  } else if (xml.includes("</manifest>")) {
    xml = xml.replace("</manifest>", `${insertBlock.join("\n")}\n</manifest>`);
  } else {
    throw new Error("Could not find <application or </manifest> in AndroidManifest.xml");
  }
  fs.writeFileSync(manifestPath, xml, "utf8");
  console.log(`[NativeV48] Added ${added} permission(s) to AndroidManifest.xml.`);
} else {
  console.log("[NativeV48] All required permissions already present.");
}
