import { $, esc } from '../core/state';
import { toast } from '../core/native-bridge';
import { ICONS } from '../ui/icons';
import {
  cancelActiveResearch,
  defaultSearchBudget,
  fetchCitationNeighbors,
  getProviderConnectivityRegistry,
  highlightArabicMatch,
  loadLastResearchCheckpoint,
  pushLocalSearchHistory,
  runHybridAcademicResearch,
  togglePauseActiveResearch,
  type ResearchSessionState,
  type VerifiedResearchRecord
} from './hybrid-retrieval';
import { runRepeatableArabicSearchBenchmark } from './benchmark-suite';
import type { ArabicVerificationStatus } from './arabic-nlp';

const ARABIC_STATUS_BADGE: Record<ArabicVerificationStatus, { lbl: string; cls: string }> = {
  arabic_verified:     { lbl: 'عربي موثّق نصياً ✓', cls: 'b-ok' },
  arabic_likely:       { lbl: 'عربي مرجّح (عنوان)', cls: 'b-warn' },
  arabic_translation:  { lbl: 'ترجمة عربية',         cls: 'b-accent' },
  multilingual:        { lbl: 'متعدد اللغات',        cls: 'b-warn' },
  language_unverified: { lbl: 'لغة غير موثّقة',      cls: 'b-bad' },
  non_arabic:          { lbl: 'غير عربي',            cls: 'b-bad' }
};

function renderRecordCard(
  rec: VerifiedResearchRecord,
  query: string,
  onSendToCardStudio?: (title: string, content: string) => void
): HTMLElement {
  const card = document.createElement('div');
  card.className = 'sr-rec-card';

  const arB = ARABIC_STATUS_BADGE[rec.arabicAuthenticity.status];
  const verLbl =
    rec.bibliographicVerification === 'cross_provider_verified'
      ? 'موثّق من أكثر من مزوّد ✓'
      : rec.bibliographicVerification === 'single_provider_structured'
        ? 'بيبليوغرافي منظم (' + rec.primaryProvider + ')'
        : 'ويب حي (Google Grounding)';
  const qualLbl =
    rec.academicQuality.level === 'high'
      ? 'جودة أكاديمية عالية'
      : rec.academicQuality.level === 'moderate'
        ? 'جودة متوسطة'
        : 'جودة غير موثّقة';
  const ftLbl =
    rec.fullTextAvailability === 'open_pdf'
      ? 'PDF متاح ✓'
      : rec.fullTextAvailability === 'html_page'
        ? 'صفحة ويب'
        : 'بيانات وصفية فقط';
  const permLbl =
    rec.downloadPermission === 'open_access'
      ? 'وصول مفتوح'
      : rec.downloadPermission === 'publisher_site'
        ? 'موقع الناشر'
        : 'غير محدد';

  card.innerHTML =
    '<div class="sr-rec-top">' +
      '<h4 class="sr-rec-ttl">' + highlightArabicMatch(rec.originalTitle, query) + '</h4>' +
      (rec.year ? '<span class="badge b-primary">' + rec.year + '</span>' : '') +
    '</div>' +
    '<div class="sr-rec-meta">' +
      (rec.authors.length ? '<span>👤 ' + esc(rec.authors.slice(0, 3).join('، ')) + '</span>' : '') +
      (rec.publisher ? '<span>🏛️ ' + esc(rec.publisher) + '</span>' : '') +
      (rec.doi ? '<span class="ltr">DOI: ' + esc(rec.doi) + '</span>' : '') +
      (rec.editionMarker ? '<span class="badge b-accent">' + esc(rec.editionMarker) + '</span>' : '') +
    '</div>' +
    '<div class="sr-dim-row">' +
      '<span class="badge ' + arB.cls + '">' + arB.lbl + '</span>' +
      '<span class="badge b-primary">ملاءمة: ' + rec.relevance.hybridScore + '</span>' +
      '<span class="badge b-accent">' + qualLbl + (typeof rec.academicQuality.citedByCount === 'number' ? ' (' + rec.academicQuality.citedByCount + ')' : '') + '</span>' +
      '<span class="badge b-ok">' + verLbl + '</span>' +
      '<span class="badge b-warn">' + ftLbl + ' • ' + permLbl + '</span>' +
    '</div>' +
    '<div class="sr-why"><strong>سبب الشمول:</strong> ' + esc(rec.relevance.explanation) + ' • <strong>دليل اللغة:</strong> ' + esc(rec.arabicAuthenticity.evidenceSummary) + '</div>' +
    (rec.abstractText ? '<p class="sr-abs">' + highlightArabicMatch(rec.abstractText.slice(0, 320) + (rec.abstractText.length > 320 ? '…' : ''), query) + '</p>' : '') +
    (rec.metadataConflicts.length
      ? '<div class="alert alert-warn" style="margin:6px 0;font-size:0.72rem;">⚠️ تضارب بيانات محفوظ بين المزوّدين: ' +
        rec.metadataConflicts.map((c) => c.field + ': ' + c.values.map((v) => v.provider + '="' + esc(v.value) + '"').join(' ≠ ')).join(' | ') +
        '</div>'
      : '');

  const acts = document.createElement('div');
  acts.className = 'btn-row';
  acts.style.marginTop = '8px';

  rec.provenanceLinks.slice(0, 2).forEach((lnk) => {
    if (!lnk.sourceUrl) return;
    const a = document.createElement('a');
    a.className = 'btn btn-outline btn-xs';
    a.href = lnk.sourceUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.style.textDecoration = 'none';
    a.innerHTML = ICONS.linkExt + ' المصدر (' + esc(lnk.provider) + ')';
    acts.appendChild(a);
  });

  if (rec.citedByApiUrl) {
    const bCit = document.createElement('button');
    bCit.type = 'button';
    bCit.className = 'btn btn-outline btn-xs';
    bCit.innerHTML = ICONS.citation + ' الأبحاث المستشهدة';
    const citHost = document.createElement('div');
    bCit.onclick = async () => {
      bCit.disabled = true;
      citHost.innerHTML = '<div class="muted" style="font-size:0.73rem;margin-top:6px;">جارٍ جلب سلسلة الاستشهاد الحقيقية من OpenAlex...</div>';
      try {
        const list = await fetchCitationNeighbors(rec, 'cited_by');
        if (!list.length) {
          citHost.innerHTML = '<div class="muted" style="font-size:0.73rem;margin-top:6px;">لا توجد أبحاث مستشهدة مسجّلة في OpenAlex حالياً.</div>';
        } else {
          citHost.innerHTML =
            '<div class="sr-cit-box"><strong>أبحاث مستشهدة بهذا المرجع (' + list.length + '):</strong>' +
            list.map((c) => '<div>• ' + esc(c.originalTitle) + (c.year ? ' (' + c.year + ')' : '') + ' — <span class="badge ' + ARABIC_STATUS_BADGE[c.arabicAuthenticity.status].cls + '">' + ARABIC_STATUS_BADGE[c.arabicAuthenticity.status].lbl + '</span></div>').join('') +
            '</div>';
        }
      } catch (err) {
        citHost.innerHTML = '<div class="alert alert-bad" style="margin-top:6px;">' + esc((err as Error).message) + '</div>';
      } finally {
        bCit.disabled = false;
      }
    };
    acts.appendChild(bCit);
    card.appendChild(acts);
    card.appendChild(citHost);
  } else {
    card.appendChild(acts);
  }

  if (onSendToCardStudio) {
    const bCard = document.createElement('button');
    bCard.type = 'button';
    bCard.className = 'btn btn-gold btn-xs';
    bCard.textContent = '🎨 تحويل لبطاقة تعليمية';
    bCard.onclick = () => onSendToCardStudio(rec.originalTitle, rec.abstractText || rec.originalTitle);
    acts.appendChild(bCard);
  }

  return card;
}

export function openHybridResearchCenterModal(opts: {
  initialQuery?: string;
  onSendToCardStudio?: (title: string, content: string) => void;
}): void {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.innerHTML = ICONS.compass + ' محرك البحث الهجين الموثّق (BM25 + تحقق العربية + المصادر)';
  b.innerHTML = '';

  const intro = document.createElement('div');
  intro.className = 'muted';
  intro.style.cssText = 'font-size:0.74rem;margin-bottom:10px;line-height:1.55;';
  intro.textContent =
    'يجمع بين OpenAlex وCrossref (واجهات أكاديمية مفتوحة بترقيم صفحات حقيقي) وGoogle Search Grounding عبر مفتاحك، مع تصفية إجبارية للتحقق النصي من العربية، وحفظ تضارب المصادر، ودمج المكررات مع الإبقاء على الطبعات المختلفة.';

  const inp = document.createElement('input');
  inp.id = 'web-research-q';
  inp.className = 'input';
  inp.type = 'text';
  inp.style.marginBottom = '8px';
  inp.placeholder = 'اكتب موضوعاً علمياً أو شرعياً أو تربوياً للبحث الموثّق...';
  inp.value = opts.initialQuery || '';

  const ctrlRow = document.createElement('div');
  ctrlRow.className = 'sr-ctrl-bar';
  ctrlRow.innerHTML =
    '<label class="sr-chk"><input id="sr-strict-ar" type="checkbox" checked /> <span>بوابة العربية الصارمة فقط (استبعاد العناوين غير الموثّقة)</span></label>' +
    '<label class="sr-chk"><input id="sr-use-gemini" type="checkbox" checked /> <span>إدراج Google Search عبر Gemini</span></label>';

  const btnRow = document.createElement('div');
  btnRow.className = 'btn-row';
  btnRow.style.marginBottom = '10px';

  const btnRun = document.createElement('button');
  btnRun.id = 'sr-btn-run';
  btnRun.type = 'button';
  btnRun.className = 'btn btn-primary btn-sm';
  btnRun.textContent = '🔎 بحث هجين موثّق';

  const btnPause = document.createElement('button');
  btnPause.type = 'button';
  btnPause.className = 'btn btn-outline btn-xs hidden';
  btnPause.textContent = '⏸ إيقاف مؤقت';

  const btnStop = document.createElement('button');
  btnStop.type = 'button';
  btnStop.className = 'btn btn-danger btn-xs hidden';
  btnStop.textContent = '⏹ إلغاء';

  const btnResume = document.createElement('button');
  btnResume.type = 'button';
  btnResume.className = 'btn btn-gold btn-xs hidden';
  btnResume.textContent = '▶ استئناف آخر جلسة';

  const btnBench = document.createElement('button');
  btnBench.id = 'sr-btn-bench';
  btnBench.type = 'button';
  btnBench.className = 'btn btn-outline btn-xs';
  btnBench.innerHTML = ICONS.benchmark + ' معيار القياس (Benchmark)';

  const btnProv = document.createElement('button');
  btnProv.id = 'sr-btn-providers';
  btnProv.type = 'button';
  btnProv.className = 'btn btn-outline btn-xs';
  btnProv.innerHTML = ICONS.database + ' حالة المزوّدين';

  btnRow.append(btnRun, btnPause, btnStop, btnResume, btnBench, btnProv);

  const statusBox = document.createElement('div');
  statusBox.id = 'sr-status-box';
  const outBox = document.createElement('div');
  outBox.id = 'web-research-out';

  const renderSession = (sess: ResearchSessionState) => {
    outBox.innerHTML = '';
    const sum = document.createElement('div');
    sum.className = 'alert ' + (sess.records.length ? 'alert-ok' : 'alert-warn');
    sum.style.marginBottom = '10px';
    sum.innerHTML =
      '<strong>نتائج مؤهّلة: ' + sess.records.length + '</strong> • ' +
      'مستبعدة (بوابة العربية الصارمة): ' + sess.excludedCount + ' • ' +
      'مكررات مدمجة: ' + sess.duplicateMergedCount + ' • ' +
      'المدة: ' + sess.durationMs + 'ms' +
      (sess.cancelled ? ' • (أُوقف مع حفظ النتائج المكتملة ✓)' : '');
    outBox.appendChild(sum);

    if (!sess.records.length) {
      const emp = document.createElement('div');
      emp.className = 'empty';
      emp.textContent = 'لم تُستوفَ نتائج مطابقة ضمن بوابة العربية الصارمة — يمكنك تعطيل البوابة الصارمة لفحص النتائج المرجّحة أو متعددة اللغات.';
      outBox.appendChild(emp);
      return;
    }

    sess.records.forEach((rec) => {
      outBox.appendChild(renderRecordCard(rec, sess.query, opts.onSendToCardStudio));
    });
  };

  let savedCheckpoint: ResearchSessionState | null = null;
  void loadLastResearchCheckpoint().then((cp) => {
    if (cp && cp.records.length) {
      savedCheckpoint = cp;
      btnResume.classList.remove('hidden');
      btnResume.textContent = '▶ استئناف «' + cp.query.slice(0, 18) + '» (' + cp.records.length + ')';
    }
  });

  const execute = async (resume?: ResearchSessionState | null) => {
    const q = (resume ? resume.query : inp.value).trim();
    if (!q) { toast('اكتب موضوع البحث أولاً.', 'warn'); return; }
    inp.value = q;
    pushLocalSearchHistory(q);

    const strictAr = Boolean($<HTMLInputElement>('sr-strict-ar')?.checked ?? true);
    const useGem = Boolean($<HTMLInputElement>('sr-use-gemini')?.checked ?? true);
    const budget = { ...defaultSearchBudget(strictAr), includeGeminiGrounding: useGem };

    btnRun.disabled = true;
    btnPause.classList.remove('hidden');
    btnStop.classList.remove('hidden');
    btnResume.classList.add('hidden');
    statusBox.innerHTML = '<div class="muted" style="margin-bottom:8px;">⏳ جارٍ تشغيل الاسترجاع الهجين والتحقق من اللغة العربية...</div>';

    try {
      const sess = await runHybridAcademicResearch(
        q,
        budget,
        (msg, cnt) => { statusBox.innerHTML = '<div class="muted" style="margin-bottom:8px;">' + esc(msg) + ' (تم جمع ' + cnt + ')</div>'; },
        resume
      );
      statusBox.innerHTML = '';
      renderSession(sess);
    } catch (err) {
      statusBox.innerHTML = '<div class="alert alert-bad" style="margin-bottom:8px;">' + esc((err as Error).message) + '</div>';
    } finally {
      btnRun.disabled = false;
      btnPause.classList.add('hidden');
      btnStop.classList.add('hidden');
    }
  };

  btnRun.onclick = () => void execute(null);
  btnResume.onclick = () => void execute(savedCheckpoint);
  btnPause.onclick = () => {
    const p = togglePauseActiveResearch();
    btnPause.textContent = p ? '▶ متابعة' : '⏸ إيقاف مؤقت';
  };
  btnStop.onclick = () => {
    cancelActiveResearch();
    toast('جارٍ إيقاف البحث مع حفظ النتائج المكتملة...', 'warn');
  };
  inp.onkeydown = (ev) => { if (ev.key === 'Enter') void execute(null); };

  btnBench.onclick = () => {
    const m = runRepeatableArabicSearchBenchmark();
    outBox.innerHTML =
      '<div class="sr-bench-box">' +
        '<div class="card-hd" style="margin-bottom:8px;"><strong>📊 ' + esc(m.datasetName) + '</strong><span class="badge b-ok">' + m.durationMs + 'ms</span></div>' +
        '<div class="snap-card"><span>Precision@10 (الأساس القديم ← الهجين الجديد)</span><strong>' + m.baselinePrecisionAt10 + '% ← ' + m.hybridPrecisionAt10 + '%</strong></div>' +
        '<div class="snap-card"><span>Precision@20 (الهجين الجديد)</span><strong>' + m.hybridPrecisionAt20 + '%</strong></div>' +
        '<div class="snap-card"><span>Recall على المجموعة المرجعية المعزولة</span><strong>' + m.baselineRecall + '% ← ' + m.hybridRecall + '%</strong></div>' +
        '<div class="snap-card"><span>نسبة المكررات (قبل ← بعد الدمج الحافظ للطبعات)</span><strong>' + m.duplicateRateBefore + '% ← ' + m.duplicateRateAfter + '%</strong></div>' +
        '<div class="snap-card"><span>دقة التحقق اللغوي العربي (6 حالات)</span><strong>' + m.arabicVerificationAccuracy + '%</strong></div>' +
        '<div class="snap-card"><span>اكتمال البيانات البيبليوغرافية</span><strong>' + m.metadataCompletenessPct + '%</strong></div>' +
        '<div class="alert alert-warn" style="margin-top:8px;font-size:0.73rem;">ℹ️ ' + esc(m.caveat) + '</div>' +
      '</div>';
  };

  btnProv.onclick = () => {
    const list = getProviderConnectivityRegistry();
    outBox.innerHTML =
      '<div class="sr-bench-box">' +
        '<div class="card-hd" style="margin-bottom:8px;"><strong>🔌 سجل اتصال المزوّدين المبني على الأدلة</strong></div>' +
        list.map((p) =>
          '<div class="snap-card">' +
            '<div style="display:flex;justify-content:space-between;gap:6px;align-items:center;margin-bottom:4px;">' +
              '<strong>' + esc(p.name) + '</strong>' +
              '<span class="badge ' + (p.status === 'operational' ? 'b-ok' : (p.status === 'untested' ? 'b-primary' : 'b-warn')) + '">' + esc(p.status) + '</span>' +
            '</div>' +
            '<div class="muted" style="font-size:0.72rem;line-height:1.5;">' +
              'التكامل: ' + esc(p.integrationMethod) + '<br/>' +
              'ترقيم الصفحات: ' + (p.paginationSupported ? 'مدعوم ✓' : 'غير مدعوم') + ' • المصادقة: ' + esc(p.authRequirement) + '<br/>' +
              'طلب فعلي مُنفّذ: ' + (p.realRequestExecuted ? 'نعم' : 'لا') + ' • استجابة فعلية: ' + (p.realResponseReceived ? 'نعم ✓' : 'لا') + ' • آخر اختبار: ' + esc(p.lastTestedIso) +
              (p.lastError ? '<br/>آخر خطأ: ' + esc(p.lastError) : '') +
            '</div>' +
          '</div>'
        ).join('') +
      '</div>';
  };

  b.append(intro, inp, ctrlRow, btnRow, statusBox, outBox);
  $('modal-sheet')?.classList.remove('hidden');
  setTimeout(() => inp.focus(), 60);
}
