// Lectura a primera vista, niveles 2 y 3, como en Improve Your Sight-Reading! de Paul Harris:
// piezas cortas nuevas cada vez, con lo que se va aprendiendo (puntillos, silencios, 2/4 y 6/8, semicorcheas,
// tonalidades menores, dinámica) y la izquierda que acompaña: primero notas largas, luego fundamental y quinta.
// La melodía va por pasos y saltos dentro de la posición y termina en la tónica; la izquierda elige, compás a
// compás, el acorde (I o V) que mejor encaja con las notas de la melodía.
import type { Piece } from './pieces.ts';
import type { PieceNote, Dynamic } from './score.ts';
import type { Clef } from './notes.ts';
import { isBlack, vexKey } from './notes.ts';
import { parsePattern, type Figure } from './rhythm.ts';

export type SightTime = '2/4' | '3/4' | '4/4' | '6/8';
export type SightRhythm = 'eighths' | 'dotted' | 'rests' | 'sixteenths' | 'triplets' | 'syncopation';

export interface SightOptions {
  /** Tonalidad como en VexFlow: 'C', 'G', 'Am', 'Dm'… */
  key: string;
  time: SightTime;
  /** Teclas de la posición de la derecha (o de la única mano), de grave a agudo; la primera es la tónica. */
  position: number[];
  clef: Clef;
  measures: number;
  /** Figuras que pueden salir, además de negras y blancas. */
  rhythms: SightRhythm[];
  /** Saltos de tercera (y de cuarta si la posición es más amplia que cinco notas). */
  skips: boolean;
  /** Marca de dinámica al principio (y a mitad, en las piezas de 8 compases). */
  dynamics: boolean;
  /** Izquierda: notas largas (I o V), fundamental y quinta, o acordes (I, IV o V; niveles 4 y 5). Sin ella, una mano. */
  left?: 'held' | 'moving' | 'chords';
  /** Posición de la izquierda (cinco dedos), de grave a agudo; la primera es la tónica. */
  leftPosition?: number[];
  rng: () => number;
}

/** Ritmos de un compás: los de siempre y los de cada rasgo; el último compás acaba en nota larga. */
// Síncopa: corchea–negra–corchea, el acento en la parte débil del pulso (Harris, niveles 4 y 5).
const RHYTHMS: Record<SightTime, Record<'base' | 'end' | SightRhythm, string[]>> = {
  '4/4': {
    base: ['q q q q', 'h q q', 'q q h', 'q h q', 'h h'],
    end: ['q q h', 'h h', 'w'],
    eighths: ['8 8 q q q', 'q q 8 8 q', 'q 8 8 h', '8 8 8 8 h'],
    dotted: ['qd 8 q q', 'q q qd 8', 'qd 8 h', 'h qd 8'],
    rests: ['q q q qr', 'q qr q q', 'h q qr', 'qr q h'],
    sixteenths: ['16 16 16 16 q h', 'q q 16 16 16 16 q', 'q 16 16 16 16 h'],
    triplets: ['8t 8t 8t q h', 'q 8t 8t 8t h', 'q q 8t 8t 8t q'],
    syncopation: ['8 q 8 q q', 'q 8 q 8 q', 'q q 8 q 8'],
  },
  '3/4': {
    base: ['q q q', 'h q', 'q h'],
    end: ['hd', 'q h'],
    eighths: ['8 8 q q', 'q 8 8 q', 'q q 8 8'],
    dotted: ['qd 8 q', 'q qd 8'],
    rests: ['q q qr', 'q qr q', 'h qr'],
    sixteenths: ['16 16 16 16 q q', 'q 16 16 16 16 q'],
    triplets: ['8t 8t 8t q q', 'q 8t 8t 8t q'],
    syncopation: ['8 q 8 q', 'q 8 q 8'],
  },
  '2/4': {
    base: ['q q', 'h'],
    end: ['h', 'q q'],
    eighths: ['8 8 q', 'q 8 8', '8 8 8 8'],
    dotted: ['qd 8'],
    rests: ['q qr', 'qr q'],
    sixteenths: ['16 16 16 16 q', 'q 16 16 16 16', '16 16 8 q'],
    triplets: ['8t 8t 8t q', 'q 8t 8t 8t'],
    syncopation: ['8 q 8'],
  },
  // 6/8: dos pulsos de negra con puntillo (3 negras de duración por compás).
  '6/8': {
    base: ['qd qd', 'q 8 q 8', 'qd q 8', 'q 8 qd'],
    end: ['hd', 'q 8 qd'],
    eighths: ['8 8 8 8 8 8', '8 8 8 qd', 'qd 8 8 8', 'q 8 8 8 8'],
    dotted: [],
    rests: ['q 8 qdr', 'qd q 8r'],
    sixteenths: [],
    triplets: [],
    syncopation: [],
  },
};

export const BEATS_PER_MEASURE: Record<SightTime, number> = { '2/4': 2, '3/4': 3, '4/4': 4, '6/8': 3 };

const SHARP_KEYS = new Set(['C', 'G', 'D', 'A', 'E', 'Am', 'Em', 'Bm']);

const MINOR_TONIC_PC: Record<string, number> = { Am: 9, Em: 4, Bm: 11, Dm: 2, Gm: 7, Cm: 0, Fm: 5 };

/** La tecla escrita como en la armadura: Fa♯ en Sol mayor, Si♭ en Fa mayor. En menor, la sensible con sostenido (Do♯ en Re menor). */
export function spellIn(key: string, midi: number): string {
  if (!isBlack(midi)) return vexKey(midi);
  if (key in MINOR_TONIC_PC && midi % 12 === (MINOR_TONIC_PC[key] + 11) % 12) return vexKey(midi - 1).replace('/', '#/');
  return SHARP_KEYS.has(key) ? vexKey(midi - 1).replace('/', '#/') : vexKey(midi + 1).replace('/', 'b/');
}

function pick<T>(items: T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)];
}

function note(key: string, midi: number | null, f: Figure, clef: Clef): PieceNote {
  return {
    midi,
    vex: midi === null ? (clef === 'treble' ? 'b/4' : 'd/3') : spellIn(key, midi),
    midis: midi === null ? [] : [midi],
    vexes: midi === null ? [] : [spellIn(key, midi)],
    duration: f.duration,
    dotted: f.dotted,
    beats: f.beats,
    ...(f.triplet ? { triplet: true } : {}),
  };
}

/** Índices de la posición, por pasos y saltos, acabando en la tónica más cercana. */
function walk(count: number, position: number[], skips: boolean, rng: () => number): number[] {
  const top = position.length - 1;
  const tonics = position.map((m, i) => (m % 12 === position[0] % 12 ? i : -1)).filter((i) => i >= 0);
  const maxStep = skips ? 2 : 1;
  const idx: number[] = [0];
  const reach = (from: number) => Math.min(...tonics.map((t) => Math.abs(t - from)));
  for (let n = 1; n < count; n++) {
    const prev = idx[n - 1];
    const remaining = count - 1 - n;
    const r = rng();
    // Saltos de 3.ª (y de 4.ª si la posición es amplia), pasos y alguna nota repetida.
    const size = skips && r < 0.3 ? (top > 5 && rng() < 0.3 ? 3 : 2) : r < 0.92 ? 1 : 0;
    let dir = rng() < 0.5 ? -1 : 1;
    if (prev + dir * size < 0 || prev + dir * size > top) dir = -dir;
    let next = Math.min(top, Math.max(0, prev + dir * size));
    // Si desde ahí ya no se llega a la tónica en las notas que quedan, acercarse a ella.
    if (reach(next) > remaining * maxStep) {
      const goal = tonics.reduce((a, b) => (Math.abs(b - prev) < Math.abs(a - prev) ? b : a));
      next = prev + Math.sign(goal - prev) * Math.min(maxStep, Math.abs(goal - prev));
    }
    idx.push(next);
  }
  return idx;
}

export function generateSight(o: SightOptions): Piece {
  const { key, time, clef, rng } = o;
  const pools = RHYTHMS[time];
  const special = o.rhythms.flatMap((r) => pools[r]);
  const rhythms: Figure[][] = Array.from({ length: o.measures }, (_, i) => {
    if (i === o.measures - 1) return parsePattern(pick(pools.end, rng));
    // Cada rasgo nuevo sale en casi la mitad de los compases, para practicarlo de verdad.
    return parsePattern(pick(special.length && rng() < 0.5 ? special : pools.base, rng));
  });
  // El primer compás empieza con nota (sin silencio): se ve dónde va la mano.
  while (rhythms[0][0].rest) rhythms[0] = parsePattern(pick(pools.base, rng));

  const pitched = rhythms.flat().filter((f) => !f.rest).length;
  const idx = walk(pitched, o.position, o.skips, rng);
  let k = 0;
  const measures = rhythms.map((r) => r.map((f) => note(key, f.rest ? null : o.position[idx[k++]], f, clef)));

  if (o.dynamics) {
    const levels: Dynamic[] = ['p', 'mf', 'f'];
    const first = pick(levels, rng);
    measures[0][0].dynamic = first;
    if (o.measures >= 8) {
      const second = pick(levels.filter((d) => d !== first), rng);
      const n = measures[o.measures / 2].find((x) => x.midi !== null);
      if (n) n.dynamic = second;
    }
  }

  const piece: Piece = {
    id: 'primera-vista',
    title: 'Lee y toca',
    source: 'Lectura a primera vista: una pieza nueva cada vez, como en Improve Your Sight-Reading! de Paul Harris.',
    clef,
    time,
    meter: BEATS_PER_MEASURE[time],
    key: key === 'C' ? undefined : key,
    measures,
  };
  if (o.left && o.leftPosition) piece.left = leftHand(o, measures);
  return piece;
}

/**
 * La izquierda: en cada compás, I (tónica) o V (dominante), según qué notas tenga la melodía.
 * 'held': la fundamental, todo el compás. 'moving': fundamental y luego su quinta (I: 1 y 5; V: 5 y 2).
 */
function leftHand(o: SightOptions, right: PieceNote[][]): PieceNote[][] {
  const lp = o.leftPosition!;
  // Grados de la escala (0 = tónica) de cada tecla de la melodía, por su posición en la escala de la derecha.
  const degreeOf = (m: number) => {
    const i = o.position.findIndex((x) => x === m);
    return i < 0 ? -1 : i % 7;
  };
  const I = new Set([0, 2, 4]);
  const V = new Set([4, 6, 1]);
  const whole = parsePattern(o.time === '4/4' ? 'w' : o.time === '2/4' ? 'h' : 'hd')[0];
  if (o.left === 'chords') return chordHand(o, right, degreeOf, whole);
  const halves = parsePattern(o.time === '4/4' ? 'h h' : o.time === '3/4' ? 'h q' : o.time === '2/4' ? 'q q' : 'qd qd');
  return right.map((m, i) => {
    const degrees = m.filter((n) => n.midi !== null).map((n) => degreeOf(n.midi!));
    const inI = degrees.filter((d) => I.has(d)).length;
    const inV = degrees.filter((d) => V.has(d) && d !== 4).length;
    const dominant = i > 0 && i < right.length - 1 && inV > inI;
    // En la posición de cinco dedos de la izquierda: tónica = índice 0, quinta = 4, segunda = 1.
    const root = dominant ? lp[4] : lp[0];
    if (o.left === 'held' || i === right.length - 1) return [note(o.key, root, whole, 'bass')];
    const fifth = dominant ? lp[1] : lp[4];
    return [note(o.key, root, halves[0], 'bass'), note(o.key, fifth, halves[1], 'bass')];
  });
}

/**
 * La izquierda en acordes, uno por compás, con los enlaces del acompañamiento de las canciones:
 * I en estado fundamental, IV en 2.ª inversión y V en 1.ª inversión (la sensible abajo), sin mover el pulgar.
 * El grado de cada compás es el que comparte más notas con la melodía; el penúltimo, V; el último, I.
 */
function chordHand(o: SightOptions, right: PieceNote[][], degreeOf: (m: number) => number, whole: Figure): PieceNote[][] {
  const t = o.leftPosition![0];
  const third = o.leftPosition![2] - t;
  const minor = third === 3;
  const shapes: Record<'I' | 'IV' | 'V', { midis: number[]; tones: Set<number> }> = {
    I: { midis: [t, t + third, t + 7], tones: new Set([0, 2, 4]) },
    IV: { midis: [t, t + 5, t + (minor ? 8 : 9)], tones: new Set([3, 5, 0]) },
    V: { midis: [t - 1, t + 2, t + 7], tones: new Set([4, 6, 1]) },
  };
  return right.map((m, i) => {
    const degrees = m.filter((n) => n.midi !== null).map((n) => degreeOf(n.midi!));
    const fit = (c: 'I' | 'IV' | 'V') => degrees.filter((d) => shapes[c].tones.has(d)).length;
    let c: 'I' | 'IV' | 'V' = 'I';
    if (i === right.length - 2 && right.length > 2) c = 'V';
    else if (i > 0 && i < right.length - 1) {
      if (fit('V') > fit(c)) c = 'V';
      if (fit('IV') > fit(c)) c = 'IV';
    }
    const midis = shapes[c].midis;
    const vexes = midis.map((x) => spellIn(o.key, x));
    return [{ ...note(o.key, midis[0], whole, 'bass'), midis, vexes }];
  });
}
