import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pedalStep, startPedal, type PedalState } from './pedal.ts';

const C = [60, 64, 67];
const F = [60, 65, 69];
const chords = [C, F];

/** Simula una secuencia de acciones y devuelve el estado y los errores. */
function run(actions: (['on' | 'off', number] | ['pedal', boolean])[]) {
  let s: PedalState = startPedal();
  const held = new Set<number>();
  let pedal = false;
  const errors: string[] = [];
  for (const a of actions) {
    if (a[0] === 'pedal') pedal = a[1];
    else if (a[0] === 'on') held.add(a[1]);
    else held.delete(a[1]);
    const r = pedalStep(s, chords, a[0] === 'pedal' ? { kind: 'pedal' } : { kind: a[0] === 'on' ? 'note-on' : 'note-off', midi: a[1] }, held, pedal);
    s = r.state;
    if (r.error) errors.push(r.error);
  }
  return { s, errors };
}
const play = (c: number[]) => c.map((m) => ['on', m] as ['on', number]);
const release = (c: number[]) => c.map((m) => ['off', m] as ['off', number]);

test('pedal sincopado bien hecho: acorde, pedal; acorde, arriba, abajo', () => {
  const { s, errors } = run([...play(C), ['pedal', true], ...release(C), ...play(F), ['pedal', false], ['pedal', true]]);
  assert.deepEqual(errors, []);
  assert.equal(s.phase, 'done');
});

test('pedal: fallos típicos', () => {
  // Levantar antes de tocar el acorde nuevo.
  let r = run([...play(C), ['pedal', true], ...release(C), ['pedal', false], ...play(F)]);
  assert.match(r.errors[0], /antes de tocar/);
  // Soltar el acorde antes de volver a pisar.
  r = run([...play(C), ['pedal', true], ...release(C), ...play(F), ['pedal', false], ...release(F)]);
  assert.match(r.errors[0], /antes de pisar/);
  // Empezar con el pedal pisado.
  r = run([['pedal', true], ...play(C)]);
  assert.match(r.errors[0], /pedal arriba/);
  // Tras un fallo se repite el acorde sin exigir el pedal pisado, y se puede terminar.
  r = run([...play(C), ['pedal', true], ...release(C), ['pedal', false], ...play(F), ...release(F), ...play(F), ['pedal', true]]);
  assert.equal(r.s.phase, 'done');
  assert.equal(r.s.mistakes, 1);
});
