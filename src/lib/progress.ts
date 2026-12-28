// Progreso del alumno: XP, racha diaria, lecciones completadas y dominio por nota.
// Se guarda en localStorage. Las funciones puras se pueden probar sin navegador.

export interface LessonRecord {
  completions: number;
  bestAccuracy: number; // 0–1, aciertos al primer intento
  /** Último día en que se hizo, "AAAA-MM-DD". */
  lastDay?: string;
}

export interface DayLog {
  xp: number;
  lessons: number;
}

export interface Progress {
  version: 1;
  xp: number;
  streak: number;
  bestStreak: number;
  /** Último día con actividad, "AAAA-MM-DD" en hora local. */
  lastActive: string | null;
  dailyGoal: number;
  days: Record<string, DayLog>;
  lessons: Record<string, LessonRecord>;
  /** Dominio por nota, 0–1 (media móvil de aciertos). */
  mastery: Record<string, number>;
  /** Metas de etapa marcadas como logradas (autoevaluación). */
  milestones: Record<string, boolean>;
  /** Errores diagnosticados por día y tipo: { "2026-12-14": { "line-space": 3 } }. */
  mistakes: Record<string, Record<string, number>>;
}

export interface LessonResult {
  lessonId: string;
  total: number;
  firstTryCorrect: number;
  /** Un registro por respuesta al primer intento. */
  answers: { masteryKey: string; correct: boolean; ms: number }[];
  /** Tipos de error diagnosticados durante la lección (diagnose.ts). */
  mistakes?: string[];
  /** Aciertos al primer intento con los números de conteo encendidos: valen medio punto. */
  assisted?: number;
}

const LEGACY_KEY = 'tecla-a-tecla:progress';
const MASTERY_ALPHA = 0.35;

export function emptyProgress(): Progress {
  return {
    version: 1,
    xp: 0,
    streak: 0,
    bestStreak: 0,
    lastActive: null,
    dailyGoal: 20,
    days: {},
    lessons: {},
    mastery: {},
    milestones: {},
    mistakes: {},
  };
}

export function localDay(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function dayDiff(a: string, b: string): number {
  const [ya, ma, da] = a.split('-').map(Number);
  const [yb, mb, db] = b.split('-').map(Number);
  return Math.round((Date.UTC(yb, mb - 1, db) - Date.UTC(ya, ma - 1, da)) / 86_400_000);
}

/** Racha vigente a fecha de hoy: si ayer no hubo actividad, la racha se perdió. */
export function currentStreak(p: Progress, today: string = localDay()): number {
  if (!p.lastActive) return 0;
  return dayDiff(p.lastActive, today) <= 1 ? p.streak : 0;
}

/**
 * XP de una lección: 1 por acierto al primer intento (medio si fue con los números de conteo), +5 por terminarla,
 * +5 si es perfecta (sin ayudas).
 */
export function xpFor(result: LessonResult): number {
  // El gimnasio premia practicar con poco: no compite con las lecciones.
  if (result.lessonId.startsWith('gym:')) return 3;
  const assisted = Math.min(result.assisted ?? 0, result.firstTryCorrect);
  const perfect = result.firstTryCorrect === result.total && assisted === 0;
  return result.firstTryCorrect - Math.ceil(assisted / 2) + 5 + (perfect ? 5 : 0);
}

/** Aplica el resultado de una lección y devuelve un progreso nuevo. */
export function applyResult(p: Progress, result: LessonResult, today: string = localDay()): Progress {
  // Copia vía JSON: structuredClone falla con el estado reactivo (proxies) de Svelte.
  const next: Progress = JSON.parse(JSON.stringify(p));
  const xp = xpFor(result);
  next.xp += xp;

  const day = next.days[today] ?? { xp: 0, lessons: 0 };
  next.days[today] = { xp: day.xp + xp, lessons: day.lessons + 1 };

  if (next.lastActive !== today) {
    const gap = next.lastActive ? dayDiff(next.lastActive, today) : Infinity;
    next.streak = gap === 1 ? next.streak + 1 : 1;
    next.lastActive = today;
  }
  next.bestStreak = Math.max(next.bestStreak, next.streak);

  const accuracy = result.total ? result.firstTryCorrect / result.total : 0;
  const rec = next.lessons[result.lessonId] ?? { completions: 0, bestAccuracy: 0 };
  next.lessons[result.lessonId] = {
    completions: rec.completions + 1,
    bestAccuracy: Math.max(rec.bestAccuracy, accuracy),
    lastDay: today,
  };

  if (result.mistakes?.length) {
    const log = (next.mistakes[today] ??= {});
    for (const m of result.mistakes) log[m] = (log[m] ?? 0) + 1;
  }

  for (const a of result.answers) {
    // Una respuesta correcta pero lenta (más de 5 s) cuenta como media.
    const score = a.correct ? (a.ms > 5000 ? 0.5 : 1) : 0;
    const prev = next.mastery[a.masteryKey];
    next.mastery[a.masteryKey] = prev === undefined ? score : prev + MASTERY_ALPHA * (score - prev);
  }
  return next;
}

/**
 * Avance guardado en este navegador antes de los perfiles (ahora vive en el servidor).
 * Se ofrece una vez para pasarlo a un perfil.
 */
export function legacyProgress(): Progress | null {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    return raw ? { ...emptyProgress(), ...JSON.parse(raw) } : null;
  } catch {
    return null;
  }
}

export function clearLegacyProgress(): void {
  localStorage.removeItem(LEGACY_KEY);
}

export function setMilestone(p: Progress, id: string, done: boolean): Progress {
  const next: Progress = JSON.parse(JSON.stringify(p));
  next.milestones[id] = done;
  return next;
}

/** Errores de los últimos `days` días, de más a menos frecuente. */
export function frequentMistakes(p: Progress, today: string = localDay(), days = 14): { kind: string; count: number }[] {
  const totals: Record<string, number> = {};
  for (const [day, log] of Object.entries(p.mistakes ?? {})) {
    if (dayDiff(day, today) >= days) continue;
    for (const [kind, n] of Object.entries(log)) totals[kind] = (totals[kind] ?? 0) + n;
  }
  return Object.entries(totals)
    .map(([kind, count]) => ({ kind, count }))
    .sort((a, b) => b.count - a.count);
}
