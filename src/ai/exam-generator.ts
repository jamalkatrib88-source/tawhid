import type { LevelId, Question, QuestionType, UploadedFile } from '../core/types';
import { callGeminiSmart, safeParseAIJson, type GeminiPart } from './gemini-engine';
import { appState } from '../core/state';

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
  qTypes: string;
  strictGrounding: boolean;
  onProgress?: (msg: string) => void;
}

const POSITIONAL_OPTION_RE = /(جميع ما سبق|كل ما سبق|كل ما ذكر|لا شيء مما سبق|أ\s*و\s*ب|الأول والثاني)/;
const META_PHILOSOPHY_RE = /(التحليل البنيوي|السطر التعريفي|الموضوع بين قوسين|ترتيب القائمة|البنود\s*\(|لو قام باحث|موقف تقويمي|العلاقة الاستنتاجية بين العنوان|عناوين وحدات الدرس)/;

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

function balanceAndShuffleMcqList(questions: Question[]): Question[] {
  const mcqIndices = questions
    .map((q, i) => (q.type === 'mcq' && q.options.length === 4 ? i : -1))
    .filter((i) => i >= 0);

  if (!mcqIndices.length) return questions;

  const targetPool: number[] = [];
  while (targetPool.length < mcqIndices.length) {
    targetPool.push(...shuffleArray([0, 1, 2, 3]));
  }

  for (let i = 2; i < mcqIndices.length; i++) {
    if (targetPool[i] === targetPool[i - 1] && targetPool[i] === targetPool[i - 2]) {
      const swapIdx = (i + 1) % mcqIndices.length;
      const tmp = targetPool[i];
      targetPool[i] = targetPool[swapIdx];
      targetPool[swapIdx] = tmp;
    }
  }

  const out = questions.slice();
  mcqIndices.forEach((qIdx, k) => {
    const q = out[qIdx];
    if (q.options.some((opt) => POSITIONAL_OPTION_RE.test(opt))) return;

    const correctOpt = q.options[q.correctIndex] ?? q.options[0];
    const distractors = shuffleArray(q.options.filter((_, idx) => idx !== q.correctIndex));
    const newIndex = targetPool[k];
    const newOptions = distractors.slice(0, 3);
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

export function normalizeQuestion(q: Partial<Question>, idx: number, pref = 'Q'): Question {
  const validTypes: QuestionType[] = ['mcq', 'tf', 'short', 'order', 'match'];
  const type: QuestionType = validTypes.includes(q.type as QuestionType)
    ? (q.type as QuestionType)
    : 'mcq';

  let options = Array.isArray(q.options) ? q.options.map((x) => String(x || '').trim()) : [];
  if (type === 'tf') options = ['صح', 'خطأ'];
  if (type === 'mcq') {
    options = options.filter(Boolean);
    while (options.length < 4) options.push('خيار ' + (options.length + 1));
    options = options.slice(0, 4);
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

export function auditQuestionsQuality(questions: Question[], levelId?: LevelId): string[] {
  const warnings: string[] = [];
  questions.forEach((q, idx) => {
    const n = idx + 1;
    if (!q.text.trim()) warnings.push('السؤال ' + n + ': نصه فارغ.');
    if (META_PHILOSOPHY_RE.test(q.text)) {
      warnings.push('السؤال ' + n + ': يحتوي صياغة أكاديمية/فلسفية حول شكل النص — يُنصح باستبداله بسؤال مباشر في صلب الدرس.');
    }
    if (q.type === 'mcq') {
      const uniq = new Set(q.options.map((x) => x.trim().toLowerCase()));
      if (uniq.size < q.options.length) warnings.push('السؤال ' + n + ': يوجد خياران متطابقان.');
    }
    if (q.type === 'short' && !q.correctAnswer.trim() && q.acceptedAnswers.length === 0) {
      warnings.push('السؤال ' + n + ': سؤال إجابة قصيرة بدون إجابة نموذجية.');
    }
    if (q.type === 'match' && q.pairs.some((p) => !p.left.trim() || !p.right.trim())) {
      warnings.push('السؤال ' + n + ': يحتوي على زوج مطابقة ناقص.');
    }
    if (levelId === 'L1') {
      if (/(ليس|ليست|ما عدا|باستثناء|غير صحيح)/.test(q.text)) {
        warnings.push('السؤال ' + n + ' (براعم): يحتوي أسلوب نفي مركّب غير مناسب لعمر 5–8 سنوات.');
      }
      if (q.text.split(/\s+/).length > 16) {
        warnings.push(
          'السؤال ' +
            n +
            ' (براعم): طويل على طالب البراعم (' +
            q.text.split(/\s+/).length +
            ' كلمة).'
        );
      }
    }
  });
  return warnings;
}

function buildTypeDirective(qTypes: string): string {
  if (qTypes === 'mcq') return 'اختيار من متعدد (mcq) بـ 4 خيارات متقاربة وذكية فقط';
  if (qTypes === 'tf') return 'صح أو خطأ (tf) فقط (بصياغة واضحة ومباشرة)';
  if (qTypes === 'full') {
    return 'متنوع: اختيار من متعدد (mcq) + صح/خطأ (tf) + إجابة قصيرة (short مع acceptedAnswers)';
  }
  if (qTypes === 'interactive') {
    return 'تفاعلي شامل: mcq + tf + ترتيب خطوات (order بحقل items) + مطابقة (match بحقل pairs)';
  }
  return 'متنوع متوازن (mcq + tf)';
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
  '1) صياغة واضحة، طبيعية، ومباشرة يفهمها الطالب فوراً من أول قراءة — ممنوع تماماً التعقيد اللغوي أو الفلسفة أو التكلف الأكاديمي.\n' +
  '2) يُمنع منعاً باتاً وضع أسئلة عن شكل النص أو تنسيقه أو أرقام البنود (ممنوع عبارات مثل: "التحليل البنيوي"، "العنوان الرئيسي والسطر التعريفي بين قوسين"، "البنود 4 و5 و6"، "ترتيب القائمة"، "لو قام باحث بتحليل التخريج"، "إذا أراد معلم تصميم موقف تقويمي").\n' +
  '3) يجب أن يسأل كل سؤال عن **المعنى الحقيقي والفكرة العلمية/التربوية** في صلب الدرس نفسه، أو عن **موقف حياتي واقعي بسيط** يطبّق فكرة الدرس.\n' +
  '4) المشتتات (الخيارات الخاطئة) يجب أن تكون قصيرة، متقاربة الطول مع الإجابة الصحيحة، ومن **نفس مجال المادة الدراسية** — ممنوع وضع خيارات ساذجة أو خارج عالم المادة (مثل "الأزمات الاقتصادية العالمية" أو "التجارة الخارجية" في درس شرعي أو لغوي).\n' +
  '5) وزّع موضع الإجابة الصحيحة (correctIndex) بالتساوي وعشوائياً بين 0 و1 و2 و3 ولا تضعها دائماً في الموضع 0.';

export async function generateGroundedExam(params: GenerateExamParams): Promise<{
  suggestedTitle: string;
  suggestedSubject: string;
  levels?: Record<LevelId, Question[]>;
  questions?: Question[];
  model: string;
}> {
  const mediaParts: GeminiPart[] = params.files.map((f) => ({
    inline_data: { mime_type: f.mimeType, data: f.data }
  }));

  let extractedSource = '';
  if (mediaParts.length > 0 && params.isMultiLevel && !params.singleLevel) {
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
        onProgress: (m) => params.onProgress?.('قراءة كاملة للمرفق (دقة عالية) — ' + m)
      }
    );
    if (d.text && d.text.length > 60) extractedSource = d.text.trim();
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
    params.sourceText ? 'نص الدرس وتوجيهات المعلم:\n' + params.sourceText : '',
    appState.settings.teacherStyleNotes
      ? 'أسلوب المعلم المفضّل:\n' + appState.settings.teacherStyleNotes
      : ''
  ]
    .filter(Boolean)
    .join('\n\n');

  const schemaStr =
    'أرجع JSON صالحاً فقط بهذا المخطط الدقيق:\n' +
    '{"suggestedTitle":"","suggestedSubject":"","questions":[{"type":"mcq|tf|short|order|match","text":"","options":["أ","ب","ج","د"],"correctIndex":2,"correctAnswer":"","acceptedAnswers":[],"items":[],"pairs":[{"left":"","right":""}],"points":1,"bloom":"تذكر|فهم|تطبيق|تحليل","skill":"","explanation":"","sourceQuote":""}]}';

  const typeRule = buildTypeDirective(params.qTypes);
  const attachMedia = extractedSource ? [] : mediaParts;

  if (params.isMultiLevel) {
    const lvSpecs: Record<LevelId, string> = {
      L1: 'المستوى الأول — براعم (5–8 سنوات): أسئلة قصيرة جداً (أقل من 14 كلمة) مشكّلة بالحركات بالكامل، لغة بسيطة دافئة ومباشرة، خيارات قصيرة من كلمة إلى 3 كلمات، يُمنع النفي المركّب.',
      L2: 'المستوى الثاني — أشبال (9–11 سنة): أسئلة عربية فصيحة سلسة وواضحة تقيس الفهم السليم وتطبيق أفكار الدرس على أمثلة يومية قريبة من عالم الطالب.',
      L3: 'المستوى الثالث — فرسان (12+ سنة): أسئلة ناضجة ومباشرة تقيس الفهم العميق، المقارنة بين مفاهيم الدرس، وتطبيق الأحكام أو القواعد على مواقف واقعية من الحياة — بدون أي تفلسف لغوي أو أسئلة عن تنسيق النص.'
    };
    const targets: LevelId[] = params.singleLevel ? [params.singleLevel] : ['L1', 'L2', 'L3'];
    const resultLevels: Record<LevelId, Question[]> = { L1: [], L2: [], L3: [] };
    const previousQuestionsSummary: string[] = Array.isArray(params.existingOtherQuestions)
      ? params.existingOtherQuestions.slice(0, 24)
      : [];
    let suggestedTitle = params.title;
    let suggestedSubject = params.subject;
    let lastModel = '';

    for (let i = 0; i < targets.length; i++) {
      const lid = targets[i];
      const antiDup = previousQuestionsSummary.length
        ? '\nتجنّب تكرار هذه الأسئلة من المستويات السابقة (اطرح زاوية فهم أو مثالاً عملياً مختلفاً من صلب الدرس):\n- ' +
          previousQuestionsSummary.slice(-16).join('\n- ') +
          '\n'
        : '';
      const prompt =
        'أنت معلم خبير ومؤلف اختبارات مدرسية نموذجية.\n' +
        CLASSROOM_CHARTER +
        '\n' +
        groundingClause +
        '\n' +
        'صُغ ' +
        params.qCount +
        ' سؤالاً (' +
        typeRule +
        ') حصراً لـ ' +
        lvSpecs[lid] +
        '\n' +
        antiDup +
        '\n' +
        contextHeader +
        '\n\n' +
        schemaStr;

      const res = await callGeminiSmart([{ text: prompt }, ...attachMedia], {
        isJson: true,
        maxTokens: 16384,
        timeoutMs: 95000,
        onProgress: (m) =>
          params.onProgress?.('توليد ' + lid + ' (' + (i + 1) + '/' + targets.length + ') — ' + m)
      });
      lastModel = res.model;
      const rawParsed = safeParseAIJson<
        { suggestedTitle?: string; suggestedSubject?: string; questions?: Partial<Question>[] } | Partial<Question>[]
      >(res.text);
      const { suggestedTitle: st, suggestedSubject: ss, list } = extractQuestionsList(rawParsed);
      if (!list.length) {
        throw new Error('لم تُستخرج أسئلة صالحة لمستوى ' + lid);
      }
      if (!suggestedTitle && st) suggestedTitle = st;
      if (!suggestedSubject && ss) suggestedSubject = ss;
      const normalized = list.slice(0, params.qCount).map((q, k) => normalizeQuestion(q, k, lid));
      const qs = balanceAndShuffleMcqList(normalized);
      resultLevels[lid] = qs;
      qs.forEach((q) => previousQuestionsSummary.push(q.text.slice(0, 80)));
    }
    return { suggestedTitle, suggestedSubject, levels: resultLevels, model: lastModel };
  }

  const prompt =
    'أنت معلم خبير ومؤلف اختبارات مدرسية نموذجية.\n' +
    CLASSROOM_CHARTER +
    '\n' +
    groundingClause +
    '\n' +
    'صُغ ' +
    params.qCount +
    ' سؤالاً (' +
    typeRule +
    ') واضحة ومباشرة في صلب الدرس.\n\n' +
    contextHeader +
    '\n\n' +
    schemaStr;

  const res = await callGeminiSmart([{ text: prompt }, ...attachMedia], {
    isJson: true,
    maxTokens: 16384,
    timeoutMs: 95000,
    onProgress: params.onProgress
  });
  const rawParsed = safeParseAIJson<
    { suggestedTitle?: string; suggestedSubject?: string; questions?: Partial<Question>[] } | Partial<Question>[]
  >(res.text);
  const { suggestedTitle: st, suggestedSubject: ss, list } = extractQuestionsList(rawParsed);
  if (!list.length) {
    throw new Error('لم تُستخرج أسئلة صالحة من الرد.');
  }
  const normalized = list.slice(0, params.qCount).map((q, k) => normalizeQuestion(q, k, 'S'));
  return {
    suggestedTitle: params.title || st || '',
    suggestedSubject: params.subject || ss || '',
    questions: balanceAndShuffleMcqList(normalized),
    model: res.model
  };
}

export async function transformSingleQuestion(
  q: Question,
  mode: 'diacritize' | 'deeper' | 'simpler' | 'replace',
  lessonCtx: string
): Promise<Question> {
  const instructions: Record<typeof mode, string> = {
    diacritize: 'أضف التشكيل العربي الصحيح الكامل للسؤال وخياراته بدقة دون تغيير المعنى.',
    deeper: 'أعد صياغة هذا السؤال بموقف عملي واقعي أو مقارنة ذكية في صلب الدرس، بلغة واضحة وسلسة بدون فلسفة أو تعقيد.',
    simpler: 'بسّط هذا السؤال ليناسب الطلاب الأصغر سناً مع تشكيل كامل واضح وجمل قصيرة جداً.',
    replace: 'استبدل هذا السؤال بسؤال جديد واضح ومباشر تماماً في صلب نفس الدرس وبمشتتات ذكية من نفس المجال.'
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
  const updated = normalizeQuestion(parsed, 0, q.id.split('_')[0] || 'Q');
  return mode === 'diacritize' ? updated : balanceAndShuffleMcqList([updated])[0];
}

export async function extractLessonConceptMap(
  title: string,
  sourceText: string,
  files: UploadedFile[]
): Promise<string[]> {
  const mediaParts: GeminiPart[] = files.map((f) => ({
    inline_data: { mime_type: f.mimeType, data: f.data }
  }));
  const pr =
    'استخرج أهم 5 إلى 8 مفاهيم أو محاور علمية أساسية من صلب هذا الدرس فقط ليبني عليها المعلم الاختبار.\n' +
    (title ? 'العنوان: ' + title + '\n' : '') +
    (sourceText ? 'النص:\n' + sourceText : '') +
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
