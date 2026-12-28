import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeTake, isClean, matchTake, type Combo, type NoteHit } from './technique.ts';

// Cinco dedos de la derecha, negras: Do Re Mi Fa Sol.
const scale: Combo = {
  id: 't',
  title: 't',
  source: 't',
  hands: 'right',
  stage: 1,
  bpm: [60, 120],
  steps: [60, 62, 64, 65, 67].map((midi, i) => ({ notes: [{ midi, finger: i + 1, hand: 0 }], beats: 1 })),
};
const take = (ons: number[], vels: number[], gap = 0) => ons.map((on, i) => [{ on, velocity: vels[i], off: (ons[i + 1] ?? on + 500) + gap } as NoteHit]);

test('regular, ligado y con un dedo débil', () => {
  const a = analyzeTake(scale, take([0, 500, 1000, 1500, 2000], [80, 80, 80, 40, 80], 20));
  assert.ok(a.evenness > 0.99);
  assert.deepEqual(a.weakest, { hand: 0, finger: 4 });
  assert.deepEqual(a.legato, { ok: 4, cut: 0, blurred: 0 });
});

test('irregular y cortado', () => {
  const a = analyzeTake(scale, take([0, 300, 1000, 1200, 2000], [80, 80, 80, 80, 80], -200));
  assert.ok(a.evenness < 0.8);
  assert.equal(a.legato!.cut, 4);
  assert.equal(a.weakest, null);
});

test('nota sostenida soltada antes de tiempo', () => {
  const held: Combo = { ...scale, holds: [{ midi: 60, hand: 0, from: 0, to: 4 }] };
  const hits = take([0, 500, 1000, 1500, 2000], [80, 80, 80, 80, 80]);
  hits[0][0].off = 900;
  assert.equal(analyzeTake(held, hits).holdsBroken, 1);
  hits[0][0].off = 2100;
  assert.equal(analyzeTake(held, hits).holdsBroken, 0);
});

test('con metrónomo: emparejar, faltas y notas de más', () => {
  const ev = [60, 62, 64, 65, 67].map((midi, i) => ({ midi, on: 1000 + i * 500 + 10, velocity: 70, off: 1000 + i * 500 + 480 }));
  const m = matchTake(scale, ev, 1000, 500);
  assert.equal(m.missing, 0);
  assert.equal(m.extra, 0);
  assert.equal(m.onTime, 5);
  assert.ok(isClean(m, analyzeTake(scale, m.hits)));
  const m2 = matchTake(scale, [...ev.slice(0, 3), { midi: 69, on: 2510, velocity: 70 }], 1000, 500);
  assert.equal(m2.missing, 2);
  assert.equal(m2.extra, 1);
});
