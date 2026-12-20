import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSE, type AnalysisLesson, type EarLesson } from './course.ts';
import { buildQuestions as questionsFor } from './exercise.ts';
import { foreignNotes, modulationPhrase, parseKey, playbackMelody, targetKey, voiceAll, type Modulation } from './analysis.ts';
import { majorScale } from './theory.ts';

const PC: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const vexMidi = (v: string) => {
  const m = /^([a-g])(##|#|bb|b)?\/(\d)$/.exec(v)!;
  const alt = { '': 0, '#': 1, '##': 2, b: -1, bb: -2 }[m[2] ?? '']!;
  return (Number(m[3]) + 1) * 12 + PC[m[1]] + alt;
};
let seed = 11;
const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

test('análisis: cada nota escrita es la tecla que suena, y el acorde es el de su grado', () => {
  const lessons = COURSE.flatMap((u) => u.lessons).filter((l): l is AnalysisLesson => l.type === 'analysis');
  assert.ok(lessons.length >= 8);
  for (const l of lessons)
    for (let i = 0; i < 20; i++)
      for (const q of questionsFor(l, {}, rng) as any[]) {
        assert.ok(q.options.some((o: any) => o.value === q.answer), l.id);
        for (const c of q.chords) {
          for (const n of [c.bass, ...c.upper]) assert.equal(vexMidi(n.vex), n.midi, `${l.id}: ${n.vex} ≠ ${n.midi}`);
          assert.equal(c.upper.length, 3);
          assert.ok(c.upper[0].midi < c.upper[1].midi && c.upper[1].midi < c.upper[2].midi && c.upper[2].midi - c.upper[0].midi < 12, `${l.id}: no es posición cerrada`);
          // Las notas de la derecha son del acorde: fundamental, tercera y quinta (o tercera, quinta y séptima en V7).
          const scale = majorScale(c.key.tonic, 4, c.key.minor ? 'harmonic' : 'major').slice(0, 7).map((n) => n.midi % 12);
          const d = scale.indexOf(c.bass.midi % 12);
          const want = (c.numeral === 'V7' ? [2, 4, 6] : [0, 2, 4]).map((x) => scale[(d + x) % 7]);
          assert.deepEqual(new Set(c.upper.map((n: any) => n.midi % 12)), new Set(want), `${l.id}: ${c.numeral}`);
        }
      }
});

test('modulación: la alteración nueva aparece y la frase acaba en la tónica de destino', () => {
  for (const home of ['C', 'G', 'F', 'D', 'Bb'])
    for (const m of ['stay', 'dominant', 'subdominant', 'relative'] as Modulation[]) {
      const k = parseKey(home);
      const chords = voiceAll(modulationPhrase(k, m));
      const t = targetKey(k, m);
      assert.equal(chords[7].bass.midi % 12, majorScale(t.tonic, 4)[0].midi % 12, `${home} ${m}`);
      assert.equal(foreignNotes(k, chords).length > 0, m !== 'stay', `${home} ${m}`);
      // Saltos razonables en la derecha: nadie salta más de una quinta.
      for (let i = 1; i < 8; i++) for (let j = 0; j < 3; j++) assert.ok(Math.abs(chords[i].upper[j].midi - chords[i - 1].upper[j].midi) <= 7, `${home} ${m} ${i}`);
    }
});

test('oído: melodías para repetir en la escala, acabando en la tónica', () => {
  const lessons = COURSE.flatMap((u) => u.lessons).filter((l): l is EarLesson => l.type === 'ear' && l.mode === 'playback');
  assert.ok(lessons.length >= 4);
  for (const key of ['C', 'G', 'Am', 'Dm']) {
    const k = parseKey(key);
    const scale = majorScale(k.tonic, 3, k.minor ? 'natural' : 'major').map((n) => n.midi);
    for (let i = 0; i < 200; i++) {
      const mel = playbackMelody(k, scale[0], 6, true, rng);
      assert.equal(mel.length, 6);
      for (const n of mel) assert.ok(scale.includes(n), `${key}: ${n}`);
      assert.equal(mel[mel.length - 1] % 12, scale[0] % 12);
      for (let j = 1; j < mel.length; j++) assert.ok(Math.abs(scale.indexOf(mel[j]) - scale.indexOf(mel[j - 1])) <= 2);
    }
  }
  for (const l of lessons) for (const q of questionsFor(l, {}, rng) as any[]) assert.equal(q.melody.length, l.notes);
});
