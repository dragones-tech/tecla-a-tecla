import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateMelody } from './melody.ts';
import { whiteKeysBetween, diatonicIndex } from './notes.ts';

function seeded(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
}

const cases = [
  { position: whiteKeysBetween(60, 67), measures: 2, skips: false },
  { position: whiteKeysBetween(60, 67), measures: 2, skips: true },
  { position: whiteKeysBetween(67, 74), measures: 2, skips: true },
  { position: whiteKeysBetween(60, 72), measures: 4, skips: true },
];

test('melodías: dentro de la posición, empiezan y terminan en la tónica, compases completos', () => {
  for (const c of cases) {
    for (let s = 1; s < 200; s++) {
      const mel = generateMelody({ ...c, rng: seeded(s) });
      const tonicPc = c.position[0] % 12;
      assert.equal(mel[0].midi, c.position[0]);
      assert.equal(mel[mel.length - 1].midi % 12, tonicPc, `semilla ${s}`);
      for (const n of mel) assert.ok(c.position.includes(n.midi));
      assert.equal(mel.reduce((a, n) => a + n.beats, 0), c.measures * 4);
      const maxStep = c.skips ? 2 : 1;
      for (let i = 1; i < mel.length; i++) {
        const d = Math.abs(diatonicIndex(mel[i].midi) - diatonicIndex(mel[i - 1].midi));
        assert.ok(d <= maxStep, `salto de ${d} pasos (semilla ${s})`);
      }
    }
  }
});
