import { LESSONS } from '../../data/course';
// src/components/progress/progressStore.ts
// 用 localStorage 记录学习进度：已完成课程、测验成绩、连续天数。
// 无后端也能让仪表盘/进度/成就“活”起来；将来接后端可替换实现。
export interface Progress {
  completed: Record<string, number>;   // lessonId -> 完成时间戳
  quiz: Record<string, { score: number; total: number; at: number }>;
  lastActiveDay: string;               // YYYY-MM-DD
  streak: number;
  bestStreak: number;
  xp: number;
}

const KEY = 'aia.progress.v1';
const empty: Progress = { completed: {}, quiz: {}, lastActiveDay: '', streak: 0, bestStreak: 0, xp: 0 };

// Use calendar days in the learner's time zone, including DST transitions.
export function localDay(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
}
function yesterday() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return localDay(d);
}

export function load(): Progress {
  if (typeof window === 'undefined') return empty;
  try {
    const p: Progress = {...empty, ...JSON.parse(localStorage.getItem(KEY) || '{}')};
    // Migrate legacy numbered lesson IDs without counting them twice.
    for (const l of LESSONS) {
      const old = 'm' + l.month + l.code.toLowerCase();
      if (p.completed[old]) {
        p.completed[l.id] ??= p.completed[old];
        delete p.completed[old];
      }
      if (p.quiz[old]) {
        p.quiz[l.id] ??= p.quiz[old];
        delete p.quiz[old];
      }
    }
    if (![localDay(), yesterday()].includes(p.lastActiveDay)) p.streak = 0;
    return p;
  } catch { return empty; }
}
export function save(p: Progress) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); return true; }
  catch { return false; }
}

// 记一次活跃，维护连续天数
export function touchDay(p: Progress): Progress {
  const d = localDay();
  if (p.lastActiveDay === d) return p;
  const yst = yesterday();
  const streak = p.lastActiveDay === yst ? p.streak + 1 : 1;
  return { ...p, lastActiveDay: d, streak, bestStreak: Math.max(p.bestStreak, streak) };
}
export function completeLesson(p: Progress, id: string): Progress {
  if (p.completed[id]) return p;
  return touchDay({ ...p, completed: { ...p.completed, [id]: Date.now() }, xp: p.xp + 40 });
}
export function recordQuiz(p: Progress, id: string, score: number, total: number): Progress {
  const best = p.quiz[id];
  if (best?.total === total && best.score >= score) return touchDay(p);
  const gain = Math.max(0, score - (best?.score ?? 0));
  return touchDay({
    ...p, quiz: { ...p.quiz, [id]: { score, total, at: Date.now() } },
    xp: p.xp + gain * 10,
  });
}
export function completedCount(p: Progress) {
  return LESSONS.filter(l => p.completed[l.id]).length;
}
