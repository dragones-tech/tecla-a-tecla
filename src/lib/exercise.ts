// Generación de preguntas y evaluación de respuestas.
import type {
  AnalysisLesson,
  EarLesson,
  KeyLesson,
  Lesson,
  MelodyLesson,
  NoteLesson,
  PairLesson,
  PieceLesson,
  RhythmLesson,
  ScaleLesson,
  TermLesson,
} from './course.ts';
import {
  type Clef,
  diatonicIndex,
  fromDiatonic,
  noteName,
  pcName,
  pitchClass,
  friendlyName,
  playPrompt,
  MIDDLE_C,
  whiteKeysBetween,
} from './notes.ts';
import { generateMelody, type MelodyNote } from './melody.ts';
import { generateSight } from './sight.ts';
import type { Piece } from './pieces.ts';
import {
  CADENCE_NAMES,
  cadencePhrase,
  foreignNotes,
  keyTitle,
  midisOf,
  modulationName,
  modulationPhrase,
  parseKey,
  playbackMelody,
  progressionChords,
  progressionLabel,
  targetKey,
  voiceAll,
  type Cadence,
  type Modulation,
  type Numeral,
  type Voiced,
} from './analysis.ts';
import type { ChordQuality, Hand, Tonic } from './theory.ts';
import { FLATS, SHARPS, whiteAbove, type Degree, type Inversion, type KeyName, type Spelling } from './harmony.ts';

interface QuestionBase {
  /** Claves para medir el dominio de lo que se practica en la pregunta. */
  masteryKeys: string[];
}

export interface NoteQuestion extends QuestionBase {
  type: 'notes';
  kind: NoteLesson['kind'];
  /** Clase de altura (find-pc) o número MIDI (el resto). */
  target: number;
  clef?: Clef;
}

export interface RhythmQuestion extends QuestionBase {
  type: 'rhythm';
  /** Un patrón por compás. */
  measures: string[];
  meter: number;
  bpm: number;
  /** Compás escrito, si no es meter/4 (por ejemplo «C|», alla breve). */
  time?: string;
  /** Negras por pulso: 2 en alla breve (se cuenta y se marca en blancas). */
  pulse?: number;
}

export interface ScaleQuestion extends QuestionBase {
  type: 'scale';
  tonic: Tonic;
  hand: Hand | 'both';
  octaves: 1 | 2;
  /** true = menor natural; 'harmonic' = menor armónica; 'melodic' = menor melódica. */
  minor?: boolean | 'harmonic' | 'melodic';
  /** Arpegio de la tríada en lugar de escala (siempre a dos octavas). */
  arpeggio?: boolean;
  /** Escala cromática desde la tónica. */
  chromatic?: boolean;
  bpm: number | null;
}

export interface EarQuestion extends QuestionBase {
  type: 'ear';
  mode: EarLesson['mode'];
  /** Nota grave del acorde o intervalo, o la nota a repetir (echo). */
  root: number;
  quality?: ChordQuality;
  interval?: number;
  /** function: el grado que suena. */
  fn?: 'I' | 'IV' | 'V';
  /** rhythm: el ritmo que suena y las opciones escritas (incluido él). */
  pattern?: string;
  options?: string[];
  /** cadence y progression: los acordes que suenan (bajo y tres notas), y la respuesta. */
  chords?: number[][];
  cadence?: Cadence;
  progression?: string;
  /** playback: la tonalidad (su acorde suena antes) y la melodía que hay que repetir. */
  key?: string;
  melody?: number[];
}

export interface AnalysisQuestion extends QuestionBase {
  type: 'analysis';
  mode: 'numeral' | 'cadence' | 'modulation';
  /** Armadura (la de partida). */
  key: string;
  chords: Voiced[];
  answer: string;
  options: { value: string; label: string }[];
  /** Grado de cada acorde, que se escribe debajo después de contestar. */
  labels: string[];
  /** La explicación de la respuesta. */
  explain: string;
}

export interface PairQuestion extends QuestionBase {
  type: 'pair';
  kind: PairLesson['kind'];
  first: number;
  second: number;
  clef: Clef;
  /** Distancia con signo en pasos de la escala: +1 = sube un paso, -2 = baja una 3ª. */
  steps: number;
}

export interface MelodyQuestion extends QuestionBase {
  type: 'melody';
  notes: MelodyNote[];
  clef: Clef;
  bpm: number | null;
  key?: string;
  meter?: 3 | 4;
  prepare?: boolean;
}

export interface SightQuestion extends QuestionBase {
  type: 'sight';
  piece: Piece;
  bpm: number | null;
}

export interface TermQuestion extends QuestionBase {
  type: 'term';
  term: string;
  /** Ids de los términos que aparecen como opciones (incluye la respuesta). */
  options: string[];
}

export interface PieceQuestion extends QuestionBase {
  type: 'piece';
  piece: string;
  bpm: number | null;
  prepare: boolean;
  memory?: boolean;
}

export interface KeyQuestion extends QuestionBase {
  type: 'keys';
  mode: KeyLesson['mode'];
  /** step: tecla de partida y movimiento en semitonos (±1, ±2). */
  start?: number;
  step?: number;
  /** accidental: la nota pedida. */
  spelling?: Spelling;
  /** chord: acorde y estado. */
  tonic?: Tonic;
  inversion?: Inversion;
  /** chord: el V7 de la tonalidad `tonic` (cuatro notas) en lugar del acorde mayor. */
  seventh?: boolean;
  /** keysig, relative: la armadura y en qué clave se ve. */
  key?: KeyName;
  clef?: Clef;
  /** symbol: el cifrado ("Am"). */
  symbol?: string;
  /** degree: el grado; la tonalidad va en tonic. */
  degree?: Degree;
  /** interval: número de intervalo; intervalName: además la nota de abajo y si suenan juntas. */
  size?: number;
  low?: number;
  harmonic?: boolean;
}

/** Técnica: un combo de dedos al empezar la lección (ver course.ts, warmup). */
export interface TechniqueQuestion extends QuestionBase {
  type: 'technique';
  combo: string;
}

export interface PedalQuestion extends QuestionBase {
  type: 'pedal';
  piece: string;
}

export type Question =
  | TechniqueQuestion
  | PedalQuestion
  | KeyQuestion
  | NoteQuestion
  | RhythmQuestion
  | ScaleQuestion
  | EarQuestion
  | PairQuestion
  | MelodyQuestion
  | TermQuestion
  | AnalysisQuestion
  | PieceQuestion
  | SightQuestion;

export type Rng = () => number;

/** Peso según el dominio (0–1): lo que menos dominas sale más. */
export function weightFor(mastery: number | undefined): number {
  return 1.25 - (mastery ?? 0);
}

function pickWeighted<T>(items: T[], weights: number[], rng: Rng): T {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function shuffle<T>(items: T[], rng: Rng): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Elige `count` elementos: primero cada uno una vez (en orden aleatorio) y luego según el dominio,
 * sin repetir el mismo dos veces seguidas.
 */
function pickSeries<T>(
  pool: T[],
  count: number,
  keyOf: (t: T) => string,
  mastery: Record<string, number>,
  rng: Rng,
): T[] {
  const out: T[] = shuffle(pool, rng).slice(0, count);
  while (out.length < count) {
    const prev = out[out.length - 1];
    const options = pool.length > 1 ? pool.filter((t) => t !== prev) : pool;
    out.push(pickWeighted(options, options.map((t) => weightFor(mastery[keyOf(t)])), rng));
  }
  return out;
}

const randInt = (lo: number, hi: number, rng: Rng) => lo + Math.floor(rng() * (hi - lo + 1));

// --- Lectura de notas ---

export function clefFor(lesson: NoteLesson, midi: number, rng: Rng): Clef | undefined {
  if (lesson.clef) return lesson.clef;
  if (!lesson.clefs) return undefined;
  if (midi > MIDDLE_C) return 'treble';
  if (midi < MIDDLE_C) return 'bass';
  return rng() < 0.5 ? 'treble' : 'bass';
}

export function noteMasteryKey(lesson: NoteLesson, target: number, clef?: Clef): string {
  switch (lesson.kind) {
    case 'find-pc':
      return lesson.naming === 'letters' ? `find-letter:${target}` : `find:${target}`;
    case 'to-letter':
    case 'to-solfege':
      return `${lesson.kind}:${target}`;
    case 'find-exact':
      return `key:${target}`;
    case 'read-play':
    case 'read-name':
      return lesson.naming === 'letters' ? `${clef}-letter:${target}` : `${clef}:${target}`;
  }
}

function noteQuestions(lesson: NoteLesson, mastery: Record<string, number>, rng: Rng): NoteQuestion[] {
  const defaultClef = (t: number) => lesson.clef ?? (lesson.clefs ? (t > MIDDLE_C ? 'treble' : 'bass') : undefined);
  const targets = pickSeries(lesson.pool, lesson.length, (t) => noteMasteryKey(lesson, t, defaultClef(t)), mastery, rng);
  return targets.map((target) => {
    const clef = clefFor(lesson, target, rng);
    return { type: 'notes', kind: lesson.kind, target, clef, masteryKeys: [noteMasteryKey(lesson, target, clef)] };
  });
}

// --- Lectura por intervalos ---

function pairQuestions(lesson: PairLesson, mastery: Record<string, number>, rng: Rng): PairQuestion[] {
  const [low, high] = [Math.min(...lesson.pool), Math.max(...lesson.pool)];
  const signed = lesson.steps.flatMap((n) => (n === 0 ? [0] : [n, -n]));
  const keyOf = (st: number, first?: number) =>
    lesson.kind === 'interval-name' ? `pair:${st}` : `pair-read:${lesson.clef}:${first}:${st}`;

  // En la lectura desde la guía, la segunda nota puede salir un poco del conjunto de guías.
  const slack = lesson.kind === 'interval-read' ? 4 : 0;
  const out: PairQuestion[] = [];
  let prevSecond: number | null = null;
  for (let tries = 0; out.length < lesson.length && tries < 1000; tries++) {
    const first = lesson.pool[Math.floor(rng() * lesson.pool.length)];
    const options = signed.filter((st) => {
      const m = fromDiatonic(diatonicIndex(first) + st);
      return m >= low - slack && m <= high + slack;
    });
    if (!options.length) continue;
    const st = pickWeighted(options, options.map((o) => weightFor(mastery[keyOf(o, first)])), rng);
    const second = fromDiatonic(diatonicIndex(first) + st);
    if (second === prevSecond && tries < 900) continue;
    prevSecond = second;
    out.push({ type: 'pair', kind: lesson.kind, first, second, clef: lesson.clef, steps: st, masteryKeys: [keyOf(st, first)] });
  }
  return out;
}

// --- Melodías ---

function melodyQuestions(lesson: MelodyLesson, rng: Rng): MelodyQuestion[] {
  return Array.from({ length: lesson.length }, () => ({
    type: 'melody',
    notes: generateMelody({
      position: lesson.position,
      measures: lesson.measures,
      skips: lesson.skips,
      meter: lesson.meter,
      eighths: lesson.eighths,
      rng,
    }),
    clef: lesson.clef,
    bpm: lesson.bpm,
    key: lesson.key,
    meter: lesson.meter,
    prepare: lesson.prepare,
    masteryKeys: [`melody:${lesson.id}`],
  }));
}

// --- Análisis armónico ---

const NUMERAL_NAMES: Partial<Record<Numeral, string>> = {
  I: 'I · tónica',
  i: 'i · tónica',
  ii: 'ii · supertónica',
  IV: 'IV · subdominante',
  iv: 'iv · subdominante',
  V: 'V · dominante',
  V7: 'V7 · dominante con séptima',
  vi: 'vi · superdominante',
  VI: 'VI · superdominante',
};

function analysisQuestions(lesson: AnalysisLesson, mastery: Record<string, number>, rng: Rng): AnalysisQuestion[] {
  const keyAt = () => lesson.keys[Math.floor(rng() * lesson.keys.length)];
  if (lesson.mode === 'numeral') {
    const targets = pickSeries(lesson.numerals!, lesson.length, (n) => `an:${n}`, mastery, rng);
    return targets.map((numeral) => {
      const key = keyAt();
      const k = parseKey(key);
      const chord = voiceAll([{ key: k, numeral }])[0];
      return {
        type: 'analysis',
        mode: 'numeral',
        key,
        chords: [chord],
        answer: numeral,
        options: lesson.numerals!.map((n) => ({ value: n, label: NUMERAL_NAMES[n]! })),
        labels: [numeral],
        explain: `En ${keyTitle(k)}, el bajo ${chord.bass.name} es el ${['1.º', '2.º', '3.º', '4.º', '5.º', '6.º', '7.º'][{ I: 0, i: 0, ii: 1, iii: 2, IV: 3, iv: 3, V: 4, V7: 4, vi: 5, VI: 5 }[numeral]]} grado: ${numeral}${numeral === 'V7' ? ' (con la séptima, ' + chord.upper[2].name + ')' : ''}`,
        masteryKeys: [`an:${numeral}`],
      };
    });
  }
  if (lesson.mode === 'cadence') {
    const targets = pickSeries(lesson.cadences!, lesson.length, (c) => `an:cad:${c}`, mastery, rng);
    return targets.map((cadence) => {
      const key = keyAt();
      const k = parseKey(key);
      const numerals = cadencePhrase(cadence, rng);
      return {
        type: 'analysis',
        mode: 'cadence',
        key,
        chords: voiceAll(numerals.map((numeral) => ({ key: k, numeral }))),
        answer: cadence,
        options: lesson.cadences!.map((c) => ({ value: c, label: CADENCE_NAMES[c] })),
        labels: numerals,
        explain: `Los dos últimos acordes son ${numerals[2]}–${numerals[3]}: cadencia ${CADENCE_NAMES[cadence].split(' ')[0].toLowerCase()}`,
        masteryKeys: [`an:cad:${cadence}`],
      };
    });
  }
  const targets = pickSeries(lesson.modulations!, lesson.length, (m) => `an:mod:${m}`, mastery, rng);
  return targets.map((m) => {
    const key = keyAt();
    const home = parseKey(key);
    const phrase = modulationPhrase(home, m);
    const t = targetKey(home, m);
    const chords = voiceAll(phrase);
    const foreign = foreignNotes(home, chords);
    return {
      type: 'analysis',
      mode: 'modulation',
      key,
      chords,
      answer: m,
      options: lesson.modulations!.map((x) => ({ value: x, label: modulationName(home, x) })),
      labels: phrase.map((c) => c.numeral),
      explain:
        m === 'stay'
          ? `No aparece ninguna alteración nueva y la frase cierra con V7–I de ${keyTitle(home)}`
          : `Aparece ${foreign.join(' y ')}, que no está en ${keyTitle(home)}, y la frase cierra con V7–${t.minor ? 'i' : 'I'} de ${keyTitle(t)}. Desde el compás 3 los grados son de ${keyTitle(t)}`,
      masteryKeys: [`an:mod:${m}`],
    };
  });
}

// --- Signos y términos ---

function termQuestions(lesson: TermLesson, mastery: Record<string, number>, rng: Rng): TermQuestion[] {
  const terms = pickSeries(lesson.terms, lesson.length, (t) => `term:${t}`, mastery, rng);
  return terms.map((term) => {
    // Tres distractores del mismo conjunto, en orden aleatorio.
    const others = shuffle(lesson.terms.filter((t) => t !== term), rng).slice(0, 3);
    return { type: 'term', term, options: shuffle([term, ...others], rng), masteryKeys: [`term:${term}`] };
  });
}

// --- Piezas: en el orden de la lección ---

function pieceQuestions(lesson: PieceLesson): PieceQuestion[] {
  return Array.from({ length: lesson.length }, (_, i) => {
    const piece = lesson.pieces[i % lesson.pieces.length];
    return {
      type: 'piece',
      piece,
      bpm: lesson.bpm,
      prepare: lesson.prepare,
      memory: lesson.memory,
      masteryKeys: [`piece:${piece}:${lesson.memory ? 'memory' : lesson.bpm ? 'tempo' : 'free'}`],
    };
  });
}

// --- Ritmo: cada pregunta son dos compases distintos ---

function rhythmQuestions(lesson: RhythmLesson, mastery: Record<string, number>, rng: Rng): RhythmQuestion[] {
  const key = (p: string) => `rhythm:${lesson.meter}:${p}`;
  const series = pickSeries(lesson.patterns, lesson.length * 2, key, mastery, rng);
  return Array.from({ length: lesson.length }, (_, i) => {
    const measures = series.slice(i * 2, i * 2 + 2);
    return {
      type: 'rhythm',
      measures,
      meter: lesson.meter,
      bpm: lesson.bpm,
      ...(lesson.time ? { time: lesson.time } : {}),
      ...(lesson.pulse ? { pulse: lesson.pulse } : {}),
      masteryKeys: measures.map(key),
    };
  });
}

// --- Escalas: en el orden de la lección, repitiendo si hace falta ---

function scaleQuestions(lesson: ScaleLesson): ScaleQuestion[] {
  return Array.from({ length: lesson.length }, (_, i) => {
    const { tonic, hand, minor } = lesson.scales[i % lesson.scales.length];
    const mode = lesson.bpm ? 'tempo' : 'free';
    const octaves = lesson.octaves ?? 1;
    // La clave de dominio de una octava no cambia, para conservar el progreso guardado.
    const m = minor === 'harmonic' ? 'mh' : minor === 'melodic' ? 'mm' : minor ? 'm' : '';
    const kind = lesson.arpeggio ? 'arp' : lesson.chromatic ? 'chrom' : 'scale';
    const key = `${kind}:${tonic}${m}:${hand}:${mode}${octaves === 2 && !lesson.arpeggio ? ':2' : ''}`;
    return {
      type: 'scale',
      tonic,
      hand,
      octaves: lesson.arpeggio ? 2 : octaves,
      minor,
      arpeggio: lesson.arpeggio,
      chromatic: lesson.chromatic,
      bpm: lesson.bpm,
      masteryKeys: [key],
    };
  });
}

// --- Oído ---

function earQuestions(lesson: EarLesson, mastery: Record<string, number>, rng: Rng): EarQuestion[] {
  switch (lesson.mode) {
    case 'quality': {
      // Aquí sí se permite repetir: con dos opciones, alternar siempre sería predecible.
      const options: ChordQuality[] = ['major', 'minor'];
      return Array.from({ length: lesson.length }, () => {
        const quality = pickWeighted(options, options.map((q) => weightFor(mastery[`chord:${q}`])), rng);
        return { type: 'ear', mode: 'quality', root: randInt(48, 64, rng), quality, masteryKeys: [`chord:${quality}`] };
      });
    }
    case 'interval': {
      const ints = pickSeries(lesson.intervals!, lesson.length, (n) => `interval:${n}`, mastery, rng);
      return ints.map((interval) => ({
        type: 'ear',
        mode: 'interval',
        root: randInt(53, 67, rng),
        interval,
        masteryKeys: [`interval:${interval}`],
      }));
    }
    case 'function': {
      const fns = pickSeries(lesson.functions!, lesson.length, (f) => `fn:${f}`, mastery, rng);
      return fns.map((fn) => ({ type: 'ear', mode: 'function', root: randInt(48, 55, rng), fn, masteryKeys: [`fn:${fn}`] }));
    }
    case 'rhythm': {
      const pool = lesson.patterns!;
      const targets = pickSeries(pool, lesson.length, (p) => `dict:${p}`, mastery, rng);
      return targets.map((pattern) => {
        // Dos ritmos más de la misma lección, para elegir entre tres.
        const others = pool.filter((p) => p !== pattern).sort(() => rng() - 0.5).slice(0, 2);
        const options = [pattern, ...others].sort(() => rng() - 0.5);
        return { type: 'ear', mode: 'rhythm', root: 72, pattern, options, masteryKeys: [`dict:${pattern}`] };
      });
    }
    case 'echo': {
      const targets = pickSeries(lesson.pool!, lesson.length, (m) => `echo:${m}`, mastery, rng);
      return targets.map((root) => ({ type: 'ear', mode: 'echo', root, masteryKeys: [`echo:${root}`] }));
    }
    case 'cadence': {
      const targets = pickSeries(lesson.cadences!, lesson.length, (c) => `cad:${c}`, mastery, rng);
      return targets.map((cadence) => {
        const key = parseKey(lesson.keys![Math.floor(rng() * lesson.keys!.length)]);
        const chords = voiceAll(cadencePhrase(cadence, rng).map((numeral) => ({ key, numeral }))).map(midisOf);
        return { type: 'ear', mode: 'cadence', root: chords[0][0], chords, cadence, masteryKeys: [`cad:${cadence}`] };
      });
    }
    case 'progression': {
      const targets = pickSeries(lesson.progressions!, lesson.length, (p) => `prog:${p}`, mastery, rng);
      return targets.map((progression) => {
        const key = parseKey(lesson.keys![Math.floor(rng() * lesson.keys!.length)]);
        const chords = voiceAll(progressionChords(key, progression)).map(midisOf);
        return { type: 'ear', mode: 'progression', root: chords[0][0], chords, progression, masteryKeys: [`prog:${progression}`] };
      });
    }
    case 'playback':
      return Array.from({ length: lesson.length }, () => {
        const key = lesson.keys![Math.floor(rng() * lesson.keys!.length)];
        const k = parseKey(key);
        // La tónica entre Fa3 y Mi4: la melodía cabe en el centro del teclado.
        const low = 53 + ((((voiceAll([{ key: k, numeral: k.minor ? 'i' : 'I' }])[0].bass.midi - 53) % 12) + 12) % 12);
        const melody = playbackMelody(k, low, lesson.notes ?? 4, lesson.skips ?? false, rng);
        return { type: 'ear', mode: 'playback', root: melody[0], key, melody, masteryKeys: [`playback:${lesson.id}`] } as EarQuestion;
      });
  }
}

// --- Teoría en el teclado ---

function keyQuestions(lesson: KeyLesson, mastery: Record<string, number>, rng: Rng): KeyQuestion[] {
  switch (lesson.mode) {
    case 'step': {
      const kinds = lesson.steps!.flatMap((n) => [n, -n]);
      const steps = pickSeries(kinds, lesson.length, (n) => `step:${n}`, mastery, rng);
      // Se parte de teclas blancas, como en los métodos: el nombre de la tecla de partida es sencillo.
      const starts = whiteKeysBetween(55, 72);
      return steps.map((step) => ({
        type: 'keys',
        mode: 'step',
        start: starts[Math.floor(rng() * starts.length)],
        step,
        masteryKeys: [`step:${step}`],
      }));
    }
    case 'accidental': {
      const pool = lesson.accidentals!.flatMap((a) => (a === 'sharp' ? SHARPS : FLATS));
      const key = (s: Spelling) => `acc:${s.letter}:${s.alt}`;
      return pickSeries(pool, lesson.length, key, mastery, rng).map((spelling) => ({
        type: 'keys',
        mode: 'accidental',
        spelling,
        masteryKeys: [key(spelling)],
      }));
    }
    case 'chord': {
      const pool = lesson.chords!.flatMap((tonic) => lesson.inversions!.map((inversion) => ({ tonic, inversion })));
      const key = (c: { tonic: Tonic; inversion: Inversion }) => `${lesson.seventh ? 'v7' : 'chord'}:${c.tonic}:${c.inversion}`;
      return pickSeries(pool, lesson.length, key, mastery, rng).map((c) => ({
        type: 'keys',
        mode: 'chord',
        ...c,
        ...(lesson.seventh ? { seventh: true } : {}),
        masteryKeys: [key(c)],
      }));
    }
    case 'symbol':
      return pickSeries(lesson.symbols!, lesson.length, (s) => `sym:${s}`, mastery, rng).map((symbol) => ({
        type: 'keys',
        mode: 'symbol',
        symbol,
        masteryKeys: [`sym:${symbol}`],
      }));
    case 'degree': {
      const pool = lesson.chords!.flatMap((tonic) => lesson.degrees!.map((degree) => ({ tonic, degree })));
      const key = (d: { tonic: Tonic; degree: Degree }) => `deg:${d.tonic}:${d.degree}`;
      return pickSeries(pool, lesson.length, key, mastery, rng).map((d) => ({
        type: 'keys',
        mode: 'degree',
        ...d,
        // Lo que se domina es el grado (saber qué es el IV), en cualquier tonalidad.
        masteryKeys: [key(d), `deg:${d.degree}`],
      }));
    }
    case 'keysig':
    case 'relative': {
      const mode = lesson.mode;
      return pickSeries(lesson.keys!, lesson.length, (k) => `${mode}:${k}`, mastery, rng).map((key) => ({
        type: 'keys',
        mode,
        key,
        clef: rng() < 0.5 ? 'treble' : 'bass',
        masteryKeys: [`${mode}:${key}`],
      }));
    }
    case 'interval': {
      // Se parte de teclas blancas cerca del Do central, para que el intervalo quede a mano.
      const starts = whiteKeysBetween(57, 67);
      return pickSeries(lesson.sizes!, lesson.length, (n) => `int:${n}`, mastery, rng).map((size) => ({
        type: 'keys',
        mode: 'interval',
        start: starts[Math.floor(rng() * starts.length)],
        size,
        masteryKeys: [`int:${size}`],
      }));
    }
    case 'intervalName': {
      // En clave de Sol, dentro del pentagrama o muy cerca: de Do4 a La5.
      return pickSeries(lesson.sizes!, lesson.length, (n) => `intname:${n}`, mastery, rng).map((size) => {
        const lows = whiteKeysBetween(60, 81).filter((m) => whiteAbove(m, size) <= 81);
        return {
          type: 'keys',
          mode: 'intervalName',
          low: lows[Math.floor(rng() * lows.length)],
          size,
          harmonic: rng() < 0.4,
          masteryKeys: [`intname:${size}`],
        };
      });
    }
  }
}

export function buildQuestions(lesson: Lesson, mastery: Record<string, number>, rng: Rng = Math.random): Question[] {
  const warmup: Question[] = (lesson.warmup ?? []).map((combo) => ({ type: 'technique', combo, masteryKeys: [`combo:${combo}`] }));
  return [...warmup, ...lessonQuestions(lesson, mastery, rng)];
}

function lessonQuestions(lesson: Lesson, mastery: Record<string, number>, rng: Rng): Question[] {
  switch (lesson.type) {
    case 'keys':
      return keyQuestions(lesson, mastery, rng);
    case 'notes':
      return noteQuestions(lesson, mastery, rng);
    case 'rhythm':
      return rhythmQuestions(lesson, mastery, rng);
    case 'scale':
      return scaleQuestions(lesson);
    case 'ear':
      return earQuestions(lesson, mastery, rng);
    case 'pair':
      return pairQuestions(lesson, mastery, rng);
    case 'melody':
      return melodyQuestions(lesson, rng);
    case 'term':
      return termQuestions(lesson, mastery, rng);
    case 'analysis':
      return analysisQuestions(lesson, mastery, rng);
    case 'piece':
      return pieceQuestions(lesson);
    case 'sight':
      return Array.from({ length: lesson.length }, () => ({
        type: 'sight',
        piece: generateSight({ ...lesson.sight, rng }),
        bpm: lesson.bpm,
        masteryKeys: [`sight:${lesson.id}`],
      }));
    case 'pedal':
      return Array.from({ length: lesson.length }, (_, i) => {
        const piece = lesson.pieces[i % lesson.pieces.length];
        return { type: 'pedal', piece, masteryKeys: [`pedal:${piece}`] };
      });
  }
}

// --- Evaluación de notas ---

/** Texto de la consigna de una pregunta de notas. */
export function promptFor(q: NoteQuestion): string {
  switch (q.kind) {
    case 'find-pc':
      return playPrompt(q.target);
    case 'to-letter':
      return `¿Qué letra es ${pcName(q.target, 'solfege')}?`;
    case 'to-solfege':
      return `¿Cómo se llama ${pcName(q.target, 'letters')} en solfeo?`;
    case 'find-exact':
      return `Toca el ${friendlyName(q.target)}`;
    case 'read-play':
      return 'Toca esta nota';
    case 'read-name':
      return '¿Qué nota es?';
  }
}

export interface Verdict {
  correct: boolean;
  /** Explicación cuando la respuesta es incorrecta. */
  message?: string;
}

/** Evalúa una tecla tocada (número MIDI) contra una nota esperada. */
export function checkKey(q: Pick<NoteQuestion, 'kind' | 'target'>, played: number): Verdict {
  switch (q.kind) {
    case 'find-pc':
    case 'read-name':
    case 'to-letter':
    case 'to-solfege':
      if (pitchClass(played) === pitchClass(q.target)) return { correct: true };
      return { correct: false, message: `Tocaste ${pcName(played)}. Era ${pcName(q.target)}.` };
    case 'find-exact':
    case 'read-play':
      if (played === q.target) return { correct: true };
      if (pitchClass(played) === pitchClass(q.target)) {
        const dir = played < q.target ? 'más arriba (a la derecha)' : 'más abajo (a la izquierda)';
        return {
          correct: false,
          message: `Nota correcta, octava equivocada: tocaste ${noteName(played)}. Era ${noteName(q.target)}, ${dir}.`,
        };
      }
      return { correct: false, message: `Tocaste ${noteName(played)}. Era ${friendlyName(q.target)}.` };
  }
}

/** Evalúa un nombre elegido con los botones (read-name y traducciones). */
export function checkName(q: Pick<NoteQuestion, 'target'> & Partial<Pick<NoteQuestion, 'kind'>>, chosenPc: number): Verdict {
  if (pitchClass(chosenPc) === pitchClass(q.target)) return { correct: true };
  // En las traducciones se nombra en el sistema de las respuestas.
  const n = q.kind === 'to-letter' ? 'letters' : q.kind === 'to-solfege' ? 'solfege' : undefined;
  return { correct: false, message: `Elegiste ${pcName(chosenPc, n)}. Era ${pcName(q.target, n)}.` };
}

/** Nombre de un movimiento: "sube un paso (2ª)", "baja una 3ª", "repite". */
export function stepName(steps: number): string {
  if (steps === 0) return 'Repite la nota';
  const dir = steps > 0 ? 'Sube' : 'Baja';
  const n = Math.abs(steps);
  const what = n === 1 ? 'un paso (2ª)' : n === 2 ? 'un salto de 3ª' : `una ${n + 1}ª`;
  return `${dir} ${what}`;
}
