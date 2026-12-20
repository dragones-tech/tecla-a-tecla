// Partituras escritas como texto, para poder transcribir piezas y ejercicios con exactitud.
//
// Formato: compases separados por "|"; cada nota es "altura:duración:marcas...".
//   altura:   c4, f#4, bb3 (letra, alteración opcional, octava), un acorde "c3+e3+g3"
//             (marca "8va": bajo un signo de octava, se escribe una octava más abajo; "fermata": calderón; "." staccato, "acc" acento, "ten" tenuto, "sf" sforzando; "grace"/"acciac": nota de adorno, sin duración)
//             o "r" para un silencio ("s": silencio invisible, para el hueco antes de una anacrusa)
//   duración: w, h, hd, q, qd, 8, 16 (por defecto q)
//   marcas:   pp p mp mf f ff (dinámica desde esta nota), < (empieza crescendo),
//             > (empieza diminuendo), ! (termina la horquilla en esta nota), 1–5 (dedo)
// Ejemplo: "| c4:h:p:1 d4 e4:q:3 | f4:<:1 g4 a4 b4:! |"
import { parsePattern } from "./rhythm.ts";

export type Dynamic = "pp" | "p" | "mp" | "mf" | "f" | "ff";
export const DYNAMIC_LEVEL: Record<Dynamic, number> = {
  pp: 1,
  p: 2,
  mp: 3,
  mf: 4,
  f: 5,
  ff: 6,
};

export interface PieceNote {
  /** null = silencio. En un acorde, la primera nota escrita. */
  midi: number | null;
  /** Clave de VexFlow ("f#/4"); para silencios, la posición por defecto. */
  vex: string;
  /** Todas las notas (más de una en un acorde); vacío en un silencio. */
  midis: number[];
  vexes: string[];
  duration: string;
  dotted: boolean;
  beats: number;
  dynamic?: Dynamic;
  hairpinStart?: "<" | ">";
  hairpinEnd?: boolean;
  finger?: number;
  /** Ligadura de prolongación: se une con la nota siguiente (misma altura), que no se vuelve a tocar. */
  tie?: boolean;
  /** Es la continuación de una ligadura: se dibuja, pero no se toca (se sostiene). */
  tied?: boolean;
  /**
   * Ligaduras de una sola voz dentro de un acorde ("c5~+e4"): las notas que siguen sonando en el acorde siguiente
   * mientras otra voz se mueve. En la nota que continúa, `held` son las que se sostienen (no se vuelven a tocar).
   */
  tiePitches?: number[];
  held?: number[];
  /** Articulaciones: punto (staccato, corta), acento (>, más fuerte), raya (tenuto, sostenida). */
  staccato?: boolean;
  accent?: boolean;
  tenuto?: boolean;
  /** Nota de adorno (pequeña): no cuenta en el compás; se toca justo antes de la nota siguiente. slash = acciaccatura (tachada). */
  grace?: "slur" | "slash";
  /** sf (sforzando): esa nota sola, de golpe más fuerte; no cambia la dinámica que sigue. */
  sforzando?: boolean;
  /** Calderón: se sostiene más de lo que vale, a gusto del intérprete. */
  fermata?: boolean;
  /** Bajo un signo de octava (8va): suena como está, se escribe una octava más abajo. */
  ottava?: boolean;
  /** Parte de un tresillo: tres figuras en el tiempo de dos. */
  triplet?: boolean;
  /** Grupo irregular: n figuras en el tiempo de m (["tup4/3"]: cuatro corcheas en el tiempo de tres). */
  tuplet?: [number, number];
  /** Silencio invisible: el hueco del compás de anacrusa (las notas antes del primer tiempo fuerte). */
  hidden?: boolean;
  /** Sílaba de la letra bajo la nota (la línea de la voz en una canción para piano y voz). */
  lyric?: string;
}

const LETTER_PC: Record<string, number> = {
  c: 0,
  d: 2,
  e: 4,
  f: 5,
  g: 7,
  a: 9,
  b: 11,
};
const DYNAMICS = new Set(["pp", "p", "mp", "mf", "f", "ff"]);

function parseNote(tok: string, clef: "treble" | "bass"): PieceNote {
  const [pitch, ...rest] = tok.split(":");
  // La duración va en segundo lugar si existe; si no, negra.
  const durTok =
    rest.length && /^(w|h|q|8|16|32)(d|t)?$/.test(rest[0]) ? rest.shift()! : "q";
  const [fig] = parsePattern(durTok);
  const note: PieceNote = {
    midi: null,
    vex: clef === "treble" ? "b/4" : "d/3",
    midis: [],
    vexes: [],
    duration: fig.duration,
    dotted: fig.dotted,
    beats: fig.beats,
  };
  if (fig.triplet) note.triplet = true;

  if (pitch === "s") note.hidden = true;
  else if (pitch !== "r") {
    for (const part of pitch.split("+")) {
      const m = /^([a-g])(##|#|bb|b)?(\d)(~)?$/.exec(part);
      if (!m) throw new Error(`Altura desconocida: ${part}`);
      const [, letter, acc = "", oct] = m;
      const ALT: Record<string, number> = { "##": 2, "#": 1, "": 0, b: -1, bb: -2 };
      note.midis.push((Number(oct) + 1) * 12 + LETTER_PC[letter] + ALT[acc]);
      note.vexes.push(`${letter}${acc}/${oct}`);
      if (m[4]) (note.tiePitches ??= []).push(note.midis[note.midis.length - 1]);
    }
    note.midi = note.midis[0];
    note.vex = note.vexes[0];
  }
  for (const mark of rest) {
    if (DYNAMICS.has(mark)) note.dynamic = mark as Dynamic;
    else if (mark === "<" || mark === ">") note.hairpinStart = mark;
    else if (mark === "!") note.hairpinEnd = true;
    else if (/^[1-5]$/.test(mark)) note.finger = Number(mark);
    else if (mark === "~") note.tie = true;
    else if (mark === "8va") note.ottava = true;
    else if (/^tup\d+\/\d+$/.test(mark)) {
      const [n, m] = mark.slice(3).split("/").map(Number);
      note.tuplet = [n, m];
      note.beats = (note.beats * m) / n;
    }
    else if (mark === "fermata") note.fermata = true;
    else if (mark === ".") note.staccato = true;
    else if (mark === "acc") note.accent = true;
    else if (mark === "ten") note.tenuto = true;
    else if (mark === "sf") note.sforzando = true;
    else if (mark === "grace" || mark === "acciac") {
      // Nota de adorno: no ocupa tiempo del compás; se toca justo antes de la nota que adorna.
      note.grace = mark === "acciac" ? "slash" : "slur";
      note.beats = 0;
    }
    else throw new Error(`Marca desconocida: ${mark} en ${tok}`);
  }
  return note;
}

/** Lee una partitura en texto y comprueba que cada compás esté completo. */
export function parseScore(
  src: string,
  /** Pulsos de negra por compás; una lista si el compás cambia (uno por compás). */
  meter: number | number[],
  clef: "treble" | "bass",
): PieceNote[][] {
  const measures = src
    .split("|")
    .map((m) => m.trim())
    .filter(Boolean)
    .map((m) => m.split(/\s+/).map((tok) => parseNote(tok, clef)));
  measures.forEach((m, i) => {
    const beats = m.reduce((a, n) => a + n.beats, 0);
    const want = Array.isArray(meter) ? meter[i] : meter;
    // Un compás sin medida (una cadencia, «senza tempo») dura lo que sumen sus notas.
    if (Number.isNaN(want)) return;
    if (Math.abs(beats - want) > 1e-9)
      throw new Error(
        `El compás ${i + 1} tiene ${beats} pulsos en vez de ${want}`,
      );
  });
  // Ligaduras: la nota siguiente, de la misma altura, es la continuación (también tras la barra de compás).
  const flat = measures.flat();
  flat.forEach((n, i) => {
    if (n.tiePitches) {
      // Ligadura de una voz: esas notas siguen en el acorde siguiente, que puede traer notas nuevas.
      const next = flat[i + 1];
      if (n.tie) throw new Error(`Ligadura de acorde y de nota a la vez en ${n.vexes.join("+")}`);
      if (!next || n.tiePitches.some((m) => !next.midis.includes(m)))
        throw new Error(`La ligadura de ${n.vexes.join("+")} no llega a una nota igual`);
      n.tie = true;
      if (next.midis.every((m) => n.tiePitches!.includes(m))) next.tied = true;
      else next.held = [...n.tiePitches];
      return;
    }
    if (!n.tie) return;
    const next = flat[i + 1];
    // La continuación es la misma nota o acorde, o parte del acorde (en un acorde ligado, una sola nota que sigue).
    if (!next || !next.midis.length || next.midis.some((m) => !n.midis.includes(m)))
      throw new Error(`La ligadura de ${n.vexes.join("+")} no llega a una nota igual`);
    next.tied = true;
  });
  return measures;
}

// --- Evaluación de la dinámica ---
// Se compara la fuerza de las pulsaciones (velocidad MIDI, 1–127) entre secciones, en relación con
// lo que tú mismo tocas: así no depende de la sensibilidad de cada teclado.

export interface DynamicCheck {
  label: string;
  ok: boolean;
  detail: string;
}

/** Diferencia mínima de velocidad media para considerar que sí cambiaste la dinámica. */
export const DYNAMIC_MARGIN = 10;

export function evaluateDynamics(
  notes: Pick<PieceNote, "midi" | "dynamic" | "hairpinStart" | "hairpinEnd">[],
  velocities: (number | undefined)[],
): DynamicCheck[] {
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const checks: DynamicCheck[] = [];

  // Secciones entre marcas de dinámica.
  const sections: { dyn: Dynamic; vels: number[] }[] = [];
  notes.forEach((n, i) => {
    if (n.dynamic) sections.push({ dyn: n.dynamic, vels: [] });
    const v = velocities[i];
    if (n.midi !== null && v !== undefined && sections.length)
      sections[sections.length - 1].vels.push(v);
  });
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1];
    const b = sections[i];
    if (!a.vels.length || !b.vels.length || a.dyn === b.dyn) continue;
    const want = Math.sign(DYNAMIC_LEVEL[b.dyn] - DYNAMIC_LEVEL[a.dyn]);
    const diff = mean(b.vels) - mean(a.vels);
    const ok = Math.sign(diff) === want && Math.abs(diff) >= DYNAMIC_MARGIN;
    checks.push({
      label: `${a.dyn} → ${b.dyn}`,
      ok,
      detail: `fuerza media ${Math.round(mean(a.vels))} → ${Math.round(mean(b.vels))}`,
    });
  }

  // Horquillas: la última nota frente a la primera.
  let start: { i: number; type: "<" | ">" } | null = null;
  notes.forEach((n, i) => {
    if (n.hairpinEnd && start) {
      const span = notes
        .slice(start.i, i + 1)
        .map((x, k) => (x.midi !== null ? velocities[start!.i + k] : undefined))
        .filter((v): v is number => v !== undefined);
      if (span.length >= 2) {
        const diff = span[span.length - 1] - span[0];
        const want = start.type === "<" ? 1 : -1;
        checks.push({
          label: start.type === "<" ? "crescendo" : "diminuendo",
          ok: Math.sign(diff) === want && Math.abs(diff) >= DYNAMIC_MARGIN,
          detail: `de ${span[0]} a ${span[span.length - 1]}`,
        });
      }
      start = null;
    }
    if (n.hairpinStart) start = { i, type: n.hairpinStart };
  });
  return checks;
}

// --- Manos juntas: las notas de las dos manos, agrupadas por el momento en que empiezan ---

export interface HandRef {
  /** 0 = mano derecha (pentagrama de arriba), 1 = mano izquierda. */
  hand: number;
  /** Índice de la nota dentro de la mano (compases aplanados). */
  index: number;
}

export interface ChordEvent {
  /** Pulso en que empieza, desde el principio. */
  beat: number;
  /** Notas que hay que tocar juntas (sin repetir). */
  midis: number[];
  refs: HandRef[];
}

/** Cuánto antes del pulso suena cada nota de adorno (en pulsos). */
export const GRACE_BEATS = 0.125;

/**
 * Pulso en que empieza cada nota. Las notas de adorno no ocupan tiempo: se adelantan a la nota que adornan,
 * GRACE_BEATS cada una, para que se toquen antes y en orden.
 */
export function onsets(notes: { beats: number; grace?: unknown }[]): number[] {
  const out: number[] = [];
  let t = 0;
  notes.forEach((n, i) => {
    let k = 0;
    if (n.grace) for (let j = i; notes[j]?.grace; j++) k++;
    out.push(Math.round((t - k * GRACE_BEATS) * 1000) / 1000);
    t += n.beats;
  });
  return out;
}

export function toEvents(hands: PieceNote[][]): ChordEvent[] {
  const byBeat = new Map<number, ChordEvent>();
  hands.forEach((notes, hand) => {
    const starts = onsets(notes);
    notes.forEach((n, index) => {
      const beat = starts[index];
      if (!n.midis.length || n.tied) return;
      let ev = byBeat.get(beat);
      if (!ev) byBeat.set(beat, (ev = { beat, midis: [], refs: [] }));
      // Las notas sostenidas de una ligadura de voz no se vuelven a tocar.
      for (const m of n.midis) if (!ev.midis.includes(m) && !n.held?.includes(m)) ev.midis.push(m);
      ev.refs.push({ hand, index });
    });
  });
  return [...byBeat.values()].sort((a, b) => a.beat - b.beat);
}

/** Pulsos de negra de un compás escrito: "3/4" → 3, "6/8" → 3, "12/8" → 6, "C" y "C|" → 4. */
export function beatsOf(time: string): number {
  if (time === "C" || time === "C|") return 4;
  // Sin medida (cadencia): no hay un número fijo de pulsos.
  if (time === "free") return NaN;
  const [n, d] = time.split("/").map(Number);
  return (n * 4) / d;
}

/** Pulso en que empieza cada compás, contando lo que suma cada uno (el compás puede cambiar). */
export function measureStarts(measures: { beats: number }[][]): number[] {
  const out: number[] = [];
  let t = 0;
  for (const m of measures) {
    out.push(t);
    t += m.reduce((a, n) => a + n.beats, 0);
  }
  return out;
}

/** Índice del compás que suena en el pulso b. */
export function measureAt(starts: number[], b: number): number {
  let i = 0;
  while (i + 1 < starts.length && starts[i + 1] <= b + 1e-9) i++;
  return i;
}

const FIFTHS: Record<string, number> = {
  C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, 'C#': 7, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6, Cb: -7,
  Am: 0, Em: 1, Bm: 2, 'F#m': 3, 'C#m': 4, 'G#m': 5, 'D#m': 6, Dm: -1, Gm: -2, Cm: -3, Fm: -4, Bbm: -5, Ebm: -6,
};
/** Alteraciones de una armadura ("E" → 4, "Cm" → 3). */
/** La armadura lleva bemoles. */
export function keyFlats(key: string): boolean {
  return (FIFTHS[key] ?? 0) < 0;
}

export function keyAccidentals(key: string): number {
  return Math.abs(FIFTHS[key] ?? 0);
}
