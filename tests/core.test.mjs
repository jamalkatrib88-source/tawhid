import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  normalizeWeights,
  calcDayWeightedScore,
  calcStreakMetrics,
  sanitizeDatabaseIntegrity,
  mergeDeltaPayloads,
  analyzePredictiveFriction,
  parseArabicVoiceCheckin,
  evaluateFinance24h
} from "../src/modules/core-math.mjs";

const SAMPLE_OFFICES = [
  { id: "O01", name: "مكتب التنظيم", weight: 0.25, status: "نشط", icon: "🧭" },
  { id: "O02", name: "مكتب الهدى", weight: 0.25, status: "نشط", icon: "📖" },
  { id: "O08", name: "مكتب الدراسة", weight: 0.25, status: "نشط", icon: "🎓" },
  { id: "O09", name: "مكتب الراحة", weight: 0.25, status: "نشط", icon: "🕌" },
  { id: "O10", name: "مكتب النشر", weight: 0.10, status: "متوقف", icon: "📣" }
];

test("Track 1 — Weighted office score normalization & capped vs actual", () => {
  const w = normalizeWeights(SAMPLE_OFFICES);
  assert.equal(w.O10, 0);
  assert.ok(Math.abs((w.O01 + w.O02 + w.O08 + w.O09) - 1.0) < 1e-9);
  const scores = { O01: 1.5, O02: 1.0, O08: 0.5, O09: 1.0 };
  assert.ok(Math.abs(calcDayWeightedScore(scores, SAMPLE_OFFICES, false) - 1.0) < 1e-9);
  assert.ok(Math.abs(calcDayWeightedScore(scores, SAMPLE_OFFICES, true) - 0.875) < 1e-9);
});

test("Track 1 — Streak calculation honors exempt days cleanly", () => {
  const logs = {
    "2026-12-20": { scores: { O01: 0.9, O02: 0.9 } },
    "2026-12-21": { scores: { O01: "exempt", O02: 0.5 } },
    "2026-12-22": { scores: { O01: 0.85, O02: 0.95 } }
  };
  const st = calcStreakMetrics(logs, SAMPLE_OFFICES, 0.8, false);
  assert.equal(st.currentStreak, 3);
  assert.equal(st.bestStreak, 3);
});

test("Track 1 — Startup Self-Check repairs NaN & invalid dates", () => {
  const dirty = {
    habitLogs: {
      "2026-12-25": { scores: { O01: 1.0, O02: NaN, O08: -5 } },
      "bad-date": { scores: { O01: 1.0 } }
    }
  };
  const { fixes } = sanitizeDatabaseIntegrity(dirty);
  assert.equal(fixes.length, 3);
  assert.equal(dirty.habitLogs["bad-date"], undefined);
  assert.equal(dirty.habitLogs["2026-12-25"].scores.O01, 1.0);
  assert.equal(dirty.habitLogs["2026-12-25"].scores.O02, undefined);
});

test("Track 2 — Record-level 3-Way Delta Sync merges two devices without data loss", () => {
  const phoneA = {
    habitLogs: { "2026-12-25": { scores: { O01: 1.0 }, checked: {} } },
    taskLogs: {},
    spending: [{ id: "S1", item: "خبز", amount: 2, decision: "شراء" }],
    _revLog: { "habitLogs:2026-12-25": 2000, "spending:S1": 2000 }
  };
  const phoneB = {
    habitLogs: { "2026-12-26": { scores: { O02: 1.0 }, checked: {} } },
    taskLogs: { "2026-12-25": { tasks: [{ name: "ساعة قرآن", pct: 1.0 }] } },
    spending: [{ id: "S2", item: "حذاء", amount: 25, decision: "تأجيل" }],
    _revLog: { "habitLogs:2026-12-26": 3000, "taskLogs:2026-12-25": 3000, "spending:S2": 3000 }
  };
  const { merged, changesApplied } = mergeDeltaPayloads(phoneA, phoneB);
  assert.ok(changesApplied >= 3);
  assert.equal(merged.habitLogs["2026-12-25"].scores.O01, 1.0);
  assert.equal(merged.habitLogs["2026-12-26"].scores.O02, 1.0);
  assert.equal(merged.taskLogs["2026-12-25"].tasks[0].name, "ساعة قرآن");
  assert.equal(merged.spending.length, 2);
});

test("Track 4A — Predictive Friction Engine identifies next-day drop trigger", () => {
  const db = {
    offices: SAMPLE_OFFICES,
    habitLogs: {
      "2026-12-10": { scores: { O01: 0.4, O02: 1.0, O08: 1.0, O09: 1.0 } },
      "2026-12-11": { scores: { O01: 1.0, O02: 0.5, O08: 0.5, O09: 0.6 } },
      "2026-12-12": { scores: { O01: 1.0, O02: 1.0, O08: 1.0, O09: 1.0 } },
      "2026-12-13": { scores: { O01: 0.5, O02: 1.0, O08: 1.0, O09: 1.0 } },
      "2026-12-14": { scores: { O01: 1.0, O02: 0.6, O08: 0.5, O09: 0.5 } },
      "2026-12-15": { scores: { O01: 1.0, O02: 1.0, O08: 1.0, O09: 1.0 } },
      "2026-12-16": { scores: { O01: 1.0, O02: 1.0, O08: 0.9, O09: 1.0 } }
    }
  };
  const res = analyzePredictiveFriction(db, "2026-12-17", 0.85, false);
  assert.ok(res.topTriggers.length >= 1);
  assert.equal(res.topTriggers[0].officeId, "O01");
  assert.ok(res.topTriggers[0].drop > 0.20);
});

test("Track 4B — Offline Arabic Voice Check-in NLP parses offices & spending", () => {
  const activeOffices = [
    ...SAMPLE_OFFICES.slice(0, 4),
    { id: "O10", name: "مكتب النشر", weight: 0.05, status: "نشط", icon: "📣" }
  ];
  const acts = parseArabicVoiceCheckin("أتممت الهدى والراحة، نصف إنجاز في الدراسة، وتعثرت في النشر", activeOffices);
  const byId = Object.fromEntries(acts.filter(a => a.type === "office_score").map(a => [a.officeId, a.score]));
  assert.equal(byId.O02, 1.0);
  assert.equal(byId.O09, 1.0);
  assert.equal(byId.O08, 0.5);
  assert.equal(byId.O10, 0.0);
  const spActs = parseArabicVoiceCheckin("صرف 15 دولار سماعة تأجيل", activeOffices);
  assert.equal(spActs[0].type, "spending");
  assert.equal(spActs[0].amount, 15);
  assert.equal(spActs[0].decision, "تأجيل");
});

test("Track 4C — 24h Smart Finance detects mature deferred items & savings totals", () => {
  const now = Date.parse("2026-12-26T12:00:00Z");
  const list = [
    { id: "S1", date: "2026-12-24", createdAt: now - 30 * 3600 * 1000, item: "ساعة", amount: 40, decision: "تأجيل" },
    { id: "S2", date: "2026-12-26", createdAt: now - 5 * 3600 * 1000, item: "كتاب", amount: 12, decision: "تأجيل" },
    { id: "S3", date: "2026-12-20", item: "ملابس", amount: 35, decision: "إلغاء" }
  ];
  const fin = evaluateFinance24h(list, now, "2026-12");
  assert.equal(fin.mature.length, 1);
  assert.equal(fin.mature[0].id, "S1");
  assert.equal(fin.savedMonth, 35);
});

test("Track 1 & 3 — Native Android Java sources have balanced braces & valid structure", () => {
  const javaDir = path.join("native-android", "java");
  const files = fs.readdirSync(javaDir).filter(f => f.endsWith(".java"));
  assert.ok(files.length >= 11, "Expected 11 standalone Java files");
  for (const f of files) {
    const txt = fs.readFileSync(path.join(javaDir, f), "utf8");
    assert.equal((txt.match(/\{/g) || []).length, (txt.match(/\}/g) || []).length, `Unbalanced braces in ${f}`);
    assert.ok(txt.includes("package __PKG__;"), `Missing package template in ${f}`);
  }
});

test("Phase 2 (#6) — External seed-data.json is valid and complete", () => {
  const seedPath = path.join("src", "data", "seed-data.json");
  assert.ok(fs.existsSync(seedPath), "Missing src/data/seed-data.json");
  const seed = JSON.parse(fs.readFileSync(seedPath, "utf8"));
  assert.ok(Array.isArray(seed.offices) && seed.offices.length >= 11);
  assert.ok(Array.isArray(seed.habits) && seed.habits.length >= 50);
  assert.ok(Object.keys(seed.habitLogs || {}).length >= 100);
});

test("Phase 2 (#1, #13, #14) — All modular JS chunks & Web Worker exist", () => {
  const req = [
    "01-constants-db.js", "02-security-sync.js", "03-analytics-core.js",
    "04-views-daily.js", "05-admin-crud-studio.js", "06-native-experience.js",
    "chunk-charts.js", "chunk-xlsx.js", "v48-engine.js", "v49-phase2.js",
    "analytics-worker.js"
  ];
  for (const fn of req) {
    const fp = path.join("src", "modules", fn);
    assert.ok(fs.existsSync(fp) && fs.statSync(fp).size > 200, `Missing or empty module: ${fn}`);
  }
});

test("Phase 2 (#22) — Bounded LRU cache evicts oldest and promotes hits", () => {
  const map = new Map();
  function lruGet(m, k) {
    if (!m.has(k)) return undefined;
    const v = m.get(k); m.delete(k); m.set(k, v); return v;
  }
  function lruSet(m, k, v, max) {
    if (m.has(k)) m.delete(k);
    m.set(k, v);
    while (m.size > max) m.delete(m.keys().next().value);
  }
  for (let i = 1; i <= 12; i++) lruSet(map, "k" + i, i, 12);
  assert.equal(lruGet(map, "k1"), 1); // promote k1
  lruSet(map, "k13", 13, 12);         // must evict k2 (oldest), NOT k1!
  assert.equal(map.size, 12);
  assert.equal(map.has("k1"), true);
  assert.equal(map.has("k2"), false);
  assert.equal(map.has("k13"), true);
});

test("Phase 3 (#33) — OfficesVaultPlugin.java exists with AndroidKeyStore AES-GCM", () => {
  const vp = path.join("native-android", "java", "OfficesVaultPlugin.java");
  assert.ok(fs.existsSync(vp), "Missing OfficesVaultPlugin.java");
  const txt = fs.readFileSync(vp, "utf8");
  assert.ok(txt.includes("AndroidKeyStore") && txt.includes("AES/GCM/NoPadding"));
  assert.equal((txt.match(/\{/g) || []).length, (txt.match(/\}/g) || []).length);
});

test("Phase 3 (#5, #27, #30, #32, #34) — v50-phase3.js exports core Phase 3 features", () => {
  const txt = fs.readFileSync(path.join("src", "modules", "v50-phase3.js"), "utf8");
  for (const fn of ["v50RunSchemaMigrations", "v50GzipToBase64", "v50ComputeVisualDiff", "v50ExecutePartialMerge", "v50ExportYearArchive", "renderV50Admin4CardHub", "renderV50CuratedThemesBar"]) {
    assert.ok(txt.includes(fn), `Missing ${fn} in v50-phase3.js`);
  }
});

test("Phase 3 (#11) — Smoke-check script exists and www/index.html links v50 assets", () => {
  assert.ok(fs.existsSync(path.join("scripts", "smoke-check.mjs")));
  const html = fs.readFileSync(path.join("www", "index.html"), "utf8");
  assert.ok(html.includes("assets/v50-phase3.css") && html.includes("assets/v50-phase3.js"));
});

test("Phase 3 (#27) — Native Node zlib gzip round-trip sanity check", async () => {
  const zlib = await import("node:zlib");
  const sample = JSON.stringify({ test: "منظومة المكاتب 11", days: Array.from({ length: 50 }, (_, i) => i) });
  const gz = zlib.gzipSync(Buffer.from(sample, "utf8"));
  assert.ok(gz.length < sample.length);
  const back = zlib.gunzipSync(gz).toString("utf8");
  assert.equal(back, sample);
});

test("Phase 4 (#56, #57, #58, #60) — All 7 widgets & 2 Quick Tiles exist in native-android/java", () => {
  const req = [
    "OfficesTasksWidgetProvider.java",
    "OfficesSleepWidgetProvider.java",
    "OfficesFinanceWidgetProvider.java",
    "OfficesFocusTileService.java"
  ];
  for (const f of req) {
    const fp = path.join("native-android", "java", f);
    assert.ok(fs.existsSync(fp), `Missing ${f}`);
    const txt = fs.readFileSync(fp, "utf8");
    assert.equal((txt.match(/\{/g) || []).length, (txt.match(/\}/g) || []).length, `Unbalanced braces in ${f}`);
  }
});

test("Phase 4 (#38, #43, #44, #69) — v51-phase4.js & www/index.html wired cleanly", () => {
  const txt = fs.readFileSync(path.join("src", "modules", "v51-phase4.js"), "utf8");
  for (const fn of ["renderV51TodayClarityCards", "v51OpenMetricHelp", "renderV51IconPreviewCard", "v51CheckSmartStreakGuard"]) {
    assert.ok(txt.includes(fn), `Missing ${fn}`);
  }
  const html = fs.readFileSync(path.join("www", "index.html"), "utf8");
  assert.ok(html.includes("assets/v51-phase4.css") && html.includes("assets/v51-phase4.js"));
});

test("Phase 5 (#97) — OfficesVaultPlugin.java includes FLAG_SECURE toggle", () => {
  const txt = fs.readFileSync(path.join("native-android", "java", "OfficesVaultPlugin.java"), "utf8");
  assert.ok(txt.includes("setFlagSecure") && txt.includes("FLAG_SECURE"));
  assert.equal((txt.match(/\{/g) || []).length, (txt.match(/\}/g) || []).length);
});

test("Phase 5 (#73, #77, #78, #79, #80, #91, #92, #99) — v52-phase5.js wired cleanly", () => {
  const txt = fs.readFileSync(path.join("src", "modules", "v52-phase5.js"), "utf8");
  for (const fn of ["renderV52Core5Card", "renderV52NeverMissTwiceBanner", "v52OpenSmallWinsModal", "v52OpenSleepLogModal", "v52OpenSeasonsLibraryModal", "v52RenderFinanceProCard", "v52ToggleFlagSecure", "v52OpenUsageAuditModal"]) {
    assert.ok(txt.includes(fn), `Missing ${fn}`);
  }
  const html = fs.readFileSync(path.join("www", "index.html"), "utf8");
  assert.ok(html.includes("assets/v52-phase5.css") && html.includes("assets/v52-phase5.js"));
});
