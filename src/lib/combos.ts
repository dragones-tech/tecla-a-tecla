// Combos de dedos (técnica), transcritos de ejercicios de dominio público con su digitación impresa.
// Cada uno indica su fuente; no se inventan patrones ni digitaciones.
//
// Beyer, Vorschule im Klavierspiel Op. 101 (1850), «Ejercicios para los dedos», p. 8 de la edición Universal
// Edition n.º 167 (rev. J. P. Gotthard), https://archive.org/details/beyervorschule. Beyer murió en 1863: la obra es
// de dominio público. Cada número es un compás con repetición y un compás final; aquí la repetición se toca dos
// veces, como está escrita. Posición fija de cinco dedos, un dedo por tecla (la digitación impresa coincide), en las
// octavas escritas: derecha Do5–Sol5, izquierda Do4–Sol4 (en clave de Sol, como en el libro).
// Beyer: «Cada dedo se levanta en el momento justo en que el siguiente toca la tecla. El movimiento, parejo, firme y
// al principio lento. Cada número se repite hasta que el profesor está satisfecho».
//
// Schmitt, Vorübungen Op. 16 (Aloys Schmitt, †1866), edición de Karl Schumann (Tiflis), en Wikimedia Commons:
// https://commons.wikimedia.org/wiki/File:Preparatory_exercises,_Op._16_(Aloys_Schmitt,_Karl_Schumann,_Tiflis).pdf
// (dominio público). Las dos manos a la octava, en posición de Do. Desde el n.º 34, una nota se sostiene (redonda)
// mientras los otros dedos tocan: independencia de los dedos. Sin digitación impresa: es la de la posición fija.
//
// Acordes: no hay (aún) un ejercicio de acordes de dominio público con digitación y fuente segura. Como hacen los
// métodos (calentar con los acordes de la pieza que viene), se toman los acordes de la izquierda de nuestras propias
// piezas, tal como están escritos, con la digitación que indica cada pieza: Do = Do-Mi-Sol (5-3-1), Sol7 = Si-Fa-Sol
// (5-2-1), Fa = Do-Fa-La (5-2-1).
import type { Combo, ComboStep, HandIx } from './technique.ts';
import { getPiece } from './pieces.ts';

const BEYER = 'Beyer, Op. 101, ejercicios para los dedos (dominio público)';
const C = 0, D = 2, E = 4, F = 5, G = 7;
/** Dedo de cada tecla en la posición de Do: derecha, pulgar en Do; izquierda, pulgar en Sol. */
const fingerFor = (hand: HandIx, pc: number) => (hand === 0 ? [C, D, E, F, G].indexOf(pc) + 1 : 5 - [C, D, E, F, G].indexOf(pc));

/** Un número de Beyer: lo que va entre las barras de repetición (dos veces) y la nota final. */
function beyer(n: number, hand: HandIx, repeat: number[], final: number, beats: 3 | 4): Combo {
  const base = hand === 0 ? 72 : 60;
  const step = (pc: number, b: number): ComboStep => ({ notes: [{ midi: base + pc, finger: fingerFor(hand, pc), hand }], beats: b });
  return {
    id: `beyer-${hand === 0 ? 'r' : 'l'}${n}`,
    title: `Beyer n.º ${n} · ${hand === 0 ? 'derecha' : 'izquierda'}`,
    source: BEYER,
    hands: hand === 0 ? 'right' : 'left',
    stage: 1,
    meter: beats,
    bpm: [60, 132],
    steps: [...repeat, ...repeat].map((pc) => step(pc, 1)).concat(step(final, beats)),
  };
}

// Beyer, p. 9, «Ejercicios para las dos manos juntas», n.º 1–8: movimiento contrario (en espejo). La derecha con el
// pulgar en Si4 y la izquierda con el pulgar en Fa4 (Si3–Fa4): así los semitonos caen en el mismo sitio en las dos
// manos y el espejo es exacto. Los mismos dedos a la vez; digitación impresa (la de la posición). Leídos del escaneo
// a 500 ppp, con las cabezas de nota detectadas sobre las líneas del pentagrama.
const B = 11;
const MIRROR_R = [B, C + 12, D + 12, E + 12, F + 12]; // Si4–Fa5, dedos 1–5
const MIRROR_L = [F, E, D, C, B - 12]; // Fa4–Si3, dedos 1–5
/** Un número en espejo: los dedos de cada paso (los mismos en las dos manos), lo repetido dos veces y el final. */
function mirror(n: number, fingers: number[], final: number, beats: 3 | 4): Combo {
  const step = (f: number, b: number): ComboStep => ({
    notes: [
      { midi: 60 + MIRROR_R[f - 1], finger: f, hand: 0 },
      { midi: 60 + MIRROR_L[f - 1], finger: f, hand: 1 },
    ],
    beats: b,
  });
  return {
    id: `beyer-m${n}`,
    title: `Beyer n.º ${n} · en espejo`,
    source: 'Beyer, Op. 101, ejercicios para las dos manos juntas (dominio público)',
    hands: 'both',
    stage: 1,
    meter: beats,
    bpm: [60, 120],
    hint: 'Los mismos dedos a la vez en las dos manos: una sube y la otra baja.',
    steps: [...fingers, ...fingers].map((f) => step(f, 1)).concat(step(final, beats)),
  };
}

// Paso del pulgar, antes de la escala. Digitación impresa en cada nota.
// - Merz, Piano Method (Brainard, Nueva York, c1885), p. 87, «Preparatory Exercises for Scales»; archive.org,
//   Universidad de Toronto, «NOT_IN_COPYRIGHT» (Karl Merz murió en 1890).
// - Rohde, Klavierschule Op. 100 (ed. Carl Bohm, Ries & Erler, Berlín), p. 35, «Das Ueber- und Untersetzen der
//   Finger. Die Tonleiter in C-dur»; archive.org, marca de dominio público (Rohde †1883, Bohm †1920).
type Played = [midi: number, finger: number, beats: number];
function line(id: string, title: string, source: string, hand: HandIx, notes: Played[], hint: string, repeat = false): Combo {
  const steps = notes.map(([midi, finger, beats]): ComboStep => ({ notes: [{ midi, finger, hand }], beats }));
  return { id, title, source, hands: hand === 0 ? 'right' : 'left', stage: 2, meter: 4, bpm: [50, 120], hint, steps: repeat ? [...steps, ...steps] : steps };
}
const e8 = (midis: number[], fingers: number[]): Played[] => midis.map((m, i) => [m, fingers[i], 0.5]);
const MERZ = 'Merz, Piano Method (1885), p. 87 (dominio público)';
const ROHDE = 'Rohde, Klavierschule Op. 100, p. 35 (dominio público)';
const THUMB: Combo[] = [
  line(
    'merz-r',
    'Merz · pulgar, derecha',
    MERZ,
    0,
    e8([60, 62, 64, 65, 67, 69, 71, 72, 72, 71, 69, 67, 65, 64, 62, 60], [1, 2, 1, 2, 1, 2, 1, 2, 2, 1, 2, 1, 2, 1, 2, 1]),
    'Solo dedos 1 y 2: el pulgar pasa por debajo del 2 al subir, y el 2 pasa por encima del pulgar al bajar. La mano se desliza sin saltos.',
    true,
  ),
  line(
    'merz-l',
    'Merz · pulgar, izquierda',
    MERZ,
    1,
    e8([60, 59, 57, 55, 53, 52, 50, 48, 48, 50, 52, 53, 55, 57, 59, 60], [1, 2, 1, 2, 1, 2, 1, 2, 2, 1, 2, 1, 2, 1, 2, 1]),
    'Solo dedos 1 y 2: el pulgar pasa por debajo del 2 al bajar. La mano se desliza sin saltos.',
    true,
  ),
  line(
    'rohde-r',
    'Rohde · 1-2-3 y pulgar, derecha',
    ROHDE,
    0,
    [...e8([72, 74, 76, 77, 79, 77, 76, 74], [1, 2, 3, 1, 2, 1, 3, 2]), [72, 1, 4]],
    'Después del 3, el pulgar pasa por debajo hasta el Fa; al volver, el 3 cruza por encima.',
  ),
  line(
    'rohde-l',
    'Rohde · 1-2-3 y pulgar, izquierda',
    ROHDE,
    1,
    [...e8([72, 71, 69, 67, 69, 71], [1, 2, 3, 1, 3, 2]), [72, 1, 1]],
    'Bajando, después del 3, el pulgar pasa por debajo hasta el Sol; al volver, el 3 cruza por encima.',
  ),
  line(
    'rohde-escala-r',
    'Rohde · escala de Do, derecha',
    ROHDE,
    0,
    e8([72, 74, 76, 77, 79, 81, 83, 84, 84, 83, 81, 79, 77, 76, 74, 72], [1, 2, 3, 1, 2, 3, 4, 5, 5, 4, 3, 2, 1, 3, 2, 1]),
    'Una octava: el pulgar pasa por debajo después del 3 (en el Fa); al bajar, el 3 cruza por encima en el Mi.',
  ),
];

const CHORD_FINGERS: Record<string, number[]> = { '48,52,55': [5, 3, 1], '47,53,55': [5, 2, 1], '48,53,57': [5, 2, 1] };
/** Los acordes de la izquierda de una pieza, como combo. */
function chordsOf(pieceId: string, title: string, bpm: [number, number]): Combo {
  const piece = getPiece(pieceId);
  const steps = piece.left!.flat().map((n): ComboStep => {
    const midis = n.midis ?? [n.midi];
    const fingers = CHORD_FINGERS[midis.join(',')];
    if (!fingers) throw new Error(`Acorde sin digitación en ${pieceId}: ${midis}`);
    return { notes: midis.map((midi, k) => ({ midi, finger: fingers[k], hand: 1 })), beats: n.beats };
  });
  return {
    id: `acordes-${pieceId}`,
    title,
    source: `Los acordes de la izquierda de «${piece.title}», como en la pieza`,
    hands: 'left',
    stage: 1,
    meter: piece.meter,
    bpm,
    hint: 'Los tres dedos caen a la vez, y al cambiar de acorde la mano se queda en su sitio: solo se mueven los dedos que cambian.',
    steps,
  };
}

/** Un evento de la parte del maestro dentro del compás: pulso, notas y duración (en negras). */
type TEv = [beat: number, midis: number[], beats: number];
/** Alumno: (nota, duración) por compás; la digitación es la de la posición (Do5 = 1 … Sol5 = 5). */
type PEv = [pc: number, beats: number];
const TRIO_C = [55, 60, 64], TRIO_G5 = [55, 62], TRIO_G = [55, 59, 62], TRIO_G7 = [55, 62, 65], TRIO_G7B = [53, 59, 62], TRIO_END = [52, 55, 60];
/** Los acordes del Tema (y de la Var. 1), cuatro negras por compás. */
const TRIO_CHORDS: number[][][] = [
  [TRIO_C, TRIO_C, TRIO_C, TRIO_C],
  [TRIO_G5, TRIO_G5, TRIO_G5, TRIO_G5],
  [TRIO_C, TRIO_C, TRIO_C, TRIO_C],
  [TRIO_G, TRIO_G, TRIO_G, TRIO_G],
  [TRIO_G7, TRIO_G7, TRIO_G7, TRIO_G7],
  [TRIO_C, TRIO_C, TRIO_C, TRIO_C],
  [TRIO_G, TRIO_G, TRIO_G7B, TRIO_G7B],
];
const TRIO_BASS = [48, 47, 48, 43, 47, 48, 43];
const quarterChords = (bar: number) => TRIO_CHORDS[bar].map((midis, k): TEv => [k, midis, 1]);
const lastBar: TEv[] = [[0, TRIO_END, 1], [1, TRIO_END, 1], [2, TRIO_END, 2]];

function beyerTrio(n: number, name: string, meter: 3 | 4, pupil: PEv[][], teacher: TEv[][], hint?: string): Combo {
  const steps: ComboStep[] = pupil.flat().map(([pc, beats]) => ({ notes: [{ midi: 72 + pc, finger: fingerFor(0, pc), hand: 0 }], beats }));
  return {
    id: n === 0 ? 'beyer-trio-1' : `beyer-trio-1-v${n}`,
    title: `Beyer · a tres manos, ${name}`,
    source: `Beyer, Op. 101, ejercicios a tres manos n.º 1, ${name} (dominio público)`,
    hands: 'right',
    stage: 1,
    meter,
    bpm: [60, 112],
    hint: hint ?? 'Cuenta los tiempos en voz alta; el piano toca la parte del maestro contigo.',
    steps,
    teacher: teacher.flatMap((bar, b) => bar.map(([beat, midis, beats]) => ({ beat: b * meter + beat, midis, beats }))),
  };
}

/**
 * Beyer, «Ejercicios a tres manos», n.º 1: el alumno toca la derecha sola (posición de Do5) y el maestro lo acompaña
 * (bajo y acordes). Edición de E. Heu, París, 1850 («École préliminaire de piano», texto en francés y español),
 * BnF VM8 S-106 (Gallica bpt6k312805r), imágenes en Wikimedia Commons, {{PD-France}}; p. 6 (maestro) y p. 7
 * (alumno). La parte del alumno del Tema coincide con la edición Universal (UE 167), con la misma digitación.
 */
const TRIO: Combo[] = [
  beyerTrio(
    0,
    'con el maestro',
    4,
    [[C, 4], [D, 4], [E, 4], [D, 4], [F, 4], [E, 4], [D, 4], [C, 4]].map((x) => [x as PEv]),
    [...TRIO_BASS.map((bass, b): TEv[] => [[0, [bass], 4], ...quarterChords(b)]), [[0, [48], 4], ...lastBar]],
    'Tú tocas las notas largas, legato, contando en voz alta «1, 2, 3, 4»; el piano toca la parte del maestro contigo.',
  ),
  beyerTrio(
    1,
    'Var. 1',
    4,
    [C, D, E, D, F, E, D].map((pc): PEv[] => [[pc, 2], [pc, 2]]).concat([[[C, 4]]]),
    [...TRIO_BASS.map((bass, b): TEv[] => [[0, [bass], 2], [2, [bass], 2], ...quarterChords(b)]), [[0, [48], 2], ...lastBar]],
  ),
  beyerTrio(
    2,
    'Var. 2',
    4,
    [[[C, 3], [C, 1]], [[D, 3], [D, 1]], [[E, 3], [E, 1]], [[D, 3], [D, 1]], [[F, 3], [D, 1]], [[E, 3], [C, 1]], [[D, 2], [E, 1], [D, 1]], [[C, 4]]],
    [
      ...TRIO_BASS.slice(0, 6).map((bass, b): TEv[] => [...quarterChords(b), ...[0, 1, 2, 3].map((k): TEv => [k, [bass], 1])]),
      [[0, TRIO_G, 1], [1, TRIO_G, 1], [2, TRIO_C, 1], [3, TRIO_G7B, 1], ...[0, 1, 2, 3].map((k): TEv => [k, [43], 1])],
      [...lastBar, [0, [48], 1], [1, [43], 1], [2, [36], 2]],
    ],
  ),
  beyerTrio(
    3,
    'Var. 3',
    3,
    [[[C, 2], [D, 1]], [[E, 2], [C, 1]], [[D, 2], [E, 1]], [[F, 2], [D, 1]], [[E, 2], [C, 1]], [[G, 2], [C, 1]], [[D, 1], [E, 1], [D, 1]], [[C, 3]]],
    [
      // Negra (acorde o nota) y dos Sol3; en el bajo, una octava en blanca con puntillo.
      ...([
        [[52, 60], [36, 48]],
        [[60], [36, 48]],
        [[53, 59], [31, 43]],
        [[53, 59], [31, 43]],
        [[52, 60], [36, 48]],
        [[52, 60], [36, 48]],
        [[53, 59], [31, 43]],
      ] as [number[], number[]][]).map(([up, bass]): TEv[] => [[0, up, 1], [1, [55], 1], [2, [55], 1], [0, bass, 3]]),
      [[0, [52, 60], 3], [0, [36, 48], 1], [1, [43], 1], [2, [36], 1]],
    ],
  ),
  beyerTrio(
    4,
    'Var. 4',
    4,
    [[[C, 1], [C, 1], [E, 2]], [[D, 1], [D, 1], [F, 2]], [[E, 1], [E, 1], [C, 2]], [[D, 4]], [[F, 1], [F, 1], [D, 2]], [[E, 1], [E, 1], [C, 2]], [[D, 2], [E, 1], [D, 1]], [[C, 4]]],
    [
      [[0, TRIO_C, 2], [2, TRIO_C, 1], [3, TRIO_C, 1], [0, [48], 2], [2, [48], 1], [3, [48], 1]],
      [[0, TRIO_G7, 2], [2, TRIO_G7, 1], [3, TRIO_G7, 1], [0, [47], 2], [2, [47], 1], [3, [47], 1]],
      [[0, TRIO_C, 2], [2, TRIO_C, 1], [3, TRIO_C, 1], [0, [48], 2], [2, [52], 1], [3, [48], 1]],
      [[0, TRIO_G, 4], [0, [43], 1], [1, [50], 1], [2, [47], 1], [3, [43], 1]],
      [[0, TRIO_G7, 2], [2, TRIO_G7, 1], [3, TRIO_G7, 1], [0, [47], 2], [2, [47], 1], [3, [47], 1]],
      [[0, TRIO_C, 2], [2, [57, 60, 64], 1], [3, [57, 60, 64], 1], [0, [48], 2], [2, [45], 1], [3, [45], 1]],
      [[0, [57, 60, 62], 1], [1, [57, 60, 62], 1], [2, TRIO_G7B, 2], [0, [41], 1], [1, [41], 1], [2, [43], 2]],
      [...lastBar, [0, [48], 1], [1, [43], 1], [2, [36], 2]],
    ],
  ),
  beyerTrio(
    5,
    'Var. 5',
    4,
    [[[C, 1], [C, 2], [E, 1]], [[D, 1], [D, 2], [F, 1]], [[E, 1], [E, 2], [C, 1]], [[D, 4]], [[F, 1], [F, 2], [D, 1]], [[E, 1], [E, 2], [C, 1]], [[D, 1], [D, 1], [E, 1], [D, 1]], [[C, 4]]],
    [
      // Silencio de negra y el acorde en corchea con puntillo, semicorchea, negra, negra; en el bajo, una octava redonda.
      ...([
        [TRIO_C, [36, 48]],
        [TRIO_G, [31, 43]],
        [TRIO_C, [36, 48]],
        [TRIO_G, [31, 43]],
        [TRIO_G7, [35, 47]],
        [TRIO_C, [36, 48]],
        [TRIO_G7B, [31, 43]],
      ] as [number[], number[]][]).map(([up, bass]): TEv[] => [[1, up, 0.75], [1.75, up, 0.25], [2, up, 1], [3, up, 1], [0, bass, 4]]),
      [[1, TRIO_END, 0.75], [1.75, TRIO_END, 0.25], [2, TRIO_END, 2], [0, [36, 48], 2], [2, [36, 48], 2]],
    ],
  ),
  beyerTrio(
    6,
    'Var. 6',
    4,
    [[[C, 1], [D, 1], [E, 2]], [[D, 1], [E, 1], [F, 2]], [[E, 1], [D, 1], [C, 2]], [[D, 4]], [[D, 1], [E, 1], [F, 2]], [[E, 1], [D, 1], [C, 2]], [[D, 2], [E, 1], [D, 1]], [[C, 4]]],
    [
      [[0, [64], 1], [1, [62], 1], [2, [60], 2], [0, [36, 48], 3], [3, [43, 55], 1]],
      [[0, [65], 1], [1, [64], 1], [2, [62], 2], [0, [31, 43], 3], [3, [43, 55], 1]],
      [[0, [60], 1], [1, [62], 1], [2, [64], 1], [3, [60], 1], [0, [36, 48], 3], [3, [40, 52], 1]],
      [[0, [59, 62], 4], [0, [31, 43], 1], [1, [35, 47], 1], [2, [38, 50], 1], [3, [43, 55], 1]],
      [[0, [59], 1], [1, [60], 1], [2, [62], 2], [0, [31, 43], 3], [3, [43, 55], 1]],
      [[0, [60], 1], [1, [62], 1], [2, [64], 1], [3, [60], 1], [0, [36, 48], 3], [3, [40, 52], 1]],
      // La bemol en la voz de en medio (el único accidente).
      [[0, [60, 62], 2], [2, TRIO_C, 1], [3, TRIO_G7B, 1], [0, [57], 1], [1, [56], 1], [0, [29, 41], 2], [2, [31, 43], 2]],
      [[0, [52, 60], 4], [0, [36, 48], 1], [1, [31, 43], 1], [2, [36, 48], 2]],
    ],
  ),
];

/** Schmitt n.º 1: las dos manos a la octava (movimiento paralelo), Do–Sol–Do con la digitación impresa. */
function schmitt1(): Combo {
  const bar = [C, D, E, F, G, F, E, D, C, D, E, F, G, F, E, D];
  const both = (pc: number, b: number): ComboStep => ({
    notes: [
      { midi: 60 + pc, finger: fingerFor(0, pc), hand: 0 },
      { midi: 48 + pc, finger: fingerFor(1, pc), hand: 1 },
    ],
    beats: b,
  });
  return {
    id: 'schmitt-1',
    title: 'Schmitt n.º 1 · manos juntas',
    source: 'Schmitt, Op. 16, n.º 1 (dominio público)',
    hands: 'both',
    stage: 2,
    meter: 4,
    bpm: [40, 96],
    hint: 'Las dos manos a la vez, a la octava: que suene una sola nota, no dos.',
    steps: [...bar, ...bar].map((pc) => both(pc, 0.25)).concat(both(C, 1)),
  };
}

/**
 * Schmitt n.º 34–39: Do sostenido (pulgar derecho, meñique izquierdo) bajo un compás de semicorcheas, y la nota
 * final. Las dos manos a la octava, el mismo dibujo. Leídos del escaneo (p. 3) a 500 ppp.
 */
function schmittHeld(n: number, bar: number[], final: number): Combo {
  const both = (pc: number, b: number): ComboStep => ({
    notes: [
      { midi: 60 + pc, finger: fingerFor(0, pc), hand: 0 },
      { midi: 48 + pc, finger: fingerFor(1, pc), hand: 1 },
    ],
    beats: b,
  });
  const steps = bar.map((pc) => both(pc, 0.25)).concat(both(final, 1));
  steps[0] = { ...steps[0], notes: [{ midi: 60, finger: 1, hand: 0 }, ...steps[0].notes, { midi: 48, finger: 5, hand: 1 }] };
  return {
    id: `schmitt-${n}`,
    title: `Schmitt n.º ${n} · nota sostenida`,
    source: `Schmitt, Op. 16, n.º ${n} (dominio público)`,
    hands: 'both',
    stage: 1,
    meter: 4,
    bpm: [40, 96],
    hint: 'Sostén el Do todo el compás (pulgar en la derecha, meñique en la izquierda) mientras los otros dedos tocan.',
    holds: [
      { midi: 60, hand: 0, from: 0, to: bar.length },
      { midi: 48, hand: 1, from: 0, to: bar.length },
    ],
    steps,
  };
}
const times = (xs: number[], k: number) => Array.from({ length: k }, () => xs).flat();

export const COMBOS: Combo[] = [
  // Mano derecha (Nos. 1–10).
  beyer(1, 0, [C, D, C, D], C, 4),
  beyer(2, 0, [C, D, E], C, 3),
  beyer(3, 0, [E, D, C], E, 3),
  beyer(4, 0, [C, D, E, D], C, 4),
  beyer(5, 0, [C, D, E, F], C, 4),
  beyer(6, 0, [F, E, D, C], F, 4),
  beyer(7, 0, [C, D, E, F, E, D], C, 3),
  // 8 y 9: la nota larga está dentro de la repetición.
  { ...beyer(8, 0, [], C, 4), steps: [0, 1].flatMap(() => [C, D, E, F].map((pc) => ({ notes: [{ midi: 72 + pc, finger: fingerFor(0, pc), hand: 0 as HandIx }], beats: 1 })).concat({ notes: [{ midi: 72 + G, finger: 5, hand: 0 }], beats: 4 })) },
  { ...beyer(9, 0, [], C, 4), steps: [0, 1].flatMap(() => [G, F, E, D].map((pc) => ({ notes: [{ midi: 72 + pc, finger: fingerFor(0, pc), hand: 0 as HandIx }], beats: 1 })).concat({ notes: [{ midi: 72 + C, finger: 1, hand: 0 }], beats: 4 })) },
  beyer(10, 0, [C, D, E, F, G, F, E, D], C, 4),
  // Mano izquierda (Nos. 1–10).
  beyer(1, 1, [G, F, G, F], G, 4),
  beyer(2, 1, [G, F, E], G, 3),
  beyer(3, 1, [E, F, G], E, 3),
  beyer(4, 1, [G, F, E, F], G, 4),
  beyer(5, 1, [G, F, E, D], G, 4),
  beyer(6, 1, [D, E, F, G], D, 4),
  beyer(7, 1, [G, F, E, D, E, F], G, 3),
  { ...beyer(8, 1, [], C, 4), steps: [0, 1].flatMap(() => [G, F, E, D].map((pc) => ({ notes: [{ midi: 60 + pc, finger: fingerFor(1, pc), hand: 1 as HandIx }], beats: 1 })).concat({ notes: [{ midi: 60 + C, finger: 5, hand: 1 }], beats: 4 })) },
  { ...beyer(9, 1, [], C, 4), steps: [0, 1].flatMap(() => [C, D, E, F].map((pc) => ({ notes: [{ midi: 60 + pc, finger: fingerFor(1, pc), hand: 1 as HandIx }], beats: 1 })).concat({ notes: [{ midi: 60 + G, finger: 1, hand: 1 }], beats: 4 })) },
  beyer(10, 1, [G, F, E, D, C, D, E, F], G, 4),
  // Con el maestro (a tres manos).
  ...TRIO,
  // Manos juntas, en espejo (Beyer, ejercicios a dos manos 1–8).
  mirror(1, [1, 2, 1, 2], 1, 4),
  mirror(2, [1, 2, 3, 2], 1, 4),
  mirror(3, [1, 2, 3, 4, 3, 2], 1, 3),
  mirror(4, [1, 2, 3, 4, 5, 4, 3, 2], 1, 4),
  mirror(5, [5, 4, 5, 4], 5, 4),
  mirror(6, [5, 4, 3, 4], 5, 4),
  mirror(7, [5, 4, 3, 2, 3, 4], 5, 3),
  mirror(8, [5, 4, 3, 2, 1, 2, 3, 4], 5, 4),
  // Acordes (de nuestras piezas).
  chordsOf('acordes-do-sol7', 'Acordes · Do y Sol7', [60, 120]),
  chordsOf('acorde-fa', 'Acordes · Do, Fa y Sol7', [60, 120]),
  chordsOf('oda-manos', 'Acordes · Oda a la alegría', [60, 132]),
  // Paso del pulgar.
  ...THUMB,
  // Manos juntas, en paralelo.
  schmitt1(),
  // Independencia: una nota sostenida.
  schmittHeld(34, times([G, F, E, D, E, D, E, F], 2), G),
  schmittHeld(35, times([E, G, F, D], 4), E),
  schmittHeld(36, times([E, F, D, G], 4), E),
  schmittHeld(37, times([E, F, E, F, D, G, D, G], 2), E),
  schmittHeld(38, times([E, D, F, E, D, G, F, G], 2), E),
  schmittHeld(39, times([E, G, D, F], 4), E),
];

export const getCombo = (id: string) => COMBOS.find((c) => c.id === id);
