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

test('pista por distancias: desde la nota anterior, desde la nota guía y alteraciones', async () => {
  const { readingHint, distanceHow } = await import('./diagnose.ts');
  // Mi4 → Fa4 (paso); tocó Sol4 (un salto).
  const h = readingHint({ midi: 65, vex: 'f/4' }, 67, 'treble', { midi: 64, vex: 'e/4' });
  assert.match(h, /^Tocaste Sol4: subiste un salto \(3\.ª\)\. Desde Mi4, la nota escrita sube un paso \(2\.ª\), de la línea al espacio de al lado: la tecla blanca de al lado\.$/);
  // Bajó en vez de subir.
  assert.match(readingHint({ midi: 67, vex: 'g/4' }, 62, 'treble', { midi: 64, vex: 'e/4' }), /bajaste un paso.*sube un salto \(3\.ª\), de línea a línea: deja 1 tecla blanca en medio/);
  // Repetida.
  assert.match(readingHint({ midi: 64, vex: 'e/4' }, 65, 'treble', { midi: 64, vex: 'e/4' }), /la nota escrita se repite/);
  // Lejos de la anterior (más de una 5.ª): desde la nota guía más cercana (Fa5).
  assert.match(readingHint({ midi: 81, vex: 'a/5' }, 79, 'treble', { midi: 60, vex: 'c/4' }), /nota guía más cercana: Fa5, en la 5\.ª línea\. Desde ahí, la nota sube un salto \(3\.ª\)/);
  // Sin nota anterior y la buscada es una guía.
  assert.match(readingHint({ midi: 67, vex: 'g/4' }, 69, 'treble'), /Es una de tus notas guía/);
  // La letra bien, sin la alteración de la armadura.
  assert.match(readingHint({ midi: 66, vex: 'f/4' }, 65, 'treble', { midi: 67, vex: 'g/4' }), /lleva sostenido \(por la armadura\): la tecla negra de la derecha/);
  assert.match(readingHint({ midi: 70, vex: 'bb/4' }, 71, 'treble'), /lleva bemol: la tecla negra de la izquierda/);
  // Octava.
  assert.match(readingHint({ midi: 72, vex: 'c/5' }, 60, 'treble'), /la octava no.*más arriba/);
  // Distancias más grandes.
  assert.equal(distanceHow(4, true), 'de línea a línea: deja 3 teclas blancas en medio');
  assert.equal(distanceHow(3, false), 'de la línea a un espacio: deja 2 teclas blancas en medio');
});

test('distancias grandes: octava y más', async () => {
  const { distanceName } = await import('./diagnose.ts');
  assert.equal(distanceName(7), 'una octava');
  assert.equal(distanceName(-13), 'más de una octava');
  assert.equal(distanceName(4), 'una 5.ª');
});
