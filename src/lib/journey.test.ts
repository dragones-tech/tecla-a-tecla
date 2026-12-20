import { test } from 'node:test';
import assert from 'node:assert/strict';
import { access, currentStage, nextLesson, resumeLesson, sessionPlan, stageProgress, UNITS_BY_STAGE } from './journey.ts';
import { emptyProgress } from './progress.ts';
import { ALL_LESSONS, COURSE } from './course.ts';
import { STAGES } from './stages.ts';

test('al empezar: etapa 0, primera lección, y bloques aún cerrados', () => {
  const p = emptyProgress();
  const a = access(p, false);
  assert.equal(nextLesson(a)?.id, 'u0-l1');
  assert.equal(currentStage(a), 0);
  const plan = sessionPlan(p, a, '2026-12-14');
  assert.deepEqual(
    plan.map((x) => [x.block, x.kind, x.lesson?.id]),
    [
      ['tecnica', 'locked', 'h-l1'],
      ['lectura', 'locked', 'u1-g'],
      ['canciones', 'locked', 'cc-l1'],
      ['repertorio', 'locked', 'h-l6'],
      ['teoria', 'next', 'u0-l1'],
    ],
  );
});

test('modo prueba: todo abierto', () => {
  const a = access(emptyProgress(), true);
  assert.ok(ALL_LESSONS.every((l) => a.open(l)));
});

test('repaso: con todo hecho, se propone la lección más floja', () => {
  const p = emptyProgress();
  for (const l of ALL_LESSONS) p.lessons[l.id] = { completions: 1, bestAccuracy: 1, lastDay: '2026-12-01' };
  p.lessons['s-l3'] = { completions: 1, bestAccuracy: 0.6, lastDay: '2026-12-14' };
  const a = access(p, false);
  assert.equal(nextLesson(a), null);
  const tecnica = sessionPlan(p, a, '2026-12-14')[0];
  assert.deepEqual([tecnica.kind, tecnica.lesson?.id, tecnica.doneToday], ['review', 's-l3', true]);
});

test('las unidades van por etapa y cada etapa del curso existe en el plan', () => {
  const stages = UNITS_BY_STAGE.map((u) => u.stage);
  assert.deepEqual(stages, [...stages].sort((x, y) => x - y));
  for (const s of stages) assert.ok(STAGES[s]);
  assert.equal(stageProgress(0, access(emptyProgress(), false)).done, 0);
});

test('las unidades opcionales (Hanon) no se proponen ni cuentan para avanzar', () => {
  const p = emptyProgress();
  const a = access(p, true);
  const hanon = COURSE.find((u) => u.id === 'hanon')!;
  assert.ok(hanon.optional);
  for (const l of ALL_LESSONS) if (!hanon.lessons.includes(l)) p.lessons[l.id] = { completions: 1, bestAccuracy: 1, lastDay: '2026-12-01' };
  assert.equal(nextLesson(a), null);
  assert.equal(stageProgress(3, a).done, stageProgress(3, a).total);
});

test('cada lección y cada unidad tienen un id distinto (el progreso se guarda por id)', () => {
  const ids = COURSE.flatMap((u) => u.lessons.map((l) => l.id));
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
  const units = COURSE.map((u) => u.id);
  assert.deepEqual(units.filter((id, i) => units.indexOf(id) !== i), []);
});

test('continuar: la última lección sin terminar, si no la siguiente de su unidad, si no la del camino', () => {
  const p = emptyProgress();
  const a = () => access(p, false);
  // Sin historia: la primera del camino.
  const first = nextLesson(a())!;
  assert.deepEqual(resumeLesson(null, a()), { lesson: first, kind: 'next' });
  // Abierta y sin terminar: volver a ella.
  assert.deepEqual(resumeLesson(first.id, a()), { lesson: first, kind: 'again' });
  // Terminada: la siguiente de su unidad.
  p.lessons[first.id] = { completions: 1, bestAccuracy: 1 };
  const unit = COURSE.find((u) => u.lessons.includes(first))!;
  assert.equal(resumeLesson(first.id, a())!.lesson.id, unit.lessons[1].id);
  assert.equal(resumeLesson(first.id, a())!.kind, 'after');
  // Una lección que ya no existe: la del camino.
  assert.equal(resumeLesson('no-existe', a())!.kind, 'next');
  // En la etapa 6, sigue el camino elegido (el clásico), no el primero del curso.
  const all = access(p, true);
  const k545 = COURSE.find((u) => u.id === 'mozart545')!.lessons;
  const done = { ...all, completed: (id: string) => id === k545[0].id };
  assert.equal(resumeLesson(k545[0].id, done)!.lesson.id, k545[1].id);
});
