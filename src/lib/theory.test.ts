import { test } from 'node:test';
import assert from 'node:assert/strict';
import { majorScale, scaleExercise, triad } from './theory.ts';

test('escalas mayores bien escritas', () => {
  assert.deepEqual(
    majorScale('C', 4).map((n) => n.vex),
    ['c/4', 'd/4', 'e/4', 'f/4', 'g/4', 'a/4', 'b/4', 'c/5'],
  );
  assert.deepEqual(
    majorScale('G', 4).map((n) => n.name),
    ['Sol', 'La', 'Si', 'Do', 'Re', 'Mi', 'Fa♯', 'Sol'],
  );
  assert.deepEqual(
    majorScale('F', 4).map((n) => n.vex),
    ['f/4', 'g/4', 'a/4', 'bb/4', 'c/5', 'd/5', 'e/5', 'f/5'],
  );
  assert.deepEqual(
    majorScale('A', 3).map((n) => n.vex),
    ['a/3', 'b/3', 'c#/4', 'd/4', 'e/4', 'f#/4', 'g#/4', 'a/4'],
  );
  assert.deepEqual(
    majorScale('D', 4).map((n) => n.midi),
    [62, 64, 66, 67, 69, 71, 73, 74],
  );
});

test('ejercicio de escala: ida y vuelta con digitación', () => {
  const { notes, fingers } = scaleExercise('C', 'right');
  assert.equal(notes.length, 15);
  assert.deepEqual(fingers, [1, 2, 3, 1, 2, 3, 4, 5, 4, 3, 2, 1, 3, 2, 1]);
  assert.equal(notes[0].midi, 60);
  assert.equal(notes[7].midi, 72);
  assert.equal(notes[14].midi, 60);
  const left = scaleExercise('C', 'left');
  assert.equal(left.notes[0].midi, 48);
  assert.deepEqual(left.fingers.slice(0, 8), [5, 4, 3, 2, 1, 3, 2, 1]);
  assert.deepEqual(scaleExercise('F', 'right').fingers.slice(0, 8), [1, 2, 3, 4, 1, 2, 3, 4]);
});

test('acordes', () => {
  assert.deepEqual(triad(60, 'major'), [60, 64, 67]);
  assert.deepEqual(triad(57, 'minor'), [57, 60, 64]);
});

import { arpeggioExercise, ARPEGGIO_TONICS, scaleTonics, majorScale as ms, scaleExercise as se } from './theory.ts';
import { isBlack } from './notes.ts';

test('escalas de todas las tonalidades: una letra por grado y el pulgar nunca en tecla negra', () => {
  for (const mode of ['major', 'harmonic'] as const) {
    for (const t of scaleTonics(mode)) {
      const sc = ms(t, 4, mode);
      assert.deepEqual(new Set(sc.slice(0, 7).map((n) => n.vex[0])).size, 7, `${t} ${mode}`);
      for (const hand of ['right', 'left'] as const) {
        for (const oct of [1, 2] as const) {
          const { notes, fingers } = se(t, hand, oct, mode);
          assert.equal(notes.length, fingers.length);
          notes.forEach((n, i) => assert.ok(!(fingers[i] === 1 && isBlack(n.midi)), `${t} ${mode} ${hand} ${oct}: pulgar en ${n.vex}`));
          // Ni el 5 en tecla negra (salvo que la escala empiece en una).
          notes.forEach((n, i) => assert.ok(!(fingers[i] === 5 && isBlack(n.midi)), `${t} ${mode} ${hand}: 5 en ${n.vex}`));
        }
      }
    }
  }
  assert.deepEqual(ms('G#', 4, 'harmonic').map((n) => n.vex).slice(5, 8), ['e/5', 'f##/5', 'g#/5']);
  assert.deepEqual(ms('Db', 4).map((n) => n.name).slice(0, 4), ['Re♭', 'Mi♭', 'Fa', 'Sol♭']);
  assert.deepEqual(ms('F#', 4).map((n) => n.vex)[6], 'e#/5');
  assert.equal(scaleTonics('major').length, 12);
  assert.equal(scaleTonics('harmonic').length, 10);
});

test('arpegios: 13 notas de ida y vuelta, pulgar en blanca', () => {
  for (const t of ARPEGGIO_TONICS)
    for (const minor of [false, true])
      for (const hand of ['right', 'left'] as const) {
        const { notes, fingers } = arpeggioExercise(t, hand, minor);
        assert.equal(notes.length, 13);
        notes.forEach((n, i) => assert.ok(!(fingers[i] === 1 && isBlack(n.midi)), `${t}${minor ? 'm' : ''} ${hand}`));
      }
  assert.deepEqual(arpeggioExercise('C', 'right').notes.slice(0, 7).map((n) => n.vex), ['c/4', 'e/4', 'g/4', 'c/5', 'e/5', 'g/5', 'c/6']);
  assert.deepEqual(arpeggioExercise('D', 'left').fingers.slice(0, 7), [5, 3, 2, 1, 3, 2, 1]);
  assert.deepEqual(arpeggioExercise('A', 'left', true).fingers.slice(0, 7), [5, 4, 2, 1, 4, 2, 1]);
});

import { chromaticExercise } from './theory.ts';

test('menor melódica: sube con 6.º y 7.º subidos y baja como la natural', () => {
  const { notes, fingers } = scaleExercise('A', 'right', 1, 'melodic');
  assert.deepEqual(notes.map((n) => n.vex), ['a/4', 'b/4', 'c/5', 'd/5', 'e/5', 'f#/5', 'g#/5', 'a/5', 'g/5', 'f/5', 'e/5', 'd/5', 'c/5', 'b/4', 'a/4']);
  assert.deepEqual(fingers, [1, 2, 3, 1, 2, 3, 4, 5, 4, 3, 2, 1, 3, 2, 1]);
  assert.deepEqual(scaleExercise('C', 'left', 1, 'melodic').notes.slice(5, 10).map((n) => n.vex), ['a/3', 'b/3', 'c/4', 'bb/3', 'ab/3']);
  assert.deepEqual(scaleTonics('melodic'), ['A', 'E', 'B', 'D', 'G', 'C', 'F']);
  assert.throws(() => scaleExercise('F#', 'right', 1, 'melodic'));
});

test('escala cromática: sostenidos al subir, bemoles al bajar, 3 en las negras', () => {
  const r = chromaticExercise('C', 'right', 1);
  assert.equal(r.notes.length, 25);
  assert.deepEqual(r.notes.slice(0, 6).map((n) => n.vex), ['c/4', 'c#/4', 'd/4', 'd#/4', 'e/4', 'f/4']);
  assert.deepEqual(r.notes.slice(13, 16).map((n) => n.vex), ['b/4', 'bb/4', 'a/4']);
  assert.deepEqual(r.fingers.slice(0, 13), [1, 3, 1, 3, 1, 2, 3, 1, 3, 1, 3, 1, 2]);
  assert.equal(r.fingers[24], 1);
  const l = chromaticExercise('C', 'left', 1);
  assert.deepEqual(l.fingers.slice(0, 13), [1, 3, 1, 3, 2, 1, 3, 1, 3, 1, 3, 2, 1]);
  assert.equal(chromaticExercise('C', 'right', 2).notes.length, 49);
});
