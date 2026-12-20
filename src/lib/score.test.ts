import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseScore, evaluateDynamics, toEvents } from './score.ts';
import { PIECES } from './pieces.ts';
import { TERMS } from './terms.ts';
import { ALL_LESSONS } from './course.ts';

test('lee la partitura en texto', () => {
  const [m1, m2] = parseScore('| c4:h:p:1 f#4:< bb3:8:! r:8 | r:w |', 4, 'treble');
  assert.deepEqual(
    m1.map((n) => [n.midi, n.vex, n.duration, n.beats]),
    [
      [60, 'c/4', 'h', 2],
      [66, 'f#/4', 'q', 1],
      [58, 'bb/3', '8', 0.5],
      [null, 'b/4', '8', 0.5],
    ],
  );
  assert.equal(m1[0].dynamic, 'p');
  assert.equal(m1[0].finger, 1);
  assert.equal(m1[1].hairpinStart, '<');
  assert.equal(m1[2].hairpinEnd, true);
  assert.equal(m2[0].beats, 4);
  assert.throws(() => parseScore('| c4 d4 e4 |', 4, 'treble'), /3 pulsos/);
  assert.throws(() => parseScore('| c4:zz c4 c4 c4 |', 4, 'treble'), /Marca desconocida/);
});

test('todas las piezas y términos del curso existen y las horquillas se cierran', () => {
  for (const l of ALL_LESSONS) {
    if (l.type === 'piece') for (const id of l.pieces) assert.ok(getPiece(id), id);
    if (l.type === 'term') for (const id of l.terms) assert.ok(TERMS[id], id);
  }
  for (const p of Object.values(PIECES)) {
    let open = false;
    for (const n of p.measures.flat()) {
      if (n.hairpinEnd) {
        assert.ok(open, `${p.id}: horquilla cerrada sin abrir`);
        open = false;
      }
      if (n.hairpinStart) {
        assert.ok(!open, `${p.id}: horquilla abierta dos veces`);
        open = true;
      }
    }
    assert.ok(!open, `${p.id}: horquilla sin cerrar`);
  }
});

test('la partitura compartida: 8 compases, de Sol3 a Mi5', () => {
  const p = PIECES['escala-do-sostenuto'];
  assert.equal(p.measures.length, 8);
  const midis = p.measures.flat().flatMap((n) => (n.midi === null ? [] : [n.midi]));
  assert.equal(Math.min(...midis), 55);
  assert.equal(Math.max(...midis), 76);
  assert.deepEqual(
    p.measures.flat().filter((n) => n.dynamic).map((n) => n.dynamic),
    ['p', 'f', 'p', 'f'],
  );
});

test('dinámica: se compara la fuerza entre secciones y en las horquillas', () => {
  const [a, b] = parseScore('| c4:p d4 e4 f4 | c4:f d4 e4 f4 |', 4, 'treble');
  const notes = [...a, ...b];
  assert.equal(evaluateDynamics(notes, [40, 42, 38, 40, 90, 92, 88, 95])[0].ok, true);
  assert.equal(evaluateDynamics(notes, [70, 72, 70, 71, 75, 74, 73, 76])[0].ok, false);
  assert.equal(evaluateDynamics(notes, [90, 90, 90, 90, 40, 40, 40, 40])[0].ok, false);

  const cresc = parseScore('| c4:p:< d4 e4 f4 | g4:w:f:! |', 4, 'treble').flat();
  const checks = evaluateDynamics(cresc, [40, 55, 70, 85, 100]);
  assert.deepEqual(
    checks.map((c) => [c.label, c.ok]),
    [
      ['p → f', true],
      ['crescendo', true],
    ],
  );
  assert.equal(evaluateDynamics(cresc, [60, 60, 60, 60, 60]).every((c) => !c.ok), true);
});

test('acordes y manos juntas: se agrupan por el momento en que empiezan', () => {
  const [chord] = parseScore('| c3+e3+g3:h b2+f3+g3:h |', 4, 'bass');
  assert.deepEqual(chord[0].midis, [48, 52, 55]);
  assert.deepEqual(chord[1].vexes, ['b/2', 'f/3', 'g/3']);
  const p = PIECES['oda-manos'];
  const events = toEvents([p.measures.flat(), p.left!.flat()]);
  assert.deepEqual(events[0].midis, [64, 48, 52, 55]);
  assert.deepEqual(events[1].midis, [64]);
  // Compás 4: Mi con puntillo (pulso 12), Re corchea (13,5), Re blanca (14).
  assert.deepEqual(
    events.filter((e) => e.beat >= 12 && e.beat < 16).map((e) => e.beat),
    [12, 13.5, 14],
  );
});

test('piezas a dos manos: posición de Do y espejo en el movimiento contrario', () => {
  for (const p of Object.values(PIECES)) {
    // Solo las piezas de la posición de Do (las de otras tonalidades llevan armadura).
    // Repertorio de las etapas 3 y 4 en Do mayor (Burgmüller, Schumann, Clementi, Bach) y Hanon: fuera de la posición de Do.
    if (!p.left || p.key || p.id.startsWith('hanon-') || ['candeur', 'melodie', 'petite-reunion', 'progres', 'clementi-36-1', 'bwv-939'].includes(p.id)) continue;
    for (const n of p.measures.flat()) if (n.midi !== null) assert.ok(n.midi >= 55 && n.midi <= 69, `${p.id} derecha`);
    for (const n of p.left.flat()) for (const m of n.midis) assert.ok(m >= 47 && m <= 57, `${p.id} izquierda`);
  }
  for (const id of ['contrario', 'contrario-2']) {
    const p = PIECES[id];
    const r = p.measures.flat();
    const l = p.left!.flat();
    assert.equal(r.length, l.length);
    r.forEach((n, i) => assert.equal(n.finger ?? null, l[i].finger ?? null, `${id}: dedo ${i}`));
  }
});

import { getPiece, slicePiece } from './pieces.ts';

test('fragmentos para arreglar un compás', () => {
  const p = PIECES['oda-manos'];
  const one = slicePiece(p, 5, 5);
  assert.equal(one.title, 'Compás 6');
  assert.equal(one.measures.length, 1);
  assert.equal(one.left!.length, 1);
  assert.deepEqual(one.measures[0], p.measures[5]);
  const join = slicePiece(p, 4, 5, 'right');
  assert.equal(join.title, 'Compases 5–6 · mano derecha');
  assert.equal(join.left, undefined);
  const left = slicePiece(p, 5, 5, 'left');
  assert.equal(left.clef, 'bass');
  assert.deepEqual(left.measures[0], p.left![5]);
});

import { majorChord } from './harmony.ts';
import type { Tonic } from './theory.ts';

test('cadencias I–IV–V–I: acordes, estados y bajo correctos', () => {
  const keys: [string, Tonic, Tonic, Tonic][] = [
    ['do', 'C', 'F', 'G'],
    ['sol', 'G', 'C', 'D'],
    ['re', 'D', 'G', 'A'],
    ['fa', 'F', 'A', 'C'],
    ['la', 'A', 'D', 'E'],
  ];
  for (const [id, I, IV, V] of keys) {
    const p = PIECES[`cadencia-${id}`];
    // Fa mayor: el IV es Si♭ mayor, que no está entre las tónicas de theory.ts; se comprueba aparte.
    const plan: [Tonic | null, number][] = [
      [I, 0],
      [id === 'fa' ? null : IV, 2],
      [V, 1],
      [I, 0],
    ];
    plan.forEach(([tonic, inversion], i) => {
      const rh = p.measures[i][0].midis;
      const lh = p.left![i][0].midis;
      assert.equal(rh.length, 3, `${p.id} ${i}`);
      assert.ok(rh[2] - rh[0] < 12, `${p.id} ${i}: posición cerrada`);
      if (tonic) {
        const c = majorChord(tonic);
        assert.deepEqual(rh.map((m) => m % 12), [...c.pcs.slice(inversion), ...c.pcs.slice(0, inversion)], `${p.id} ${i}`);
        assert.equal(lh[0] % 12, c.pcs[0], `${p.id} ${i}: bajo`);
      }
      assert.ok(lh[0] < rh[0], `${p.id} ${i}: la izquierda por debajo`);
    });
    // I y IV comparten la nota de abajo (la tónica se queda quieta).
    assert.equal(p.measures[0][0].midis[0], p.measures[1][0].midis[0], `${p.id}: tónica común`);
  }
  assert.deepEqual(PIECES['cadencia-fa'].measures[1][0].midis.map((m) => m % 12), [5, 10, 2], 'Fa: IV = Si♭ mayor, 2.ª inv.');
  assert.equal(PIECES['cadencia-fa'].left![1][0].midis[0] % 12, 10);
});

test('minuetos: 32 compases de 3/4 y armadura', () => {
  for (const id of ['minueto-sol', 'minueto-sol-menor']) {
    const p = PIECES[id];
    assert.equal(p.measures.length, 32, id);
    assert.equal(p.left!.length, 32, id);
  }
  assert.equal(PIECES['minueto-sol'].key, 'G');
  assert.equal(PIECES['minueto-sol-menor'].key, 'Gm');
  // Sol menor: Si♭ y Mi♭, y semicorcheas en el compás 31.
  assert.equal(PIECES['minueto-sol-menor'].measures[0][0].midi, 82);
  assert.deepEqual(PIECES['minueto-sol-menor'].measures[30].map((n) => n.duration), ['8', '16', '16', 'q', 'q']);
});

test('fragmentos de una pieza para las lecciones', () => {
  const r = getPiece('minueto-sol@5-8:left');
  assert.equal(r.title, 'Minueto en Sol · compases 5–8 · mano izquierda');
  assert.equal(r.clef, 'bass');
  assert.equal(r.measures.length, 4);
  assert.equal(r.firstMeasure, 5);
  assert.equal(r.left, undefined);
  const both = getPiece('minueto-sol@17-32');
  assert.equal(both.measures.length, 16);
  assert.equal(both.left!.length, 16);
  // Un compás dentro del fragmento conserva su número real.
  assert.equal(slicePiece(both, 2, 2).title, 'Compás 19');
  assert.equal(getPiece('minueto-sol'), PIECES['minueto-sol']);
  assert.throws(() => getPiece('minueto-sol@30-34'));
  assert.throws(() => getPiece('no-existe'));
});

test('ligaduras de prolongación', () => {
  const [m1, m2] = parseScore('| c4:h e4:h:~ | e4:q d4:q c4:h |', 4, 'treble');
  assert.equal(m1[1].tie, true);
  assert.equal(m2[0].tied, true, 'la continuación, tras la barra');
  const ev = toEvents([[...m1, ...m2]]);
  assert.deepEqual(ev.map((e) => e.beat), [0, 2, 5, 6], 'la nota ligada no se vuelve a tocar');
  assert.throws(() => parseScore('| c4:h:~ d4:h |', 4, 'treble'), /ligadura/);
  // La Musette: Re ligado del compás 13 al 14.
  const mu = PIECES['musette-re'];
  assert.equal(mu.measures[12][3].tie, true);
  assert.equal(mu.measures[13][0].tied, true);
  // Un fragmento que empieza en la continuación la toca; uno que acaba en la ligadura la quita.
  assert.equal(getPiece('musette-re@14-16').measures[0][0].tied, false);
  assert.equal(getPiece('musette-re@9-13').measures[4][3].tie, false);
  assert.equal(PIECES['musette-re'].measures[13][0].tied, true, 'el original no cambia');
});

import { scalePiece } from './pieces.ts';
import { scaleExercise } from './theory.ts';

test('escalas a dos octavas y manos juntas', () => {
  const c = scaleExercise('C', 'right', 2);
  assert.equal(c.notes.length, 29);
  assert.deepEqual([c.notes[0].midi, c.notes[14].midi, c.notes[28].midi], [60, 84, 60]);
  assert.equal(c.fingers[14], 5, 'el 5 solo arriba del todo');
  const f = scaleExercise('F', 'right', 2);
  assert.equal(f.notes[3].vex, 'bb/4');
  assert.equal(f.fingers[3], 4, 'Fa mayor: el 4 en el Si♭');
  for (const t of ['C', 'G', 'D', 'A', 'F'] as const) {
    const p = scalePiece(t, 2);
    assert.equal(p.measures.length, 8);
    const ev = toEvents([p.measures.flat(), p.left!.flat()]);
    assert.equal(ev.length, 29, `${t}: las dos manos a la vez en cada nota`);
    assert.ok(ev.every((e) => e.midis.length === 2 && (e.midis[0] - e.midis[1]) % 12 === 0), `${t}: movimiento paralelo`);
  }
  assert.equal(scalePiece('C', 1).measures.length, 4);
});

test('Hanon 1–10: compases completos, manos a una octava y la derecha en clave de Fa abajo', () => {
  for (let n = 1; n <= 10; n++) {
    const p = PIECES[`hanon-${n}`];
    assert.equal(p.measures.length, p.left!.length);
    // Las dos manos tocan la misma figura una octava aparte.
    p.measures.flat().forEach((r, i) => assert.equal(r.midi! - p.left!.flat()[i].midi!, 12, `hanon-${n} nota ${i}`));
    assert.equal(p.rightClefs![0], 'bass');
    assert.ok(p.rightClefs!.includes('treble'));
  }
});

test('ligadura de un acorde a una sola de sus notas: esa nota no se vuelve a tocar', () => {
  const [m] = parseScore('f4+a4+d5:h:~ d5:8t f5:8t e5:8t d5:8t c5:8t b4:8t', 4, 'treble');
  assert.equal(m[1].tied, true);
  assert.equal(m[2].tied, undefined);
  assert.throws(() => parseScore('f4+a4:h:~ d5:h', 4, 'treble'), /no llega/);
});

test('canción para piano y voz: la letra va en las notas cantadas y el fragmento conserva la voz', () => {
  const p = getPiece('cuna-brahms');
  const sung = p.vocal!.flat().filter((n) => n.midis.length && !n.tied && !n.grace);
  assert.equal(sung[0].lyric, 'Gu-');
  assert.equal(sung[sung.length - 1].lyric, 'weckt.');
  const frag = getPiece('cuna-brahms@3-4:right');
  assert.equal(frag.vocal!.length, 2);
  assert.equal(frag.measures.length, 2);
  assert.equal(frag.vocal![0].filter((n) => n.lyric).map((n) => n.lyric).join(' '), 'Gu- ten');
});

test('ligadura de una voz: la nota sigue sonando mientras la otra voz se mueve', async () => {
  const { demoEvents } = await import('./demoEvents.ts');
  // Do5 blanca arriba; abajo, Mi4 y Fa4 corcheas y Sol4 negra.
  const [m] = parseScore('| c5~+e4:8 c5+f4:8 g4:q r:h |', 4, 'treble');
  assert.deepEqual(m[1].held, [72]);
  assert.ok(!m[1].tied);
  const ev = toEvents([m]);
  assert.deepEqual(ev.map((e) => e.midis), [[72, 64], [65], [67]]);
  const demo = demoEvents([m]);
  assert.deepEqual(demo.map((e) => [e.midis, e.beat, e.beats]), [[[72], 0, 1], [[64], 0, 0.5], [[65], 0.5, 0.5], [[67], 1, 1]]);
  // Una nota repetida sin ~ se vuelve a tocar.
  const [r] = parseScore('| c5+e4:8 c5+f4:8 g4:q r:h |', 4, 'treble');
  assert.deepEqual(toEvents([r]).map((e) => e.midis), [[72, 64], [72, 65], [67]]);
  assert.throws(() => parseScore('| c5~+e4:8 d5+f4:8 g4:q r:h |', 4, 'treble'), /ligadura/);
});
