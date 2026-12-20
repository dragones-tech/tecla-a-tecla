import { test } from 'node:test';
import assert from 'node:assert/strict';
import { noteName, staffPosition, staffHint, vexKey, isBlack, fromDiatonic, diatonicIndex } from './notes.ts';

test('nombres de notas', () => {
  assert.equal(noteName(60), 'Do4');
  assert.equal(noteName(21), 'La0');
  assert.equal(noteName(61), 'Do♯4');
  assert.equal(noteName(108), 'Do8');
});

test('teclas negras', () => {
  assert.equal(isBlack(61), true);
  assert.equal(isBlack(64), false);
  assert.equal(isBlack(65), false);
});

test('posición en el pentagrama', () => {
  assert.equal(staffPosition(64, 'treble'), 0); // Mi4, 1.ª línea
  assert.equal(staffPosition(60, 'treble'), -2); // Do central, línea adicional debajo
  assert.equal(staffPosition(77, 'treble'), 8); // Fa5, 5.ª línea
  assert.equal(staffPosition(43, 'bass'), 0); // Sol2
  assert.equal(staffPosition(60, 'bass'), 10); // Do central, línea adicional encima
});

test('pistas', () => {
  assert.equal(staffHint(64, 'treble'), '1.ª línea');
  assert.equal(staffHint(65, 'treble'), '1.er espacio');
  assert.equal(staffHint(69, 'treble'), '2.º espacio');
  assert.equal(staffHint(60, 'treble'), 'la 1.ª línea adicional de abajo');
  assert.equal(staffHint(60, 'bass'), 'la 1.ª línea adicional de arriba');
  assert.equal(staffHint(62, 'treble'), 'el espacio justo debajo del pentagrama');
  assert.equal(staffHint(59, 'treble'), 'el espacio bajo la 1.ª línea adicional');
  assert.equal(staffHint(57, 'treble'), 'la 2.ª línea adicional de abajo');
  assert.equal(staffHint(79, 'treble'), 'el espacio justo encima del pentagrama');
  assert.equal(staffHint(83, 'treble'), 'el espacio sobre la 1.ª línea adicional');
  assert.equal(staffHint(57, 'bass'), '5.ª línea');
});

test('claves de VexFlow e índices diatónicos', () => {
  assert.equal(vexKey(60), 'c/4');
  assert.equal(vexKey(43), 'g/2');
  for (const m of [21, 48, 60, 71, 108]) assert.equal(fromDiatonic(diatonicIndex(m)), m);
});

import { pcName, playPrompt, friendlyName, setNaming, withNaming, getNaming } from './notes.ts';

test('nomenclatura: solfeo, letras y ambas', () => {
  assert.equal(pcName(7, 'solfege'), 'Sol');
  assert.equal(pcName(7, 'letters'), 'G');
  assert.equal(pcName(7, 'both'), 'Sol (G)');
  assert.equal(noteName(61, 'letters'), 'C♯4');
  assert.equal(noteName(69, 'both'), 'La4 (A4)');
  setNaming('letters');
  assert.equal(playPrompt(9), 'Toca la nota A');
  assert.equal(friendlyName(60), 'C central (C4)');
  setNaming('both');
  assert.equal(playPrompt(0), 'Toca un Do (C)');
  assert.equal(friendlyName(60), 'Do central (Do4) = C4');
  assert.equal(withNaming('solfege', () => pcName(2)), 'Re');
  assert.equal(getNaming(), 'both');
  setNaming('solfege');
});

import { vexName, setNaming as setNaming2 } from './notes.ts';

test('nombres como están escritos', () => {
  setNaming2('both');
  assert.equal(vexName('bb/4'), 'Si♭4 (B♭4)');
  assert.equal(vexName('f#/5'), 'Fa♯5 (F♯5)');
  assert.equal(vexName('c/4'), 'Do4 (C4)');
  setNaming2('solfege');
});
