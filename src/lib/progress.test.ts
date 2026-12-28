import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyResult, currentStreak, emptyProgress, xpFor, type LessonResult } from './progress.ts';

const result = (correct: number, total = 10): LessonResult => ({
  lessonId: 'u0-l1',
  total,
  firstTryCorrect: correct,
  answers: Array.from({ length: total }, (_, i) => ({ masteryKey: 'find:0', correct: i < correct, ms: 1000 })),
});

test('XP', () => {
  assert.equal(xpFor(result(10)), 20);
  assert.equal(xpFor(result(7)), 12);
});

test('XP: los aciertos con los números de conteo valen medio punto y quitan el «perfecta»', () => {
  // 10 aciertos, 2 con números: 10 − 1 + 5, sin el +5 de perfecta.
  assert.equal(xpFor({ ...result(10), assisted: 2 }), 14);
  // Medio punto se redondea a favor de quitar: 3 con ayuda = −2.
  assert.equal(xpFor({ ...result(7), assisted: 3 }), 10);
  // Sin el campo (resultados antiguos), como siempre.
  assert.equal(xpFor({ ...result(10), assisted: undefined }), 20);
});

test('racha: días seguidos suman, un hueco la reinicia', () => {
  let p = emptyProgress();
  p = applyResult(p, result(10), '2026-12-01');
  p = applyResult(p, result(10), '2026-12-01');
  assert.equal(p.streak, 1);
  p = applyResult(p, result(10), '2026-12-02');
  assert.equal(p.streak, 2);
  assert.equal(currentStreak(p, '2026-12-03'), 2);
  assert.equal(currentStreak(p, '2026-12-04'), 0);
  p = applyResult(p, result(10), '2026-12-05');
  assert.equal(p.streak, 1);
  assert.equal(p.bestStreak, 2);
  // Cambio de mes.
  p = applyResult(p, result(10), '2026-12-31');
  p = applyResult(p, result(10), '2027-01-01');
  assert.equal(p.streak, 2);
});

test('registro de lecciones y dominio', () => {
  let p = applyResult(emptyProgress(), result(5), '2026-12-01');
  p = applyResult(p, result(9), '2026-12-01');
  assert.equal(p.lessons['u0-l1'].completions, 2);
  assert.equal(p.lessons['u0-l1'].bestAccuracy, 0.9);
  assert.ok(p.mastery['find:0'] > 0 && p.mastery['find:0'] <= 1);
  assert.equal(p.days['2026-12-01'].lessons, 2);
});

test('applyResult no modifica el progreso original', () => {
  const p = emptyProgress();
  applyResult(p, result(10), '2026-12-01');
  assert.equal(p.xp, 0);
});

import { frequentMistakes } from './progress.ts';

test('errores frecuentes: se suman por tipo y caducan a las dos semanas', () => {
  let p = emptyProgress();
  const r = { lessonId: 'u1-l1', total: 3, firstTryCorrect: 1, answers: [] };
  p = applyResult(p, { ...r, mistakes: ['line-space', 'line-space', 'octave'] }, '2026-12-01');
  p = applyResult(p, { ...r, mistakes: ['line-space'] }, '2026-12-14');
  assert.deepEqual(frequentMistakes(p, '2026-12-14'), [
    { kind: 'line-space', count: 3 },
    { kind: 'octave', count: 1 },
  ]);
  assert.deepEqual(frequentMistakes(p, '2026-12-20'), [{ kind: 'line-space', count: 1 }]);
});
