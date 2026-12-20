import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSE, type SightLesson } from './course.ts';
import { BEATS_PER_MEASURE, generateSight } from './sight.ts';

const lessons = COURSE.flatMap((u) => u.lessons).filter((l): l is SightLesson => l.type === 'sight');

test('primera vista: compases completos, dentro de la posición, acabando en la tónica', () => {
  assert.ok(lessons.length >= 16);
  for (const l of lessons) {
    let seed = 7;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 60; i++) {
      const p = generateSight({ ...l.sight, rng });
      const beats = BEATS_PER_MEASURE[l.sight.time];
      assert.equal(p.measures.length, l.sight.measures, l.id);
      for (const m of [...p.measures, ...(p.left ?? [])])
        assert.ok(Math.abs(m.reduce((a, n) => a + n.beats, 0) - beats) < 1e-6, `${l.id}: compás incompleto`);
      const notes = p.measures.flat().filter((n) => n.midi !== null);
      for (const n of notes) assert.ok(l.sight.position.includes(n.midi!), `${l.id}: ${n.midi} fuera de la posición`);
      assert.equal(notes[notes.length - 1].midi! % 12, l.sight.position[0] % 12, `${l.id}: no acaba en la tónica`);
      assert.notEqual(p.measures[0][0].midi, null, `${l.id}: empieza con silencio`);
      if (l.sight.left) {
        assert.equal(p.left!.length, p.measures.length);
        const last = p.left![p.left!.length - 1];
        assert.equal(last[0].midi! % 12, l.sight.position[0] % 12, `${l.id}: la izquierda no acaba en la tónica`);
      }
    }
  }
});
