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
