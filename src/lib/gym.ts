// Gimnasio: práctica libre, fuera del curso y sin presión.
//
// - Lectura rápida (automatizar la lectura): como las tarjetas de notas de Faber y Alfred, o los entrenadores de
//   lectura (Note Rush, musictheory.net). Primero exactitud, luego velocidad; sesiones cortas (60 s) y repetidas.
//   «Paso o salto» lee por distancia (paso = 2.ª, salto = 3.ª), como enseñan Faber y Alfred.
//   «Desde la nota guía» lee por distancia desde una nota guía con su nombre (landmark/guide notes: Music Tree de
//   Frances Clark, Faber): así se encuentran las notas sin contar líneas desde abajo.
// - Canciones por imitación (rote pieces, Piano Safari): se escucha una frase y se copia, guiado por el teclado.
//   Para tocar algo que suena bien antes de poder leerlo; no sustituye a la lectura del curso.
import type { Lesson } from './course.ts';
import { getPiece } from './pieces.ts';
import { type Clef, diatonicIndex, fromDiatonic, isBlack, whiteKeysBetween } from './notes.ts';
import { GUIDES } from './diagnose.ts';

export type Rng = () => number;

export interface ReadingDrill {
  id: string;
  /**
   * finger: «controles», sale un dedo de una mano y se toca su tecla en la posición de Do.
   * guide: una nota guía con su nombre y otra cerca (hasta una 5.ª): se toca la segunda.
   */
  mode: 'note' | 'step' | 'finger' | 'guide';
  title: string;
  detail: string;
  /** 'grand': cada nota en su clave (desde Do4, la de Sol). */
  clef: Clef | 'grand';
  pool: number[];
}

/** Clave en que se escribe una nota en el pentagrama doble. */
export const clefOf = (clef: Clef | 'grand', midi: number): Clef => (clef === 'grand' ? (midi >= 60 ? 'treble' : 'bass') : clef);

/** Posición de Do: la tecla de cada dedo (1 = pulgar). Derecha Do4–Sol4; izquierda Do3–Sol3 (el meñique en Do3). */
export const C_POSITION: Record<0 | 1, number[]> = { 0: [60, 62, 64, 65, 67], 1: [55, 53, 52, 50, 48] };
/** Mano y dedo de una tecla de la posición de Do. */
export function fingerOf(midi: number): { hand: 0 | 1; finger: number } {
  const r = C_POSITION[0].indexOf(midi);
  return r >= 0 ? { hand: 0, finger: r + 1 } : { hand: 1, finger: C_POSITION[1].indexOf(midi) + 1 };
}

/** Controles: los 10 dedos (cada mano y las dos). */
export const FINGER_DRILLS: ReadingDrill[] = [
  { id: 'finger:right', mode: 'finger', title: 'Controles · mano derecha', detail: 'Sale un dedo: toca su tecla', clef: 'treble', pool: C_POSITION[0] },
  { id: 'finger:left', mode: 'finger', title: 'Controles · mano izquierda', detail: 'Sale un dedo: toca su tecla', clef: 'bass', pool: C_POSITION[1] },
  { id: 'finger:both', mode: 'finger', title: 'Controles · las dos manos', detail: 'Los 10 dedos, mezclados', clef: 'grand', pool: [...C_POSITION[1], ...C_POSITION[0]] },
];

export const READING_DRILLS: ReadingDrill[] = [
  { id: 'note:treble', mode: 'note', title: 'Nota rápida · clave de Sol', detail: 'Do4 a Sol5', clef: 'treble', pool: whiteKeysBetween(60, 79) },
  { id: 'note:bass', mode: 'note', title: 'Nota rápida · clave de Fa', detail: 'Fa2 a Do4', clef: 'bass', pool: whiteKeysBetween(41, 60) },
  { id: 'note:grand', mode: 'note', title: 'Nota rápida · las dos claves', detail: 'Fa2 a Sol5', clef: 'grand', pool: whiteKeysBetween(41, 79) },
  { id: 'guide:treble', mode: 'guide', title: 'Desde la nota guía · clave de Sol', detail: 'Lee la distancia desde una nota que ya conoces', clef: 'treble', pool: whiteKeysBetween(60, 79) },
  { id: 'guide:bass', mode: 'guide', title: 'Desde la nota guía · clave de Fa', detail: 'Lee la distancia desde una nota que ya conoces', clef: 'bass', pool: whiteKeysBetween(41, 60) },
  { id: 'step:treble', mode: 'step', title: 'Paso o salto · clave de Sol', detail: 'Tres notas: lee la distancia', clef: 'treble', pool: whiteKeysBetween(60, 79) },
  { id: 'step:bass', mode: 'step', title: 'Paso o salto · clave de Fa', detail: 'Tres notas: lee la distancia', clef: 'bass', pool: whiteKeysBetween(41, 60) },
];

/** Clave de dominio de una nota leída y tocada: la misma que usan las lecciones de leer y tocar. */
export const masteryKeyOf = (clef: Clef, midi: number) => `${clef}:${midi}`;
/** Dominio de un dedo (controles). */
export const fingerKeyOf = (midi: number) => `finger:${fingerOf(midi).hand}:${fingerOf(midi).finger}`;

/**
 * Nota siguiente: más a menudo las menos dominadas (y las que se acaban de fallar), nunca la misma dos veces.
 * `boost`: fallos recientes por nota, que vuelven antes.
 */
export function pickNote(
  pool: number[],
  clef: Clef | 'grand',
  mastery: Record<string, number>,
  boost: Map<number, number>,
  prev: number | null,
  rng: Rng,
  keyFor: (m: number) => string = (m) => masteryKeyOf(clefOf(clef, m), m),
): number {
  const options = pool.length > 1 ? pool.filter((m) => m !== prev) : pool;
  const weight = (m: number) => 1.15 - (mastery[keyFor(m)] ?? 0.5) + (boost.get(m) ?? 0);
  const total = options.reduce((a, m) => a + weight(m), 0);
  let r = rng() * total;
  for (const m of options) {
    r -= weight(m);
    if (r <= 0) return m;
  }
  return options[options.length - 1];
}

/** «Paso o salto»: tres notas blancas, cada una a una 2.ª (paso) o una 3.ª (salto) de la anterior, sin salir del rango. */
export function stepGroup(start: number, pool: number[], rng: Rng, size = 3): number[] {
  const lo = diatonicIndex(Math.min(...pool));
  const hi = diatonicIndex(Math.max(...pool));
  const out = [start];
  let d = diatonicIndex(start);
  while (out.length < size) {
    const moves = [-2, -1, 1, 2].filter((x) => d + x >= lo && d + x <= hi);
    const x = moves[Math.floor(rng() * moves.length)];
    d += x;
    out.push(fromDiatonic(d));
  }
  return out;
}

/** «Desde la nota guía»: la nota guía más cercana a la buscada (otra, no ella misma) y la buscada. */
export function guideGroup(target: number, clef: Clef): [number, number] {
  const d = diatonicIndex(target);
  const guide = GUIDES[clef]
    .filter((g) => g !== target)
    .reduce((a, b) => (Math.abs(diatonicIndex(b) - d) < Math.abs(diatonicIndex(a) - d) ? b : a));
  return [guide, target];
}

/**
 * «Calentar la lectura» tras una lección no superada: las notas de esa lección (y su clave). null si la lección
 * no es de leer notas.
 */
export function warmupFor(lesson: Lesson): { clef: Clef | 'grand'; pool: number[] } | null {
  const uniq = (xs: number[]) => [...new Set(xs)].sort((a, b) => a - b);
  switch (lesson.type) {
    case 'notes':
      if (lesson.kind !== 'read-play' && lesson.kind !== 'read-name') return null;
      return { clef: lesson.clef ?? 'grand', pool: uniq(lesson.pool) };
    case 'pair':
      return { clef: lesson.clef, pool: whiteKeysBetween(...lesson.range) };
    case 'melody':
      return { clef: lesson.clef, pool: uniq(lesson.position.filter((m) => !isBlack(m))) };
    case 'piece': {
      const p = getPiece(lesson.pieces[0]);
      const right = uniq(p.measures.flat().flatMap((n) => n.midis));
      if (!p.left) return right.length ? { clef: p.clef, pool: right } : null;
      return { clef: 'grand', pool: uniq([...right, ...p.left.flat().flatMap((n) => n.midis)]) };
    }
    default:
      return null;
  }
}

/** Puntuación de una partida: aciertos menos fallos (primero exactitud, luego velocidad). */
export const gymScore = (correct: number, wrong: number) => Math.max(0, correct - wrong);

/** XP fija por una partida del gimnasio: premia practicar, sin competir con las lecciones. */
export const GYM_XP = 3;
export const isGym = (lessonId: string) => lessonId.startsWith('gym:');

export interface GymSong {
  /** Pieza (pieces.ts). */
  piece: string;
  title: string;
  detail: string;
  /** Frases para imitar, en compases (desde 1). Después, la canción entera. */
  phrases: [number, number][];
}

export const GYM_SONGS: GymSong[] = [
  { piece: 'gym-estrellita', title: 'Estrellita, ¿dónde estás?', detail: 'Una mano, seis notas (Do a La)', phrases: [[1, 4], [5, 8], [9, 12]] },
  { piece: 'gym-martinillo', title: 'Martinillo', detail: 'Una mano, en Fa mayor', phrases: [[1, 2], [3, 4], [5, 6], [7, 8]] },
  { piece: 'gym-chopsticks', title: 'Chopsticks', detail: 'Dos dedos, dos notas a la vez', phrases: [[1, 4], [5, 8], [9, 12], [13, 16]] },
];
