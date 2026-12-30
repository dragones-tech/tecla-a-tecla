import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GYM_SONGS, READING_DRILLS, pickNote, stepGroup, warmupFor } from './gym.ts';
import { diatonicIndex } from './notes.ts';
import { getPiece } from './pieces.ts';
import { COURSE } from './course.ts';
import { xpFor } from './progress.ts';

const rng = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

test('paso o salto: tres notas, cada una a una 2.ª o 3.ª de la anterior, dentro del rango', () => {
  const r = rng();
  for (const d of READING_DRILLS.filter((x) => x.mode === 'step'))
    for (let i = 0; i < 200; i++) {
      const g = stepGroup(d.pool[Math.floor(r() * d.pool.length)], d.pool, r);
      assert.equal(g.length, 3);
      for (let k = 1; k < 3; k++) {
        const s = Math.abs(diatonicIndex(g[k]) - diatonicIndex(g[k - 1]));
        assert.ok(s === 1 || s === 2);
        assert.ok(g[k] >= Math.min(...d.pool) && g[k] <= Math.max(...d.pool));
      }
    }
});

test('nota rápida: nunca la misma dos veces y las falladas salen más', () => {
  const pool = READING_DRILLS[0].pool;
  const r = rng(7);
  const boost = new Map([[pool[3], 5]]);
  let prev: number | null = null;
  let hits = 0;
  for (let i = 0; i < 400; i++) {
    const n = pickNote(pool, 'treble', {}, boost, prev, r);
    assert.notEqual(n, prev);
    if (n === pool[3]) hits++;
    prev = n;
  }
  assert.ok(hits > 400 / pool.length);
});

test('las canciones del gimnasio existen y sus frases caben', () => {
  for (const s of GYM_SONGS) {
    const p = getPiece(s.piece);
    for (const [a, b] of s.phrases) assert.ok(getPiece(`${s.piece}@${a}-${b}`).measures.length === b - a + 1);
    assert.equal(s.phrases[s.phrases.length - 1][1], p.measures.length);
  }
});

test('calentar la lectura: las lecciones de leer notas y piezas tienen notas', () => {
  let n = 0;
  for (const u of COURSE)
    for (const l of u.lessons) {
      const w = warmupFor(l);
      if (!w) continue;
      n++;
      assert.ok(w.pool.length > 0, l.id);
    }
  assert.ok(n > 10);
});

test('el gimnasio da poca XP fija', () => {
  assert.equal(xpFor({ lessonId: 'gym:note:treble', total: 30, firstTryCorrect: 30, answers: [] }), 3);
});

test('desde la nota guía: la guía más cercana (otra), a una 5.ª como mucho, en todo el rango de cada juego', async () => {
  const { guideGroup, READING_DRILLS } = await import('./gym.ts');
  const { GUIDES } = await import('./diagnose.ts');
  const { diatonicIndex } = await import('./notes.ts');
  assert.deepEqual(guideGroup(69, 'treble'), [67, 69]); // La4: desde Sol4
  assert.deepEqual(guideGroup(67, 'treble'), [72, 67]); // Sol4 es guía: desde Do5 (otra guía)
  for (const d of READING_DRILLS.filter((x) => x.mode === 'guide')) {
    const clef = d.clef as 'treble' | 'bass';
    for (const m of d.pool) {
      const [g, t] = guideGroup(m, clef);
      assert.ok(GUIDES[clef].includes(g) && g !== t && t === m);
      assert.ok(Math.abs(diatonicIndex(g) - diatonicIndex(t)) <= 4, `${d.id}: ${m}`);
    }
  }
});
