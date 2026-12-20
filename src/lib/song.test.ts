import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chordCovered, chordHand, defaultVoicing, inChord, parseChords, roleCovered, transposeSymbol } from './song.ts';
import { PIECES } from './pieces.ts';
import { onsets } from './score.ts';
import { parseSymbol, symbolPcs } from './harmony.ts';
import { pitchClass } from './notes.ts';

test('el cifrado se reparte por compás, o con @ en la negra que se diga', () => {
  assert.deepEqual(parseChords('| C | G7 C | F@1 C@4 |', [4, 4, 4]), [
    [{ offset: 0, symbol: 'C' }],
    [
      { offset: 0, symbol: 'G7' },
      { offset: 2, symbol: 'C' },
    ],
    [
      { offset: 0, symbol: 'F' },
      { offset: 3, symbol: 'C' },
    ],
  ]);
  assert.throws(() => parseChords('| C | G7 |', [4]));
  assert.throws(() => parseChords('| H |', [4]));
});

test('la posición por defecto es la de Do de los métodos para adultos', () => {
  assert.deepEqual(defaultVoicing('C'), [48, 52, 55]); // Do–Mi–Sol
  assert.deepEqual(defaultVoicing('G7'), [47, 53, 55]); // Si–Fa–Sol
  assert.deepEqual(defaultVoicing('F'), [48, 53, 57]); // Do–Fa–La
});

test('el acorde vale en cualquier posición; la séptima, sin la quinta', () => {
  assert.ok(chordCovered('C', [52, 55, 60])); // 1.ª inversión
  assert.ok(chordCovered('C', [36, 64, 67]));
  assert.ok(!chordCovered('C', [48, 52]));
  assert.ok(chordCovered('G7', [47, 53, 55]));
  assert.ok(!chordCovered('G7', [43, 47, 50])); // G sin la séptima
  assert.ok(inChord('G7', 50) && !inChord('C', 50));
});

test('la mano del cifrado: un acorde por letra, hasta la siguiente', () => {
  const { notes, symbols, sizes } = chordHand(parseChords('| C | G7 C |', [4, 4]), [4, 4]);
  assert.deepEqual(symbols, ['C', 'G7', 'C']);
  assert.deepEqual(
    notes.map((n) => n.beats),
    [4, 2, 2],
  );
  assert.deepEqual(sizes, [1, 2]);
});

test('en cada canción con cifrado, la nota de la melodía donde entra un acorde es de ese acorde', () => {
  for (const p of Object.values(PIECES)) {
    if (!p.chords) continue;
    const notes = p.measures.flat();
    const starts = onsets(notes);
    const lengths = p.measures.map((m) => m.reduce((a, n) => a + n.beats, 0));
    let base = 0;
    p.chords.forEach((marks, i) => {
      marks.forEach((m, k) => {
        const from = base + m.offset;
        const to = base + (marks[k + 1]?.offset ?? lengths[i]);
        const { all } = symbolPcs(parseSymbol(m.symbol));
        // Entre letra y letra puede haber notas de paso; la que entra con el acorde tiene que ser suya.
        notes.forEach((n, j) => {
          const b = starts[j];
          if (b !== from || b >= to || n.midi === null) return;
          if (all.includes(pitchClass(n.midi))) return;
          // Apoyatura: una nota ajena que resuelve por grado conjunto en una del acorde (Oda, compás 4: Mi → Re sobre G7).
          const next = notes.slice(j + 1).find((x, d) => x.midi !== null && starts[j + 1 + d] < to);
          const resolves = next?.midi != null && Math.abs(next.midi - n.midi) <= 2 && all.includes(pitchClass(next.midi));
          assert.ok(resolves, `${p.id}, compás ${i + 1}: ${n.vex} no es de ${m.symbol}`);
        });
      });
      base += lengths[i];
    });
  }
});

test('acordes de la etapa 4: maj7, m7, sus4 y con bajo distinto', async () => {
  const { symbolSpellings, symbolText, bassPc } = await import('./harmony.ts');
  const names = (t: string) => symbolSpellings(parseSymbol(t)).map((s) => 'CDEFGAB'[s.letter] + (s.alt === 1 ? '#' : s.alt === -1 ? 'b' : '')).join(' ');
  assert.equal(names('Cmaj7'), 'C E G B');
  assert.equal(names('Am7'), 'A C E G');
  assert.equal(names('Dsus4'), 'D G A');
  assert.equal(names('Fmaj7'), 'F A C E');
  assert.equal(symbolText(parseSymbol('C/E')), 'C/E');
  assert.equal(bassPc(parseSymbol('G7/B')), 11);
  // Séptimas sin la quinta.
  assert.ok(chordCovered('Cmaj7', [48, 52, 59]));
  assert.ok(!chordCovered('Cmaj7', [48, 52, 55]));
  assert.ok(chordCovered('Csus4', [53, 55, 60]));
  assert.ok(!chordCovered('Csus4', [52, 55, 60]));
});

test('a dos manos: el bajo es la tecla más grave y el acorde va entero por encima', () => {
  assert.ok(roleCovered('C', 'full', [36, 55, 60, 64]));
  assert.ok(roleCovered('C/E', 'full', [40, 55, 60, 64]));
  // Sin la izquierda, la fundamental del acorde no basta como bajo.
  assert.ok(!roleCovered('C', 'full', [48, 52, 55]));
  // C/E pide Mi en el bajo.
  assert.ok(!roleCovered('C/E', 'full', [36, 55, 60, 64]));
  const { notes, roles } = chordHand(parseChords('| C/E | G7/D |', [3, 3]), [3, 3], 'twohand');
  assert.deepEqual(roles, ['full', 'full']);
  assert.equal(notes[0].midis[0] % 12, 4);
  assert.equal(notes[1].midis[0] % 12, 2);
  assert.equal(transposeSymbol('C/E', { semitones: 7, steps: 4, name: '' }), 'G/B');
  assert.equal(transposeSymbol('Fmaj7', { semitones: 7, steps: 4, name: '' }), 'Cmaj7');
});

test('acordes de la etapa 6: sextas, disminuidos y tensiones, bien escritos', async () => {
  const { symbolSpellings, symbolText, checkSymbol, symbolComplete } = await import('./harmony.ts');
  const names = (t: string) => symbolSpellings(parseSymbol(t)).map((s) => 'CDEFGAB'[s.letter] + (s.alt === 1 ? '#' : s.alt === -1 ? 'b' : '')).join(' ');
  assert.equal(names('C6'), 'C E G A');
  assert.equal(names('Am6'), 'A C E F#');
  assert.equal(names('Bm7b5'), 'B D F A');
  assert.equal(names('Bdim7'), 'B D F Ab');
  assert.equal(names('C#dim7'), 'C# E G Bb');
  assert.equal(names('Cadd9'), 'C E G D');
  assert.equal(names('Dm9'), 'D F A C E');
  assert.equal(names('G13'), 'G B D F A E');
  assert.equal(names('Bbmaj9'), 'Bb D F A C');
  assert.equal(symbolText(parseSymbol('Bm7b5')), 'Bm7♭5');
  assert.equal(symbolText(parseSymbol('Bdim7')), 'B°7');
  assert.throws(() => parseSymbol('Cdim7'), /doble alteración/);
  // Con tensiones, la quinta se omite y las notas pueden ir abiertas.
  assert.ok(checkSymbol(parseSymbol('Dm9'), [50, 53, 60, 64]).ok);
  assert.ok(!checkSymbol(parseSymbol('Dm9'), [50, 53, 57, 60]).ok);
  assert.match(checkSymbol(parseSymbol('Dm9'), [50, 53, 60]).message, /novena|Las notas/);
  assert.ok(checkSymbol(parseSymbol('G13'), [43, 47, 53, 64]).ok);
  assert.ok(!symbolComplete(parseSymbol('Dm9'), [50, 53, 57]));
  assert.ok(symbolComplete(parseSymbol('Dm9'), [50, 53, 60, 64]));
  // El semidisminuido necesita su quinta disminuida.
  assert.ok(!checkSymbol(parseSymbol('Bm7b5'), [47, 50, 57]).ok);
  assert.equal(transposeSymbol('Dm9', { semitones: 5, steps: 3, name: '' }), 'Gm9');
});

test('voicings de Levine: shell y sin fundamental', () => {
  // Shell: la fundamental abajo con la tercera o la séptima.
  assert.ok(roleCovered('Dm7', 'shell', [38, 48]));
  assert.ok(roleCovered('G7', 'shell', [43, 47]));
  assert.ok(roleCovered('F6', 'shell', [41, 50]));
  assert.ok(!roleCovered('Dm7', 'shell', [48, 50]));
  assert.ok(!roleCovered('Dm7', 'shell', [38, 45]));
  // Sin fundamental: tercera, séptima y la tensión.
  assert.ok(roleCovered('Dm9', 'rootless', [53, 60, 64]));
  assert.ok(roleCovered('G13', 'rootless', [53, 59, 64]));
  assert.ok(!roleCovered('Cmaj9', 'rootless', [52, 59, 60]));
  const { notes, roles } = chordHand(parseChords('| Dm9 | G13 | Cmaj9 |', [4, 4, 4]), [4, 4, 4], 'rootless');
  assert.deepEqual(roles, ['rootless', 'rootless', 'rootless']);
  // Las formas A y B de Levine: Fa–Do–Mi, Fa–Si–Mi, Mi–Si–Re (la nota de abajo entre Do3 y Do4).
  assert.deepEqual(notes.map((n) => n.midis), [[53, 60, 64], [53, 59, 64], [52, 59, 62]]);
});

test('estilos: balada, bolero, bossa nova y shuffle, por posición en el compás', () => {
  const lengths = [4, 4];
  const rolesOf = (pattern: Parameters<typeof chordHand>[2], text = '| C | G7 |') => chordHand(parseChords(text, lengths), lengths, pattern);
  const ballad = rolesOf('ballad');
  assert.deepEqual(ballad.roles.slice(0, 4), ['full', 'fifth', 'root', 'fifth']);
  assert.deepEqual(ballad.notes.slice(0, 4).map((n) => n.beats), [0.5, 0.5, 0.5, 0.5]);
  assert.equal(ballad.notes[2].midis[0], 48);
  const bolero = rolesOf('bolero');
  assert.deepEqual(bolero.roles.slice(0, 7), ['root', 'upper', 'upper', 'root', 'upper', 'fifth', 'upper']);
  assert.deepEqual(bolero.notes.slice(0, 7).map((n) => n.beats), [0.5, 1, 0.5, 0.5, 0.5, 0.5, 0.5]);
  assert.deepEqual(rolesOf('bossa').roles.slice(0, 2), ['full', 'full5']);
  assert.deepEqual(rolesOf('bossa-sync').notes.slice(0, 4).map((n) => n.beats), [1.5, 0.5, 0.5, 1.5]);
  // Con dos acordes en el compás, cada uno toma su mitad del patrón.
  assert.deepEqual(rolesOf('bossa', '| Dm7 G7@3 | C6 |').symbols.slice(0, 2), ['Dm7', 'G7']);
  assert.throws(() => rolesOf('bossa', '| Dm7 G7@2 | C6 |'), /patrón/);
  const shuffle = rolesOf('shuffle', '| C7 | F7 |');
  assert.deepEqual(shuffle.notes.slice(0, 4).map((n) => n.midis), [[36, 43], [36, 43], [36, 45], [36, 45]]);
  // La sexta del shuffle no es del acorde, pero vale; la quinta en el bajo de la bossa.
  assert.ok(roleCovered('C7', 'r6', [36, 45]));
  assert.ok(!roleCovered('C7', 'r6', [36, 43]));
  assert.ok(roleCovered('Cmaj7', 'full5', [43, 52, 59, 60]));
  assert.ok(!roleCovered('Cmaj7', 'full5', [36, 52, 59, 60]));
});
