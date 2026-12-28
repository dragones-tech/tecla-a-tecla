import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildQuestions, checkKey, checkName, stepName, type NoteQuestion, type PairQuestion } from './exercise.ts';
import { diatonicIndex, isBlack } from './notes.ts';
import { ALL_LESSONS, COURSE, findLesson, isUnlocked, type NoteLesson } from './course.ts';
import { parsePattern, totalBeats } from './rhythm.ts';

function seeded(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
}

const noteLessons = ALL_LESSONS.filter((l): l is NoteLesson => l.type === 'notes');

test('lecciones de notas: preguntas válidas, sin repetir seguidas, cubriendo todo el conjunto', () => {
  for (const lesson of noteLessons) {
    for (let s = 1; s < 20; s++) {
      const qs = buildQuestions(lesson, {}, seeded(s)) as NoteQuestion[];
      assert.equal(qs.length, lesson.length + (lesson.warmup?.length ?? 0), lesson.id);
      for (const q of qs) assert.ok(lesson.pool.includes(q.target), lesson.id);
      if (lesson.pool.length > 1) {
        for (let i = 1; i < qs.length; i++) assert.notEqual(qs[i].target, qs[i - 1].target, lesson.id);
      }
      if (lesson.length >= lesson.pool.length) {
        assert.equal(new Set(qs.map((q) => q.target)).size, lesson.pool.length, lesson.id);
      }
      if (lesson.kind.startsWith('read')) for (const q of qs) assert.ok(q.clef, lesson.id);
    }
  }
});

test('todas las lecciones generan el número de preguntas indicado', () => {
  for (const lesson of ALL_LESSONS) {
    const qs = buildQuestions(lesson, {}, seeded(3));
    assert.equal(qs.length, lesson.length + (lesson.warmup?.length ?? 0), lesson.id);
    for (const q of qs) assert.ok(q.masteryKeys.length > 0, lesson.id);
  }
});

test('los patrones rítmicos llenan exactamente su compás', () => {
  for (const lesson of ALL_LESSONS) {
    if (lesson.type !== 'rhythm') continue;
    for (const p of lesson.patterns) assert.equal(totalBeats(parsePattern(p)), lesson.meter, `${lesson.id}: ${p}`);
  }
});

test('las preguntas de ritmo tienen dos compases distintos', () => {
  const lesson = findLesson('r-l1')!;
  for (const q of buildQuestions(lesson, {}, seeded(5))) {
    assert.equal(q.type, 'rhythm');
    if (q.type === 'rhythm') {
      assert.equal(q.measures.length, 2);
      assert.notEqual(q.measures[0], q.measures[1]);
    }
  }
});

test('en las dos claves, los agudos van en Sol y los graves en Fa', () => {
  const lesson = findLesson('u3-l2')!;
  for (const q of buildQuestions(lesson, {}, seeded(7)) as NoteQuestion[]) {
    if (q.target > 60) assert.equal(q.clef, 'treble');
    if (q.target < 60) assert.equal(q.clef, 'bass');
  }
});

test('las notas poco dominadas salen más', () => {
  const lesson = findLesson('u0-l2')!; // Do, Re, Mi
  const mastery = { 'find:0': 1, 'find:2': 1, 'find:4': 0 };
  let mi = 0;
  for (let s = 1; s < 200; s++) {
    mi += (buildQuestions(lesson, mastery, seeded(s)) as NoteQuestion[]).filter((q) => q.target === 4).length;
  }
  assert.ok(mi / (199 * lesson.length) > 0.4, `Mi salió ${mi} veces`);
});

test('desbloqueo: por unidades requeridas y en orden dentro de la unidad', () => {
  const done = new Set<string>();
  const completed = (id: string) => done.has(id);
  assert.equal(isUnlocked(findLesson('u0-l1')!, completed), true);
  assert.equal(isUnlocked(findLesson('u0-l2')!, completed), false);
  assert.equal(isUnlocked(findLesson('r-l1')!, completed), false);
  for (const l of COURSE[0].lessons) done.add(l.id);
  assert.equal(isUnlocked(findLesson('r-l1')!, completed), true);
  assert.equal(isUnlocked(findLesson('r-l2')!, completed), false);
  // Oído cuenta 3.ª y 5.ª: espera a la clave de Sol. Las escalas, al ritmo y a los ♯/♭.
  assert.equal(isUnlocked(findLesson('o-l1')!, completed), false);
  for (const id of ['u1']) for (const l of COURSE.find((u) => u.id === id)!.lessons) done.add(l.id);
  assert.equal(isUnlocked(findLesson('o-l1')!, completed), true);
  assert.equal(isUnlocked(findLesson('m-l1')!, completed), false, 'melodías esperan al ritmo');
  assert.equal(isUnlocked(findLesson('s-l1')!, completed), false);
  // Lo ya empezado no se cierra aunque cambien los requisitos.
  done.add('s-l1');
  assert.equal(isUnlocked(findLesson('s-l1')!, completed), true);
});

test('evaluación de respuestas', () => {
  assert.equal(checkKey({ kind: 'find-pc', target: 2 }, 74).correct, true);
  assert.equal(checkKey({ kind: 'find-pc', target: 2 }, 76).correct, false);
  const exact = { kind: 'read-play' as const, target: 60 };
  assert.equal(checkKey(exact, 60).correct, true);
  const octave = checkKey(exact, 72);
  assert.equal(octave.correct, false);
  assert.match(octave.message!, /octava equivocada/);
  assert.equal(checkName({ target: 67 }, 7).correct, true);
});

test('pasos y saltos: la distancia corresponde a las notas y queda en el rango', () => {
  for (const id of ['u1-p1', 'u1-p2', 'u1-p3', 'u2-p1', 'u2-p2']) {
    const lesson = findLesson(id)!;
    if (lesson.type !== 'pair') throw new Error(id);
    for (let s = 1; s < 30; s++) {
      const qs = buildQuestions(lesson, {}, seeded(s)) as PairQuestion[];
      assert.equal(qs.length, lesson.length, id);
      for (const q of qs) {
        assert.equal(diatonicIndex(q.second) - diatonicIndex(q.first), q.steps, id);
        assert.ok(lesson.steps.includes(Math.abs(q.steps)), id);
        assert.ok(lesson.pool.includes(q.first), id);
      }
    }
  }
  assert.equal(stepName(1), 'Sube un paso (2ª)');
  assert.equal(stepName(-2), 'Baja un salto de 3ª');
  assert.equal(stepName(0), 'Repite la nota');
});

test('traducción de nombres', () => {
  const v = checkName({ target: 7, kind: 'to-letter' }, 9);
  assert.equal(v.correct, false);
  assert.equal(v.message, 'Elegiste A. Era G.');
  assert.equal(checkName({ target: 7, kind: 'to-solfege' }, 7).correct, true);
});

test('lecciones ya completadas siguen abiertas si el curso gana lecciones nuevas', () => {
  const done = new Set(['u0-l1', 'u0-l2', 'u0-l3', 'u0-l4', 'u0-l5', 'u1-l1', 'u1-l2']);
  const completed = (id: string) => done.has(id);
  assert.equal(isUnlocked(findLesson('u1-g')!, completed), true);
  assert.equal(isUnlocked(findLesson('u1-l2')!, completed), true);
  assert.equal(isUnlocked(findLesson('u1-l3')!, completed), true);
  assert.equal(isUnlocked(findLesson('u1-p1')!, completed), false);
});

test('signos: la respuesta está entre las opciones, sin repetidas', () => {
  const lesson = findLesson('p-l4')!;
  for (let s = 1; s < 20; s++) {
    for (const q of buildQuestions(lesson, {}, seeded(s))) {
      if (q.type !== 'term') throw new Error('tipo');
      assert.ok(q.options.includes(q.term));
      assert.equal(new Set(q.options).size, q.options.length);
      assert.equal(q.options.length, 4);
    }
  }
});

test('piezas: una pregunta por pieza, en orden', () => {
  const qs = buildQuestions(findLesson('p-l8')!, {}, seeded(1));
  assert.deepEqual(
    qs.map((q) => (q.type === 'piece' ? q.piece : '')),
    ['oda', 'luna', 'fray', 'estrellita'],
  );
});

test('teoría en el teclado: preguntas de tonos, alteraciones y acordes', () => {
  const step = findLesson('t-l3')!;
  const qs = buildQuestions(step, {}, seeded(3));
  assert.equal(qs.length, 10);
  for (const q of qs) {
    assert.equal(q.type, 'keys');
    if (q.type !== 'keys') continue;
    assert.ok([1, -1, 2, -2].includes(q.step!));
    assert.ok(!isBlack(q.start!), 'se parte de una tecla blanca');
  }
  const chords = buildQuestions(findLesson('a-l3')!, {}, seeded(5));
  assert.equal(chords.length, 12);
  assert.equal(new Set(chords.map((q) => q.type === 'keys' && `${q.tonic}${q.inversion}`)).size, 12, 'sin repetir mientras haya variedad');
});

import { generateMelody } from './melody.ts';

test('melodías de primera vista: 3/4, corcheas y tonalidad', () => {
  let seed = 7;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 50; k++) {
    const m3 = generateMelody({ position: [60, 62, 64, 65, 67], measures: 4, skips: true, meter: 3, eighths: true, rng });
    assert.equal(m3.reduce((a, n) => a + n.beats, 0), 12, 'cuatro compases de 3/4');
    // Ninguna nota cruza la barra de compás.
    let t = 0;
    for (const n of m3) {
      assert.ok(Math.floor(t / 3) === Math.floor((t + n.beats - 0.001) / 3));
      t += n.beats;
    }
    const g = generateMelody({ position: [67, 69, 71, 72, 74, 76, 78, 79], measures: 8, skips: false, eighths: true, rng });
    assert.equal(g.reduce((a, n) => a + n.beats, 0), 32);
    assert.ok([67, 79].includes(g[g.length - 1].midi), 'acaba en la tónica');
  }
});

import { ALL_LESSONS as LESSONS_FOR_INTRO } from './course.ts';
import { isBlack as black } from './notes.ts';
import { parsePattern as pattern } from './rhythm.ts';

test('explicaciones: notas dibujables y ritmos completos', () => {
  let steps = 0;
  for (const l of LESSONS_FOR_INTRO) {
    for (const st of l.intro ?? []) {
      steps++;
      assert.ok(st.text.length > 0, `${l.id}: ${st.title} sin texto`);
      if (st.clef) for (const n of st.notes ?? []) assert.ok(n.midis.every((m) => !black(m)), `${l.id}: ${st.title} tiene teclas negras en el pentagrama`);
      if (st.play) assert.ok(st.notes?.length, `${l.id}: pide tocar sin notas`);
      if (st.rhythm) {
        const figs = pattern(st.rhythm.pattern);
        assert.equal(figs.length, st.rhythm.counts.length, `${l.id}: un conteo por figura`);
        const total = figs.reduce((a, f) => a + f.beats, 0);
        assert.equal(total % st.rhythm.meter, 0, `${l.id}: compases completos`);
      }
    }
  }
  assert.ok(steps > 50);
});
