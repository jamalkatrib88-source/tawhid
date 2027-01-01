import type { LevelId, Question, QuestionType, UploadedFile } from '../core/types';
import { callGeminiSmart, safeParseAIJson, type GeminiPart } from './gemini-engine';
import { getCachedDocExtract, setCachedDocExtract } from './doc-cache';
import { appState, getActiveLevelMeta } from '../core/state';

export interface GenerateExamParams {
  title: string;
  subject: string;
  grade: string;
  sourceText: string;
  passage: string;
  files: UploadedFile[];
  isMultiLevel: boolean;
  singleLevel?: LevelId;
  existingOtherQuestions?: string[];
  qCount: number;
  perLevelCounts?: Partial<Record<LevelId, number>>;
  qTypes: string;
  optionCount?: number;
  questionStyle?: string;
  questionLength?: 'short' | 'medium' | 'detailed';
  difficulty?: 'easy' | 'balanced' | 'challenging';
  vocalizeL1?: boolean;
  customLevels?: Record<LevelId, { label: string; ageRange: string }>;
  strictGrounding: boolean;
  sourceMode?: 'files_only' | 'text_only' | 'both';
  enableCriticPass?: boolean;
  onProgress?: (msg: string) => void;
}

const POSITIONAL_OPTION_RE = /(جميع ما سبق|كل ما سبق|كل ما ذكر|لا شيء مما سبق|أ\s*و\s*ب|الأول والثاني)/;
const META_PHILOSOPHY_RE = /(التحليل البنيوي|السطر التعريفي|الموضوع بين قوسين|ترتيب القائمة|البنود\s*\(|لو قام باحث|موقف تقويمي|العلاقة الاستنتاجية بين العنوان|عناوين وحدات الدرس|دلالة الترتيب|المعيار الذي صيغت به|في ضوء قراءتك للفقرة|من المنظور التربوي|تأسيساً على المعطيات|البعد الدلالي|الإطار المفاهيمي|المغزى الضمني من السياق الشكلي|التسلسل الهرمي للبنود|المرجعية الفلسفية|الأثر التراكمي للنمط|المقاربة المنهجية|الدلالة الشكلية|الخطاب المعرفي|البنية النصية|التأويل الفلسفي|صياغة الترويسة|رقم الفقرة|السطر الأول من النص)/;
const PLACEHOLDER_OPT_RE = /^(خيار\s*\d+|الخطوة\s*\d+|عنصر\s*\d+|إجابة\s*\d+)$/;
const DOUBLE_NEG_RE = /(ليس غير|ليست غير|لا يُعد غير|لا يمكن عدم|ليس بلا)/;
const SCRIPTURE_RE = /(قال تعالى|قوله تعالى|قال رسول الله|الحديث الشريف|الآية الكريمة|في سورة)/;
const DIACRITIC_RE = /[\u064B-\u0652]/;

function normForDedup(text: string): string {
  return String(text || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\u0600-\u06FFa-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function balanceAndShuffleMcqList(questions: Question[]): Question[] {
  const mcqIndices = questions
    .map((q, i) => (q.type === 'mcq' && q.options.length >= 3 ? i : -1))
    .filter((i) => i >= 0);

  if (!mcqIndices.length) return questions;

  const out = questions.slice();
  const bucketsByLen = new Map<number, number[]>();

  mcqIndices.forEach((qIdx) => {
    const q = out[qIdx];
    if (q.options.some((opt) => POSITIONAL_OPTION_RE.test(opt))) return;

    const len = q.options.length;
    let pool = bucketsByLen.get(len);
    if (!pool || !pool.length) {
      pool = shuffleArray(Array.from({ length: len }, (_, k) => k));
      bucketsByLen.set(len, pool);
    }
    const newIndex = pool.pop() ?? 0;

    const safeCurIdx = q.correctIndex >= 0 && q.correctIndex < len ? q.correctIndex : 0;
    const correctOpt = q.options[safeCurIdx] ?? q.options[0];
    const distractors = shuffleArray(q.options.filter((_, idx) => idx !== safeCurIdx));
    const newOptions = distractors.slice(0, len - 1);
    newOptions.splice(newIndex, 0, correctOpt);

    out[qIdx] = {
      ...q,
      options: newOptions,
      correctIndex: newIndex,
      correctAnswer: correctOpt
    };
  });

  return out;
}

export function normalizeQuestion(
  q: Partial<Question>,
  idx: number,
  pref = 'Q',
  optionCount = 4
): Question {
  const validTypes: QuestionType[] = ['mcq', 'tf', 'short', 'order', 'match'];
  const type: QuestionType = validTypes.includes(q.type as QuestionType)
    ? (q.type as QuestionType)
    : 'mcq';

  const targetOptCount = Math.max(3, Math.min(5, Number(optionCount) || 4));
  let options = Array.isArray(q.options) ? q.options.map((x) => String(x || '').trim()) : [];
  if (type === 'tf') options = ['صح', 'خطأ'];
  if (type === 'mcq') {
    options = options.filter(Boolean);
    while (options.length < targetOptCount) options.push('خيار ' + (options.length + 1));
    options = options.slice(0, targetOptCount);
  }

  const rawAnswer = String(q.correctAnswer || '').trim();
  let correctIndex = Number(q.correctIndex);

  if (type === 'tf') {
    if (isNaN(correctIndex) || correctIndex < 0 || correctIndex > 1) {
      const lowAns = rawAnswer.toLowerCase();
      correctIndex =
        lowAns.includes('خطأ') || lowAns === 'false' || lowAns === 'no' || lowAns === '0' ? 1 : 0;
    }
  } else if (type === 'mcq') {
    if (isNaN(correctIndex) || correctIndex < 0 || correctIndex >= options.length) {
      const matched = rawAnswer ? options.findIndex((o) => o === rawAnswer) : -1;
      correctIndex = matched >= 0 ? matched : 0;
    }
  } else {
    correctIndex = 0;
  }

  const acceptedAnswers = Array.isArray(q.acceptedAnswers)
    ? q.acceptedAnswers.map((a) => String(a || '').trim()).filter(Boolean)
    : [];
  if (type === 'short' && rawAnswer && !acceptedAnswers.includes(rawAnswer)) {
    acceptedAnswers.unshift(rawAnswer);
  }

  return {
    id: pref + '_' + (idx + 1) + '_' + Math.random().toString(36).slice(2, 6),
    type,
    text: String(q.text || '').trim(),
    options: type === 'mcq' || type === 'tf' ? options : [],
    correctIndex,
    correctAnswer:
      type === 'mcq' || type === 'tf'
        ? options[correctIndex] || rawAnswer
        : rawAnswer,
    acceptedAnswers,
    items:
      type === 'order'
        ? Array.isArray(q.items) && q.items.length >= 2
          ? q.items.map((x) => String(x || '').trim()).filter(Boolean)
          : ['الخطوة 1', 'الخطوة 2', 'الخطوة 3']
        : [],
    pairs:
      type === 'match'
        ? Array.isArray(q.pairs) && q.pairs.length >= 2
          ? q.pairs.map((p) => ({
              left: String(p.left || '').trim(),
              right: String(p.right || '').trim()
            }))
          : [
              { left: '', right: '' },
              { left: '', right: '' }
            ]
        : [],
    points: Math.max(1, Number(q.points) || 1),
    bloom: String(q.bloom || 'فهم').trim(),
    skill: String(q.skill || '').trim(),
    explanation: String(q.explanation || '').trim(),
    sourceQuote: String(q.sourceQuote || '').trim(),
    imageUrl: q.imageUrl || '',
    audioUrl: q.audioUrl || ''
  };
}

function bigramJaccard(a: string, b: string): number {
  const wa = normForDedup(a).split(' ').filter((w) => w.length > 1);
  const wb = normForDedup(b).split(' ').filter((w) => w.length > 1);
  if (wa.length < 3 || wb.length < 3) return 0;
  const setA = new Set<string>();
  const setB = new Set<string>();
  for (let i = 0; i < wa.length - 1; i++) setA.add(wa[i] + ' ' + wa[i + 1]);
  for (let i = 0; i < wb.length - 1; i++) setB.add(wb[i] + ' ' + wb[i + 1]);
  let inter = 0;
  setA.forEach((bg) => { if (setB.has(bg)) inter++; });
  const union = setA.size + setB.size - inter;
  return union > 0 ? inter / union : 0;
}

function checkSimpleArithmeticMismatch(q: Question): string | null {
  if (q.type !== 'mcq' || !q.options.length) return null;
  const txt = q.text.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const m = txt.match(/(?:ناتج|قيمة|احسب|يساوي)\s*[:؟]?\s*(\d+(?:\.\d+)?)\s*([+\-×*÷/])\s*(\d+(?:\.\d+)?)\s*(?:=|؟|$)/);
  if (!m) return null;
  const a = Number(m[1]), op = m[2], b = Number(m[3]);
  if (isNaN(a) || isNaN(b) || (b === 0 && (op === '÷' || op === '/'))) return null;
  const expected =
    op === '+' ? a + b : op === '-' ? a - b : (op === '×' || op === '*') ? a * b : a / b;
  const chosenOpt = String(q.options[q.correctIndex] || '').replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const numMatch = chosenOpt.match(/-?\d+(?:\.\d+)?/);
  if (!numMatch) return null;
  const chosenVal = Number(numMatch[0]);
  if (!isNaN(chosenVal) && Math.abs(chosenVal - expected) > 0.01) {
    return 'تنبيه حسابي: الناتج المحسوب (' + Number(expected.toFixed(2)) + ') يختلف عن الخيار المحدد (' + chosenVal + ')!';
  }
  return null;
}

export function estimateIdealExamMinutes(questions: Question[], isKids = false): number {
  if (!questions.length) return 10;
  let totalSec = 0;
  questions.forEach((q) => {
    const base =
      q.type === 'tf' ? 30
      : q.type === 'mcq' ? 45
      : q.type === 'short' ? 65
      : q.type === 'order' ? 75
      : 80;
    totalSec += isKids ? Math.round(base * 1.25) : base;
  });
  return Math.max(5, Math.min(120, Math.ceil(totalSec / 60)));
}

export function auditQuestionsQuality(
  questions: Question[],
  levelId?: LevelId,
  sourceContext = ''
): string[] {
  const warnings: string[] = [];
  const seen = new Set<string>();
  const priorNorms: string[] = [];
  const normSource = sourceContext ? normForDedup(sourceContext) : '';

  questions.forEach((q, idx) => {
    const n = idx + 1;
    if (!q.text.trim()) warnings.push('السؤال ' + n + ': [خطأ] نصه فارغ.');
    const key = normForDedup(q.text);
    if (key && seen.has(key)) {
      warnings.push('السؤال ' + n + ': [خطأ] مكرر حرفياً مع سؤال سابق.');
    } else if (key) {
      for (let p = 0; p < priorNorms.length; p++) {
        if (bigramJaccard(key, priorNorms[p]) >= 0.68) {
          warnings.push('السؤال ' + n + ': تشابه كبير جداً مع السؤال ' + (p + 1) + ' — يُفضّل استبداله.');
          break;
        }
      }
      seen.add(key);
      priorNorms.push(key);
    }

    if (META_PHILOSOPHY_RE.test(q.text)) {
      warnings.push('السؤال ' + n + ': صياغة فلسفية/شكلية — اضغط «✂️ مباشر» لتحويله لسؤال مدرسي صافٍ.');
    }
    if (DOUBLE_NEG_RE.test(q.text)) {
      warnings.push('السؤال ' + n + ': يحتوي نفياً مزدوجاً مربكاً — أعد صياغته بالإثبات المباشر.');
    }
    if (SCRIPTURE_RE.test(q.text)) {
      warnings.push('السؤال ' + n + ': 📖 اقتباس شرعي — يرجى مطابقة النص القرآني أو الحديثي حرفياً قبل النشر.');
    }
    const openQBr = (q.text.match(/﴿/g) || []).length;
    const closeQBr = (q.text.match(/﴾/g) || []).length;
    if (openQBr !== closeQBr) {
      warnings.push('السؤال ' + n + ': [خطأ] قوس الآية القرآنية ﴿ ﴾ غير مغلق بشكل صحيح.');
    }

    if (q.type === 'mcq') {
      const normOpts = q.options.map((x) => normForDedup(x));
      if (new Set(normOpts).size < q.options.length) {
        warnings.push('السؤال ' + n + ': [خطأ] يوجد خياران متطابقان بعد التطبيع الإملائي.');
      }
      if (q.options.some((x) => PLACEHOLDER_OPT_RE.test(x.trim()))) {
        warnings.push('السؤال ' + n + ': [خطأ] يحتوي خياراً وهمياً (خيار 3/4) يجب استبداله قبل النشر.');
      }
      const corrOpt = q.options[q.correctIndex] || '';
      const distLens = q.options.filter((_, oi) => oi !== q.correctIndex).map((o) => o.trim().length).filter((l) => l > 0);
      const avgDistLen = distLens.length ? (distLens.reduce((s, v) => s + v, 0) / distLens.length) : 0;
      if (avgDistLen >= 4 && corrOpt.trim().length > avgDistLen * 1.55 && corrOpt.trim().length >= 20) {
        warnings.push('السؤال ' + n + ': الإجابة الصحيحة أطول من متوسط المشتتات بـ +55% (قد تكشف الحل — اضغط «🎯 مشتتات»).');
      }
      const mathWarn = checkSimpleArithmeticMismatch(q);
      if (mathWarn) warnings.push('السؤال ' + n + ': [خطأ] ' + mathWarn);
    }

    if (q.type === 'short' && !q.correctAnswer.trim() && q.acceptedAnswers.length === 0) {
      warnings.push('السؤال ' + n + ': [خطأ] سؤال إجابة قصيرة بدون إجابة نموذجية.');
    }
    if (q.type === 'order' && (q.items.length < 2 || q.items.some((x) => PLACEHOLDER_OPT_RE.test(x.trim())))) {
      warnings.push('السؤال ' + n + ': [خطأ] خطوات الترتيب ناقصة أو تحتوي نصاً افتراضياً.');
    }
    if (q.type === 'match' && q.pairs.some((p) => !p.left.trim() || !p.right.trim())) {
      warnings.push('السؤال ' + n + ': [خطأ] يحتوي على زوج مطابقة ناقص.');
    }

    if (normSource.length > 80 && q.sourceQuote && q.sourceQuote.trim().length >= 12) {
      const qWords = normForDedup(q.sourceQuote).split(' ').filter((w) => w.length >= 3);
      if (qWords.length >= 3) {
        const hit = qWords.filter((w) => normSource.includes(w)).length;
        if (hit / qWords.length < 0.45) {
          warnings.push('السؤال ' + n + ': الدليل (sourceQuote) ضعيف التطابق مع نص الدرس — تحقق من التزامه بالمادة.');
        }
      }
    }

    if (levelId === 'L1') {
      if (/(ليس|ليست|ما عدا|باستثناء|غير صحيح)/.test(q.text)) {
        warnings.push('السؤال ' + n + ' (5–8 سنوات): يحتوي نفي مركّب لا يناسب عمر 5–8 سنوات.');
      }
      const wc = q.text.split(/\s+/).filter(Boolean).length;
      if (wc > 14) {
        warnings.push('السؤال ' + n + ' (5–8 سنوات): طويل (' + wc + ' كلمة) — الأفضل أقل من 12 كلمة.');
      }
      if (!DIACRITIC_RE.test(q.text)) {
        warnings.push('السؤال ' + n + ' (5–8 سنوات): يحتاج تشكيل بالحركات — اضغط «تشكيل كامل المستوى».');
      }
    }
  });
  return warnings;
}

function buildTypeDirective(qTypes: string, optionCount: number): string {
  const optLbl = optionCount + ' خيارات متقاربة وذكية';
  if (qTypes === 'mcq') return 'اختيار من متعدد (mcq) بـ ' + optLbl + ' فقط';
  if (qTypes === 'tf') return 'صح أو خطأ (tf) فقط (بصياغة واضحة ومباشرة)';
  if (qTypes === 'full') {
    return 'متنوع: اختيار من متعدد (mcq بـ ' + optLbl + ') + صح/خطأ (tf) + إجابة قصيرة (short مع acceptedAnswers)';
  }
  if (qTypes === 'interactive') {
    return 'تفاعلي شامل: mcq (بـ ' + optLbl + ') + tf + ترتيب خطوات (order بحقل items) + مطابقة (match بحقل pairs)';
  }
  return 'متنوع متوازن (mcq بـ ' + optLbl + ' + tf)';
}


const SHARIA_AQEEDAH_CHARTER =
  'ميثاق أصول الدين والتوحيد والضوابط الشرعية (ملزم 100%):\n' +
  '1) الالتزام الصارم بمنهج أهل السنة والجماعة وبما ورد في نص الدرس المرفق حرفياً في مسائل العقيدة، وأسماء الله وصفاته، وأقسام التوحيد، وشروط لا إله إلا الله، ونواقض الإسلام، دون أي تأويل كلامي أو فلسفي أو اجتهاد من خارج النص.\n' +
  '2) يُحظر تماماً اختلاق أو تحريف أي آية قرآنية أو حديث نبوي أو نسبة تخريج غير وارد في مصدر المعلم؛ انقل النص الشرعي بدقة حرفية كما هو بين ﴿ ﴾ للآيات و« » للأحاديث.\n' +
  '3) المشتتات (الخيارات الخاطئة) يجب أن تكون مؤدّبة ومنضبطة شرعياً؛ يُمنع منعاً باتاً صياغة خيار خاطئ يحمل تنقّصاً أو عبارة غير لائقة بجناب الله تعالى أو رسوله ﷺ أو القرآن الكريم.\n' +
  '4) ركّز على المعنى الإيماني الصحيح، والأدلة الشرعية الواضحة، والثمرات العملية في حياة الطالب بأسلوب تربوي محبّب ومباشر.';

function buildSubjectSpecificDirective(subject: string): string {
  const s = normForDedup(subject || '');
  if (/(رياضيات|حساب|جبر|هندس)/.test(s)) {
    return 'تخصص الرياضيات: تأكد من صحة كل عملية حسابية مرتين قبل تثبيت correctIndex، اذكر وحدة القياس بوضوح، واجعل المشتتات نابعة من أخطاء حسابية شائعة للطلاب، واستخدم frac(أ,ب) للكسور و^ للأسس.';
  }
  if (/(عربي|نحو|اعراب|املاء|قراءة|لغه عربيه)/.test(s)) {
    return 'تخصص اللغة العربية: التزم بالضبط النحوي والإملائي التام وحركات الإعراب الصحيحة، واجعل الأسئلة مباشرة على الجمل والقواعد الواردة في الدرس دون فلسفة بلاغية معقدة.';
  }
  if (/(اسلامي|اصول الدين|اصول|قران|تجويد|تفسير|فقه|عقيده|توحيد|حديث|سيره|نواقض|ايمان|شروط|موبقات|عبادات|اخلاق|اداب|شرعي)/.test(s)) {
    return SHARIA_AQEEDAH_CHARTER;
  }
  if (/(علوم|فيزياء|كيمياء|احياء)/.test(s)) {
    return 'تخصص العلوم والفيزياء والكيمياء: ركّز على المفاهيم العلمية المباشرة، السبب والنتيجة، التجارب، ووحدات القياس بدقة علمية خالية من الغموض.';
  }
  if (/(انجليز|english|فرنس|french)/.test(s)) {
    return 'تخصص اللغات الأجنبية: اجعل القواعد والمفردات مباشرة وواضحة ومطابقة لمستوى الصف، وتجنب الخيارات المتقاربة التي تحتمل أكثر من إجابة صحيحة.';
  }
  return 'توجيه مباشر على المادة: التزم حرفياً بمصطلحات الكتاب المدرسي ولا تستبدلها بمرادفات غريبة عن الطالب.';
}

function buildStyleDirective(style: string, length: string, difficulty: string): string {
  const styleMap: Record<string, string> = {
    life: 'ركّز على مواقف حياتية واقعية يومية يطبّق فيها الطالب فكرة الدرس بوضوح.',
    memorize: 'ركّز على الحفظ الدقيق، النصوص، التعريفات، والأحكام المباشرة الواردة في الدرس.',
    comprehension: 'ركّز على الفهم والاستيعاب، معاني المفردات، والربط السهل بين الأسباب والنتائج.',
    applied: 'ركّز على المسائل والتطبيقات العملية وحل التمارين المباشرة.',
    evidence: 'ركّز على ربط كل حكم أو فكرة بدليلها الشرعي أو العلمي (آية، حديث، قاعدة) الوارد في الدرس بدقة تامة.',
    error_fix: 'ركّز على كشف المفاهيم المغلوطة والأخطاء الشائعة لدى الطلاب وتصويبها بأسلوب مشوّق وواضح.',
    compare: 'ركّز على المقارنة والتمييز الدقيق بين المفاهيم والأحكام المتقاربة الواردة في الدرس.',
    direct: 'أسلوب مدرسي مباشر وواضح جداً يفهمه الطالب من أول قراءة دون أي تعقيد.'
  };
  const lenMap: Record<string, string> = {
    short: 'اجعل نص كل سؤال قصيراً ومباشراً جداً (لا يتجاوز سطراً واحداً) وخياراته مختصرة.',
    medium: 'اجعل نص كل سؤال متوسط الطول وواضحاً تماماً دون إطالة.',
    detailed: 'يمكنك استخدام موقف قصير من سطرين لتوضيح السياق قبل السؤال مع بقاء الصياغة سلسة.'
  };
  const diffMap: Record<string, string> = {
    easy: 'درجة الصعوبة: ميسّرة ومشجّعة لتثبيت الأساسيات.',
    balanced: 'درجة الصعوبة: متوازنة تناسب عموم طلاب الصف.',
    challenging: 'درجة الصعوبة: فيها تحدٍ ذكي للمتفوقين مع بقاء الصياغة واضحة وسلسة بدون غموض.'
  };
  return (styleMap[style] || styleMap.direct) + ' ' + (lenMap[length] || lenMap.short) + ' ' + (diffMap[difficulty] || diffMap.balanced);
}

function extractQuestionsList(
  parsed:
    | { suggestedTitle?: string; suggestedSubject?: string; questions?: Partial<Question>[] }
    | Partial<Question>[]
    | null
): { suggestedTitle?: string; suggestedSubject?: string; list: Partial<Question>[] } {
  if (!parsed) return { list: [] };
  if (Array.isArray(parsed)) return { list: parsed };
  return {
    suggestedTitle: parsed.suggestedTitle,
    suggestedSubject: parsed.suggestedSubject,
    list: Array.isArray(parsed.questions) ? parsed.questions : []
  };
}

const CLASSROOM_CHARTER =
  'ميثاق المعلم الحقيقي (قواعد صارمة لا يجوز مخالفتها أبداً):\n' +
  '1) صياغة عربية طبيعية، واضحة، ومباشرة يفهمها الطالب فوراً من أول قراءة — ممنوع تماماً التفلسف أو التكلف الأكاديمي أو الألغاز اللغوية.\n' +
  '2) يُمنع منعاً باتاً وضع أسئلة عن شكل النص أو تنسيقه أو أرقام البنود (ممنوع تماماً عبارات مثل: "التحليل البنيوي"، "العنوان الرئيسي والسطر التعريفي بين قوسين"، "البنود 4 و5 و6"، "ترتيب القائمة"، "لو قام باحث بتحليل التخريج"، "إذا أراد معلم تصميم موقف تقويمي").\n' +
  '3) يجب أن يسأل كل سؤال عن المعنى الحقيقي والفكرة العلمية أو الشرعية أو التربوية في صلب الدرس نفسه، أو عن موقف حياتي واقعي بسيط يناسب عمر الطالب.\n' +
  '4) المشتتات (الخيارات الخاطئة) يجب أن تكون قصيرة، متقاربة الطول مع الإجابة الصحيحة، ومن نفس مجال المادة الدراسية.\n' +
  '5) يجب الالتزام بالعدد المطلوب من الأسئلة بالضبط (لا أقل منه أبداً) وتوزيع correctIndex عشوائياً بين جميع الخيارات.';

function buildAgePrecisionSpec(
  lid: LevelId,
  label: string,
  ageRange: string,
  vocalizeL1: boolean
): string {
  if (lid === 'L1') {
    return (
      label + ' (العمر الدقيق: 5 إلى 8 سنوات — ' + ageRange + '):\n' +
      '- استهدف طفلاً صغيراً في الصف الأول أو الثاني الابتدائي.\n' +
      '- طول السؤال: من 5 إلى 11 كلمة فقط كحد أقصى! جملة واحدة بسيطة ومحبّبة.\n' +
      '- ' + (vocalizeL1 ? 'التشكيل الكامل إجباري 100% بالحركات (فتحة، ضمة، كسرة، سكون، شدة) على السؤال وعلى كل الخيارات.' : 'استخدم تشكيل الحركات الأساسية لتسهيل القراءة.') + '\n' +
      '- الخيارات قصيرة جداً (كلمة واحدة إلى 3 كلمات فقط).\n' +
      '- يُمنع منعاً باتاً استخدام النفي المركّب (ليس، ما عدا، باستثناء، غير صحيح) أو أي مصطلح صعب أو مجرّد.\n' +
      '- قِس الفهم المباشر والبسيط لحقائق الدرس الأساسية فقط.'
    );
  }
  if (lid === 'L2') {
    return (
      label + ' (العمر الدقيق: 9 إلى 11 سنة — ' + ageRange + '):\n' +
      '- استهدف طالباً في الصف الرابع إلى السادس الابتدائي.\n' +
      '- طول السؤال: من 8 إلى 16 كلمة، بلغة عربية فصيحة سلسة وواضحة ومحبّبة.\n' +
      '- وزّع الأسئلة بين: فهم مباشر لمفاهيم الدرس (45%)، ومواقف يومية بسيطة من البيت والمدرسة يطبّق فيها الطالب الدرس (35%)، وتذكّر الحقائق المهمة (20%).\n' +
      '- تجنّب المصطلحات الجامعية المعقدة واجعل الخيارات متقاربة ومنطقية.'
    );
  }
  return (
    label + ' (العمر الدقيق: 12 سنة فما فوق — ' + ageRange + '):\n' +
    '- استهدف طالباً في المرحلة الإعدادية أو الثانوية.\n' +
    '- لغة فصيحة ناضجة، واضحة ومباشرة تماماً (بلا أي تفلسف أو حشو إنشائي).\n' +
    '- حقّق العمق الفكري عبر: مقارنة واضحة بين مفهومين أو حكمين من الدرس، استخراج السبب والنتيجة من محتوى الدرس، أو تطبيق حكم/قاعدة الدرس على موقف حياتي واقعي ناضج.\n' +
    '- ممنوع منعاً باتاً السؤال عن شكل النص أو تنسيق الفقرات أو أرقام البنود.'
  );
}

async function generateExactCountForTarget(opts: {
  targetCount: number;
  pref: string;
  labelForProgress: string;
  levelDirective: string;
  groundingClause: string;
  typeRule: string;
  styleRule: string;
  optionCount: number;
  contextHeader: string;
  schemaStr: string;
  attachMedia: GeminiPart[];
  avoidTexts: string[];
  onProgress?: (msg: string) => void;
}): Promise<{ questions: Question[]; suggestedTitle: string; suggestedSubject: string; model: string }> {
  const target = Math.max(1, Math.min(100, Math.round(opts.targetCount)));
  const collected: Question[] = [];
  const seenKeys = new Set<string>(opts.avoidTexts.map(normForDedup).filter(Boolean));
  let suggestedTitle = '';
  let suggestedSubject = '';
  let lastModel = '';

  const BATCH_SIZE = 10;
  const maxAttempts = Math.ceil(target / BATCH_SIZE) + 3;

  for (let attempt = 0; attempt < maxAttempts && collected.length < target; attempt++) {
    const remaining = target - collected.length;
    const askCount = Math.min(BATCH_SIZE, remaining);

    const avoidList = [
      ...opts.avoidTexts.slice(-14),
      ...collected.map((q) => q.text.slice(0, 75)).slice(-20)
    ];
    const antiDup = avoidList.length
      ? '\nممنوع تكرار أي من هذه الأسئلة السابقة (صُغ أسئلة جديدة ومختلفة في الزاوية والفكرة):\n- ' +
        avoidList.join('\n- ') +
        '\n'
      : '';

    const prompt =
      'أنت معلم خبير ومؤلف اختبارات مدرسية نموذجية.\n' +
      CLASSROOM_CHARTER +
      '\n' +
      opts.styleRule +
      '\n' +
      opts.groundingClause +
      '\n' +
      'المطلوب بالضبط: صُغ ' + askCount + ' سؤالاً كاملاً بالضبط (' + opts.typeRule + ') — يجب أن تحتوي مصفوفة questions على ' + askCount + ' عنصراً دون نقصان.\n' +
      (opts.levelDirective ? 'مواصفات الفئة العمرية المستهدفة بدقة:\n' + opts.levelDirective + '\n' : '') +
      antiDup +
      '\n' +
      opts.contextHeader +
      '\n\n' +
      opts.schemaStr;

    opts.onProgress?.(
      opts.labelForProgress +
        ': اكتمل ' + collected.length + ' من ' + target +
        ' (جارٍ توليد ' + askCount + ' أسئلة)...'
    );

    const res = await callGeminiSmart([{ text: prompt }, ...opts.attachMedia], {
      isJson: true,
      maxTokens: 16384,
      timeoutMs: 95000,
      onProgress: (m) =>
        opts.onProgress?.(
          opts.labelForProgress + ' [' + collected.length + '/' + target + '] — ' + m
        )
    });

    lastModel = res.model;
    const rawParsed = safeParseAIJson<
      { suggestedTitle?: string; suggestedSubject?: string; questions?: Partial<Question>[] } | Partial<Question>[]
    >(res.text);
    const { suggestedTitle: st, suggestedSubject: ss, list } = extractQuestionsList(rawParsed);

    if (!suggestedTitle && st) suggestedTitle = st;
    if (!suggestedSubject && ss) suggestedSubject = ss;

    if (!list.length) {
      if (collected.length > 0) continue;
      throw new Error('لم تُستخرج أسئلة صالحة لـ ' + opts.labelForProgress);
    }

    for (const rawQ of list) {
      if (collected.length >= target) break;
      const normQ = normalizeQuestion(rawQ, collected.length, opts.pref, opts.optionCount);
      if (!normQ.text) continue;
      // Reject meta-philosophy questions automatically if we still have attempts left
      if (META_PHILOSOPHY_RE.test(normQ.text) && attempt < maxAttempts - 1) continue;
      const dKey = normForDedup(normQ.text);
      if (dKey && seenKeys.has(dKey)) continue;
      if (dKey) seenKeys.add(dKey);
      collected.push(normQ);
    }
  }

  return {
    questions: balanceAndShuffleMcqList(collected),
    suggestedTitle,
    suggestedSubject,
    model: lastModel
  };
}

export async function generateGroundedExam(params: GenerateExamParams): Promise<{
  suggestedTitle: string;
  suggestedSubject: string;
  levels?: Record<LevelId, Question[]>;
  questions?: Question[];
  model: string;
}> {
  const effMode = params.sourceMode || 'both';
  const activeFiles = effMode === 'text_only' ? [] : (params.files || []);
  const activeSourceText = effMode === 'files_only' ? '' : String(params.sourceText || '').trim();
  const mediaParts: GeminiPart[] = activeFiles.map((f) => ({
    inline_data: { mime_type: f.mimeType, data: f.data }
  }));

  const safeQCount = Math.max(1, Math.min(100, Number(params.qCount) || 8));
  const optionCount = Math.max(3, Math.min(5, Number(params.optionCount) || 4));
  const styleRule =
    buildStyleDirective(
      params.questionStyle || 'direct',
      params.questionLength || 'short',
      params.difficulty || 'balanced'
    ) + '\n' + buildSubjectSpecificDirective(params.subject || params.title || '');
  const vocalizeL1 = params.vocalizeL1 !== false;

  let extractedSource = '';
  if (mediaParts.length > 0) {
    const cached = await getCachedDocExtract(activeFiles);
    if (cached && cached.text.length > 60) {
      extractedSource = cached.text;
      params.onProgress?.('⚡ تم استرجاع نص المرفق من الذاكرة المحلية فوراً (توفير ~65% من الرصيد)...');
    } else if ((params.isMultiLevel && !params.singleLevel) || safeQCount > 10 || activeFiles.length >= 2 || effMode === 'files_only') {
      const d = await callGeminiSmart(
        [
          {
            text: 'استخرج كامل نص الدرس وحقائقه وتعريفاته وأمثلته بدقة حرفية ومنظمة بالعربية الفصيحة دون اختصار أي فكرة أو رقم أو مصطلح.'
          },
          ...mediaParts
        ],
        {
          isJson: false,
          maxTokens: 8192,
          temperature: 0.1,
          timeoutMs: 85000,
          onProgress: (m) => params.onProgress?.('قراءة كاملة للمرفق وحفظه بالذاكرة الذكية — ' + m)
        }
      );
      if (d.text && d.text.length > 60) {
        extractedSource = d.text.trim();
        await setCachedDocExtract(activeFiles, extractedSource, d.model);
      }
    }
  }

  const groundingClause = params.strictGrounding
    ? 'التزام صارم 100% بمحتوى الدرس المعطى: كل سؤال يرتكز على معلومة حقيقية وردت في الدرس مع إرفاق حقل "sourceQuote" يحوي الجملة الدقيقة من الدرس، وشرح "explanation" واضح في سطر واحد يفيد الطالب.'
    : 'اجعل جميع الأسئلة في صميم موضوع الدرس المعطى مع إرفاق حقل "sourceQuote" و"explanation" تربوي واضح ومختصر لكل سؤال.';

  const contextHeader = [
    params.title ? 'عنوان الدرس/الاختبار: ' + params.title : '',
    params.subject ? 'المادة: ' + params.subject : '',
    params.grade ? 'الصف/الفئة: ' + params.grade : '',
    params.passage ? 'فقرة القراءة المشتركة:\n' + params.passage : '',
    extractedSource ? 'النص الكامل المستخرج من المرفقات:\n' + extractedSource : '',
    activeSourceText ? 'نص الدرس وتوجيهات المعلم:\n' + activeSourceText : '',
    appState.settings.teacherStyleNotes
      ? 'أسلوب المعلم المفضّل:\n' + appState.settings.teacherStyleNotes
      : ''
  ]
    .filter(Boolean)
    .join('\n\n');

  const sampleOpts = ['أ', 'ب', 'ج', 'د', 'هـ'].slice(0, optionCount);
  const schemaStr =
    'أرجع JSON صالحاً فقط بهذا المخطط الدقيق:\n' +
    '{"suggestedTitle":"","suggestedSubject":"","questions":[{"type":"mcq|tf|short|order|match","text":"","options":' +
    JSON.stringify(sampleOpts) +
    ',"correctIndex":1,"correctAnswer":"","acceptedAnswers":[],"items":[],"pairs":[{"left":"","right":""}],"points":1,"bloom":"تذكر|فهم|تطبيق|تحليل","skill":"","explanation":"","sourceQuote":""}]}';

  const typeRule = buildTypeDirective(params.qTypes, optionCount);
  const attachMedia = extractedSource ? [] : mediaParts;

  if (params.isMultiLevel) {
    const activeMeta = getActiveLevelMeta();
    const metaFor = (id: LevelId) => {
      const ov = params.customLevels?.[id];
      const base = activeMeta.find((m) => m.id === id);
      return {
        label: (ov?.label || '').trim() || base?.label || id,
        ageRange: (ov?.ageRange || '').trim() || base?.ageRange || ''
      };
    };

    const targets: LevelId[] = params.singleLevel ? [params.singleLevel] : ['L1', 'L2', 'L3'];
    const resultLevels: Record<LevelId, Question[]> = { L1: [], L2: [], L3: [] };
    const previousQuestionsSummary: string[] = Array.isArray(params.existingOtherQuestions)
      ? params.existingOtherQuestions.slice(0, 30)
      : [];
    let suggestedTitle = params.title;
    let suggestedSubject = params.subject;
    let lastModel = '';

    for (let i = 0; i < targets.length; i++) {
      const lid = targets[i];
      const m = metaFor(lid);
      const lvCount = Math.max(1, Math.min(100, Number(params.perLevelCounts?.[lid]) || safeQCount));
      const lvSpec = buildAgePrecisionSpec(lid, m.label, m.ageRange, vocalizeL1);
      const out = await generateExactCountForTarget({
        targetCount: lvCount,
        pref: lid,
        labelForProgress: m.label + ' (' + (i + 1) + '/' + targets.length + ')',
        levelDirective: lvSpec,
        groundingClause,
        typeRule,
        styleRule,
        optionCount,
        contextHeader,
        schemaStr,
        attachMedia,
        avoidTexts: previousQuestionsSummary,
        onProgress: params.onProgress
      });

      lastModel = out.model;
      if (!suggestedTitle && out.suggestedTitle) suggestedTitle = out.suggestedTitle;
      if (!suggestedSubject && out.suggestedSubject) suggestedSubject = out.suggestedSubject;
      const finalLvQs = params.enableCriticPass
        ? await runAcademicCriticPass(out.questions, contextHeader, optionCount, lid, (msg) => params.onProgress?.('مراجعة التحرير الذكي (' + m.label + ') — ' + msg))
        : out.questions;
      resultLevels[lid] = finalLvQs;
      finalLvQs.forEach((q) => previousQuestionsSummary.push(q.text.slice(0, 80)));
    }
    return { suggestedTitle, suggestedSubject, levels: resultLevels, model: lastModel };
  }

  const out = await generateExactCountForTarget({
    targetCount: safeQCount,
    pref: 'S',
    labelForProgress: 'الاختبار الموحد',
    levelDirective: params.grade ? 'الصف/الفئة: ' + params.grade : '',
    groundingClause,
    typeRule,
    styleRule,
    optionCount,
    contextHeader,
    schemaStr,
    attachMedia,
    avoidTexts: params.existingOtherQuestions || [],
    onProgress: params.onProgress
  });

  const finalSingleQs = params.enableCriticPass
    ? await runAcademicCriticPass(out.questions, contextHeader, optionCount, undefined, (msg) => params.onProgress?.('مراجعة التحرير الذكي — ' + msg))
    : out.questions;
  return {
    suggestedTitle: params.title || out.suggestedTitle || '',
    suggestedSubject: params.subject || out.suggestedSubject || '',
    questions: finalSingleQs,
    model: out.model
  };
}

export type QuestionTransformMode =
  | 'diacritize'
  | 'deeper'
  | 'simpler'
  | 'replace'
  | 'directify'
  | 'stronger_distractors'
  | 'to_tf'
  | 'add_evidence';

export async function transformSingleQuestion(
  q: Question,
  mode: QuestionTransformMode,
  lessonCtx: string
): Promise<Question> {
  const instructions: Record<QuestionTransformMode, string> = {
    diacritize: 'أضف التشكيل العربي الصحيح الكامل للسؤال وخياراته بدقة دون تغيير المعنى.',
    deeper: 'أعد صياغة هذا السؤال بموقف عملي واقعي أو مقارنة ذكية في صلب الدرس، بلغة واضحة وسلسة بدون فلسفة أو تعقيد.',
    simpler: 'بسّط هذا السؤال ليناسب عمر 5–8 سنوات مع تشكيل كامل واضح وجملة قصيرة جداً (أقل من 11 كلمة).',
    replace: 'استبدل هذا السؤال بسؤال جديد واضح ومباشر تماماً في صلب نفس الدرس وبمشتتات ذكية من نفس المجال.',
    directify: 'أعد كتابة هذا السؤال فوراً ليكون مباشراً جداً في صلب المادة (جملة واحدة قصيرة وواضحة بلا أي فلسفة أو حشو إنشائي أو إشارة لشكل النص)، مع الإبقاء على نفس المعلومة العلمية والإجابة الصحيحة ومشتتات متقاربة الطول.',
    stronger_distractors: 'أبقِ نص السؤال والإجابة الصحيحة كما هما، واستبدل الخيارات الخاطئة (المشتتات) فقط بمشتتات ذكية ومنطقية ومتقاربة الطول من نفس مجال الدرس تمنع التخمين العشوائي.',
    to_tf: 'حوّل هذا السؤال إلى سؤال (صح أو خطأ) دقيق وواضح جداً (type: "tf", options: ["صح", "خطأ"]) يقيس نفس المعلومة العلمية بدون نفي مركّب.',
    add_evidence: 'أبقِ السؤال كما هو، وطوّر حقل explanation وsourceQuote بتعليل تربوي ودليل واضح ومختصر (آية/حديث/قاعدة من الدرس) يفيد الطالب عند المراجعة.'
  };
  const pr =
    CLASSROOM_CHARTER +
    '\n' +
    instructions[mode] +
    '\nالسؤال الحالي:\n' +
    JSON.stringify(q) +
    (lessonCtx ? '\nسياق الدرس:\n' + lessonCtx.slice(0, 2500) : '') +
    '\nأرجع JSON للسؤال فقط بنفس المفاتيح.';
  const res = await callGeminiSmart([{ text: pr }], {
    isJson: true,
    maxTokens: 2048,
    timeoutMs: 35000
  });
  const parsed = safeParseAIJson<Partial<Question>>(res.text);
  if (!parsed || !parsed.text) throw new Error('تعذّر تحديث السؤال.');
  const optLen = q.type === 'mcq' && q.options.length >= 3 ? q.options.length : 4;
  const updated = normalizeQuestion(parsed, 0, q.id.split('_')[0] || 'Q', optLen);
  return mode === 'diacritize' ? updated : balanceAndShuffleMcqList([updated])[0];
}

export async function extractLessonConceptMap(
  title: string,
  sourceText: string,
  files: UploadedFile[],
  sourceMode: 'files_only' | 'text_only' | 'both' = 'both'
): Promise<string[]> {
  const useFiles = sourceMode === 'text_only' ? [] : (files || []);
  const useText = sourceMode === 'files_only' ? '' : String(sourceText || '').trim();
  const mediaParts: GeminiPart[] = useFiles.map((f) => ({
    inline_data: { mime_type: f.mimeType, data: f.data }
  }));
  const pr =
    'استخرج أهم 5 إلى 8 مفاهيم أو محاور علمية أساسية من صلب هذا الدرس فقط ليبني عليها المعلم الاختبار.\n' +
    (title ? 'العنوان: ' + title + '\n' : '') +
    (useText ? 'النص:\n' + useText : '') +
    '\nأرجع JSON فقط: {"concepts":["مفهوم 1","مفهوم 2"]}';
  const res = await callGeminiSmart([{ text: pr }, ...mediaParts], {
    isJson: true,
    maxTokens: 2048,
    timeoutMs: 45000
  });
  const parsed = safeParseAIJson<{ concepts?: string[] }>(res.text);
  return Array.isArray(parsed?.concepts)
    ? parsed.concepts.map(String).filter(Boolean).slice(0, 10)
    : [];
}

export async function batchDiacritizeQuestions(questions: Question[]): Promise<Question[]> {
  if (!questions.length) return questions;
  const slim = questions.map((q) => ({
    text: q.text,
    options: q.options,
    correctAnswer: q.correctAnswer
  }));
  const pr =
    'أضف التشكيل العربي الصحيح الكامل (الفتحة والضمة والكسرة والشدة والسكون) بدقة علمية لنصوص هذه الأسئلة وخياراتها دون تغيير أي كلمة أو معنى أو ترتيب.\n' +
    JSON.stringify({ items: slim }) +
    '\nأرجع JSON فقط بنفس المصفوفة: {"items":[{"text":"","options":[],"correctAnswer":""}]}';
  const res = await callGeminiSmart([{ text: pr }], {
    isJson: true,
    maxTokens: 8192,
    timeoutMs: 65000
  });
  const parsed = safeParseAIJson<{
    items?: Array<{ text?: string; options?: string[]; correctAnswer?: string }>;
  }>(res.text);
  if (!parsed || !Array.isArray(parsed.items)) throw new Error('تعذّر تشكيل الأسئلة دفعة واحدة.');
  return questions.map((q, idx) => {
    const upd = parsed.items![idx];
    if (!upd) return q;
    return {
      ...q,
      text: upd.text || q.text,
      options:
        Array.isArray(upd.options) && upd.options.length === q.options.length
          ? upd.options
          : q.options,
      correctAnswer: upd.correctAnswer || q.correctAnswer
    };
  });
}


export async function adaptLevelQuestions(
  questions: Question[],
  targetLevelId: LevelId,
  targetLabel: string,
  targetAgeRange: string,
  mode: 'simplify' | 'deepen' | 'rephrase',
  lessonCtx = '',
  onProgress?: (msg: string) => void
): Promise<Question[]> {
  if (!questions.length) return [];
  const ageSpec = buildAgePrecisionSpec(targetLevelId, targetLabel, targetAgeRange, targetLevelId === 'L1');
  const modeHint =
    mode === 'simplify'
      ? 'بسّط كل سؤال ليكون قصيراً جداً وسهلاً ومناسباً للصغار مع التشكيل الكامل بالحركات.'
      : mode === 'deepen'
        ? 'عمّق كل سؤال بموقف حياتي واقعي أو مقارنة ذكية في صلب الدرس بدون أي فلسفة أو تعقيد لغوي.'
        : 'أعد صياغة كل سؤال بزاوية وأسلوب مختلفين تماماً مع الحفاظ على نفس المفهوم العلمي الدقيق.';

  const outAll: Question[] = [];
  const BATCH = 10;
  const totalBatches = Math.ceil(questions.length / BATCH);

  for (let b = 0; b < totalBatches; b++) {
    const slice = questions.slice(b * BATCH, (b + 1) * BATCH);
    onProgress?.('تكييف الدفعة ' + (b + 1) + ' من ' + totalBatches + ' (' + targetLabel + ')...');
    const slim = slice.map((q) => ({
      type: q.type,
      text: q.text,
      options: q.options,
      correctIndex: q.correctIndex,
      correctAnswer: q.correctAnswer,
      acceptedAnswers: q.acceptedAnswers,
      items: q.items,
      pairs: q.pairs,
      points: q.points,
      explanation: q.explanation,
      sourceQuote: q.sourceQuote
    }));

    const pr =
      'أنت معلم خبير ومؤلف اختبارات مدرسية.\n' +
      CLASSROOM_CHARTER +
      '\n' +
      modeHint +
      '\nمواصفات المستوى المستهدف:\n' +
      ageSpec +
      '\nكيّف جميع هذه الأسئلة (' + slice.length + ' سؤالاً بالضبط، دون حذف أي سؤال):\n' +
      JSON.stringify({ questions: slim }) +
      (lessonCtx ? '\nسياق الدرس:\n' + lessonCtx.slice(0, 2000) : '') +
      '\nأرجع JSON فقط بنفس المصفوفة: {"questions":[{"type":"mcq","text":"","options":[],"correctIndex":0,"correctAnswer":"","acceptedAnswers":[],"items":[],"pairs":[],"points":1,"bloom":"فهم","skill":"","explanation":"","sourceQuote":""}]}';

    const res = await callGeminiSmart([{ text: pr }], {
      isJson: true,
      maxTokens: 16384,
      timeoutMs: 95000,
      onProgress: (m) => onProgress?.('تكييف ' + targetLabel + ' (' + (b + 1) + '/' + totalBatches + ') — ' + m)
    });
    const parsed = safeParseAIJson<{ questions?: Partial<Question>[] } | Partial<Question>[]>(res.text);
    const { list } = extractQuestionsList(parsed);

    slice.forEach((orig, idx) => {
      const upd = list[idx];
      if (upd && upd.text) {
        const optLen = orig.type === 'mcq' && orig.options.length >= 3 ? orig.options.length : 4;
        const norm = normalizeQuestion(upd, outAll.length, targetLevelId, optLen);
        norm.points = orig.points || norm.points;
        norm.imageUrl = orig.imageUrl || '';
        norm.audioUrl = orig.audioUrl || '';
        outAll.push(norm);
      } else {
        outAll.push(normalizeQuestion(JSON.parse(JSON.stringify(orig)), outAll.length, targetLevelId, orig.options?.length || 4));
      }
    });
  }

  return balanceAndShuffleMcqList(outAll);
}

export interface SourceMismatchReport {
  mismatch: boolean;
  overlapRatio: number;
  titleKeywords: string[];
  reasonAr: string;
}

const AR_STOP_WORDS = new Set([
  'مراجعه', 'مراجعة', 'مراجعات', 'اختبار', 'امتحان', 'مسابقه', 'مسابقة', 'درس', 'اسئله', 'الاسئله', 'الفصل', 'الوحده',
  'الاول', 'الثاني', 'الثالث', 'الصف', 'في', 'من', 'علي', 'الي', 'عن', 'مع', 'هذا', 'هذه', 'التي', 'الذي', 'ما', 'لا',
  'الا', 'الله', 'بالله', 'تعالي', 'رسول', 'صلي', 'وسلم', 'الدين', 'اصول', 'توحيد'
]);

export function detectExamSourceMismatch(
  title: string,
  sourceText: string,
  filesCount: number
): SourceMismatchReport {
  const cleanTitle = normForDedup(title);
  const cleanSrc = normForDedup(sourceText);
  if (!cleanTitle || cleanSrc.length < 24) {
    return { mismatch: false, overlapRatio: 1, titleKeywords: [], reasonAr: '' };
  }
  const tWords = Array.from(new Set(
    cleanTitle.split(' ').filter((w) => w.length >= 3 && !AR_STOP_WORDS.has(w))
  ));
  if (!tWords.length) {
    return { mismatch: false, overlapRatio: 1, titleKeywords: [], reasonAr: '' };
  }
  let matched = 0;
  tWords.forEach((w) => {
    const stem = w.startsWith('ال') && w.length >= 5 ? w.slice(2) : w;
    if (cleanSrc.includes(w) || (stem.length >= 3 && cleanSrc.includes(stem))) matched++;
  });
  const overlapRatio = matched / tWords.length;
  const isConceptDump = cleanSrc.includes('المحاور والمفاهيم المعتمده للاسئله');
  const mismatch = overlapRatio < 0.35 && (filesCount > 0 || isConceptDump || cleanSrc.length >= 35);
  const reasonAr = mismatch
    ? ('عنوان الاختبار «' + title.trim().slice(0, 34) + '» لا يتطابق مع النص الموجود في خانة الدرس (يبدو أنه نص درس سابق عالق!).')
    : '';
  return { mismatch, overlapRatio, titleKeywords: tWords, reasonAr };
}

export async function extractRawAttachmentText(
  files: UploadedFile[],
  onProgress?: (msg: string) => void
): Promise<{ text: string; model: string; fromCache: boolean }> {
  if (!files || !files.length) throw new Error('أرفق صورة أو ملف PDF أولاً لقراءة محتواه.');
  const cached = await getCachedDocExtract(files);
  if (cached && cached.text.length > 40) {
    return { text: cached.text, model: cached.model, fromCache: true };
  }
  const mediaParts: GeminiPart[] = files.map((f) => ({
    inline_data: { mime_type: f.mimeType, data: f.data }
  }));
  const res = await callGeminiSmart(
    [
      {
        text: 'استخرج كامل نص الدرس وحقائقه وتعريفاته وعناوينه وشروطه وأمثلته بدقة حرفية ومنظمة بالعربية الفصيحة دون اختصار أو إضافة من خارج الصورة/الملف.'
      },
      ...mediaParts
    ],
    {
      isJson: false,
      maxTokens: 8192,
      temperature: 0.1,
      timeoutMs: 85000,
      onProgress: (m) => onProgress?.('قراءة محتوى المرفق بدقة — ' + m)
    }
  );
  const txt = String(res.text || '').trim();
  if (txt.length >= 40) await setCachedDocExtract(files, txt, res.model);
  return { text: txt, model: res.model, fromCache: false };
}

export async function runAcademicCriticPass(
  questions: Question[],
  contextHeader: string,
  optionCount: number,
  levelId?: LevelId,
  onProgress?: (msg: string) => void
): Promise<Question[]> {
  if (!questions.length) return questions;
  try {
    const slim = questions.map((q, i) => ({
      idx: i,
      type: q.type,
      text: q.text,
      options: q.options,
      correctIndex: q.correctIndex,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      sourceQuote: q.sourceQuote
    }));
    const pr =
      'أنت محرّر ومُحكّم اختبارات مدرسية صارم (المرحلة الثانية — المراجعة النقدية).\n' +
      CLASSROOM_CHARTER +
      '\nافحص هذه الأسئلة وأصلح أي خلل فوراً (سؤال غامض، مشتت ضعيف أو مكشوف الطول، خروج عن نص الدرس، أو نقص تشكيل للمستوى L1) ثم أعد القائمة مصحّحة بنفس العدد (' + questions.length + ') تماماً.\n' +
      (levelId === 'L1' ? 'تنبيه: هذا مستوى البراعم (5–8 سنوات) — تأكد من البساطة والتشكيل الكامل.\n' : '') +
      'المرجع العلمي:\n' + contextHeader.slice(0, 3600) + '\n\n' +
      'الأسئلة للمراجعة:\n' + JSON.stringify({ questions: slim }) + '\n' +
      'أرجع JSON فقط: {"questions":[...]} بنفس المفاتيح.';

    const res = await callGeminiSmart([{ text: pr }], {
      isJson: true,
      maxTokens: 16384,
      temperature: 0.2,
      timeoutMs: 75000,
      onProgress
    });
    const parsed = safeParseAIJson<{ questions?: Partial<Question>[] }>(res.text);
    const fixed = Array.isArray(parsed?.questions) ? parsed.questions : [];
    if (fixed.length !== questions.length) return questions;
    return balanceAndShuffleMcqList(
      fixed.map((fq, idx) => normalizeQuestion({ ...questions[idx], ...fq }, idx, questions[idx].id.split('_')[0] || 'Q', optionCount))
    );
  } catch (_) {
    return questions;
  }
}

export async function parseQuestionsFromExamPhotos(
  files: UploadedFile[],
  onProgress?: (msg: string) => void
): Promise<{ title: string; subject: string; questions: Question[]; model: string }> {
  if (!files || !files.length) throw new Error('أرفق صورة ورقة الاختبار المطبوعة أولاً.');
  const mediaParts: GeminiPart[] = files.map((f) => ({
    inline_data: { mime_type: f.mimeType, data: f.data }
  }));
  const pr =
    'أنت خبير رقمنة اختبارات ورقية (OCR Quiz Parser).\n' +
    'استخرج جميع الأسئلة الموجودة في هذه الصور حرفياً كما هي بدقة عربية كاملة مع خياراتها، وحدّد الإجابة الصحيحة (correctIndex) أو الإجابة النموذجية (correctAnswer) مع تعليل مختصر لكل سؤال.\n' +
    'أرجع JSON صالحاً فقط:\n' +
    '{"title":"","subject":"","questions":[{"type":"mcq|tf|short","text":"","options":["","","",""],"correctIndex":0,"correctAnswer":"","points":1,"bloom":"تذكر|فهم|تطبيق","explanation":""}]}';
  const res = await callGeminiSmart([{ text: pr }, ...mediaParts], {
    isJson: true,
    maxTokens: 16384,
    temperature: 0.1,
    timeoutMs: 85000,
    onProgress: (m) => onProgress?.('استخراج أسئلة الورقة المصوّرة — ' + m)
  });
  const parsed = safeParseAIJson<{ title?: string; subject?: string; questions?: Partial<Question>[] }>(res.text);
  const rawList = Array.isArray(parsed?.questions) ? parsed.questions : [];
  if (!rawList.length) throw new Error('لم يُعثر على أسئلة واضحة في الصورة المرفقة.');
  const qs = balanceAndShuffleMcqList(
    rawList.map((q, i) => normalizeQuestion(q, i, 'OCR', Array.isArray(q.options) && q.options.length >= 3 ? q.options.length : 4))
  );
  return {
    title: String(parsed?.title || 'اختبار مستورد من ورقة مصوّرة').trim(),
    subject: String(parsed?.subject || 'عام').trim(),
    questions: qs,
    model: res.model
  };
}

export function computeArabicDiacritizationPct(questions: Question[]): number {
  const combined = (questions || [])
    .flatMap((q) => [q.text || '', ...(q.options || [])])
    .join(' ');
  const letters = combined.match(/[\u0621-\u064A]/g) || [];
  if (!letters.length) return 100;
  const marks = combined.match(/[\u064B-\u0652]/g) || [];
  return Math.min(100, Math.round((marks.length / letters.length) * 100));
}

export async function generateParallelFormB(
  questions: Question[],
  title: string,
  subject: string,
  onProgress?: (msg: string) => void
): Promise<{ questions: Question[]; model: string }> {
  if (!questions.length) throw new Error('أضف أسئلة أولاً لتوليد نموذج (ب) متكافئ.');
  const slim = questions.map((q, i) => ({
    idx: i,
    type: q.type,
    text: q.text,
    options: q.options,
    correctIndex: q.correctIndex,
    correctAnswer: q.correctAnswer,
    points: q.points || 1,
    bloom: q.bloom || 'فهم',
    sourceQuote: q.sourceQuote || ''
  }));
  const pr =
    'أنت خبير قياس تربوي وبناء نماذج اختبارات متكافئة (نموذج ب ضد الغش).\n' +
    CLASSROOM_CHARTER +
    '\nالمطلوب: أنشئ نموذج (ب) مكافئاً تماماً في الصعوبة والأهداف العلمية لـ (' + questions.length + ') سؤالاً من نفس الدرس («' + title + '» — ' + subject + ')، لكن بصياغات جديدة وزوايا سؤال مختلفة تماماً ومشتتات جديدة لمنع النقل بين الإخوة والزملاء.\n' +
    'الأسئلة الأصلية (نموذج أ):\n' + JSON.stringify({ questions: slim }) + '\n' +
    'أرجع JSON صالحاً فقط بنفس العدد (' + questions.length + ') والمفاتيح: {"questions":[{"type":"mcq|tf|short|order|match","text":"","options":[],"correctIndex":0,"correctAnswer":"","acceptedAnswers":[],"items":[],"pairs":[],"points":1,"bloom":"","skill":"","explanation":"","sourceQuote":""}]}';

  onProgress?.('جارٍ بناء نموذج (ب) متكافئ بصياغات مختلفة...');
  const res = await callGeminiSmart([{ text: pr }], {
    isJson: true,
    maxTokens: 16384,
    temperature: 0.45,
    timeoutMs: 85000,
    onProgress
  });
  const parsed = safeParseAIJson<{ questions?: Partial<Question>[] }>(res.text);
  const rawList = Array.isArray(parsed?.questions) ? parsed.questions : [];
  if (!rawList.length) throw new Error('تعذّر توليد النموذج المتكافئ (ب).');
  const outQs = balanceAndShuffleMcqList(
    rawList.map((q, i) => {
      const optLen = questions[i]?.type === 'mcq' && questions[i].options.length >= 3 ? questions[i].options.length : 4;
      return normalizeQuestion(q, i, 'FB', optLen);
    })
  );
  return { questions: outQs, model: res.model };
}
