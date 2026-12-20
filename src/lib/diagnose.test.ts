import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diagnose, nearestGuide, strategy, reveal } from './diagnose.ts';
import { setNaming } from './notes.ts';

setNaming('solfege');

test('clave de Sol: línea por espacio, contar mal, octava, tecla negra', () => {
  const t = 67; // Sol4, 2.ª línea
  assert.equal(diagnose(t, 69, { clef: 'treble', exact: true }).kind, 'line-space'); // La4
  assert.match(diagnose(t, 69, { clef: 'treble', exact: true }).message, /una línea; La4 estaría en el espacio de encima/);
  assert.equal(diagnose(t, 71, { clef: 'treble', exact: true }).kind, 'count'); // Si4, 3.ª línea
  assert.equal(diagnose(t, 79, { clef: 'treble', exact: true }).kind, 'octave');
  assert.equal(diagnose(t, 68, { clef: 'treble', exact: true }).kind, 'semitone');
  assert.equal(diagnose(t, 84, { clef: 'treble', exact: true }).kind, 'other');
});

test('clave de Fa leída como clave de Sol', () => {
  // Sol2 en la 1.ª línea de la clave de Fa; en clave de Sol esa línea es Mi.
  const d = diagnose(43, 40, { clef: 'bass', exact: true });
  assert.equal(d.kind, 'clef');
  assert.match(d.message, /clave de Sol/);
  // En clave de Sol solo se busca la confusión si la lección mezcla claves.
  assert.notEqual(diagnose(64, 67, { clef: 'treble', exact: true }).kind, 'clef');
  assert.equal(diagnose(64, 67 - 12, { clef: 'treble', mixedClefs: true, exact: true }).kind, 'clef');
});

test('líneas adicionales y teclado sin pentagrama', () => {
  assert.equal(diagnose(57, 59, { clef: 'treble', exact: true }).kind, 'ledger'); // La3
  assert.equal(diagnose(62, 64, { clef: null }).kind, 'landmark');
  assert.match(diagnose(62, 64, { clef: null }).message, /grupo de 2/);
});

test('estrategia y respuesta', () => {
  assert.equal(nearestGuide(69, 'treble'), 67);
  assert.equal(nearestGuide(50, 'bass'), 48);
  assert.match(strategy(69, 'treble').message, /Sol4, en la 2\.ª línea/);
  assert.match(strategy(62, null).message, /Re está entre las 2 teclas negras/);
  assert.equal(reveal(69, 'treble', true), 'Es La4, en el 2.º espacio.');
  assert.equal(reveal(57, 'treble', true), 'Es La3, en la 2.ª línea adicional de abajo.');
});
