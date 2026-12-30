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
  assert.equal(strategy(69, 'treble').message, 'Desde la guía Sol4 (la 2.ª línea): sube un paso ↑, línea → espacio, la tecla de al lado.');
  assert.match(strategy(62, null).message, /Re está entre las 2 teclas negras/);
  assert.equal(reveal(69, 'treble', true), 'Es La4, en el 2.º espacio.');
  assert.equal(reveal(57, 'treble', true), 'Es La3, en la 2.ª línea adicional de abajo.');
});

test('pista por distancias: corta, desde la nota anterior o la guía, y alteraciones', async () => {
  const { readingHint, distanceHow } = await import('./diagnose.ts');
  // Mi4 → Fa4 (paso); tocó Sol4 (un salto).
  assert.deepEqual(readingHint({ midi: 65, vex: 'f/4' }, 67, 'treble', { midi: 64, vex: 'e/4' }), {
    title: 'Desde Mi4: sube un paso ↑',
    detail: 'Línea → espacio, la tecla de al lado. Tocaste Sol4: subiste un salto.',
  });
  assert.equal(readingHint({ midi: 67, vex: 'g/4' }, 62, 'treble', { midi: 64, vex: 'e/4' }).detail, 'Línea → línea, salta 1 tecla. Tocaste Re4: bajaste un paso.');
  assert.equal(readingHint({ midi: 64, vex: 'e/4' }, 65, 'treble', { midi: 64, vex: 'e/4' }).title, 'Desde Mi4: se repite =');
  // Lejos de la anterior (más de una 5.ª): desde la nota guía más cercana (Fa5).
  assert.deepEqual(readingHint({ midi: 81, vex: 'a/5' }, 79, 'treble', { midi: 60, vex: 'c/4' }), {
    title: 'Desde la guía Fa5: sube un salto ↑',
    detail: 'Fa5 está en la 5.ª línea; línea → línea, salta 1 tecla. Tocaste Sol5.',
  });
  assert.equal(readingHint({ midi: 67, vex: 'g/4' }, 69, 'treble').title, 'Es una nota guía');
  // La letra bien, sin la alteración.
  assert.deepEqual(readingHint({ midi: 66, vex: 'f/4' }, 65, 'treble', { midi: 67, vex: 'g/4' }), {
    title: 'Lleva ♯: la tecla negra de la derecha',
    detail: 'Tocaste Fa4: la nota está bien, pero mira la armadura.',
  });
  assert.equal(readingHint({ midi: 70, vex: 'bb/4' }, 71, 'treble').title, 'Lleva ♭: la tecla negra de la izquierda');
  assert.equal(readingHint({ midi: 72, vex: 'c/5' }, 60, 'treble').title, 'Otra octava: más arriba ↑');
  // Los títulos caben de un vistazo.
  for (const h of [readingHint({ midi: 81, vex: 'a/5' }, 61, 'treble', { midi: 60, vex: 'c/4' }), readingHint({ midi: 47 }, 30, 'bass')])
    assert.ok(h.title.length <= 40, h.title);
  assert.equal(distanceHow(4, true), 'línea → línea, salta 3 teclas');
  assert.equal(distanceHow(3, false), 'línea → espacio, salta 2 teclas');
});

test('distancias grandes: octava y más', async () => {
  const { distanceName } = await import('./diagnose.ts');
  assert.equal(distanceName(7), 'una octava');
  assert.equal(distanceName(-13), 'más de una octava');
  assert.equal(distanceName(4), 'una 5.ª');
});
