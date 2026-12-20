// El recorrido: dónde estás, qué sigue y qué practicar hoy.
import { COURSE, blockOf, isUnlocked, type Block, type Lesson, type Unit } from './course.ts';
import type { Progress } from './progress.ts';

/** Unidades en el orden de la historia: por etapa y, dentro de ella, como están en el curso. */
export const UNITS_BY_STAGE: Unit[] = [...COURSE].sort((a, b) => a.stage - b.stage);

export const unitsOf = (stage: number) => UNITS_BY_STAGE.filter((u) => u.stage === stage);

/** Las unidades del camino: sin las opcionales, que no se proponen ni cuentan para avanzar. */
const REQUIRED: Unit[] = UNITS_BY_STAGE.filter((u) => !u.optional);

export interface Access {
  completed: (id: string) => boolean;
  open: (lesson: Lesson) => boolean;
}

/** En modo prueba todo está abierto. */
export function access(progress: Progress, testMode: boolean): Access {
  const completed = (id: string) => (progress.lessons[id]?.completions ?? 0) > 0;
  return { completed, open: (l) => testMode || isUnlocked(l, completed) };
}

/** La siguiente lección de la historia: la primera abierta y sin hacer. */
export function nextLesson(a: Access): Lesson | null {
  for (const u of REQUIRED) for (const l of u.lessons) if (a.open(l) && !a.completed(l.id)) return l;
  return null;
}

export interface Resume {
  lesson: Lesson;
  /** again: la última que abriste, sin terminar; after: la que sigue a la última (ya hecha); next: la siguiente del camino. */
  kind: 'again' | 'after' | 'next';
}

/**
 * Dónde seguir: la última lección abierta si no se terminó; si se terminó, la siguiente de su unidad
 * (en la etapa 6, el camino que elegiste); y si no hay, la siguiente del camino.
 */
export function resumeLesson(lastId: string | null, a: Access): Resume | null {
  const last = lastId ? COURSE.flatMap((u) => u.lessons).find((l) => l.id === lastId) : undefined;
  if (last) {
    if (!a.completed(last.id)) return { lesson: last, kind: 'again' };
    const unit = COURSE.find((u) => u.lessons.includes(last))!;
    const after = unit.lessons.slice(unit.lessons.indexOf(last) + 1).find((l) => a.open(l) && !a.completed(l.id));
    if (after) return { lesson: after, kind: 'after' };
  }
  const next = nextLesson(a);
  return next ? { lesson: next, kind: 'next' } : null;
}

export function currentStage(a: Access): number {
  const next = nextLesson(a);
  if (next) return UNITS_BY_STAGE.find((u) => u.lessons.includes(next))!.stage;
  return Math.max(...COURSE.map((u) => u.stage));
}

export function unitDone(unit: Unit, a: Access): number {
  return unit.lessons.filter((l) => a.completed(l.id)).length;
}

export function stageProgress(stage: number, a: Access): { done: number; total: number } {
  const lessons = unitsOf(stage)
    .filter((u) => !u.optional)
    .flatMap((u) => u.lessons);
  return { done: lessons.filter((l) => a.completed(l.id)).length, total: lessons.length };
}

export interface SessionItem {
  block: Block;
  lesson: Lesson | null;
  /** next: lección nueva; review: repaso de la más floja; locked: aún no hay ninguna abierta. */
  kind: 'next' | 'review' | 'locked' | 'none';
  doneToday: boolean;
}

/**
 * La sesión de hoy, con los bloques del plan, en su orden. En cada uno, la siguiente lección nueva;
 * si ya están todas hechas, la de peor resultado para repasarla.
 */
export function sessionPlan(progress: Progress, a: Access, today: string): SessionItem[] {
  const blocks: Block[] = ['tecnica', 'lectura', 'canciones', 'repertorio', 'teoria'];
  const all = REQUIRED.flatMap((u) => u.lessons);
  return blocks.map((block) => {
    const lessons = all.filter((l) => blockOf(l) === block);
    const doneToday = lessons.some((l) => progress.lessons[l.id]?.lastDay === today);
    if (!lessons.length) return { block, lesson: null, kind: 'none', doneToday };
    const next = lessons.find((l) => a.open(l) && !a.completed(l.id));
    if (next) return { block, lesson: next, kind: 'next', doneToday };
    const done = lessons.filter((l) => a.completed(l.id));
    if (done.length) {
      const score = (l: Lesson) => progress.lessons[l.id]!.bestAccuracy;
      const day = (l: Lesson) => progress.lessons[l.id]!.lastDay ?? '';
      const review = [...done].sort((x, y) => score(x) - score(y) || day(x).localeCompare(day(y)))[0];
      return { block, lesson: review, kind: 'review', doneToday };
    }
    return { block, lesson: lessons[0], kind: 'locked', doneToday };
  });
}
