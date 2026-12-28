import { test } from 'node:test';
import assert from 'node:assert/strict';
import { attackBeats, countLabel, evaluateTiming, evenness, instantHit, parsePattern, positions, totalBeats } from './rhythm.ts';

test('lectura de patrones', () => {
  const f = parsePattern('qd 8 qr h');
  assert.deepEqual(
    f.map((x) => [x.duration, x.dotted, x.rest, x.beats]),
    [
      ['q', true, false, 1.5],
      ['8', false, false, 0.5],
      ['q', false, true, 1],
      ['h', false, false, 2],
    ],
  );
  assert.equal(totalBeats(f), 5);
  assert.deepEqual(positions(f), [0, 1.5, 2, 3]);
  assert.throws(() => parsePattern('x'));
});

test('conteo en voz alta', () => {
  assert.equal(countLabel(0, 4), '1');
  assert.equal(countLabel(1.5, 4), 'y');
  assert.equal(countLabel(5, 4), '2');
  assert.equal(countLabel(2, 3), '3');
});

test('evaluación de tiempos', () => {
  const beatMs = 1000;
  const expected = [0, 1000, 2000, 3000];
  const r = evaluateTiming(
    expected,
    [
      { time: 20, midi: 60 }, // justo
      { time: 1100, midi: 60 }, // bien (100 ms tarde)
      { time: 2200, midi: 60 }, // desfasada
      { time: 2500, midi: 60 }, // de más
    ],
    { beatMs },
  );
  assert.deepEqual(
    r.hits.map((h) => h.status),
    ['perfect', 'good', 'off', 'miss'],
  );
  assert.equal(r.extras.length, 1);
  assert.equal(r.score, 0.5);
  assert.ok(r.meanDelta > 0);
});

test('con alturas, una nota equivocada cuenta como error', () => {
  const r = evaluateTiming(
    [0, 1000],
    [
      { time: 0, midi: 60 },
      { time: 1000, midi: 63 },
    ],
    { beatMs: 1000, pitches: [60, 62] },
  );
  assert.deepEqual(
    r.hits.map((h) => h.status),
    ['perfect', 'wrong'],
  );
});

test('una nota tocada no sirve para dos posiciones', () => {
  const r = evaluateTiming([0, 250], [{ time: 120, midi: 60 }], { beatMs: 500 });
  assert.equal(r.hits.filter((h) => h.status !== 'miss').length, 1);
});

test('regularidad', () => {
  assert.equal(evenness([0, 500, 1000, 1500]), 1);
  assert.ok(evenness([0, 300, 1000, 1200]) < 0.7);
});

test('acordes: cada nota se empareja con la pulsación de su misma altura', () => {
  const beatMs = 600;
  // Do-Mi-Sol a la vez, tocados en distinto orden y con pocos ms de diferencia.
  const r = evaluateTiming([1000, 1000, 1000], [
    { time: 1003, midi: 67 },
    { time: 1010, midi: 60 },
    { time: 1005, midi: 64 },
  ], { beatMs, pitches: [60, 64, 67] });
  assert.deepEqual(r.hits.map((h) => h.status), ['perfect', 'perfect', 'perfect']);
  const wrong = evaluateTiming([1000, 1000], [{ time: 1000, midi: 60 }, { time: 1000, midi: 65 }], { beatMs, pitches: [60, 64] });
  assert.deepEqual(wrong.hits.map((h) => h.status), ['perfect', 'wrong']);
});

test('tresillos y ligaduras', () => {
  const f = parsePattern('8t 8t 8t q~ q');
  assert.equal(totalBeats(f), 3);
  assert.deepEqual(f.map((x) => !!x.triplet), [true, true, true, false, false]);
  assert.equal(f[3].tie, true);
  assert.equal(f[4].tied, true);
  assert.deepEqual(attackBeats(f), [0, 1 / 3, 2 / 3, 1]);
  assert.deepEqual([0, 1 / 3, 2 / 3].map((p) => countLabel(p, 2, true)), ['tre', 'si', 'llo']);
});

test('instantHit: la nota más cercana, a tiempo, fuera o equivocada', () => {
  const exp = [
    { time: 0, midi: 60 },
    { time: 1000, midi: 62 },
    { time: 1000, midi: 67 },
  ];
  const taken = new Set<number>();
  assert.deepEqual(instantHit(exp, taken, { time: 30, midi: 60 }, 1000), { k: 0, delta: 30, tone: 'ok' });
  taken.add(0);
  // Acorde: gana la de la misma altura, aunque la otra esté igual de cerca.
  assert.equal(instantHit(exp, taken, { time: 1200, midi: 67 }, 1000)?.k, 2);
  assert.equal(instantHit(exp, taken, { time: 1200, midi: 67 }, 1000)?.tone, 'off');
  assert.equal(instantHit(exp, taken, { time: 990, midi: 64 }, 1000)?.tone, 'bad');
  // Fuera del margen: ninguna.
  assert.equal(instantHit(exp, taken, { time: 500, midi: 62 }, 1000), null);
});
