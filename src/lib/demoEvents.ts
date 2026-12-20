// Notas de un ejemplo («Escuchar»): de la partitura a lo que suena, con ligaduras y dinámica.
import { GRACE_BEATS, onsets, type Dynamic } from './score.ts';

/** Una nota (o acorde, o silencio si no hay midis) de una mano, como en la partitura. */
export interface DemoNote {
  midis: number[];
  beats: number;
  /** Ligada a la siguiente: suena hasta el final de esa. */
  tie?: boolean;
  /** Continuación de una ligadura: no se vuelve a tocar. */
  tied?: boolean;
  /** Ligadura de una sola voz del acorde: esas notas siguen sonando en el siguiente. */
  tiePitches?: number[];
  /** Notas del acorde que vienen ligadas del anterior: no se vuelven a tocar. */
  held?: number[];
  dynamic?: Dynamic;
  /** Nota de adorno: suena un instante antes de la siguiente. */
  grace?: unknown;
}

export interface DemoEvent {
  midis: number[];
  /** Pulso de negra en que empieza, desde el principio. */
  beat: number;
  beats: number;
  velocity: number;
  /** Identifica la nota en la partitura: "mano:índice". */
  tag: string;
}

const VELOCITY: Record<Dynamic, number> = { pp: 34, p: 50, mp: 64, mf: 78, f: 94, ff: 110 };
const DEFAULT_VELOCITY = 70;
/** El acompañamiento (mano izquierda) un poco más suave que la melodía, como se enseña. */
const LEFT_SOFTER = 12;

/** Convierte las manos de una partitura en notas que suenan, con la dinámica escrita. */
export function demoEvents(hands: DemoNote[][]): DemoEvent[] {
  // La dinámica se escribe en una mano pero vale para las dos: se lee por pulsos.
  const changes: [number, number][] = [];
  hands.forEach((notes) => {
    let t = 0;
    for (const n of notes) {
      if (n.dynamic) changes.push([t, VELOCITY[n.dynamic]]);
      t += n.beats;
    }
  });
  changes.sort((a, b) => a[0] - b[0]);
  const velocityAt = (beat: number) => {
    let v = DEFAULT_VELOCITY;
    for (const [b, vel] of changes) if (b <= beat + 1e-6) v = vel;
    return v;
  };

  const out: DemoEvent[] = [];
  hands.forEach((notes, hand) => {
    let t = 0;
    const starts = onsets(notes);
    notes.forEach((n, i) => {
      if (n.midis.length && !n.tied) {
        if (n.grace) {
          out.push({ midis: n.midis, beat: starts[i], beats: GRACE_BEATS, velocity: Math.max(20, velocityAt(t) - 10), tag: `${hand}:${i}` });
          return;
        }
        const v = velocityAt(t) - (hand === 1 && hands.length > 1 ? LEFT_SOFTER : 0);
        // Cada nota suena hasta donde llegan sus ligaduras (en una ligadura de voz, solo las notas ligadas siguen).
        const length = (m: number) => {
          let beats = n.beats;
          // Sigue mientras la ligadura continúe: toda la nota (tied, aunque venga sin alturas) o esa voz.
          const goes = (j: number) =>
            notes[j]?.tie && notes[j + 1] && (notes[j + 1].tied || (notes[j + 1].midis.includes(m) && (!notes[j].tiePitches || notes[j].tiePitches!.includes(m))));
          for (let j = i; goes(j); j++)
            beats += notes[j + 1].beats;
          return beats;
        };
        const byLength = new Map<number, number[]>();
        for (const m of n.midis) {
          if (n.held?.includes(m)) continue;
          const b = length(m);
          byLength.set(b, [...(byLength.get(b) ?? []), m]);
        }
        for (const [beats, midis] of byLength) out.push({ midis, beat: t, beats, velocity: Math.max(20, v), tag: `${hand}:${i}` });
      }
      t += n.beats;
    });
  });
  return out.sort((a, b) => a.beat - b.beat);
}
