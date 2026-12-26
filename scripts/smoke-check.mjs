import fs from "node:fs";
import path from "node:path";

const html = fs.readFileSync(path.join("www", "index.html"), "utf8");
const refs = [...html.matchAll(/(?:href|src)="(assets\/[^"]+)"/g)].map(m => m[1]);
if (refs.length < 12) {
  console.error("[SmokeV50] Expected at least 12 linked assets in www/index.html, found", refs.length);
  process.exit(1);
}
for (const r of refs) {
  const fp = path.join("www", r);
  if (!fs.existsSync(fp) || fs.statSync(fp).size === 0) {
    console.error("[SmokeV50] Broken asset link:", r);
    process.exit(1);
  }
}
const c01 = fs.readFileSync(path.join("www", "assets", "01-constants-db.js"), "utf8");
if (!c01.includes('const STORAGE_KEY = "jamal_11offices_v12_db";') || !c01.includes('const PREFS_KEY = "jamal_11offices_v12_prefs";')) {
  console.error("[SmokeV50] CRITICAL: Storage key regression detected!");
  process.exit(1);
}
console.log(`[SmokeV50] Verified ${refs.length} HTML asset links + immutable V12 storage keys ✓`);
