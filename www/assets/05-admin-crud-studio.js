// =========================================================================
// 9. COMPLETE CRUD OPERATIONS FOR EVERY DETAIL IN THE DATABASE
// =========================================================================
// --- OFFICES CRUD + REORDER ---
function moveOffice(idx, dir) {
  const target = idx + dir;
  if (target < 0 || target >= DB.offices.length) return;
  const tmp = DB.offices[idx];
  DB.offices[idx] = DB.offices[target];
  DB.offices[target] = tmp;
  saveDB();
  render();
}

function pickOfficeEmoji(em) {
  const inp = document.getElementById("edOffIcon");
  if (inp) inp.value = em;
  document.querySelectorAll(".emoji-btn").forEach(b => b.classList.toggle("active", b.textContent === em));
}

function openOfficeEditor(oid) {
  const isNew = !oid;
  const o = isNew
    ? { id: "", name: "", icon: "📌", axis: (DB.axesList[0] || "روحي / قلبي"), weight: 0.08, status: "نشط", shield: "", cue: "", minutes: 15 }
    : DB.offices.find(x => x.id === oid);
  if (!o) return;
  const axesOpts = [...new Set([...(DB.axesList || []), ...DB.offices.map(x => x.axis).filter(Boolean)])];
  openEditorModal(isNew ? "➕ إضافة مكتب جديد" : `✏️ تعديل: ${o.name}`, `
    <div class="field-group"><label class="flbl">اسم المكتب</label><input type="text" id="edOffName" value="${escHtml(o.name)}" placeholder="مثال: مكتب الصحة"></div>
    <div class="field-group">
      <label class="flbl">أيقونة المكتب (اختر أو اكتب أي رمز)</label>
      <input type="text" id="edOffIcon" value="${escHtml(o.icon || '📌')}" maxlength="4" style="text-align:center;font-size:18px;font-weight:700;">
      <div class="emoji-grid">${OFFICE_EMOJIS.map(em => `<button type="button" class="emoji-btn ${(o.icon||'📌')===em?'active':''}" onclick="pickOfficeEmoji('${em}')">${em}</button>`).join("")}</div>
    </div>
    <div class="row-flex field-group">
      <div><label class="flbl">المحور الاستراتيجي</label><select id="edOffAxis">${axesOpts.map(a => `<option value="${escHtml(a)}" ${o.axis===a?'selected':''}>${escHtml(a)}</option>`).join("")}</select></div>
      <div><label class="flbl">الوزن النسبي (%)</label><input type="number" id="edOffWeight" min="0.5" max="100" step="0.5" value="${Number(((o.weight||0)*100).toFixed(1))}"></div>
    </div>
    <div class="row-flex field-group">
      <div><label class="flbl">الدقائق اليومية</label><input type="number" id="edOffMin" min="0" max="600" value="${o.minutes||0}"></div>
      <div><label class="flbl">الحالة</label><select id="edOffStatus"><option value="نشط" ${o.status==='نشط'?'selected':''}>نشط</option><option value="متوقف مؤقتاً" ${o.status!=='نشط'?'selected':''}>متوقف مؤقتاً</option></select></div>
    </div>
    <div class="field-group">
      <label class="flbl">🎨 لون جانبي مميّز للمكتب (اختياري)</label>
      <div class="row-flex">
        <input type="color" id="edOffColor" value="${escHtml(o.color || '#B45309')}" style="flex:2;">
        <label style="display:flex;align-items:center;gap:5px;font-size:11.5px;flex:2;cursor:pointer;">
          <input type="checkbox" id="edOffUseColor" ${o.color ? 'checked' : ''} style="width:16px;height:16px;">
          <span>تفعيل لون مخصص</span>
        </label>
      </div>
    </div>
    <div class="field-group"><label class="flbl">⏰ الإشارة / التوقيت</label><input type="text" id="edOffCue" value="${escHtml(o.cue)}" placeholder="متى يبدأ هذا المكتب؟"></div>
    <div class="field-group"><label class="flbl">🛡️ درع الطوارئ (الحد الأدنى)</label><textarea id="edOffShield" placeholder="أصغر خطوة تحفظ السلسلة في الأيام الصعبة...">${escHtml(o.shield)}</textarea></div>
    <button class="btn full green" onclick="saveOfficeEdit('${isNew ? '' : o.id}')">💾 حفظ التغييرات</button>
  `);
}

function saveOfficeEdit(oid) {
  const name = (document.getElementById("edOffName").value || "").trim();
  const icon = (document.getElementById("edOffIcon").value || "📌").trim() || "📌";
  const axis = document.getElementById("edOffAxis").value;
  const weightPct = parseFloat(document.getElementById("edOffWeight").value);
  const minutes = parseInt(document.getElementById("edOffMin").value, 10) || 0;
  const status = document.getElementById("edOffStatus").value;
  const cue = (document.getElementById("edOffCue").value || "").trim();
  const shield = (document.getElementById("edOffShield").value || "").trim();
  const useCol = !!(document.getElementById("edOffUseColor") && document.getElementById("edOffUseColor").checked);
  const color = useCol ? ((document.getElementById("edOffColor") && document.getElementById("edOffColor").value) || "") : "";

  if (!name) { showToast("أدخل اسم المكتب"); return; }
  if (isNaN(weightPct) || weightPct <= 0 || weightPct > 100) { showToast("أدخل وزناً صحيحاً بين 0.5 و 100%"); return; }

  const weight = Math.round(weightPct * 100) / 10000;
  if (!oid) {
    const nextNum = DB.offices.length + 1;
    const newId = "O" + String(nextNum).padStart(2, "0") + "_" + String(Date.now()).slice(-3);
    DB.offices.push({ id: newId, name, icon, axis, weight, status, shield, cue, minutes, color });
    showToast("✓ تمت إضافة المكتب الجديد");
  } else {
    const o = DB.offices.find(x => x.id === oid);
    if (o) {
      o.name = name; o.icon = icon; o.axis = axis; o.weight = weight;
      o.minutes = minutes; o.status = status; o.cue = cue; o.shield = shield; o.color = color;
    }
    showToast("✓ تم تحديث بيانات المكتب");
  }
  saveDB();
  closeEditorModal();
  render();
}

function deleteOffice(oid) {
  if (DB.offices.length <= 1) { showToast("لا يمكن حذف آخر مكتب في المنظومة"); return; }
  const o = DB.offices.find(x => x.id === oid);
  if (!o) return;
  const hCount = DB.habits.filter(h => h.officeId === oid).length;
  const msg = hCount > 0
    ? `هل تريد حذف «${o.name}»؟ سيتم أيضاً حذف ${hCount} عادة مرتبطة به (تبقى السجلات التاريخية محفوظة).`
    : `هل تريد حذف مكتب «${o.name}» نهائياً؟`;
  uiConfirm(msg, () => {
    captureUndoSnapshot("حذف مكتب " + o.name);
    DB.offices = DB.offices.filter(x => x.id !== oid);
    DB.habits = DB.habits.filter(h => h.officeId !== oid);
    DB.rules = DB.rules.filter(r => r.officeId !== oid);
    saveDB();
    showUndoToast("🗑️ تم حذف المكتب");
    render();
  }, { title: "🗑️ حذف مكتب", okText: "حذف نهائي" });
}

function normalizeActiveWeights() {
  const active = getActiveOffices();
  const sum = active.reduce((s, o) => s + (o.weight || 0), 0);
  if (!active.length || sum <= 0) return;
  let running = 0;
  active.forEach((o, i) => {
    if (i === active.length - 1) {
      o.weight = Math.max(0.01, Math.round((1 - running) * 10000) / 10000);
    } else {
      o.weight = Math.round((o.weight / sum) * 10000) / 10000;
      running += o.weight;
    }
  });
  saveDB();
  showToast("⚖️ تمت موازنة أوزان المكاتب النشطة إلى 100%");
  render();
}

function toggleOfficeStatus(oid) {
  const o = DB.offices.find(x => x.id === oid);
  if (!o) return;
  o.status = (o.status === "نشط") ? "متوقف مؤقتاً" : "نشط";
  saveDB();
  showToast(`${o.name}: ${o.status}`);
  render();
}

// --- HABITS CRUD + REORDER ---
function moveHabit(hid, dir) {
  const idx = DB.habits.findIndex(x => x.id === hid);
  if (idx === -1) return;
  const officeId = DB.habits[idx].officeId;
  // Find nearest sibling in same office (or global if ALL)
  let swapIdx = -1;
  if (STATE.rulesOfficeFilter === "ALL") {
    swapIdx = idx + dir;
  } else {
    for (let j = idx + dir; j >= 0 && j < DB.habits.length; j += dir) {
      if (DB.habits[j].officeId === officeId) { swapIdx = j; break; }
    }
  }
  if (swapIdx < 0 || swapIdx >= DB.habits.length) return;
  const tmp = DB.habits[idx];
  DB.habits[idx] = DB.habits[swapIdx];
  DB.habits[swapIdx] = tmp;
  saveDB();
  render();
}

function addNewHabit() {
  const name = (document.getElementById("nhName").value || "").trim();
  const officeId = document.getElementById("nhOffice").value;
  const wPct = parseFloat(document.getElementById("nhWeight").value);
  const tier = document.getElementById("nhTier").value;
  const nature = document.getElementById("nhNature").value;
  if (!name) { showToast("أدخل اسم العادة"); return; }
  if (isNaN(wPct) || wPct <= 0) { showToast("أدخل وزناً صحيحاً للعادة"); return; }
  DB.habits.push({ id: "H" + Date.now(), officeId, name, weight: Math.round(wPct * 100) / 10000, tier, nature });
  saveDB();
  showToast("✓ أُضيفت العادة بنجاح للقاعدة");
  render();
}

function openHabitEditor(hid) {
  const h = DB.habits.find(x => x.id === hid);
  if (!h) return;
  openEditorModal("✏️ تعديل العادة", `
    <div class="field-group"><label class="flbl">اسم العادة</label><textarea id="edHabName">${escHtml(h.name)}</textarea></div>
    <div class="row-flex field-group">
      <div><label class="flbl">المكتب</label><select id="edHabOffice">${DB.offices.map(o => `<option value="${o.id}" ${h.officeId===o.id?'selected':''}>${escHtml(o.icon||'📌')} ${escHtml(o.name)}</option>`).join("")}</select></div>
      <div><label class="flbl">الوزن (%)</label><input type="number" id="edHabWeight" min="1" max="200" step="1" value="${Number(((h.weight||0.25)*100).toFixed(1))}"></div>
    </div>
    <div class="row-flex field-group">
      <div><label class="flbl">المستوى</label><select id="edHabTier">${["أساسي","معزّز","إضافي"].map(t => `<option ${h.tier===t?'selected':''}>${t}</option>`).join("")}</select></div>
      <div><label class="flbl">الطبيعة</label><select id="edHabNature">${["بنائي","وقائي"].map(n => `<option ${h.nature===n?'selected':''}>${n}</option>`).join("")}</select></div>
    </div>
    <button class="btn full green" onclick="saveHabitEdit('${h.id}')">💾 حفظ التعديل</button>
  `);
}

function saveHabitEdit(hid) {
  const h = DB.habits.find(x => x.id === hid);
  if (!h) return;
  const name = (document.getElementById("edHabName").value || "").trim();
  const officeId = document.getElementById("edHabOffice").value;
  const wPct = parseFloat(document.getElementById("edHabWeight").value);
  const tier = document.getElementById("edHabTier").value;
  const nature = document.getElementById("edHabNature").value;
  if (!name) { showToast("أدخل اسم العادة"); return; }
  if (isNaN(wPct) || wPct <= 0) { showToast("أدخل وزناً صحيحاً"); return; }
  h.name = name; h.officeId = officeId; h.weight = Math.round(wPct * 100) / 10000;
  h.tier = tier; h.nature = nature;
  saveDB();
  closeEditorModal();
  showToast("✓ تم تعديل العادة");
  render();
}

function deleteHabit(hid) {
  const h = DB.habits.find(x => x.id === hid);
  if (!h) return;
  uiConfirm(`حذف العادة: «${shortHabitName(h.name)}»؟`, () => {
    captureUndoSnapshot("حذف عادة");
    DB.habits = DB.habits.filter(x => x.id !== hid);
    saveDB();
    showUndoToast("🗑️ تم حذف العادة");
    render();
  }, { title: "🗑️ حذف عادة", okText: "حذف" });
}

// --- RULES CRUD ---
function openRuleEditor(rid) {
  const isNew = !rid;
  const r = isNew ? { id: "", officeId: DB.offices[0]?.id || "", text: "", cue: "" } : DB.rules.find(x => x.id === rid);
  if (!r) return;
  openEditorModal(isNew ? "➕ إضافة قاعدة جديدة" : "✏️ تعديل القاعدة", `
    <div class="field-group"><label class="flbl">المكتب</label><select id="edRuleOffice">${DB.offices.map(o => `<option value="${o.id}" ${r.officeId===o.id?'selected':''}>${escHtml(o.icon||'📌')} ${escHtml(o.name)}</option>`).join("")}</select></div>
    <div class="field-group"><label class="flbl">⏰ الإشارة / الموقف</label><input type="text" id="edRuleCue" value="${escHtml(r.cue)}" placeholder="مثال: عند الأذان"></div>
    <div class="field-group"><label class="flbl">نص القاعدة</label><textarea id="edRuleText" placeholder="اكتب القاعدة بوضوح...">${escHtml(r.text)}</textarea></div>
    <button class="btn full green" onclick="saveRuleEdit('${isNew ? '' : r.id}')">💾 حفظ القاعدة</button>
  `);
}

function saveRuleEdit(rid) {
  const officeId = document.getElementById("edRuleOffice").value;
  const cue = (document.getElementById("edRuleCue").value || "").trim();
  const text = (document.getElementById("edRuleText").value || "").trim();
  if (!text) { showToast("أدخل نص القاعدة"); return; }
  if (!rid) {
    DB.rules.unshift({ id: "R" + Date.now(), officeId, cue: cue || "عام", text });
    showToast("✓ تمت إضافة القاعدة");
  } else {
    const r = DB.rules.find(x => x.id === rid);
    if (r) { r.officeId = officeId; r.cue = cue || "عام"; r.text = text; }
    showToast("✓ تم تحديث القاعدة");
  }
  saveDB();
  closeEditorModal();
  render();
}

function deleteRule(rid) {
  uiConfirm("هل تريد حذف هذه القاعدة؟", () => {
    captureUndoSnapshot("حذف قاعدة");
    DB.rules = DB.rules.filter(x => x.id !== rid);
    saveDB();
    showUndoToast("🗑️ تم حذف القاعدة");
    render();
  }, { title: "🗑️ حذف قاعدة", okText: "حذف" });
}

// --- SPENDING CRUD ---
function addSpendingItem() {
  if (!guardDoubleTap("addSpending")) return;
  const item = (document.getElementById("spItem").value || "").trim();
  const rawAmt = parseFloat(document.getElementById("spAmt").value) || 0;
  const curMode = (document.getElementById("spCurMode") && document.getElementById("spCurMode").value) || "base";
  const category = (document.getElementById("spCat") && document.getElementById("spCat").value) || "أساسيات";
  const waited24h = document.getElementById("sp24").value;
  const decision = document.getElementById("spDec").value;
  if (!item || rawAmt <= 0) { showToast("أدخل اسم البند ومبلغاً أكبر من صفر"); return; }
  const fx = Number(DB.settings.fxRate) || 170;
  const amount = curMode === "local" ? Math.round((rawAmt / fx) * 100) / 100 : rawAmt;
  const _spNew = {
    id: "S" + Date.now(),
    date: STATE.selectedDate,
    createdAt: Date.now(),
    item,
    amount,
    category,
    waited24h,
    decision
  };
  DB.spending.unshift(_spNew);
  saveDB();
  scheduleSpend24hNotif(_spNew);
  hapticTap("success");
  showToast(curMode === "local" ? `✓ سُجّل البند (${amount} ${getCurrency()} بعد التحويل)` : "✓ أُضيف البند لسجل الإنفاق الذكي");
  render();
}

function openSpendingEditor(sid) {
  const s = DB.spending.find(x => x.id === sid);
  if (!s) return;
  openEditorModal("✏️ تعديل بند الإنفاق", `
    <div class="field-group"><label class="flbl">اسم البند</label><input type="text" id="edSpItem" value="${escHtml(s.item)}"></div>
    <div class="row-flex field-group">
      <div><label class="flbl">المبلغ (${escHtml(getCurrency())})</label><input type="number" id="edSpAmt" min="0.1" step="0.5" value="${s.amount}"></div>
      <div><label class="flbl">التاريخ</label><input type="text" id="edSpDate" value="${escHtml(s.date)}"></div>
    </div>
    <div class="row-flex field-group">
      <div><label class="flbl">انتظرت 24 ساعة؟</label><select id="edSp24"><option value="نعم" ${s.waited24h==='نعم'?'selected':''}>نعم</option><option value="لا" ${s.waited24h==='لا'?'selected':''}>لا</option></select></div>
      <div><label class="flbl">القرار</label><select id="edSpDec">${["إلغاء","تأجيل","شراء"].map(d => `<option ${s.decision===d?'selected':''}>${d}</option>`).join("")}</select></div>
    </div>
    <button class="btn full green" onclick="saveSpendingEdit('${s.id}')">💾 حفظ التعديل</button>
  `);
}

function saveSpendingEdit(sid) {
  const s = DB.spending.find(x => x.id === sid);
  if (!s) return;
  const item = (document.getElementById("edSpItem").value || "").trim();
  const amount = parseFloat(document.getElementById("edSpAmt").value) || 0;
  const date = (document.getElementById("edSpDate").value || "").trim() || s.date;
  const waited24h = document.getElementById("edSp24").value;
  const decision = document.getElementById("edSpDec").value;
  if (!item || amount <= 0) { showToast("أدخل اسماً ومبلغاً صحيحاً"); return; }
  s.item = item; s.amount = amount; s.date = date; s.waited24h = waited24h; s.decision = decision;
  saveDB();
  closeEditorModal();
  showToast("✓ تم تحديث بند الإنفاق");
  render();
}

function deleteSpending(sid) {
  uiConfirm("حذف هذا البند من سجل الإنفاق؟", () => {
    captureUndoSnapshot("حذف بند إنفاق");
    cancelSpend24hNotif(sid);
    DB.spending = DB.spending.filter(x => x.id !== sid);
    saveDB();
    showUndoToast("🗑️ تم حذف البند");
    render();
  }, { title: "🗑️ حذف بند إنفاق", okText: "حذف" });
}

// --- PROPOSALS CRUD ---
function addProposal() {
  const name = (document.getElementById("prName").value || "").trim();
  const officeId = document.getElementById("prOffice").value;
  const impact = Number(document.getElementById("prImpact").value) || 3;
  const ease = Number(document.getElementById("prEase").value) || 3;
  if (!name) { showToast("أدخل اسم العادة المقترحة"); return; }
  DB.proposals.unshift({ id: "P" + Date.now(), name, officeId, impact, ease, priority: impact * ease });
  saveDB();
  showToast("✓ أُضيفت العادة المقترحة");
  render();
}

function openProposalEditor(pid) {
  const p = DB.proposals.find(x => x.id === pid);
  if (!p) return;
  openEditorModal("✏️ تعديل عادة مقترحة", `
    <div class="field-group"><label class="flbl">اسم العادة</label><input type="text" id="edPrName" value="${escHtml(p.name)}"></div>
    <div class="field-group"><label class="flbl">المكتب</label><select id="edPrOffice">${DB.offices.map(o => `<option value="${o.id}" ${p.officeId===o.id?'selected':''}>${escHtml(o.name)}</option>`).join("")}</select></div>
    <div class="row-flex field-group">
      <div><label class="flbl">الأثر (1–5)</label><input type="number" id="edPrImpact" min="1" max="5" value="${p.impact}"></div>
      <div><label class="flbl">السهولة (1–5)</label><input type="number" id="edPrEase" min="1" max="5" value="${p.ease}"></div>
    </div>
    <button class="btn full green" onclick="saveProposalEdit('${p.id}')">💾 حفظ التعديل</button>
  `);
}

function saveProposalEdit(pid) {
  const p = DB.proposals.find(x => x.id === pid);
  if (!p) return;
  const name = (document.getElementById("edPrName").value || "").trim();
  const officeId = document.getElementById("edPrOffice").value;
  const impact = Number(document.getElementById("edPrImpact").value) || 3;
  const ease = Number(document.getElementById("edPrEase").value) || 3;
  if (!name) { showToast("أدخل اسم العادة"); return; }
  p.name = name; p.officeId = officeId; p.impact = impact; p.ease = ease; p.priority = impact * ease;
  saveDB();
  closeEditorModal();
  showToast("✓ تم تعديل المقترح");
  render();
}

function promoteProposal(pid) {
  const idx = DB.proposals.findIndex(p => p.id === pid);
  if (idx === -1) return;
  const p = DB.proposals[idx];
  DB.habits.push({
    id: "H" + (DB.habits.length + 1) + "_" + String(Date.now()).slice(-3),
    officeId: p.officeId, name: p.name, weight: 0.25, tier: "معزّز", nature: "بنائي"
  });
  DB.proposals.splice(idx, 1);
  saveDB();
  showToast("🚀 تم اعتماد العادة وإضافتها للمكتب!");
  render();
}

function deleteProposal(pid) {
  uiConfirm("حذف هذه العادة المقترحة؟", () => {
    captureUndoSnapshot("حذف عادة مقترحة");
    DB.proposals = DB.proposals.filter(x => x.id !== pid);
    saveDB();
    showUndoToast("🗑️ تم حذف المقترح");
    render();
  }, { title: "🗑️ حذف مقترح", okText: "حذف" });
}

// --- CUSTOM LISTS, AXES & ALIASES CRUD ---
function addAxisItem() {
  const val = (document.getElementById("newAxisInp").value || "").trim();
  if (!val) { showToast("أدخل اسم المحور"); return; }
  if (DB.axesList.includes(val)) { showToast("هذا المحور موجود بالفعل"); return; }
  DB.axesList.push(val);
  saveDB();
  showToast("✓ تمت إضافة المحور");
  render();
}

function renameAxisItem(idx) {
  const oldName = DB.axesList[idx];
  if (!oldName) return;
  openEditorModal("✏️ تعديل اسم المحور", `
    <div class="field-group"><label class="flbl">اسم المحور الجديد</label><input type="text" id="edAxisName" value="${escHtml(oldName)}"></div>
    <div class="small-note" style="margin-bottom:10px;">سيتم تحديث اسم المحور تلقائياً في جميع المكاتب المرتبطة به.</div>
    <button class="btn full green" onclick="confirmRenameAxis(${idx})">💾 حفظ</button>
  `);
}

function confirmRenameAxis(idx) {
  const oldName = DB.axesList[idx];
  const newName = (document.getElementById("edAxisName").value || "").trim();
  if (!newName) { showToast("أدخل اسماً صالحاً"); return; }
  DB.axesList[idx] = newName;
  DB.offices.forEach(o => { if (o.axis === oldName) o.axis = newName; });
  saveDB();
  closeEditorModal();
  showToast("✓ تم تحديث المحور");
  render();
}

function deleteAxisItem(idx) {
  if (DB.axesList.length <= 1) { showToast("يجب إبقاء محور واحد على الأقل"); return; }
  const name = DB.axesList[idx];
  uiConfirm(`حذف المحور «${name}»؟`, () => {
    captureUndoSnapshot("حذف محور");
    DB.axesList.splice(idx, 1);
    saveDB();
    showUndoToast("🗑️ تم حذف المحور");
    render();
  }, { title: "🗑️ حذف محور", okText: "حذف" });
}

function addListEntry(listKey, inputId) {
  const val = (document.getElementById(inputId).value || "").trim();
  if (!val) { showToast("أدخل النص أولاً"); return; }
  if (!DB.lists[listKey]) DB.lists[listKey] = [];
  if (DB.lists[listKey].includes(val)) { showToast("العنصر موجود مسبقاً"); return; }
  DB.lists[listKey].push(val);
  saveDB();
  showToast("✓ تمت الإضافة");
  render();
}

function deleteListEntry(listKey, idx) {
  if (!DB.lists[listKey] || DB.lists[listKey].length <= 1) { showToast("يجب إبقاء عنصر واحد على الأقل"); return; }
  DB.lists[listKey].splice(idx, 1);
  saveDB();
  showToast("🗑️ تم الحذف");
  render();
}

function addAliasEntry() {
  const shortN = (document.getElementById("alShort").value || "").trim();
  const targetN = document.getElementById("alTarget").value;
  if (!shortN || !targetN) { showToast("أدخل الاسم المختصر واختر العادة الرسمية"); return; }
  if (!DB.aliasMap) DB.aliasMap = {};
  DB.aliasMap[shortN] = targetN;
  saveDB();
  showToast("✓ تم ربط المرادف بنجاح");
  render();
}

function deleteAliasEntryByIdx(idx) {
  const keys = Object.keys(DB.aliasMap || {});
  const k = keys[idx];
  if (!k) return;
  delete DB.aliasMap[k];
  saveDB();
  showToast("🗑️ تم حذف المرادف");
  render();
}

// --- HISTORICAL LOGS MANAGER ---
function deleteHistoricalDay(ds) {
  uiConfirm(`حذف سجل يوم ${ds} (العادات والمهام) نهائياً؟`, () => {
    captureUndoSnapshot("حذف سجل " + ds);
    delete DB.habitLogs[ds];
    delete DB.taskLogs[ds];
    saveDB();
    showUndoToast(`🗑️ تم حذف سجل ${ds}`);
    render();
  }, { title: "🗑️ حذف سجل يوم", okText: "حذف" });
}

// --- APPEARANCE & ICON STUDIO OPERATIONS ---
// --- NATIVE ANDROID HOME SCREEN ICON & NAME SWITCHER (10 PRESETS) ---
function getLauncherSwitchPlugin() {
  const cap = window.Capacitor;
  if (!cap || typeof cap.isNativePlatform !== "function" || !cap.isNativePlatform()) return null;
  return (cap.Plugins && cap.Plugins.LauncherSwitch) ? cap.Plugins.LauncherSwitch : null;
}

async function refreshActiveLauncherAlias() {
  const plug = getLauncherSwitchPlugin();
  if (!plug) return;
  try {
    const res = await plug.getCurrent();
    if (res && res.alias) {
      PREFS.activeLauncherAlias = res.alias;
      savePrefs();
      if (STATE.tab === "rules" && STATE.rulesSubTab === "appearance") render();
    }
  } catch (e) {}
}

function toggleSyncInternalLauncher(checked) {
  PREFS.syncInternalWithLauncher = !!checked;
  savePrefs();
}

async function applyHomeLauncherPreset(alias) {
  const preset = LAUNCHER_PRESETS.find(p => p.alias === alias);
  if (!preset) return;
  if (PREFS.activeLauncherAlias === alias && getLauncherSwitchPlugin()) {
    showToast("هذه الأيقونة مفعّلة حالياً بالفعل ✓");
    return;
  }

  const plug = getLauncherSwitchPlugin();
  if (!plug) {
    // Browser preview fallback: update internal logo + title so user can still preview
    PREFS.activeLauncherAlias = alias;
    if (PREFS.syncInternalWithLauncher) {
      PREFS.appIconId = preset.iconId;
      PREFS.customLogoDataUrl = "";
      PREFS.appTitle = preset.label;
    }
    savePrefs();
    showToast(`✓ معاينة داخلية فقط (التغيير الخارجي يعمل داخل تطبيق أندرويد ${APP_VERSION_SHORT})`);
    render();
    return;
  }

  const okConfirm = await uiConfirmAsync(
    `تغيير أيقونة واسم التطبيق على شاشة الهاتف إلى «${preset.label}»؟\n\n` +
    `• ستبقى جميع بياناتك وسجلاتك محفوظة 100% دون أي مسح.\n` +
    `• سيُحدّث نظام أندرويد الشاشة الرئيسية خلال 3 إلى 5 ثوانٍ وقد يُغلق التطبيق مؤقتاً لإتمام التبديل.`,
    { title: "📱 تبديل أيقونة الشاشة الرئيسية", okText: "نعم، بدّل الأيقونة", danger: false }
  );
  if (!okConfirm) return;

  // Save everything cleanly before Android refreshes the launcher component
  PREFS.activeLauncherAlias = alias;
  if (PREFS.syncInternalWithLauncher) {
    PREFS.appIconId = preset.iconId;
    PREFS.customLogoDataUrl = "";
    PREFS.appTitle = preset.label;
  }
  saveDB(true);
  savePrefs();

  try {
    await plug.setAlias({ alias: alias });
    showToast(`✓ تم التبديل إلى «${preset.label}» — تتحدّث الشاشة الرئيسية خلال ثوانٍ`);
    render();
  } catch (err) {
    showToast("⚠ تعذّر تبديل الأيقونة: " + (err && err.message ? err.message : err));
  }
}

function setPalettePref(pal) {
  PREFS.palette = pal;
  PREFS.uiStylePreset = "classic_palette";
  savePrefs();
  showToast("🎨 تم تطبيق لوحة الألوان");
  render();
}

function setCustomColorPref(which, hex) {
  PREFS.palette = "custom";
  PREFS.uiStylePreset = "classic_palette";
  if (which === "primary") PREFS.customPrimary = hex;
  else PREFS.customAccent = hex;
  savePrefs();
  render();
}

function selectAppIcon(iconId) {
  PREFS.appIconId = iconId;
  PREFS.customLogoDataUrl = "";
  savePrefs();
  showToast("✓ تم تغيير شعار التطبيق الداخلي");
  render();
}

function uploadCustomLogo(evt) {
  const file = evt.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const img = new Image();
    img.onload = () => {
      const compressed = (typeof v49CompressLogoCanvas === "function")
        ? v49CompressLogoCanvas(img, false)
        : (() => {
            const c = document.createElement("canvas"); c.width = 256; c.height = 256;
            const ms = Math.min(img.width, img.height);
            c.getContext("2d").drawImage(img, (img.width - ms)/2, (img.height - ms)/2, ms, ms, 0, 0, 256, 256);
            return { dataUrl: c.toDataURL("image/webp", 0.8), kb: 0 };
          })();
      PREFS.customLogoDataUrl = compressed.dataUrl;
      savePrefs();
      showToast(`✓ تم ضغط وتعيين شعارك (${compressed.kb || "<40"}KB)`);
      render();
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
  evt.target.value = "";
}

function clearCustomLogo() {
  PREFS.customLogoDataUrl = "";
  savePrefs();
  showToast("✓ تم الرجوع للشعار المتجهي");
  render();
}

function saveAppIdentity() {
  const t = (document.getElementById("prefAppTitle").value || "").trim();
  const s = (document.getElementById("prefAppSub").value || "").trim();
  if (!t) { showToast("أدخل عنوان التطبيق"); return; }
  PREFS.appTitle = t;
  PREFS.appSub = s;
  savePrefs();
  showToast("✓ تم حفظ عنوان وهوية التطبيق");
  render();
}

function setFontSizePref(sz) {
  PREFS.fontSize = sz;
  savePrefs();
  render();
}

function setDensityPref(d) {
  PREFS.density = d;
  savePrefs();
  render();
}

function setDefaultMetricPref(m) {
  PREFS.defaultMetric = m;
  STATE.metricMode = m;
  savePrefs();
  render();
}

// --- GOVERNANCE & PIN OPERATIONS ---
function saveGovernanceSettings() {
  const hwPct = parseInt(document.getElementById("setHabW").value, 10);
  const targetPct = parseInt(document.getElementById("setTarget").value, 10);
  const streakPct = parseInt(document.getElementById("setStreak").value, 10);
  const exemptQ = parseInt(document.getElementById("setExempt").value, 10);
  const maxT = parseInt(document.getElementById("setMaxTasks").value, 10);
  const revDay = parseInt(document.getElementById("setRevDay").value, 10);
  const currency = (document.getElementById("setCurrency").value || "$").trim() || "$";
  const remindD = parseInt(document.getElementById("setBackupRemind").value, 10) || 0;

  if (isNaN(hwPct) || hwPct < 10 || hwPct > 90) { showToast("وزن العادات يجب أن يكون بين 10% و 90%"); return; }
  if (isNaN(targetPct) || targetPct < 40 || targetPct > 150) { showToast("هدف المكتب يجب أن يكون بين 40% و 150%"); return; }
  if (isNaN(streakPct) || streakPct < 40 || streakPct > 120) { showToast("عتبة السلسلة يجب أن تكون بين 40% و 120%"); return; }
  if (isNaN(exemptQ) || exemptQ < 0 || exemptQ > 15) { showToast("حصة الإعفاء يجب أن تكون بين 0 و 15"); return; }
  if (isNaN(maxT) || maxT < 1 || maxT > 7) { showToast("عدد المهام اليومية بين 1 و 7"); return; }

  DB.settings.habitsWeight = hwPct / 100;
  DB.settings.tasksWeight = (100 - hwPct) / 100;
  DB.settings.officeTarget = targetPct / 100;
  DB.settings.streakThreshold = streakPct / 100;
  DB.settings.monthlyExemptQuota = exemptQ;
  DB.settings.maxTasksPerDay = maxT;
  DB.settings.reviewDay = revDay;
  DB.settings.currency = currency;
  DB.settings.backupRemindDays = remindD;
  DB.settings.lastGovernanceEdit = getTodayISO();
  saveDB();
  if (PREFS.notifEnabled && PREFS.notifReviewOn) saveAndScheduleNotifications(false);
  showToast("✓ تم حفظ جميع معايير الحوكمة بنجاح");
  render();
}

function toggleLockOnResumePref(checked) {
  PREFS.lockOnResume = !!checked;
  savePrefs();
}

function openSetPinModal() {
  const changing = PREFS.pinEnabled && PREFS.pinHash;
  openEditorModal(changing ? "🔑 تغيير رمز القفل (PIN)" : "🔐 تفعيل قفل التطبيق (PIN)", `
    <div class="shield-box">تأكد من حفظ الرمز جيداً؛ القفل محلي بالكامل على هاتفك ولا يرتبط بأي حساب خارجي.</div>
    ${changing ? `<div class="field-group"><label class="flbl">الرمز الحالي</label><input type="password" inputmode="numeric" maxlength="6" id="pinOld" placeholder="أدخل الرمز الحالي"></div>` : ""}
    <div class="field-group"><label class="flbl">الرمز الجديد (4 إلى 6 أرقام)</label><input type="password" inputmode="numeric" maxlength="6" id="pinNew1" placeholder="مثال: 1234"></div>
    <div class="field-group"><label class="flbl">تأكيد الرمز الجديد</label><input type="password" inputmode="numeric" maxlength="6" id="pinNew2" placeholder="أعد كتابة الرمز"></div>
    <button class="btn full green" onclick="saveNewPin()">✓ حفظ وتفعيل القفل</button>
  `);
}

async function saveNewPin() {
  const changing = PREFS.pinEnabled && PREFS.pinHash;
  if (changing) {
    const oldP = (document.getElementById("pinOld").value || "").trim();
    const okOld = await verifySecretAsync(oldP, PREFS.pinHash, "pinHash");
    if (!okOld) { showToast("✕ الرمز الحالي غير صحيح"); return; }
  }
  const p1 = (document.getElementById("pinNew1").value || "").trim();
  const p2 = (document.getElementById("pinNew2").value || "").trim();
  if (!/^\d{4,6}$/.test(p1)) { showToast("يجب أن يكون الرمز من 4 إلى 6 أرقام إنجليزية فقط"); return; }
  if (p1 !== p2) { showToast("✕ الرمزان غير متطابقين"); return; }

  PREFS.pinEnabled = true;
  PREFS.pinHash = await hashSecretAsync(p1);
  PREFS.pinLen = p1.length;
  savePrefs();
  closeEditorModal();
  showToast("🔐 تم تفعيل قفل PIN بتشفير PBKDF2");
  render();
}

function openDisablePinModal() {
  openEditorModal("🔓 تعطيل قفل التطبيق", `
    <div class="field-group"><label class="flbl">أدخل الرمز السري الحالي للتأكيد</label><input type="password" inputmode="numeric" maxlength="6" id="pinDisCur" placeholder="الرمز الحالي"></div>
    <button class="btn full red" onclick="confirmDisablePin()">تعطيل القفل الآن</button>
  `);
}

async function confirmDisablePin() {
  const cur = (document.getElementById("pinDisCur").value || "").trim();
  const ok = await verifySecretAsync(cur, PREFS.pinHash);
  if (!ok) { showToast("✕ الرمز غير صحيح"); return; }
  PREFS.pinEnabled = false;
  PREFS.pinHash = "";
  savePrefs();
  closeEditorModal();
  showToast("🔓 تم تعطيل قفل PIN");
  render();
}

async function enableBiometricLock() {
  const st = await checkNativeBiometricStatus();
  if (!st.supported) {
    showToast("⚠ البصمة/قفل الشاشة غير متاح هنا (" + (st.reason || "يحتاج أندرويد مع قفل شاشة مفعّل") + ")");
    return;
  }
  try {
    const ok = await runNativeBiometricPrompt("تأكيد تفعيل قفل بصمة الشاشة ونمط الهاتف");
    if (ok) {
      PREFS.bioEnabled = true;
      savePrefs();
      showToast("👆 تم تفعيل قفل بصمة الشاشة وقفل الهاتف بنجاح!");
      render();
    }
  } catch (err) {
    showToast("لم يكتمل التحقق — لم يتم تفعيل البصمة");
  }
}

async function disableBiometricLock() {
  if (getNativeBiometricPlugin()) {
    try {
      await runNativeBiometricPrompt("تأكيد إيقاف قفل البصمة");
    } catch (err) {
      showToast("تم الإلغاء — بقي قفل البصمة مفعّلاً");
      return;
    }
  }
  PREFS.bioEnabled = false;
  savePrefs();
  showToast("🔓 تم إيقاف قفل البصمة");
  render();
}

function openSetPatternModal() {
  PATTERN_SETUP_STATE = { step: 1, firstSeq: "", currentSeq: [] };
  openEditorModal("🔗 رسم نمط القفل الجديد (9 نقاط)", `
    <div class="shield-box" id="patSetupHint"><b>الخطوة 1 من 2:</b> ارسم نمطاً يربط بين <b>4 نقاط على الأقل</b> بإصبعك.</div>
    <div class="pattern-wrap pattern-modal-wrap" id="setupPatternWrap">
      <svg class="pattern-svg" id="setupPatternSvg" viewBox="0 0 244 244"></svg>
      <div class="pattern-grid" id="setupPatternGrid"></div>
    </div>
    <div class="small-note" style="text-align:center;" id="patSetupErr"></div>
  `);
  setTimeout(() => {
    mountPatternBoard("setupPatternWrap", "setupPatternSvg", "setupPatternGrid", handleSetupPatternComplete, "#B45309");
  }, 40);
}

function handleSetupPatternComplete(seqStr, len) {
  const hint = document.getElementById("patSetupHint");
  const err = document.getElementById("patSetupErr");
  if (len < 4) {
    if (err) err.textContent = "⚠ اربط 4 نقاط على الأقل";
    return false;
  }
  if (PATTERN_SETUP_STATE.step === 1) {
    PATTERN_SETUP_STATE.step = 2;
    PATTERN_SETUP_STATE.firstSeq = seqStr;
    if (hint) hint.innerHTML = "<b>الخطوة 2 من 2:</b> أعد رسم <b>نفس النمط</b> للتأكيد.";
    if (err) err.textContent = "✓ ممتاز — أعد رسمه الآن للتأكيد";
    return true;
  }
  if (seqStr !== PATTERN_SETUP_STATE.firstSeq) {
    PATTERN_SETUP_STATE.step = 1;
    PATTERN_SETUP_STATE.firstSeq = "";
    if (hint) hint.innerHTML = "<b>الخطوة 1 من 2:</b> لم يتطابق النمطان — ارسم النمط من جديد.";
    if (err) err.textContent = "✕ النمطان غير متطابقين";
    return false;
  }
  hashSecretAsync("pat_" + seqStr).then(h => {
    PREFS.patternEnabled = true;
    PREFS.patternHash = h;
    savePrefs();
    closeEditorModal();
    showToast("🔗 تم حفظ وتفعيل نمط القفل بتشفير PBKDF2!");
    render();
  });
  return true;
}

function disablePatternLock() {
  uiConfirm("هل تريد تعطيل نمط النقاط المرسوم؟", () => {
    PREFS.patternEnabled = false;
    PREFS.patternHash = "";
    savePrefs();
    showToast("🔓 تم تعطيل نمط القفل");
    render();
  }, { title: "🔓 تعطيل نمط القفل", okText: "تعطيل" });
}

// =========================================================================
// 10. RENDER: TAB 5 — FULL ADMIN, STUDIO, DATABASE, SETTINGS & SYNC
// =========================================================================
const ADMIN_GROUPS_V36 = [
  {
    id: "structure", label: "🏛️ البناء والهيكل",
    tabs: () => [
      ["offices", `🏛️ المكاتب (${DB.offices.length})`],
      ["habits", `✅ العادات (${DB.habits.length})`],
      ["rules", `⚖️ القواعد (${DB.rules.length})`],
      ["proposals", `🌱 المقترحة (${(DB.proposals||[]).length})`],
      ["lists", "🧩 القوائم والمرادفات"]
    ]
  },
  {
    id: "records", label: "📂 السجل والمال",
    tabs: () => [
      ["spending", "💰 الإنفاق والادخار"],
      ["logs", "📅 السجل التاريخي"]
    ]
  },
  {
    id: "system", label: "⚙️ التخصيص والنظام",
    tabs: () => [
      ["appearance", "🎨 العرض والأيقونات"],
      ["audio_hub", "🔊 الصوت والودجت"],
      ["settings", "🔐 الحوكمة والأمان"],
      ["cloud", "☁️ سحابة غوغل"],
      ["sync", "📤 Excel والنسخ"]
    ]
  }
];

function selectAdminGroup(groupId) {
  const g = ADMIN_GROUPS_V36.find(x => x.id === groupId);
  if (!g) return;
  const tabs = g.tabs();
  if (!tabs.some(([k]) => k === STATE.rulesSubTab)) {
    STATE.rulesSubTab = tabs[0][0];
  }
  render();
}

function renderRules() {
  const sub = STATE.rulesSubTab || "offices";
  const activeGroup = ADMIN_GROUPS_V36.find(g => g.tabs().some(([k]) => k === sub)) || ADMIN_GROUPS_V36[0];
  const groupTabs = activeGroup.tabs();

  let html = `<div class="card rules-tabs-wrap">
    <div class="rules-group-seg">
      ${ADMIN_GROUPS_V36.map(g => `<button type="button" class="rules-group-btn ${g.id===activeGroup.id?'active':''}" onclick="selectAdminGroup('${g.id}')">${g.label}</button>`).join("")}
    </div>
    <div class="rules-sub-chips">
      ${groupTabs.map(([k,l]) => `<button type="button" class="chip ${sub===k?'active':''}" onclick="STATE.rulesSubTab='${k}';render()">${l}</button>`).join("")}
    </div>
  </div>`;

  if (sub === "offices") {
    const wSum = DB.offices.filter(o=>o.status==="نشط").reduce((s,o)=>s+(o.weight||0),0);
    const wBalanced = Math.abs(wSum - 1) < 0.005;
    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">🏛️ إدارة المكاتب (${DB.offices.length})</h3>
        <button class="btn sm green" onclick="openOfficeEditor(null)">+ مكتب جديد</button>
      </div>
      <div class="weight-bar-wrap">
        <div class="weight-bar-meta">
          <span class="badge ${wBalanced?'green':'red'}">مجموع الأوزان النشطة: ${fmtPct(wSum,1)}</span>
          ${!wBalanced ? `<button class="btn xs secondary" onclick="normalizeActiveWeights()">⚖️ موازنة تلقائية لـ 100%</button>` : `<span style="color:var(--green);font-size:11px;">✓ متوازن 100%</span>`}
        </div>
        <div class="prog-wrap"><div class="prog-fill" style="width:${Math.min(100, Math.round(wSum * 100))}%;${wBalanced ? 'background:var(--green);' : 'background:var(--red);'}"></div></div>
      </div>
      ${DB.offices.map((o, idx) => `
        <div class="list-item" style="cursor:default;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
            <div>
              <b>${escHtml(o.icon || '📌')} ${escHtml(o.name)}</b> <span class="badge">${fmtPct(o.weight,1)}</span>
              <div class="small-note">${escHtml(o.axis)} • ${o.minutes||0}د • ${escHtml(o.id)}</div>
            </div>
            <button class="btn xs ${o.status==='نشط'?'green':'secondary'}" onclick="toggleOfficeStatus('${o.id}')">${escHtml(o.status)}</button>
          </div>
          <div class="item-actions">
            <button class="btn xs secondary" onclick="openOfficeEditor('${o.id}')">✏️ تعديل</button>
            <button class="btn xs secondary" onclick="moveOffice(${idx},-1)" ${idx===0?'disabled style="opacity:0.4"':''}>▲</button>
            <button class="btn xs secondary" onclick="moveOffice(${idx},1)" ${idx===DB.offices.length-1?'disabled style="opacity:0.4"':''}>▼</button>
            <button class="btn xs red" onclick="deleteOffice('${o.id}')">🗑️ حذف</button>
          </div>
        </div>
      `).join("")}
    </div>`;
  } else if (sub === "habits") {
    const oMap = {}; DB.offices.forEach(o => oMap[o.id] = (o.icon ? o.icon + " " : "") + o.name);
    const q = (STATE.habitsSearch || "").trim().toLowerCase();
    const list = DB.habits.filter(h => (STATE.rulesOfficeFilter === "ALL" || h.officeId === STATE.rulesOfficeFilter) && (!q || h.name.toLowerCase().includes(q)));
    const listWSum = list.reduce((s, h) => s + (h.weight || 0), 0);
    html += `<div class="card">
      <div class="card-head"><h3 class="card-title">➕ إضافة عادة جديدة للقاعدة</h3></div>
      <div style="display:grid;gap:7px;">
        <input type="text" id="nhName" placeholder="اسم العادة الجديدة...">
        <div class="row-flex">
          <select id="nhOffice">${DB.offices.map(o => `<option value="${o.id}">${escHtml(o.icon||'📌')} ${escHtml(o.name)}</option>`).join("")}</select>
          <input type="number" id="nhWeight" min="1" max="200" step="5" value="50" placeholder="الوزن %">
        </div>
        <div class="row-flex">
          <select id="nhTier"><option>أساسي</option><option>معزّز</option><option>إضافي</option></select>
          <select id="nhNature"><option>بنائي</option><option>وقائي</option></select>
        </div>
        <button class="btn full green" onclick="addNewHabit()">حفظ العادة في القاعدة</button>
      </div>
    </div>
    <div class="card">
      <div class="card-head">
        <h3 class="card-title">📚 دليل العادات (${list.length}) ${STATE.rulesOfficeFilter!=='ALL'?`<span class="badge muted">المجموع ${fmtPct(listWSum,0)}</span>`:''}</h3>
        <select style="width:145px;padding:5px;" onchange="STATE.rulesOfficeFilter=this.value;render()">
          <option value="ALL">كل المكاتب</option>
          ${DB.offices.map(o => `<option value="${o.id}" ${STATE.rulesOfficeFilter===o.id?'selected':''}>${escHtml(o.name)}</option>`).join("")}
        </select>
      </div>
      <input type="text" id="srchHabitsAdm" placeholder="🔍 ابحث باسم العادة..." value="${escHtml(STATE.habitsSearch)}" oninput="STATE.habitsSearch=this.value;renderKeepFocus('srchHabitsAdm')" style="margin-bottom:8px;">
      ${list.map(h => `<div class="list-item" style="cursor:default;">
        <div style="display:flex;justify-content:space-between;gap:6px;">
          <b>${escHtml(h.name)}</b>
          <span class="badge">${fmtPct(h.weight,0)}</span>
        </div>
        <div class="small-note">${escHtml(oMap[h.officeId]||'—')} • ${escHtml(h.tier)} • ${escHtml(h.nature)}</div>
        <div class="item-actions">
          <button class="btn xs secondary" onclick="openHabitEditor('${h.id}')">✏️ تعديل</button>
          <button class="btn xs secondary" onclick="moveHabit('${h.id}',-1)">▲</button>
          <button class="btn xs secondary" onclick="moveHabit('${h.id}',1)">▼</button>
          <button class="btn xs red" onclick="deleteHabit('${h.id}')">🗑️ حذف</button>
        </div>
      </div>`).join("") || `<div class="small-note">لا توجد عادات مطابقة.</div>`}
    </div>`;
  } else if (sub === "rules") {
    const oMap = {}; DB.offices.forEach(o => oMap[o.id] = (o.icon ? o.icon + " " : "") + o.name);
    const q = (STATE.rulesSearch || "").trim().toLowerCase();
    const list = DB.rules.filter(r => !q || (r.text||"").toLowerCase().includes(q) || (r.cue||"").toLowerCase().includes(q));
    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">⚖️ شجرة القواعد (${list.length})</h3>
        <button class="btn sm green" onclick="openRuleEditor(null)">+ قاعدة جديدة</button>
      </div>
      <input type="text" id="srchRulesAdm" placeholder="🔍 ابحث في القواعد أو الإشارات..." value="${escHtml(STATE.rulesSearch)}" oninput="STATE.rulesSearch=this.value;renderKeepFocus('srchRulesAdm')" style="margin-bottom:8px;">
      ${list.map(r => `<div class="list-item" style="cursor:default;">
        <div style="display:flex;justify-content:space-between;margin-bottom:3px;gap:6px;flex-wrap:wrap;">
          <span class="badge muted">${escHtml(oMap[r.officeId]||'عام')}</span>
          <span class="badge blue">⏰ ${escHtml(r.cue)}</span>
        </div>
        <div style="font-size:13px;font-weight:700;">${escHtml(r.text)}</div>
        <div class="item-actions">
          <button class="btn xs secondary" onclick="openRuleEditor('${r.id}')">✏️ تعديل</button>
          <button class="btn xs red" onclick="deleteRule('${r.id}')">🗑️ حذف</button>
        </div>
      </div>`).join("")}
    </div>`;
  } else if (sub === "lists") {
    const aliasEntries = Object.entries(DB.aliasMap || {});
    html += `<div class="card">
      <div class="card-head"><h3 class="card-title">🧭 المحاور الاستراتيجية (${DB.axesList.length})</h3></div>
      <div class="row-flex" style="margin-bottom:8px;">
        <input type="text" id="newAxisInp" placeholder="اسم محور جديد..." style="flex:3;">
        <button class="btn sm green" style="flex:1;" onclick="addAxisItem()">+ إضافة</button>
      </div>
      ${DB.axesList.map((ax, i) => `<div class="list-item" style="cursor:default;display:flex;justify-content:space-between;align-items:center;gap:6px;">
        <b>${escHtml(ax)}</b>
        <div style="display:flex;gap:5px;">
          <button class="btn xs secondary" onclick="renameAxisItem(${i})">✏️</button>
          <button class="btn xs red" onclick="deleteAxisItem(${i})">🗑️</button>
        </div>
      </div>`).join("")}
    </div>

    <div class="card">
      <div class="card-head"><h3 class="card-title">📋 بنود المراجعة الأسبوعية (${(DB.lists.weeklyReviewItems||[]).length})</h3></div>
      <div class="row-flex" style="margin-bottom:8px;">
        <input type="text" id="newRevInp" placeholder="أضف بنداً للمراجعة الأسبوعية..." style="flex:3;">
        <button class="btn sm green" style="flex:1;" onclick="addListEntry('weeklyReviewItems','newRevInp')">+ إضافة</button>
      </div>
      ${(DB.lists.weeklyReviewItems||[]).map((it, i) => `<div class="list-item" style="cursor:default;display:flex;justify-content:space-between;align-items:center;gap:6px;">
        <span style="font-size:12.5px;font-weight:700;">${escHtml(it)}</span>
        <button class="btn xs red" onclick="deleteListEntry('weeklyReviewItems',${i})">🗑️</button>
      </div>`).join("")}
    </div>

    <div class="card">
      <div class="card-head"><h3 class="card-title">🌦️ المواسم وأسباب التعثر والطاقة</h3></div>
      <label class="flbl">المواسم / السياقات</label>
      <div class="row-flex" style="margin-bottom:6px;">
        <input type="text" id="newSeasonInp" placeholder="أضف موسماً..." style="flex:3;">
        <button class="btn sm" style="flex:1;" onclick="addListEntry('seasons','newSeasonInp')">+</button>
      </div>
      <div class="chips" style="margin-bottom:12px;">
        ${(DB.lists.seasons||[]).map((s, i) => `<span class="badge muted" style="padding:4px 9px;">${escHtml(s)} <b style="cursor:pointer;color:var(--red);margin-right:4px;" onclick="deleteListEntry('seasons',${i})">✕</b></span>`).join("")}
      </div>

      <label class="flbl">أسباب التعثر (العنصر الأول يُعدّ "بلا عائق")</label>
      <div class="row-flex" style="margin-bottom:6px;">
        <input type="text" id="newBlockerInp" placeholder="أضف سبب تعثر..." style="flex:3;">
        <button class="btn sm" style="flex:1;" onclick="addListEntry('blockers','newBlockerInp')">+</button>
      </div>
      <div class="chips" style="margin-bottom:12px;">
        ${(DB.lists.blockers||[]).map((b, i) => `<span class="badge muted" style="padding:4px 9px;">${escHtml(b)} <b style="cursor:pointer;color:var(--red);margin-right:4px;" onclick="deleteListEntry('blockers',${i})">✕</b></span>`).join("")}
      </div>

      <label class="flbl">مستويات الطاقة</label>
      <div class="row-flex" style="margin-bottom:6px;">
        <input type="text" id="newEnergyInp" placeholder="أضف مستوى طاقة..." style="flex:3;">
        <button class="btn sm" style="flex:1;" onclick="addListEntry('energies','newEnergyInp')">+</button>
      </div>
      <div class="chips">
        ${(DB.lists.energies||[]).map((e, i) => `<span class="badge muted" style="padding:4px 9px;">${escHtml(e)} <b style="cursor:pointer;color:var(--red);margin-right:4px;" onclick="deleteListEntry('energies',${i})">✕</b></span>`).join("")}
      </div>
    </div>

    <div class="card">
      <div class="card-head"><h3 class="card-title">🔗 قاموس توحيد مرادفات المهام (${aliasEntries.length})</h3></div>
      <div class="small-note" style="margin-bottom:8px;">يربط الأسماء القديمة أو المختصرة للمهام بالعادة الرسمية لحساب الإحصاءات بدقة.</div>
      <div style="display:grid;gap:7px;margin-bottom:10px;">
        <input type="text" id="alShort" placeholder="الاسم المختصر أو القديم (مثال: الاستيقاظ)...">
        <select id="alTarget">${DB.habits.map(h => `<option value="${escHtml(h.name)}">${escHtml(shortHabitName(h.name))}</option>`).join("")}</select>
        <button class="btn sm green full" onclick="addAliasEntry()">+ ربط مرادف جديد</button>
      </div>
      ${aliasEntries.map(([k, v], i) => `<div class="list-item" style="cursor:default;display:flex;justify-content:space-between;align-items:center;gap:6px;">
        <div><b>${escHtml(k)}</b><div class="small-note">← ${escHtml(shortHabitName(v))}</div></div>
        <button class="btn xs red" onclick="deleteAliasEntryByIdx(${i})">🗑️</button>
      </div>`).join("")}
    </div>`;
  } else if (sub === "logs") {
    const allDates = [...new Set([...Object.keys(DB.habitLogs), ...Object.keys(DB.taskLogs)])].sort().reverse();
    const years = [...new Set(allDates.map(d => d.slice(0,4)))].sort().reverse();
    const q = (STATE.logSearch || "").trim().toLowerCase();
    const filtered = allDates.filter(d => {
      if (STATE.logYearFilter !== "ALL" && !d.startsWith(STATE.logYearFilter)) return false;
      if (!q) return true;
      const hl = DB.habitLogs[d] || {};
      const tl = DB.taskLogs[d] || {};
      return d.includes(q) || (hl.note||"").toLowerCase().includes(q) || (hl.season||"").toLowerCase().includes(q) || (tl.tasks||[]).some(t => (t.name||"").toLowerCase().includes(q));
    });
    const _logsLim = STATE.logsWindowLimit || OFF11_CONST.VIRTUAL_PAGE_SIZE;
    const _logsTotal = filtered.length;
    const _logsView = filtered.slice(0, _logsLim);

    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">📅 إدارة السجل التاريخي (${allDates.length} يوماً)</h3>
        <select style="width:105px;padding:4px 6px;" onchange="STATE.logYearFilter=this.value;render()">
          <option value="ALL">كل السنوات</option>
          ${years.map(y => `<option value="${y}" ${STATE.logYearFilter===y?'selected':''}>${y}</option>`).join("")}
        </select>
      </div>
      <input type="text" id="srchLogsAdm" placeholder="🔍 ابحث بالتاريخ أو الملاحظة أو الموسم..." value="${escHtml(STATE.logSearch)}" oninput="STATE.logSearch=this.value;renderKeepFocus('srchLogsAdm')" style="margin-bottom:8px;">
      ${_logsView.map(d => {
        const hs = getDayHabitsWeighted(d, false);
        const ts = getDayTasksScore(d, false);
        const hl = DB.habitLogs[d] || {};
        return `<div class="list-item" style="cursor:default;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <b>${getArDay(d)} ${d}</b>
            <div style="display:flex;gap:4px;">
              <span class="badge ${hs>=0.85?'green':(hs!==null?'amber':'muted')}">عادات: ${fmtPct(hs,0)}</span>
              <span class="badge ${ts>=0.8?'green':(ts!==null?'amber':'muted')}">مهام: ${fmtPct(ts,0)}</span>
            </div>
          </div>
          ${hl.note ? `<div class="small-note" style="margin-top:3px;">📝 ${escHtml(hl.note)}</div>` : ""}
          <div class="item-actions">
            <button class="btn xs secondary" onclick="setSelectedDate('${d}');switchTab('habits')">✏️ تعديل العادات</button>
            <button class="btn xs secondary" onclick="setSelectedDate('${d}');switchTab('tasks')">🎯 تعديل المهام</button>
            <button class="btn xs red" onclick="deleteHistoricalDay('${d}')">🗑️ حذف اليوم</button>
          </div>
        </div>`;
      }).join("") || `<div class="small-note">لا توجد أيام مطابقة.</div>`}
      ${_logsTotal > _logsLim ? `<button class="btn secondary full v49-vload-btn" data-vload="logs" onclick="STATE.logsWindowLimit=(STATE.logsWindowLimit||35)+35;render()" style="margin-top:8px;">عرض المزيد (${_logsView.length} من ${_logsTotal} يوماً) ⬇</button>` : ""}
    </div>`;
  } else if (sub === "spending") {
    const cur = getCurrency();
    const curYM = STATE.selectedDate.slice(0, 7);
    const cap = Number(DB.settings.monthlyBudgetCap) || 500;
    const fx = Number(DB.settings.fxRate) || 170;
    const fxLbl = DB.settings.fxLabel || "ل.س";

    const saved = DB.spending.filter(s => s.decision === "إلغاء").reduce((a,b) => a + (Number(b.amount)||0), 0);
    const spentAll = DB.spending.filter(s => s.decision === "شراء").reduce((a,b) => a + (Number(b.amount)||0), 0);
    const spentMonth = DB.spending.filter(s => s.decision === "شراء" && (s.date||"").startsWith(curYM) && s.category !== "صدقة وإحسان").reduce((a,b) => a + (Number(b.amount)||0), 0);
    const charityMonth = DB.spending.filter(s => s.decision === "شراء" && (s.date||"").startsWith(curYM) && s.category === "صدقة وإحسان").reduce((a,b) => a + (Number(b.amount)||0), 0);
    const capPct = Math.min(100, Math.round((spentMonth / Math.max(1, cap)) * 100));
    const disc = DB.spending.length ? DB.spending.filter(s => s.decision !== "شراء").length / DB.spending.length : 0;

    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">💰 بيت المال والإنفاق الذكي (سقف ${cap}${escHtml(cur)})</h3>
        <span class="badge ${capPct>=80?'red':'green'}">مصروف الشهر: ${spentMonth.toFixed(0)} / ${cap}${escHtml(cur)}</span>
      </div>
      <div class="prog-wrap" style="margin-bottom:8px;">
        <div class="prog-fill" style="width:${capPct}%;background:${capPct>=80?'var(--red)':'linear-gradient(90deg,var(--green),var(--gold))'};"></div>
      </div>
      ${capPct>=80 ? `<div class="small-note" style="color:var(--red);font-weight:800;margin-bottom:7px;">⚠ تنبيه: تجاوزت ${capPct}% من سقف الكفاية الشهري (${cap}${escHtml(cur)})!</div>` : ""}
      <div class="kpi-grid" style="margin-bottom:10px;">
        <div class="kpi-box"><span class="kpi-lbl">الموفَّر (إلغاء)</span><span class="kpi-val" style="color:var(--green)">${saved.toFixed(0)} ${escHtml(cur)}</span><span class="kpi-sub">صدقة الشهر: ${charityMonth.toFixed(0)} ${escHtml(cur)}</span></div>
        <div class="kpi-box"><span class="kpi-lbl">نسبة الانضباط المالي</span><span class="kpi-val">${fmtPct(disc,0)}</span><span class="kpi-sub">إجمالي المصروف: ${spentAll.toFixed(0)} ${escHtml(cur)}</span></div>
      </div>
      <div style="display:grid;gap:7px;margin-bottom:12px;">
        <div class="row-flex">
          <input type="text" id="spItem" placeholder="اسم البند / المشتريات..." style="flex:2;">
          <input type="number" id="spAmt" placeholder="المبلغ" min="0.5" style="flex:1;">
        </div>
        <div class="row-flex">
          <select id="spCat">${SPENDING_CATS.map(c => `<option value="${escHtml(c)}">${escHtml(c)}</option>`).join("")}</select>
          <select id="spCurMode">
            <option value="base">بالعملة الأساسية (${escHtml(cur)})</option>
            <option value="local">بـ ${escHtml(fxLbl)} (÷ ${fx})</option>
          </select>
        </div>
        <div class="row-flex">
          <select id="sp24"><option value="نعم">انتظرت 24 ساعة: نعم</option><option value="لا">انتظرت 24 ساعة: لا</option></select>
          <select id="spDec"><option value="تأجيل">قرار: تأجيل (عدّاد 24س)</option><option value="إلغاء">قرار: إلغاء (توفير)</option><option value="شراء">قرار: شراء</option></select>
        </div>
        <button class="btn full" onclick="addSpendingItem()">+ تسجيل بند إنفاق</button>
      </div>
      ${(() => { const _spLim = STATE.spendingWindowLimit || OFF11_CONST.VIRTUAL_PAGE_SIZE; const _spSlice = DB.spending.slice(0, _spLim); return _spSlice.map(s => {
        const d24 = get24hStatus(s);
        return `<div class="list-item" style="cursor:default;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <div>
              <b>${escHtml(s.item)}</b> ${s.category ? `<span class="badge muted">${escHtml(s.category)}</span>` : ""}
              <div class="small-note">${escHtml(s.date)} • 24س: ${escHtml(s.waited24h)}</div>
            </div>
            <div style="text-align:left;"><b>${s.amount} ${escHtml(cur)}</b><br><span class="badge ${s.decision==='إلغاء'?'green':(s.decision==='تأجيل'?'amber':'blue')}">${escHtml(s.decision)}</span></div>
          </div>
          ${d24 ? `<div style="margin-top:6px;display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap;">
            <span class="defer-pill ${d24.ready?'ready':''}">${d24.text}</span>
            <div style="display:flex;gap:4px;">
              <button class="btn xs green" onclick="v48CancelAndTransferToSavings('${s.id}')">💰 إلغاء وتحويل للادخار</button>
              <button class="btn xs secondary" onclick="resolveDeferredSpending('${s.id}','شراء')">شراء</button>
            </div>
          </div>` : ""}
          <div class="item-actions">
            <button class="btn xs secondary" onclick="openSpendingEditor('${s.id}')">✏️ تعديل</button>
            <button class="btn xs red" onclick="deleteSpending('${s.id}')">🗑️ حذف</button>
          </div>
        </div>`;
      }).join("") + (DB.spending.length > _spLim ? `<button class="btn secondary full v49-vload-btn" data-vload="spending" onclick="STATE.spendingWindowLimit=(STATE.spendingWindowLimit||35)+35;render()" style="margin-top:8px;">عرض المزيد (${_spSlice.length} من ${DB.spending.length} بنداً) ⬇</button>` : ""); })()}
    </div>

    <div class="card">
      <div class="card-head"><h3 class="card-title">🎯 أهداف الادخار والجمعية (${(DB.savingsGoals||[]).length})</h3></div>
      <div class="row-flex field-group">
        <input type="text" id="sgName" placeholder="اسم الهدف (جمعية / طوارئ)..." style="flex:2;">
        <input type="number" id="sgTarget" placeholder="المستهدف" min="1" style="flex:1;">
        <input type="number" id="sgSaved" placeholder="الحالي" min="0" value="0" style="flex:1;">
      </div>
      <button class="btn sm green full" style="margin-bottom:10px;" onclick="addSavingsGoal()">+ إضافة هدف ادخار</button>
      ${(DB.savingsGoals||[]).map(g => {
        const gp = Math.min(100, Math.round(((g.saved||0) / Math.max(1, g.target)) * 100));
        return `<div class="list-item" style="cursor:default;">
          <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;">
            <b>${escHtml(g.name)}</b>
            <span><b>${g.saved}</b> / ${g.target} ${escHtml(cur)} (${gp}%)</span>
          </div>
          <div class="prog-wrap" style="margin-bottom:6px;"><div class="prog-fill" style="width:${gp}%"></div></div>
          <div class="sg-prog-meta">
            <span>المتبقي: ${Math.max(0, (g.target||0) - (g.saved||0))} ${escHtml(cur)}</span>
            <span>${gp >= 100 ? '🎉 مكتمل' : gp + '%'}</span>
          </div>
          <div class="item-actions">
            <button class="btn xs green" onclick="addAmountToSavingsGoal('${g.id}',10)">+10</button>
            <button class="btn xs green" onclick="addAmountToSavingsGoal('${g.id}',50)">+50</button>
            <button class="btn xs secondary" onclick="addAmountToSavingsGoal('${g.id}',-10)">-10</button>
            <button class="btn xs red" onclick="deleteSavingsGoal('${g.id}')">🗑️ حذف</button>
          </div>
        </div>`;
      }).join("") || `<div class="small-note">لا توجد أهداف ادخار بعد.</div>`}
    </div>`;
  } else if (sub === "proposals") {
    const oMap = {}; DB.offices.forEach(o => oMap[o.id] = (o.icon ? o.icon + " " : "") + o.name);
    const props = [...(DB.proposals || [])].sort((a, b) => (b.priority || 0) - (a.priority || 0));
    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">🌱 العادات المقترحة للتجربة (${props.length})</h3>
        <span class="badge muted">الأولوية = الأثر × السهولة</span>
      </div>
      <div class="small-note" style="margin-bottom:9px;">سجّل هنا أي عادة جديدة تفكر بإضافتها وقيّم أثرها وسهولتها قبل اعتمادها رسمياً داخل أحد المكاتب.</div>
      <div class="field-group">
        <label class="flbl">اسم العادة المقترحة</label>
        <input type="text" id="prName" placeholder="مثال: 15 دقيقة قراءة مهنية بعد الفجر...">
      </div>
      <div class="field-group">
        <label class="flbl">المكتب المرشّح</label>
        <select id="prOffice">${DB.offices.map(o => `<option value="${o.id}">${escHtml((o.icon||'📌')+' '+o.name)}</option>`).join("")}</select>
      </div>
      <div class="row-flex field-group">
        <div><label class="flbl">الأثر المتوقع (1–5)</label><input type="number" id="prImpact" min="1" max="5" value="4"></div>
        <div><label class="flbl">سهولة التطبيق (1–5)</label><input type="number" id="prEase" min="1" max="5" value="3"></div>
      </div>
      <button type="button" class="btn green full" style="margin-bottom:10px;" onclick="addProposal()">+ إضافة إلى قائمة المقترحات</button>
      ${props.length ? props.map(p => `
        <div class="list-item" style="cursor:default;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
            <div>
              <b>${escHtml(p.name)}</b>
              <div class="small-note">${escHtml(oMap[p.officeId] || 'عام')} • الأثر: ${p.impact}/5 • السهولة: ${p.ease}/5</div>
            </div>
            <span class="badge ${(p.priority||0)>=16?'green':((p.priority||0)>=9?'amber':'muted')}">أولوية ${p.priority || (p.impact*p.ease)}</span>
          </div>
          <div class="item-actions">
            <button type="button" class="btn xs green" onclick="promoteProposal('${p.id}')">🚀 اعتماد كعادة رسمية</button>
            <button type="button" class="btn xs secondary" onclick="openProposalEditor('${p.id}')">✏️ تعديل</button>
            <button type="button" class="btn xs red" onclick="deleteProposal('${p.id}')">🗑️ حذف</button>
          </div>
        </div>
      `).join("") : `<div class="small-note">لا توجد عادات مقترحة حالياً — أضف أول فكرة بالأعلى.</div>`}
    </div>`;
  } else if (sub === "appearance") {
    const hasNativeLauncher = !!getLauncherSwitchPlugin();
    const sTab = STATE.studioTab || "themes";
    const curStyle = PREFS.uiStylePreset || "studio_196023_2";
    const curBar = PREFS.barStylePreset || "nav3d_floating_pill";
    const curCard = PREFS.cardStylePreset || "card3d_soft_clay";
    const curFont = PREFS.fontFamilyKey || "cairo";
    const curF3d = PREFS.font3dMode || "headings";
    const fScale = Number(PREFS.fontScalePct) || 100;
    const lhVal = Number(PREFS.lineHeightVal) || 1.58;
    const lsVal = Number(PREFS.letterSpacingEm) || 0;
    const radVal = Number(PREFS.cardRadiusPx) || 20;
    const glossVal = Number(PREFS.glossLevelPct) || 35;
    const glassVal = Number(PREFS.glassOpacityPct) || 88;
    const d3dVal = Number(PREFS.depth3dPct) || 55;

    const studioTabs = [
      ["themes", "🎨 السمات"],
      ["colors", "🌈 الألوان والقوالب"],
      ["icons", "🧊 الأيقونات"],
      ["navs", "🧭 الشريط 3D"],
      ["cards", "🃏 البطاقات 3D"],
      ["fonts", "🔤 الخطوط"],
      ["fine", "🎛️ الحركة والوصول"]
    ];

    html += `<div class="card" style="border-right:4px solid var(--accent);">
      <div class="card-head" style="margin-bottom:8px;">
        <h3 class="card-title">✨ استوديو المظهر والتخصيص 3D</h3>
        <button type="button" class="btn xs secondary" onclick="resetDisplayStudioDefaults()">↺ افتراضي</button>
      </div>
      <div class="v37-studio-tabs">
        ${studioTabs.map(([k, lbl]) => `<button type="button" class="v37-st-btn ${sTab===k?'active':''}" onclick="STATE.studioTab='${k}';render()">${lbl}</button>`).join("")}
      </div>
      <div class="small-note">اختر القسم المطلوب أعلاه لتبديل السمات الفاتحة 3D، الأيقونات، أشكال التنقل، البطاقات، أو الخطوط العربية فوراً.</div>
    </div>`;

    if (sTab === "themes") {
      html += `<div class="card" style="border-right:4px solid var(--green);">
        <div class="card-head">
          <h3 class="card-title">☀️ 20 سمة مودرن فاتحة ثلاثية الأبعاد</h3>
          <span class="badge green">${Object.keys(LIGHT_THEMES_3D_V37).length} سمة 3D</span>
        </div>
        <div class="v37-grid-2">
          ${Object.entries(LIGHT_THEMES_3D_V37).map(([tid, lt]) => {
            const act = curStyle === tid;
            return `<button type="button" class="v37-theme-tile ${act?'active':''}" onclick="applyLight3DTheme('${tid}')">
              <div class="v37-dots-row">
                <span style="font-weight:900;font-size:11.8px;">${escHtml(lt.title)} ${act?'✓':''}</span>
                <span class="v37-dot-grp">
                  <span class="v37-dot" style="background:${lt.dots[0]};"></span>
                  <span class="v37-dot" style="background:${lt.dots[1]};"></span>
                  <span class="v37-dot" style="background:${lt.dots[2]};"></span>
                </span>
              </div>
              <span class="small-note" style="font-size:10.5px;">${escHtml(lt.desc)}</span>
            </button>`;
          }).join("")}
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <h3 class="card-title">🎭 الكتل الكاملة والليلي / AMOLED</h3>
          <span class="badge muted">${Object.keys(THEME_BLOCK_PRESETS_V33).length} كتلة</span>
        </div>
        <div class="seg" style="margin-bottom:8px;">
          <button type="button" class="${!PREFS.autoTheme && PREFS.theme!=='dark'?'active':''}" onclick="PREFS.autoTheme=false;PREFS.theme='light';PREFS.uiStylePreset='classic_palette';savePrefs();render()">☀️ نهاري مرن</button>
          <button type="button" class="${!PREFS.autoTheme && PREFS.theme==='dark'?'active':''}" onclick="PREFS.autoTheme=false;PREFS.theme='dark';PREFS.uiStylePreset='classic_palette';savePrefs();render()">🌙 ليلي</button>
          <button type="button" class="${PREFS.autoTheme?'active':''}" onclick="PREFS.autoTheme=true;PREFS.uiStylePreset='classic_palette';savePrefs();render()">🕒 تلقائي</button>
        </div>
        <label style="display:flex;align-items:center;gap:8px;font-size:12px;cursor:pointer;margin-bottom:10px;">
          <input type="checkbox" ${PREFS.amoled?'checked':''} onchange="PREFS.amoled=this.checked;if(this.checked){PREFS.autoTheme=false;PREFS.theme='dark';PREFS.uiStylePreset='classic_palette';}savePrefs();render()" style="width:17px;height:17px;accent-color:var(--accent);">
          <span>🖤 وضع AMOLED الأسود الخالص ليلاً</span>
        </label>
        <div class="v31-preset-grid">
          ${Object.entries(THEME_BLOCK_PRESETS_V33).map(([bid, blk]) => {
            const isAct = curStyle === bid;
            const pal = THEME_PALETTES[blk.palette] || THEME_PALETTES.gold;
            return `<button type="button" class="v31-preset-card ${isAct ? 'active' : ''}" onclick="applyCompleteThemeBlock('${bid}')">
              <div style="flex:1;min-width:0;">
                <div style="font-weight:900;font-size:12.5px;">${escHtml(blk.title)} ${isAct ? '✓' : ''}</div>
                <div class="small-note">${escHtml(blk.desc)}</div>
              </div>
              <div style="display:flex;gap:4px;flex-shrink:0;">
                <span style="width:14px;height:14px;border-radius:50%;background:${pal.top1};border:1px solid rgba(0,0,0,0.2);"></span>
                <span style="width:14px;height:14px;border-radius:50%;background:${pal.accent};border:1px solid rgba(0,0,0,0.2);"></span>
              </div>
            </button>`;
          }).join("")}
        </div>
      </div>`;
    } else if (sTab === "colors") {
      html += renderColorsAndPresetsStudio();
    } else if (sTab === "icons") {
      const iTab = STATE.iconSubTab || "internal";
      const curIconObj = APP_ICONS.find(x => x.id === PREFS.appIconId) || APP_ICONS[0];
      html += `<div class="card v41-pop-card" style="border-right:4px solid var(--green);">
        <div class="card-head" style="margin-bottom:8px;">
          <h3 class="card-title">🧊 استوديو الأيقونات ثلاثية الأبعاد</h3>
          <span class="badge green">${iTab==='internal' ? ICONS_3D_V37.length + ' شعار داخلي' : LAUNCHER_PRESETS.length + ' أيقونة شاشة'}</span>
        </div>
        <div class="v45-icon-stage">
          <div class="v45-icon-preview-3d">${renderAppLogoMarkup("prev")}</div>
          <div style="flex:1;min-width:0;">
            <div style="font-weight:900;font-size:13.5px;color:var(--primary);">${escHtml(PREFS.appTitle || 'منظومة المكاتب الـ 11')}</div>
            <div class="small-note">الشعار النشط: <b>${PREFS.customLogoDataUrl ? 'صورة مخصّصة من المعرض' : escHtml(curIconObj.label)}</b></div>
          </div>
          <label class="btn xs secondary" style="cursor:pointer;flex-shrink:0;">
            🖼️ صورة
            <input type="file" accept="image/*" style="display:none;" onchange="uploadCustomLogo(event)">
          </label>
        </div>
        ${PREFS.customLogoDataUrl ? `<button type="button" class="btn xs secondary full" style="margin-bottom:8px;" onclick="clearCustomLogo()">↺ إزالة الصورة المخصصة والعودة للأيقونات 3D</button>` : ""}
        <div class="seg" style="margin-bottom:10px;">
          <button type="button" class="${iTab==='internal'?'active':''}" onclick="STATE.iconSubTab='internal';render()">🧊 الشعار الداخلي 3D (${ICONS_3D_V37.length})</button>
          <button type="button" class="${iTab==='launcher'?'active':''}" onclick="STATE.iconSubTab='launcher';render()">📱 أيقونة الهاتف (${LAUNCHER_PRESETS.length})</button>
        </div>
        ${iTab === "internal" ? `
          <div class="small-note" style="margin-bottom:8px;">تُغيّر الشعار العلوي وشاشة القفل فوراً دون إنترنت:</div>
          <div class="launcher-grid">
            ${ICONS_3D_V37.map((ic, idx) => {
              const isAct = !PREFS.customLogoDataUrl && PREFS.appIconId === ic.id;
              return `<button type="button" class="launcher-card ${isAct?'active':''}" onclick="selectAppIcon('${ic.id}')">
                <div class="launcher-thumb">${scopeSvgIds(ic.svg, 'ic3d_' + idx)}</div>
                <div class="launcher-info">
                  <span class="launcher-name">${escHtml(ic.label)} ${isAct?'✓':''}</span>
                  <span class="launcher-desc">${escHtml(ic.desc)}</span>
                </div>
              </button>`;
            }).join("")}
          </div>
        ` : `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;flex-wrap:wrap;">
            <span class="small-note">تبديل أيقونة واسم التطبيق على شاشة أندرويد الرئيسية:</span>
            <span class="badge ${hasNativeLauncher?'green':'blue'}">${hasNativeLauncher?'أندرويد نشط ✓':'معاينة داخلية'}</span>
          </div>
          <label style="display:flex;align-items:center;gap:8px;margin-bottom:10px;font-size:12px;cursor:pointer;">
            <input type="checkbox" ${PREFS.syncInternalWithLauncher?'checked':''} onchange="toggleSyncInternalLauncher(this.checked)" style="width:17px;height:17px;accent-color:var(--green);">
            <span>توحيد الشعار الداخلي والعنوان العلوي مع أيقونة الهاتف تلقائياً</span>
          </label>
                    <div class="row-flex" style="margin-bottom:9px;">
            <button type="button" class="btn xs secondary" onclick="resetHomeLauncherDefault()">↺ استعادة الأيقونة الأصلية</button>
            <label class="btn xs blue" style="cursor:pointer;">
              📌 تثبيت صورتي كاختصار
              <input type="file" accept="image/png,image/jpeg,image/webp" style="display:none;" onchange="pinCustomIconAsShortcut(event)">
            </label>
          </div>
          <div class="small-note" style="margin-bottom:8px;">ملاحظة أندرويد: التبديل بين الأيقونات الـ <b>23</b> المدمجة يغيّر أيقونة التطبيق في درج التطبيقات والشاشة الرئيسية (قد يستغرق التحديث 3–5 ثوانٍ حسب اللانشر)، أما الصور المخصّصة من المعرض فتُثبّت كاختصار مباشر على الشاشة الرئيسية وفق قيود أندرويد.</div>
          <div class="launcher-grid">
            ${LAUNCHER_PRESETS.map((p, idx) => {
              const isAct = (PREFS.activeLauncherAlias || "Launcher1") === p.alias;
              return `<button type="button" class="launcher-card ${isAct?'active':''}" onclick="applyHomeLauncherPreset('${p.alias}')">
                <div class="launcher-thumb">${scopeSvgIds(p.svg, 'lnch_' + idx)}</div>
                <div class="launcher-info">
                  <span class="launcher-name">${escHtml(p.label)} ${isAct?'✓':''}</span>
                  <span class="launcher-desc">${escHtml(p.desc)}</span>
                </div>
              </button>`;
            }).join("")}
          </div>
        `}
      </div>`;
    } else if (sTab === "navs") {
      html += `<div class="card" style="border-right:4px solid var(--blue);">
        <div class="card-head">
          <h3 class="card-title">🧭 20 شكل ثلاثي الأبعاد لشريط التنقل السفلي</h3>
          <span class="badge blue">${NAV_STYLES_3D_V37.length} شكلاً</span>
        </div>
        <div class="small-note" style="margin-bottom:9px;">انقر على أي تصميم ولاحظ التغيير الفوري في الشريط السفلي الثابت أمامك:</div>
        <div class="v37-grid-2">
          ${NAV_STYLES_3D_V37.map(([nid, nlbl]) => `
            <button type="button" class="v37-theme-tile ${curBar===nid?'active':''}" onclick="PREFS.barStylePreset='${nid}';savePrefs();hapticTap('light');showToast('🧭 '+this.dataset.lbl);render()" data-lbl="${escHtml(nlbl)}">
              <span style="font-weight:800;font-size:12px;">${escHtml(nlbl)} ${curBar===nid?'✓':''}</span>
            </button>
          `).join("")}
        </div>
      </div>`;
    } else if (sTab === "cards") {
      html += `<div class="card" style="border-right:4px solid var(--accent);">
        <div class="card-head">
          <h3 class="card-title">🃏 20 شكل ثلاثي الأبعاد للبطاقات والنوافذ</h3>
          <span class="badge">${CARD_STYLES_3D_V37.length} شكلاً</span>
        </div>
        <div class="small-note" style="margin-bottom:9px;">يُطبّق الشكل المختار فوراً على جميع البطاقات والمكاتب والنوافذ المنبثقة:</div>
        <div class="v37-grid-2">
          ${CARD_STYLES_3D_V37.map(([cid, clbl]) => `
            <button type="button" class="v37-theme-tile ${curCard===cid?'active':''}" onclick="PREFS.cardStylePreset='${cid}';savePrefs();hapticTap('light');showToast('🃏 '+this.dataset.lbl);render()" data-lbl="${escHtml(clbl)}">
              <span style="font-weight:800;font-size:12px;">${escHtml(clbl)} ${curCard===cid?'✓':''}</span>
            </button>
          `).join("")}
        </div>
      </div>`;
    } else if (sTab === "fonts") {
      html += `<div class="card" style="border-right:4px solid var(--blue);">
        <div class="card-head">
          <h3 class="card-title">🔤 20 خطاً عربياً مع التحميل الذكي وتجسيم 3D</h3>
          <span class="badge blue">${Object.keys(FONT_FAMILIES_V33).length} خطاً</span>
        </div>
        <div class="small-note" style="margin-bottom:8px;">يُحمَّل الخط المختار فقط عند النقر (لتبقى السرعة عالية)، وفي وضع أوفلاين يعمل الخط المدمج بسلاسة.</div>
        <label class="flbl">✨ درجة تجسيم الخط ثلاثي الأبعاد (3D Text)</label>
        <div class="seg" style="margin-bottom:10px;">
          <button type="button" class="${curF3d==='off'?'active':''}" onclick="PREFS.font3dMode='off';savePrefs();render()">عادي صافٍ</button>
          <button type="button" class="${curF3d==='headings'?'active':''}" onclick="PREFS.font3dMode='headings';savePrefs();render()">3D للعناوين والأرقام ★</button>
          <button type="button" class="${curF3d==='full'?'active':''}" onclick="PREFS.font3dMode='full';savePrefs();render()">3D شامل</button>
        </div>
        <div class="v37-grid-2" style="margin-bottom:10px;">
          ${Object.entries(FONT_FAMILIES_V33).map(([fk, fo]) => `
            <button type="button" class="v37-theme-tile ${curFont===fk?'active':''}" style="font-family:${fo.stack};" onclick="PREFS.fontFamilyKey='${fk}';savePrefs();showToast('🔤 تم تفعيل الخط');render()">
              <span style="font-weight:800;font-size:12.5px;">${escHtml(fo.label)} ${curFont===fk?'✓':''}</span>
              <span class="small-note">بسم الله — منظومة 11</span>
            </button>
          `).join("")}
        </div>
        <div class="divider"></div>
        <div class="field-group">
          <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;"><span>حجم الخط العام</span><span id="v34FontScLbl">${fScale}%</span></div>
          <input type="range" min="80" max="135" step="5" value="${fScale}" oninput="PREFS.fontScalePct=Number(this.value);savePrefs();var l=document.getElementById('v34FontScLbl');if(l)l.textContent=this.value+'%';">
        </div>
        <div class="field-group">
          <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;"><span>تباعد الأسطر</span><span id="v34LhLbl">${lhVal.toFixed(2)}</span></div>
          <input type="range" min="1.30" max="1.95" step="0.05" value="${lhVal}" oninput="PREFS.lineHeightVal=Number(this.value);savePrefs();var l=document.getElementById('v34LhLbl');if(l)l.textContent=Number(this.value).toFixed(2);">
        </div>
        <div class="field-group">
          <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;"><span>تباعد الحروف</span><span id="v34LsLbl">${lsVal.toFixed(2)}em</span></div>
          <input type="range" min="-0.03" max="0.08" step="0.01" value="${lsVal}" oninput="PREFS.letterSpacingEm=Number(this.value);savePrefs();var l=document.getElementById('v34LsLbl');if(l)l.textContent=Number(this.value).toFixed(2)+'em';">
        </div>
      </div>`;
    } else {
      const fSec = STATE.fineOpenSec || "fx";
      html += `<div class="card" style="padding:9px;">
        <div class="seg">
          <button type="button" class="${fSec==='fx'?'active':''}" onclick="STATE.fineOpenSec='fx';render()">🎞️ الانتقال 3D</button>
          <button type="button" class="${fSec==='sliders'?'active':''}" onclick="STATE.fineOpenSec='sliders';render()">🎛️ التجسيم</button>
          <button type="button" class="${fSec==='colors'?'active':''}" onclick="STATE.fineOpenSec='colors';render()">🎨 الألوان</button>
          <button type="button" class="${fSec==='identity'?'active':''}" onclick="STATE.fineOpenSec='identity';render()">🏷️ الهوية</button>
        </div>
      </div>`;

      if (fSec === "fx") {
        html += `<div class="card v41-pop-card" style="border-right:4px solid var(--blue);">
          <div class="card-head">
            <h3 class="card-title">🎞️ آثار انتقال الصفحات (12) والتمرير 1:1</h3>
            <button type="button" class="btn xs blue" onclick="openInteractiveNavPrefsModal()">ضبط موسّع ↖</button>
          </div>
          <div class="field-group">
            <label class="flbl">أثر الانتقال النشط بين الصفحات الخمسة (تفاعلي مع إصبعك 1:1)</label>
            <div class="v42-fx-grid">
              ${PAGE_TRANSITIONS_V42.map(fx => `
                <button type="button" class="v42-fx-tile ${(PREFS.pageTransitionEffect||'ribbon')===fx.id?'active':''}" onclick="selectPageTransitionV42('${fx.id}', false)">
                  <span class="v42-fx-name">${fx.icon} ${fx.name}</span>
                  <span class="v42-fx-desc">${fx.desc}</span>
                </button>
              `).join("")}
            </div>
            <div class="row-flex" style="margin-bottom:6px;">
              <button type="button" class="btn sm green" onclick="previewPageTransitionLiveV42()">▶️ معاينة الأثر الآن</button>
              <button type="button" class="btn sm secondary" onclick="PREFS.swipeLoop=!(PREFS.swipeLoop!==false);savePrefs();render()">${PREFS.swipeLoop!==false ? '🔁 شريط دائري: مفعّل ✓' : '⏹️ يتوقف عند الطرفين'}</button>
            </div>
          </div>
          <div class="field-group">
            <label class="flbl">نمط النوافذ المنبثقة والملخصات</label>
            <div class="seg">
              <button class="${(PREFS.modalStyle3d||'floating_3d')==='floating_3d'?'active':''}" onclick="PREFS.modalStyle3d='floating_3d';savePrefs();render()">🧊 نافذة 3D طافية</button>
              <button class="${PREFS.modalStyle3d==='sheet_3d'?'active':''}" onclick="PREFS.modalStyle3d='sheet_3d';savePrefs();render()">⬇️ درج سفلي 3D</button>
            </div>
          </div>
          <div class="field-group">
            <label class="flbl">قوة البروز ثلاثي الأبعاد للبطاقات والأزرار</label>
            <div class="seg">
              <button class="${(PREFS.pop3dLevel||'strong')==='strong'?'active':''}" onclick="PREFS.pop3dLevel='strong';savePrefs();render()">نافر قوي 3D</button>
              <button class="${PREFS.pop3dLevel==='medium'?'active':''}" onclick="PREFS.pop3dLevel='medium';savePrefs();render()">متوسط</button>
              <button class="${PREFS.pop3dLevel==='soft'?'active':''}" onclick="PREFS.pop3dLevel='soft';savePrefs();render()">ناعم</button>
            </div>
          </div>
          <div class="field-group">
            <label class="flbl">نطاق واتجاه السحب الأفقي</label>
            <div class="seg" style="margin-bottom:6px;">
              <button class="${PREFS.swipeEnabled!==false && (PREFS.swipeScope||'pages')==='pages'?'active':''}" onclick="PREFS.swipeEnabled=true;PREFS.swipeScope='pages';savePrefs();render()">الصفحات الـ 5</button>
              <button class="${PREFS.swipeEnabled!==false && PREFS.swipeScope==='subtabs'?'active':''}" onclick="PREFS.swipeEnabled=true;PREFS.swipeScope='subtabs';savePrefs();render()">+ الفرعية</button>
              <button class="${PREFS.swipeEnabled!==false && PREFS.swipeScope==='edge'?'active':''}" onclick="PREFS.swipeEnabled=true;PREFS.swipeScope='edge';savePrefs();render()">الحواف فقط</button>
              <button class="${PREFS.swipeEnabled===false?'active':''}" onclick="PREFS.swipeEnabled=false;savePrefs();render()">إيقاف</button>
            </div>
            <div class="seg">
              <button class="${(PREFS.swipeDir||'rtl_natural')==='rtl_natural'?'active':''}" onclick="PREFS.swipeDir='rtl_natural';savePrefs();render()">→ سحب لليمين = التالي</button>
              <button class="${PREFS.swipeDir==='classic'?'active':''}" onclick="PREFS.swipeDir='classic';savePrefs();render()">← سحب لليسار = التالي</button>
            </div>
          </div>
        </div>`;
      } else if (fSec === "sliders") {
        html += `<div class="card" style="border-right:4px solid var(--accent);">
          <div class="card-head">
            <h3 class="card-title">🎛️ التحكم الدقيق بالتجسيم والحواف والوضوح</h3>
            <span class="badge">${radVal}px • ${d3dVal}%</span>
          </div>
          <div class="field-group">
            <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;"><span>لمعان البطاقات والأزرار</span><span id="v34GlossLbl">${glossVal}%</span></div>
            <input type="range" min="0" max="100" step="5" value="${glossVal}" oninput="PREFS.glossLevelPct=Number(this.value);savePrefs();var l=document.getElementById('v34GlossLbl');if(l)l.textContent=this.value+'%';">
          </div>
          <div class="field-group">
            <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;"><span>عمق التجسيم 3D والظلال</span><span id="v34D3dLbl">${d3dVal}%</span></div>
            <input type="range" min="0" max="100" step="5" value="${d3dVal}" oninput="PREFS.depth3dPct=Number(this.value);savePrefs();var l=document.getElementById('v34D3dLbl');if(l)l.textContent=this.value+'%';">
          </div>
          <div class="field-group">
            <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;"><span>اتساع ظل التجسيم</span><span id="v34ShLbl">${Number(PREFS.shadowSpreadPct ?? 35)}%</span></div>
            <input type="range" min="0" max="100" step="5" value="${Number(PREFS.shadowSpreadPct ?? 35)}" oninput="PREFS.shadowSpreadPct=Number(this.value);savePrefs();var l=document.getElementById('v34ShLbl');if(l)l.textContent=this.value+'%';">
          </div>
          <div class="field-group">
            <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;"><span>استدارة حواف البطاقات</span><span id="v34RadLbl">${radVal}px</span></div>
            <input type="range" min="6" max="34" step="2" value="${radVal}" oninput="PREFS.cardRadiusPx=Number(this.value);savePrefs();var l=document.getElementById('v34RadLbl');if(l)l.textContent=this.value+'px';">
          </div>
          <div class="field-group">
            <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;"><span>سُمك الحدود</span><span id="v34BWidLbl">${Number(PREFS.borderWidthPx ?? 1).toFixed(1)}px</span></div>
            <input type="range" min="0" max="3.5" step="0.5" value="${Number(PREFS.borderWidthPx ?? 1)}" oninput="PREFS.borderWidthPx=Number(this.value);savePrefs();var l=document.getElementById('v34BWidLbl');if(l)l.textContent=Number(this.value).toFixed(1)+'px';">
          </div>
          <div class="field-group">
            <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;"><span>حشوة البطاقات الداخلية</span><span id="v34PadLbl">${Number(PREFS.cardPadPx ?? 13)}px</span></div>
            <input type="range" min="6" max="24" step="1" value="${Number(PREFS.cardPadPx ?? 13)}" oninput="PREFS.cardPadPx=Number(this.value);savePrefs();var l=document.getElementById('v34PadLbl');if(l)l.textContent=this.value+'px';">
          </div>
          <div class="field-group">
            <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;"><span>قوة التغبيش الزجاجي للشريط والنوافذ</span><span id="v34BlurLbl">${Number(PREFS.blurStrengthPx ?? 12)}px</span></div>
            <input type="range" min="0" max="26" step="2" value="${Number(PREFS.blurStrengthPx ?? 12)}" oninput="PREFS.blurStrengthPx=Number(this.value);savePrefs();var l=document.getElementById('v34BlurLbl');if(l)l.textContent=this.value+'px';">
          </div>
          <div class="field-group">
            <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;"><span>سرعة الحركات</span><span id="v34MotLbl">${Number(PREFS.motionSpeedMs ?? 180)}ms</span></div>
            <input type="range" min="0" max="500" step="30" value="${Number(PREFS.motionSpeedMs ?? 180)}" oninput="PREFS.motionSpeedMs=Number(this.value);savePrefs();var l=document.getElementById('v34MotLbl');if(l)l.textContent=this.value+'ms';">
          </div>
          <div class="field-group">
            <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;"><span>وضوح وتباين العرض العام</span><span id="v34ConLbl">${Number(PREFS.textContrastBoostPct ?? 100)}%</span></div>
            <input type="range" min="85" max="120" step="5" value="${Number(PREFS.textContrastBoostPct ?? 100)}" oninput="PREFS.textContrastBoostPct=Number(this.value);savePrefs();var l=document.getElementById('v34ConLbl');if(l)l.textContent=this.value+'%';">
          </div>
          <div class="divider"></div>
          <label class="flbl">⚡ قوالب عرض سريعة</label>
          <div class="chips" style="margin-bottom:8px;">
            ${Object.entries(QUICK_DISPLAY_PROFILES_SAFE).map(([pk, po]) => `<button type="button" class="chip" onclick="applyQuickDisplayProfileSafe('${pk}')">${escHtml(po.label)}</button>`).join("")}
          </div>
          <label class="flbl">🎛️ إظهار وإخفاء عناصر الشاشة</label>
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;font-size:12px;">
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" ${PREFS.showWeekStrip!==false?'checked':''} onchange="PREFS.showWeekStrip=this.checked;savePrefs()"><span>شريط الأيام الـ 7</span></label>
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" ${PREFS.showHijriBar!==false?'checked':''} onchange="PREFS.showHijriBar=this.checked;savePrefs()"><span>شريط التاريخ الهجري</span></label>
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" ${PREFS.showTopProgress!==false?'checked':''} onchange="PREFS.showTopProgress=this.checked;savePrefs()"><span>خط التقدم العلوي</span></label>
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" ${PREFS.showTopFab!==false?'checked':''} onchange="PREFS.showTopFab=this.checked;savePrefs()"><span>زر الصعود للأعلى</span></label>
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" ${PREFS.showQuickDock!==false?'checked':''} onchange="PREFS.showQuickDock=this.checked;savePrefs()"><span>شريط الأزرار السريعة</span></label>
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" ${PREFS.ultraPerfMode?'checked':''} onchange="PREFS.ultraPerfMode=this.checked;savePrefs()"><span>🚀 وضع الأداء الفائق</span></label>
          </div>
        </div>`;
      } else if (fSec === "colors") {
        html += `<div class="card">
          <div class="card-head">
            <h3 class="card-title">🎨 لوحة الألوان الحرة والـ 21 لوحة</h3>
            <span class="badge">${PREFS.palette === 'custom' ? 'لون حر مخصّص' : escHtml((THEME_PALETTES[PREFS.palette] || THEME_PALETTES.gold).name)}</span>
          </div>
          <div class="small-note" style="margin-bottom:8px;">اختيار أي لوحة هنا يُفعّل الوضع المرن (نهاري أو ليلي / AMOLED) بألوانك الخاصة:</div>
          <div class="theme-grid">
            ${Object.entries(THEME_PALETTES).map(([k, pal]) => `
              <button type="button" class="theme-swatch ${PREFS.palette===k && PREFS.uiStylePreset==='classic_palette'?'active':''}" onclick="setPalettePref('${k}')">
                <span class="swatch-dots">
                  <span class="swatch-dot" style="background:${pal.primary};"></span>
                  <span class="swatch-dot" style="background:${pal.accent};"></span>
                </span>
                <b style="font-size:12px;">${pal.name}</b>
              </button>
            `).join("")}
          </div>
          <div class="divider"></div>
          <label class="flbl">ألوان حرة مخصصة:</label>
          <div class="row-flex">
            <div><label class="flbl">اللون الرئيسي</label><input type="color" value="${escHtml(PREFS.customPrimary||'#4A2C00')}" onchange="setCustomColorPref('primary',this.value)"></div>
            <div><label class="flbl">لون التمييز</label><input type="color" value="${escHtml(PREFS.customAccent||'#B45309')}" onchange="setCustomColorPref('accent',this.value)"></div>
          </div>
        </div>`;
      } else {
        html += `<div class="card">
          <div class="card-head"><h3 class="card-title">🏷️ اسم وهوية التطبيق وكثافة العرض</h3></div>
          <div class="field-group"><label class="flbl">العنوان الرئيسي</label><input type="text" id="prefAppTitle" value="${escHtml(PREFS.appTitle)}"></div>
          <div class="field-group"><label class="flbl">العنوان الفرعي</label><input type="text" id="prefAppSub" value="${escHtml(PREFS.appSub)}"></div>
          <button type="button" class="btn full green" style="margin-bottom:10px;" onclick="saveAppIdentity()">💾 حفظ العنوان والهوية</button>
          <div class="divider"></div>
          <label class="flbl">كثافة البطاقات</label>
          <div class="seg" style="margin-bottom:10px;">
            <button type="button" class="${PREFS.density!=='compact'?'active':''}" onclick="setDensityPref('normal')">مريح</button>
            <button type="button" class="${PREFS.density==='compact'?'active':''}" onclick="setDensityPref('compact')">مضغوط (محتوى أكثر)</button>
          </div>
          <div class="divider"></div>
          <label class="flbl">♿ إمكانية الوصول والحركة العمودية (Reduce Motion)</label>
          <label class="notif-toggle" style="margin-bottom:8px;">
            <input type="checkbox" ${PREFS.reduceMotion?'checked':''} onchange="PREFS.reduceMotion=this.checked;savePrefs();showToast(this.checked?'♿ تم تفعيل تقليل الحركة':'✨ تم تفعيل الحركات السلسة');render()">
            <span>تقليل الحركة والانتقالات (مريح للعين وللأجهزة الاقتصادية)</span>
          </label>
          <div class="seg" style="margin-bottom:10px;">
            <button type="button" class="${(PREFS.verticalMotionStyle||'smooth')==='smooth'?'active':''}" onclick="PREFS.verticalMotionStyle='smooth';savePrefs();render()">تمرير سلس</button>
            <button type="button" class="${PREFS.verticalMotionStyle==='reveal'?'active':''}" onclick="PREFS.verticalMotionStyle='reveal';savePrefs();render()">كشف عمودي متدرج</button>
            <button type="button" class="${PREFS.verticalMotionStyle==='off'?'active':''}" onclick="PREFS.verticalMotionStyle='off';savePrefs();render()">ثابت بلا حركة</button>
          </div>
          <button type="button" class="btn xs blue full" onclick="STATE.rulesSubTab='audio_hub';render()">🔊 الانتقال إلى مركز الصوت والإشعارات والاهتزاز والودجات ←</button>
        </div>`;
      }
    }

  } else if (sub === "settings") {
    const hwPct = Math.round((DB.settings.habitsWeight ?? 0.7) * 100);
    const twPct = 100 - hwPct;
    const tPct = Math.round((DB.settings.officeTarget ?? 0.85) * 100);
    const sPct = Math.round((DB.settings.streakThreshold ?? 0.8) * 100);
    const exQ = DB.settings.monthlyExemptQuota ?? 2;
    const maxT = getMaxTasks();
    const revDay = getReviewDay();
    const cur = getCurrency();
    const remD = parseInt(DB.settings.backupRemindDays, 10) || 0;

    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">⚖️ معايير الحساب والحوكمة</h3>
        <span class="badge muted">آخر تعديل: ${escHtml(DB.settings.lastGovernanceEdit||'—')}</span>
      </div>
      <div class="row-flex field-group">
        <div>
          <label class="flbl">وزن العادات (%)</label>
          <input type="number" id="setHabW" min="10" max="90" step="5" value="${hwPct}" oninput="document.getElementById('setTaskWPreview').textContent=(100-(parseInt(this.value,10)||0))+'%'">
        </div>
        <div>
          <label class="flbl">وزن المهام (تلقائي)</label>
          <div class="kpi-box" style="padding:8px 10px;"><b id="setTaskWPreview">${twPct}%</b></div>
        </div>
      </div>
      <div class="row-flex field-group">
        <div><label class="flbl">هدف المكتب (%)</label><input type="number" id="setTarget" min="40" max="150" step="5" value="${tPct}"></div>
        <div><label class="flbl">عتبة السلسلة (%)</label><input type="number" id="setStreak" min="40" max="120" step="5" value="${sPct}"></div>
      </div>
      <div class="row-flex field-group">
        <div><label class="flbl">حصة الإعفاء الشهري</label><input type="number" id="setExempt" min="0" max="15" value="${exQ}"></div>
        <div><label class="flbl">عدد المهام اليومية (1–7)</label><input type="number" id="setMaxTasks" min="1" max="7" value="${maxT}"></div>
      </div>
      <div class="row-flex field-group">
        <div>
          <label class="flbl">يوم المراجعة الأسبوعية</label>
          <select id="setRevDay">${AR_DAYS.map((d, i) => `<option value="${i}" ${revDay===i?'selected':''}>${d}</option>`).join("")}</select>
        </div>
        <div><label class="flbl">رمز العملة</label><input type="text" id="setCurrency" maxlength="5" value="${escHtml(cur)}"></div>
      </div>
      <div class="field-group">
        <label class="flbl">تذكير النسخ الاحتياطي التلقائي</label>
        <select id="setBackupRemind">
          <option value="0" ${remD===0?'selected':''}>معطّل</option>
          <option value="7" ${remD===7?'selected':''}>كل 7 أيام (موصى به)</option>
          <option value="14" ${remD===14?'selected':''}>كل 14 يوماً</option>
          <option value="30" ${remD===30?'selected':''}>كل 30 يوماً</option>
        </select>
      </div>
      <label class="flbl">وضع الحساب الافتراضي عند فتح التطبيق</label>
      <div class="seg" style="margin-bottom:11px;">
        <button class="${PREFS.defaultMetric==='actual'?'active':''}" onclick="setDefaultMetricPref('actual')">فعلي (مع المكافأة)</button>
        <button class="${PREFS.defaultMetric==='capped'?'active':''}" onclick="setDefaultMetricPref('capped')">منضبط (≤100%)</button>
      </div>
      <button class="btn full green" onclick="saveGovernanceSettings()">💾 حفظ جميع الإعدادات</button>
    </div>

    <div class="card" style="border-right:4px solid ${isAnyLockEnabled()?'var(--green)':'var(--muted)'};">
      <div class="card-head">
        <h3 class="card-title">🔐 الأمان وقفل التطبيق (بصمة • نمط • PIN)</h3>
        <span class="badge ${isAnyLockEnabled()?'green':'muted'}">${isAnyLockEnabled()?'محمي 🔒':'مفتوح 🔓'}</span>
      </div>
      <div class="small-note" style="margin-bottom:10px;">يمكنك تفعيل بصمة الشاشة/قفل الهاتف الأصلي، أو رسم نمط من 9 نقاط، أو رمز PIN — أو الجمع بينها معاً لفتح سريع وآمن.</div>

      <!-- 1. Native Android Biometric / Screen Lock -->
      <div class="list-item" style="cursor:default;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div>
            <b>👆 بصمة الشاشة ونمط قفل الهاتف</b>
            <div class="small-note">يستخدم بصمة شاشة هاتفك أو نمط/رمز شاشة أندرويد الأصلي</div>
          </div>
          <span class="badge ${PREFS.bioEnabled?'green':'muted'}">${PREFS.bioEnabled?'مفعّل':'معطّل'}</span>
        </div>
        <div class="item-actions">
          ${PREFS.bioEnabled
            ? `<button class="btn xs red" onclick="disableBiometricLock()">إيقاف البصمة</button>`
            : `<button class="btn xs green" onclick="enableBiometricLock()">تفعيل بصمة الشاشة ✓</button>`}
        </div>
      </div>

      <!-- 2. Internal 9-Dot Pattern Lock -->
      <div class="list-item" style="cursor:default;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div>
            <b>🔗 نمط القفل الداخلي (9 نقاط)</b>
            <div class="small-note">نمط مرسوم خاص بالتطبيق يعمل على الهاتف والمتصفح</div>
          </div>
          <span class="badge ${PREFS.patternEnabled?'green':'muted'}">${PREFS.patternEnabled?'مفعّل':'معطّل'}</span>
        </div>
        <div class="item-actions">
          <button class="btn xs ${PREFS.patternEnabled?'secondary':'green'}" onclick="openSetPatternModal()">${PREFS.patternEnabled?'✏️ تغيير النمط':'🔗 رسم نمط جديد'}</button>
          ${PREFS.patternEnabled ? `<button class="btn xs red" onclick="disablePatternLock()">تعطيل</button>` : ""}
        </div>
      </div>

      <!-- 3. Internal PIN Lock -->
      <div class="list-item" style="cursor:default;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div>
            <b>🔢 رمز PIN السري (4–6 أرقام)</b>
            <div class="small-note">رمز رقمي سريع ومفيد كبديل احتياطي</div>
          </div>
          <span class="badge ${PREFS.pinEnabled?'green':'muted'}">${PREFS.pinEnabled?'مفعّل':'معطّل'}</span>
        </div>
        <div class="item-actions">
          <button class="btn xs ${PREFS.pinEnabled?'secondary':'green'}" onclick="openSetPinModal()">${PREFS.pinEnabled?'🔑 تغيير PIN':'🔐 تفعيل PIN'}</button>
          ${PREFS.pinEnabled ? `<button class="btn xs red" onclick="openDisablePinModal()">تعطيل</button>` : ""}
        </div>
      </div>

      ${isAnyLockEnabled() ? `
        <div class="divider"></div>
        <label style="display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:12.5px;cursor:pointer;">
          <input type="checkbox" ${PREFS.lockOnResume?'checked':''} onchange="toggleLockOnResumePref(this.checked);render()" style="width:18px;height:18px;accent-color:var(--accent);">
          <span>إعادة القفل تلقائياً عند مغادرة التطبيق</span>
        </label>
        ${PREFS.lockOnResume ? `
          <div class="field-group">
            <label class="flbl">مهلة إعادة القفل التلقائي</label>
            <select onchange="PREFS.lockTimeoutSec=Number(this.value);savePrefs()">
              ${[[0,"فوراً (0 ثانية)"],[5,"بعد 5 ثوانٍ"],[30,"بعد 30 ثانية"],[60,"بعد دقيقة واحدة"],[300,"بعد 5 دقائق"]].map(([s,l]) => `<option value="${s}" ${(PREFS.lockTimeoutSec??5)===s?'selected':''}>${l}</option>`).join("")}
            </select>
          </div>
        ` : ""}
        <button class="btn full" onclick="lockAppNow(true)">🔒 اختبار القفل الآن</button>
      ` : ""}
    </div>
    <div class="card" style="border-right:4px solid var(--green);">
      <div class="card-head">
        <h3 class="card-title">🔔 تذكيرات أندرويد المحلية والاهتزاز</h3>
        <span class="badge ${getLocalNotifPlugin()?'green':'amber'}">${getLocalNotifPlugin()?'أندرويد مفعّل ✓':'معاينة المتصفح'}</span>
      </div>
      <div class="native-pill-row">
        <span class="badge ${getLocalNotifPlugin()?'green':'muted'}">الإشعارات: ${getLocalNotifPlugin()?'✓':'—'}</span>
        <span class="badge ${getNativeHapticsPlugin()?'green':'muted'}">الاهتزاز: ${getNativeHapticsPlugin()?'✓':'—'}</span>
        <span class="badge ${getNativeStatusBarPlugin()?'green':'muted'}">الشريط العلوي: ${getNativeStatusBarPlugin()?'✓':'—'}</span>
        <span class="badge blue" id="notifPendingBadge">${escHtml(LAST_NOTIF_PENDING_INFO || 'جاهز للجدولة')}</span>
      </div>
      <label class="notif-toggle" style="margin-bottom:8px;">
        <input type="checkbox" ${PREFS.hapticsEnabled!==false?'checked':''} onchange="toggleHapticsPref(this.checked)">
        <span>📳 اهتزاز خفيف عند التسجيل والتنقل والخطأ</span>
      </label>
      <div class="divider"></div>
      <label class="notif-toggle" style="margin-bottom:6px;">
        <input type="checkbox" id="ntfMaster" ${PREFS.notifEnabled?'checked':''}>
        <span>🔔 تفعيل التذكيرات اليومية دون إنترنت</span>
      </label>
      <div class="notif-row">
        <label class="notif-toggle"><input type="checkbox" id="ntfFajrOn" ${PREFS.notifFajrOn?'checked':''}><span>🌅 انطلاقة الفجر</span></label>
        <input type="time" id="ntfFajrTime" value="${escHtml(PREFS.notifFajrTime || '04:30')}">
      </div>
      <div class="notif-row">
        <label class="notif-toggle"><input type="checkbox" id="ntfEvenOn" ${PREFS.notifEveningOn?'checked':''}><span>🌙 إقرار مهام الغد</span></label>
        <input type="time" id="ntfEvenTime" value="${escHtml(PREFS.notifEveningTime || '22:45')}">
      </div>
      <div class="notif-row">
        <label class="notif-toggle"><input type="checkbox" id="ntfRevOn" ${PREFS.notifReviewOn?'checked':''}><span>🕌 مراجعة ${AR_DAYS[getReviewDay()]}</span></label>
        <input type="time" id="ntfRevTime" value="${escHtml(PREFS.notifReviewTime || '15:00')}">
      </div>
      <label class="notif-toggle" style="margin-top:6px;">
        <input type="checkbox" id="ntfSp24On" ${PREFS.notifSpend24hOn?'checked':''}>
        <span>💰 تنبيه انتهاء مهلة 24 ساعة في بيت المال</span>
      </label>
      <label class="notif-toggle" style="margin-top:6px;margin-bottom:10px;">
        <input type="checkbox" id="ntfFocusOn" ${PREFS.notifFocusDoneOn?'checked':''}>
        <span>⏱️ تنبيه انتهاء مؤقت التركيز في الخلفية</span>
      </label>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;padding:7px 9px;background:var(--card-alt);border:1px solid var(--border);border-radius:10px;">
        <span style="font-size:11.5px;font-weight:700;">⏱️ إذن المنبّه الدقيق: <span id="exactAlarmBadge" class="badge ${LAST_EXACT_ALARM_STATUS==='granted'?'green':(LAST_EXACT_ALARM_STATUS==='denied'?'amber':'muted')}">${LAST_EXACT_ALARM_STATUS==='granted'?'ممنوح ✓':(LAST_EXACT_ALARM_STATUS==='denied'?'تقريبي (يُنصح بتفعيله)':'غير مفحوص')}</span></span>
        <button class="btn xs secondary" onclick="openExactAlarmSettings()">فتح الإعدادات</button>
      </div>
      <button class="btn green full" style="margin-bottom:7px;" onclick="saveAndScheduleNotifications(true)">🔔 حفظ وجدولة التذكيرات</button>
      <div class="row-flex">
        <button class="btn secondary" onclick="sendTestNotification5s()">🧪 تجربة (5ث)</button>
        <button class="btn red" onclick="cancelAllScheduledNotifs()">🔕 إلغاء الكل</button>
      </div>
      <div class="divider"></div>
      <div style="font-weight:800;font-size:12.5px;margin-bottom:6px;color:var(--primary);">🌙 التقويم الهجري المزدوج (أم القرى)</div>
      <label class="notif-toggle" style="margin-bottom:6px;">
        <input type="checkbox" ${PREFS.showHijri!==false?'checked':''} onchange="toggleShowHijriPref(this.checked)">
        <span>إظهار التاريخ الهجري ومواسم العبادات في الشريط العلوي</span>
      </label>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
        <span class="small-note">تعديل فرق الرؤية الشرعية:</span>
        <div class="chips">
          ${[-2,-1,0,1,2].map(d => `<button class="chip ${(Number(PREFS.hijriOffset)||0)===d?'active':''}" onclick="setHijriOffsetPref(${d})">${d>0?'+'+d:d}</button>`).join("")}
        </div>
      </div>
      <div class="divider"></div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:7px;">
        <div style="font-weight:800;font-size:12.5px;color:var(--primary);">📱 ويدجت الشاشة الرئيسية</div>
        <span class="badge ${getWidgetBridgePlugin()?'green':'muted'}" id="widgetStatusBadge">${getWidgetBridgePlugin() ? ('متاح ✓ • مضاف: ' + LAST_WIDGET_COUNT) : 'وضع المتصفح'}</span>
      </div>
      <div class="small-note" style="margin-bottom:8px;">يعرض نسبة اليوم والسلسلة والتاريخ الهجري وأهم مكتب مع أزرار سريعة (<b>تسجيل 30ث</b> و<b>تركيز</b>) — دون إظهار الملاحظات الخاصة أو المبالغ المالية.</div>
      <div class="row-flex">
        <button class="btn green sm" onclick="STATE.rulesSubTab='audio_hub';STATE.audioHubTab='widgets';render()">🧩 استوديو الودجات الـ 4</button>
        <button class="btn secondary sm" onclick="refreshWidgetStatus(true)">🔄 تحديث الويدجت</button>
      </div>
    </div>
    <div class="card" style="border-right:4px solid var(--blue);">
      <div class="card-head">
        <h3 class="card-title">📊 تحليل الاستخدام وتبسيط الواجهة (30 يوماً)</h3>
        <span class="badge blue">محلي 100%</span>
      </div>
      <div class="small-note" style="margin-bottom:8px;">عدّاد صامت يسجّل على هاتفك فقط عدد مرات فتحك لكل شاشة وأداة خلال آخر 30 يوماً، لتكتشف ما تستخدمه فعلاً وتُخفي ما يشتّتك دون حذف أي بيانات.</div>
      <div class="row-flex">
        <button class="btn blue sm" onclick="openUsageAuditModal()">🔍 عرض تقرير الـ 30 يوماً وتقليم الزوائد</button>
        <button class="btn secondary sm" onclick="openTimeWindowConfigModal()">🌅 تخصيص الفجر/المساء</button>
      </div>
    </div>
    <div class="card">
      <div class="card-head">
        <h3 class="card-title">ℹ️ حول التطبيق والإصدار</h3>
        <span class="badge green bidi-ltr">${APP_VERSION} ${APP_VERSION_NAME}</span>
      </div>
      <div class="small-note" style="margin-bottom:8px;">
        تاريخ البناء: <b class="bidi-ltr">${APP_BUILD_DATE}</b> • التشفير: <b class="bidi-ltr">${escHtml(getCryptoBadgeLabel())}</b><br>
        السجل الحالي: <b>${DB.offices.length} مكاتب</b> • <b>${DB.habits.length} عادة</b> • <b>${Object.keys(DB.habitLogs).length} يوم عادات</b> • <b>${Object.keys(DB.taskLogs).length} يوم مهام</b>
      </div>
      <button class="btn secondary full" onclick="openWhatsNewModal()">✨ عرض الجديد في ${APP_VERSION}</button>
    </div>`;
  } else if (sub === "audio_hub") {
    html += renderNeonAudioHapticsWidgetHub();
  } else if (sub === "cloud") {
    const cfg = isCloudConfigured();
    const dirty = cfg && PREFS.localUpdatedAt > (PREFS.lastSyncedAt || 0);
    html += `<div class="card" style="border-right:4px solid ${cfg?(dirty?'var(--gold)':'var(--green)'):'var(--blue)'};">
      <div class="card-head">
        <h3 class="card-title">☁️ مزامنة حساب غوغل (Google Drive)</h3>
        <span class="badge ${cfg?(dirty?'amber':'green'):'muted'}">${!cfg?'غير مربوط':(dirty?'تعديلات بانتظار الرفع':'متزامن ✓')}</span>
      </div>
      <div class="small-note" style="margin-bottom:10px;">اربط التطبيق بحسابك في Gmail لمزامنة بياناتك وتعديلاتك بين أكثر من هاتف عبر مجلد <b>Offices11_Sync</b> في Google Drive الخاص بك (مع حفظ نسخة احتياطية سابقة تلقائياً).</div>

      ${PREFS.lastSyncStatus ? `<div class="shield-box" style="margin-bottom:10px;">${escHtml(PREFS.lastSyncStatus)}</div>` : ""}

      <div class="kpi-grid" style="margin-bottom:11px;">
        <div class="kpi-box">
          <span class="kpi-lbl">آخر مزامنة سحابية</span>
          <span class="kpi-val" style="font-size:12.5px;">${fmtDateTimeAr(PREFS.lastSyncedAt)}</span>
        </div>
        <div class="kpi-box">
          <span class="kpi-lbl">آخر تعديل على هذا الهاتف</span>
          <span class="kpi-val" style="font-size:12.5px;">${fmtDateTimeAr(PREFS.localUpdatedAt)}</span>
        </div>
      </div>

      <div style="display:grid;gap:8px;margin-bottom:12px;">
        <button class="btn green full" onclick="smartCloudSync()">🔄 مزامنة ذكية الآن (تلقائية وآمنة)</button>
        <button class="btn blue full" onclick="v48SmartDeltaMergeNow()">🔀 دمج تفاضلي ذكي (دمج تعديلات الجهازين دون تعارض)</button>
        <div class="row-flex">
          <button class="btn" onclick="cloudPushNow(false,false)">⬆️ رفع للسحابة</button>
          <button class="btn blue" onclick="cloudPullNow(false)">⬇️ سحب من السحابة</button>
        </div>
        <button class="btn secondary full" onclick="testCloudPing()">🔍 اختبار الاتصال بحساب غوغل</button>
      </div>

      <div class="divider"></div>
      <h4 style="margin:6px 0 8px;font-size:13px;color:var(--primary);">⚙️ بيانات ربط حساب غوغل (تُدخل مرة واحدة في كل هاتف)</h4>
      <div class="field-group">
        <label class="flbl">📧 بريد غوغل (Gmail) المطابق لـ ALLOWED_EMAIL</label>
        <input type="text" id="csEmail" style="direction:ltr;" value="${escHtml(PREFS.syncEmail||'')}" placeholder="example@gmail.com">
      </div>
      <div class="field-group">
        <label class="flbl">🔗 رابط تطبيق الويب (Web App URL من Apps Script)</label>
        <input type="text" id="csUrl" style="direction:ltr;font-size:11.5px;" value="${escHtml(PREFS.syncUrl||'')}" placeholder="https://script.google.com/macros/s/.../exec">
      </div>
      <div class="field-group">
        <label class="flbl">🔑 كلمة سر المزامنة (SECRET_KEY)</label>
        <input type="password" id="csSecret" style="direction:ltr;" value="${escHtml(PREFS.syncSecret||'')}" placeholder="نفس كلمة السر التي وضعتها في السكربت">
      </div>
      <div class="field-group">
        <label class="flbl">📱 اسم هذا الهاتف (للتمييز بين الأجهزة)</label>
        <input type="text" id="csDevice" value="${escHtml(PREFS.syncDeviceName||'هاتفي الأساسي')}" placeholder="مثال: Redmi Note 15 Pro">
      </div>
      <label style="display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:12.5px;cursor:pointer;">
        <input type="checkbox" id="csAuto" ${PREFS.syncAuto?'checked':''} style="width:18px;height:18px;accent-color:var(--green);">
        <span>رفع تلقائي في الخلفية بعد كل تعديل (عند توفر الإنترنت)</span>
      </label>
      <div class="divider"></div>
      <label style="display:flex;align-items:center;gap:8px;margin-bottom:6px;font-size:12.5px;font-weight:700;cursor:pointer;">
        <input type="checkbox" id="csEncOn" ${PREFS.cloudEncryptEnabled?'checked':''} onchange="toggleCloudEncryptPref(this.checked)" style="width:18px;height:18px;accent-color:var(--accent);">
        <span>🔐 تشفير البيانات قبل الرفع إلى Google Drive (<span class="bidi-ltr">AES-256-GCM</span>)</span>
      </label>
      <div class="field-group">
        <label class="flbl">تلميح اختياري لكلمة مرور التشفير (لا تُخزَّن كلمة المرور نفسها)</label>
        <input type="text" id="csEncHint" value="${escHtml(PREFS.cloudEncryptHint||'')}" placeholder="مثال: رقم عزيز أو عبارة تذكير">
      </div>
      <div style="display:flex;gap:6px;align-items:center;margin-bottom:8px;flex-wrap:wrap;">
        <span class="badge ${CLOUD_PASS_CACHE?'green':'muted'}">${CLOUD_PASS_CACHE?'✓ كلمة مرور الجلسة مضبوطة':'كلمة مرور الجلسة غير مُدخلة'}</span>
        <button class="btn xs secondary" onclick="promptSetCloudPassphrase(null)">🔑 ضبط كلمة مرور الجلسة</button>
      </div>
      <div class="enc-warn-box">⚠️ تنبيه أمني: كلمة مرور التشفير تبقى في ذاكرة الجلسة فقط ولا تُحفظ في الهاتف. فقدانها يعني عدم إمكانية فك تشفير النسخة السحابية المشفّرة.</div>
      <button class="btn full green" onclick="saveCloudSyncSettings()">💾 حفظ بيانات الربط</button>
    </div>`;
  } else if (sub === "sync") {
    const isNative = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === "function" && window.Capacitor.isNativePlatform());
    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">📤 التصدير إلى Excel والنسخ الاحتياطي</h3>
        <span class="badge ${isNative?'green':'blue'}">${isNative?'وضع أندرويد الأصلي ✓':'وضع المتصفح'}</span>
      </div>
      <div class="small-note" style="margin-bottom:8px;">جميع بياناتك محفوظة محلياً دون إنترنت. آخر نسخة احتياطية: <b>${escHtml(PREFS.lastBackupDate || 'لم تُسجَّل بعد')}</b><br>محرك التخزين الأساسي: <b style="color:${IDB_ENGINE_STATE.ready?'var(--green)':'var(--amber)'};">${IDB_ENGINE_STATE.ready ? (IDB_ENGINE_STATE.mode==='idb_only'?'IndexedDB فقط (تجاوز سقف 5MB بنجاح ✓)':'IndexedDB رئيسي + مرآة فورية ✓') : 'جاري تهيئة IndexedDB...'}</b></div>
      ${(() => {
        const hDays = Object.keys(DB.habitLogs || {}).length;
        const tDays = Object.keys(DB.taskLogs || {}).length;
        const spCnt = (DB.spending || []).length;
        const kbSize = (new Blob([JSON.stringify(DB)]).size / 1024).toFixed(1);
        return `<div class="bk-stats-grid">
          <div class="bk-stat-box"><span class="bkv">${hDays}</span><span class="bkl">يوم عادات</span></div>
          <div class="bk-stat-box"><span class="bkv">${tDays}</span><span class="bkl">يوم مهام</span></div>
          <div class="bk-stat-box"><span class="bkv">${spCnt}</span><span class="bkl">بند إنفاق</span></div>
          <div class="bk-stat-box"><span class="bkv">${kbSize}KB</span><span class="bkl">حجم القاعدة</span></div>
        </div>`;
      })()}
      <div style="display:grid;gap:9px;">
        <div class="sync-group-lbl">1) التصدير والتقارير</div>
        <button class="btn green full" onclick="exportToXLSX()">📗 تصدير ملف Excel حقيقي (9 أوراق — .xlsx)</button>
        <div class="row-flex">
          <button class="btn secondary" onclick="exportHabitsCSV()">📄 تصدير العادات CSV</button>
          <button class="btn secondary" onclick="exportSpendingCSV()">💰 تصدير الإنفاق CSV</button>
        </div>
        <button class="btn blue full" onclick="openPrintableReportModal()">🖨️ تقرير شهري / سنوي قابل للطباعة (A4 PDF — عمود واحد)</button>
        <div class="divider"></div>
        <div class="sync-group-lbl">2) النسخ الاحتياطي (عادي ومشفّر)</div>
        <button class="btn full" onclick="exportJSON()">💾 تصدير ومشاركة نسخة احتياطية كاملة (.json)</button>
        <button class="btn blue full" onclick="openSnapshotVaultModal()">🕰️ خزنة الاسترجاع الزمني (آخر 30 لقطة موثّقة SHA-256)</button>
        <button class="btn full" style="background:#5B21B6;color:#FFFDF7;" onclick="openExportEncryptedModal()">🔐 تصدير نسخة مشفّرة بكلمة مرور (<span class="bidi-ltr">AES-256 .json</span>)</button>
        <button class="btn blue full" onclick="copyJSONToClipboard()">📋 نسخ نص النسخة الاحتياطية (JSON) للحافظة</button>
        <div class="divider"></div>
        <div class="sync-group-lbl">3) الدمج الذكي والاستعادة والمعاينة</div>
        <button class="btn secondary full" onclick="openBackupInspectorModal()">🔬 فحص ومعاينة أي ملف نسخة احتياطية قبل الاستعادة</button>
        <label class="btn green full" style="cursor:pointer;">
          🔀 دمج ذكي يومياً من ملف (.json) دون مسح أيامك الحالية
          <input type="file" accept=".json,application/json" style="display:none;" onchange="importSmartMergeJSON(event)">
        </label>
        <button class="btn secondary full" onclick="openPasteJSONModal()">📥 استعادة كاملة عبر لصق نص (JSON)</button>
        <label class="btn secondary full" style="cursor:pointer;">
          📂 استيراد / استبدال كامل من ملف (.json)
          <input type="file" accept=".json,application/json" style="display:none;" onchange="importJSON(event)">
        </label>
      </div>
    </div>

    <div class="card" style="border-right:4px solid var(--red);">
      <div class="card-head"><h3 class="card-title">🧰 خيارات الصيانة وإعادة الضبط</h3></div>
      <div style="display:grid;gap:8px;">
        <button class="btn blue full" onclick="runDataIntegrityCheck()">🔍 فحص وإصلاح صحة قاعدة البيانات تلقائياً</button>
        <button class="btn secondary full" onclick="openDiagnosticModal()">🩺 عرض السجل التشخيصي للنظام</button>
        <button class="btn secondary full" onclick="resetVisualPrefsOnly()">🎨 إعادة ضبط الألوان والشكل فقط (دون مسح أي بيانات)</button>
        <button class="btn secondary full" onclick="clearLogsKeepStructure()">🧹 تفريغ السجل اليومي فقط (إبقاء المكاتب والعادات والقواعد)</button>
        <button class="btn red full" onclick="resetToSeed()">⚠️ استعادة بيانات Excel الأصلية (16/12/2026)</button>
      </div>
    </div>`;
  }

  return html;
}


function uint8ToBase64(u8) {
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < u8.length; i += chunk) {
    bin += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
  }
  return btoa(bin);
}


async function saveOrShareBinaryFile(u8Bytes, filename, mime, dialogTitle, toastOk = "✓ تم تجهيز ملف Excel الحقيقي (.xlsx)", toastErr = "⚠ تعذّر حفظ ملف .xlsx — جرّب CSV") {
  const cap = window.Capacitor;
  const isNative = !!(cap && typeof cap.isNativePlatform === "function" && cap.isNativePlatform());
  const Plugins = cap && cap.Plugins ? cap.Plugins : {};

  if (isNative && Plugins.Filesystem) {
    SHARE_IN_PROGRESS = true;
    setTimeout(() => { SHARE_IN_PROGRESS = false; }, 12000);
    try {
      const b64 = uint8ToBase64(u8Bytes);
      const writeRes = await Plugins.Filesystem.writeFile({
        path: filename, data: b64, directory: "CACHE"
      });
      try {
        await Plugins.Filesystem.writeFile({ path: filename, data: b64, directory: "DOCUMENTS" });
      } catch (eDoc) {}
      if (Plugins.Share) {
        try {
          await Plugins.Share.share({ title: filename, dialogTitle, files: [writeRes.uri] });
          hapticTap("success");
          showToast(toastOk);
          return;
        } catch (shareErr) {
          const msg = String(shareErr && shareErr.message ? shareErr.message : shareErr);
          if (/cancel/i.test(msg)) { showToast("تم إلغاء المشاركة"); return; }
          await Plugins.Share.share({ title: filename, dialogTitle, url: writeRes.uri });
          return;
        }
      }
      showToast("✓ تم حفظ الملف: " + filename);
      return;
    } catch (err) {
      logDiag("WARN", "Binary save failed: " + String(err && err.message ? err.message : err));
      showToast(toastErr);
      return;
    }
  }

  try {
    const blob = new Blob([u8Bytes], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    hapticTap("success");
    showToast(toastOk.includes("Excel") ? ("✓ بدأ تنزيل Excel الحقيقي: " + filename) : toastOk);
  } catch (e) {
    showToast(toastErr);
  }
}


async function exportJSON() {
  const payload = buildCloudSyncPayload();
  const content = JSON.stringify(payload, null, 2);
  PREFS.lastBackupDate = getTodayISO();
  savePrefs();
  await saveOrShareFile(
    content,
    `Offices11_${APP_VERSION_SHORT}_Backup_${getTodayISO()}.json`,
    "application/json;charset=utf-8",
    "نسخة احتياطية JSON — منظومة المكاتب"
  );
}

async function saveOrShareFile(content, filename, mime, dialogTitle) {
  const cap = window.Capacitor;
  const isNative = !!(cap && typeof cap.isNativePlatform === "function" && cap.isNativePlatform());
  const Plugins = cap && cap.Plugins ? cap.Plugins : {};

  if (isNative && Plugins.Filesystem) {
    SHARE_IN_PROGRESS = true;
    setTimeout(() => { SHARE_IN_PROGRESS = false; }, 12000);
    try {
      const writeRes = await Plugins.Filesystem.writeFile({
        path: filename,
        data: content,
        directory: "CACHE",
        encoding: "utf8"
      });

      try {
        await Plugins.Filesystem.writeFile({
          path: filename,
          data: content,
          directory: "DOCUMENTS",
          encoding: "utf8"
        });
      } catch (eDoc) {}

      if (Plugins.Share) {
        try {
          await Plugins.Share.share({
            title: filename,
            dialogTitle: dialogTitle,
            files: [writeRes.uri]
          });
          showToast("✓ تم تجهيز الملف للحفظ أو الفتح في Excel");
          return;
        } catch (shareErr) {
          const msg = String(shareErr && shareErr.message ? shareErr.message : shareErr);
          if (/cancel/i.test(msg)) {
            showToast("تم إلغاء المشاركة");
            return;
          }
          await Plugins.Share.share({
            title: filename,
            dialogTitle: dialogTitle,
            url: writeRes.uri
          });
          showToast("✓ تم تجهيز الملف للمشاركة");
          return;
        }
      }
      showToast("✓ تم حفظ الملف: " + filename);
      return;
    } catch (err) {
      showToast("⚠ تعذّر التصدير المباشر — جرّب زر نسخ JSON للحافظة");
      return;
    }
  }

  downloadBlob(content, filename, mime);
  showToast("✓ بدأ تنزيل الملف: " + filename);
}

async function copyJSONToClipboard() {
  const text = JSON.stringify(DB);
  PREFS.lastBackupDate = getTodayISO();
  savePrefs();
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      showToast("📋 تم نسخ كامل بياناتك (JSON) للحافظة بنجاح");
      return;
    }
  } catch (e) {}
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    if (ok) showToast("📋 تم نسخ كامل بياناتك (JSON) للحافظة بنجاح");
    else showToast("⚠ لم ينجح النسخ التلقائي");
  } catch (e) {
    showToast("⚠ تعذّر النسخ للحافظة");
  }
}

function togglePrivacyBlur() {
  const on = document.body.classList.toggle("privacy-blur");
  updateMenuAlertDot();
  showToast(on ? "👁️ وضع الخصوصية السريع مفعّل (تم تمويه الأرقام والملاحظات)" : "👁️ تم إلغاء تمويه الخصوصية");
}

function csvEsc(v) {
  const s = String(v === null || v === undefined ? "" : v).replace(/"/g, '""');
  return `"${s}"`;
}

async function exportHabitsCSV() {
  const dates = Object.keys(DB.habitLogs || {}).sort();
  const headers = ["التاريخ", "اليوم", ...DB.offices.map(o => o.name), "الموسم", "الملاحظة"];
  const lines = [headers.map(csvEsc).join(",")];
  dates.forEach(d => {
    const hl = DB.habitLogs[d] || {};
    const sc = hl.scores || {};
    const row = [
      d,
      getArDay(d),
      ...DB.offices.map(o => sc[o.id] === "exempt" ? "معفى" : (typeof sc[o.id] === "number" ? (sc[o.id] * 100).toFixed(1) + "%" : "")),
      hl.season || "",
      hl.note || ""
    ];
    lines.push(row.map(csvEsc).join(","));
  });
  const csv = "\uFEFF" + lines.join("\r\n");
  await saveOrShareFile(csv, `Offices11_${APP_VERSION_SHORT}_Habits_${getTodayISO()}.csv`, "text/csv;charset=utf-8", "تصدير سجل العادات CSV");
}

async function exportSpendingCSV() {
  const headers = ["التاريخ", "البند", "التصنيف", "المبلغ", "العملة", "انتظار 24س", "القرار"];
  const cur = getCurrency();
  const lines = [headers.map(csvEsc).join(",")];
  (DB.spending || []).forEach(s => {
    lines.push([s.date, s.item, s.category || "عام", s.amount, cur, s.waited24h, s.decision].map(csvEsc).join(","));
  });
  const csv = "\uFEFF" + lines.join("\r\n");
  await saveOrShareFile(csv, `Offices11_${APP_VERSION_SHORT}_Spending_${getTodayISO()}.csv`, "text/csv;charset=utf-8", "تصدير الإنفاق الذكي CSV");
}

function printExecutiveReport() {
  const txt = buildExecutiveReportText(STATE.reportRange || "30");
  try {
    const w = window.open("", "_blank");
    if (w) {
      const stOpen = "<st" + "yle>";
      const stClose = "</st" + "yle>";
      w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>التقرير التنفيذي — ${escHtml(PREFS.appTitle)}</title>` +
        stOpen + `body{font-family:Tahoma,Arial,sans-serif;padding:28px;line-height:1.8;color:#111;max-width:720px;margin:0 auto;}
        h1{color:#4A2C00;border-bottom:2px solid #D97706;padding-bottom:8px;font-size:20px;}
        pre{white-space:pre-wrap;font-family:inherit;font-size:14px;background:#FAF4E6;padding:18px;border-radius:12px;border:1px solid #E7D5B8;}` + stClose +
        `</head><body><h1>${escHtml(PREFS.appTitle)}</h1><pre>${escHtml(txt)}</pre></body></html>`);
      w.document.close();
      setTimeout(() => { try { w.print(); } catch (e) {} }, 300);
      return;
    }
  } catch (e) {}
  try { window.print(); } catch (e2) { openExecutiveReportModal(); }
}

function executeSmartMergeObject(inc) {
  if (!inc || typeof inc !== "object" || !inc.habitLogs) throw new Error("invalid");
  captureUndoSnapshot("الدمج الذكي الشامل للنسخة");
  let addedH = 0, addedT = 0, addedSp = 0, addedF = 0, addedB = 0, addedSg = 0, addedTpl = 0, addedPr = 0, addedRev = 0;

  Object.keys(inc.habitLogs || {}).forEach(d => {
    if (!DB.habitLogs[d]) { DB.habitLogs[d] = inc.habitLogs[d]; addedH++; }
  });
  Object.keys(inc.taskLogs || {}).forEach(d => {
    if (!DB.taskLogs[d]) { DB.taskLogs[d] = inc.taskLogs[d]; addedT++; }
  });
  const spIds = new Set((DB.spending || []).map(x => x.id));
  (inc.spending || []).forEach(s => {
    if (s && s.id && !spIds.has(s.id)) { DB.spending.push(s); spIds.add(s.id); addedSp++; }
  });
  const fIds = new Set((DB.focusLogs || []).map(x => x.id));
  (inc.focusLogs || []).forEach(fl => {
    if (fl && fl.id && !fIds.has(fl.id)) { DB.focusLogs.push(fl); fIds.add(fl.id); addedF++; }
  });
  if (!Array.isArray(DB.taskBacklog)) DB.taskBacklog = [];
  const bIds = new Set(DB.taskBacklog.map(x => x.id));
  const bNames = new Set(DB.taskBacklog.map(x => (x.name || "").trim()));
  (inc.taskBacklog || []).forEach(b => {
    const nm = (b && b.name ? b.name : "").trim();
    if (b && nm && !bIds.has(b.id) && !bNames.has(nm)) {
      DB.taskBacklog.push(b); bIds.add(b.id); bNames.add(nm); addedB++;
    }
  });
  if (!Array.isArray(DB.savingsGoals)) DB.savingsGoals = [];
  const sgIds = new Set(DB.savingsGoals.map(x => x.id));
  const sgNames = new Set(DB.savingsGoals.map(x => (x.name || "").trim()));
  (inc.savingsGoals || []).forEach(g => {
    const nm = (g && g.name ? g.name : "").trim();
    if (g && nm && !sgIds.has(g.id) && !sgNames.has(nm)) {
      DB.savingsGoals.push(g); sgIds.add(g.id); sgNames.add(nm); addedSg++;
    }
  });
  if (!Array.isArray(DB.taskTemplates)) DB.taskTemplates = [];
  const tplIds = new Set(DB.taskTemplates.map(x => x.id));
  const tplNames = new Set(DB.taskTemplates.map(x => (x.name || "").trim()));
  (inc.taskTemplates || []).forEach(t => {
    const nm = (t && t.name ? t.name : "").trim();
    if (t && nm && !tplIds.has(t.id) && !tplNames.has(nm)) {
      DB.taskTemplates.push(t); tplIds.add(t.id); tplNames.add(nm); addedTpl++;
    }
  });
  if (!Array.isArray(DB.proposals)) DB.proposals = [];
  const prIds = new Set(DB.proposals.map(x => x.id));
  (inc.proposals || []).forEach(p => {
    if (p && p.id && !prIds.has(p.id)) { DB.proposals.push(p); prIds.add(p.id); addedPr++; }
  });
  if (!DB.weeklyReviews || typeof DB.weeklyReviews !== "object") DB.weeklyReviews = {};
  Object.keys(inc.weeklyReviews || {}).forEach(d => {
    if (!DB.weeklyReviews[d]) { DB.weeklyReviews[d] = inc.weeklyReviews[d]; addedRev++; }
  });
  if (!DB.weeklyNotes || typeof DB.weeklyNotes !== "object") DB.weeklyNotes = {};
  Object.keys(inc.weeklyNotes || {}).forEach(d => {
    if (!DB.weeklyNotes[d]) DB.weeklyNotes[d] = inc.weeklyNotes[d];
  });

  DB = hydrateDB(DB);
  saveDB();
  hapticTap("success");
  logDiag("MERGE", `V21 merge: +${addedH}h +${addedT}t +${addedSp}sp +${addedF}f +${addedB}b +${addedSg}sg +${addedTpl}tpl +${addedPr}pr +${addedRev}rev`);
  showUndoToast(`🔀 دمج شامل: +${addedH}ع +${addedT}م +${addedSp}إنفاق +${addedB}وارد +${addedSg}ادخار +${addedTpl}قالب`);
  render();
}

function importSmartMergeJSON(evt) {
  const file = evt.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const inc = JSON.parse(e.target.result);
      if (isEncryptedEnvelope(inc)) {
        openPassphrasePromptModal(
          "🔐 فك تشفير للدمج الذكي",
          "هذا الملف مشفّر (AES-256). أدخل كلمة المرور لفك تشفيره ودمج البيانات دون حذف أيامك الحالية:",
          inc.hint || "",
          async (pw) => {
            const dec = await decryptVaultJSON(inc, pw);
            executeSmartMergeObject(dec);
          }
        );
        return;
      }
      executeSmartMergeObject(inc);
    } catch (err) {
      hapticTap("error");
      showToast("⚠ ملف JSON غير صالح للدمج");
    }
  };
  reader.readAsText(file);
  evt.target.value = "";
}

function validateBackupPayload(parsed) {
  if (!parsed || typeof parsed !== "object") return "الملف ليس كائن JSON صالحاً";
  if (!Array.isArray(parsed.offices) || parsed.offices.length === 0) return "قائمة المكاتب فارغة أو غير صالحة";
  if (!parsed.offices.every(o => o && typeof o.id === "string" && typeof o.name === "string")) return "بعض المكاتب تفتقد المعرّف أو الاسم";
  if (!Array.isArray(parsed.habits)) return "قائمة العادات غير صالحة";
  if (!parsed.habitLogs || typeof parsed.habitLogs !== "object" || Array.isArray(parsed.habitLogs)) return "سجل الأيام (habitLogs) غير صالح";
  return null;
}

function applyImportedJSON(parsed) {
  const errMsg = validateBackupPayload(parsed);
  if (errMsg) {
    logDiag("BACKUP_ERR", errMsg);
    throw new Error(errMsg);
  }
  captureUndoSnapshot("استعادة نسخة احتياطية");
  const importedPrefs = parsed._prefs;
  delete parsed._prefs;
  DB = hydrateDB(parsed);
  saveDB();
  if (importedPrefs && typeof importedPrefs === "object") {
    const safeKeys = [
      "palette","customPrimary","customAccent","fontSize","density","defaultMetric",
      "appTitle","appSub","appIconId","uiStylePreset","barStylePreset","cardStylePreset",
      "font3dMode","fontFamilyKey","fontScalePct","fajrHabitIds","eveningHabitIds",
      "hiddenDashTabs","pageTransitionEffect","swipeEnabled","swipeScope","swipeDir",
      "swipeLoop","transitionSpeedMs","modalStyle3d","pop3dLevel"
    ];
    safeKeys.forEach(k => {
      if (importedPrefs[k] !== undefined) PREFS[k] = importedPrefs[k];
    });
    savePrefs();
  }
}

function openPasteJSONModal() {
  openEditorModal("📥 استعادة البيانات بلصق نص JSON", `
    <div class="small-note" style="margin-bottom:8px;">الصق نص النسخة الاحتياطية (JSON) هنا ثم اضغط استعادة:</div>
    <textarea id="pasteJsonArea" style="min-height:150px;direction:ltr;font-size:11.5px;" placeholder='{"schemaVersion": "1.3", ...}'></textarea>
    <button class="btn full green" style="margin-top:10px;" onclick="confirmPasteJSON()">✓ استعادة البيانات الآن</button>
  `);
}

function confirmPasteJSON() {
  const raw = (document.getElementById("pasteJsonArea").value || "").trim();
  if (!raw) { showToast("الصق نص JSON أولاً"); return; }
  try {
    const parsed = JSON.parse(raw);
    if (isEncryptedEnvelope(parsed)) {
      openPassphrasePromptModal(
        "🔐 فك تشفير النص الملصوق",
        "النص الملصوق مشفّر (AES-256). أدخل كلمة المرور للاستعادة الكاملة:",
        parsed.hint || "",
        async (pw) => {
          const dec = await decryptVaultJSON(parsed, pw);
          applyImportedJSON(dec);
          hapticTap("success");
          showToast("✓ تم فك التشفير واستعادة النسخة الاحتياطية بنجاح!");
          render();
        }
      );
      return;
    }
    applyImportedJSON(parsed);
    closeEditorModal();
    showToast("✓ تمت استعادة النسخة الاحتياطية بنجاح!");
    render();
  } catch (err) {
    showToast("⚠ نص JSON غير صالح أو ناقص");
  }
}

function importJSON(evt) {
  const file = evt.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (isEncryptedEnvelope(parsed)) {
        openPassphrasePromptModal(
          "🔐 فك تشفير النسخة الاحتياطية",
          "هذا الملف مشفّر (AES-256). أدخل كلمة المرور للاستعادة الكاملة:",
          parsed.hint || "",
          async (pw) => {
            const dec = await decryptVaultJSON(parsed, pw);
            applyImportedJSON(dec);
            hapticTap("success");
            showToast("✓ تم فك التشفير واستعادة النسخة الاحتياطية بنجاح!");
            render();
          }
        );
        return;
      }
      applyImportedJSON(parsed);
      showToast("✓ تمت استعادة النسخة الاحتياطية بنجاح!");
      render();
    } catch (err) {
      showToast("⚠ ملف JSON غير صالح");
    }
  };
  reader.readAsText(file);
  evt.target.value = "";
}

function resetVisualPrefsOnly() {
  uiConfirm("إعادة ضبط الألوان والشعار وحجم الخط للوضع الافتراضي؟ (بياناتك وسجلاتك لن تُمسّ)", () => {
    PREFS.palette = "gold";
    PREFS.theme = "light";
    PREFS.fontSize = "medium";
    PREFS.density = "normal";
    PREFS.appIconId = "badge11";
    PREFS.customLogoDataUrl = "";
    PREFS.appTitle = "منظومة المكاتب الـ 11";
    PREFS.appSub = "ويدجت • هجري • تشفير • إشعارات";
    PREFS.ultraPerfMode = false;
    savePrefs();
    showToast("✓ تمت إعادة ضبط المظهر");
    render();
  }, { title: "↺ إعادة ضبط المظهر", okText: "نعم، إعادة ضبط", danger: false });
}

function clearLogsKeepStructure() {
  uiConfirm("تحذير: سيُمسح سجل الأيام (العادات والمهام والمراجعات) فقط وتبقى مكاتبك وعاداتك وقواعدك. هل أنت متأكد؟", () => {
    uiConfirm("تأكيد أخير: هل أخذت نسخة احتياطية JSON قبل التفريغ؟", () => {
      captureUndoSnapshot("تفريغ سجل الأيام");
      DB.habitLogs = {};
      DB.taskLogs = {};
      DB.weeklyReviews = {};
      DB.weeklyNotes = {};
      saveDB();
      showUndoToast("🧹 تم تفريغ السجلات مع الإبقاء على الهيكل");
      render();
    }, { title: "⚠️ تأكيد أخير قبل التفريغ", okText: "نعم، فرّغ الآن" });
  }, { title: "🧹 تفريغ السجل التاريخي", okText: "متابعة" });
}

function resetToSeed() {
  uiConfirm("هل تريد استعادة البيانات الأصلية من ملف 16/12/2026؟ سيتم استبدال التعديلات الحالية.", async () => {
    captureUndoSnapshot("استعادة البيانات الأصلية");
    const fullSeed = await loadFullSeedDataAsync();
    DB = hydrateDB(JSON.parse(JSON.stringify(fullSeed || SEED_DEFAULTS)));
    saveDB();
    showUndoToast("✓ تمت استعادة البيانات الأصلية");
    render();
  }, { title: "↺ استعادة البيانات الأصلية", okText: "نعم، استعادة" });
}

function downloadBlob(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

