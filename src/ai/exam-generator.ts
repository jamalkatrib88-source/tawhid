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
    points: Math
