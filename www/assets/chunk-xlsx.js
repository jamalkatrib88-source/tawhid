// =========================================================================
// 11. NATIVE ANDROID EXPORT (5-SHEET EXCEL + FULL JSON) & MAINTENANCE
// =========================================================================
function xmlEsc(v) {
  return String(v === null || v === undefined ? "" : v)
    .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

function makeSheetXML(name, headers, rows) {
  let rxml = `<Row>${headers.map(h => `<Cell ss:StyleID="hdr"><Data ss:Type="String">${xmlEsc(h)}</Data></Cell>`).join("")}</Row>`;
  rows.forEach(r => {
    rxml += `<Row>${r.map(v => {
      if (typeof v === "number" && !isNaN(v)) return `<Cell><Data ss:Type="Number">${v}</Data></Cell>`;
      return `<Cell><Data ss:Type="String">${xmlEsc(v)}</Data></Cell>`;
    }).join("")}</Row>`;
  });
  return `<Worksheet ss:Name="${xmlEsc(name)}" ss:RightToLeft="1"><Table>${rxml}</Table></Worksheet>`;
}


// =========================================================================
// V20.0 PURE-JS OFFLINE OOXML .XLSX GENERATOR (9 RTL SHEETS, ZERO CDN)
// =========================================================================
const _CRC32_TBL = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32Bytes(u8) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < u8.length; i++) c = _CRC32_TBL[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function utf8Bytes(str) {
  if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(String(str));
  const s = unescape(encodeURIComponent(String(str)));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

function u16le(v) { return [v & 255, (v >>> 8) & 255]; }
function u32le(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }

function buildZipStoreBytes(files) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  files.forEach(f => {
    const nameB = utf8Bytes(f.name);
    const dataB = f.data;
    const crc = crc32Bytes(dataB);
    const sz = dataB.length;
    const dosTime = (12 << 11) | (0 << 5) | 0;
    const dosDate = ((2026 - 1980) << 9) | (12 << 5) | 17;

    const lfh = new Uint8Array([
      0x50, 0x4b, 0x03, 0x04,
      ...u16le(20), ...u16le(0x0800), ...u16le(0),
      ...u16le(dosTime), ...u16le(dosDate),
      ...u32le(crc), ...u32le(sz), ...u32le(sz),
      ...u16le(nameB.length), ...u16le(0)
    ]);
    localParts.push(lfh, nameB, dataB);

    const cdh = new Uint8Array([
      0x50, 0x4b, 0x01, 0x02,
      ...u16le(20), ...u16le(20), ...u16le(0x0800), ...u16le(0),
      ...u16le(dosTime), ...u16le(dosDate),
      ...u32le(crc), ...u32le(sz), ...u32le(sz),
      ...u16le(nameB.length), ...u16le(0), ...u16le(0),
      ...u16le(0), ...u16le(0), ...u32le(0), ...u32le(offset)
    ]);
    centralParts.push(cdh, nameB);
    offset += lfh.length + nameB.length + sz;
  });

  let cdSize = 0;
  centralParts.forEach(p => cdSize += p.length);

  const eocd = new Uint8Array([
    0x50, 0x4b, 0x05, 0x06,
    ...u16le(0), ...u16le(0),
    ...u16le(files.length), ...u16le(files.length),
    ...u32le(cdSize), ...u32le(offset), ...u16le(0)
  ]);

  const totalLen = offset + cdSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  localParts.forEach(p => { out.set(p, pos); pos += p.length; });
  centralParts.forEach(p => { out.set(p, pos); pos += p.length; });
  out.set(eocd, pos);
  return out;
}


function xlsxColName(idx0) {
  let n = idx0 + 1, s = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function xlsxEscXml(v) {
  return String(v === null || v === undefined ? "" : v)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function xlsxSafeSheetName(name, usedSet) {
  let base = String(name || "Sheet").replace(/[\[\]\:\*\?\/\\]/g, " ").trim().slice(0, 28) || "Sheet";
  let cand = base, idx = 2;
  while (usedSet.has(cand)) { cand = `${base.slice(0, 25)}_${idx}`; idx++; }
  usedSet.add(cand);
  return cand;
}

function buildXlsxSheetXml(headers, rows) {
  const colCount = Math.max(1, headers.length);
  const lastCol = xlsxColName(colCount - 1);
  const totalRows = rows.length + 1;

  const widths = headers.map((h, ci) => {
    let maxLen = String(h || "").length;
    rows.slice(0, 60).forEach(r => {
      const len = String(r[ci] === null || r[ci] === undefined ? "" : r[ci]).length;
      if (len > maxLen) maxLen = len;
    });
    return Math.min(42, Math.max(11, maxLen + 4));
  });
  const colsXml = `<cols>${widths.map((w, i) => `<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join("")}</cols>`;

  const hdrCells = headers.map((h, ci) =>
    `<c r="${xlsxColName(ci)}1" t="inlineStr" s="1"><is><t xml:space="preserve">${xlsxEscXml(h)}</t></is></c>`
  ).join("");
  let rowsXml = `<row r="1" ht="24" customHeight="1">${hdrCells}</row>`;

  rows.forEach((row, ri) => {
    const rNum = ri + 2;
    const isAlt = (ri % 2 === 1);
    const cells = row.map((val, ci) => {
      const ref = `${xlsxColName(ci)}${rNum}`;
      const st = isAlt ? "3" : "2";
      if (typeof val === "number" && isFinite(val)) {
        return `<c r="${ref}" t="n" s="${st}"><v>${val}</v></c>`;
      }
      if (val === "" || val === null || val === undefined) {
        return `<c r="${ref}" s="${st}"/>`;
      }
      return `<c r="${ref}" t="inlineStr" s="${st}"><is><t xml:space="preserve">${xlsxEscXml(val)}</t></is></c>`;
    }).join("");
    rowsXml += `<row r="${rNum}" ht="19" customHeight="1">${cells}</row>`;
  });

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
  <sheetFormatPr defaultRowHeight="19"/>
  ${colsXml}
  <sheetData>${rowsXml}</sheetData>
  <autoFilter ref="A1:${lastCol}${totalRows}"/>
</worksheet>`;
}

function buildXlsxBytes(sheets) {
  const usedNames = new Set();
  const safeSheets = sheets.map(sh => ({ ...sh, safeName: xlsxSafeSheetName(sh.name, usedNames) }));

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="10"/><color rgb="FF2C1A04"/><name val="Tahoma"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Tahoma"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF4A2C00"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFAF4E6"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFE0D1B8"/></left>
      <right style="thin"><color rgb="FFE0D1B8"/></right>
      <top style="thin"><color rgb="FFE0D1B8"/></top>
      <bottom style="thin"><color rgb="FFE0D1B8"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="4">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" readingOrder="2"/></xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" readingOrder="2"/></xf>
  </cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

  const sheetFiles = safeSheets.map((sh, i) => ({
    name: `xl/worksheets/sheet${i + 1}.xml`,
    data: utf8Bytes(buildXlsxSheetXml(sh.headers, sh.rows))
  }));

  const ctOverrides = safeSheets.map((_, i) =>
    `<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
  ).join("");

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${ctOverrides}
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const wbSheetsXml = safeSheets.map((sh, i) =>
    `<sheet name="${xlsxEscXml(sh.safeName)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`
  ).join("");
  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${wbSheetsXml}</sheets>
</workbook>`;

  const wbRelsList = safeSheets.map((_, i) =>
    `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
  ).join("");
  const wbRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${wbRelsList}
  <Relationship Id="rId${safeSheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  return buildZipStoreBytes([
    { name: "[Content_Types].xml", data: utf8Bytes(contentTypesXml) },
    { name: "_rels/.rels", data: utf8Bytes(rootRelsXml) },
    { name: "xl/workbook.xml", data: utf8Bytes(workbookXml) },
    { name: "xl/_rels/workbook.xml.rels", data: utf8Bytes(wbRelsXml) },
    { name: "xl/styles.xml", data: utf8Bytes(stylesXml) },
    ...sheetFiles
  ]);
}


async function exportToXLSX() {
  const oMap = {}; DB.offices.forEach(o => oMap[o.id] = o.name);
  const maxT = Math.max(3, getMaxTasks());

  const hHeaders = ["التاريخ", ...DB.offices.map(o => o.name), "المتوسط المرجّح", "المنضبط ≤100%", "الموسم", "الملاحظة"];
  const hRows = Object.keys(DB.habitLogs).sort().map(d => {
    const log = DB.habitLogs[d];
    return [
      d,
      ...DB.offices.map(o => {
        const v = log.scores && log.scores[o.id] !== undefined ? log.scores[o.id] : "";
        return (typeof v === "number") ? Number(v.toFixed(4)) : v;
      }),
      Number((getDayHabitsWeighted(d, false) || 0).toFixed(4)),
      Number((getDayHabitsWeighted(d, true) || 0).toFixed(4)),
      log.season || "عادي",
      log.note || ""
    ];
  });

  const tHeaders = ["التاريخ"];
  for (let i = 1; i <= maxT; i++) tHeaders.push(`المهمة ${i}`, `إنجاز ${i}`);
  tHeaders.push("المتوسط", "الطاقة", "سبب التعثر");
  const tRows = Object.keys(DB.taskLogs).sort().map(d => {
    const tl = DB.taskLogs[d];
    const ts = tl.tasks || [];
    const avg = getDayTasksScore(d, false);
    const row = [d];
    for (let i = 0; i < maxT; i++) row.push(ts[i]?.name || "", typeof ts[i]?.pct === "number" ? ts[i].pct : "");
    row.push(avg !== null ? Number(avg.toFixed(4)) : "", tl.energy || "", tl.blocker || "");
    return row;
  });

  const sheets = [
    { name: "العادات", headers: hHeaders, rows: hRows },
    { name: "المهام", headers: tHeaders, rows: tRows },
    { name: "دليل العادات", headers: ["المعرف","المكتب","اسم العادة","الوزن","المستوى","الطبيعة"], rows: DB.habits.map(h => [h.id, oMap[h.officeId] || "", h.name, Number(h.weight || 0), h.tier, h.nature]) },
    { name: "القواعد", headers: ["المعرف","المكتب","الإشارة","نص القاعدة"], rows: DB.rules.map(r => [r.id, oMap[r.officeId] || "عام", r.cue || "", r.text || ""]) },
    { name: "الإنفاق الذكي", headers: ["التاريخ","البند",`المبلغ (${getCurrency()})`,"التصنيف","قاعدة 24س","القرار"], rows: (DB.spending || []).map(s => [s.date || "", s.item || "", Number(s.amount || 0), s.category || "أساسيات", s.waited24h || "", s.decision || ""]) },
    { name: "جلسات التركيز", headers: ["التاريخ","المكتب","المدة (دقيقة)","الملاحظة"], rows: (DB.focusLogs || []).map(f => [f.date || "", oMap[f.officeId] || "عام", Number(f.minutes || 0), f.note || ""]) },
    { name: "صندوق الوارد", headers: ["تاريخ الإضافة","المهمة المؤجلة"], rows: (DB.taskBacklog || []).map(b => [b.date || "", b.name || ""]) },
    { name: "أهداف الادخار", headers: ["اسم الهدف",`المدّخر (${getCurrency()})`,`المستهدف (${getCurrency()})`,"نسبة الإنجاز %"], rows: (DB.savingsGoals || []).map(g => [g.name || "", Number(g.saved || 0), Number(g.target || 0), g.target > 0 ? Number(((g.saved / g.target) * 100).toFixed(1)) : 0]) },
    { name: "قوالب المهام", headers: ["اسم القالب","المهام المضمنة"], rows: (DB.taskTemplates || []).map(t => [t.name || "", (t.tasks || []).join(" | ")]) }
  ];

  const xlsxBytes = buildXlsxBytes(sheets);
  PREFS.lastBackupDate = getTodayISO();
  savePrefs();
  await saveOrShareBinaryFile(
    xlsxBytes,
    `Offices11_V21_${getTodayISO()}.xlsx`,
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "تصدير ملف Excel الحقيقي (.xlsx) — منظومة المكاتب"
  );
}

async function exportToExcelXML() {
  const hHeaders = ["التاريخ", ...DB.offices.map(o => o.name), "المتوسط المرجّح", "المنضبط ≤100%", "الموسم", "الملاحظة"];
  const hRows = Object.keys(DB.habitLogs).sort().map(d => {
    const log = DB.habitLogs[d];
    return [
      d,
      ...DB.offices.map(o => log.scores && log.scores[o.id] !== undefined ? log.scores[o.id] : ""),
      Number((getDayHabitsWeighted(d, false) || 0).toFixed(4)),
      Number((getDayHabitsWeighted(d, true) || 0).toFixed(4)),
      log.season || "عادي",
      log.note || ""
    ];
  });

  const maxT = Math.max(3, getMaxTasks());
  const tHeaders = ["التاريخ"];
  for (let i = 1; i <= maxT; i++) { tHeaders.push(`المهمة ${i}`, `إنجاز ${i}`); }
  tHeaders.push("المتوسط", "الطاقة", "سبب التعثر");

  const tRows = Object.keys(DB.taskLogs).sort().map(d => {
    const tl = DB.taskLogs[d];
    const ts = tl.tasks || [];
    const avg = getDayTasksScore(d, false);
    const row = [d];
    for (let i = 0; i < maxT; i++) {
      row.push(ts[i]?.name || "", ts[i]?.pct ?? "");
    }
    row.push(avg !== null ? Number(avg.toFixed(4)) : "", tl.energy || "", tl.blocker || "");
    return row;
  });

  const oMap = {}; DB.offices.forEach(o => oMap[o.id] = o.name);
  const rHeaders = ["المعرف","المكتب","اسم العادة","الوزن","المستوى","الطبيعة"];
  const rRows = DB.habits.map(h => [h.id, oMap[h.officeId] || "", h.name, h.weight, h.tier, h.nature]);

  const ruHeaders = ["المعرف","المكتب","الإشارة","نص القاعدة"];
  const ruRows = DB.rules.map(r => [r.id, oMap[r.officeId] || "عام", r.cue || "", r.text || ""]);

  const sHeaders = ["التاريخ","البند",`المبلغ (${getCurrency()})`,"قاعدة 24س","القرار"];
  const sRows = DB.spending.map(s => [s.date, s.item, s.amount, s.waited24h, s.decision]);
  const fHeaders = ["التاريخ","المكتب","المدة (دقيقة)","الملاحظة"];
  const fRows = (DB.focusLogs || []).map(f => [f.date || "", oMap[f.officeId] || "عام", f.minutes || 0, f.note || ""]);

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal"><Font ss:FontName="Tahoma" ss:Size="10"/></Style>
  <Style ss:ID="hdr"><Font ss:FontName="Tahoma" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#4A2C00" ss:Pattern="Solid"/></Style>
 </Styles>
 ${makeSheetXML("العادات", hHeaders, hRows)}
 ${makeSheetXML("المهام", tHeaders, tRows)}
 ${makeSheetXML("دليل العادات", rHeaders, rRows)}
 ${makeSheetXML("القواعد", ruHeaders, ruRows)}
 ${makeSheetXML("الإنفاق الذكي", sHeaders, sRows)}
 ${makeSheetXML("جلسات التركيز", fHeaders, fRows)}
</Workbook>`;

  await saveOrShareFile(
    "\uFEFF" + xml,
    `Offices11_V20_${getTodayISO()}.xls`,
    "application/vnd.ms-excel;charset=utf-8",
    "تصدير ملف Excel — منظومة المكاتب"
  );
}


window._V49_XLSX_READY = true;
