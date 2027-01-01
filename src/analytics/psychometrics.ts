import { normAr } from '../core/state';
import type { StudentResult } from '../core/types';

export interface ItemPsychometric {
  text: string;
  attempts: number;
  difficultyP: number;       // 0..1 (higher = easier)
  discriminationD: number;   // -1..+1 (top 27% - bottom 27%)
  avgTimeSec: number;
  topWrongAnswer: string;
  verdict: 'ممتاز' | 'مقبول' | 'مضلل / يحتاج مراجعة';
}

export interface CollusionAlert {
  studentA: string;
  studentB: string;
  sharedErrors: number;
  timeDiffSec: number;
}

export interface AtRiskStudent {
  studentName: string;
  latestPct: number;
  prevPct: number;
  drop: number;
}

export function computePsychometrics(results: StudentResult[]): ItemPsychometric[] {
  if (!results.length) return [];
  const sorted = results.slice().sort((a, b) => b.percentage - a.percentage);
  const k = Math.max(1, Math.round(sorted.length * 0.27));
  const topIds = new Set(sorted.slice(0, k).map((r) => r.submissionId));
  const botIds = new Set(sorted.slice(-k).map((r) => r.submissionId));

  const map: Record<string, {
    text: string; tot: number; ok: number; topOk: number; topTot: number; botOk: number; botTot: number;
    timeSum: number; timeCnt: number; wrongCounts: Record<string, number>;
  }> = {};

  results.forEach((r) => {
    const isTop = topIds.has(r.submissionId), isBot = botIds.has(r.submissionId);
    (r.review || []).forEach((it) => {
      const key = String(it.text || '').trim();
      if (!key) return;
      if (!map[key]) map[key] = { text: key, tot: 0, ok: 0, topOk: 0, topTot: 0, botOk: 0, botTot: 0, timeSum: 0, timeCnt: 0, wrongCounts: {} };
      const m = map[key];
      m.tot++; if (it.isCorrect) m.ok++;
      if (isTop) { m.topTot++; if (it.isCorrect) m.topOk++; }
      if (isBot) { m.botTot++; if (it.isCorrect) m.botOk++; }
      if (it.timeSec && it.timeSec > 0) { m.timeSum += it.timeSec; m.timeCnt++; }
      if (!it.isCorrect && it.studentAnswer && it.studentAnswer !== 'لم يُجب') {
        m.wrongCounts[it.studentAnswer] = (m.wrongCounts[it.studentAnswer] || 0) + 1;
      }
    });
  });

  return Object.values(map).map((m) => {
    const p = m.tot ? Number((m.ok / m.tot).toFixed(2)) : 0;
    const pTop = m.topTot ? m.topOk / m.topTot : p;
    const pBot = m.botTot ? m.botOk / m.botTot : p;
    const d = Number((pTop - pBot).toFixed(2));
    const topWrong = Object.entries(m.wrongCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';
    const verdict: ItemPsychometric['verdict'] = d < 0.05 && p < 0.85 ? 'مضلل / يحتاج مراجعة' : (d >= 0.25 ? 'ممتاز' : 'مقبول');
    return {
      text: m.text, attempts: m.tot, difficultyP: p, discriminationD: d,
      avgTimeSec: m.timeCnt ? Math.round(m.timeSum / m.timeCnt) : 0,
      topWrongAnswer: topWrong, verdict
    };
  }).sort((a, b) => a.difficultyP - b.difficultyP);
}

export function detectCollusionPairs(results: StudentResult[]): CollusionAlert[] {
  const alerts: CollusionAlert[] = [];
  for (let i = 0; i < results.length; i++) {
    for (let j = i + 1; j < results.length; j++) {
      const a = results[i], b = results[j];
      if (a.examId !== b.examId) continue;
      const errA = new Map<string, string>();
      (a.review || []).forEach((it) => { if (!it.isCorrect && it.studentAnswer) errA.set(it.text, it.studentAnswer); });
      let shared = 0;
      (b.review || []).forEach((it) => { if (!it.isCorrect && errA.get(it.text) === it.studentAnswer) shared++; });
      const tA = Date.parse(a.submittedAt || ''), tB = Date.parse(b.submittedAt || '');
      const diff = (!isNaN(tA) && !isNaN(tB)) ? Math.abs(Math.round((tA - tB) / 1000)) : 9999;
      if (shared >= 3 && diff <= 120) {
        alerts.push({ studentA: a.studentName, studentB: b.studentName, sharedErrors: shared, timeDiffSec: diff });
      }
    }
  }
  return alerts;
}

export function detectAtRiskStudents(results: StudentResult[]): AtRiskStudent[] {
  const byStudent: Record<string, StudentResult[]> = {};
  results.forEach((r) => {
    const k = normAr(r.studentName);
    if (!k) return;
    if (!byStudent[k]) byStudent[k] = [];
    byStudent[k].push(r);
  });
  const out: AtRiskStudent[] = [];
  Object.values(byStudent).forEach((arr) => {
    if (arr.length < 2) return;
    const latest = arr[0], prev = arr[1];
    const drop = prev.percentage - latest.percentage;
    if (drop >= 15 || (latest.percentage < 60 && prev.percentage < 60)) {
      out.push({ studentName: latest.studentName, latestPct: latest.percentage, prevPct: prev.percentage, drop });
    }
  });
  return out.sort((a, b) => b.drop - a.drop);
}


export interface SkillsHeatmapData {
  skills: string[];
  rows: Array<{ studentName: string; scores: Array<number | null> }>;
}

export function describePsychometricForTeacher(item: ItemPsychometric): string {
  if (item.verdict === 'مضلل / يحتاج مراجعة') {
    return 'سؤال يحتاج مراجعة: أخطأ فيه حتى الطلاب المتفوقون (تحقق من صياغته أو مفتاح إجابته).';
  }
  if (item.difficultyP < 0.45) {
    return 'مفهوم صعب على الصف: يحتاج إعادة شرح جماعي مع مثال تطبيقي.';
  }
  if (item.difficultyP > 0.92) {
    return 'سؤال سهل جداً أتقنه الجميع — ممتاز للتحفيز والتهيئة.';
  }
  return 'سؤال متوازن يميّز بدقة بين مستويات الفهم في الصف.';
}

export function buildSkillsHeatmap(results: StudentResult[], maxStudents = 10, maxSkills = 6): SkillsHeatmapData {
  const skillSet: string[] = [];
  results.forEach((r) => (r.review || []).forEach((it) => {
    const sk = String(it.skill || it.text || '').trim().slice(0, 22);
    if (sk && !skillSet.includes(sk) && skillSet.length < maxSkills) skillSet.push(sk);
  }));
  const skills = skillSet.slice(0, maxSkills);
  const bySt: Record<string, { name: string; map: Record<string, { ok: number; tot: number }> }> = {};

  results.forEach((r) => {
    const k = normAr(r.studentName);
    if (!k) return;
    if (!bySt[k]) bySt[k] = { name: r.studentName, map: {} };
    (r.review || []).forEach((it) => {
      const sk = String(it.skill || it.text || '').trim().slice(0, 22);
      if (!skills.includes(sk)) return;
      if (!bySt[k].map[sk]) bySt[k].map[sk] = { ok: 0, tot: 0 };
      bySt[k].map[sk].tot++;
      if (it.isCorrect) bySt[k].map[sk].ok++;
    });
  });

  const rows = Object.values(bySt).slice(0, maxStudents).map((st) => ({
    studentName: st.name,
    scores: skills.map((sk) => {
      const cell = st.map[sk];
      return cell && cell.tot > 0 ? Math.round((cell.ok / cell.tot) * 100) : null;
    })
  }));
  return { skills, rows };
}

export interface TestReliabilityStats {
  count: number;
  mean: number;
  median: number;
  stdDev: number;
  minPct: number;
  maxPct: number;
  iqr: number;
  kr20: number | null;
  verdictAr: string;
}

export function computeTestReliabilityStats(results: StudentResult[]): TestReliabilityStats {
  const pcts = (results || [])
    .map((r) => Math.max(0, Math.min(100, Number(r.percentage) || 0)))
    .sort((a, b) => a - b);
  const n = pcts.length;
  if (!n) {
    return { count: 0, mean: 0, median: 0, stdDev: 0, minPct: 0, maxPct: 0, iqr: 0, kr20: null, verdictAr: 'بانتظار بيانات' };
  }
  const mean = pcts.reduce((s, v) => s + v, 0) / n;
  const mid = Math.floor(n / 2);
  const median = n % 2 === 1 ? pcts[mid] : (pcts[mid - 1] + pcts[mid]) / 2;
  const q1 = pcts[Math.floor(n * 0.25)];
  const q3 = pcts[Math.min(n - 1, Math.floor(n * 0.75))];
  const variance = pcts.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / n;
  const stdDev = Math.sqrt(variance);

  // Kuder-Richardson 20 (KR-20) from dichotomously scored review items when >= 3 students & >= 3 shared questions
  let kr20: number | null = null;
  const withRev = (results || []).filter((r) => Array.isArray(r.review) && r.review.length >= 3);
  if (withRev.length >= 3) {
    const qMap = new Map<string, { ok: number; tot: number }>();
    withRev.forEach((r) => {
      (r.review || []).forEach((it) => {
        const k = normAr(it.text || '');
        if (!k) return;
        const cur = qMap.get(k) || { ok: 0, tot: 0 };
        cur.tot++;
        if (it.isCorrect) cur.ok++;
        qMap.set(k, cur);
      });
    });
    const sharedQs = Array.from(qMap.values()).filter((q) => q.tot >= 3);
    const kCount = sharedQs.length;
    if (kCount >= 3) {
      const sumPq = sharedQs.reduce((s, q) => {
        const p = q.ok / q.tot;
        return s + p * (1 - p);
      }, 0);
      const rawScores = withRev.map((r) => (r.review || []).filter((it) => it.isCorrect).length);
      const rawMean = rawScores.reduce((s, v) => s + v, 0) / rawScores.length;
      const rawVar = rawScores.reduce((s, v) => s + Math.pow(v - rawMean, 2), 0) / rawScores.length;
      if (rawVar > 0.01) {
        const rawKr = (kCount / (kCount - 1)) * (1 - sumPq / rawVar);
        kr20 = Math.round(Math.max(-1, Math.min(1, rawKr)) * 100) / 100;
      }
    }
  }

  const verdictAr =
    kr20 !== null
      ? (kr20 >= 0.75 ? 'ثبات قياسي عالٍ ✓' : (kr20 >= 0.55 ? 'ثبات جيد ومقبول' : 'يُنصح بتنويع صعوبة الأسئلة'))
      : (stdDev <= 12 ? 'تجانس صفّي عالٍ ✓' : (stdDev <= 22 ? 'توزيع طبيعي متوازن' : 'تفاوت واسع بين المستويات'));

  return {
    count: n,
    mean: Math.round(mean),
    median: Math.round(median),
    stdDev: Math.round(stdDev * 10) / 10,
    minPct: Math.round(pcts[0]),
    maxPct: Math.round(pcts[n - 1]),
    iqr: Math.round(q3 - q1),
    kr20,
    verdictAr
  };
}

export interface StudentStabilityIndex {
  examCount: number;
  stdDev: number;
  stabilityPct: number;
  labelAr: string;
  tone: 'ok' | 'warn' | 'bad';
}

export function computeStudentStabilityIndex(studentName: string, results: StudentResult[]): StudentStabilityIndex {
  const key = normAr(studentName);
  const pcts = (results || [])
    .filter((r) => normAr(r.studentName) === key)
    .map((r) => Math.max(0, Math.min(100, Number(r.percentage) || 0)));
  const n = pcts.length;
  if (n < 2) {
    return { examCount: n, stdDev: 0, stabilityPct: 100, labelAr: 'اختبار واحد (بانتظار التراكم)', tone: 'ok' };
  }
  const mean = pcts.reduce((s, v) => s + v, 0) / n;
  const sd = Math.sqrt(pcts.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / n);
  const stabilityPct = Math.max(0, Math.min(100, Math.round(100 - sd * 2.2)));
  const latest = pcts[0];
  const oldest = pcts[n - 1];
  if (sd <= 8 && mean >= 80) return { examCount: n, stdDev: Math.round(sd * 10) / 10, stabilityPct, labelAr: 'ثابت متمكّن ✓', tone: 'ok' };
  if (latest - oldest >= 10) return { examCount: n, stdDev: Math.round(sd * 10) / 10, stabilityPct, labelAr: 'متصاعد بثبات ↗', tone: 'ok' };
  if (sd <= 14) return { examCount: n, stdDev: Math.round(sd * 10) / 10, stabilityPct, labelAr: 'مستقر الأداء', tone: 'ok' };
  return { examCount: n, stdDev: Math.round(sd * 10) / 10, stabilityPct, labelAr: 'متذبذب يحتاج استقراراً', tone: 'warn' };
}

export interface TimeAccuracyQuadrants {
  totalWithTime: number;
  medianTimeSec: number;
  fastHigh: number;
  steadyHigh: number;
  rushedLow: number;
  slowLow: number;
  rushedNames: string[];
  summaryAr: string;
}

export function computeTimeAccuracyQuadrants(
  results: StudentResult[],
  passMark = 60
): TimeAccuracyQuadrants {
  const valid = (results || []).filter((r) => (Number(r.timeSpentSec) || 0) > 0);
  const n = valid.length;
  if (!n) {
    return {
      totalWithTime: 0, medianTimeSec: 0, fastHigh: 0, steadyHigh: 0, rushedLow: 0, slowLow: 0,
      rushedNames: [], summaryAr: 'ستظهر مصفوفة السرعة والدقة فور توفر أزمنة الإجابة.'
    };
  }
  const times = valid.map((r) => Number(r.timeSpentSec) || 0).sort((a, b) => a - b);
  const mid = Math.floor(n / 2);
  const medianTimeSec = Math.round(n % 2 === 1 ? times[mid] : (times[mid - 1] + times[mid]) / 2);
  const highCut = Math.max(passMark, 75);

  let fastHigh = 0, steadyHigh = 0, rushedLow = 0, slowLow = 0;
  const rushedNames: string[] = [];

  valid.forEach((r) => {
    const t = Number(r.timeSpentSec) || 0;
    const p = Number(r.percentage) || 0;
    const isFast = t <= medianTimeSec;
    const isHigh = p >= highCut;
    if (isFast && isHigh) fastHigh++;
    else if (!isFast && isHigh) steadyHigh++;
    else if (isFast && !isHigh) {
      rushedLow++;
      if (rushedNames.length < 4 && r.studentName) rushedNames.push(r.studentName);
    } else {
      slowLow++;
    }
  });

  const summaryAr = rushedLow > 0
    ? ('تنبيه تسرّع: ' + rushedLow + ' ورقة أُنهيت سريعاً بدرجة دون ' + highCut + '% — يُنصح بتذكير الطلاب بالتأنّي والمراجعة.')
    : ('توازن ممتاز بين السرعة والدقة (' + (fastHigh + steadyHigh) + ' ورقة متقنة من ' + n + ').');

  return { totalWithTime: n, medianTimeSec, fastHigh, steadyHigh, rushedLow, slowLow, rushedNames, summaryAr };
}
