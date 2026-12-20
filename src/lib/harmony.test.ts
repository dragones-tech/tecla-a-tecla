import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setNaming } from './notes.ts';
import {
  checkAccidental,
  checkChord,
  checkStep,
  chordHint,
  FLATS,
  majorChord,
  SHARPS,
  spelledName,
  spellingPc,
  voicing,
} from './harmony.ts';

setNaming('solfege');

test('tonos y semitonos', () => {
  assert.ok(checkStep(64, 1, 65).ok, 'Mi → Fa es un semitono');
  assert.ok(checkStep(60, 2, 62).ok);
  assert.ok(checkStep(60, -1, 59).ok);
  assert.match(checkStep(60, 1, 62).message, /un tono/);
  assert.match(checkStep(60, 2, 61).message, /un semitono/);
  assert.match(checkStep(60, 1, 59).message, /hacia abajo/);
  assert.match(checkStep(60, 1, 60).message, /partida/);
});

test('sostenidos y bemoles', () => {
  assert.deepEqual(SHARPS.map(spellingPc), [1, 3, 6, 8, 10]);
  assert.deepEqual(FLATS.map(spellingPc), [1, 3, 6, 8, 10]);
  const fs = SHARPS[2];
  assert.equal(spelledName(fs), 'Fa♯');
  assert.equal(spelledName(FLATS[4]), 'Si♭');
  assert.ok(checkAccidental(fs, 66).ok);
  assert.ok(checkAccidental(fs, 78).ok, 'cualquier octava');
  assert.match(checkAccidental(fs, 65).message, /sin alteración/);
  assert.match(checkAccidental(fs, 64).message, /hacia abajo/);
  assert.match(checkAccidental(FLATS[4], 71).message, /sin alteración/);
});

test('acordes mayores con su ortografía', () => {
  assert.deepEqual(majorChord('D').names, ['Re', 'Fa♯', 'La']);
  assert.deepEqual(majorChord('F').names, ['Fa', 'La', 'Do']);
  assert.equal(majorChord('G').title, 'Sol mayor');
  assert.deepEqual(voicing('C', 0, 60), [60, 64, 67]);
  assert.deepEqual(voicing('C', 1, 60), [64, 67, 72]);
  assert.deepEqual(voicing('G', 2, 60), [62, 67, 71]);
  assert.deepEqual(voicing('A', 0, 60), [57, 61, 64]);
});

test('diagnóstico de acordes', () => {
  assert.ok(checkChord('C', 0, [60, 64, 67]).ok);
  assert.ok(checkChord('C', 0, [67, 48, 52]).ok === false, 'separado más de una octava');
  assert.ok(checkChord('C', 1, [64, 67, 72]).ok);
  assert.ok(checkChord('D', 0, [62, 66, 69]).ok);
  assert.match(checkChord('C', 0, [64, 67, 72]).message, /1\.ª inversión: abajo tiene que estar Do/);
  assert.match(checkChord('D', 0, [62, 65, 69]).message, /Re menor/);
  assert.match(checkChord('C', 0, [60, 65, 69]).message, /Una nota es del acorde/);
  assert.match(checkChord('C', 0, [48, 64, 67]).message, /dentro de una octava/);
  assert.match(chordHint('C', 1), /Mi–Sol–Do/);
});

import { checkKeySig, checkIntervalUp, intervalNumber, whiteAbove, keyTitle, KEY_SIGS } from './harmony.ts';
import { scaleExercise } from './theory.ts';

test('armaduras: tónica mayor y relativa menor', () => {
  assert.ok(checkKeySig('G', 67).ok);
  assert.ok(checkKeySig('Eb', 63 + 12).ok, 'cualquier octava');
  assert.match(checkKeySig('D', 61).message, /último sostenido/);
  assert.match(checkKeySig('Bb', 63).message, /penúltimo: Si♭/);
  assert.match(checkKeySig('G', 64).message, /relativa menor/);
  assert.ok(checkKeySig('F', 62, true).ok, 'Re menor');
  assert.match(checkKeySig('F', 65, true).message, /tonalidad mayor/);
  assert.equal(KEY_SIGS.E.accidentals.length, 4);
});

test('intervalos por número', () => {
  assert.equal(intervalNumber(60, 64), 3);
  assert.equal(intervalNumber(60, 72), 8);
  assert.equal(whiteAbove(62, 5), 69);
  assert.ok(checkIntervalUp(62, 5, 69).ok);
  assert.match(checkIntervalUp(62, 5, 67).message, /corto/);
  assert.match(checkIntervalUp(62, 5, 71).message, /una de más/);
  assert.match(checkIntervalUp(62, 3, 66).message, /tecla blanca/);
});

test('escalas menores naturales', () => {
  const a = scaleExercise('A', 'right', 1, true);
  assert.deepEqual(a.notes.slice(0, 8).map((n) => n.midi), [69, 71, 72, 74, 76, 77, 79, 81]);
  const d = scaleExercise('D', 'right', 1, true);
  assert.equal(d.notes[5].vex, 'bb/4');
  const e = scaleExercise('E', 'left', 1, true);
  assert.equal(e.notes[1].vex, 'f#/3');
});

test('cifrado: notas escritas, acordes en cualquier inversión y la forma de tres notas del V7', async () => {
  const h = await import('./harmony.ts');
  const { setNaming } = await import('./notes.ts');
  setNaming('letters');
  const names = (s: string) => h.symbolSpellings(h.parseSymbol(s)).map(h.spelledName).join(' ');
  assert.equal(names('Am'), 'A C E');
  assert.equal(names('G7'), 'G B D F');
  assert.equal(names('F#m'), 'F♯ A C♯');
  assert.equal(names('Bb'), 'B♭ D F');
  assert.equal(names('D7'), 'D F♯ A C');
  const am = h.parseSymbol('Am');
  assert.ok(h.checkSymbol(am, [57, 60, 64]).ok);
  assert.ok(h.checkSymbol(am, [60, 64, 69]).ok, '1.ª inversión vale');
  assert.match(h.checkSymbol(am, [57, 61, 64]).message, /mayor/);
  const g7 = h.parseSymbol('G7');
  assert.ok(h.checkSymbol(g7, [55, 59, 62, 65]).ok);
  assert.ok(h.checkSymbol(g7, [59, 65, 67]).ok, 'Si–Fa–Sol, sin quinta');
  assert.ok(!h.symbolComplete(g7, [55, 59, 62]), 'con la quinta, espera la cuarta nota');
  assert.ok(h.symbolComplete(g7, [59, 65, 67]));
  assert.match(h.checkSymbol(g7, [55, 59, 62, 67]).message, /séptima/);
  assert.equal(h.symbolText(h.degreeChord('G', 'IV')), 'C');
  assert.equal(h.symbolText(h.degreeChord('D', 'V7')), 'A7');
  assert.equal(h.symbolText(h.degreeChord('F', 'vi')), 'Dm');
  assert.equal(h.symbolText(h.degreeChord('Bb', 'V')), 'F');
  assert.equal(h.symbolText(h.degreeChord('A', 'ii')), 'Bm');
  setNaming('both');
});

import { checkChord7, dominantChord, voicing7 } from './harmony.ts';

test('V7 y sus inversiones', () => {
  setNaming('solfege');
  assert.deepEqual(dominantChord('C').names, ['Sol', 'Si', 'Re', 'Fa']);
  assert.deepEqual(dominantChord('Bb').names, ['Fa', 'La', 'Do', 'Mi♭']);
  assert.deepEqual(voicing7('C', 3, 60), [65, 67, 71, 74]);
  assert.ok(checkChord7('C', 1, [59, 62, 65, 67]).ok);
  assert.ok(checkChord7('G', 2, [57, 60, 62, 66]).ok);
  assert.match(checkChord7('C', 1, [55, 59, 62, 65]).message, /fundamental.*Si/);
  assert.match(checkChord7('C', 0, [55, 59, 62, 64]).message, /Las notas de/);
  assert.match(checkChord7('C', 0, [55, 59, 62, 67]).message, /séptima/);
});
