/* حلبة الاختبارات التفاعلية الموثّقة AL-MIZAN V70.0 (البنود 33، 38، 40):
   - خلط كامل للأسئلة والخيارات بخوارزمية Fisher-Yates (منع التكرار والأنماط العشوائية)
   - 3 مسارات أوفلاين 100%: معايير IAS/IFRS (26) • المصطلحات باللغتين (170) • مراجعة بطاقاتي
   - توقيت واقعي، تبرير علمي ومصدر المعلومة بعد التسليم، سجل محاولات يتابع تطور الأداء، وتصدير Markdown */
window.GoldQuizArena = (() => {
  'use strict';

  const HISTORY_KEY = 'mizan_v70_quiz_history';
  const { escapeHtml, downloadFile } = window.GoldCore;

  // خوارزمية Fisher-Yates القياسية للخلط العادل غير المتحيّز
  function fisherYatesShuffle(arr) {
    const a = Array.isArray(arr) ? [...arr] : [];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function loadHistory() {
    try {
      const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch { return []; }
  }

  function saveAttempt(entry) {
    const hist = loadHistory();
    hist.unshift(entry);
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(hist.slice(0, 20))); } catch {}
    return hist.slice(0, 20);
  }

  function buildQuestions(mode, count = 8) {
    const qs = [];
    if (mode === 'ifrs') {
      const pool = fisherYatesShuffle(window.GOLD_IFRS_MATRIX || []);
      pool.slice(0, Math.min(count, pool.length)).forEach((item, i) => {
        const dist = fisherYatesShuffle(pool.filter((x) => x.code !== item.code)).slice(0, 3);
        if (dist.length < 3) return;
        const askCode = i % 2 === 0;
        const correct = askCode ? `${item.code} — ${item.name}` : item.rule;
        const opts = fisherYatesShuffle([correct, ...dist.map((d) => (askCode ? `${d.code} — ${d.name}` : d.rule))]);
        qs.push({
          q: askCode ? `أي معيار دولي يقرّر القاعدة المحاسبية التالية؟\n«${item.rule}»` : `ما المعالجة المحاسبية الجوهرية في المعيار ${item.code} (${item.name})؟`,
          options: opts,
          answer: opts.indexOf(correct),
          justification: `${item.code} (${item.name}): ${item.rule}`,
          source: `مصفوفة المعايير الدولية ${item.code} (إصدار مرجعي 2026)`
        });
      });
    } else {
      const pool = fisherYatesShuffle((window.GOLD_OFFLINE_GLOSSARY || []).filter((g) => g.ar && g.en && g.def));
      pool.slice(0, Math.min(count, pool.length)).forEach((item, i) => {
        const dist = fisherYatesShuffle(pool.filter((x) => x.ar !== item.ar)).slice(0, 3);
        if (dist.length < 3) return;
        const askEn = i % 2 === 0;
        const correct = askEn ? item.ar : item.en;
        const opts = fisherYatesShuffle([correct, ...dist.map((d) => (askEn ? d.ar : d.en))]);
        qs.push({
          q: askEn ? `ما المقابل المحاسبي/الاقتصادي الدقيق للمصطلح «${item.en}»؟` : `ما المصطلح الإنجليزي المقابل لمفهوم «${item.ar}»؟`,
          options: opts,
          answer: opts.indexOf(correct),
          justification: `${item.ar} (${item.en}): ${item.def}`,
          source: `المعجم المحاسبي الثنائي — تصنيف: ${item.cat || 'عام'}`
        });
      });
    }
    return fisherYatesShuffle(qs);
  }

  let state = null;
  let timerId = null;

  function stopTimer() {
    if (timerId) { clearInterval(timerId); timerId = null; }
  }

  function formatSec(s) {
    const m = Math.floor(Math.max(0, s) / 60);
    const sec = Math.max(0, s) % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }

  function renderHistorySummary(host) {
    const hist = loadHistory();
    if (!hist.length) {
      host.innerHTML = '<p class="muted-sm">لا توجد محاولات سابقة بعد — ابدأ أول اختبار لقياس تطور فهمك.</p>';
      return;
    }
    host.innerHTML = hist.slice(0, 5).map((h) => `
      <div class="audit-row">
        <span>${escapeHtml(h.modeLabel)} • ${new Date(h.ts).toLocaleDateString('ar', { month: 'short', day: 'numeric' })}</span>
        <span class="${h.pct >= 75 ? 'audit-ok' : 'muted-sm'} tnum">${h.score}/${h.total} (${h.pct}%)</span>
      </div>`).join('');
  }

  function mount(container, onToast = () => {}) {
    if (!container) return;

    function renderHome() {
      stopTimer();
      state = null;
      container.innerHTML = `
        <div class="grid-2" style="margin-bottom:10px;">
          <button type="button" class="btn-gold btn-xs qa-start" data-qmode="ifrs">معايير IFRS (8 أسئلة)</button>
          <button type="button" class="btn-primary btn-xs qa-start" data-qmode="gloss">المصطلحات (8 أسئلة)</button>
        </div>
        <strong style="display:block; font-size:0.78rem; color:var(--muted); margin-bottom:6px;">سجل المحاولات وتطور الأداء:</strong>
        <div class="stack qa-hist-box"></div>`;
      renderHistorySummary(container.querySelector('.qa-hist-box'));
      container.querySelectorAll('.qa-start').forEach((b) => b.addEventListener('click', () => start(b.dataset.qmode)));
    }

    function start(mode) {
      const qs = buildQuestions(mode, 8);
      if (!qs.length) { onToast('لا تتوفر أسئلة كافية لهذا المسار.', 'warning'); return; }
      const totalSec = qs.length * 45; // 45 ثانية واقعية لكل سؤال
      state = {
        mode,
        modeLabel: mode === 'ifrs' ? 'معايير IAS / IFRS' : 'المصطلحات الثنائية',
        qs,
        idx: 0,
        picks: new Array(qs.length).fill(-1),
        totalSec,
        remainSec: totalSec,
        startedAt: Date.now()
      };
      stopTimer();
      timerId = setInterval(() => {
        if (!state) { stopTimer(); return; }
        state.remainSec--;
        const tEl = container.querySelector('.qa-timer');
        if (tEl) tEl.textContent = formatSec(state.remainSec);
        if (state.remainSec <= 0) { stopTimer(); finish(); }
      }, 1000);
      renderQuestion();
    }

    function renderQuestion() {
      if (!state) return;
      const q = state.qs[state.idx];
      const chosen = state.picks[state.idx];
      const isLast = state.idx === state.qs.length - 1;
      container.innerHTML = `
        <div class="row-between" style="margin-bottom:8px;">
          <span class="pill">سؤال ${state.idx + 1} من ${state.qs.length}</span>
          <span class="pill open tnum qa-timer">${formatSec(state.remainSec)}</span>
        </div>
        <div style="font-family:var(--font-read); font-size:1rem; font-weight:700; line-height:1.7; margin-bottom:10px; white-space:pre-line;">${escapeHtml(q.q)}</div>
        <div class="stack qa-opts" style="margin-bottom:10px;">
          ${q.options.map((opt, oi) => `<button type="button" class="pal-row qa-opt ${chosen === oi ? 'pal-active' : ''}" data-oi="${oi}" style="font-size:0.86rem;">${escapeHtml(opt)}</button>`).join('')}
        </div>
        <div class="row-between">
          <button type="button" class="btn-secondary btn-xs qa-cancel">إنهاء</button>
          <button type="button" class="btn-gold btn-xs qa-next" ${chosen === -1 ? 'disabled' : ''}>${isLast ? 'تسليم وعرض التبرير ✓' : 'السؤال التالي ←'}</button>
        </div>`;

      container.querySelectorAll('.qa-opt').forEach((btn) => btn.addEventListener('click', () => {
        state.picks[state.idx] = Number(btn.dataset.oi);
        container.querySelectorAll('.qa-opt').forEach((x) => x.classList.toggle('pal-active', x === btn));
        const nxt = container.querySelector('.qa-next');
        if (nxt) nxt.disabled = false;
      }));
      container.querySelector('.qa-cancel').addEventListener('click', renderHome);
      container.querySelector('.qa-next').addEventListener('click', () => {
        if (state.idx + 1 < state.qs.length) { state.idx++; renderQuestion(); }
        else finish();
      });
    }

    function finish() {
      stopTimer();
      if (!state) return;
      const elapsedSec = Math.max(1, Math.round((Date.now() - state.startedAt) / 1000));
      let score = 0;
      const reviewRows = state.qs.map((q, i) => {
        const picked = state.picks[i];
        const ok = picked === q.answer;
        if (ok) score++;
        return { q: q.q, pickedTxt: picked >= 0 ? q.options[picked] : 'لم يُجب', correctTxt: q.options[q.answer], ok, justification: q.justification, source: q.source };
      });
      const pct = Math.round((score / Math.max(1, state.qs.length)) * 100);
      saveAttempt({ mode: state.mode, modeLabel: state.modeLabel, score, total: state.qs.length, pct, elapsedSec, ts: Date.now() });

      const mdReport = `# تقرير اختبار ذاتي — ${state.modeLabel}\n\n- **النتيجة:** ${score} / ${state.qs.length} (${pct}%)\n- **الزمن المستغرق:** ${formatSec(elapsedSec)}\n- **التاريخ:** ${new Date().toLocaleDateString('ar')}\n\n` +
        reviewRows.map((r, i) => `## ${i + 1}. ${r.ok ? 'صحيح ✓' : 'يحتاج مراجعة ✕'}\n**السؤال:** ${r.q}\n- **إجابتك:** ${r.pickedTxt}\n- **الإجابة الصحيحة:** ${r.correctTxt}\n- **التبرير العلمي:** ${r.justification}\n- **المصدر:** ${r.source}\n`).join('\n---\n\n');

      container.innerHTML = `
        <div class="card accent" style="padding:11px; margin-bottom:10px; text-align:center;">
          <strong style="font-size:1.15rem; color:var(--accent-ink); display:block;">النتيجة: ${score} / ${state.qs.length} (${pct}%)</strong>
          <span class="muted-sm">الزمن المستغرق: ${formatSec(elapsedSec)} • تم حفظ المحاولة في سجلك</span>
        </div>
        <div class="stack" style="margin-bottom:10px;">
          ${reviewRows.map((r, i) => `
            <div class="mt-card" style="border-right:4px solid ${r.ok ? 'var(--green)' : 'var(--danger)'};">
              <strong style="font-size:0.83rem; display:block; margin-bottom:3px;">${i + 1}. ${r.ok ? '✓ إجابة صحيحة' : '✕ إجابة خاطئة'}</strong>
              <div class="muted-sm" style="margin-bottom:3px;"><strong>الصحيح:</strong> ${escapeHtml(r.correctTxt)}</div>
              <div class="muted-sm" style="color:var(--text);"><strong>التبرير:</strong> ${escapeHtml(r.justification)}</div>
              <div class="muted-sm" style="margin-top:2px;">المصدر: ${escapeHtml(r.source)}</div>
            </div>`).join('')}
        </div>
        <div class="grid-2">
          <button type="button" class="btn-secondary btn-xs qa-export">تصدير التقرير (.md) ↓</button>
          <button type="button" class="btn-gold btn-xs qa-again">اختبار جديد ↻</button>
        </div>`;

      container.querySelector('.qa-export').addEventListener('click', () => {
        downloadFile(mdReport, `al-mizan-quiz-${new Date().toISOString().slice(0, 10)}.md`, 'text/markdown;charset=utf-8');
        onToast('تم تصدير تقرير الاختبار مع التبريرات والمصادر ↓', 'success');
      });
      container.querySelector('.qa-again').addEventListener('click', renderHome);
    }

    renderHome();
  }

  return { fisherYatesShuffle, buildQuestions, loadHistory, mount };
})();
