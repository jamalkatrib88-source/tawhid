import { normAr } from '../core/architecture';
import type { ExamRecord, StudentResult } from '../core/types';

export interface ScoreTierDistribution {
  total: number;
  excellent: number;
  proficient: number;
  needsSupport: number;
  excellentPct: number;
  proficientPct: number;
  needsSupportPct: number;
  trendDelta: number;
}

export interface LocalClassInsight {
  id: string;
  tone: 'ok' | 'warn' | 'info';
  title: string;
  reason: string;
  actionLabel: string;
  actionType: 'student' | 'exam' | 'filter_low' | 'podium' | 'create';
  payload?: string;
}

export interface NaturalQueryAnswer {
  intent: 'top' | 'low' | 'flagged' | 'latest' | 'stats';
  headline: string;
  explanation: string;
  matches: StudentResult[];
}

function normArQuery(s: string): string {
  return normAr(s);
}

export function computeScoreTierDistribution(
  results: StudentResult[],
  passMark = 60
): ScoreTierDistribution {
  const list = Array.isArray(results) ? results : [];
  const total = list.length;
  if (!total) {
    return {
      total: 0,
      excellent: 0,
      proficient: 0,
      needsSupport: 0,
      excellentPct: 0,
      proficientPct: 0,
      needsSupportPct: 0,
      trendDelta: 0
    };
  }

  let excellent = 0;
  let proficient = 0;
  let needsSupport = 0;
  list.forEach((r) => {
    const p = Number(r?.percentage) || 0;
    if (p >= 85) excellent++;
    else if (p >= passMark) proficient++;
    else needsSupport++;
  });

  let trendDelta = 0;
  if (total >= 4) {
    const half = Math.floor(total / 2);
    const recentAvg = list.slice(0, half).reduce((s, r) => s + (Number(r.percentage) || 0), 0) / half;
    const olderSlice = list.slice(half);
    const olderAvg = olderSlice.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / olderSlice.length;
    trendDelta = Math.round(recentAvg - olderAvg);
  }

  return {
    total,
    excellent,
    proficient,
    needsSupport,
    excellentPct: Math.round((excellent / total) * 100),
    proficientPct: Math.round((proficient / total) * 100),
    needsSupportPct: Math.max(0, 100 - Math.round((excellent / total) * 100) - Math.round((proficient / total) * 100)),
    trendDelta
  };
}

export function generateLocalClassInsights(
  exams: ExamRecord[],
  results: StudentResult[],
  passMark = 60
): LocalClassInsight[] {
  const list = Array.isArray(results) ? results : [];
  if (!list.length) {
    return [
      {
        id: 'empty_start',
        tone: 'info',
        title: 'لوحة الذكاء التحليلي جاهزة للعمل',
        reason: 'فور وصول أول نتائج طلابك، سترصد المنظومة تلقائياً أكبر تحسّن فردي، وأصعب اختبار، والطلاب المحتاجين لمتابعة.',
        actionLabel: 'إنشاء اختبار جديد',
        actionType: 'create'
      }
    ];
  }

  const out: LocalClassInsight[] = [];

  // 1. Biggest Positive Improver (transparent local computation)
  const byStudent = new Map<string, StudentResult[]>();
  list.forEach((r) => {
    const nm = String(r.studentName || '').trim();
    if (!nm) return;
    const arr = byStudent.get(nm) || [];
    arr.push(r);
    byStudent.set(nm, arr);
  });
  let bestImpName = '';
  let bestImpDelta = 0;
  let bestImpRange = '';
  byStudent.forEach((arr, nm) => {
    if (arr.length < 2) return;
    const oldest = Number(arr[arr.length - 1].percentage) || 0;
    const latest = Number(arr[0].percentage) || 0;
    const diff = latest - oldest;
    if (diff > bestImpDelta) {
      bestImpDelta = diff;
      bestImpName = nm;
      bestImpRange = oldest + '% ← ' + latest + '%';
    }
  });
  if (bestImpName && bestImpDelta >= 8) {
    out.push({
      id: 'top_improver',
      tone: 'ok',
      title: 'أكبر قفزة تحسّن: ' + bestImpName + ' (+' + bestImpDelta + '%)',
      reason: 'السبب: ارتفع أداؤه من ' + bestImpRange + ' عبر محاولاته المسجّلة — يستحق شهادة تشجيع وتحسّن.',
      actionLabel: 'فتح ملف الطالب',
      actionType: 'student',
      payload: bestImpName
    });
  }

  // 2. Hardest Exam Detection (lowest mean among exams with >= 2 submissions)
  const byExam = new Map<string, { title: string; sum: number; cnt: number }>();
  list.forEach((r) => {
    const id = String(r.examId || '');
    if (!id) return;
    const cur = byExam.get(id) || { title: r.examTitle || id, sum: 0, cnt: 0 };
    cur.sum += Number(r.percentage) || 0;
    cur.cnt++;
    byExam.set(id, cur);
  });
  let hardestId = '';
  let hardestTitle = '';
  let hardestAvg = 101;
  let hardestCnt = 0;
  byExam.forEach((v, id) => {
    if (v.cnt < 2) return;
    const avg = Math.round(v.sum / v.cnt);
    if (avg < hardestAvg) {
      hardestAvg = avg;
      hardestId = id;
      hardestTitle = v.title;
      hardestCnt = v.cnt;
    }
  });
  if (hardestId && hardestAvg < 78) {
    out.push({
      id: 'hardest_exam',
      tone: 'warn',
      title: 'أصعب اختبار يحتاج مراجعة: ' + hardestTitle,
      reason: 'السبب: متوسطه ' + hardestAvg + '% فقط عبر ' + hardestCnt + ' ورقة — يُنصح بتحويل أخطائه لبطاقة مراجعة.',
      actionLabel: 'مراجعة نتائجه',
      actionType: 'exam',
      payload: hardestId
    });
  }

  // 3. Support Queue or Excellence Celebration
  const dist = computeScoreTierDistribution(list, passMark);
  if (dist.needsSupport > 0) {
    out.push({
      id: 'needs_support',
      tone: 'warn',
      title: dist.needsSupport + ' ورقة دون درجة النجاح (' + passMark + '%)',
      reason: 'السبب: تمثل ' + dist.needsSupportPct + '% من مجموع الأوراق المسجّلة وتستحق رسالة تشجيع هادئة.',
      actionLabel: 'تصفية للمتابعة',
      actionType: 'filter_low'
    });
  } else if (dist.excellent > 0) {
    out.push({
      id: 'high_excellence',
      tone: 'ok',
      title: 'تألّق صفي: ' + dist.excellent + ' ورقة بامتياز 85%+',
      reason: 'السبب: ' + dist.excellentPct + '% من النتائج في فئة الامتياز (' + exams.length + ' اختبار منشور).',
      actionLabel: 'منصة الشرف',
      actionType: 'podium'
    });
  }

  return out.slice(0, 3);
}

export function interpretNaturalArabicQuery(
  rawQuery: string,
  exams: ExamRecord[],
  results: StudentResult[],
  passMark = 60
): NaturalQueryAnswer | null {
  const q = normArQuery(rawQuery);
  if (q.length < 2) return null;

  const numMatch = q.match(/(\d{1,3})/);
  const numVal = numMatch ? Math.max(0, Math.min(100, parseInt(numMatch[1], 10))) : null;

  // Intent 1: Top / Excellent / Above N%
  if (/(متفوق|الاوايل|اوايل|ممتاز|اعلي|فوق|اكثر من)/.test(q)) {
    const threshold = numVal !== null ? numVal : 85;
    const matches = results
      .filter((r) => (Number(r.percentage) || 0) >= threshold)
      .sort((a, b) => (Number(b.percentage) || 0) - (Number(a.percentage) || 0))
      .slice(0, 8);
    return {
      intent: 'top',
      headline: 'المتفوقون بنسبة ' + threshold + '% فأعلى (' + matches.length + ' نتيجة)',
      explanation: 'تحليل محلي فوري من ' + results.length + ' ورقة مخزّنة على جهازك.',
      matches
    };
  }

  // Intent 2: Struggling / Below pass / Under N%
  if (/(ضعاف|ضعيف|راسب|متابعه|متدني|تحت|اقل من|دون)/.test(q)) {
    const threshold = numVal !== null ? numVal : passMark;
    const matches = results
      .filter((r) => (Number(r.percentage) || 0) < threshold)
      .sort((a, b) => (Number(a.percentage) || 0) - (Number(b.percentage) || 0))
      .slice(0, 8);
    return {
      intent: 'low',
      headline: 'أوراق دون ' + threshold + '% تحتاج متابعة (' + matches.length + ' نتيجة)',
      explanation: 'تحليل محلي فوري مرتّب من الأقل نسبة للأعلى لتسريع الدعم التربوي.',
      matches
    };
  }

  // Intent 3: Integrity Flags / Violations
  if (/(مخالف|خروج|غش|تنبيه|نزاهه)/.test(q)) {
    const matches = results
      .filter((r) => (Number(r.violations) || 0) > 0)
      .sort((a, b) => (Number(b.violations) || 0) - (Number(a.violations) || 0))
      .slice(0, 8);
    return {
      intent: 'flagged',
      headline: 'الأوراق التي سُجّل فيها خروج أو تنبيه (' + matches.length + ' ورقة)',
      explanation: 'تحليل محلي فوري لحالات النزاهة دون إرسال أي بيانات للخارج.',
      matches
    };
  }

  // Intent 4: Latest Submissions
  if (/(احدث|جديد|اليوم|اخير)/.test(q)) {
    const matches = results.slice(0, 6);
    return {
      intent: 'latest',
      headline: 'أحدث الأوراق الواصلة (' + matches.length + ')',
      explanation: 'عرض فوري لآخر التسليمات المحفوظة محلياً.',
      matches
    };
  }

  // Intent 5: Live Class Stats Summary
  if (/(ملخص|احصا|معدل|متوسط|اداء|تقرير)/.test(q)) {
    const dist = computeScoreTierDistribution(results, passMark);
    const avg = results.length
      ? Math.round(results.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / results.length)
      : 0;
    return {
      intent: 'stats',
      headline: 'ملخص الأداء المحلي: المتوسط ' + avg + '% عبر ' + results.length + ' ورقة (' + exams.length + ' اختبار)',
      explanation: 'امتياز 85%+: ' + dist.excellent + ' • متقن: ' + dist.proficient + ' • متابعة: ' + dist.needsSupport + (dist.trendDelta ? ' • الاتجاه: ' + (dist.trendDelta > 0 ? '+' : '') + dist.trendDelta + '%' : ''),
      matches: results.slice(0, 4)
    };
  }

  return null;
}

export interface ExamCoverageRow {
  typeKey: string;
  typeLabel: string;
  remember: number;
  understand: number;
  apply: number;
  higher: number;
  total: number;
  points: number;
}

export interface ExamCoverageMatrix {
  rows: ExamCoverageRow[];
  totalQuestions: number;
  totalPoints: number;
  balanceScore: number;
  adviceAr: string;
}

export function computeExamCoverageMatrix(
  questions: Array<{ type?: string; bloom?: string; points?: number }>
): ExamCoverageMatrix {
  const typeMeta: Array<[string, string]> = [
    ['mcq', 'اختيار من متعدد'],
    ['tf', 'صح أو خطأ'],
    ['short', 'إجابة قصيرة'],
    ['order', 'ترتيب تسلسلي'],
    ['match', 'مطابقة أزواج']
  ];
  const map = new Map<string, ExamCoverageRow>();
  typeMeta.forEach(([k, lbl]) => {
    map.set(k, { typeKey: k, typeLabel: lbl, remember: 0, understand: 0, apply: 0, higher: 0, total: 0, points: 0 });
  });

  let cRem = 0, cUnd = 0, cApp = 0, cHi = 0, totalPoints = 0;
  (questions || []).forEach((q) => {
    const tk = String(q.type || 'mcq');
    const row = map.get(tk) || map.get('mcq')!;
    const pts = Math.max(1, Number(q.points) || 1);
    const b = String(q.bloom || '');
    if (/تحليل|تقويم|ابتكار|تركيب|عليا/.test(b)) { row.higher++; cHi++; }
    else if (/تطبيق/.test(b)) { row.apply++; cApp++; }
    else if (/فهم|استيعاب/.test(b)) { row.understand++; cUnd++; }
    else { row.remember++; cRem++; }
    row.total++;
    row.points += pts;
    totalPoints += pts;
  });

  const rows = Array.from(map.values()).filter((r) => r.total > 0);
  const n = (questions || []).length;
  const activeBuckets = [cRem, cUnd, cApp, cHi].filter((c) => c > 0).length;
  const remPct = n ? Math.round((cRem / n) * 100) : 0;
  const diversityBonus = Math.min(40, rows.length * 15);
  const cognitiveBonus = Math.min(60, activeBuckets * 18 + (remPct <= 60 ? 12 : 0));
  const balanceScore = n ? Math.max(25, Math.min(100, diversityBonus + cognitiveBonus)) : 0;
  const adviceAr =
    n === 0 ? 'أضف أسئلة لحساب مصفوفة التغطية.'
    : remPct >= 70 && n >= 4 ? 'الاختبار يميل للحفظ (' + remPct + '% تذكّر) — اضغط «تعميق سؤالَين للفهم» لتحسين التوازن.'
    : rows.length === 1 && n >= 6 ? 'جميع الأسئلة من نمط واحد — تنويع نمط ثانٍ يرفع دقة القياس.'
    : 'توزيع متوازن بين أنماط الأسئلة ومستويات بلوم (' + balanceScore + '%).';

  return { rows, totalQuestions: n, totalPoints, balanceScore, adviceAr };
}

export interface MasteryStreakStudent {
  studentName: string;
  streakCount: number;
  avgPct: number;
  latestPct: number;
  levelId: string;
}

export function detectMasteryStreakStudents(
  results: StudentResult[],
  thresholdPct = 90
): MasteryStreakStudent[] {
  const byNorm = new Map<string, StudentResult[]>();
  (results || []).forEach((r) => {
    const k = normAr(r.studentName);
    if (!k) return;
    const arr = byNorm.get(k) || [];
    arr.push(r);
    byNorm.set(k, arr);
  });

  const out: MasteryStreakStudent[] = [];
  byNorm.forEach((list) => {
    if (list.length < 2) return;
    // list is newest-first; count consecutive exams from latest >= thresholdPct
    let streak = 0;
    for (let i = 0; i < list.length; i++) {
      if ((Number(list[i].percentage) || 0) >= thresholdPct) streak++;
      else break;
    }
    if (streak >= 2) {
      const avg = Math.round(list.reduce((s, x) => s + (Number(x.percentage) || 0), 0) / list.length);
      out.push({
        studentName: list[0].studentName,
        streakCount: streak,
        avgPct: avg,
        latestPct: Math.round(Number(list[0].percentage) || 0),
        levelId: list[0].levelId || 'L2'
      });
    }
  });

  return out.sort((a, b) => (b.streakCount - a.streakCount) || (b.avgPct - a.avgPct));
}

export interface SimilarDraftPair {
  idxA: number;
  idxB: number;
  similarityPct: number;
  snippetA: string;
}

function arabicWordSet(raw: string): Set<string> {
  const words = normAr(raw).split(/\s+/).filter((w) => w.length >= 2);
  const out = new Set<string>();
  for (let i = 0; i < words.length; i++) {
    out.add(words[i]);
    if (i + 1 < words.length) out.add(words[i] + '_' + words[i + 1]);
  }
  return out;
}

export function findSimilarDraftQuestions(
  questions: Array<{ text?: string }>,
  minSimilarity = 0.72
): SimilarDraftPair[] {
  const sets = (questions || []).map((q) => arabicWordSet(String(q.text || '')));
  const pairs: SimilarDraftPair[] = [];
  for (let i = 0; i < sets.length; i++) {
    if (sets[i].size < 3) continue;
    for (let j = i + 1; j < sets.length; j++) {
      if (sets[j].size < 3) continue;
      let inter = 0;
      sets[i].forEach((tok) => { if (sets[j].has(tok)) inter++; });
      const union = sets[i].size + sets[j].size - inter;
      const sim = union > 0 ? inter / union : 0;
      if (sim >= minSimilarity) {
        pairs.push({
          idxA: i,
          idxB: j,
          similarityPct: Math.round(sim * 100),
          snippetA: String(questions[i].text || '').slice(0, 44)
        });
      }
    }
  }
  return pairs;
}

export interface TargetScoreSimulation {
  currentAvg: number;
  examCount: number;
  targetPct: number;
  targetLabel: string;
  requiredNextPct: number;
  achievableInOne: boolean;
  summaryAr: string;
}

export function computeRequiredNextExamScore(
  currentPcts: number[],
  passMark = 60
): TargetScoreSimulation {
  const clean = (currentPcts || []).map((v) => Math.max(0, Math.min(100, Number(v) || 0)));
  const n = clean.length;
  if (!n) {
    return {
      currentAvg: 0, examCount: 0, targetPct: 85, targetLabel: 'الامتياز (85%)',
      requiredNextPct: 85, achievableInOne: true,
      summaryAr: 'بانتظار أول اختبار لتحديد الهدف القادم.'
    };
  }
  const sum = clean.reduce((s, v) => s + v, 0);
  const avg = Math.round(sum / n);
  const targetPct = avg < passMark ? passMark : (avg < 85 ? 85 : (avg < 90 ? 90 : (avg < 95 ? 95 : 100)));
  const targetLabel =
    targetPct === passMark ? ('النجاح (' + passMark + '%)')
    : targetPct === 85 ? 'الامتياز (85%)'
    : targetPct === 90 ? 'التميّز (90%)'
    : targetPct === 95 ? 'النخبة (95%)'
    : 'العلامة الكاملة (100%)';

  const rawNeed = Math.ceil(targetPct * (n + 1) - sum);
  const requiredNextPct = Math.max(0, rawNeed);
  const achievableInOne = requiredNextPct <= 100;
  const summaryAr =
    avg >= 95
      ? ('في القمة (<bdi dir="ltr">' + avg + '%</bdi>) — المحافظة على <bdi dir="ltr">95%+</bdi> تُبقيه في الصدارة.')
      : achievableInOne
        ? ('لبلوغ ' + targetLabel + ' يحتاج <bdi dir="ltr">' + requiredNextPct + '%</bdi> في الاختبار القادم.')
        : ('لبلوغ ' + targetLabel + ' يحتاج <bdi dir="ltr">95%+</bdi> في الاختبارَين القادمين تدريجياً.');

  return { currentAvg: avg, examCount: n, targetPct, targetLabel, requiredNextPct, achievableInOne, summaryAr };
}
