// Teoría para escalas, intervalos y acordes.
import { formatNames, LETTER_NAMES, SOLFEGE } from './notes.ts';

export type Hand = 'right' | 'left';

/**
 * Tónicas admitidas, escritas como en el cifrado: letra y alteración.
 * Mayores: las 12 (Fa♯ en lugar de Sol♭). Menores: las 10 con digitación estándar fija (no Mi♭ ni Si♭ menor).
 */
export type Tonic = 'C' | 'G' | 'D' | 'A' | 'E' | 'B' | 'F#' | 'C#' | 'G#' | 'F' | 'Bb' | 'Eb' | 'Ab' | 'Db';

/** Modo de la escala. true (en llamadas antiguas) = menor natural. */
export type ScaleMode = 'major' | 'natural' | 'harmonic' | 'melodic';
type ModeArg = boolean | ScaleMode;
const modeOf = (m: ModeArg): ScaleMode => (m === true ? 'natural' : m === false ? 'major' : m);

const LETTERS = ['c', 'd', 'e', 'f', 'g', 'a', 'b'] as const;
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
const STEPS: Record<ScaleMode, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  /** Menor natural: la escala de la relativa mayor empezando en su 6.º grado. */
  natural: [0, 2, 3, 5, 7, 8, 10],
  /** Menor armónica: la natural con el 7.º grado subido (la sensible). */
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  /** Menor melódica al subir: 6.º y 7.º grados subidos. Al bajar es la natural (ver scaleExercise). */
  melodic: [0, 2, 3, 5, 7, 9, 11],
};

function tonicInfo(t: Tonic): { letter: number; pc: number; alt: number } {
  const letter = 'CDEFGAB'.indexOf(t[0]);
  const alt = t[1] === '#' ? 1 : t[1] === 'b' ? -1 : 0;
  return { letter, alt, pc: (LETTER_PC[letter] + alt + 12) % 12 };
}

/** Clase de altura (0–11) de una tónica. */
export const tonicPc = (t: Tonic): number => tonicInfo(t).pc;

const ACC_NAME: Record<number, string> = { [-2]: '𝄫', [-1]: '♭', 0: '', 1: '♯', 2: '𝄪' };
const ACC_VEX: Record<number, string> = { [-2]: 'bb', [-1]: 'b', 0: '', 1: '#', 2: '##' };

/** Nombre de la tónica según la nomenclatura: "Sol", "G" o "Sol (G)"; con alteración: "Fa♯ (F♯)". */
export function tonicName(t: Tonic): string {
  const { letter, alt } = tonicInfo(t);
  return formatNames(SOLFEGE[letter] + ACC_NAME[alt], LETTER_NAMES[letter] + ACC_NAME[alt]);
}

/** "Do mayor", "La menor armónica"... */
export function scaleTitle(t: Tonic, mode: ModeArg = 'major'): string {
  const m = modeOf(mode);
  return `${tonicName(t)} ${m === 'major' ? 'mayor' : m === 'natural' ? 'menor natural' : m === 'harmonic' ? 'menor armónica' : 'menor melódica'}`;
}

/** Armadura de VexFlow para la tonalidad: "G", "F#m"... */
export const keySigOf = (t: Tonic, mode: ModeArg = 'major'): string => (modeOf(mode) === 'major' ? t : `${t}m`);

export interface SpelledNote {
  midi: number;
  /** Clave de VexFlow con alteración: "f#/4", "bb/3", "f##/4". */
  vex: string;
  /** Nombre en solfeo con alteración: "Fa♯". */
  name: string;
}

/** Escala ascendente de una octava (8 notas), desde la tónica en la octava indicada, bien escrita (una letra por grado). */
export function majorScale(tonic: Tonic, octave: number, minor: ModeArg = false): SpelledNote[] {
  const { letter, pc } = tonicInfo(tonic);
  const root = (octave + 1) * 12 + pc;
  return STEPS[modeOf(minor)].concat(12).map((step, i) => {
    const midi = root + step;
    const l = (letter + i) % 7;
    const noteOct = Math.round((midi - LETTER_PC[l]) / 12) - 1; // octava de la letra escrita
    const alt = midi - ((noteOct + 1) * 12 + LETTER_PC[l]);
    return { midi, vex: `${LETTERS[l]}${ACC_VEX[alt]}/${noteOct}`, name: `${SOLFEGE[l]}${ACC_NAME[alt]}` };
  });
}

// Digitaciones de una octava, subiendo (8 dedos), según Alfred's Complete Book of Scales y los programas de la ABRSM.
// La menor natural y la armónica comparten digitación.
const F_WHITE_RH = [1, 2, 3, 1, 2, 3, 4, 5];
const F_WHITE_LH = [5, 4, 3, 2, 1, 3, 2, 1];
const F_FLAT_LH = [3, 2, 1, 4, 3, 2, 1, 3];
const MAJOR_FINGERS: Record<Tonic, [number[], number[]] | undefined> = {
  C: [F_WHITE_RH, F_WHITE_LH],
  G: [F_WHITE_RH, F_WHITE_LH],
  D: [F_WHITE_RH, F_WHITE_LH],
  A: [F_WHITE_RH, F_WHITE_LH],
  E: [F_WHITE_RH, F_WHITE_LH],
  B: [F_WHITE_RH, [4, 3, 2, 1, 4, 3, 2, 1]],
  'F#': [
    [2, 3, 4, 1, 2, 3, 1, 2],
    [4, 3, 2, 1, 3, 2, 1, 4],
  ],
  F: [[1, 2, 3, 4, 1, 2, 3, 4], F_WHITE_LH],
  Bb: [[4, 1, 2, 3, 1, 2, 3, 4], F_FLAT_LH],
  Eb: [[3, 1, 2, 3, 4, 1, 2, 3], F_FLAT_LH],
  Ab: [[3, 4, 1, 2, 3, 1, 2, 3], F_FLAT_LH],
  Db: [[2, 3, 1, 2, 3, 4, 1, 2], F_FLAT_LH],
  'C#': undefined,
  'G#': undefined,
};
const MINOR_FINGERS: Record<Tonic, [number[], number[]] | undefined> = {
  A: [F_WHITE_RH, F_WHITE_LH],
  E: [F_WHITE_RH, F_WHITE_LH],
  D: [F_WHITE_RH, F_WHITE_LH],
  G: [F_WHITE_RH, F_WHITE_LH],
  C: [F_WHITE_RH, F_WHITE_LH],
  B: [F_WHITE_RH, [4, 3, 2, 1, 4, 3, 2, 1]],
  F: [[1, 2, 3, 4, 1, 2, 3, 4], F_WHITE_LH],
  'F#': [
    [3, 4, 1, 2, 3, 1, 2, 3],
    [4, 3, 2, 1, 3, 2, 1, 4],
  ],
  'C#': [[3, 4, 1, 2, 3, 1, 2, 3], F_FLAT_LH],
  'G#': [[3, 4, 1, 2, 3, 1, 2, 3], F_FLAT_LH],
  Bb: undefined,
  Eb: undefined,
  Ab: undefined,
  Db: undefined,
};

/**
 * Menores melódicas: las de tónica en tecla blanca, donde la digitación de subida y de bajada es la misma que la de
 * la natural y la armónica (Alfred's Complete Book of Scales). Fa♯, Do♯ y Sol♯ cambian de digitación al bajar: fuera.
 */
const MELODIC_TONICS: Tonic[] = ['A', 'E', 'B', 'D', 'G', 'C', 'F'];

/** Tónicas con digitación para el modo dado. */
export function scaleTonics(mode: ModeArg = 'major'): Tonic[] {
  if (modeOf(mode) === 'melodic') return MELODIC_TONICS;
  const table = modeOf(mode) === 'major' ? MAJOR_FINGERS : MINOR_FINGERS;
  return (Object.keys(table) as Tonic[]).filter((t) => table[t]);
}

/** Digitación de una octava, subiendo (8 dedos). */
export function fingering(tonic: Tonic, hand: Hand, minor: ModeArg = false): number[] {
  const row = (modeOf(minor) === 'major' ? MAJOR_FINGERS : MINOR_FINGERS)[tonic];
  if (!row || (modeOf(minor) === 'melodic' && !MELODIC_TONICS.includes(tonic))) throw new Error(`Sin digitación para ${tonic} ${modeOf(minor)}`);
  return row[hand === 'right' ? 0 : 1];
}

/**
 * Digitación de dos octavas, subiendo (15 dedos): el ciclo de la octava se repite.
 * En la tónica del medio, la derecha usa el dedo con que empezó y la izquierda el dedo con que terminaría.
 */
export function fingering2(tonic: Tonic, hand: Hand, minor: ModeArg = false): number[] {
  const f = fingering(tonic, hand, minor);
  const mid = hand === 'right' ? f[0] : f[7];
  return [...f.slice(0, 7), mid, ...f.slice(1)];
}

/**
 * Octava de la tónica de partida. A una octava, la derecha empieza en la octava central y la izquierda una más abajo
 * (Si♭ y Si, dos más abajo). A dos octavas se buscan las posiciones con menos líneas adicionales: tónicas de Do a Fa♯
 * con la derecha desde la octava 4; de Sol a Si, desde la 3; la izquierda, desde la 2.
 */
export function scaleOctave(tonic: Tonic, hand: Hand, octaves: 1 | 2): number {
  const pc = tonicPc(tonic);
  if (octaves === 1) return hand === 'right' ? 4 : pc >= 10 ? 2 : 3;
  if (hand === 'right') return pc >= 7 ? 3 : 4;
  return 2;
}

/** Escala de ida y vuelta (15 notas a una octava, 29 a dos) con su digitación. */
export function scaleExercise(
  tonic: Tonic,
  hand: Hand,
  octaves: 1 | 2 = 1,
  minor: ModeArg = false,
): { notes: SpelledNote[]; fingers: number[] } {
  const o = scaleOctave(tonic, hand, octaves);
  const run = (m: ModeArg) => {
    const sc = (oct: number) => majorScale(tonic, oct, m);
    return octaves === 1 ? sc(o) : [...sc(o).slice(0, -1), ...sc(o + 1)];
  };
  const up = run(minor);
  // La melódica baja como la natural: el 7.º y el 6.º vuelven a lo que dice la armadura.
  const down = modeOf(minor) === 'melodic' ? run('natural') : up;
  const f = octaves === 1 ? fingering(tonic, hand, minor) : fingering2(tonic, hand, minor);
  return {
    notes: [...up, ...down.slice(0, -1).reverse()],
    fingers: [...f, ...f.slice(0, -1).reverse()],
  };
}

/**
 * Escala cromática de ida y vuelta (25 notas a una octava, 49 a dos), sube con sostenidos y baja con bemoles.
 * Digitación de Alfred's Complete Book of Scales: el 3 en las teclas negras y el 1 en las blancas, salvo en los
 * pares de blancas seguidas: la derecha pone el 2 en Fa y Do, la izquierda en Mi y Si. La nota de partida, con el 1.
 */
export function chromaticExercise(tonic: Tonic, hand: Hand, octaves: 1 | 2 = 1): { notes: SpelledNote[]; fingers: number[] } {
  const o = scaleOctave(tonic, hand, octaves);
  const root = (o + 1) * 12 + tonicPc(tonic);
  const SHARP = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
  const FLAT = ['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b'];
  const spell = (midi: number, up: boolean): SpelledNote => {
    const pc = midi % 12;
    const v = (up ? SHARP : FLAT)[pc];
    const l = LETTERS.indexOf(v[0] as (typeof LETTERS)[number]);
    const acc = v.length > 1 ? (v[1] === '#' ? 1 : -1) : 0;
    return { midi, vex: `${v}/${Math.floor(midi / 12) - 1}`, name: `${SOLFEGE[l]}${ACC_NAME[acc]}` };
  };
  const n = 12 * octaves;
  const up = Array.from({ length: n + 1 }, (_, i) => spell(root + i, true));
  const down = Array.from({ length: n }, (_, i) => spell(root + n - 1 - i, false));
  const finger = (midi: number, i: number) => {
    const pc = midi % 12;
    if ([1, 3, 6, 8, 10].includes(pc)) return 3;
    if (i === 0) return 1;
    if (hand === 'right') return pc === 5 || pc === 0 ? 2 : 1;
    return pc === 4 || pc === 11 ? 2 : 1;
  };
  const notes = [...up, ...down];
  const fingers = notes.map((x, i) => finger(x.midi, i === notes.length - 1 ? 0 : i));
  return { notes, fingers };
}

/** Tónicas de los arpegios: raíces en tecla blanca, donde la digitación es la misma (Faber, Alfred). */
export const ARPEGGIO_TONICS: Tonic[] = ['C', 'G', 'D', 'A', 'E', 'F'];

/**
 * Arpegio de la tríada (mayor o menor) a dos octavas, de ida y vuelta: 13 notas.
 * Derecha: 1 2 3 1 2 3 5. Izquierda: 5 4 2 1 4 2 1, o 5 3 2 1 3 2 1 cuando la tercera es tecla negra.
 */
export function arpeggioExercise(
  tonic: Tonic,
  hand: Hand,
  minor = false,
): { notes: SpelledNote[]; fingers: number[] } {
  const o = scaleOctave(tonic, hand, 2);
  const tri = (oct: number) => {
    const sc = majorScale(tonic, oct, minor);
    return [sc[0], sc[2], sc[4]];
  };
  const up = [...tri(o), ...tri(o + 1), majorScale(tonic, o + 2, minor)[0]];
  const blackThird = [1, 3, 6, 8, 10].includes(up[1].midi % 12);
  const f =
    hand === 'right' ? [1, 2, 3, 1, 2, 3, 5] : blackThird ? [5, 3, 2, 1, 3, 2, 1] : [5, 4, 2, 1, 4, 2, 1];
  return {
    notes: [...up, ...up.slice(0, -1).reverse()],
    fingers: [...f, ...f.slice(0, -1).reverse()],
  };
}

export interface IntervalInfo {
  semitones: number;
  name: string;
  short: string;
}

export const INTERVALS: Record<number, IntervalInfo> = {
  2: { semitones: 2, name: 'Segunda mayor', short: '2ª' },
  3: { semitones: 3, name: 'Tercera menor', short: '3ª m' },
  4: { semitones: 4, name: 'Tercera mayor', short: '3ª' },
  5: { semitones: 5, name: 'Cuarta justa', short: '4ª' },
  7: { semitones: 7, name: 'Quinta justa', short: '5ª' },
  12: { semitones: 12, name: 'Octava', short: '8ª' },
};

export type ChordQuality = 'major' | 'minor';

export function triad(root: number, quality: ChordQuality): number[] {
  return [root, root + (quality === 'major' ? 4 : 3), root + 7];
}
