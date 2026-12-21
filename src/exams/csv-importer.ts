import { $ } from '../core/state';
import { toast, triggerBlobDownload } from '../core/native-bridge';
import { normalizeQuestion } from '../ai/exam-generator';
import type { Question } from '../core/types';

function makeBtn(label: string, cls: string, fn: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn ' + cls;
  b.textContent = label;
  b.onclick = fn;
  return b;
}

export function parseCsvLines(rawText: string): string[][] {
  const clean = rawText.replace(/^\uFEFF/, '');
  const firstLine = clean.split(/\r?\n/)[0] || '';
  const delim = firstLine.split(';').length > firstLine.split(',').length ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const nxt = clean[i + 1] || '';
    if (inQuotes) {
      if (ch === '"' && nxt === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delim) {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\r' && nxt === '\n') {
        row.push(cell.trim());
        rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell.trim());
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  if (cell.length || row.length) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.length > 0));
}

export function openCsvImportModal(
  getTargetArray: () => Question[],
  onImported: () => void
): void {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = 'استيراد أسئلة من ملف Excel / CSV';
  b.innerHTML =
    '<div class="alert alert-ok" style="margin-bottom:10px;font-size:0.8rem;">' +
    '<strong>ترتيب الأعمدة في ملف CSV:</strong><br>' +
    'السؤال ، النوع (mcq/tf/short) ، خيار 1 ، خيار 2 ، خيار 3 ، خيار 4 ، رقم الإجابة الصحيحة (1–4) ، الدرجة ، التعليل' +
    '</div>';

  const dlBtn = makeBtn('📥 تحميل قالب Excel / CSV جاهز بالعربية', 'btn-outline btn-block btn-sm', () => {
    const sample =
      '\uFEFF' +
      'السؤال,النوع,خيار1,خيار2,خيار3,خيار4,رقم_الصحيح,الدرجة,التعليل\n' +
      '"ما عاصمة سوريا؟",mcq,"دمشق","حلب","حمص","اللاذقية",1,1,"دمشق هي العاصمة الرسمية."\n' +
      '"الشمس تشرق من المشرق.",tf,"صح","خطأ","","",1,1,"حقيقة فلكية ثابتة."\n' +
      '"كم عدد أركان الإسلام؟",short,"خمسة","5","","",1,2,"أركان الإسلام خمسة."';
    triggerBlobDownload(new Blob([sample], { type: 'text/csv;charset=utf-8;' }), 'قالب_استيراد_الأسئلة.csv');
    toast('تم تحميل القالب — افتحه في Excel واملأه ثم احفظه بصيغة CSV UTF-8.');
  });
  dlBtn.style.marginBottom = '10px';

  const fileIn = document.createElement('input');
  fileIn.type = 'file';
  fileIn.accept = '.csv,text/csv,text/plain';
  fileIn.className = 'hidden';
  fileIn.onchange = () => {
    const f = fileIn.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rows = parseCsvLines(String(reader.result || ''));
      if (!rows.length) {
        toast('الملف فارغ.');
        return;
      }
      const startIdx = /(السؤال|question|text)/i.test(rows[0][0] || '') ? 1 : 0;
      const arr = getTargetArray();
      let added = 0;
      for (let i = startIdx; i < rows.length; i++) {
        const r = rows[i];
        const qText = (r[0] || '').trim();
        if (!qText) continue;
        const rawType = (r[1] || 'mcq').trim().toLowerCase();
        const type = rawType === 'tf' || rawType === 'short' ? rawType : 'mcq';
        const opts = [r[2] || '', r[3] || '', r[4] || '', r[5] || ''].map((x) => x.trim()).filter(Boolean);
        const ansNum = Number(r[6]);
        const ci = !isNaN(ansNum) && ansNum >= 1 ? ansNum - 1 : 0;
        const pts = Math.max(1, Number(r[7]) || 1);
        const exp = (r[8] || '').trim();
        const qObj =
          type === 'short'
            ? normalizeQuestion(
                { type: 'short', text: qText, correctAnswer: opts[0] || '', acceptedAnswers: opts, points: pts, explanation: exp },
                arr.length,
                'CSV'
              )
            : type === 'tf'
              ? normalizeQuestion(
                  { type: 'tf', text: qText, options: ['صح', 'خطأ'], correctIndex: ci === 1 ? 1 : 0, points: pts, explanation: exp },
                  arr.length,
                  'CSV'
                )
              : normalizeQuestion(
                  {
                    type: 'mcq',
                    text: qText,
                    options: opts.length >= 3 ? opts : ['خيار 1', 'خيار 2', 'خيار 3', 'خيار 4'],
                    correctIndex: ci,
                    points: pts,
                    explanation: exp
                  },
                  arr.length,
                  'CSV',
                  Math.max(3, Math.min(5, opts.length || 4))
                );
        arr.push(qObj);
        added++;
      }
      $('modal-sheet')?.classList.add('hidden');
      onImported();
      toast('تم استيراد ' + added + ' سؤالاً من ملف CSV بنجاح!');
    };
    reader.readAsText(f, 'UTF-8');
  };

  const pickBtn = makeBtn('📂 اختيار ملف CSV من جهازك واستيراده الآن', 'btn-primary btn-block', () => fileIn.click());
  b.append(dlBtn, fileIn, pickBtn);
  $('modal-sheet')?.classList.remove('hidden');
}
