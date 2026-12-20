import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demoEvents } from './demoEvents.ts';

test('ejemplo: ligaduras sostenidas, dinámica para las dos manos y acompañamiento más suave', () => {
  const right = [
    { midis: [67], beats: 1, dynamic: 'f' as const },
    { midis: [72], beats: 1, tie: true },
    { midis: [], beats: 2, tied: true },
    { midis: [], beats: 1 },
    { midis: [74], beats: 1, dynamic: 'p' as const },
  ];
  const left = [
    { midis: [48, 55], beats: 4 },
    { midis: [43], beats: 2 },
  ];
  const ev = demoEvents([right, left]);
  assert.deepEqual(
    ev.map((e) => [e.tag, e.beat, e.beats]),
    [
      ['0:0', 0, 1],
      ['1:0', 0, 4],
      ['0:1', 1, 3],
      ['0:4', 5, 1],
      ['1:1', 4, 2],
    ].sort((a, b) => (a[1] as number) - (b[1] as number)),
  );
  const vel = Object.fromEntries(ev.map((e) => [e.tag, e.velocity]));
  assert.equal(vel['0:0'], 94);
  assert.ok(vel['1:0'] < vel['0:0'], 'la izquierda, más suave');
  assert.ok(vel['0:4'] < vel['0:1'], 'el piano después del forte');
});
