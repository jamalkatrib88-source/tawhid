import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const outDir = path.join("www", "assets");
fs.mkdirSync(outDir, { recursive: true });

const copies = [
  [path.join("src", "index.template.html"), path.join("www", "index.html")],
  [path.join("src", "data", "seed-data.json"), path.join(outDir, "seed-data.json")],
  [path.join("src", "styles", "app-core.css"), path.join(outDir, "app-core.css")],
  [path.join("src", "styles", "v48-tracks.css"), path.join(outDir, "v48-tracks.css")],
  [path.join("src", "styles", "v49-phase2.css"), path.join(outDir, "v49-phase2.css")],
  [path.join("src", "styles", "v50-phase3.css"), path.join(outDir, "v50-phase3.css")],
  [path.join("src", "styles", "v51-phase4.css"), path.join(outDir, "v51-phase4.css")],
  [path.join("src", "styles", "v52-phase5.css"), path.join(outDir, "v52-phase5.css")],
  [path.join("src", "modules", "01-constants-db.js"), path.join(outDir, "01-constants-db.js")],
  [path.join("src", "modules", "02-security-sync.js"), path.join(outDir, "02-security-sync.js")],
  [path.join("src", "modules", "03-analytics-core.js"), path.join(outDir, "03-analytics-core.js")],
  [path.join("src", "modules", "04-views-daily.js"), path.join(outDir, "04-views-daily.js")],
  [path.join("src", "modules", "05-admin-crud-studio.js"), path.join(outDir, "05-admin-crud-studio.js")],
  [path.join("src", "modules", "06-native-experience.js"), path.join(outDir, "06-native-experience.js")],
  [path.join("src", "modules", "chunk-charts.js"), path.join(outDir, "chunk-charts.js")],
  [path.join("src", "modules", "chunk-xlsx.js"), path.join(outDir, "chunk-xlsx.js")],
  [path.join("src", "modules", "v48-engine.js"), path.join(outDir, "v48-engine.js")],
  [path.join("src", "modules", "v49-phase2.js"), path.join(outDir, "v49-phase2.js")],
  [path.join("src", "modules", "v50-phase3.js"), path.join(outDir, "v50-phase3.js")],
  [path.join("src", "modules", "v51-phase4.js"), path.join(outDir, "v51-phase4.js")],
  [path.join("src", "modules", "v52-phase5.js"), path.join(outDir, "v52-phase5.js")],
  [path.join("src", "modules", "analytics-worker.js"), path.join(outDir, "analytics-worker.js")]
];

for (const [src, dst] of copies) {
  if (!fs.existsSync(src)) { console.error(`[BuildWebV50] Missing: ${src}`); process.exit(1); }
  fs.copyFileSync(src, dst);
}

JSON.parse(fs.readFileSync(path.join(outDir, "seed-data.json"), "utf8"));
const jsOutputs = copies.map(([, dst]) => dst).filter(p => p.endsWith(".js"));
for (const jsFile of jsOutputs) {
  execFileSync(process.execPath, ["--check", jsFile], { stdio: "inherit" });
}
console.log(`[BuildWebV50] Built & syntax-verified ${jsOutputs.length} modular JS chunks + seed-data.json ✓`);
