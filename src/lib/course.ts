// Contenido del curso: unidades y lecciones, siguiendo las etapas del plan.
import type { SightOptions } from './sight.ts';
import { type Clef, type Naming, whiteKeysBetween, WHITE_PCS } from './notes.ts';
import type { Hand, Tonic } from './theory.ts';
import type { Degree, Inversion, KeyName } from './harmony.ts';
import type { Cadence, Modulation, Numeral } from './analysis.ts';
import { barNumber, getPiece } from './pieces.ts';

/**
 * Tipos de ejercicio:
 * - find-pc:    "Toca un Re" (cualquier octava).
 * - find-exact: "Toca el Do central" (tecla exacta).
 * - read-play:  se muestra una nota en el pentagrama; hay que tocar esa tecla exacta.
 * - read-name:  se muestra una nota en el pentagrama; hay que decir su nombre.
 * - to-letter:  se da el nombre en solfeo; hay que elegir la letra (Sol → G).
 * - to-solfege: se da la letra; hay que elegir el nombre en solfeo (G → Sol).
 */
export type ExerciseKind = 'find-pc' | 'find-exact' | 'read-play' | 'read-name' | 'to-letter' | 'to-solfege';

/** Bloques de la sesión de práctica, en el orden del plan: calentamiento, lectura, canción, pieza, oído y teoría. */
export type Block = 'tecnica' | 'lectura' | 'canciones' | 'repertorio' | 'teoria';

/**
 * Un paso de la explicación que precede a la lección (como las páginas del método antes de los ejercicios):
 * un texto corto, un dibujo en el pentagrama y, si se pide, tocar esas notas en el piano para seguir.
 */
export interface IntroStep {
  title: string;
  text: string[];
  /** Pentagrama del dibujo; 'grand' = pentagrama doble (las notas desde Do4 arriba, las demás abajo). Sin clave, solo el teclado. */
  clef?: Clef | 'grand';
  /** Ritmo: figuras (como en las lecciones de ritmo) y lo que se cuenta debajo de cada una. */
  rhythm?: { pattern: string; meter: number; counts: string[]; time?: string };
  /** Notas del dibujo. Sin label se escribe su nombre; label '' = sin etiqueta. */
  notes?: { midis: number[]; label?: string }[];
  /** Hay que tocar las notas del dibujo, en orden, para seguir. */
  play?: boolean;
}

interface LessonBase {
  id: string;
  title: string;
  description: string;
  /** Explicación antes de la primera pregunta: se muestra la primera vez y se puede volver a ver. */
  intro?: IntroStep[];
  /** Bloque de la sesión, si no es el de su unidad. */
  block?: Block;
  /** Número de preguntas o ejercicios. */
  length: number;
  /**
   * Técnica al empezar (combos de dedos, ver combos.ts), como los métodos: Faber con su libro de técnica paralelo,
   * Alfred con el ejercicio antes de la pieza. Los que ya se dominan (también desde el gimnasio) se comprueban rápido.
   */
  warmup?: string[];
}

/** Lectura y ubicación de notas. */
export interface NoteLesson extends LessonBase {
  type: 'notes';
  kind: ExerciseKind;
  /** Notas que pueden salir: clases de altura (find-pc) o números MIDI (el resto). */
  pool: number[];
  clef?: Clef;
  /** Si es una lista, se alterna entre claves. */
  clefs?: Clef[];
  /** Mostrar los nombres de las notas sobre las teclas. */
  labels: boolean;
  /** Rango del teclado en pantalla. */
  range: [number, number];
  /** Fuerza una nomenclatura en esta lección (p. ej., practicar solo con letras). */
  naming?: Naming;
}

/**
 * Lectura por intervalos: dos notas en el pentagrama.
 * - interval-name: decir cómo se mueve la segunda (repite, paso, salto...).
 * - interval-read: la primera es una nota guía con su nombre; hay que tocar la segunda.
 */
export interface PairLesson extends LessonBase {
  type: 'pair';
  kind: 'interval-name' | 'interval-read';
  clef: Clef;
  /** Primeras notas posibles (para interval-read, las notas guía). */
  pool: number[];
  /** Distancias posibles en pasos de la escala (0 = repite, 1 = 2ª, 2 = 3ª...). */
  steps: number[];
  range: [number, number];
}

/** Melodías cortas generadas, para leer y tocar. */
export interface MelodyLesson extends LessonBase {
  type: 'melody';
  clef: Clef;
  /** Teclas de la posición, de grave a agudo; la primera es la tónica. Las negras se escriben según la armadura. */
  position: number[];
  measures: number;
  /** Si se permiten saltos de tercera además de pasos. */
  skips: boolean;
  /** null = sin metrónomo (solo cuenta la nota); número = con metrónomo. */
  bpm: number | null;
  /** Tonalidad (armadura de VexFlow: "G", "F"); sin ella, Do mayor. */
  key?: string;
  meter?: 3 | 4;
  eighths?: boolean;
  /** Antes de tocar, las preguntas de Paul Harris: compás, tonalidad, ritmo, patrones. */
  prepare?: boolean;
}

/** Tocar un patrón rítmico con el metrónomo (cualquier tecla). */
export interface RhythmLesson extends LessonBase {
  type: 'rhythm';
  /** Patrones de un compás (ver rhythm.ts). */
  patterns: string[];
  /** Pulsos de negra por compás: 2, 3 o 4. */
  meter: number;
  bpm: number;
  /** Compás escrito, si no es meter/4 («C|» = alla breve). */
  time?: string;
  /** Negras por pulso del metrónomo: 2 en alla breve. */
  pulse?: number;
}

/** Escalas mayores de una octava, ida y vuelta. */
export interface ScaleLesson extends LessonBase {
  type: 'scale';
  /** hand 'both' = manos juntas, en movimiento paralelo. */
  /** minor: true = menor natural; 'harmonic' = menor armónica; 'melodic' = menor melódica. */
  scales: { tonic: Tonic; hand: Hand | 'both'; minor?: boolean | 'harmonic' | 'melodic' }[];
  /** Arpegios de la tríada a dos octavas, en lugar de escalas. */
  arpeggio?: boolean;
  /** Escala cromática desde la tónica, en lugar de la escala de la tonalidad. */
  chromatic?: boolean;
  /** Octavas (por defecto, 1). */
  octaves?: 1 | 2;
  /** null = a tu ritmo (se mide la regularidad); número = con metrónomo. */
  bpm: number | null;
}

/**
 * Oído: mayor/menor, intervalos o repetir una nota; function: tras el acorde de tónica, ¿qué acorde suena (I, IV, V)?;
 * rhythm: dictado rítmico, ¿cuál de los ritmos escritos sonó?
 */
export interface EarLesson extends LessonBase {
  type: 'ear';
  mode: 'quality' | 'interval' | 'echo' | 'function' | 'rhythm' | 'cadence' | 'progression' | 'playback';
  /** Tonalidades en que suenan las cadencias, progresiones y melodías ("C", "G", "Am"). */
  keys?: string[];
  /** Cadencias que salen (modo cadence). */
  cadences?: Cadence[];
  /** Progresiones de cuatro grados, con espacios: «I V vi IV» (modo progression). */
  progressions?: string[];
  /** Notas de la melodía (modo playback). */
  notes?: number;
  /** Saltos de tercera en la melodía (modo playback). */
  skips?: boolean;
  /** Grados que salen (modo function). */
  functions?: ('I' | 'IV' | 'V')[];
  /** Ritmos de un compás (modo rhythm), en la notación de rhythm.ts. */
  patterns?: string[];
  /** Pulsos por compás (modo rhythm). */
  meter?: number;
  /** Intervalos en semitonos (modo interval). */
  intervals?: number[];
  /** Notas posibles (modo echo). */
  pool?: number[];
}

/** Signos y términos: ver el símbolo y elegir qué significa. */
export interface TermLesson extends LessonBase {
  type: 'term';
  terms: string[];
}

/** Tocar piezas completas (pieces.ts), con preparación previa y dinámica. */
export interface PieceLesson extends LessonBase {
  type: 'piece';
  pieces: string[];
  bpm: number | null;
  /** Repasar compás, primera nota y dinámica antes de tocar (técnica de Paul Harris). */
  prepare: boolean;
  /** De memoria: la partitura no se ve mientras se toca; aparece al terminar. */
  memory?: boolean;
}

/**
 * Teoría en el teclado:
 * - step:       desde una tecla marcada, tocar un tono o un semitono por encima o por debajo.
 * - accidental: tocar una nota con sostenido o bemol (cualquier octava).
 * - chord:      tocar un acorde mayor en el estado pedido (cualquier octava, posición cerrada).
 */
export interface KeyLesson extends LessonBase {
  type: 'keys';
  /**
   * keysig: ver una armadura y tocar la tónica mayor; relative: la de su relativa menor;
   * interval: tocar un intervalo por encima de una tecla; intervalName: ver dos notas y decir el intervalo.
   */
  mode: 'step' | 'accidental' | 'chord' | 'keysig' | 'relative' | 'interval' | 'intervalName' | 'symbol' | 'degree';
  /** symbol: cifrados que salen ("C", "Am", "G7"). */
  symbols?: string[];
  /** degree: grados que salen; las tonalidades, en `chords`. */
  degrees?: Degree[];
  /** step: tamaños en semitonos (1 = semitono, 2 = tono), hacia arriba y hacia abajo. */
  steps?: (1 | 2)[];
  /** accidental: qué alteraciones salen. */
  accidentals?: ('sharp' | 'flat')[];
  /** chord: tónicas y estados que pueden salir. */
  chords?: Tonic[];
  inversions?: Inversion[];
  /** chord: el V7 de cada tonalidad de `chords` (cuatro notas, cuatro estados) en lugar del acorde mayor. */
  seventh?: boolean;
  /** keysig, relative: armaduras que salen. */
  keys?: KeyName[];
  /** interval, intervalName: números de intervalo (2–8). */
  sizes?: number[];
  range: [number, number];
}

/** Pedal de resonancia sincopado sobre piezas cortas (una nota o un acorde por compás). */
/** Lectura a primera vista, niveles 2 y 3: una pieza nueva generada en cada pregunta (ver sight.ts). */
export interface SightLesson extends LessonBase {
  type: 'sight';
  sight: Omit<SightOptions, 'rng'>;
  /** null = a tu ritmo; número = con metrónomo. */
  bpm: number | null;
}

/**
 * Análisis armónico escrito (RCM, teoría de los niveles 5–6), sin escuchar: leer los acordes en el pentagrama doble.
 * - numeral:    un acorde, con la fundamental en el bajo: ¿qué grado es?
 * - cadence:    cuatro acordes: ¿qué cadencia cierra la frase?
 * - modulation: ocho acordes: ¿en qué tonalidad termina?
 */
export interface AnalysisLesson extends LessonBase {
  type: 'analysis';
  mode: 'numeral' | 'cadence' | 'modulation';
  /** Tonalidades (de partida, en modulation): "C", "G", "Am"… */
  keys: string[];
  numerals?: Numeral[];
  cadences?: Cadence[];
  modulations?: Modulation[];
}

export interface PedalLesson extends LessonBase {
  type: 'pedal';
  pieces: string[];
}

export type Lesson =
  | KeyLesson
  | NoteLesson
  | RhythmLesson
  | ScaleLesson
  | EarLesson
  | PairLesson
  | MelodyLesson
  | TermLesson
  | PieceLesson
  | SightLesson
  | AnalysisLesson
  | PedalLesson;

export interface Unit {
  id: string;
  /** Unidades que hay que completar antes de empezar esta. */
  requires?: string[];
  /** Etapa del plan (0–6) a la que pertenece. */
  stage: number;
  /** Bloque de la sesión al que pertenecen sus lecciones. */
  block: Block;
  /** Opcional en el plan: está disponible, pero no se propone ni cuenta para avanzar. */
  optional?: boolean;
  title: string;
  description: string;
  lessons: Lesson[];
}

const FULL: [number, number] = [21, 108];
const MID: [number, number] = [36, 84]; // Do2–Do6

const pcs = (...names: number[]) => names;
const [C, D, E, F, G, A, B] = WHITE_PCS;

/**
 * Lecciones para aprender una pieza larga como dicen las reglas del plan: fragmentos de 4 compases,
 * cada mano por separado y luego juntas; después cada parte, la pieza entera y, al final, con metrónomo.
 */
/** Cómo se aprende una pieza (las reglas del plan): se explica en la primera lección de cada una. */
const FRAGMENT_INTRO: IntroStep[] = [
  {
    title: 'Aprender una pieza por partes',
    text: [
      'Una pieza entera de golpe abruma. Se aprende como lo haría un profesor: de 4 en 4 compases, primero la mano derecha sola, luego la izquierda sola y después las dos juntas.',
      'Antes de cada fragmento verás qué mirar (compás, notas, patrones). Si un compás falla, la app te propone arreglarlo: lento, hasta que salga bien tres veces seguidas.',
    ],
  },
  {
    title: 'Los números de compás',
    text: [
      'El número pequeño al principio de cada línea es el número del compás. Te sirve para saber dónde estás dentro de la pieza: en la lección «compases 5–8» verás el 5 al empezar.',
      'Cuando la pieza es larga, la partitura avanza sola mientras tocas.',
    ],
  },
];

const MEMORY_INTRO: IntroStep[] = [
  {
    title: 'Tocar de memoria',
    text: [
      'Ahora la partitura no se ve mientras tocas: así compruebas que de verdad la sabes. Si te pierdes, sigue desde donde te acuerdes.',
      'Al terminar aparece la partitura con tus fallos marcados. Repasa esos compases leyendo y vuelve a intentarlo.',
    ],
  },
];

function pieceLessons(
  prefix: string,
  id: string,
  name: string,
  phrases: [number, number][],
  parts: [number, number][],
  /** Tempo de la lección con metrónomo; null = sin ella (en 6/8 el metrónomo de negras no sirve). */
  bpm: number | null,
  /** Para concordar: "la Musette entera". */
  feminine = false,
  /** Explicación propia de la primera lección (si no, la de cómo se aprende una pieza). */
  intro?: IntroStep[],
  /**
   * Etapa 5, autonomía: sin «Antes de tocar, mira». Qué mirar lo decides tú (el primer paso de aprender una pieza
   * sin ayuda); la ayuda se retira poco a poco, como en los métodos.
   */
  autonomous = false,
): PieceLesson[] {
  // El número que se ve en la partitura (una cadencia partida en trozos cuenta como un solo compás).
  const num = (i: number) => barNumber(getPiece(id), i - 1);
  const chunks = (from: number, to: number) => {
    const out: string[] = [];
    for (let a = from; a <= to; a += 4) {
      const b = Math.min(a + 3, to);
      // Una mano que en ese fragmento solo tiene silencios (la derecha al empezar la Gymnopédie) no se practica sola.
      const sounds = (ref: string) => getPiece(ref).measures.some((m) => m.some((n) => n.midis.length));
      out.push(...[`${id}@${a}-${b}:right`, `${id}@${a}-${b}:left`].filter(sounds), `${id}@${a}-${b}`);
    }
    return out;
  };
  const lessons: PieceLesson[] = phrases.map(([a, b], i) => ({
    id: `${prefix}-f${i + 1}`,
    title: num(a) === num(b) ? `${name}: compás ${num(a)}` : `${name}: compases ${num(a)}–${num(b)}`,
    description: autonomous
      ? 'De 4 en 4 compases, cada mano y luego juntas. Antes de cada fragmento, míralo tú: qué se repite, dónde cambia la mano, qué dedos vas a usar.'
      : 'De 4 en 4 compases: primero la derecha, luego la izquierda y después las dos juntas.',
    type: 'piece',
    pieces: chunks(a, b),
    bpm: null,
    prepare: !autonomous,
    length: chunks(a, b).length,
    ...(i === 0 ? { intro: intro ?? FRAGMENT_INTRO } : {}),
  }));
  parts.forEach(([a, b], i) => {
    const inside = phrases.filter(([x, y]) => x >= a && y <= b);
    const after = lessons.findIndex((l) => l.id === `${prefix}-f${phrases.indexOf(inside[inside.length - 1]) + 1}`);
    lessons.splice(after + 1, 0, {
      id: `${prefix}-p${i + 1}`,
      title: `${name}: ${['primera', 'segunda', 'tercera', 'cuarta'][i]} parte`,
      description: `Los compases ${num(a)}–${num(b)} seguidos, con las dos manos, sin parar.`,
      type: 'piece',
      pieces: [`${id}@${a}-${b}`],
      bpm: null,
      prepare: false,
      length: 1,
    });
  });
  const whole = parts.map(([a, b]) => `${id}@${a}-${b}`);
  lessons.push(
    {
      id: `${prefix}-entero`,
      title: `${name} ${feminine ? 'entera' : 'entero'}`,
      description: 'Las dos partes seguidas, a tu ritmo.',
      type: 'piece',
      pieces: whole,
      bpm: null,
      prepare: false,
      length: whole.length,
    },
    ...(bpm
      ? [
          {
            id: `${prefix}-tempo`,
            title: `${name} con metrónomo`,
            description: `A ${bpm} bpm, sin parar aunque falles. Luego súbelo de 4 en 4 en tu práctica.`,
            type: 'piece' as const,
            pieces: whole,
            bpm,
            prepare: false,
            length: whole.length,
          },
        ]
      : []),
    {
      id: `${prefix}-memoria`,
      title: `${name} de memoria`,
      description: 'Sin ver la partitura, a tu ritmo. Al terminar la ves con tus fallos: repasa esos compases leyendo y vuelve a intentarlo.',
      type: 'piece',
      pieces: whole,
      bpm: null,
      prepare: false,
      memory: true,
      length: whole.length,
      intro: MEMORY_INTRO,
    },
  );
  return lessons;
}

export const COURSE: Unit[] = [
  {
    id: 'u0',
    stage: 0,
    block: 'teoria',
    title: 'Conoce el teclado',
    description: 'Los grupos de teclas negras te dicen dónde está cada nota.',
    lessons: [
      {
        id: 'u0-l1',
        title: 'Los Do',
        description: 'El Do está justo a la izquierda del grupo de 2 teclas negras. Toca cualquier Do.',
        intro: [
          {
            title: 'Bienvenido al piano',
            text: [
              'Antes de tocar, dos cosas que todos los métodos enseñan el primer día: cómo sentarse y cómo se numeran los dedos.',
              'Verás los nombres de las notas en solfeo y, entre paréntesis, en letras (Do4 (C4)). Las letras se aprenden en la unidad «Do = C»; puedes cambiarlo en ⚙.',
            ],
          },
          {
            title: 'Cómo sentarse',
            text: [
              'Siéntate en la mitad delantera de la banqueta, frente al centro del teclado, con los pies apoyados en el suelo. A la distancia justa para que los codos queden un poco por delante del cuerpo.',
              'La altura: los antebrazos, más o menos paralelos al suelo, a la altura de las teclas o un poco por encima. Hombros sueltos, sin subirlos.',
            ],
          },
          {
            title: 'La forma de la mano',
            text: [
              'Deja caer la mano relajada sobre la rodilla: esa forma redondeada, como si sostuvieras una pelota pequeña, es la que se usa en el piano.',
              'Los dedos tocan con la yema, un poco curvados; el pulgar, con su lado. La muñeca, ni hundida ni levantada: a la altura de la mano.',
            ],
          },
          {
            title: 'Los números de los dedos',
            text: [
              'En las partituras los dedos se indican con números, igual en las dos manos: 1 pulgar, 2 índice, 3 medio, 4 anular, 5 meñique.',
              'Pon el pulgar derecho en el Do central y un dedo en cada tecla blanca. Toca 1, 2, 3, 4, 5.',
            ],
            notes: [{ midis: [60], label: '1 pulgar' }, { midis: [62], label: '2' }, { midis: [64], label: '3' }, { midis: [65], label: '4' }, { midis: [67], label: '5 meñique' }],
            play: true,
          },
          {
            title: 'Los grupos de teclas negras',
            text: [
              'Las teclas negras van en grupos de dos y de tres, una y otra vez. Son tu mapa: sin ellas todas las blancas parecen iguales.',
              'El Do es la tecla blanca justo a la izquierda de cada grupo de dos negras. Hay un Do en cada grupo. Toca estos tres.',
            ],
            notes: [{ midis: [48], label: 'Do' }, { midis: [60], label: 'Do' }, { midis: [72], label: 'Do' }],
            play: true,
          },
        ],
        type: 'notes',
        kind: 'find-pc',
        pool: pcs(C),
        length: 6,
        labels: false,
        range: FULL,
      },
      {
        id: 'u0-l2',
        title: 'Do, Re, Mi',
        description: 'Las tres notas que rodean al grupo de 2 teclas negras.',
        intro: [
          {
            title: 'Do, Re, Mi',
            text: [
              'Alrededor del grupo de dos negras: Do a la izquierda, Re entre las dos negras y Mi a la derecha.',
              'Tócalas subiendo.',
            ],
            notes: [{ midis: [60], label: 'Do' }, { midis: [62], label: 'Re' }, { midis: [64], label: 'Mi' }],
            play: true,
          },
        ],
        type: 'notes',
        kind: 'find-pc',
        pool: pcs(C, D, E),
        length: 10,
        labels: false,
        range: FULL,
      },
      {
        id: 'u0-l3',
        title: 'Fa, Sol, La, Si',
        description: 'Las cuatro notas que rodean al grupo de 3 teclas negras.',
        intro: [
          {
            title: 'Fa, Sol, La, Si',
            text: [
              'Alrededor del grupo de tres negras: Fa a la izquierda, luego Sol y La entre las negras, y Si a la derecha.',
              'Después del Si vuelve a empezar: Do. Tócalas subiendo.',
            ],
            notes: [{ midis: [65], label: 'Fa' }, { midis: [67], label: 'Sol' }, { midis: [69], label: 'La' }, { midis: [71], label: 'Si' }],
            play: true,
          },
        ],
        type: 'notes',
        kind: 'find-pc',
        pool: pcs(F, G, A, B),
        length: 10,
        labels: false,
        range: FULL,
      },
      {
        id: 'u0-l4',
        title: 'Todas las blancas',
        description: 'Las 7 notas mezcladas. Intenta responder en menos de 3 segundos.',
        intro: [
          {
            title: 'Las siete notas',
            text: [
              'Do, Re, Mi, Fa, Sol, La, Si, y otra vez Do. Siempre en el mismo orden, hacia la derecha.',
              'Truco: busca primero el grupo de negras (dos o tres) y luego la tecla. Tócalas todas.',
            ],
            notes: [{ midis: [60], label: 'Do' }, { midis: [62], label: 'Re' }, { midis: [64], label: 'Mi' }, { midis: [65], label: 'Fa' }, { midis: [67], label: 'Sol' }, { midis: [69], label: 'La' }, { midis: [71], label: 'Si' }],
            play: true,
          },
        ],
        type: 'notes',
        kind: 'find-pc',
        pool: pcs(C, D, E, F, G, A, B),
        length: 14,
        labels: false,
        range: FULL,
      },
      {
        id: 'u0-l5',
        title: 'El Do central',
        description: 'El Do4 está en el centro del piano. Desde ahí se cuentan las octavas.',
        intro: [
          {
            title: 'El Do central y las octavas',
            text: [
              'El Do que queda más cerca del centro del piano es el Do central, también llamado Do4. En un piano de 88 teclas es el 4.º Do empezando por la izquierda.',
              'Cada Do hacia la derecha suma uno (Do5, Do6); hacia la izquierda resta (Do3, Do2). De un Do al siguiente hay una octava. Toca Do3, Do4 y Do5.',
            ],
            notes: [{ midis: [48] }, { midis: [60] }, { midis: [72] }],
            play: true,
          },
        ],
        type: 'notes',
        kind: 'find-exact',
        pool: [48, 60, 72],
        length: 8,
        labels: false,
        range: FULL,
      },
    ],
  },
  {
    id: 'nombres',
    requires: ['u0'],
    stage: 0,
    block: 'teoria',
    title: 'Do = C',
    description:
      'Las mismas notas tienen nombre en letras: C D E F G A B. Lo usan los cifrados, muchos libros y casi todos los vídeos.',
    lessons: [
      {
        id: 'n-l1',
        title: 'Del solfeo a las letras',
        description: 'Do = C, Re = D, Mi = E, Fa = F, Sol = G, La = A, Si = B.',
        intro: [
          {
            title: 'Dos nombres para cada nota',
            text: [
              'En español decimos Do, Re, Mi…; en inglés y en los cifrados de acordes se usan letras: C, D, E, F, G, A, B.',
              'Do = C, Re = D, Mi = E, Fa = F, Sol = G, La = A, Si = B. La clave: La es A, y desde ahí el abecedario sigue (Si = B, Do = C…).',
            ],
            notes: [{ midis: [60], label: 'Do = C' }, { midis: [62], label: 'Re = D' }, { midis: [64], label: 'Mi = E' }, { midis: [65], label: 'Fa = F' }, { midis: [67], label: 'Sol = G' }, { midis: [69], label: 'La = A' }, { midis: [71], label: 'Si = B' }],
          },
        ],
        type: 'notes',
        kind: 'to-letter',
        pool: pcs(C, D, E, F, G, A, B),
        length: 14,
        labels: false,
        range: MID,
      },
      {
        id: 'n-l2',
        title: 'De las letras al solfeo',
        description: 'Ahora al revés. Truco: La es A, y desde ahí el abecedario sigue: Si = B, Do = C...',
        type: 'notes',
        kind: 'to-solfege',
        pool: pcs(C, D, E, F, G, A, B),
        length: 14,
        labels: false,
        range: MID,
      },
      {
        id: 'n-l3',
        title: 'Toca la letra',
        description: 'Encuentra en el teclado la nota que se pide en letras.',
        type: 'notes',
        kind: 'find-pc',
        pool: pcs(C, D, E, F, G, A, B),
        length: 14,
        labels: false,
        range: FULL,
        naming: 'letters',
      },
      {
        id: 'n-l4',
        title: 'Lee en letras',
        description: 'Nombra en letras las notas de la clave de Sol.',
        type: 'notes',
        kind: 'read-name',
        pool: whiteKeysBetween(60, 72),
        clef: 'treble',
        length: 14,
        labels: false,
        range: MID,
        naming: 'letters',
      },
    ],
  },
  {
    id: 'u1',
    requires: ['u0'],
    stage: 1,
    block: 'lectura',
    title: 'Clave de Sol',
    description: 'La mano derecha lee en clave de Sol.',
    lessons: [
      {
        id: 'u1-g',
        title: 'Notas guía',
        description:
          'Tres notas para orientarte: Do central (línea adicional debajo), Sol (la línea donde se enrolla la clave) y Do del 3.er espacio.',
        intro: [
          {
            title: 'El pentagrama',
            text: [
              'La música se escribe en cinco líneas: el pentagrama. Cada nota está sobre una línea (la línea la atraviesa) o en un espacio (entre dos líneas).',
              'Líneas y espacios se cuentan de abajo arriba. Cuanto más arriba está la nota, más aguda suena: más a la derecha en el teclado.',
            ],
            clef: 'treble',
            notes: [{ midis: [64], label: '1.ª línea' }, { midis: [65], label: '1.er espacio' }, { midis: [67], label: '2.ª línea' }, { midis: [69], label: '2.º espacio' }, { midis: [71], label: '3.ª línea' }],
          },
          {
            title: 'La clave de Sol',
            text: [
              'El signo del principio es la clave de Sol. Su espiral se enrolla en la 2.ª línea: la nota de esa línea se llama Sol.',
              'Es el Sol que está justo encima del Do central. Tócalo en el piano.',
            ],
            clef: 'treble',
            notes: [{ midis: [67] }],
            play: true,
          },
          {
            title: 'El Do central',
            text: [
              'Debajo del pentagrama, en una rayita propia (una línea adicional), está el Do central: el Do del medio del piano, más o menos frente a ti.',
              'Tócalo.',
            ],
            clef: 'treble',
            notes: [{ midis: [60] }],
            play: true,
          },
          {
            title: 'El Do agudo',
            text: [
              'En el 3.er espacio (contando desde abajo) hay otro Do: ocho teclas blancas por encima del Do central. Es Do5.',
              'Tócalo.',
            ],
            clef: 'treble',
            notes: [{ midis: [72] }],
            play: true,
          },
          {
            title: 'Tus tres notas guía',
            text: [
              'Do central, Sol y Do agudo son tus puntos de referencia: desde ellas encontrarás todas las demás.',
              'En la lección verás una de las tres, sin nombre. Pregúntate: ¿está en la rayita de abajo, en la línea de la clave o en el 3.er espacio? Tócalas ahora una tras otra.',
            ],
            clef: 'treble',
            notes: [{ midis: [60] }, { midis: [67] }, { midis: [72] }],
            play: true,
          },
        ],
        type: 'notes',
        kind: 'read-play',
        pool: [60, 67, 72],
        clef: 'treble',
        length: 9,
        labels: false,
        range: MID,
      },
      {
        id: 'u1-l1',
        title: 'Posición de Do',
        description: 'Do4 a Sol4: los cinco dedos de la mano derecha, del pulgar al meñique.',
        intro: [
          {
            title: 'Paso a paso desde el Do central',
            text: [
              'Cada vez que una nota sube un lugar en el pentagrama (de la rayita al espacio, del espacio a la línea siguiente…) es la tecla blanca de al lado: Do, Re, Mi, Fa, Sol.',
              'Pon el pulgar de la mano derecha en el Do central, un dedo en cada tecla, y toca las cinco subiendo.',
            ],
            clef: 'treble',
            notes: [{ midis: [60] }, { midis: [62] }, { midis: [64] }, { midis: [65] }, { midis: [67] }],
            play: true,
          },
          {
            title: 'Dónde está cada una',
            text: [
              'Do en su línea adicional, Re justo debajo de la 1.ª línea, Mi en la 1.ª línea, Fa en el 1.er espacio y Sol en la 2.ª línea (la de la clave).',
              'Línea, espacio, línea, espacio: las notas suben siempre así. Los nombres de las teclas estarán visibles en esta lección.',
            ],
            clef: 'treble',
            notes: [{ midis: [60], label: 'línea adicional' }, { midis: [62], label: 'bajo la 1.ª' }, { midis: [64], label: '1.ª línea' }, { midis: [65], label: '1.er espacio' }, { midis: [67], label: '2.ª línea' }],
          },
        ],
        type: 'notes',
        kind: 'read-play',
        pool: whiteKeysBetween(60, 67),
        clef: 'treble',
        length: 12,
        labels: true,
        range: MID,
      },
      {
        id: 'u1-l2',
        title: 'Nombra las notas',
        description: 'Las mismas notas, ahora diciendo su nombre.',
        intro: [
          {
            title: 'Ahora, di su nombre',
            text: [
              'Las mismas cinco notas, pero en vez de tocarlas eliges su nombre.',
              'Usa las pistas: si está cerca de la rayita de abajo, cuenta desde Do; si está cerca de la línea de la clave, desde Sol.',
            ],
            clef: 'treble',
            notes: [{ midis: [60] }, { midis: [62] }, { midis: [64] }, { midis: [65] }, { midis: [67] }],
          },
        ],
        type: 'notes',
        kind: 'read-name',
        pool: whiteKeysBetween(60, 67),
        clef: 'treble',
        length: 12,
        labels: false,
        range: MID,
      },
      {
        id: 'u1-l3',
        title: 'Hasta el Do5',
        description: 'Completamos la octava: La4, Si4 y Do5.',
        intro: [
          {
            title: 'Seguimos subiendo',
            text: [
              'Después de Sol (2.ª línea) vienen La (2.º espacio), Si (3.ª línea) y Do (3.er espacio): el Do agudo, tu tercera nota guía.',
              'Toca de Sol a Do, subiendo.',
            ],
            clef: 'treble',
            notes: [{ midis: [67] }, { midis: [69] }, { midis: [71] }, { midis: [72] }],
            play: true,
          },
        ],
        type: 'notes',
        kind: 'read-play',
        pool: whiteKeysBetween(60, 72),
        clef: 'treble',
        length: 14,
        labels: false,
        range: MID,
      },
      {
        id: 'u1-p1',
        title: 'Pasos y saltos',
        description:
          'No hace falta nombrar cada nota: de línea a espacio vecino es un paso (2ª); de línea a línea, un salto (3ª).',
        intro: [
          {
            title: 'Paso, salto o repetición',
            text: [
              'Un buen lector no nombra cada nota: mira cómo se mueve desde la anterior.',
              'De una línea al espacio de al lado (o al revés) es un paso: la tecla vecina. De línea a línea, o de espacio a espacio, es un salto: te saltas una tecla. En el mismo sitio, se repite. Tócalo.',
            ],
            clef: 'treble',
            notes: [{ midis: [64], label: 'Mi' }, { midis: [65], label: 'paso' }, { midis: [69], label: 'salto' }, { midis: [69], label: 'repite' }],
            play: true,
          },
        ],
        type: 'pair',
        kind: 'interval-name',
        clef: 'treble',
        pool: whiteKeysBetween(60, 74),
        steps: [0, 1, 2],
        length: 12,
        range: MID,
      },
      {
        id: 'u1-p2',
        title: 'Desde la nota guía',
        description: 'Ves una nota guía con su nombre y otra cerca. Cuenta pasos desde la guía y toca la segunda.',
        intro: [
          {
            title: 'Leer desde la nota guía',
            text: [
              'Verás una nota guía con su nombre y otra cerca. No adivines: cuenta desde la guía.',
              'Un paso arriba es la tecla blanca siguiente; un salto arriba, dos teclas más allá. Prueba desde Sol.',
            ],
            clef: 'treble',
            notes: [{ midis: [67], label: 'Sol (guía)' }, { midis: [69], label: 'paso arriba' }, { midis: [67], label: 'Sol' }, { midis: [71], label: 'salto arriba' }],
            play: true,
          },
        ],
        type: 'pair',
        kind: 'interval-read',
        clef: 'treble',
        pool: [60, 67, 72],
        steps: [1, 2],
        length: 12,
        range: MID,
      },
      {
        id: 'u1-l4',
        title: 'Líneas y espacios',
        description: 'Las líneas son Mi, Sol, Si, Re, Fa. Los espacios, Fa, La, Do, Mi.',
        intro: [
          {
            title: 'Las cinco líneas',
            text: [
              'De abajo arriba, las líneas son Mi, Sol, Si, Re, Fa.',
              'Tócalas: de una línea a la siguiente siempre te saltas una tecla blanca.',
            ],
            clef: 'treble',
            notes: [{ midis: [64] }, { midis: [67] }, { midis: [71] }, { midis: [74] }, { midis: [77] }],
            play: true,
          },
          {
            title: 'Los cuatro espacios',
            text: [
              'Los espacios son Fa, La, Do, Mi.',
              'Tócalos. Fíjate: el 3.er espacio es tu Do agudo.',
            ],
            clef: 'treble',
            notes: [{ midis: [65] }, { midis: [69] }, { midis: [72] }, { midis: [76] }],
            play: true,
          },
        ],
        type: 'notes',
        kind: 'read-name',
        pool: whiteKeysBetween(64, 77),
        clef: 'treble',
        length: 14,
        labels: false,
        range: MID,
      },
      {
        id: 'u1-p3',
        title: 'Saltos más grandes',
        description: 'Cuartas y quintas: de línea a espacio lejano, o de línea a la segunda línea siguiente.',
        intro: [
          {
            title: 'Cuartas y quintas',
            text: [
              'Una 4.ª va de una línea a un espacio (o de un espacio a una línea) dejando dos notas en medio. Una 5.ª va de línea a línea, o de espacio a espacio, dejando una línea (o un espacio) libre en medio.',
              'En la posición de Do, la 5.ª es del pulgar al meñique: Do–Sol. Tócalo.',
            ],
            clef: 'treble',
            notes: [{ midis: [64], label: 'Mi' }, { midis: [69], label: '4.ª arriba' }, { midis: [60], label: 'Do' }, { midis: [67], label: '5.ª arriba' }],
            play: true,
          },
        ],
        type: 'pair',
        kind: 'interval-name',
        clef: 'treble',
        pool: whiteKeysBetween(60, 72),
        steps: [1, 2, 3, 4],
        length: 14,
        range: MID,
      },
      {
        id: 'u1-l5',
        title: 'Toda la clave de Sol',
        description: 'Del Do4 al Sol5, sin pistas.',
        intro: [
          {
            title: 'Por encima del Do agudo',
            text: [
              'Sobre el Do del 3.er espacio siguen Re (4.ª línea), Mi (4.º espacio), Fa (5.ª línea) y Sol (justo encima del pentagrama).',
              'Tócalas. En esta lección no hay pistas: usa tus notas guía y cuenta.',
            ],
            clef: 'treble',
            notes: [{ midis: [72] }, { midis: [74] }, { midis: [76] }, { midis: [77] }, { midis: [79] }],
            play: true,
          },
        ],
        type: 'notes',
        kind: 'read-play',
        pool: whiteKeysBetween(60, 79),
        clef: 'treble',
        length: 16,
        labels: false,
        range: MID,
      },
    ],
  },
  {
    id: 'ritmo',
    requires: ['u0'],
    stage: 1,
    block: 'lectura',
    title: 'Ritmo',
    description: 'Toca con el metrónomo. Vale cualquier tecla: aquí solo cuenta el momento.',
    lessons: [
      {
        id: 'r-l1',
        title: 'Negras y blancas',
        description: 'La negra dura 1 pulso, la blanca 2 y la redonda 4. Cuenta en voz alta.',
        intro: [
          {
            title: 'El pulso y las figuras',
            text: [
              'La música tiene un pulso regular, como el tic-tac de un reloj: es lo que marca el metrónomo. Su velocidad se mide en bpm (pulsos por minuto): a 60 bpm, un pulso por segundo.',
              'Cada figura dura un número de pulsos: negra = 1, blanca (hueca, con plica) = 2, redonda (hueca, sin plica) = 4. Las barras verticales dividen la música en compases; el 4/4 del principio dice que cada compás tiene cuatro negras. Cuenta en voz alta y toca solo en el número de cada figura; en los demás, mantén la tecla.',
            ],
            rhythm: { pattern: 'q q q q h h w', meter: 4, counts: ['1', '2', '3', '4', '1 (2)', '3 (4)', '1 (2 3 4)'] },
          },
          {
            title: 'Cómo funciona el ejercicio',
            text: [
              'Primero suena una cuenta de un compás para que entres a tiempo. Toca cualquier tecla: aquí solo cuenta el momento.',
              'Al terminar verás qué notas fueron a tiempo y si tiendes a adelantarte o a ir tarde.',
            ],
          },
        ],
        type: 'rhythm',
        patterns: ['q q q q', 'h h', 'q q h', 'h q q', 'q h q', 'w'],
        meter: 4,
        bpm: 66,
        length: 6,
      },
      {
        id: 'r-l2',
        title: 'Compás de 3/4',
        description: 'Tres pulsos por compás, como un vals. La blanca con puntillo dura 3.',
        intro: [
          {
            title: 'Compás de 3/4',
            text: [
              'El número de arriba dice cuántos pulsos tiene cada compás: 3/4 son tres negras, como un vals. Se cuenta «1-2-3», con el 1 un poco más fuerte.',
              'El puntillo alarga una figura la mitad: la blanca con puntillo dura 2 + 1 = 3 pulsos, el compás entero.',
            ],
            rhythm: { pattern: 'q q q h q hd', meter: 3, counts: ['1', '2', '3', '1 (2)', '3', '1 (2 3)'] },
          },
        ],
        type: 'rhythm',
        patterns: ['q q q', 'h q', 'q h', 'hd'],
        meter: 3,
        bpm: 72,
        length: 6,
      },
      {
        id: 'r-l3',
        title: 'Corcheas',
        description: 'Dos corcheas en un pulso: se cuentan «1 y 2 y».',
        intro: [
          {
            title: 'Corcheas',
            text: [
              'La corchea dura medio pulso: dos corcheas ocupan lo mismo que una negra. Van unidas por una barra.',
              'Se cuentan «1 y 2 y»: la primera en el número, la segunda en el «y».',
            ],
            rhythm: { pattern: '8 8 8 8 q q', meter: 4, counts: ['1', 'y', '2', 'y', '3', '4'] },
          },
        ],
        type: 'rhythm',
        patterns: ['8 8 q q q', 'q 8 8 q q', 'q q 8 8 q', '8 8 8 8 h', 'q q q 8 8', '8 8 8 8 8 8 8 8'],
        meter: 4,
        bpm: 60,
        length: 6,
      },
      {
        id: 'r-l4',
        title: 'Silencios',
        description: 'En los silencios no se toca, pero se sigue contando.',
        intro: [
          {
            title: 'Silencios',
            text: [
              'Cada figura tiene su silencio, que dura lo mismo. Durante un silencio no se toca, pero el pulso sigue: cuéntalo.',
              'El silencio de negra parece un rayo; el de blanca, un sombrerito sobre la 3.ª línea.',
            ],
            rhythm: { pattern: 'q qr q qr q q hr', meter: 4, counts: ['1', '(2)', '3', '(4)', '1', '2', '(3 4)'] },
          },
        ],
        type: 'rhythm',
        patterns: ['q qr q qr', 'q q hr', 'qr q qr q', 'h qr q', '8 8 qr q qr'],
        meter: 4,
        bpm: 66,
        length: 6,
      },
      {
        id: 'r-l5',
        title: 'Compás de 2/4',
        description: 'Dos pulsos por compás, como una marcha.',
        intro: [
          {
            title: 'Compás de 2/4',
            text: [
              'Dos negras por compás, como una marcha: «1-2, 1-2».',
              'Todo lo demás es igual: negras, blancas, corcheas.',
            ],
            rhythm: { pattern: 'q q h 8 8 q', meter: 2, counts: ['1', '2', '1 (2)', '1', 'y', '2'] },
          },
        ],
        type: 'rhythm',
        patterns: ['q q', 'h', '8 8 q', 'q 8 8', '8 8 8 8', 'q qr'],
        meter: 2,
        bpm: 76,
        length: 6,
      },
      {
        id: 'r-l6',
        title: 'Negra con puntillo',
        description: 'Dura pulso y medio: la corchea que la sigue cae en el «y».',
        intro: [
          {
            title: 'Negra con puntillo',
            text: [
              'La negra con puntillo dura pulso y medio (1 + ½). La corchea que la sigue cae en el «y» del siguiente pulso.',
              'Cuenta «1 (2) y»: tocas en el 1, mantienes durante el 2 y tocas la corchea en el «y».',
            ],
            rhythm: { pattern: 'qd 8 q q', meter: 4, counts: ['1 (2)', 'y', '3', '4'] },
          },
        ],
        type: 'rhythm',
        patterns: ['qd 8 q q', 'h qd 8', 'qd 8 qd 8', 'q q qd 8', 'qd 8 h'],
        meter: 4,
        bpm: 60,
        length: 6,
      },
    ],
  },
  {
    id: 'ritmo2',
    requires: ['ritmo'],
    stage: 2,
    block: 'lectura',
    title: 'Ritmo 2',
    description:
      'Lo que aparece en las piezas de las etapas 2 y 3: ligaduras, silencio de corchea, semicorcheas, tresillos y el compás alla breve. Vale cualquier tecla.',
    lessons: [
      {
        id: 'r2-l1',
        title: 'Ligaduras de prolongación',
        description: 'Una curva entre dos notas iguales: la segunda no se toca, se suma.',
        intro: [
          {
            title: 'Ligadura de prolongación',
            text: [
              'Una curva que une dos notas de la misma altura es una ligadura de prolongación: la segunda no se vuelve a tocar, su duración se suma a la primera. Sirve para alargar una nota más allá de la barra de compás o para duraciones que no tienen figura propia.',
              'Cuenta la nota ligada entre paréntesis: la tecla sigue bajada. No la confundas con la ligadura de expresión, que une notas distintas y significa tocarlas unidas (legato).',
            ],
            rhythm: { pattern: 'q q~ q q h~ h', meter: 4, counts: ['1', '2', '(3)', '4', '1 (2)', '(3 4)'] },
          },
        ],
        type: 'rhythm',
        patterns: ['q q~ q q', 'h~ q q', 'q h~ q', 'q q q~ q', 'h~ 8 8 q', 'q~ 8 8 q q'],
        meter: 4,
        bpm: 66,
        length: 6,
      },
      {
        id: 'r2-l2',
        title: 'Silencio de corchea',
        description: 'Medio pulso sin tocar: la nota cae en el «y».',
        intro: [
          {
            title: 'Silencio de corchea',
            text: [
              'El silencio de corchea parece un 7 con una bolita: dura medio pulso, como la corchea. Si va en el número, la nota que lo sigue cae en el «y».',
              'Cuenta en voz alta el número que no tocas: «(1) y, (2) y». Es el ritmo a contratiempo de muchas piezas, como los picados de L\'arabesque o la Marcha de los soldados.',
            ],
            rhythm: { pattern: '8r 8 8r 8 q q', meter: 4, counts: ['(1)', 'y', '(2)', 'y', '3', '4'] },
          },
        ],
        type: 'rhythm',
        patterns: ['8r 8 q q q', 'q 8r 8 q q', '8 8r 8 8r h', 'q q 8r 8 q', '8r 8 8r 8 h', 'q 8 8r q qr'],
        meter: 4,
        bpm: 60,
        length: 6,
      },
      {
        id: 'r2-l3',
        title: 'Semicorcheas',
        description: 'Cuatro en un pulso, iguales: «1 y y y».',
        intro: [
          {
            title: 'Semicorcheas',
            text: [
              'La semicorchea dura la mitad de una corchea: cuatro en cada pulso de negra. Lleva dos barras (o dos corchetes, si va sola).',
              'Cuéntalas «1 y y y, 2 y y y», muy iguales, sin correr. Lento primero: la velocidad llega sola.',
            ],
            rhythm: { pattern: '8 8 16 16 16 16 q q', meter: 2, counts: ['1', 'y', '2', 'y', 'y', 'y', '1', '2'] },
          },
        ],
        type: 'rhythm',
        patterns: ['16 16 16 16 q', 'q 16 16 16 16', '8 8 16 16 16 16', '16 16 16 16 8 8', '16 16 16 16 16 16 16 16'],
        meter: 2,
        bpm: 54,
        length: 6,
      },
      {
        id: 'r2-l4',
        title: 'Tresillos',
        description: 'Tres corcheas en un pulso: «tre-si-llo».',
        intro: [
          {
            title: 'Tresillos',
            text: [
              'Un tresillo son tres figuras en el tiempo de dos: tres corcheas que ocupan un pulso de negra, marcadas con un 3 encima o debajo.',
              'Cuenta «tre-si-llo»: la primera sílaba en el pulso, las tres iguales. Compáralo con dos corcheas, «1 y»: el tresillo no corre, solo reparte el mismo pulso en tres.',
            ],
            rhythm: { pattern: '8 8 8t 8t 8t q q', meter: 2, counts: ['1', 'y', 'tre', 'si', 'llo', '1', '2'] },
          },
        ],
        type: 'rhythm',
        patterns: ['8t 8t 8t q', 'q 8t 8t 8t', '8 8 8t 8t 8t', '8t 8t 8t 8 8', '8t 8t 8t 8t 8t 8t'],
        meter: 2,
        bpm: 60,
        length: 6,
      },
      {
        id: 'r2-l5',
        title: 'Compás alla breve',
        description: 'El símbolo ¢: dos pulsos de blanca por compás.',
        intro: [
          {
            title: 'Alla breve (¢)',
            text: [
              'La C atravesada por una raya (¢) es el compás alla breve, o 2/2: caben las mismas figuras que en 4/4, pero el pulso es la blanca, dos por compás. El metrónomo marca las blancas.',
              'Se cuenta «1 y 2 y»: el «y» es la negra de en medio. Aparece en marchas y también en piezas lentas, como el Preludio en Mi menor de Chopin.',
            ],
            rhythm: { pattern: 'h h q q h', meter: 4, counts: ['1', '2', '1', 'y', '2'], time: 'C|' },
          },
        ],
        type: 'rhythm',
        patterns: ['h h', 'w', 'q q h', 'h q q', 'q q q q', 'hd q'],
        meter: 4,
        time: 'C|',
        pulse: 2,
        bpm: 120,
        length: 6,
      },
    ],
  },
  {
    id: 'melodias',
    requires: ['u1', 'ritmo'],
    stage: 1,
    block: 'lectura',
    title: 'Melodías',
    description: 'Leer de verdad: notas y ritmo a la vez. Sin pistas en el teclado: guíate por la partitura.',
    lessons: [
      {
        id: 'm-l1',
        warmup: ['beyer-r1', 'beyer-r2'],
        title: 'Posición de Do, por pasos',
        description: 'Mano derecha en Do4–Sol4, un dedo por tecla. A tu ritmo: solo cuenta la nota.',
        intro: [
          {
            title: 'Leer una melodía',
            text: [
              'Ahora las notas van seguidas, como en una canción. Mano derecha en posición de Do: pulgar en Do4, un dedo por tecla.',
              'No nombres cada nota: lee la primera y luego mira si la siguiente sube, baja o repite, y cuánto. Por ahora el ritmo no cuenta: ve a tu ritmo.',
            ],
            clef: 'treble',
            notes: [{ midis: [60], label: 'Do' }, { midis: [62], label: 'sube' }, { midis: [64], label: 'sube' }, { midis: [62], label: 'baja' }, { midis: [62], label: 'repite' }],
            play: true,
          },
        ],
        type: 'melody',
        clef: 'treble',
        position: whiteKeysBetween(60, 67),
        measures: 2,
        skips: false,
        bpm: null,
        length: 5,
      },
      {
        id: 'm-l2',
        warmup: ['beyer-r3', 'beyer-r4'],
        title: 'Posición de Do, con saltos',
        description: 'Aparecen saltos de tercera: salta una tecla.',
        intro: [
          {
            title: 'Con saltos',
            text: [
              'Aparecen saltos de 3.ª: de línea a línea o de espacio a espacio. En la mano, te saltas un dedo.',
              'Tócalo.',
            ],
            clef: 'treble',
            notes: [{ midis: [60], label: 'Do' }, { midis: [64], label: 'salto' }, { midis: [67], label: 'salto' }, { midis: [65], label: 'paso' }],
            play: true,
          },
        ],
        type: 'melody',
        clef: 'treble',
        position: whiteKeysBetween(60, 67),
        measures: 2,
        skips: true,
        bpm: null,
        length: 5,
      },
      {
        id: 'm-l3',
        warmup: ['beyer-r5', 'beyer-r6'],
        title: 'Con metrónomo',
        description: 'Ahora el ritmo también cuenta, a 60 bpm. Cuenta en voz alta.',
        intro: [
          {
            title: 'Notas y ritmo a la vez',
            text: [
              'Ahora el metrónomo marca el pulso y cada nota tiene que caer a tiempo, con su duración: negra 1, blanca 2, redonda 4.',
              'Cuenta en voz alta durante la cuenta previa y no pares aunque falles una nota: sigue con el pulso.',
            ],
          },
        ],
        type: 'melody',
        clef: 'treble',
        position: whiteKeysBetween(60, 67),
        measures: 2,
        skips: true,
        bpm: 60,
        length: 5,
      },
      {
        id: 'm-l4',
        warmup: ['beyer-r7', 'beyer-r8'],
        title: 'Posición de Sol',
        description: 'Mano derecha en Sol4–Re5: el pulgar en la nota guía Sol.',
        intro: [
          {
            title: 'La posición de Sol',
            text: [
              'Movemos la mano: pulgar en Sol4 (la línea de la clave) y un dedo por tecla hasta Re5.',
              'Toca las cinco notas de la nueva posición.',
            ],
            clef: 'treble',
            notes: [{ midis: [67] }, { midis: [69] }, { midis: [71] }, { midis: [72] }, { midis: [74] }],
            play: true,
          },
        ],
        type: 'melody',
        clef: 'treble',
        position: whiteKeysBetween(67, 74),
        measures: 2,
        skips: true,
        bpm: null,
        length: 5,
      },
      {
        id: 'm-l5',
        warmup: ['beyer-r9', 'beyer-r10'],
        title: 'Mano izquierda',
        description: 'Clave de Fa, Do3–Sol3, meñique en Do: la posición de Do, una octava más abajo.',
        intro: [
          {
            title: 'Otro Do para la izquierda',
            text: [
              'La derecha toca en la posición de Do desde el Do central (Do4). La izquierda usa la misma posición, pero una octava más abajo: desde Do3, el Do anterior al central. Así cada mano tiene su sitio y no se estorban.',
              'Toca Do3 con el meñique de la izquierda y luego Do4 con el pulgar de la derecha: es el mismo nombre, una octava aparte.',
            ],
            notes: [{ midis: [48] }, { midis: [60] }],
            play: true,
          },
          {
            title: 'La izquierda lee en clave de Fa',
            text: [
              'Sus dos puntos rodean la 4.ª línea (contando desde abajo): esa línea es Fa. Dos lugares más abajo, en el 2.º espacio, está Do3.',
              'La unidad «Clave de Fa» practica esta lectura a fondo.',
            ],
            clef: 'bass',
            notes: [{ midis: [48], label: 'Do3' }, { midis: [53], label: 'Fa3' }],
          },
          {
            title: 'Melodías con la izquierda',
            text: [
              'Meñique en Do3 (2.º espacio) y un dedo en cada tecla: Do, Re, Mi, Fa, Sol. El pulgar queda en Sol3. Cada lugar que sube en el pentagrama es la tecla siguiente.',
              'Toca las cinco notas.',
            ],
            clef: 'bass',
            notes: [{ midis: [48] }, { midis: [50] }, { midis: [52] }, { midis: [53] }, { midis: [55] }],
            play: true,
          },
        ],
        type: 'melody',
        clef: 'bass',
        position: whiteKeysBetween(48, 55),
        measures: 2,
        skips: true,
        bpm: null,
        length: 5,
      },
      {
        id: 'm-l6',
        title: 'Melodías de cuatro compases',
        description: 'Do4–Do5 con metrónomo a 66 bpm. Desplaza la mano cuando haga falta.',
        intro: [
          {
            title: 'Más allá de cinco dedos',
            text: [
              'Estas melodías van de Do4 a Do5: ocho notas para cinco dedos. Cuando la melodía se sale de la mano, desplázala a la nueva posición durante una nota larga o un silencio.',
              'Lee un poco por delante: así ves venir el cambio.',
            ],
          },
        ],
        type: 'melody',
        clef: 'treble',
        position: whiteKeysBetween(60, 72),
        measures: 4,
        skips: true,
        bpm: 66,
        length: 4,
      },
    ],
  },
  {
    id: 'u2',
    requires: ['u1'],
    stage: 1,
    block: 'lectura',
    title: 'Clave de Fa',
    description: 'La mano izquierda lee en clave de Fa.',
    lessons: [
      {
        id: 'u2-g',
        title: 'Notas guía',
        description:
          'Fa3 está en la línea entre los dos puntos de la clave de Fa. Do3, en el 2.º espacio. Do4, en la línea adicional de arriba.',
        intro: [
          {
            title: 'La clave de Fa',
            text: [
              'La mano izquierda lee en clave de Fa. Sus dos puntos rodean la 4.ª línea (contando desde abajo): la nota de esa línea es Fa, el Fa de debajo del Do central.',
              'Tócalo con la mano izquierda.',
            ],
            clef: 'bass',
            notes: [{ midis: [53] }],
            play: true,
          },
          {
            title: 'El Do central, ahora arriba',
            text: [
              'El mismo Do central de la clave de Sol aparece aquí encima del pentagrama, en su línea adicional. Es la misma tecla: el Do del medio.',
              'Tócalo.',
            ],
            clef: 'bass',
            notes: [{ midis: [60] }],
            play: true,
          },
          {
            title: 'El Do grave',
            text: [
              'En el 2.º espacio está el Do de una octava más abajo: Do3, donde va el meñique de la mano izquierda en la posición de Do.',
              'Tócalo.',
            ],
            clef: 'bass',
            notes: [{ midis: [48] }],
            play: true,
          },
          {
            title: 'Tus notas guía en clave de Fa',
            text: [
              'Do grave (2.º espacio), Fa (la línea de los puntos) y Do central (la rayita de arriba). Desde ellas encontrarás todas las demás.',
              'Tócalas una tras otra.',
            ],
            clef: 'bass',
            notes: [{ midis: [48] }, { midis: [53] }, { midis: [60] }],
            play: true,
          },
        ],
        type: 'notes',
        kind: 'read-play',
        pool: [48, 53, 60],
        clef: 'bass',
        length: 9,
        labels: false,
        range: MID,
      },
      {
        id: 'u2-l1',
        title: 'Posición de Do grave',
        description: 'Do3 a Sol3: la mano izquierda, del meñique al pulgar.',
        intro: [
          {
            title: 'La posición de Do grave',
            text: [
              'Meñique de la mano izquierda en Do3 (2.º espacio) y un dedo en cada tecla: Do, Re, Mi, Fa, Sol. El pulgar queda en Sol.',
              'Igual que en clave de Sol, cada lugar que sube (espacio, línea, espacio…) es la tecla siguiente. Toca las cinco subiendo.',
            ],
            clef: 'bass',
            notes: [{ midis: [48] }, { midis: [50] }, { midis: [52] }, { midis: [53] }, { midis: [55] }],
            play: true,
          },
        ],
        type: 'notes',
        kind: 'read-play',
        pool: whiteKeysBetween(48, 55),
        clef: 'bass',
        length: 12,
        labels: true,
        range: MID,
      },
      {
        id: 'u2-l2',
        title: 'Nombra las notas',
        description: 'Las mismas notas, ahora diciendo su nombre.',
        intro: [
          {
            title: 'Ahora, di su nombre',
            text: [
              'Las mismas notas, eligiendo su nombre. Cuenta desde Do (2.º espacio) o desde Fa (la línea de los puntos).',
            ],
            clef: 'bass',
            notes: [{ midis: [48] }, { midis: [50] }, { midis: [52] }, { midis: [53] }, { midis: [55] }],
          },
        ],
        type: 'notes',
        kind: 'read-name',
        pool: whiteKeysBetween(48, 55),
        clef: 'bass',
        length: 12,
        labels: false,
        range: MID,
      },
      {
        id: 'u2-p1',
        title: 'Pasos y saltos',
        description: 'Igual que en clave de Sol: un paso va a la línea o espacio vecino; un salto, a la siguiente línea o espacio.',
        intro: [
          {
            title: 'Pasos y saltos en clave de Fa',
            text: [
              'Funciona igual que en clave de Sol: de línea al espacio vecino es un paso; de línea a línea (o espacio a espacio), un salto; en el mismo sitio, repite.',
              'Tócalo con la izquierda.',
            ],
            clef: 'bass',
            notes: [{ midis: [48], label: 'Do' }, { midis: [50], label: 'paso' }, { midis: [53], label: 'salto' }, { midis: [53], label: 'repite' }],
            play: true,
          },
        ],
        type: 'pair',
        kind: 'interval-name',
        clef: 'bass',
        pool: whiteKeysBetween(43, 57),
        steps: [0, 1, 2],
        length: 12,
        range: MID,
      },
      {
        id: 'u2-p2',
        title: 'Desde la nota guía',
        description: 'Cuenta pasos desde Do3, Fa3 o Do4 y toca la segunda nota.',
        intro: [
          {
            title: 'Leer desde la nota guía',
            text: [
              'Verás una nota guía con su nombre y otra cerca: cuenta pasos y saltos desde la guía.',
              'Prueba desde Fa: un paso abajo y un salto arriba.',
            ],
            clef: 'bass',
            notes: [{ midis: [53], label: 'Fa (guía)' }, { midis: [52], label: 'paso abajo' }, { midis: [53], label: 'Fa' }, { midis: [57], label: 'salto arriba' }],
            play: true,
          },
        ],
        type: 'pair',
        kind: 'interval-read',
        clef: 'bass',
        pool: [48, 53, 60],
        steps: [1, 2],
        length: 12,
        range: MID,
      },
      {
        id: 'u2-l3',
        title: 'Líneas y espacios',
        description: 'Las líneas son Sol, Si, Re, Fa, La. Los espacios, La, Do, Mi, Sol.',
        intro: [
          {
            title: 'Las cinco líneas',
            text: [
              'En clave de Fa, de abajo arriba, las líneas son Sol, Si, Re, Fa, La.',
              'Tócalas.',
            ],
            clef: 'bass',
            notes: [{ midis: [43] }, { midis: [47] }, { midis: [50] }, { midis: [53] }, { midis: [57] }],
            play: true,
          },
          {
            title: 'Los cuatro espacios',
            text: [
              'Los espacios son La, Do, Mi, Sol. El 2.º espacio es tu Do grave.',
              'Tócalos.',
            ],
            clef: 'bass',
            notes: [{ midis: [45] }, { midis: [48] }, { midis: [52] }, { midis: [55] }],
            play: true,
          },
        ],
        type: 'notes',
        kind: 'read-name',
        pool: whiteKeysBetween(43, 57),
        clef: 'bass',
        length: 14,
        labels: false,
        range: MID,
      },
      {
        id: 'u2-l4',
        title: 'Toda la clave de Fa',
        description: 'Del Fa2 al Do4, sin pistas.',
        intro: [
          {
            title: 'Por arriba y por abajo',
            text: [
              'Por encima de la 5.ª línea (La) está Si, y después el Do central en su línea adicional. Por debajo de la 1.ª línea (Sol) está Fa.',
              'Tócalas. En esta lección no hay pistas: usa tus notas guía.',
            ],
            clef: 'bass',
            notes: [{ midis: [41] }, { midis: [57] }, { midis: [59] }, { midis: [60] }],
            play: true,
          },
        ],
        type: 'notes',
        kind: 'read-play',
        pool: whiteKeysBetween(41, 60),
        clef: 'bass',
        length: 16,
        labels: false,
        range: MID,
      },
    ],
  },
  {
    id: 'oido',
    requires: ['u1'],
    stage: 1,
    block: 'teoria',
    title: 'Oído',
    description: 'Escucha y reconoce. Pulsa R para volver a escuchar.',
    lessons: [
      {
        id: 'o-l1',
        title: 'Mayor o menor',
        description: 'El acorde mayor suena luminoso; el menor, más triste.',
        intro: [
          {
            title: 'Mayor y menor',
            text: [
              'Un acorde son tres notas a la vez. El mayor suena luminoso, abierto; el menor, más triste o serio. La diferencia es una sola nota: la del medio.',
              'Escucha y elige. Pulsa R para volver a oírlo tantas veces como quieras.',
            ],
          },
        ],
        type: 'ear',
        mode: 'quality',
        length: 10,
      },
      {
        id: 'o-l2',
        title: 'Toca lo que oyes',
        description: 'Suena el Do central y luego otra nota, entre Do4 y Sol4. Búscala en el piano.',
        intro: [
          {
            title: 'Toca lo que oyes',
            text: [
              'Suena el Do central y después otra nota, entre Do4 y Sol4. Búscala en el piano.',
              'Truco: ¿está cerca del Do o lejos? Canta las notas en voz baja hasta llegar a ella.',
            ],
          },
        ],
        type: 'ear',
        mode: 'echo',
        pool: whiteKeysBetween(60, 67),
        length: 10,
      },
      {
        id: 'o-l3',
        title: 'Tercera, quinta y octava',
        description: 'Dos notas, una tras otra. ¿Qué distancia hay entre ellas?',
        intro: [
          {
            title: 'Distancias que se reconocen',
            text: [
              'Suenan dos notas, una tras otra. La 3.ª suena como el principio de un acorde; la 5.ª, más abierta, hueca; la 8.ª (octava), la misma nota más aguda.',
              'Para recordarlas, asócialas a canciones que conozcas.',
            ],
          },
        ],
        type: 'ear',
        mode: 'interval',
        intervals: [4, 7, 12],
        length: 12,
      },
      {
        id: 'o-l4',
        title: 'Añadimos la segunda',
        description: 'Segunda, tercera, quinta y octava.',
        type: 'ear',
        mode: 'interval',
        intervals: [2, 4, 7, 12],
        length: 12,
      },
      {
        id: 'o-l5',
        title: 'Terceras mayores y menores',
        description: 'La tercera mayor es la del acorde mayor; la menor, la del menor.',
        intro: [
          {
            title: 'Terceras mayores y menores',
            text: [
              'Un semitono es la distancia de una tecla a la de al lado (blanca o negra). La 3.ª mayor mide cuatro semitonos y es la del acorde mayor: luminosa. La 3.ª menor mide tres y es la del acorde menor: más oscura.',
            ],
          },
        ],
        type: 'ear',
        mode: 'interval',
        intervals: [3, 4],
        length: 10,
      },
    ],
  },
  {
    id: 'u3',
    requires: ['u2'],
    stage: 1,
    block: 'lectura',
    title: 'Las dos claves',
    description: 'Lectura alternando clave de Sol y clave de Fa.',
    lessons: [
      {
        id: 'u3-l1',
        title: 'Alrededor del Do central',
        description: 'Las notas cercanas al Do4 en las dos claves.',
        intro: [
          {
            title: 'Un Do, dos pentagramas',
            text: [
              'El pentagrama doble une la clave de Sol (arriba, mano derecha) y la de Fa (abajo, mano izquierda). El Do central está justo en medio: en la rayita bajo el de arriba o sobre el de abajo. Es la misma tecla.',
              'Desde ahí, la clave de Sol sube (Re, Mi…) y la de Fa baja (Si, La…). Toca: Sol3, Si3, Do4, Re4, Fa4.',
            ],
            clef: 'grand',
            notes: [{ midis: [55] }, { midis: [59] }, { midis: [60] }, { midis: [62] }, { midis: [65] }],
            play: true,
          },
          {
            title: 'Mira la clave antes que la nota',
            text: [
              'La misma posición en el pentagrama es una nota distinta en cada clave: la 1.ª línea es Mi en clave de Sol, pero Sol en clave de Fa.',
              'En cada nota, mira primero la clave.',
            ],
            clef: 'grand',
            notes: [{ midis: [64], label: '1.ª línea: Mi' }, { midis: [43], label: '1.ª línea: Sol' }],
          },
        ],
        type: 'notes',
        kind: 'read-play',
        pool: whiteKeysBetween(53, 67),
        clefs: ['treble', 'bass'],
        length: 16,
        labels: false,
        range: MID,
      },
      {
        id: 'u3-l2',
        title: 'Gran pentagrama',
        description: 'Del Do3 al Do5, alternando claves.',
        type: 'notes',
        kind: 'read-play',
        pool: whiteKeysBetween(48, 72),
        clefs: ['treble', 'bass'],
        length: 20,
        labels: false,
        range: MID,
      },
    ],
  },
  {
    id: 'escalas',
    requires: ['u1', 'ritmo', 'teoria'],
    stage: 2,
    block: 'tecnica',
    title: 'Escalas mayores',
    description: 'Una octava, subiendo y bajando, con la digitación correcta.',
    lessons: [
      {
        id: 's-l1',
        warmup: ['merz-r', 'rohde-r'],
        title: 'Do mayor, mano derecha',
        description: 'El pulgar pasa por debajo después del Mi. A tu ritmo: lo importante es que sea regular.',
        intro: [
          {
            title: 'Una escala, ocho notas',
            text: [
              'La escala de Do mayor son las ocho teclas blancas de Do a Do. Con cinco dedos no llegas: el pulgar pasa por debajo de la mano.',
              'Mano derecha: 1-2-3 (Do, Re, Mi), el pulgar pasa por debajo hasta Fa, y sigues 1-2-3-4-5 (Fa, Sol, La, Si, Do). Toca la primera parte despacio: Do, Re, Mi y el pulgar en Fa.',
            ],
            clef: 'treble',
            notes: [{ midis: [60], label: '1' }, { midis: [62], label: '2' }, { midis: [64], label: '3' }, { midis: [65], label: '1 (pasa)' }],
            play: true,
          },
          {
            title: 'Regularidad',
            text: [
              'Al bajar es al revés: después del Fa con el pulgar, el dedo 3 cruza por encima hasta Mi.',
              'Lo importante no es la velocidad sino que todas las notas duren lo mismo y suenen igual, también al pasar el pulgar. La app mide esa regularidad.',
            ],
          },
        ],
        type: 'scale',
        scales: [{ tonic: 'C', hand: 'right' }],
        bpm: null,
        length: 3,
      },
      {
        id: 's-l2',
        warmup: ['merz-l', 'rohde-l'],
        title: 'Do mayor, mano izquierda',
        description: 'Al subir, el dedo 3 cruza por encima del pulgar después del Sol.',
        intro: [
          {
            title: 'La escala con la izquierda',
            text: [
              'Mano izquierda, subiendo: 5-4-3-2-1 (Do, Re, Mi, Fa, Sol) y el dedo 3 cruza por encima del pulgar hasta La; luego 2-1 (Si, Do).',
              'Toca el cruce: Sol con el pulgar y La con el 3.',
            ],
            clef: 'bass',
            notes: [{ midis: [53], label: '2' }, { midis: [55], label: '1' }, { midis: [57], label: '3 (cruza)' }],
            play: true,
          },
        ],
        type: 'scale',
        scales: [{ tonic: 'C', hand: 'left' }],
        bpm: null,
        length: 3,
      },
      {
        id: 's-l3',
        warmup: ['rohde-escala-r'],
        title: 'Do mayor con metrónomo',
        description: 'Una nota por pulso, a 60 bpm.',
        type: 'scale',
        scales: [
          { tonic: 'C', hand: 'right' },
          { tonic: 'C', hand: 'left' },
        ],
        bpm: 60,
        length: 4,
      },
      {
        id: 's-l4',
        title: 'Sol y Fa mayor',
        description: 'Sol mayor tiene Fa♯; Fa mayor tiene Si♭ y cambia la digitación de la mano derecha.',
        intro: [
          {
            title: 'Escalas con alteraciones',
            text: [
              'Todas las escalas mayores tienen la misma forma: tono, tono, semitono, tono, tono, tono, semitono. Para que Sol mayor la cumpla, el Fa se convierte en Fa♯; en Fa mayor, el Si en Si♭.',
              'La armadura del principio te lo recuerda: el ♯ o el ♭ vale para toda la escala. En Fa mayor la derecha cambia: 1-2-3-4 (Fa, Sol, La, Si♭) y el pulgar pasa a Do.',
            ],
            notes: [{ midis: [67], label: 'Sol' }, { midis: [78], label: 'Fa♯' }, { midis: [65], label: 'Fa' }, { midis: [70], label: 'Si♭' }],
            play: true,
          },
        ],
        type: 'scale',
        scales: [
          { tonic: 'G', hand: 'right' },
          { tonic: 'F', hand: 'right' },
          { tonic: 'G', hand: 'left' },
          { tonic: 'F', hand: 'left' },
        ],
        bpm: null,
        length: 4,
      },
      {
        id: 's-l5',
        title: 'Re y La mayor',
        description: 'Re mayor tiene Fa♯ y Do♯; La mayor, además, Sol♯.',
        intro: [
          {
            title: 'Re y La mayor',
            text: [
              'Re mayor tiene dos sostenidos: Fa♯ y Do♯. La mayor, tres: Fa♯, Do♯ y Sol♯. La digitación es la misma que en Do mayor.',
              'Mira la armadura antes de empezar y busca las teclas negras.',
            ],
          },
        ],
        type: 'scale',
        scales: [
          { tonic: 'D', hand: 'right' },
          { tonic: 'A', hand: 'right' },
          { tonic: 'D', hand: 'left' },
          { tonic: 'A', hand: 'left' },
        ],
        bpm: null,
        length: 4,
      },
      {
        id: 's-l6',
        title: 'Cinco escalas con metrónomo',
        description: 'Do, Sol, Re, La y Fa mayor con la mano derecha, a 72 bpm.',
        type: 'scale',
        scales: [
          { tonic: 'C', hand: 'right' },
          { tonic: 'G', hand: 'right' },
          { tonic: 'D', hand: 'right' },
          { tonic: 'A', hand: 'right' },
          { tonic: 'F', hand: 'right' },
        ],
        bpm: 72,
        length: 5,
      },
    ],
  },
  {
    id: 'armaduras',
    requires: ['teoria', 'escalas'],
    stage: 2,
    block: 'teoria',
    title: 'Armaduras, intervalos y menores',
    description:
      "Como en Alfred's Essentials of Music Theory, libro 1: leer la tonalidad en la armadura, contar intervalos y conocer las escalas menores.",
    lessons: [
      {
        id: 'am-l1',
        title: 'Armaduras con sostenidos',
        description: 'Sol mayor (1♯) y Re mayor (2♯). Regla: el último sostenido está un semitono por debajo de la tónica.',
        intro: [
          {
            title: 'La armadura',
            text: [
              'Los sostenidos o bemoles que aparecen al principio de cada pentagrama son la armadura: valen para toda la pieza y dicen la tonalidad.',
              'Con sostenidos: el último sostenido (el de la derecha) está un semitono por debajo de la tónica. Un sostenido (Fa♯) → Sol mayor; dos (Fa♯, Do♯) → Re mayor. Sin nada: Do mayor. Responde tocando la tónica.',
            ],
            notes: [{ midis: [66], label: 'Fa♯' }, { midis: [67], label: 'Sol' }, { midis: [73], label: 'Do♯' }, { midis: [74], label: 'Re' }],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'keysig',
        keys: ['C', 'G', 'D'],
        length: 8,
        range: [48, 84],
      },
      {
        id: 'am-l2',
        title: 'Más sostenidos',
        description: 'La mayor (3♯) y Mi mayor (4♯). Los sostenidos siempre en el mismo orden: Fa, Do, Sol, Re…',
        type: 'keys',
        mode: 'keysig',
        keys: ['G', 'D', 'A', 'E'],
        length: 8,
        range: [48, 84],
      },
      {
        id: 'am-l3',
        title: 'Armaduras con bemoles',
        description: 'Fa mayor (1♭) se recuerda; en las demás, el penúltimo bemol es la tónica: Si♭ mayor y Mi♭ mayor.',
        intro: [
          {
            title: 'Armaduras con bemoles',
            text: [
              'Un solo bemol (Si♭) es Fa mayor: esta se memoriza. Con dos o más, el penúltimo bemol es la tónica: Si♭–Mi♭ → Si♭ mayor; Si♭–Mi♭–La♭ → Mi♭ mayor.',
              'Los bemoles siempre en el mismo orden: Si, Mi, La, Re…',
            ],
          },
        ],
        type: 'keys',
        mode: 'keysig',
        keys: ['F', 'Bb', 'Eb'],
        length: 8,
        range: [48, 84],
      },
      {
        id: 'am-l4',
        title: 'El círculo de quintas',
        description: 'Todas mezcladas. Cada sostenido más sube la tónica una 5.ª (Do, Sol, Re, La, Mi); cada bemol más la baja (Fa, Si♭, Mi♭).',
        type: 'keys',
        mode: 'keysig',
        keys: ['C', 'G', 'D', 'A', 'E', 'F', 'Bb', 'Eb'],
        length: 12,
        range: [48, 84],
      },
      {
        id: 'am-l5',
        title: 'Intervalos: 2.ª a 5.ª',
        description: 'Se cuentan las letras, incluyendo las dos notas: Do–Mi es una 3.ª. Línea-línea o espacio-espacio, impar.',
        intro: [
          {
            title: 'Contar intervalos',
            text: [
              'Un intervalo es la distancia entre dos notas. Se cuenta por letras, incluyendo las dos: Do–Re es una 2.ª, Do–Mi una 3.ª, Do–Sol una 5.ª.',
              'En el pentagrama: de línea a línea o de espacio a espacio es impar (3.ª, 5.ª, 7.ª); de línea a espacio, par (2.ª, 4.ª, 6.ª). Responde con los botones o con las teclas 2–8.',
            ],
            clef: 'treble',
            notes: [{ midis: [60], label: 'Do (1)' }, { midis: [62], label: '2.ª' }, { midis: [64], label: '3.ª' }, { midis: [67], label: '5.ª' }],
          },
        ],
        type: 'keys',
        mode: 'intervalName',
        sizes: [2, 3, 4, 5],
        length: 10,
        range: [55, 84],
      },
      {
        id: 'am-l6',
        title: 'Intervalos: hasta la octava',
        description: 'Del 2 al 8. La octava es la misma letra, ocho notas más arriba.',
        type: 'keys',
        mode: 'intervalName',
        sizes: [2, 3, 4, 5, 6, 7, 8],
        length: 12,
        range: [55, 84],
      },
      {
        id: 'am-l7',
        title: 'Toca el intervalo',
        description: 'Desde la tecla marcada, una 2.ª, 3.ª… por encima. La mano en posición de cinco dedos ayuda hasta la 5.ª.',
        type: 'keys',
        mode: 'interval',
        sizes: [2, 3, 4, 5, 6, 8],
        length: 10,
        range: [55, 84],
      },
      {
        id: 'am-l8',
        title: 'Relativas menores',
        description: 'Cada armadura sirve para una tonalidad mayor y una menor: la menor está tres semitonos por debajo (6.º grado).',
        intro: [
          {
            title: 'La relativa menor',
            text: [
              'Cada armadura sirve para una tonalidad mayor y otra menor, su relativa. La menor empieza en el 6.º grado de la mayor, tres semitonos más abajo que la tónica.',
              'Do mayor → La menor (sin alteraciones). Sol mayor (Fa♯) → Mi menor. Toca Do y luego La.',
            ],
            notes: [{ midis: [60], label: 'Do mayor' }, { midis: [57], label: 'La menor' }],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'relative',
        keys: ['C', 'G', 'D', 'F'],
        length: 8,
        range: [48, 84],
      },
      {
        id: 'am-l9',
        title: 'La menor natural',
        description: 'Las mismas teclas que Do mayor, de La a La: todas blancas. Misma digitación que Do mayor.',
        intro: [
          {
            title: 'La escala menor natural',
            text: [
              'La menor natural usa las mismas notas que su relativa mayor, empezando en otro sitio: La menor son las teclas blancas de La a La.',
              'Suena más oscura porque los semitonos caen en otros lugares. La digitación es la misma que en Do mayor.',
            ],
          },
        ],
        type: 'scale',
        scales: [
          { tonic: 'A', hand: 'right', minor: true },
          { tonic: 'A', hand: 'left', minor: true },
        ],
        bpm: null,
        length: 3,
      },
      {
        id: 'am-l10',
        title: 'Mi y Re menor natural',
        description: 'Mi menor comparte el Fa♯ de Sol mayor; Re menor, el Si♭ de Fa mayor.',
        type: 'scale',
        scales: [
          { tonic: 'E', hand: 'right', minor: true },
          { tonic: 'D', hand: 'right', minor: true },
          { tonic: 'E', hand: 'left', minor: true },
          { tonic: 'D', hand: 'left', minor: true },
        ],
        bpm: null,
        length: 4,
      },
    ],
  },
  {
    id: 'primera-vista',
    requires: ['melodias', 'escalas'],
    stage: 2,
    block: 'lectura',
    title: 'Lectura a primera vista',
    description:
      'Como en Improve Your Sight-Reading! de Paul Harris (nivel 1): antes de tocar, mira compás, tonalidad, ritmo y patrones; después, toca sin parar.',
    lessons: [
      {
        id: 'pv-l1',
        title: 'Primera vista en 3/4',
        description: 'Melodías nuevas en compás de tres. Antes de tocar, repasa lo que vas a encontrar.',
        intro: [
          {
            title: 'Leer a primera vista',
            text: [
              'Leer a primera vista es tocar una pieza que nunca has visto. Paul Harris propone una rutina: antes de tocar, mira el compás, la tonalidad, el ritmo y los patrones (pasos, saltos, repeticiones).',
              'Cuenta un compás en voz alta y toca sin parar: si fallas una nota, sigue. Cada melodía será nueva.',
            ],
          },
        ],
        type: 'melody',
        clef: 'treble',
        position: whiteKeysBetween(60, 67),
        measures: 4,
        skips: true,
        bpm: null,
        meter: 3,
        prepare: true,
        length: 5,
      },
      {
        id: 'pv-l2',
        title: '3/4 con metrónomo',
        description: 'A 60 bpm y sin parar: si fallas una nota, sigue con el pulso.',
        type: 'melody',
        clef: 'treble',
        position: whiteKeysBetween(60, 67),
        measures: 4,
        skips: true,
        bpm: 60,
        meter: 3,
        prepare: true,
        length: 5,
      },
      {
        id: 'pv-l3',
        title: 'Sol mayor: el Fa♯',
        description: 'Melodías por grados de la escala de Sol. La armadura avisa: todos los Fa son sostenidos.',
        type: 'melody',
        clef: 'treble',
        position: [67, 69, 71, 72, 74, 76, 78, 79],
        measures: 4,
        skips: false,
        bpm: null,
        key: 'G',
        prepare: true,
        length: 5,
      },
      {
        id: 'pv-l4',
        title: 'Fa mayor: el Si♭',
        description: 'Melodías por grados de la escala de Fa: todos los Si son bemoles.',
        type: 'melody',
        clef: 'treble',
        position: [65, 67, 69, 70, 72, 74, 76, 77],
        measures: 4,
        skips: false,
        bpm: null,
        key: 'F',
        prepare: true,
        length: 5,
      },
      {
        id: 'pv-l5',
        title: 'Corcheas',
        description: 'Dos corcheas por pulso: cuenta «1 y 2 y». Con metrónomo, a 60 bpm.',
        type: 'melody',
        clef: 'treble',
        position: whiteKeysBetween(60, 67),
        measures: 4,
        skips: true,
        bpm: 60,
        eighths: true,
        prepare: true,
        length: 5,
      },
      {
        id: 'pv-l6',
        title: 'Mano izquierda en Fa mayor',
        description: 'Clave de Fa, posición de Fa (Fa2–Do3) con el Si♭ de la armadura.',
        type: 'melody',
        clef: 'bass',
        position: [41, 43, 45, 46, 48],
        measures: 4,
        skips: true,
        bpm: null,
        key: 'F',
        meter: 3,
        prepare: true,
        length: 5,
      },
      {
        id: 'pv-l7',
        title: 'Ocho compases sin parar',
        description: 'Sol mayor, con corcheas, a 60 bpm. La meta de la lectura: no detenerse nunca.',
        type: 'melody',
        clef: 'treble',
        position: [67, 69, 71, 72, 74, 76, 78, 79],
        measures: 8,
        skips: false,
        bpm: 60,
        key: 'G',
        eighths: true,
        prepare: true,
        length: 5,
      },
    ],
  },
  {
    id: 'primera-vista-2',
    // Puntillos, silencios y 2/4 (Ritmo y Ritmo 2), menores (Armaduras), dos manos (Manos juntas), dinámica (Partituras).
    requires: ['primera-vista', 'ritmo2', 'armaduras', 'manos', 'partituras'],
    stage: 3,
    block: 'lectura',
    title: 'Primera vista, nivel 2',
    description:
      'Como en Improve Your Sight-Reading! de Paul Harris, nivel 2: piezas nuevas cada vez, con puntillos, silencios, dinámica, menores y las dos manos.',
    lessons: [
      {
        id: 'pv2-l1',
        title: 'Negra con puntillo',
        description: 'Cuenta «1 (2) y»: la corchea cae en el «y». A tu ritmo.',
        intro: [
          {
            title: 'Nivel 2',
            text: [
              'El mismo método que en el nivel 1 (Paul Harris): antes de tocar, medio minuto de preparación. Compás y tonalidad; ¿mayor o menor? (mira la armadura y la última nota); los ritmos difíciles, cuéntalos en voz alta; dónde empieza cada mano.',
              'Luego, sin parar: un error no se corrige, se sigue con el pulso. Lo nuevo de este nivel: negra con puntillo, silencios, dinámica, 2/4, tonalidades menores y las dos manos juntas.',
            ],
          },
        ],
        type: 'sight',
        sight: { key: 'C', time: '4/4', position: [60, 62, 64, 65, 67], clef: 'treble', measures: 4, rhythms: ['dotted'], skips: true, dynamics: false },
        bpm: null,
        length: 4,
      },
      {
        id: 'pv2-l2',
        title: 'Silencios y dinámica',
        description: 'En 3/4 y Sol mayor: cuenta los silencios y toca con la dinámica escrita.',
        type: 'sight',
        sight: { key: 'G', time: '3/4', position: [67, 69, 71, 72, 74], clef: 'treble', measures: 4, rhythms: ['rests'], skips: true, dynamics: true },
        bpm: null,
        length: 4,
      },
      {
        id: 'pv2-l3',
        title: '2/4 en Re mayor',
        description: 'Dos pulsos por compás, con Fa♯ y Do♯ en la armadura.',
        type: 'sight',
        sight: { key: 'D', time: '2/4', position: [62, 64, 66, 67, 69], clef: 'treble', measures: 4, rhythms: ['eighths', 'dotted'], skips: true, dynamics: false },
        bpm: null,
        length: 4,
      },
      {
        id: 'pv2-l4',
        title: 'La menor',
        description: 'Sin armadura, pero empieza y acaba en La: suena triste.',
        type: 'sight',
        sight: { key: 'Am', time: '4/4', position: [69, 71, 72, 74, 76], clef: 'treble', measures: 4, rhythms: ['eighths'], skips: true, dynamics: false },
        bpm: null,
        length: 4,
      },
      {
        id: 'pv2-l5',
        title: 'Mi menor',
        description: 'Un sostenido en la armadura, como Sol mayor; acaba en Mi.',
        type: 'sight',
        sight: { key: 'Em', time: '3/4', position: [64, 66, 67, 69, 71], clef: 'treble', measures: 4, rhythms: ['dotted'], skips: true, dynamics: true },
        bpm: null,
        length: 4,
      },
      {
        id: 'pv2-l6',
        title: 'Manos juntas: notas largas',
        description: 'La izquierda sostiene la tónica o la dominante; la derecha lee. A tu ritmo.',
        type: 'sight',
        sight: { key: 'C', time: '4/4', position: [60, 62, 64, 65, 67], clef: 'treble', measures: 4, rhythms: ['eighths'], skips: true, dynamics: false, left: 'held', leftPosition: [48, 50, 52, 53, 55] },
        bpm: null,
        length: 4,
      },
      {
        id: 'pv2-l7',
        title: 'Manos juntas con metrónomo',
        description: 'Sol mayor en 3/4, a 60 bpm, sin parar.',
        type: 'sight',
        sight: { key: 'G', time: '3/4', position: [67, 69, 71, 72, 74], clef: 'treble', measures: 4, rhythms: [], skips: true, dynamics: true, left: 'held', leftPosition: [43, 45, 47, 48, 50] },
        bpm: 60,
        length: 4,
      },
      {
        id: 'pv2-l8',
        title: 'Ocho compases a dos manos',
        description: 'Fa mayor, a 60 bpm. La meta: llegar al final sin detenerse.',
        type: 'sight',
        sight: { key: 'F', time: '4/4', position: [65, 67, 69, 70, 72], clef: 'treble', measures: 8, rhythms: ['eighths', 'dotted'], skips: true, dynamics: false, left: 'held', leftPosition: [41, 43, 45, 46, 48] },
        bpm: 60,
        length: 4,
      },
    ],
  },
  {
    id: 'primera-vista-3',
    // 6/8 (La pastorale, en Burgmüller), semicorcheas (Ritmo 2), Sol menor (Minuetos y Armaduras).
    requires: ['primera-vista-2', 'burgmuller'],
    stage: 3,
    block: 'lectura',
    title: 'Primera vista, nivel 3',
    description:
      'Como en Improve Your Sight-Reading! de Paul Harris, nivel 3: 6/8, semicorcheas, cambios de posición, bemoles y una izquierda que se mueve.',
    lessons: [
      {
        id: 'pv3-l1',
        title: '6/8',
        description: 'Dos pulsos de tres corcheas. A tu ritmo.',
        intro: [
          {
            title: 'Nivel 3',
            text: [
              'Más largo y más variado: 6/8, semicorcheas, la mano que cambia de posición, tonalidades con bemoles y una izquierda que ya no solo sostiene: toca fundamental y quinta.',
              'La preparación es la misma. En 6/8, cuenta dos pulsos de tres corcheas («1-2-3, 4-5-6»), como en La pastorale.',
            ],
          },
        ],
        type: 'sight',
        sight: { key: 'C', time: '6/8', position: [60, 62, 64, 65, 67], clef: 'treble', measures: 4, rhythms: ['eighths'], skips: true, dynamics: false },
        bpm: null,
        length: 4,
      },
      {
        id: 'pv3-l2',
        title: 'Semicorcheas',
        description: 'En 2/4 y Sol mayor: cuatro semicorcheas por pulso, iguales.',
        type: 'sight',
        sight: { key: 'G', time: '2/4', position: [67, 69, 71, 72, 74], clef: 'treble', measures: 4, rhythms: ['sixteenths', 'eighths'], skips: true, dynamics: false },
        bpm: null,
        length: 4,
      },
      {
        id: 'pv3-l3',
        title: 'Cambios de posición',
        description: 'La melodía pasa de Do4 a Mi5: la mano se desplaza. Mira antes adónde va.',
        type: 'sight',
        sight: { key: 'C', time: '4/4', position: [60, 62, 64, 65, 67, 69, 71, 72, 74, 76], clef: 'treble', measures: 4, rhythms: ['eighths', 'dotted'], skips: true, dynamics: false },
        bpm: null,
        length: 4,
      },
      {
        id: 'pv3-l4',
        title: 'Re menor',
        description: 'Un bemol, como Fa mayor, pero acaba en Re.',
        type: 'sight',
        sight: { key: 'Dm', time: '3/4', position: [62, 64, 65, 67, 69], clef: 'treble', measures: 4, rhythms: ['dotted', 'rests'], skips: true, dynamics: true },
        bpm: null,
        length: 4,
      },
      {
        id: 'pv3-l5',
        title: 'Si♭ mayor',
        description: 'Dos bemoles: Si♭ y Mi♭.',
        type: 'sight',
        sight: { key: 'Bb', time: '4/4', position: [70, 72, 74, 75, 77], clef: 'treble', measures: 4, rhythms: ['eighths'], skips: true, dynamics: false },
        bpm: null,
        length: 4,
      },
      {
        id: 'pv3-l6',
        title: 'La izquierda se mueve',
        description: 'Fundamental y quinta en la izquierda; la derecha, con corcheas. A tu ritmo.',
        type: 'sight',
        sight: { key: 'C', time: '4/4', position: [60, 62, 64, 65, 67], clef: 'treble', measures: 4, rhythms: ['eighths'], skips: true, dynamics: false, left: 'moving', leftPosition: [48, 50, 52, 53, 55] },
        bpm: null,
        length: 4,
      },
      {
        id: 'pv3-l7',
        title: 'Dos manos en Sol menor',
        description: '3/4, con puntillos, la izquierda en movimiento. A tu ritmo.',
        type: 'sight',
        sight: { key: 'Gm', time: '3/4', position: [67, 69, 70, 72, 74], clef: 'treble', measures: 4, rhythms: ['dotted'], skips: true, dynamics: true, left: 'moving', leftPosition: [43, 45, 46, 48, 50] },
        bpm: null,
        length: 4,
      },
      {
        id: 'pv3-l8',
        title: 'Ocho compases con metrónomo',
        description: 'Re mayor a dos manos, a 60 bpm, sin parar.',
        type: 'sight',
        sight: { key: 'D', time: '4/4', position: [62, 64, 66, 67, 69], clef: 'treble', measures: 8, rhythms: ['eighths', 'dotted', 'rests'], skips: true, dynamics: true, left: 'moving', leftPosition: [50, 52, 54, 55, 57] },
        bpm: 60,
        length: 4,
      },
    ],
  },
  {
    id: 'escalas2',
    requires: ['escalas', 'manos'],
    stage: 2,
    block: 'tecnica',
    title: 'Escalas a dos manos',
    description:
      "Como en Alfred's Complete Book of Scales: primero cada mano a dos octavas, luego las manos juntas a una y a dos octavas.",
    lessons: [
      {
        id: 'e2-l1',
        title: 'Do y Sol a dos octavas',
        description: 'Cada mano por separado. El pulgar pasa dos veces: al subir y al bajar, en cada octava.',
        intro: [
          {
            title: 'Dos octavas',
            text: [
              'Para seguir subiendo, el pulgar pasa una vez más. Mano derecha en Do: 1-2-3, 1-2-3-4, 1-2-3, 1-2-3-4-5. El 5 solo se usa arriba del todo.',
              'Mano izquierda: 5-4-3-2-1, 3-2-1, 4-3-2-1, 3-2-1. Primero cada mano por separado, despacio.',
            ],
          },
        ],
        type: 'scale',
        scales: [
          { tonic: 'C', hand: 'right' },
          { tonic: 'C', hand: 'left' },
          { tonic: 'G', hand: 'right' },
          { tonic: 'G', hand: 'left' },
        ],
        octaves: 2,
        bpm: null,
        length: 4,
      },
      {
        id: 'e2-l2',
        title: 'Re, La y Fa a dos octavas',
        description: 'Cada mano por separado. En Fa mayor la derecha usa el 4 en el Si♭.',
        type: 'scale',
        scales: [
          { tonic: 'D', hand: 'right' },
          { tonic: 'D', hand: 'left' },
          { tonic: 'A', hand: 'right' },
          { tonic: 'A', hand: 'left' },
          { tonic: 'F', hand: 'right' },
          { tonic: 'F', hand: 'left' },
        ],
        octaves: 2,
        bpm: null,
        length: 6,
      },
      {
        id: 'e2-l3',
        title: 'Manos juntas: Do mayor',
        description: 'Una octava. Las dos manos tocan las mismas notas, pero el pulgar pasa en momentos distintos: despacio.',
        intro: [
          {
            title: 'Manos juntas',
            text: [
              'Las dos manos tocan las mismas notas a la vez, pero cada una con su digitación: los pasos del pulgar no coinciden. En Do, la derecha pasa el pulgar en Fa y la izquierda cruza el 3 en La.',
              'Hazlo muy despacio, pensando en la mano que cambia en cada momento. Si se traba, vuelve a cada mano por separado.',
            ],
          },
        ],
        type: 'scale',
        scales: [{ tonic: 'C', hand: 'both' }],
        bpm: null,
        length: 3,
      },
      {
        id: 'e2-l4',
        title: 'Manos juntas: Sol, Re, La y Fa',
        description: 'Una octava, a tu ritmo.',
        type: 'scale',
        scales: [{ tonic: 'G', hand: 'both' }, { tonic: 'D', hand: 'both' }, { tonic: 'A', hand: 'both' }, { tonic: 'F', hand: 'both' }],
        bpm: null,
        length: 4,
      },
      {
        id: 'e2-l5',
        title: 'Manos juntas a dos octavas: Do y Sol',
        description: 'La meta de la etapa, empezando por las dos más fáciles.',
        type: 'scale',
        scales: [{ tonic: 'C', hand: 'both' }, { tonic: 'G', hand: 'both' }],
        octaves: 2,
        bpm: null,
        length: 2,
      },
      {
        id: 'e2-l6',
        title: 'Manos juntas a dos octavas: Re, La y Fa',
        description: 'A tu ritmo, sin prisa.',
        type: 'scale',
        scales: [{ tonic: 'D', hand: 'both' }, { tonic: 'A', hand: 'both' }, { tonic: 'F', hand: 'both' }],
        octaves: 2,
        bpm: null,
        length: 3,
      },
      {
        id: 'e2-l7',
        title: 'Cinco escalas a dos manos con metrónomo',
        description: 'Do, Sol, Re, La y Fa, a dos octavas y a 60 bpm. Luego súbelo de 4 en 4 en tu práctica.',
        type: 'scale',
        scales: [{ tonic: 'C', hand: 'both' }, { tonic: 'G', hand: 'both' }, { tonic: 'D', hand: 'both' }, { tonic: 'A', hand: 'both' }, { tonic: 'F', hand: 'both' }],
        octaves: 2,
        bpm: 60,
        length: 5,
      },
    ],
  },
  {
    id: 'manos',
    // La dinámica (mf, p…) de sus piezas se explica en Partituras.
    requires: ['u3', 'melodias', 'partituras'],
    stage: 1,
    block: 'tecnica',
    title: 'Manos juntas',
    description:
      'Las dos manos a la vez, en posición de Do: la derecha de Do4 a Sol4 y la izquierda de Do3 a Sol3. Se lee en el pentagrama doble.',
    lessons: [
      {
        id: 'h-l1',
        warmup: ['beyer-l1', 'beyer-l2'],
        title: 'Manos alternadas',
        description: 'La melodía pasa de una mano a la otra. Nunca tocan a la vez, pero se leen los dos pentagramas.',
        intro: [
          {
            title: 'El pentagrama doble',
            text: [
              'Para tocar con las dos manos se leen dos pentagramas unidos por una llave: arriba la clave de Sol (mano derecha), abajo la de Fa (mano izquierda). Lo que está alineado en vertical suena a la vez.',
              'Posición de Do con las dos manos: la izquierda de Do3 a Sol3 (meñique en Do) y la derecha de Do4 a Sol4 (pulgar en Do). Coloca las manos tocando Do3 y luego Do4.',
            ],
            clef: 'grand',
            notes: [{ midis: [48], label: 'Do3 · izq. 5' }, { midis: [60], label: 'Do4 · der. 1' }],
            play: true,
          },
          {
            title: 'Manos alternadas',
            text: [
              'En esta lección las manos se turnan: mientras una toca, la otra descansa en su sitio, preparada.',
              'Los números junto a las notas son los dedos: 1 es el pulgar y 5 el meñique, en las dos manos. En los silencios no se toca.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['alternadas-1', 'alternadas-2'],
        bpm: null,
        prepare: false,
        length: 2,
      },
      {
        id: 'h-l2',
        warmup: ['beyer-l3', 'beyer-l4', 'beyer-l5'],
        title: 'Una mano sostiene',
        description: 'La izquierda mantiene una nota o una quinta mientras la derecha toca la melodía.',
        intro: [
          {
            title: 'Una mano sostiene',
            text: [
              'La izquierda toca una nota larga (o dos a la vez, una 5.ª: Do–Sol) y la mantiene pulsada mientras la derecha toca la melodía.',
              'Antes de empezar, coloca las dos manos. Practica la quinta de la izquierda: Do3 y Sol3 a la vez (dedos 5 y 1).',
            ],
            clef: 'grand',
            notes: [{ midis: [48, 55], label: 'Do + Sol (5 y 1)' }],
            play: true,
          },
        ],
        type: 'piece',
        pieces: ['tenida-do', 'tenida-quinta', 'fray-manos'],
        bpm: null,
        prepare: false,
        length: 3,
      },
      {
        id: 'h-l3',
        warmup: ['beyer-l6', 'beyer-l7', 'beyer-l8'],
        title: 'Movimiento paralelo',
        description: 'Las dos manos en la misma dirección, a una octava. Fíjate: los dedos no coinciden.',
        intro: [
          {
            title: 'Movimiento paralelo',
            text: [
              'Las dos manos van en la misma dirección, a una octava de distancia: Do con Do, Re con Re…',
              'Pero los dedos no coinciden: cuando la derecha usa el pulgar (1), la izquierda usa el meñique (5). Ve despacio.',
            ],
            clef: 'grand',
            notes: [{ midis: [48, 60], label: 'Do: izq. 5, der. 1' }, { midis: [50, 62], label: 'Re: 4 y 2' }, { midis: [52, 64], label: 'Mi: 3 y 3' }],
            play: true,
          },
        ],
        type: 'piece',
        pieces: ['paralelo', 'paralelo-2'],
        bpm: null,
        prepare: false,
        length: 2,
      },
      {
        id: 'h-l4',
        warmup: ['beyer-m1', 'beyer-m2'],
        title: 'Movimiento contrario',
        description: 'En espejo: las manos se alejan y se acercan, con los mismos dedos a la vez.',
        intro: [
          {
            title: 'Movimiento contrario',
            text: [
              'Las manos se mueven en espejo: una sube mientras la otra baja. Aquí los dedos sí coinciden: los dos pulgares a la vez, los dos índices a la vez…',
              'Empieza con los pulgares cerca del centro: la izquierda en Sol3, la derecha en Do4.',
            ],
            clef: 'grand',
            notes: [{ midis: [55, 60], label: 'pulgares' }, { midis: [53, 62], label: 'índices (2)' }, { midis: [52, 64], label: 'medios (3)' }],
            play: true,
          },
        ],
        type: 'piece',
        pieces: ['contrario', 'contrario-2'],
        bpm: null,
        prepare: false,
        length: 2,
      },
      {
        id: 'h-l5',
        warmup: ['beyer-l9', 'beyer-l10'],
        title: 'Acordes de Do y Sol7',
        description: 'Tres notas a la vez con la izquierda. Del Do al Sol7 solo se mueven dos dedos.',
        intro: [
          {
            title: 'Acordes con la izquierda',
            text: [
              'Un acorde son tres notas a la vez. El acorde de Do en la posición de Do: Do–Mi–Sol, dedos 5, 3 y 1.',
              'El de Sol7 está al lado: el meñique baja a Si, el índice sube a Fa y el pulgar se queda en Sol (dedos 5, 2 y 1). Solo se mueven dos dedos. Toca Do y luego Sol7.',
            ],
            clef: 'bass',
            notes: [{ midis: [48, 52, 55], label: 'Do (5-3-1)' }, { midis: [47, 53, 55], label: 'Sol7 (5-2-1)' }],
            play: true,
          },
        ],
        type: 'piece',
        pieces: ['acordes-do-sol7'],
        bpm: null,
        prepare: false,
        length: 2,
      },
      {
        id: 'h-l6',
        warmup: ['beyer-m3', 'acordes-acordes-do-sol7'],
        block: 'repertorio',
        title: 'Melodía y acompañamiento',
        description: 'La derecha canta la melodía y la izquierda pone los acordes. Prepara cada cambio de acorde.',
        intro: [
          {
            title: 'Melodía y acompañamiento',
            text: [
              'La derecha toca la melodía y la izquierda pone los acordes de Do y Sol7 debajo, con notas largas.',
              'Antes de cada cambio de acorde, mira hacia dónde va la izquierda y prepárala: es el momento en que más se tropieza.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['oda-manos', 'luna-manos'],
        bpm: null,
        prepare: true,
        length: 2,
      },
      {
        id: 'h-l7',
        block: 'repertorio',
        title: 'Acorde de Fa',
        description: 'El tercer acorde de la posición de Do, y la Estrellita con los tres.',
        intro: [
          {
            title: 'El acorde de Fa',
            text: [
              'El tercer acorde de la posición de Do: Do–Fa–La, dedos 5, 2 y 1. El meñique no se mueve; el índice sube a Fa y el pulgar a La.',
              'Toca Do, Fa y Do: con los tres acordes (Do, Fa, Sol7) se acompañan muchísimas canciones.',
            ],
            clef: 'bass',
            notes: [{ midis: [48, 52, 55], label: 'Do' }, { midis: [48, 53, 57], label: 'Fa (5-2-1)' }, { midis: [48, 52, 55], label: 'Do' }],
            play: true,
          },
        ],
        type: 'piece',
        pieces: ['acorde-fa', 'estrellita-manos'],
        bpm: null,
        prepare: true,
        length: 2,
      },
      {
        id: 'h-l8',
        warmup: ['acordes-acorde-fa'],
        block: 'repertorio',
        title: 'Manos juntas con metrónomo',
        description: 'Paralelo, contrario y la Oda a la alegría con acordes, a 72 bpm.',
        intro: [
          {
            title: 'Manos juntas con metrónomo',
            text: [
              'Lo mismo, ahora con pulso fijo a 72 bpm. Si una pieza no sale, practícala antes a tu ritmo.',
              'No te detengas a corregir: un error se arregla después, la pausa rompe el pulso.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['paralelo', 'contrario', 'oda-manos'],
        bpm: 72,
        prepare: true,
        length: 3,
      },
    ],
  },
  {
    id: 'canciones1',
    // Los acordes de Do, Fa y Sol7 en posición de Do (Manos juntas) y los nombres con letras (Do = C).
    requires: ['manos', 'nombres'],
    stage: 1,
    block: 'canciones',
    title: 'Canciones con cifrado',
    description:
      'Leer las letras de los acordes encima de la melodía, como en un cancionero, y acompañar con C, F y G7. La primera habilidad del piano funcional (class piano) y de los métodos para adultos.',
    lessons: [
      {
        id: 'cc-l1',
        title: 'Las letras de los acordes',
        description: 'Ver C, F o G7 y tocar ese acorde con la izquierda, en la posición que quieras.',
        intro: [
          {
            title: 'Letras encima de la melodía',
            text: [
              'En los cancioneros la mano izquierda no se escribe: encima de la melodía van letras. Es el cifrado americano, el mismo que leen los guitarristas. Cada letra es un acorde, con los nombres en letras que ya conoces: C = Do, F = Fa, G = Sol.',
              'G7 es el acorde de Sol7 que ya tocas. El acorde se toca donde aparece su letra.',
            ],
          },
          {
            title: 'Tú eliges la posición',
            text: [
              'El cifrado dice qué notas lleva el acorde, no en qué orden: vale cualquier posición. La más cómoda es la de Do, la que ya conoces, porque la mano casi no se mueve.',
              'Toca C, F y G7 en la posición de Do.',
            ],
            clef: 'bass',
            notes: [
              { midis: [48, 52, 55], label: 'C' },
              { midis: [48, 53, 57], label: 'F' },
              { midis: [47, 53, 55], label: 'G7' },
            ],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'symbol',
        symbols: ['C', 'F', 'G7'],
        range: [36, 60],
        length: 9,
      },
      {
        id: 'cc-l2',
        warmup: ['acordes-oda-manos'],
        title: 'Oda a la alegría con cifrado',
        description: 'La melodía que ya conoces, ahora con la izquierda leyendo solo las letras.',
        intro: [
          {
            title: 'La primera canción con cifrado',
            text: [
              'Es la Oda a la alegría que ya tocaste con los acordes escritos. Ahora la izquierda no está en la partitura: lee la letra y toca su acorde.',
              'Cuando aparece una letra, toca a la vez la nota de la melodía y el acorde, y sostén el acorde hasta la letra siguiente.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['oda-cifrado'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'cc-l3',
        title: 'Au clair de la lune con cifrado',
        description: 'Aquí el acorde cambia a mitad de compás: mira dónde está la letra.',
        type: 'piece',
        pieces: ['luna-cifrado'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'cc-l4',
        title: 'Estrellita con cifrado',
        description: 'Con los tres acordes: C, F y G7.',
        type: 'piece',
        pieces: ['estrellita-cifrado'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'cc-l5',
        title: 'Con cifrado y metrónomo',
        description: 'La Oda a la alegría a 60 bpm: el acorde, justo en el tiempo de su letra.',
        intro: [
          {
            title: 'Acompañar a tempo',
            text: [
              'Quien canta no espera al pianista: el acompañamiento tiene que llegar a tiempo. Prepara la izquierda antes de cada cambio de letra.',
              'Si un acorde no llega, sigue con la melodía y entra en la letra siguiente: lo importante es no parar.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['oda-cifrado'],
        bpm: 60,
        prepare: true,
        length: 1,
      },
    ],
  },
  {
    id: 'canciones2',
    // El cifrado y los grados I, IV y V7 en Do, Sol y Fa (Cifrado y funciones); corcheas y negra con puntillo (Ritmo 2).
    requires: ['canciones1', 'funciones', 'ritmo2'],
    stage: 2,
    block: 'canciones',
    title: 'Canciones en Do, Sol y Fa',
    description:
      'Canciones que no conoces, con I, IV y V7 en tres tonalidades, primero con acordes plaqué y luego quebrados, como en el piano funcional (class piano). La meta de la etapa: acompañar una canción nueva leyendo el cifrado.',
    lessons: [
      {
        id: 'c2-l1',
        title: 'Michael, Row the Boat Ashore',
        description: 'Una canción nueva en Do, con C, F y G7. Empieza con anacrusa.',
        intro: [
          {
            title: 'Una canción que no conoces',
            text: [
              'Hasta ahora acompañaste melodías que ya sabías. Esta es nueva: un espiritual afroamericano del siglo XIX. Los acordes son los de siempre, C, F y G7, así que lo nuevo es leer.',
              'Puedes escucharla antes. Después, léela tú: la melodía en la partitura y, encima, las letras.',
            ],
          },
          {
            title: 'La anacrusa',
            text: [
              'Muchas canciones empiezan antes del primer tiempo fuerte: «Mi-chael» llega en los dos últimos tiempos de un compás incompleto. Ese comienzo se llama anacrusa.',
              'En la anacrusa no hay letra: la izquierda espera y entra con el primer acorde, en el primer tiempo del compás siguiente.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['michael'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c2-l2',
        title: 'Las letras en Sol: G, C y D7',
        description: 'I, IV y V7 de Sol mayor. D7 lleva Fa♯.',
        intro: [
          {
            title: 'Los tres acordes de Sol mayor',
            text: [
              'En Sol mayor, I = G (Sol–Si–Re), IV = C (Do–Mi–Sol) y V7 = D7 (Re–Fa♯–La–Do). Con tres notas basta: Re, Fa♯ y Do.',
              'Para que la mano casi no se mueva, toca cada uno en la posición más cercana al anterior: G como Si–Re–Sol, C como Do–Mi–Sol y D7 como Do–Re–Fa♯.',
            ],
            notes: [
              { midis: [47, 50, 55], label: 'G' },
              { midis: [48, 52, 55], label: 'C' },
              { midis: [48, 50, 54], label: 'D7' },
              { midis: [47, 50, 55], label: 'G' },
            ],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'symbol',
        symbols: ['G', 'C', 'D7'],
        range: [36, 60],
        length: 9,
      },
      {
        id: 'c2-l3',
        title: 'Sublime gracia (Amazing Grace)',
        description: 'En Sol mayor y a 3/4. A veces la letra está en el tercer tiempo: ahí cambia el acorde.',
        intro: [
          {
            title: 'Cifrado a 3/4',
            text: [
              'Un himno de 1829 que se canta en todo el mundo. Está en 3/4: el acorde suena en el primer tiempo y dura el compás entero.',
              'Cuando hay otra letra encima del tercer tiempo (D7), el acorde cambia ahí. Mira siempre dónde está la letra, no solo cuál es.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['gracia'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c2-l4',
        title: 'El valle del río Rojo',
        description: 'Otra en Sol mayor, con corcheas y una ligadura.',
        intro: [
          {
            title: 'Notas que se apoyan',
            text: [
              'A veces la melodía entra con una nota que no es del acorde y enseguida baja o sube a la de al lado, que sí lo es. Se llama apoyatura: es una tensión buscada, no un error del cifrado.',
              'En el compás 7, el Re cae sobre C y baja a Do. Toca el acorde igual: la melodía se encarga del resto.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['rio-rojo'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c2-l5',
        title: 'Las letras en Fa: F, B♭ y C7',
        description: 'I, IV y V7 de Fa mayor. B♭ y C7 llevan Si♭.',
        intro: [
          {
            title: 'Los tres acordes de Fa mayor',
            text: [
              'En Fa mayor, I = F (Fa–La–Do), IV = B♭ (Si♭–Re–Fa) y V7 = C7 (Do–Mi–Sol–Si♭). Con tres notas basta: Do, Mi y Si♭.',
              'En la posición más cercana: F como Do–Fa–La, B♭ como Re–Fa–Si♭ y C7 como Do–Mi–Si♭.',
            ],
            notes: [
              { midis: [48, 53, 57], label: 'F' },
              { midis: [50, 53, 58], label: 'B♭' },
              { midis: [48, 52, 58], label: 'C7' },
              { midis: [48, 53, 57], label: 'F' },
            ],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'symbol',
        symbols: ['F', 'Bb', 'C7'],
        range: [36, 60],
        length: 9,
      },
      {
        id: 'c2-l6',
        title: 'La cucaracha',
        description: 'El estribillo, en Fa mayor y a 3/4, con F y C7.',
        intro: [
          {
            title: 'Dos acordes bastan',
            text: [
              'Una canción popular mexicana que se acompaña solo con I y V7: F y C7. El cambio de C7 a F es el que más se repite en la música popular: el V7 que vuelve al I.',
              'Empieza con anacrusa: tres corcheas antes del primer tiempo.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['cucaracha'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c2-l7',
        title: 'Acordes quebrados',
        description: 'El mismo cifrado, una nota por tiempo: fundamental, tercera, quinta, tercera.',
        intro: [
          {
            title: 'Del acorde plaqué al quebrado',
            text: [
              'Hasta ahora tocaste cada acorde con sus notas a la vez: acorde plaqué. Ahora vas a quebrarlo: una nota por tiempo. Es el segundo patrón de acompañamiento que se enseña en el piano funcional.',
              'Cuando aparece la letra, empieza por la fundamental (la nota que da nombre al acorde) y sigue con cualquier nota del acorde en cada tiempo. Lo más fácil: fundamental, tercera, quinta, tercera. Toca C así.',
            ],
            clef: 'bass',
            notes: [
              { midis: [48], label: 'Do' },
              { midis: [52], label: 'Mi' },
              { midis: [55], label: 'Sol' },
              { midis: [52], label: 'Mi' },
            ],
            play: true,
          },
        ],
        type: 'piece',
        pieces: ['michael-quebrado'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c2-l8',
        title: 'Sublime gracia, acordes quebrados',
        description: 'A 3/4: fundamental, tercera, quinta en cada compás.',
        type: 'piece',
        pieces: ['gracia-quebrado'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c2-l9',
        title: 'Con cifrado y metrónomo',
        description: 'Michael, Row the Boat Ashore a 66 bpm, con acordes plaqué.',
        intro: [
          {
            title: 'Acompañar a tempo',
            text: [
              'Quien canta no espera: el acorde tiene que llegar en el tiempo de su letra. Prepara la izquierda antes de cada cambio.',
              'Si un acorde no llega, sigue con la melodía y entra en la letra siguiente.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['michael'],
        bpm: 66,
        prepare: true,
        length: 1,
      },
    ],
  },
  {
    id: 'canciones3',
    // Acordes en menor (Menores armónicas: la sensible), el vi (Cifrado y funciones) y el pedal sincopado (Pedal).
    requires: ['canciones2', 'menores', 'pedal'],
    stage: 3,
    block: 'canciones',
    title: 'Canciones en menor, vals y transporte',
    description:
      'Acompañar en menor (i, iv y V7) y con el vi, Las mañanitas en vals, con los patrones del piano funcional (quebrado, vals y bajo de Alberti) y con pedal, y transportar una canción a otra tonalidad. Las metas de la etapa.',
    lessons: [
      {
        id: 'c3-l1',
        title: 'Las letras en La menor: Am, Dm y E7',
        description: 'i, iv y V7 de La menor. E7 lleva Sol♯, la sensible de la menor armónica.',
        intro: [
          {
            title: 'Los acordes de una tonalidad menor',
            text: [
              'En La menor, i = Am (La–Do–Mi) e iv = Dm (Re–Fa–La): acordes menores, con la «m». El V7 es E7 (Mi–Sol♯–Si–Re), mayor: lleva el Sol♯ de la escala menor armónica, la sensible que tira hacia La.',
              'En la posición más cercana: Am como Do–Mi–La, Dm como Re–Fa–La y E7 como Re–Mi–Sol♯. Tócalos.',
            ],
            notes: [
              { midis: [48, 52, 57], label: 'Am' },
              { midis: [50, 53, 57], label: 'Dm' },
              { midis: [50, 52, 56], label: 'E7' },
              { midis: [48, 52, 57], label: 'Am' },
            ],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'symbol',
        symbols: ['Am', 'Dm', 'E7'],
        range: [36, 60],
        length: 9,
      },
      {
        id: 'c3-l2',
        title: 'Korobeiniki',
        description: 'Una canción popular rusa en La menor, con Am, Dm y E7.',
        intro: [
          {
            title: 'Una canción en menor',
            text: [
              'Korobeiniki («Los vendedores ambulantes») es una canción popular rusa de 1861. Suena en menor desde el primer acorde, E7, que pide volver a Am.',
              'El Sol♯ de la melodía y el del acorde E7 son la misma sensible: escúchala resolver en La.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['korobeiniki'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c3-l3',
        title: 'Korobeiniki, acordes quebrados',
        description: 'La misma canción en menor, con la izquierda una nota por tiempo.',
        type: 'piece',
        pieces: ['korobeiniki-quebrado'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c3-l4',
        title: 'Sublime gracia, en vals',
        description: 'El patrón de vals: el bajo en el primer tiempo y el acorde en los otros dos.',
        intro: [
          {
            title: 'El patrón de vals',
            text: [
              'En 3/4, la izquierda puede repartir el acorde: en el primer tiempo, la fundamental sola y grave (el bajo); en el segundo y el tercero, el acorde. «Bum–chas–chas»: es el acompañamiento del vals.',
              'El bajo, por debajo del acorde: por ejemplo, para G, Sol2 y luego Si–Re–Sol. Tócalo.',
            ],
            clef: 'bass',
            notes: [
              { midis: [43], label: 'G' },
              { midis: [47, 50, 55], label: '' },
              { midis: [47, 50, 55], label: '' },
            ],
            play: true,
          },
        ],
        type: 'piece',
        pieces: ['gracia-vals'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c3-l10',
        title: 'Las letras en La mayor: A, D y E7',
        description: 'I, IV y V7 de La mayor, la tonalidad de Las mañanitas.',
        intro: [
          {
            title: 'Los acordes de La mayor',
            text: [
              'En La mayor, I = A (La–Do♯–Mi), IV = D (Re–Fa♯–La) y V7 = E7 (Mi–Sol♯–Si–Re): los Do♯, Fa♯ y Sol♯ de su armadura. E7 ya lo conoces de La menor.',
              'En la posición más cercana: A como Do♯–Mi–La, D como Re–Fa♯–La y E7 como Re–Mi–Sol♯. Tócalos.',
            ],
            notes: [
              { midis: [49, 52, 57], label: 'A' },
              { midis: [50, 54, 57], label: 'D' },
              { midis: [50, 52, 56], label: 'E7' },
              { midis: [49, 52, 57], label: 'A' },
            ],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'symbol',
        symbols: ['A', 'D', 'E7'],
        range: [36, 60],
        length: 9,
      },
      {
        id: 'c3-l11',
        title: 'Las mañanitas',
        description: 'La canción de cumpleaños mexicana, en La mayor y en 3/4, con A, D y E7.',
        intro: [
          {
            title: 'Las mañanitas',
            text: [
              '«Estas son las mañanitas que cantaba el rey David…»: la canción tradicional mexicana de los cumpleaños y los santos. Empieza con anacrusa: dos corcheas antes del primer compás.',
              'Está en La mayor (tres sostenidos: Fa♯, Do♯ y Sol♯) y en 3/4. Fíjate en los compases 7 y 15: la letra cambia en el segundo tiempo, de A a E7.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['mananitas'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c3-l12',
        title: 'Las mañanitas, en vals',
        description: 'La misma canción con el patrón de vals, como se toca de verdad.',
        type: 'piece',
        pieces: ['mananitas-vals'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c3-l5',
        title: 'Auld Lang Syne, con pedal',
        description: 'La canción del adiós, en Fa mayor, con el acorde vi (Dm). Acordes largos y ligados con el pedal.',
        intro: [
          {
            title: 'El vi y el pedal',
            text: [
              'Aquí aparece el vi de Fa mayor: Dm, el acorde menor de la tonalidad, que pone un momento de nostalgia antes de cerrar.',
              'Usa el pedal como aprendiste, sincopado: toca el acorde de la letra, pisa el pedal justo después y cámbialo en la letra siguiente. Así los acordes suenan ligados sin mezclarse. (Aquí la app corrige las notas; el pedal lo escuchas tú.)',
            ],
          },
        ],
        type: 'piece',
        pieces: ['auld-lang-syne'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c3-l6',
        title: 'Noche de paz',
        description: 'En 6/8, lenta y con pedal, con C, F y G7.',
        intro: [
          {
            title: 'Cifrado en 6/8',
            text: [
              'Noche de paz está en 6/8: seis corcheas por compás, en dos grupos de tres. Se cuentan dos pulsos de negra con puntillo, «1-2-3, 4-5-6».',
              'Lleva corchea con puntillo y semicorchea («No-che de paz»), y al final un silencio de corchea. La letra dura el compás entero, salvo en el compás 11, donde G7 entra en el segundo pulso.',
              'Con pedal sincopado, como en Auld Lang Syne: cámbialo en cada letra.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['noche-de-paz'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c3-l7',
        title: 'La Oda con bajo de Alberti',
        description: 'Corcheas grave–agudo–medio–agudo: el acompañamiento de las sonatinas clásicas.',
        intro: [
          {
            title: 'El bajo de Alberti',
            text: [
              'Domenico Alberti lo usaba tanto que lleva su nombre: el acorde quebrado en corcheas, en el orden grave–agudo–medio–agudo. Para C: Do–Sol–Mi–Sol. Lo encontrarás en las sonatinas de Clementi y Mozart.',
              'En cada letra, empieza por la fundamental. Toca C con el bajo de Alberti.',
            ],
            clef: 'bass',
            notes: [
              { midis: [48], label: 'Do' },
              { midis: [55], label: 'Sol' },
              { midis: [52], label: 'Mi' },
              { midis: [55], label: 'Sol' },
            ],
            play: true,
          },
        ],
        type: 'piece',
        pieces: ['oda-cifrado-alberti'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c3-l8',
        title: 'Transportar: la Oda en Sol',
        description: 'Leer en Do y tocar en Sol mayor, la melodía y los acordes.',
        intro: [
          {
            title: 'Transportar',
            text: [
              'Transportar es tocar una canción en otra tonalidad, por ejemplo para que le quede cómoda a quien canta. Se lee la partitura como está y se toca todo más arriba o más abajo.',
              'De Do a Sol, todo sube una quinta: Mi pasa a Si, Fa a Do, Sol a Re. Con el Fa♯ de Sol mayor. Los acordes se piensan por grados: el I (C) pasa a ser G, el V7 (G7) pasa a ser D7.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['oda-cifrado-sol'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c3-l9',
        title: 'Transportar: Michael en Fa',
        description: 'Leer en Do y tocar en Fa mayor: C → F, F → B♭, G7 → C7.',
        intro: [
          {
            title: 'De Do a Fa',
            text: [
              'De Do a Fa, todo sube una cuarta: Do pasa a Fa, Mi a La, Sol a Do. Con el Si♭ de Fa mayor.',
              'Por grados: el I (C) pasa a F, el IV (F) a B♭ y el V7 (G7) a C7: los que tocaste en La cucaracha y en las letras de Fa.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['michael-fa'],
        bpm: null,
        prepare: true,
        length: 1,
      },
    ],
  },
  {
    id: 'canciones4',
    // A dos manos desde el cifrado: la última habilidad del piano funcional (Lancaster y Renfrow).
    requires: ['canciones3'],
    stage: 4,
    block: 'canciones',
    title: 'Acompañar a dos manos',
    description:
      'El bajo con la izquierda y el acorde con la derecha, mientras la app canta la melodía: acordes con bajo distinto, de séptima y suspendidos, y la prueba de la etapa, una canción nueva a tempo.',
    lessons: [
      {
        id: 'c4-l1',
        title: 'Michael, a dos manos',
        description: 'El bajo con la izquierda, el acorde con la derecha; la app canta la melodía.',
        intro: [
          {
            title: 'Acompañar a dos manos',
            text: [
              'Es la última habilidad del piano funcional: acompañar a alguien que canta. La izquierda toca el bajo, la fundamental del acorde, grave; la derecha, el acorde entero, cerca del Do central. Juntos suenan llenos, como una banda.',
              'Aquí la app hace de cantante: cada vez que tocas un acorde, canta la frase hasta el siguiente. Tú sigues la letra en la partitura y preparas el próximo acorde mientras canta.',
              'Empieza con una canción que ya conoces. Para C: Do2 con la izquierda y Do–Mi–Sol con la derecha. Tócalo.',
            ],
            notes: [
              { midis: [36, 55, 60, 64], label: 'C' },
              { midis: [41, 57, 60, 65], label: 'F' },
              { midis: [43, 55, 59, 62, 65], label: 'G7' },
              { midis: [36, 55, 60, 64], label: 'C' },
            ],
            play: true,
          },
        ],
        type: 'piece',
        pieces: ['michael-dos-manos'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c4-l2',
        title: 'Las mañanitas, a dos manos',
        description: 'En 3/4 y en La mayor: A, D y E7 con bajo y acorde.',
        type: 'piece',
        pieces: ['mananitas-dos-manos'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c4-l3',
        title: 'Las mañanitas, a tempo',
        description: 'Acompañar sin pararse: la app canta a tempo con el metrónomo.',
        intro: [
          {
            title: 'Mantener el tempo',
            text: [
              'Quien canta no espera: si te equivocas de acorde, sigue con el siguiente a su tiempo. Es lo que piden los cursos de piano funcional: mantener el pulso mientras otro canta.',
              'La app canta la melodía entera, a tempo con el metrónomo, aunque falles. Mira la letra que viene y ten la mano lista antes de llegar.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['mananitas-dos-manos'],
        bpm: 80,
        prepare: true,
        length: 1,
      },
      {
        id: 'c4-l4',
        title: 'Noche de paz: bajos que caminan',
        description: 'Acordes con bajo distinto (C/E, G7/D): el bajo se mueve por grados.',
        intro: [
          {
            title: 'El bajo distinto',
            text: [
              'Un cifrado con barra, como C/E, quiere decir: el acorde de C, pero con Mi en el bajo. La derecha toca el acorde como siempre y la izquierda, la nota que va tras la barra.',
              'Así el bajo no salta de fundamental en fundamental, sino que camina: Do, Re, Mi, Fa… En Noche de paz, el bajo sube y baja por grados mientras la melodía canta. Toca C/E: Mi2 con la izquierda y Do–Mi–Sol con la derecha.',
            ],
            notes: [
              { midis: [40, 55, 60, 64], label: 'C/E' },
              { midis: [38, 55, 59, 62, 65], label: 'G7/D' },
              { midis: [36, 55, 60, 64], label: 'C' },
            ],
            play: true,
          },
        ],
        type: 'piece',
        pieces: ['noche-de-paz-dos-manos'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c4-l5',
        title: 'Red River Valley',
        description: 'Una canción vaquera, en Sol: G, G/B, C y D7. El bajo sube Sol–Si–Do.',
        intro: [
          {
            title: 'Una canción nueva',
            text: [
              'Red River Valley es una canción vaquera de hacia 1870: alguien se va del valle y le piden que no olvide a quien se queda. Está en Sol mayor, con anacrusa.',
              'Fíjate en el compás 6: G y después G/B, para que el bajo suba Sol–Si–Do hasta el C del compás siguiente.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['red-river'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c4-l6',
        title: 'Bella ciao',
        description: 'La canción italiana, en Re menor: Dm, Gm y A7 a dos manos.',
        intro: [
          {
            title: 'En menor, a dos manos',
            text: [
              'Bella ciao es una canción popular italiana, hoy conocida en todo el mundo (también por la serie La casa de papel). Está en Re menor: i = Dm, iv = Gm y V7 = A7, con el Do♯ de la menor armónica.',
              'Empieza con anacrusa: la voz entra antes que tú. Espera al primer tiempo fuerte para tocar Dm.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['bella-ciao'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c4-l7',
        title: 'Acordes de séptima: maj7 y m7',
        description: 'Cmaj7, Fmaj7, Am7, Dm7 y Em7: tríadas con una séptima encima.',
        intro: [
          {
            title: 'Más acordes de séptima',
            text: [
              'Además del 7 (la séptima de dominante, como G7), hay otros dos acordes de séptima muy comunes. maj7 = el acorde mayor más la séptima mayor, un semitono por debajo de la fundamental: Cmaj7 = Do–Mi–Sol–Si. m7 = el acorde menor más la séptima menor, un tono por debajo de la fundamental: Am7 = La–Do–Mi–Sol.',
              'Como en G7, la quinta se puede dejar fuera: basta con fundamental, tercera y séptima. Tócalos.',
            ],
            notes: [
              { midis: [48, 52, 55, 59], label: 'Cmaj7' },
              { midis: [45, 48, 52, 55], label: 'Am7' },
              { midis: [50, 53, 57, 60], label: 'Dm7' },
              { midis: [53, 57, 60, 64], label: 'Fmaj7' },
            ],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'symbol',
        symbols: ['Cmaj7', 'Fmaj7', 'Am7', 'Dm7', 'Em7', 'G7'],
        range: [36, 72],
        length: 10,
      },
      {
        id: 'c4-l8',
        title: 'Scarborough Fair',
        description: 'Una balada inglesa en Re dórico: Dm, Am, G y Am7.',
        intro: [
          {
            title: 'Un modo antiguo',
            text: [
              'Scarborough Fair es una balada inglesa muy antigua. Suena en menor, pero con Si natural: es el modo dórico de Re, sin alteraciones en la armadura.',
              'Aparece el Am7 que acabas de aprender, al final, antes de volver a Dm. El compás 5 empieza con un silencio de negra: el acorde va en el primer tiempo y la voz entra después.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['scarborough'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c4-l9',
        title: 'Acordes suspendidos: sus4',
        description: 'Csus4, Gsus4 y Dsus4: la cuarta en lugar de la tercera, que pide resolver.',
        intro: [
          {
            title: 'El acorde suspendido',
            text: [
              'En un acorde sus4 la tercera se cambia por la cuarta: Csus4 = Do–Fa–Sol. Suena en suspenso, sin ser mayor ni menor, y casi siempre resuelve bajando la cuarta a la tercera: Csus4 → C.',
              'Toca Csus4 y después C: solo se mueve un dedo, de Fa a Mi.',
            ],
            notes: [
              { midis: [48, 53, 55], label: 'Csus4' },
              { midis: [48, 52, 55], label: 'C' },
              { midis: [43, 48, 50], label: 'Gsus4' },
              { midis: [43, 47, 50], label: 'G' },
            ],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'symbol',
        symbols: ['Csus4', 'C', 'Gsus4', 'G', 'Dsus4', 'Dm'],
        range: [36, 72],
        length: 10,
      },
      {
        id: 'c4-l10',
        title: 'Auld Lang Syne, a dos manos',
        description: 'Con Csus4 que resuelve en C7, Bb y Dm: la canción del adiós completa.',
        intro: [
          {
            title: 'El suspenso antes del V7',
            text: [
              'En cada C7 de la canción, el acorde llega primero suspendido: Csus4 en el primer tiempo y C7 en el tercero. La derecha solo baja un dedo, de Fa a Mi, y añade el Si♭.',
              'Como antes, el pedal sincopado en cada letra ayuda a que suene ligado.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['auld-lang-syne-dos-manos'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'c4-l11',
        title: 'Prueba: una canción que no conoces',
        description: 'Aura Lea, a primera vista y a tempo: G, A7 y D7.',
        intro: [
          {
            title: 'La meta de la etapa',
            text: [
              'Esta canción no ha salido antes: es Aura Lea, de 1861 (la melodía que Elvis cantó como «Love Me Tender»). Acompáñala a dos manos, leyendo el cifrado, sin parar y a tempo.',
              'Antes de empezar, mira las letras: aparece A7, la dominante de la dominante, con Do♯. Piensa dónde va cada acorde y en qué posición.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['aura-lea'],
        bpm: 72,
        prepare: true,
        length: 1,
      },
    ],
  },
  {
    id: 'partituras',
    requires: ['melodias', 'ritmo', 'teoria'],
    stage: 1,
    block: 'teoria',
    title: 'Partituras',
    description:
      'Todo lo que rodea a las notas: dinámica, horquillas, términos. Tu piano mide la fuerza de cada nota, así que la dinámica también se evalúa.',
    lessons: [
      {
        id: 'p-l1',
        title: 'Los signos de dinámica',
        description: 'De pp (muy suave) a ff (muy fuerte). Vienen del italiano: piano = suave, forte = fuerte.',
        intro: [
          {
            title: 'La dinámica',
            text: [
              'La dinámica es el volumen. Se escribe con letras del italiano bajo el pentagrama: p (piano) = suave, f (forte) = fuerte, y m (mezzo) = medio.',
              'De más suave a más fuerte: pp (pianissimo, muy suave), p, mp (mezzo piano), mf (mezzo forte), f, ff (fortissimo, muy fuerte).',
            ],
          },
        ],
        type: 'term',
        terms: ['pp', 'p', 'mp', 'mf', 'f', 'ff'],
        length: 10,
      },
      {
        id: 'p-l2',
        block: 'tecnica',
        title: 'Suave y fuerte',
        description: 'La misma frase en p y en f. La diferencia sale del peso del brazo, no de golpear.',
        intro: [
          {
            title: 'Suave y fuerte en el piano',
            text: [
              'El volumen depende de la velocidad con que baja la tecla. Para tocar fuerte deja caer el peso del brazo; para suave, acerca los dedos a la tecla y baja despacio. Nunca golpees.',
              'Tu piano mide la fuerza de cada nota: la app compara la frase en p con la frase en f.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['cinco-p-f', 'cinco-f-p', 'eco'],
        bpm: null,
        prepare: false,
        length: 3,
      },
      {
        id: 'p-l3',
        block: 'tecnica',
        title: 'Crescendo y diminuendo',
        description: 'Las horquillas: < sube el volumen poco a poco; > lo baja.',
        intro: [
          {
            title: 'Crescendo y diminuendo',
            text: [
              'Las horquillas cambian el volumen poco a poco: < (se abre) es crescendo, cada nota un poco más fuerte; > (se cierra) es diminuendo, cada nota un poco más suave.',
              'El cambio debe ser gradual, no de golpe.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['crescendo', 'diminuendo', 'ola'],
        bpm: null,
        prepare: false,
        length: 3,
      },
      {
        id: 'p-l4',
        title: 'Términos de tempo y expresión',
        description: 'Las palabras italianas más comunes en las partituras, y el compasillo C.',
        intro: [
          {
            title: 'Palabras en la partitura',
            text: [
              'Encima de la partitura se indica la velocidad (tempo): adagio (lento), andante (al paso), moderato, allegro (rápido). Y cómo tocar: legato (ligado), staccato (picado), ritardando (frenando)…',
              'La C en lugar de 4/4 se llama compasillo: significa lo mismo, cuatro negras.',
            ],
          },
        ],
        type: 'term',
        terms: ['cresc', 'dim', 'C', 'sostenuto', 'legato', 'staccato', 'rit', 'a-tempo', 'adagio', 'andante', 'moderato', 'allegro'],
        length: 12,
      },
      {
        id: 'p-l5',
        block: 'lectura',
        title: 'Líneas adicionales',
        description: 'En clave de Sol, por debajo del Do central: Si3, La3, Sol3. Y por encima: La5, Si5, Do6.',
        intro: [
          {
            title: 'Líneas adicionales',
            text: [
              'Cuando una nota se sale del pentagrama se le añaden rayitas: líneas adicionales. Se cuentan igual que las del pentagrama: línea, espacio, línea…',
              'En clave de Sol, bajo el Do central siguen Si3, La3 (con su propia rayita) y Sol3. Tócalas bajando desde Do.',
            ],
            clef: 'treble',
            notes: [{ midis: [60] }, { midis: [59] }, { midis: [57] }, { midis: [55] }],
            play: true,
          },
          {
            title: 'Por arriba',
            text: [
              'Por encima, después del Sol5 (sobre la 5.ª línea) vienen La5 (en la 1.ª línea adicional), Si5 y Do6 (2.ª línea adicional).',
              'Tócalas subiendo.',
            ],
            clef: 'treble',
            notes: [{ midis: [79] }, { midis: [81] }, { midis: [83] }, { midis: [84] }],
            play: true,
          },
        ],
        type: 'notes',
        kind: 'read-play',
        pool: [55, 57, 59, 60, 79, 81, 83, 84],
        clef: 'treble',
        length: 12,
        labels: false,
        range: [48, 88],
      },
      {
        id: 'p-l6',
        block: 'repertorio',
        title: 'Tu partitura',
        description: 'La escala de Do que compartiste: ocho compases con dinámica, horquillas y silencios. A tu ritmo.',
        intro: [
          {
            title: 'Antes de tocar una pieza',
            text: [
              'Antes de tocar te mostraré qué mirar, como hace un profesor: el compás, la dinámica, los silencios y los patrones. Léelo, mira la partitura y toca la primera nota para empezar.',
              'Si fallas, la app te propone arreglar ese compás despacio antes de volver a la pieza.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['escala-do-sostenuto'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'p-l7',
        block: 'repertorio',
        title: 'Tu partitura con metrónomo',
        description: 'La misma, a 72 bpm: nota, ritmo y dinámica a la vez.',
        type: 'piece',
        pieces: ['escala-do-sostenuto'],
        bpm: 72,
        prepare: true,
        length: 1,
      },
      {
        id: 'p-alt',
        title: 'Alteraciones en la partitura',
        description: 'Una alteración vale hasta la barra de compás; el becuadro (♮) la anula. A tu ritmo.',
        intro: [
          {
            title: 'Cuánto dura una alteración',
            text: [
              'Un sostenido o un bemol escrito junto a una nota vale para esa nota y para las mismas que vengan después en el compás, aunque no lo lleven. En la barra de compás se acaba: en el compás siguiente se vuelve a escribir si hace falta.',
              'El becuadro (♮) anula la alteración: la nota vuelve a ser natural, la tecla blanca. Toca Fa♯ y luego Fa♮.',
            ],
            notes: [
              { midis: [66], label: 'Fa♯' },
              { midis: [65], label: 'Fa♮' },
            ],
            play: true,
          },
        ],
        type: 'piece',
        pieces: ['alteraciones-1', 'alteraciones-2'],
        bpm: null,
        prepare: true,
        length: 2,
      },
      {
        id: 'p-l8',
        block: 'repertorio',
        title: 'Melodías conocidas',
        description: 'Oda a la alegría, Au clair de la lune, Fray Santiago y Estrellita. A tu ritmo.',
        type: 'piece',
        pieces: ['oda', 'luna', 'fray', 'estrellita'],
        bpm: null,
        prepare: true,
        length: 4,
      },
      {
        id: 'p-l9',
        block: 'repertorio',
        title: 'Melodías conocidas con metrónomo',
        description: 'Las mismas, a 80 bpm.',
        type: 'piece',
        pieces: ['oda', 'luna', 'fray', 'estrellita'],
        bpm: 80,
        prepare: true,
        length: 4,
      },
    ],
  },
  {
    id: 'teoria',
    requires: ['u0'],
    stage: 1,
    block: 'teoria',
    title: 'Tonos y acordes',
    description:
      'La teoría de la etapa 1 en el teclado, como en los métodos para adultos: semitonos y tonos, sostenidos y bemoles, y los acordes mayores.',
    lessons: [
      {
        id: 't-l1',
        title: 'Semitonos',
        description: 'Un semitono es la tecla más cercana, blanca o negra. Entre Mi–Fa y Si–Do no hay negra: son semitonos entre blancas.',
        intro: [
          {
            title: 'El semitono',
            text: [
              'El semitono es la distancia más pequeña del piano: de una tecla a la de al lado, sea blanca o negra.',
              'Casi siempre hay una negra entre dos blancas, salvo entre Mi y Fa y entre Si y Do: ahí el semitono va de blanca a blanca. Toca Do–Do♯, Mi–Fa y Si–Do.',
            ],
            notes: [{ midis: [60], label: 'Do' }, { midis: [61], label: 'Do♯' }, { midis: [64], label: 'Mi' }, { midis: [65], label: 'Fa' }, { midis: [71], label: 'Si' }, { midis: [72], label: 'Do' }],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'step',
        steps: [1],
        range: [48, 84],
        length: 8,
      },
      {
        id: 't-l2',
        title: 'Tonos',
        description: 'Un tono son dos semitonos: siempre queda una tecla en medio.',
        intro: [
          {
            title: 'El tono',
            text: [
              'Un tono son dos semitonos: siempre queda una tecla en medio (blanca o negra).',
              'Do–Re es un tono (en medio, Do♯). Mi–Fa♯ también (en medio, Fa). Tócalos.',
            ],
            notes: [{ midis: [60], label: 'Do' }, { midis: [62], label: 'Re' }, { midis: [64], label: 'Mi' }, { midis: [66], label: 'Fa♯' }],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'step',
        steps: [2],
        range: [48, 84],
        length: 8,
      },
      {
        id: 't-l3',
        title: '¿Tono o semitono?',
        description: 'Los dos mezclados, hacia arriba y hacia abajo.',
        type: 'keys',
        mode: 'step',
        steps: [1, 2],
        range: [48, 84],
        length: 10,
      },
      {
        id: 't-l4',
        title: 'Sostenidos',
        description: 'El sostenido (♯) sube un semitono: la tecla justo a la derecha.',
        intro: [
          {
            title: 'El sostenido',
            text: [
              'El sostenido (♯) sube la nota un semitono: la tecla justo a su derecha, casi siempre una negra.',
              'Fa♯ es la negra a la derecha de Fa. Ojo: Mi♯ sería Fa (no hay negra entre ellas). Toca Fa♯ y Do♯.',
            ],
            notes: [{ midis: [66], label: 'Fa♯' }, { midis: [61], label: 'Do♯' }],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'accidental',
        accidentals: ['sharp'],
        range: [48, 84],
        length: 8,
      },
      {
        id: 't-l5',
        title: 'Bemoles',
        description: 'El bemol (♭) baja un semitono: la tecla justo a la izquierda.',
        intro: [
          {
            title: 'El bemol',
            text: [
              'El bemol (♭) baja la nota un semitono: la tecla justo a su izquierda.',
              'Si♭ es la negra a la izquierda de Si. Toca Si♭ y Mi♭.',
            ],
            notes: [{ midis: [70], label: 'Si♭' }, { midis: [63], label: 'Mi♭' }],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'accidental',
        accidentals: ['flat'],
        range: [48, 84],
        length: 8,
      },
      {
        id: 't-l6',
        title: 'Sostenidos y bemoles',
        description: 'Cada tecla negra tiene dos nombres: Fa♯ es la misma tecla que Sol♭.',
        intro: [
          {
            title: 'Dos nombres, una tecla',
            text: [
              'Cada tecla negra tiene dos nombres: la negra entre Fa y Sol es Fa♯ (Fa subido) y también Sol♭ (Sol bajado).',
              'Toca Fa♯ y luego Sol♭: es la misma tecla.',
            ],
            notes: [{ midis: [66], label: 'Fa♯' }, { midis: [66], label: 'Sol♭' }],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'accidental',
        accidentals: ['sharp', 'flat'],
        range: [48, 84],
        length: 10,
      },
      {
        id: 't-l7',
        title: 'Acordes de Do, Fa y Sol',
        description: 'Un acorde mayor son los dedos 1, 3 y 5 de la posición de cinco dedos: tónica, tercera y quinta.',
        intro: [
          {
            title: 'El acorde mayor',
            text: [
              'En la posición de cinco dedos, los dedos 1, 3 y 5 forman el acorde mayor: la tónica (la nota que le da nombre), su 3.ª y su 5.ª.',
              'Do mayor: Do–Mi–Sol. Tócalo con la derecha, las tres a la vez.',
            ],
            notes: [{ midis: [60, 64, 67], label: 'Do–Mi–Sol' }],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'chord',
        chords: ['C', 'F', 'G'],
        inversions: [0],
        range: [48, 84],
        length: 8,
      },
      {
        id: 't-l8',
        title: 'Acordes de Re, La y Mi',
        description: 'Los mismos dedos 1, 3 y 5; ahora la tercera es una tecla negra.',
        intro: [
          {
            title: 'Acordes con tecla negra',
            text: [
              'En Re, La y Mi mayor la 3.ª es una tecla negra: Re–Fa♯–La, La–Do♯–Mi, Mi–Sol♯–Si. La forma de la mano es la misma: dedos 1, 3 y 5.',
              'Toca Re mayor.',
            ],
            notes: [{ midis: [62, 66, 69], label: 'Re–Fa♯–La' }],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'chord',
        chords: ['D', 'A', 'E'],
        inversions: [0],
        range: [48, 84],
        length: 8,
      },
    ],
  },
  {
    id: 'acordes',
    requires: ['teoria', 'escalas', 'u2'],
    stage: 2,
    block: 'tecnica',
    title: 'Inversiones y cadencias',
    description:
      'Los acordes y sus inversiones, y la cadencia I–IV–V–I en Do, Sol, Re, Fa y La, como en el Complete Book of Scales, Chords, Arpeggios & Cadences de Alfred.',
    lessons: [
      {
        id: 'a-l1',
        title: 'Primera inversión',
        description: 'La nota de abajo sube una octava: Do–Mi–Sol pasa a Mi–Sol–Do. Son las mismas notas, el mismo acorde.',
        intro: [
          {
            title: 'Invertir un acorde',
            text: [
              'Un acorde se puede tocar con sus notas en otro orden. Do–Mi–Sol con la tónica abajo es el estado fundamental. Si subes el Do arriba, queda Mi–Sol–Do: la 1.ª inversión.',
              'Suena al mismo acorde, pero la mano se mueve menos al enlazar acordes. Toca Do–Mi–Sol y luego Mi–Sol–Do.',
            ],
            clef: 'treble',
            notes: [{ midis: [60, 64, 67], label: 'fundamental' }, { midis: [64, 67, 72], label: '1.ª inversión' }],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'chord',
        chords: ['C', 'F', 'G'],
        inversions: [1],
        range: [48, 84],
        length: 8,
      },
      {
        id: 'a-l2',
        title: 'Segunda inversión',
        description: 'Suben las dos notas de abajo: Do–Mi–Sol pasa a Sol–Do–Mi. Abajo queda la quinta.',
        intro: [
          {
            title: 'La segunda inversión',
            text: [
              'Si además subes el Mi, queda Sol–Do–Mi: la 2.ª inversión, con la 5.ª abajo.',
              'Toca la 2.ª inversión de Do.',
            ],
            clef: 'treble',
            notes: [{ midis: [67, 72, 76], label: '2.ª inversión' }],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'chord',
        chords: ['C', 'F', 'G'],
        inversions: [2],
        range: [48, 84],
        length: 8,
      },
      {
        id: 'a-l3',
        title: 'Los tres estados',
        description: 'Fundamental, 1.ª y 2.ª inversión en las cinco tonalidades de la etapa.',
        type: 'keys',
        mode: 'chord',
        chords: ['C', 'G', 'D', 'F', 'A'],
        inversions: [0, 1, 2],
        range: [48, 84],
        length: 12,
      },
      {
        id: 'a-l4',
        title: 'Cadencia en Do',
        description: 'I–IV–V–I con la derecha en posición cercana (los dedos se mueven lo mínimo) y la izquierda en la fundamental.',
        intro: [
          {
            title: 'La cadencia I–IV–V–I',
            text: [
              'Los acordes I, IV y V de una tonalidad (en Do: Do, Fa y Sol) acompañan la mayoría de las canciones. La cadencia los enlaza moviendo la mano lo mínimo, gracias a las inversiones.',
              'Derecha: Do–Mi–Sol, Do–Fa–La (2.ª inversión), Si–Re–Sol (1.ª inversión), Do–Mi–Sol. La izquierda toca la nota que da nombre a cada acorde: Do, Fa, Sol, Do. Toca la derecha.',
            ],
            clef: 'treble',
            notes: [{ midis: [60, 64, 67], label: 'I' }, { midis: [60, 65, 69], label: 'IV' }, { midis: [59, 62, 67], label: 'V' }, { midis: [60, 64, 67], label: 'I' }],
            play: true,
          },
        ],
        type: 'piece',
        pieces: ['cadencia-do'],
        bpm: null,
        prepare: true,
        length: 1,
      },
      {
        id: 'a-l5',
        title: 'Cadencias en Sol y Fa',
        description: 'El mismo dibujo de la mano, en las dos tonalidades vecinas de Do.',
        type: 'piece',
        pieces: ['cadencia-sol', 'cadencia-fa'],
        bpm: null,
        prepare: true,
        length: 2,
      },
      {
        id: 'a-l6',
        title: 'Cadencias en Re y La',
        description: 'Con la tercera del acorde en tecla negra.',
        type: 'piece',
        pieces: ['cadencia-re', 'cadencia-la'],
        bpm: null,
        prepare: true,
        length: 2,
      },
      {
        id: 'a-l7',
        title: 'Cinco cadencias con metrónomo',
        description: 'Las cinco seguidas, a 60 bpm. Prepara cada cambio de acorde antes de que llegue.',
        type: 'piece',
        pieces: ['cadencia-do', 'cadencia-sol', 'cadencia-re', 'cadencia-fa', 'cadencia-la'],
        bpm: 60,
        prepare: false,
        length: 5,
      },
    ],
  },
  {
    id: 'minuetos',
    // Ligaduras y semicorcheas (Ritmo 2), dinámica (Partituras), Sol menor y alteraciones (Armaduras).
    requires: ['manos', 'escalas', 'ritmo2', 'partituras', 'armaduras'],
    stage: 2,
    block: 'repertorio',
    title: 'Cuaderno de Ana Magdalena',
    description:
      'Los dos Minuetos en Sol (la meta de la etapa 2) y la Musette en Re del Cuaderno de Ana Magdalena Bach. Se aprenden por fragmentos, con cada mano por separado.',
    lessons: [
      ...pieceLessons('mg', 'minueto-sol', 'Minueto en Sol', [[1, 8], [9, 16], [17, 24], [25, 32]], [[1, 16], [17, 32]], 60),
      ...pieceLessons('mm', 'minueto-sol-menor', 'Minueto en Sol menor', [[1, 8], [9, 16], [17, 24], [25, 32]], [[1, 16], [17, 32]], 60, false, [
        {
          title: 'Sol menor',
          text: [
            'Dos bemoles en la armadura (Si♭ y Mi♭): Si♭ mayor o su relativa, Sol menor. Esta pieza empieza y acaba en Sol, y suena triste: Sol menor.',
            'En menor, la 7.ª nota suele subir un semitono para llevar a la tónica (la sensible): aquí verás Fa♯ escrito en la partitura. Recuerda: una alteración vale hasta la barra de compás, y el becuadro (♮) la anula.',
          ],
          notes: [
            { midis: [67], label: 'Sol' },
            { midis: [70], label: 'Si♭' },
            { midis: [74], label: 'Re' },
            { midis: [66], label: 'Fa♯' },
            { midis: [67], label: 'Sol' },
          ],
          play: true,
        },
      ]),
      ...pieceLessons('mu', 'musette-re', 'Musette en Re', [[1, 8], [9, 16], [17, 20]], [[1, 8], [9, 20]], 60, true),
    ],
  },
  // ===================== Etapa 3: Elemental =====================
  {
    id: 'escalas3',
    requires: ['escalas2'],
    stage: 3,
    block: 'tecnica',
    title: 'Si♭ y Mi♭ mayor',
    description:
      "Las escalas mayores con dos y tres bemoles, a dos octavas, con la digitación de Alfred's Complete Book of Scales. Con ellas ya tienes las mayores de hasta tres alteraciones, lo que pide el RCM en sus niveles 3 y 4.",
    lessons: [
      {
        id: 'e3-l4',
        title: 'Mi♭ y Si♭ mayor',
        description: 'Tres y dos bemoles. La derecha empieza con el 3 en Mi♭ y con el 4 en Si♭.',
        intro: [
          {
            title: 'Escalas con bemoles',
            text: [
              'Las escalas con bemoles (menos Fa mayor) empiezan en tecla negra. La regla de oro: el pulgar nunca toca una negra, va en las blancas. La izquierda usa casi siempre la misma digitación: 3-2-1, 4-3-2-1, 3.',
              'Mi♭ mayor (Si♭, Mi♭ y La♭), derecha: 3 en Mi♭, pulgar en Fa, 2-3-4 en Sol-La♭-Si♭, pulgar en Do, 2-3 en Re-Mi♭. Si♭ mayor (Si♭ y Mi♭), derecha: 4 en Si♭, pulgar en Do, 2-3 en Re-Mi♭, pulgar en Fa, 2-3-4 en Sol-La-Si♭.',
            ],
          },
        ],
        type: 'scale',
        scales: [
          { tonic: 'Eb', hand: 'right' },
          { tonic: 'Eb', hand: 'left' },
          { tonic: 'Bb', hand: 'right' },
          { tonic: 'Bb', hand: 'left' },
        ],
        octaves: 2,
        bpm: null,
        length: 4,
      },
      {
        id: 'e3-l8',
        title: 'Manos juntas: Mi♭ y Si♭',
        description: 'Dos octavas. En las escalas con bemoles, los pulgares de las dos manos coinciden en Do y Fa.',
        type: 'scale',
        scales: [
          { tonic: 'Eb', hand: 'both' },
          { tonic: 'Bb', hand: 'both' },
        ],
        octaves: 2,
        bpm: null,
        length: 2,
      },
      {
        id: 'e3-l9',
        title: 'Siete mayores con metrónomo',
        description: 'Manos juntas, a dos octavas, a 60 bpm: las mayores de hasta tres sostenidos o tres bemoles.',
        type: 'scale',
        scales: (['C', 'G', 'D', 'A', 'F', 'Bb', 'Eb'] as const).map((tonic) => ({
          tonic,
          hand: 'both' as const,
        })),
        octaves: 2,
        bpm: 60,
        length: 7,
      },
    ],
  },
  {
    id: 'menores',
    requires: ['escalas3', 'armaduras'],
    stage: 3,
    block: 'tecnica',
    title: 'Menores armónicas',
    description: 'La escala menor con la sensible: el 7.º grado subido. Siete tonalidades menores, de hasta tres alteraciones, a dos octavas.',
    lessons: [
      {
        id: 'mh-l1',
        title: 'La, Mi y Re menor armónica',
        description: 'Cada mano. La digitación es la de Do mayor; solo cambia la 7.ª nota.',
        intro: [
          {
            title: 'La menor armónica',
            text: [
              'La menor natural usa las teclas blancas de La a La. La armónica sube un semitono la 7.ª nota: Sol♯ en lugar de Sol. Así la escala tiene una «sensible» que tira hacia la tónica, como en la mayor.',
              'Ese ♯ no está en la armadura: se escribe delante de la nota cada vez. Entre Fa y Sol♯ hay un salto de tono y medio, que le da su sabor oriental. Toca Fa, Sol♯ y La.',
            ],
            notes: [
              { midis: [77], label: 'Fa' },
              { midis: [80], label: 'Sol♯' },
              { midis: [81], label: 'La' },
            ],
            play: true,
          },
        ],
        type: 'scale',
        scales: [
          { tonic: 'A', hand: 'right', minor: 'harmonic' },
          { tonic: 'A', hand: 'left', minor: 'harmonic' },
          { tonic: 'E', hand: 'right', minor: 'harmonic' },
          { tonic: 'E', hand: 'left', minor: 'harmonic' },
          { tonic: 'D', hand: 'right', minor: 'harmonic' },
          { tonic: 'D', hand: 'left', minor: 'harmonic' },
        ],
        octaves: 2,
        bpm: null,
        length: 6,
      },
      {
        id: 'mh-l2',
        title: 'Sol y Do menor armónica',
        description: 'Las relativas de Si♭ y Mi♭ mayor. La sensible es Fa♯ y Si♮.',
        intro: [
          {
            title: 'La sensible puede ser un becuadro',
            text: [
              'En Do menor la armadura tiene tres bemoles (Si♭, Mi♭, La♭). Para subir la 7.ª nota, el Si♭ pasa a Si natural: se escribe con un becuadro (♮).',
              'Subir la sensible no siempre es poner un ♯: es subir un semitono la nota que diga la armadura.',
            ],
          },
        ],
        type: 'scale',
        scales: [
          { tonic: 'G', hand: 'right', minor: 'harmonic' },
          { tonic: 'G', hand: 'left', minor: 'harmonic' },
          { tonic: 'C', hand: 'right', minor: 'harmonic' },
          { tonic: 'C', hand: 'left', minor: 'harmonic' },
        ],
        octaves: 2,
        bpm: null,
        length: 4,
      },
      {
        id: 'mh-l3',
        title: 'Si y Fa♯ menor armónica',
        description: 'Las relativas de Re y La mayor. La sensible es La♯ y Mi♯.',
        intro: [
          {
            title: 'Menores que empiezan en tecla negra',
            text: [
              'Fa♯ menor empieza en tecla negra: la derecha empieza con el 3, y el pulgar sigue yendo solo a las blancas. Su sensible es Mi♯, que suena como Fa: se llama Mi porque es el 7.º grado.',
            ],
          },
        ],
        type: 'scale',
        scales: [
          { tonic: 'B', hand: 'right', minor: 'harmonic' },
          { tonic: 'B', hand: 'left', minor: 'harmonic' },
          { tonic: 'F#', hand: 'right', minor: 'harmonic' },
          { tonic: 'F#', hand: 'left', minor: 'harmonic' },
        ],
        octaves: 2,
        bpm: null,
        length: 4,
      },
      {
        id: 'mh-l4',
        title: 'Manos juntas: La, Mi, Re, Sol y Do menor',
        description: 'Dos octavas, a tu ritmo.',
        type: 'scale',
        scales: (['A', 'E', 'D', 'G', 'C'] as const).map((tonic) => ({
          tonic,
          hand: 'both' as const,
          minor: 'harmonic' as const,
        })),
        octaves: 2,
        bpm: null,
        length: 5,
      },
      {
        id: 'mh-l5',
        title: 'Manos juntas: Si y Fa♯ menor',
        description: 'Dos octavas, a tu ritmo.',
        type: 'scale',
        scales: (['B', 'F#'] as const).map((tonic) => ({
          tonic,
          hand: 'both' as const,
          minor: 'harmonic' as const,
        })),
        octaves: 2,
        bpm: null,
        length: 2,
      },
      {
        id: 'mh-l7',
        title: 'Siete menores con metrónomo',
        description: 'Manos juntas, a dos octavas, a 60 bpm: las menores de hasta tres sostenidos o tres bemoles.',
        type: 'scale',
        scales: (['A', 'E', 'B', 'F#', 'D', 'G', 'C'] as const).map((tonic) => ({
          tonic,
          hand: 'both' as const,
          minor: 'harmonic' as const,
        })),
        octaves: 2,
        bpm: 60,
        length: 7,
      },
    ],
  },
  {
    id: 'escalas4',
    requires: ['escalas3'],
    stage: 4,
    block: 'tecnica',
    title: 'Todas las escalas mayores',
    description:
      "Las cinco mayores que faltan (Mi, Si, Fa♯, Re♭ y La♭) a dos octavas, con la digitación de Alfred's Complete Book of Scales, y las doce con metrónomo.",
    lessons: [
      {
        id: 'e3-l1',
        title: 'Mi y Si mayor',
        description: 'Cada mano por separado, a dos octavas. En Si mayor la izquierda empieza con el 4.',
        intro: [
          {
            title: 'Las doce escalas mayores',
            text: [
              'Ya conoces la forma de la escala mayor: tono, tono, semitono, tono, tono, tono, semitono. Empezando en cualquiera de las doce teclas, esa forma da una escala mayor; la armadura dice qué teclas negras usa.',
              'Mi mayor tiene cuatro sostenidos (Fa♯, Do♯, Sol♯, Re♯) y la digitación de Do. Si mayor tiene cinco; la derecha también es como Do, pero la izquierda empieza con el 4: 4-3-2-1, 4-3-2-1.',
            ],
          },
        ],
        type: 'scale',
        scales: [
          { tonic: 'E', hand: 'right' },
          { tonic: 'E', hand: 'left' },
          { tonic: 'B', hand: 'right' },
          { tonic: 'B', hand: 'left' },
        ],
        octaves: 2,
        bpm: null,
        length: 4,
      },
      {
        id: 'e3-l2',
        title: 'Fa♯ mayor',
        description: 'Seis sostenidos: casi todo en teclas negras. El pulgar solo en las dos blancas, Mi♯ y Si.',
        intro: [
          {
            title: 'Escalas con teclas negras',
            text: [
              'La regla de oro de las escalas que empiezan en tecla negra: el pulgar nunca toca una negra. Va en las blancas, y los dedos largos (2, 3 y 4) en los grupos de negras.',
              'Fa♯ mayor solo tiene dos blancas: Si y Mi♯ (que suena como Fa). Derecha: 2-3-4 en Fa♯-Sol♯-La♯, pulgar en Si, 2-3 en Do♯-Re♯, pulgar en Mi♯. Toca el principio con la derecha.',
            ],
            notes: [
              { midis: [66], label: '2' },
              { midis: [68], label: '3' },
              { midis: [70], label: '4' },
              { midis: [71], label: '1 (Si)' },
            ],
            play: true,
          },
        ],
        type: 'scale',
        scales: [
          { tonic: 'F#', hand: 'right' },
          { tonic: 'F#', hand: 'left' },
        ],
        octaves: 2,
        bpm: null,
        length: 4,
      },
      {
        id: 'e3-l3',
        title: 'Re♭ y La♭ mayor',
        description: 'Cinco y cuatro bemoles. El pulgar, siempre en las blancas: Fa y Do.',
        intro: [
          {
            title: 'Escalas con bemoles',
            text: [
              'Las escalas con bemoles empiezan en tecla negra (menos Fa mayor). La izquierda usa casi siempre la misma digitación: 3-2-1, 4-3-2-1, 3.',
              'Re♭ mayor, derecha: 2-3 en Re♭-Mi♭, pulgar en Fa, 2-3-4 en Sol♭-La♭-Si♭, pulgar en Do. La♭ mayor, derecha: 3-4, pulgar en Do, 2-3, pulgar en Fa, 2-3. Busca siempre dónde cae el pulgar: en las blancas.',
            ],
          },
        ],
        type: 'scale',
        scales: [
          { tonic: 'Db', hand: 'right' },
          { tonic: 'Db', hand: 'left' },
          { tonic: 'Ab', hand: 'right' },
          { tonic: 'Ab', hand: 'left' },
        ],
        octaves: 2,
        bpm: null,
        length: 4,
      },
      {
        id: 'e3-l5',
        title: 'Manos juntas: Mi, Si y Fa♯',
        description: 'Dos octavas. Cada mano pasa el pulgar en su sitio: despacio.',
        type: 'scale',
        scales: [
          { tonic: 'E', hand: 'both' },
          { tonic: 'B', hand: 'both' },
          { tonic: 'F#', hand: 'both' },
        ],
        octaves: 2,
        bpm: null,
        length: 3,
      },
      {
        id: 'e3-l6',
        title: 'Manos juntas: Re♭ y La♭',
        description: 'Dos octavas. En las escalas con bemoles, los pulgares de las dos manos coinciden en Do y Fa.',
        type: 'scale',
        scales: [
          { tonic: 'Db', hand: 'both' },
          { tonic: 'Ab', hand: 'both' },
        ],
        octaves: 2,
        bpm: null,
        length: 2,
      },
      {
        id: 'e3-l7',
        title: 'Las doce mayores con metrónomo',
        description: 'Manos juntas, a dos octavas, a 60 bpm: el círculo completo de las escalas mayores.',
        type: 'scale',
        scales: (['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'] as const).map((tonic) => ({
          tonic,
          hand: 'both' as const,
        })),
        octaves: 2,
        bpm: 60,
        length: 12,
      },
    ],
  },
  {
    id: 'menores4',
    requires: ['menores', 'escalas4'],
    stage: 4,
    block: 'tecnica',
    title: 'Más menores armónicas',
    description: 'Fa, Do♯ y Sol♯ menor armónica, las relativas de La♭, Mi y Si mayor, y las diez con metrónomo.',
    lessons: [
      {
        id: 'mh-l8',
        title: 'Fa, Do♯ y Sol♯ menor armónica',
        description: 'Cada mano. En Sol♯ menor aparece un doble sostenido: Fa𝄪.',
        intro: [
          {
            title: 'El doble sostenido',
            text: [
              'Fa menor tiene cuatro bemoles; su sensible es Mi♮, con becuadro, como el Si♮ de Do menor.',
              'Sol♯ menor ya tiene Fa♯ en la armadura. Para subir la sensible otro semitono se usa el doble sostenido (𝄪): Fa𝄪 suena como Sol natural, pero se llama Fa porque es el 7.º grado. Do♯ y Sol♯ menor empiezan en tecla negra: la derecha empieza con el 3.',
            ],
          },
        ],
        type: 'scale',
        scales: [
          { tonic: 'F', hand: 'right', minor: 'harmonic' },
          { tonic: 'F', hand: 'left', minor: 'harmonic' },
          { tonic: 'C#', hand: 'right', minor: 'harmonic' },
          { tonic: 'C#', hand: 'left', minor: 'harmonic' },
          { tonic: 'G#', hand: 'right', minor: 'harmonic' },
          { tonic: 'G#', hand: 'left', minor: 'harmonic' },
        ],
        octaves: 2,
        bpm: null,
        length: 6,
      },
      {
        id: 'mh-l9',
        title: 'Manos juntas: Fa, Do♯ y Sol♯ menor',
        description: 'Dos octavas, a tu ritmo.',
        type: 'scale',
        scales: (['F', 'C#', 'G#'] as const).map((tonic) => ({
          tonic,
          hand: 'both' as const,
          minor: 'harmonic' as const,
        })),
        octaves: 2,
        bpm: null,
        length: 3,
      },
      {
        id: 'mh-l6',
        title: 'Diez menores con metrónomo',
        description: 'Manos juntas, a dos octavas, a 60 bpm.',
        type: 'scale',
        scales: (['A', 'E', 'B', 'F#', 'C#', 'G#', 'D', 'G', 'C', 'F'] as const).map((tonic) => ({
          tonic,
          hand: 'both' as const,
          minor: 'harmonic' as const,
        })),
        octaves: 2,
        bpm: 60,
        length: 10,
      },
    ],
  },
  {
    id: 'arpegios',
    requires: ['escalas2', 'acordes'],
    stage: 3,
    block: 'tecnica',
    title: 'Arpegios',
    description: 'El acorde tocado nota a nota, a dos octavas. Mayores y menores sobre las teclas blancas, como en Faber y Alfred.',
    lessons: [
      {
        id: 'ar-l1',
        title: 'Do, Sol y Fa mayor',
        description: 'Cada mano. Derecha 1-2-3, 1-2-3-5; izquierda 5-4-2-1, 4-2-1.',
        intro: [
          {
            title: 'Qué es un arpegio',
            text: [
              'Un arpegio es un acorde tocado nota a nota: tónica, tercera y quinta, y otra vez desde la tónica una octava más arriba.',
              'Las notas están separadas, así que el pulgar pasa más lejos que en la escala. Mano derecha en Do: 1-2-3 (Do, Mi, Sol), el pulgar pasa a Do, 2-3 (Mi, Sol) y el 5 en el Do de arriba. Toca la primera octava.',
            ],
            clef: 'treble',
            notes: [
              { midis: [60], label: '1' },
              { midis: [64], label: '2' },
              { midis: [67], label: '3' },
              { midis: [72], label: '1 (pasa)' },
            ],
            play: true,
          },
          {
            title: 'Muñeca suelta',
            text: [
              'El paso del pulgar en el arpegio se ayuda con el brazo: la mano se desplaza de lado, sin girar la muñeca ni levantar el codo.',
              'Mano izquierda subiendo: 5-4-2-1, el 4 cruza por encima del pulgar, 2-1. Despacio y regular: todas las notas igual de largas.',
            ],
          },
        ],
        type: 'scale',
        arpeggio: true,
        scales: [
          { tonic: 'C', hand: 'right' },
          { tonic: 'C', hand: 'left' },
          { tonic: 'G', hand: 'right' },
          { tonic: 'G', hand: 'left' },
          { tonic: 'F', hand: 'right' },
          { tonic: 'F', hand: 'left' },
        ],
        octaves: 2,
        bpm: null,
        length: 6,
      },
      {
        id: 'ar-l2',
        title: 'Re, La y Mi mayor',
        description: 'La tercera es tecla negra: la izquierda usa el 3 en lugar del 4 (5-3-2-1).',
        intro: [
          {
            title: 'Tercera en tecla negra',
            text: [
              'En Re, La y Mi mayor la tercera (Fa♯, Do♯, Sol♯) es tecla negra. La izquierda la toca con el 3, que es más largo y llega mejor: 5-3-2-1, 3-2-1.',
              'La derecha no cambia: 1-2-3, 1-2-3-5.',
            ],
          },
        ],
        type: 'scale',
        arpeggio: true,
        scales: [
          { tonic: 'D', hand: 'right' },
          { tonic: 'D', hand: 'left' },
          { tonic: 'A', hand: 'right' },
          { tonic: 'A', hand: 'left' },
          { tonic: 'E', hand: 'right' },
          { tonic: 'E', hand: 'left' },
        ],
        octaves: 2,
        bpm: null,
        length: 6,
      },
      {
        id: 'ar-l3',
        title: 'La, Mi y Re menor',
        description: 'Las tres notas son blancas: izquierda 5-4-2-1.',
        type: 'scale',
        arpeggio: true,
        scales: [
          { tonic: 'A', hand: 'right', minor: true },
          { tonic: 'A', hand: 'left', minor: true },
          { tonic: 'E', hand: 'right', minor: true },
          { tonic: 'E', hand: 'left', minor: true },
          { tonic: 'D', hand: 'right', minor: true },
          { tonic: 'D', hand: 'left', minor: true },
        ],
        octaves: 2,
        bpm: null,
        length: 6,
      },
      {
        id: 'ar-l4',
        title: 'Do, Sol y Fa menor',
        description: 'Tercera en tecla negra (Mi♭, Si♭, La♭): izquierda 5-3-2-1.',
        type: 'scale',
        arpeggio: true,
        scales: [
          { tonic: 'C', hand: 'right', minor: true },
          { tonic: 'C', hand: 'left', minor: true },
          { tonic: 'G', hand: 'right', minor: true },
          { tonic: 'G', hand: 'left', minor: true },
          { tonic: 'F', hand: 'right', minor: true },
          { tonic: 'F', hand: 'left', minor: true },
        ],
        octaves: 2,
        bpm: null,
        length: 6,
      },
      {
        id: 'ar-l5',
        title: 'Manos juntas: arpegios mayores',
        description: 'Do, Sol, Fa, Re, La y Mi mayor, a dos octavas.',
        type: 'scale',
        arpeggio: true,
        scales: (['C', 'G', 'F', 'D', 'A', 'E'] as const).map((tonic) => ({ tonic, hand: 'both' as const })),
        octaves: 2,
        bpm: null,
        length: 6,
      },
      {
        id: 'ar-l6',
        title: 'Manos juntas: arpegios menores',
        description: 'La, Mi, Re, Do, Sol y Fa menor, a dos octavas.',
        type: 'scale',
        arpeggio: true,
        scales: (['A', 'E', 'D', 'C', 'G', 'F'] as const).map((tonic) => ({ tonic, hand: 'both' as const, minor: true })),
        octaves: 2,
        bpm: null,
        length: 6,
      },
    ],
  },
  {
    id: 'hanon',
    requires: ['escalas2', 'ritmo2'],
    stage: 3,
    block: 'tecnica',
    optional: true,
    title: 'Hanon 1–10',
    description:
      'Opcional. El pianista virtuoso de Hanon, solo los ejercicios 1–10: lentos y relajados, cinco minutos como máximo al día. Es un calentamiento clásico, pero ni el RCM ni los cursos de piano funcional lo exigen.',
    lessons: [
      {
        id: 'hn-l1',
        title: 'Hanon n.º 1',
        description: 'Primero cada mano y luego juntas. Lento, con los dedos curvados y la mano quieta.',
        intro: [
          {
            title: 'Qué es Hanon',
            text: [
              'Charles-Louis Hanon publicó en 1873 sesenta ejercicios para dar fuerza e independencia a los dedos. Cada uno es una figura de ocho notas que sube nota a nota por el teclado y luego baja.',
              'Se aprende el primer compás de cada mitad (subida y bajada) y el resto es la misma figura empezando una nota más arriba o más abajo. Por eso la digitación solo está escrita al principio: se repite igual.',
            ],
          },
          {
            title: 'Cómo practicarlo',
            text: [
              'Como dice el plan: lento y relajado, cinco minutos como máximo. Más rápido o más tiempo no ayuda; tensar la mano, sí hace daño.',
              'Las manos van a una octava de distancia: la derecha empieza en el Do de debajo del central y la izquierda una octava más abajo. Por eso al principio verás la derecha en clave de Fa. Toca la primera figura de la derecha: 1-2-3-4-5-4-3-2.',
            ],
            clef: 'bass',
            notes: [
              { midis: [48], label: '1' },
              { midis: [52], label: '2' },
              { midis: [53], label: '3' },
              { midis: [55], label: '4' },
              { midis: [57], label: '5' },
              { midis: [55], label: '4' },
              { midis: [53], label: '3' },
              { midis: [52], label: '2' },
            ],
            play: true,
          },
        ],
        type: 'piece',
        pieces: ['hanon-1:right', 'hanon-1:left', 'hanon-1'],
        bpm: null,
        prepare: false,
        length: 3,
      },
      {
        id: 'hn-l2',
        title: 'Hanon n.º 2',
        description: 'Cada mano y luego juntas. El 5 se estira a la sexta sin mover la muñeca.',
        type: 'piece',
        pieces: ['hanon-2:right', 'hanon-2:left', 'hanon-2'],
        bpm: null,
        prepare: false,
        length: 3,
      },
      ...[3, 4, 5, 6, 7, 8, 9, 10].map(
        (n): PieceLesson => ({
          id: `hn-l${n}`,
          title: `Hanon n.º ${n}`,
          description:
            n === 6
              ? 'Las dos manos juntas. Los dedos 1 y 5 se alternan con los demás: la mano no se mueve.'
              : n === 5
                ? 'Las dos manos juntas. Saltos de sexta entre el 1 y el 5, con la mano abierta y relajada.'
                : 'Las dos manos juntas, lento y regular. Mira la digitación del primer compás de cada mitad.',
          type: 'piece',
          pieces: [`hanon-${n}`],
          bpm: null,
          prepare: false,
          length: 1,
        }),
      ),
      {
        id: 'hn-tempo',
        title: 'Hanon 1–3 con metrónomo',
        description: 'Manos juntas a ♩ = 60, el tempo con que Hanon propone empezar. Si se tensa la mano, vuelve a tu ritmo.',
        type: 'piece',
        pieces: ['hanon-1', 'hanon-2', 'hanon-3'],
        bpm: 60,
        prepare: false,
        length: 3,
      },
    ],
  },
  {
    id: 'pedal',
    requires: ['acordes'],
    stage: 3,
    block: 'tecnica',
    title: 'El pedal de resonancia',
    description:
      'El pedal de la derecha mantiene el sonido. Se aprende el pedal sincopado: tocar, y después levantar y volver a pisar.',
    lessons: [
      {
        id: 'pd-l1',
        title: 'Pisar y levantar',
        description: 'Una nota por compás. En cada nota nueva: toca, levanta el pedal y vuelve a pisarlo.',
        intro: [
          {
            title: 'Qué hace el pedal',
            text: [
              'El pedal de la derecha (de resonancia) levanta los apagadores de todas las cuerdas: lo que tocas sigue sonando aunque sueltes las teclas. Sirve para unir sonidos que la mano no puede unir.',
              'Pero si no lo cambias, todo se mezcla. El truco es cambiarlo en el momento justo.',
            ],
          },
          {
            title: 'Cómo poner el pie',
            text: [
              'El talón en el suelo, delante del pedal; la parte delantera del pie sobre el pedal. El talón no se levanta nunca: el pie sube y baja como una bisagra.',
              'Pisa hasta el fondo y levanta del todo, sin golpear. En el Casio, el pedal va enchufado al piano y la app lo recibe por el cable USB.',
            ],
          },
          {
            title: 'El pedal sincopado',
            text: [
              'Primero tocas la nota y pisas el pedal. Al tocar la nota siguiente, el pedal sube y vuelve a bajar justo DESPUÉS de tocarla, mientras la sujetas.',
              'Parece al revés, pero así el sonido nuevo no se mezcla con el anterior y no hay silencio entre los dos. Bajo el pentagrama se escribe «Ped.» con una línea; cada muesca (/\\) es un cambio. Sin pedal, usa la barra espaciadora.',
            ],
          },
        ],
        type: 'pedal',
        pieces: ['pedal-notas'],
        length: 2,
      },
      {
        id: 'pd-l2',
        title: 'Pedal con los bajos',
        description: 'Con la izquierda: Do, Fa, Sol, Do. Cambia el pedal en cada nota.',
        type: 'pedal',
        pieces: ['pedal-bajos'],
        length: 2,
      },
      {
        id: 'pd-l3',
        title: 'Cadencia con pedal',
        description: 'I–IV–V–I en Do con las dos manos. El pedal une los acordes sin mezclarlos.',
        intro: [
          {
            title: 'Acordes enlazados',
            text: [
              'Con el pedal, la mano puede soltar un acorde y moverse al siguiente sin que se oiga un corte: el pedal sostiene el sonido mientras tanto.',
              'Toca el acorde nuevo (las dos manos), y después sube y baja el pedal. Escucha: no debe haber silencio ni mezcla.',
            ],
          },
        ],
        type: 'pedal',
        pieces: ['cadencia-do'],
        length: 2,
      },
      {
        id: 'pd-l4',
        title: 'Cadencias en Sol y Fa con pedal',
        description: 'Las mismas cadencias que ya conoces, ahora con el pedal sincopado.',
        type: 'pedal',
        pieces: ['cadencia-sol', 'cadencia-fa'],
        length: 2,
      },
    ],
  },
  {
    id: 'burgmuller',
    requires: ['minuetos', 'terminos3'],
    stage: 3,
    block: 'repertorio',
    title: 'Burgmüller Op. 100',
    description:
      'Los 25 estudios fáciles y progresivos de Burgmüller: técnica disfrazada de música. Del n.º 1 al 6: legato, semicorcheas, 6/8, terceras y escalas.',
    lessons: [
      ...pieceLessons('bg1', 'candeur', 'La candeur', [[1, 8], [9, 16], [17, 22]], [[1, 8], [9, 22]], 72, true, [
        {
          title: 'Burgmüller, Op. 100',
          text: [
            'Friedrich Burgmüller escribió en 1851 veinticinco estudios para alumnos: cada uno trabaja una dificultad, pero suena como una pieza con nombre propio. Son la joya de esta etapa.',
            'Se aprenden como los minuetos: de 4 en 4 compases, cada mano y luego juntas. Las repeticiones no se tocan: cuando hay casillas de 1.ª y 2.ª vez, se toca la 2.ª.',
          ],
        },
        {
          title: 'La candeur (La franqueza)',
          text: [
            'La derecha canta corcheas ligadas, en grupos de cuatro; la izquierda acompaña con acordes largos. El reto es que la melodía suene unida (legato) y más fuerte que los acordes.',
            'Toca el primer grupo con la derecha: Sol con el 5, Mi con el 3, luego Re y Do.',
          ],
          clef: 'treble',
          notes: [
            { midis: [79], label: '5' },
            { midis: [76], label: '3' },
            { midis: [74], label: '2' },
            { midis: [72], label: '1' },
          ],
          play: true,
        },
      ]),
      ...pieceLessons('bg2', 'arabesque', "L'arabesque", [[1, 11], [12, 19], [20, 27], [28, 31]], [[1, 11], [12, 31]], 60, true, [
        {
          title: 'Semicorcheas',
          text: [
            'La semicorchea dura la mitad de una corchea: cuatro en cada pulso de negra. Se cuentan «1-y-y-y» o, mejor, sin contar: como un pequeño remolino de notas.',
            'En L\'arabesque cada grupo de cuatro semicorcheas termina en una corchea corta. Llévalas lento y parejas: la velocidad llega sola.',
          ],
          rhythm: { pattern: '16 16 16 16 8 8r', meter: 2, counts: ['1', 'y', 'y', 'y', '2', ''] },
        },
        {
          title: 'Staccato y La menor',
          text: [
            'Un punto encima o debajo de la nota (staccato) significa tocarla corta, soltando la tecla enseguida. Aquí las corcheas detrás de cada remolino y los acordes de la izquierda van picados: ligeros, como de puntillas.',
            'La pieza está en La menor (sin armadura): fíjate en el Sol♯, la sensible, en la segunda parte.',
          ],
        },
      ]),
      ...pieceLessons('bg3', 'pastorale', 'La pastorale', [[1, 6], [7, 10], [11, 18], [19, 25], [26, 29]], [[1, 10], [11, 29]], null, true, [
        {
          title: 'El compás de 6/8',
          text: [
            'En 6/8 caben seis corcheas por compás, agrupadas de tres en tres: se sienten dos pulsos, cada uno de tres corcheas. Cuenta «1-2-3, 4-5-6», marcando el 1 y el 4.',
            'La negra con puntillo dura tres corcheas: un pulso entero. Es el ritmo balanceado de las canciones de pastores, de ahí el nombre. Los silencios también llevan puntillo: el de negra con puntillo dura un pulso, y el de blanca con puntillo, el compás entero.',
          ],
          rhythm: { pattern: '8 8 8 8 8 8 qd qd', meter: 3, counts: ['1', '2', '3', '4', '5', '6', '1 (2 3)', '4 (5 6)'], time: '6/8' },
        },
        {
          title: 'La pastorale',
          text: [
            'Sol mayor: un Fa♯ en la armadura. La izquierda repite acordes suaves, como un fondo; la derecha canta. Burgmüller pide «dolce cantabile»: dulce y cantando.',
            'Las notas pequeñas de adorno del original no se tocan aquí: primero, la música; los adornos vendrán después.',
          ],
        },
      ]),
      ...pieceLessons('bg4', 'petite-reunion', 'Petite réunion', [[1, 6], [7, 14], [15, 22], [23, 30]], [[1, 14], [15, 30]], 66, true, [
        {
          title: 'Terceras',
          text: [
            'Petite réunion («pequeña reunión») está hecha de terceras: dos notas a la vez, separadas por una tecla blanca. Las dos tienen que sonar juntas, exactamente a la vez, y con la misma fuerza.',
            'Al bajar, los dedos van 3-5, 2-4, 1-3 y la mano salta para volver a empezar con 3-5. Pruébalo con las cuatro primeras terceras del compás 2.',
          ],
          clef: 'treble',
          notes: [
            { midis: [74, 77], label: '3-5' },
            { midis: [72, 76], label: '2-4' },
            { midis: [71, 74], label: '1-3' },
            { midis: [69, 72], label: '3-5' },
          ],
          play: true,
        },
        {
          title: 'La izquierda cambia de clave',
          text: [
            'En los compases 19 y 20 la izquierda sube al agudo y su pentagrama pasa a clave de Sol: lo indica una clave pequeña al principio del compás. Lee esas notas como las de la derecha.',
            'En el compás 21 vuelve la clave de Fa. Cuando cambie la clave, mira siempre cuál manda antes de leer.',
          ],
        },
      ]),
      ...pieceLessons('bg5', 'progres', 'Le progrès', [[1, 4], [5, 8], [9, 12], [13, 16], [17, 24]], [[1, 8], [9, 24]], 60, false, [
        {
          title: 'Escalas con las dos manos',
          text: [
            'Le progrès («el progreso») empieza con escalas de Do mayor en semicorcheas, las dos manos a la vez. Es lo que llevas practicando en las escalas: el pulgar pasa por debajo sin que se note.',
            'La derecha empieza en Mi con el 1: Mi-Fa-Sol, el pulgar pasa a La, y sigue Si-Do-Re-Mi.',
          ],
          clef: 'treble',
          notes: [
            { midis: [64], label: '1' },
            { midis: [65], label: '2' },
            { midis: [67], label: '3' },
            { midis: [69], label: '1' },
            { midis: [71], label: '2' },
            { midis: [72], label: '3' },
            { midis: [74], label: '4' },
            { midis: [76], label: '5' },
          ],
          play: true,
        },
        {
          title: 'D.C. al Fine',
          text: [
            'Al final de la pieza pone «D.C. al Fine» (da capo al fine): se vuelve al principio y se termina donde pone Fine, en el compás 8.',
            'Aquí la vuelta está escrita: los compases 17 a 24 son los 1 a 8 otra vez. Así ves cómo queda la forma: A (1–8), B (9–16), A (17–24).',
          ],
        },
      ]),
    ],
  },
  {
    id: 'burgmuller2',
    requires: ['burgmuller'],
    stage: 3,
    block: 'repertorio',
    title: 'Burgmüller Op. 100 (2)',
    description:
      'Cinco estudios más, del n.º 5 al 11: el signo de octava, los acentos y picados, las fusas, el calderón y las notas de adorno. Con ellos son diez: la meta de la etapa.',
    lessons: [
      {
        id: 'bg-t',
        title: 'Términos de estos estudios',
        description: 'Vivace, grazioso y leggiero: las palabras que Burgmüller escribe en estas piezas.',
        type: 'term',
        terms: ['vivace', 'grazioso', 'leggiero', 'allegretto', 'moderato', 'dc-fine'],
        length: 6,
      },
      ...pieceLessons('bg6', 'innocence', "L'innocence", [[1, 4], [5, 8], [9, 12], [13, 16]], [[1, 8], [9, 16]], 60, true, [
        {
          title: "L'innocence (La inocencia)",
          text: [
            'Fa mayor (un Si♭) y 3/4. La derecha baja en semicorcheas, de cuatro en cuatro, siempre con el mismo dibujo; la izquierda sostiene acordes. Burgmüller pide «grazioso»: con gracia, sin prisa.',
            'Cada grupo empieza con el 4 y baja 4-3-2-1. Pruébalo con el primero: La, Sol, Fa, Mi.',
          ],
          clef: 'treble',
          notes: [
            { midis: [81], label: '4' },
            { midis: [79], label: '3' },
            { midis: [77], label: '2' },
            { midis: [76], label: '1' },
          ],
          play: true,
        },
        {
          title: 'Acentos',
          text: [
            'El signo > encima o debajo de una nota es un acento: esa nota, más fuerte que las de alrededor. En el compás 7, las notas acentuadas (La♭, La y Mi) cantan por encima de las que las siguen.',
            'No es un golpe: deja caer un poco más de peso en esa nota y suelta la siguiente.',
          ],
        },
        {
          title: 'El signo de octava (8va)',
          text: [
            'En los compases 11 a 13 aparece «8va» con un corchete encima: las notas que cubre se tocan una octava más agudas de lo que están escritas. Se usa para no llenar el pentagrama de líneas adicionales.',
            'Donde termina el corchete se vuelve a tocar lo escrito. Escucha el Do escrito y el que suena con 8va: la misma nota, ocho teclas blancas más arriba.',
          ],
          notes: [
            { midis: [72], label: 'escrito' },
            { midis: [84], label: 'con 8va' },
          ],
          play: true,
        },
      ]),
      {
        id: 'bg7-r',
        title: 'Fusas',
        description: 'Ocho en un pulso: la mitad de una semicorchea.',
        intro: [
          {
            title: 'Fusas',
            text: [
              'La fusa dura la mitad de una semicorchea: ocho en cada pulso de negra. Lleva tres barras.',
              'En La gracieuse van de cuatro en cuatro detrás de una corchea: corchea y cuatro fusas llenan un pulso. Cuenta el pulso y deja que las fusas quepan en la segunda mitad, ligeras.',
            ],
            rhythm: { pattern: '16 16 16 16 8 32 32 32 32', meter: 2, counts: ['1', 'y', 'y', 'y', '2', '', '', '', ''] },
          },
        ],
        type: 'rhythm',
        patterns: ['8 32 32 32 32 q', 'q 8 32 32 32 32', '8 32 32 32 32 8 32 32 32 32', '16 16 16 16 8 32 32 32 32', '8 32 32 32 32 8 8'],
        meter: 2,
        bpm: 50,
        length: 6,
      },
      ...pieceLessons('bg7', 'gracieuse', 'La gracieuse', [[1, 4], [5, 8], [9, 12], [13, 16], [17, 24]], [[1, 8], [9, 24]], 50, true, [
        {
          title: 'El grupeto escrito',
          text: [
            'Las cuatro fusas rodean la nota: Do, Re, Do, Si, Do. Es un adorno llamado grupeto; aquí Burgmüller lo escribe nota a nota. Tócalo ligero, como un giro de la mano, y llega a tiempo a la nota siguiente.',
            'Dedos: 3 en la corchea, y las fusas 4-3-2-1. Pruébalo.',
          ],
          clef: 'treble',
          notes: [
            { midis: [72], label: '3' },
            { midis: [74], label: '4' },
            { midis: [72], label: '3' },
            { midis: [71], label: '2' },
            { midis: [72], label: '1' },
          ],
          play: true,
        },
        {
          title: 'La gracieuse (La graciosa)',
          text: [
            'Fa mayor. La izquierda pide «molto legato e leggiero»: muy ligada y ligera. En el compás 8 vuelve el 8va. La segunda parte cambia: acordes en la derecha y el grupeto pasa a la izquierda.',
            'Al final pone «D.C. al Fine»: los compases 17 a 24 son los 1 a 8 otra vez, como en Le progrès.',
          ],
        },
      ]),
      ...pieceLessons('bg8', 'la-chasse', 'La chasse', [[1, 5], [6, 13], [14, 21], [22, 29], [30, 37], [38, 45], [46, 57]], [[1, 29], [30, 57]], null, true, [
        {
          title: 'La chasse (La caza)',
          text: [
            'Allegro vivace en 6/8: galope de caballos y trompas de caza. La izquierda imita las trompas; la derecha salta entre el Sol agudo y el Sol grave.',
            'Empieza con anacrusa: una corchea de la izquierda antes del primer compás entero.',
          ],
        },
        {
          title: 'Punto y raya',
          text: [
            'Casi todas las notas llevan punto: staccato, cortas. Los Sol agudos llevan además una raya (tenuto): apoyados, con un poco más de peso, aunque cortos.',
            'La raya sola, sin punto, es el tenuto: la nota se sostiene todo lo que vale, bien apoyada. El acento (>) que ya conoces aparece en algunos acordes de la izquierda.',
          ],
        },
        {
          title: 'El calderón',
          text: [
            'El signo 𝄐 (calderón) encima o debajo de una nota o de un silencio: se sostiene más de lo que vale, a tu gusto, y luego se sigue. En La chasse está en el compás 5, antes de que empiece la caza, y en el último acorde.',
          ],
        },
      ]),
      ...pieceLessons('bg9', 'tendre-fleur', 'Tendre fleur', [[1, 4], [5, 8], [9, 12], [13, 16], [17, 20], [21, 24]], [[1, 8], [9, 24]], 60, true, [
        {
          title: 'Tendre fleur (Tierna flor)',
          text: [
            'Re mayor: Fa♯ y Do♯. La derecha va por parejas: la primera nota apoyada y la segunda picada (con punto) y suave. Burgmüller pide «delicato»: delicado.',
            'La izquierda empieza en clave de Sol y baja a la de Fa en el compás 9.',
          ],
        },
        {
          title: 'Notas de adorno',
          text: [
            'En el compás 13 hay dos notas pequeñas antes de Re y antes de Do♯: son notas de adorno. No cuentan en el compás: se tocan rápidas, justo antes de la nota grande, que es la que cae a tiempo.',
            'Aquí son un pequeño deslizamiento: Re-Mi y enseguida Re. Pruébalo.',
          ],
          clef: 'treble',
          notes: [
            { midis: [74], label: 'adorno' },
            { midis: [76], label: 'adorno' },
            { midis: [74], label: 'a tiempo' },
          ],
          play: true,
        },
      ]),
      ...pieceLessons('bg10', 'bergeronnette', 'La bergeronnette', [[1, 6], [7, 10], [11, 14], [15, 18], [19, 22], [23, 29]], [[1, 14], [15, 29]], 60, true, [
        {
          title: 'La bergeronnette (La lavandera)',
          text: [
            'La lavandera es un pájaro que salta y mueve la cola sin parar: semicorcheas ligeras («leggiero») y corcheas picadas. Do mayor, 2/4.',
            'La izquierda está escrita casi entera en clave de Sol: toca en el centro del teclado, cerca de la derecha. Solo cuando baja a un Do grave (compases 14, 28 y 29) vuelve la clave de Fa.',
          ],
        },
        {
          title: 'sf (sforzando)',
          text: [
            'En el compás 5, «sf» (sforzando): esa nota sola, de golpe fuerte; enseguida vuelve el matiz de antes. No es un forte que dura: es un golpe aislado.',
            'También vuelven el calderón (compás 6) y el 8va (compases 21 a 29).',
          ],
        },
      ]),
    ],
  },
  {
    id: 'schumann',
    requires: ['minuetos', 'terminos3'],
    stage: 3,
    block: 'repertorio',
    title: 'Álbumes para la juventud',
    description:
      'Schumann (Op. 68, 1848) y Chaikovski (Op. 39, 1878) escribieron álbumes de piezas para niños que estudian piano: Melodía, Marcha de los soldados, El alegre campesino y Canción antigua francesa.',
    lessons: [
      ...pieceLessons('sc1', 'melodie', 'Melodía', [[1, 4], [5, 8], [9, 12], [13, 16], [17, 20]], [[1, 8], [9, 20]], 72, true, [
        {
          title: 'Melodía y acompañamiento',
          text: [
            'La derecha canta una melodía en negras; la izquierda la acompaña con corcheas que no paran. Todo el arte está en el equilibrio: la melodía, más fuerte; el acompañamiento, suave, sin desaparecer.',
            'Para conseguirlo, la derecha toca con más peso del brazo y la izquierda más cerca de las teclas. Schumann pide «pas vite»: no deprisa.',
          ],
        },
      ]),
      ...pieceLessons('sc2', 'marcha-soldados', 'Marcha de los soldados', [[1, 8], [9, 16], [17, 24], [25, 32]], [[1, 16], [17, 32]], 80, true, [
        {
          title: 'El ritmo con puntillo',
          text: [
            'La corchea con puntillo dura tres semicorcheas; la semicorchea que la sigue, una. Juntas forman un pulso, con un saltito al final: «taaa-ta».',
            'Es el ritmo de la marcha. Que la semicorchea sea corta y llegue justo antes del pulso siguiente, sin correr.',
          ],
          rhythm: { pattern: '8d 16 8 8r 8 8r 8 8r', meter: 2, counts: ['1', '(y)', '2', '', '1', '', '2', ''] },
        },
        {
          title: 'Acordes picados',
          text: [
            'Arriba pone «Gaiement et bien rythmé»: alegre y con el ritmo bien marcado. Casi todas las corcheas van seguidas de un silencio: se tocan cortas y firmes, como pasos. Las dos manos a la vez, en forte (f), pero sin golpear: el peso cae del brazo y la mano rebota.',
          ],
        },
      ]),
      ...pieceLessons('sc3', 'campesino', 'El alegre campesino', [[1, 5], [6, 9], [10, 13], [14, 17], [18, 21]], [[1, 9], [10, 21]], 80, false, [
        {
          title: 'La melodía en la izquierda',
          text: [
            'Schumann la tituló «Fröhlicher Landmann, von der Arbeit zurückkehrend»: el campesino alegre que vuelve del trabajo. Aquí canta la izquierda: la melodía va en el bajo, fuerte y ligada, y la derecha acompaña con acordes cortos a contratiempo, entre los pulsos. Empieza con anacrusa: una corchea de la izquierda antes del primer compás.',
            'Desde el compás 10 (aquí la anacrusa cuenta como compás 1), la melodía pasa a la derecha y la izquierda la dobla por debajo. La derecha toca entonces melodía y acordes a la vez: la nota de la melodía se sostiene con el dedo mientras los otros tocan los acordes, más suaves. El acento (>) sobre la primera nota de la frase pide marcarla un poco más fuerte.',
          ],
        },
      ]),
      ...pieceLessons('ch1', 'cancion-francesa', 'Canción antigua francesa', [[1, 9], [10, 17], [18, 25], [26, 33]], [[1, 17], [18, 33]], 60, true, [
        {
          title: 'La anacrusa',
          text: [
            'Muchas melodías no empiezan en el primer tiempo: arrancan con una o varias notas antes, como quien toma impulso. Esas notas se llaman anacrusa, y el primer compás queda incompleto.',
            'Aquí la anacrusa es una sola corchea (Re), en la última mitad del pulso 2. Con metrónomo, cuenta «1, 2, 1, 2-y» y entra en la «y». La frase sigue cayendo así: cada vez que vuelve la melodía, empieza con el mismo Re de impulso.',
          ],
          rhythm: { pattern: 'q 8r 8 8 8 8 8', meter: 2, counts: ['1', '2', 'y', '1', 'y', '2', 'y'] },
        },
        {
          title: 'Sol menor y dos voces en la izquierda',
          text: [
            'La armadura tiene dos bemoles (Si♭ y Mi♭): Sol menor, la relativa de Si♭ mayor. Es una melodía triste y sencilla, «moderato assai»: bastante moderado.',
            'La izquierda lleva un Sol grave largo y, encima, otra voz que se mueve. Aquí van escritas juntas: deja el Sol pulsado con el 5 mientras el pulgar y el 2 tocan la otra voz.',
          ],
          notes: [{ midis: [55, 58], label: 'Sol + Si♭' }, { midis: [60], label: 'Do' }, { midis: [62], label: 'Re' }, { midis: [60], label: 'Do' }],
          play: true,
        },
      ]),
    ],
  },
  {
    id: 'sonatina',
    // Alla breve (Ritmo 2), forma (Términos y forma), Alberti y quebrados (Canciones en menor, vals y transporte).
    requires: ['schumann', 'canciones3'],
    stage: 3,
    block: 'repertorio',
    title: 'La primera sonatina',
    description:
      'Clementi, Sonatina Op. 36 n.º 1, primer movimiento: la puerta al estilo clásico. Escalas, arpegios y acordes quebrados convertidos en música.',
    lessons: [
      ...pieceLessons('cl1', 'clementi-36-1', 'Sonatina de Clementi', [[1, 4], [5, 8], [9, 12], [13, 15], [16, 19], [20, 23], [24, 27], [28, 31], [32, 35], [36, 38]], [[1, 15], [16, 38]], 88, true, [
        {
          title: 'La sonatina',
          text: [
            'Una sonatina es una sonata pequeña. Muzio Clementi escribió las seis del Op. 36 en 1797 para sus alumnos, y desde entonces casi todos los pianistas pasan por la primera.',
            'El primer movimiento tiene tres partes: la exposición presenta el tema en Do mayor y lo lleva a Sol mayor (compases 1–15); el desarrollo lo pasa a menor, con Mi♭ (16–23); y la reexposición vuelve al tema, ahora una octava más grave, y termina en Do (24–38).',
            'Está en alla breve: el pulso es la blanca. «Spiritoso» significa con brío, con energía. Las escalas y arpegios de la derecha son los que practicas en la técnica.',
          ],
        },
      ]),
    ],
  },
  {
    id: 'melodicas',
    // Las menores armónicas (Menores armónicas, Más menores armónicas): la melódica cambia el 6.º grado.
    requires: ['menores4'],
    stage: 4,
    block: 'tecnica',
    title: 'Menores melódicas',
    description:
      "La tercera forma de la escala menor: sube con el 6.º y el 7.º grados subidos y baja como la natural. Siete tonalidades, a dos octavas, con la digitación de Alfred's Complete Book of Scales.",
    lessons: [
      {
        id: 'mm-l1',
        title: 'La, Mi y Re menor melódica',
        description: 'Cada mano, a dos octavas. La digitación es la de la armónica; cambian las notas, no los dedos.',
        intro: [
          {
            title: 'La menor melódica',
            text: [
              'La armónica tiene un salto de tono y medio entre la 6.ª y la 7.ª (Fa–Sol♯). Para cantar sin ese salto, la melódica sube también la 6.ª: al subir, La menor es La–Si–Do–Re–Mi–Fa♯–Sol♯–La.',
              'Al bajar ya no hace falta la sensible, y la escala vuelve a la armadura: Sol natural y Fa natural, como la menor natural. En la partitura, los becuadros (♮) lo recuerdan.',
              'Escucha la subida y la bajada desde Mi: Mi–Fa♯–Sol♯–La, La–Sol–Fa–Mi.',
            ],
            notes: [
              { midis: [76], label: 'Mi' },
              { midis: [78], label: 'Fa♯' },
              { midis: [80], label: 'Sol♯' },
              { midis: [81], label: 'La' },
              { midis: [79], label: 'Sol♮' },
              { midis: [77], label: 'Fa♮' },
              { midis: [76], label: 'Mi' },
            ],
            play: true,
          },
        ],
        type: 'scale',
        scales: (['A', 'E', 'D'] as const).flatMap((tonic) => [
          { tonic, hand: 'right' as const, minor: 'melodic' as const },
          { tonic, hand: 'left' as const, minor: 'melodic' as const },
        ]),
        octaves: 2,
        bpm: null,
        length: 6,
      },
      {
        id: 'mm-l2',
        title: 'Sol, Do y Fa menor melódica',
        description: 'Cada mano. Con bemoles en la armadura, la 6.ª y la 7.ª suben con becuadro: en Do menor, La♮ y Si♮.',
        intro: [
          {
            title: 'Subir puede ser un becuadro',
            text: [
              'Como con la sensible de la armónica: subir la 6.ª y la 7.ª es subir un semitono la nota que diga la armadura. En Do menor, La♭ y Si♭ pasan a La♮ y Si♮; al bajar, vuelven a ser La♭ y Si♭.',
            ],
          },
        ],
        type: 'scale',
        scales: (['G', 'C', 'F'] as const).flatMap((tonic) => [
          { tonic, hand: 'right' as const, minor: 'melodic' as const },
          { tonic, hand: 'left' as const, minor: 'melodic' as const },
        ]),
        octaves: 2,
        bpm: null,
        length: 6,
      },
      {
        id: 'mm-l3',
        title: 'Si menor melódica y manos juntas',
        description: 'Si menor con cada mano (la izquierda empieza con el 4) y luego las siete con las dos manos, a tu ritmo.',
        type: 'scale',
        scales: [
          { tonic: 'B', hand: 'right', minor: 'melodic' },
          { tonic: 'B', hand: 'left', minor: 'melodic' },
          ...(['A', 'E', 'B', 'D', 'G', 'C', 'F'] as const).map((tonic) => ({ tonic, hand: 'both' as const, minor: 'melodic' as const })),
        ],
        octaves: 2,
        bpm: null,
        length: 9,
      },
      {
        id: 'mm-l4',
        title: 'Siete melódicas con metrónomo',
        description: 'Manos juntas, a dos octavas, a 60 bpm.',
        type: 'scale',
        scales: (['A', 'E', 'B', 'D', 'G', 'C', 'F'] as const).map((tonic) => ({ tonic, hand: 'both' as const, minor: 'melodic' as const })),
        octaves: 2,
        bpm: 60,
        length: 7,
      },
    ],
  },
  {
    id: 'cromatica',
    requires: ['escalas4'],
    stage: 4,
    block: 'tecnica',
    title: 'La escala cromática',
    description:
      "Todas las teclas, de semitono en semitono, con la digitación de Alfred's Complete Book of Scales: el 3 en las negras. Cada mano y manos juntas, a una y dos octavas.",
    lessons: [
      {
        id: 'cr-l1',
        title: 'Desde Do, una octava',
        description: 'Cada mano. El 3 en las teclas negras, el 1 en las blancas y el 2 donde hay dos blancas seguidas.',
        intro: [
          {
            title: 'Doce semitonos',
            text: [
              'La escala cromática toca todas las teclas, blancas y negras, sin saltarse ninguna: doce semitonos hasta la octava. No tiene tónica ni armadura; es la que usan los adornos y los pasajes rápidos de muchas piezas.',
              'Se escribe con sostenidos al subir (Do, Do♯, Re, Re♯…) y con bemoles al bajar (Re, Re♭, Do…).',
            ],
          },
          {
            title: 'La digitación',
            text: [
              'Las teclas negras, siempre con el 3; las blancas, con el pulgar. Donde hay dos blancas seguidas (Mi–Fa y Si–Do) el pulgar no puede tocar las dos: la derecha pone el 2 en Fa y en Do; la izquierda, el 2 en Mi y en Si.',
              'La mano no se abre ni salta: el pulgar pasa por debajo del 3 todo el rato, con la muñeca quieta. Prueba con la derecha Do (1), Do♯ (3), Re (1), Re♯ (3), Mi (1), Fa (2).',
            ],
            notes: [
              { midis: [60], label: '1' },
              { midis: [61], label: '3' },
              { midis: [62], label: '1' },
              { midis: [63], label: '3' },
              { midis: [64], label: '1' },
              { midis: [65], label: '2' },
            ],
            play: true,
          },
        ],
        type: 'scale',
        chromatic: true,
        scales: [
          { tonic: 'C', hand: 'right' },
          { tonic: 'C', hand: 'left' },
        ],
        octaves: 1,
        bpm: null,
        length: 4,
      },
      {
        id: 'cr-l2',
        title: 'Desde Do, dos octavas',
        description: 'Cada mano. La digitación se repite igual en la segunda octava.',
        type: 'scale',
        chromatic: true,
        scales: [
          { tonic: 'C', hand: 'right' },
          { tonic: 'C', hand: 'left' },
        ],
        octaves: 2,
        bpm: null,
        length: 4,
      },
      {
        id: 'cr-l3',
        title: 'Manos juntas',
        description: 'Las dos manos desde Do, a dos octavas. Los 3 caen juntos en las negras; los 2, en sitios distintos.',
        type: 'scale',
        chromatic: true,
        scales: [{ tonic: 'C', hand: 'both' }],
        octaves: 2,
        bpm: null,
        length: 3,
      },
      {
        id: 'cr-l4',
        title: 'Con metrónomo',
        description: 'Manos juntas, a dos octavas, a 60 bpm y luego a 80.',
        type: 'scale',
        chromatic: true,
        scales: [{ tonic: 'C', hand: 'both' }],
        octaves: 2,
        bpm: 60,
        length: 2,
      },
      {
        id: 'cr-l5',
        title: 'Más deprisa',
        description: 'Manos juntas, a dos octavas, a 80 bpm.',
        type: 'scale',
        chromatic: true,
        scales: [{ tonic: 'C', hand: 'both' }],
        octaves: 2,
        bpm: 80,
        length: 2,
      },
    ],
  },
  {
    id: 'arpegios4',
    requires: ['arpegios'],
    stage: 4,
    block: 'tecnica',
    title: 'Arpegios con metrónomo',
    description: 'Los doce arpegios de dos octavas, con las dos manos y a tempo: primero a 60 bpm y luego a 80.',
    lessons: [
      {
        id: 'ar4-l1',
        title: 'Mayores a 60',
        description: 'Do, Sol, Fa, Re, La y Mi mayor, manos juntas, una nota por pulso.',
        intro: [
          {
            title: 'A tempo',
            text: [
              'Ya tocas los arpegios con las dos manos a tu ritmo. Ahora, con el metrónomo: el paso del pulgar no puede frenar. Prepara el pulgar mientras tocan los otros dedos, y deja que la muñeca y el brazo acompañen al subir y bajar.',
            ],
          },
        ],
        type: 'scale',
        arpeggio: true,
        scales: (['C', 'G', 'F', 'D', 'A', 'E'] as const).map((tonic) => ({ tonic, hand: 'both' as const })),
        bpm: 60,
        length: 6,
      },
      {
        id: 'ar4-l2',
        title: 'Menores a 60',
        description: 'La, Mi, Re, Do, Sol y Fa menor, manos juntas.',
        type: 'scale',
        arpeggio: true,
        scales: (['A', 'E', 'D', 'C', 'G', 'F'] as const).map((tonic) => ({ tonic, hand: 'both' as const, minor: true })),
        bpm: 60,
        length: 6,
      },
      {
        id: 'ar4-l3',
        title: 'Los doce a 80',
        description: 'Mayores y menores mezclados, manos juntas, a 80 bpm.',
        type: 'scale',
        arpeggio: true,
        scales: (['C', 'A', 'G', 'E', 'F', 'D'] as const).flatMap((tonic) => [
          { tonic, hand: 'both' as const },
          { tonic, hand: 'both' as const, minor: true },
        ]),
        bpm: 80,
        length: 12,
      },
    ],
  },
  {
    id: 'septima',
    // Inversiones de las tríadas (Inversiones y cadencias), el V7 en tres notas (Canciones), las tonalidades (Todas las escalas mayores).
    requires: ['acordes', 'escalas4'],
    stage: 4,
    block: 'tecnica',
    title: 'La séptima de dominante y sus inversiones',
    description:
      'El V7 completo, con sus cuatro notas, en estado fundamental y en sus tres inversiones, como lo piden los programas de técnica del RCM.',
    lessons: [
      {
        id: 'v7-l1',
        title: 'Sol7 y sus cuatro estados',
        description: 'El V7 de Do mayor: Sol–Si–Re–Fa, y cada vez sube una nota de abajo.',
        intro: [
          {
            title: 'Cuatro notas, cuatro estados',
            text: [
              'Sol7 es el acorde del 5.º grado de Do (la dominante) con la séptima añadida: Sol–Si–Re–Fa. En las canciones lo tocabas con tres notas; aquí va completo.',
              'Como las tríadas, se invierte subiendo la nota de abajo una octava. Con cuatro notas hay cuatro estados: fundamental (Sol–Si–Re–Fa), 1.ª inversión (Si–Re–Fa–Sol), 2.ª (Re–Fa–Sol–Si) y 3.ª (Fa–Sol–Si–Re), con la séptima abajo.',
              'En las inversiones siempre hay dos notas a distancia de segunda (Fa–Sol): ahí está la fundamental, la nota de arriba del par.',
            ],
            clef: 'treble',
            notes: [
              { midis: [55, 59, 62, 65], label: 'fundamental' },
              { midis: [59, 62, 65, 67], label: '1.ª' },
              { midis: [62, 65, 67, 71], label: '2.ª' },
              { midis: [65, 67, 71, 74], label: '3.ª' },
            ],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'chord',
        seventh: true,
        chords: ['C'],
        inversions: [0, 1, 2, 3],
        range: [48, 84],
        length: 8,
      },
      {
        id: 'v7-l2',
        title: 'Re7 y Do7',
        description: 'El V7 de Sol mayor (Re–Fa♯–La–Do) y el de Fa mayor (Do–Mi–Sol–Si♭).',
        type: 'keys',
        mode: 'chord',
        seventh: true,
        chords: ['G', 'F'],
        inversions: [0, 1, 2, 3],
        range: [48, 84],
        length: 10,
      },
      {
        id: 'v7-l3',
        title: 'La7 y Fa7',
        description: 'El V7 de Re mayor (La–Do♯–Mi–Sol) y el de Si♭ mayor (Fa–La–Do–Mi♭).',
        type: 'keys',
        mode: 'chord',
        seventh: true,
        chords: ['D', 'Bb'],
        inversions: [0, 1, 2, 3],
        range: [48, 84],
        length: 10,
      },
      {
        id: 'v7-l4',
        title: 'Cinco tonalidades mezcladas',
        description: 'El V7 de Do, Sol, Fa, Re y Si♭, en cualquier estado.',
        type: 'keys',
        mode: 'chord',
        seventh: true,
        chords: ['C', 'G', 'F', 'D', 'Bb'],
        inversions: [0, 1, 2, 3],
        range: [48, 84],
        length: 12,
      },
    ],
  },
  {
    id: 'burgmuller3',
    // Tresillos (Ritmo 2), notas de adorno y D.C. al Fine (Burgmüller 2), 3/8 y Do menor (Más piezas de los álbumes).
    requires: ['burgmuller2', 'album4'],
    stage: 4,
    block: 'repertorio',
    title: 'Burgmüller Op. 100 (3)',
    description:
      'Los estudios del n.º 12 al 18 (la Balada, el 15, está en «Más piezas de los álbumes»): tresillos, melodía en la izquierda, vals, semicorcheas ligeras y acordes a contratiempo.',
    lessons: [
      {
        id: 'bg3-t',
        title: 'Términos de estos estudios',
        description: 'Las indicaciones de tempo y carácter que Burgmüller escribe al principio de estas piezas.',
        type: 'term',
        terms: ['allegro-moderato', 'allegro-agitato', 'molto-agitato', 'tempo-di-valse', 'dolce', 'espressivo'],
        length: 6,
      },
      ...pieceLessons('bg12', 'adieu', 'El adiós', [[1, 5], [6, 9], [10, 14], [15, 18], [19, 22], [23, 26], [27, 30], [31, 34], [35, 38], [39, 42]], [[1, 18], [19, 42]], 80, false, [
        {
          title: "L'adieu (El adiós)",
          text: [
            'La menor, con anacrusa: aquí el compás 1 es la anacrusa. Burgmüller pide «Allegro molto agitato»: rápido y muy agitado, como una despedida con prisa.',
            'Casi toda la derecha va en tresillos de corchea: tres por pulso, «tre-si-llo», muy iguales y ligados. En la parte central (compases 19 a 26) la izquierda toma los tresillos «espressivo» y la derecha canta en negras.',
          ],
          rhythm: { pattern: '8t 8t 8t 8t 8t 8t 8t 8t 8t 8t 8t 8t', meter: 4, counts: ['1', 'tre', 'si', '2', 'tre', 'si', '3', 'tre', 'si', '4', 'tre', 'si'] },
        },
      ]),
      ...pieceLessons('bg13', 'consuelo', 'Consuelo', [[1, 7], [8, 11], [12, 15], [16, 19], [20, 23], [24, 26]], [[1, 15], [16, 26]], 80, false, [
        {
          title: 'Consolation (Consuelo)',
          text: [
            'Do mayor, «dolce»: dulce. La derecha tiene dos voces: una melodía en negras y, debajo, corcheas que repiten casi siempre el mismo Sol. Aquí se escriben juntas; la nota de la melodía se mantiene con el dedo mientras los otros tocan las corcheas, más suaves.',
            'En los compases 16 a 19 las corcheas pasan a la izquierda, y en los 20 a 23 la izquierda canta la melodía en mezzo forte (mf) mientras la derecha acompaña.',
          ],
        },
      ]),
      ...pieceLessons('bg14', 'styrienne', 'Danza de Estiria', [[1, 4], [5, 8], [9, 12], [13, 16], [17, 20], [21, 24], [25, 28], [29, 32], [33, 36]], [[1, 28], [29, 64]], 100, true, [
        {
          title: 'La styrienne (Danza de Estiria)',
          text: [
            'Un vals de Estiria, en Austria. «Tempo di Valse»: a tiempo de vals, con el primer pulso de cada compás marcado y los otros dos más ligeros. La izquierda hace el bajo y dos acordes, como en el acompañamiento de vals de las canciones.',
            'Sol mayor; el trío del compás 29 pasa a Do mayor, en forte y «deciso» (decidido). Al final del trío pone «D.C. al Fine»: aquí está escrito, y los compases 37 a 64 repiten el principio hasta el Fine.',
          ],
        },
      ]),
      ...pieceLessons('bg16', 'douce-plainte', 'Dulce lamento', [[1, 4], [5, 8], [9, 12], [13, 16]], [[1, 8], [9, 16]], 80, false, [
        {
          title: 'Douce plainte (Dulce lamento)',
          text: [
            'Sol menor, dos bemoles. Al principio la melodía la canta la derecha en notas largas y la izquierda la acompaña con semicorcheas; luego se cambian los papeles.',
            'En la segunda parte la derecha repite terceras en corcheas, picadas y suaves, con reguladores que suben y bajan: que se oiga el lamento sin golpear. Al final hay un silencio de semicorchea: dura un cuarto de pulso.',
          ],
        },
      ]),
      ...pieceLessons('bg17', 'babillarde', 'La parlanchina', [[1, 6], [7, 14], [15, 22], [23, 30], [31, 34]], [[1, 14], [15, 34]], null, true, [
        {
          title: 'La babillarde (La parlanchina)',
          text: [
            'Fa mayor y 3/8: tres corcheas por compás, un pulso por compás. Las tres semicorcheas repetidas (Do-Do-Do) son la charla: se tocan cambiando de dedo, 3-2-1, sin dejar que la mano se tense.',
            'Cada grupo termina en una corchea picada. Ligero y suave: la parlanchina habla deprisa, no grita.',
          ],
          clef: 'treble',
          notes: [
            { midis: [72], label: '3' },
            { midis: [72], label: '2' },
            { midis: [72], label: '1' },
            { midis: [81], label: '5' },
          ],
          play: true,
        },
      ]),
      ...pieceLessons('bg18', 'inquietude', 'Inquietud', [[1, 4], [5, 8], [9, 12], [13, 16], [17, 20], [21, 24], [25, 30]], [[1, 8], [9, 30]], 80, true, [
        {
          title: 'Inquiétude (Inquietud)',
          text: [
            'Mi menor y 2/4, «Allegro agitato». Cada grupo de la derecha empieza con un silencio de semicorchea: las tres notas que siguen van ligadas, y la última, más suave. Esa respiración al principio de cada pulso es la inquietud.',
            'La izquierda contesta con acordes cortos en las corcheas. Al final la izquierda canta sola en negras, en forte (f).',
          ],
          rhythm: { pattern: '16r 16 16 16 16r 16 16 16', meter: 2, counts: ['1', 'e', 'y', 'a', '2', 'e', 'y', 'a'] },
        },
      ]),
    ],
  },
  {
    id: 'primera-vista-4',
    // Síncopa y tresillos (Ritmo 2), La y Mi♭ mayor (Escalas), menores armónicas (Menores), acordes I–IV–V (Inversiones y cadencias).
    requires: ['primera-vista-3', 'menores', 'escalas3', 'acordes'],
    stage: 4,
    block: 'lectura',
    title: 'Primera vista, niveles 4 y 5',
    description:
      'Como en Improve Your Sight-Reading! de Paul Harris, niveles 4 y 5: tres alteraciones, síncopas, tresillos, la sensible en menor, acordes en la izquierda y piezas de ocho compases.',
    lessons: [
      {
        id: 'pv4-l1',
        title: 'La mayor',
        description: 'Tres sostenidos: Fa♯, Do♯ y Sol♯. Ocho compases, a tu ritmo.',
        intro: [
          {
            title: 'Niveles 4 y 5',
            text: [
              'Las piezas son ahora de ocho compases, en tonalidades de hasta tres alteraciones, con síncopas, tresillos y la izquierda tocando acordes. La preparación sigue igual: compás, tonalidad, ritmos difíciles y patrones, antes de tocar.',
              'La mayor lleva tres sostenidos: Fa♯, Do♯ y Sol♯. Antes de empezar, toca la escala con la vista en la armadura.',
            ],
          },
        ],
        type: 'sight',
        sight: { key: 'A', time: '4/4', position: [69, 71, 73, 74, 76], clef: 'treble', measures: 8, rhythms: ['eighths', 'dotted'], skips: true, dynamics: true },
        bpm: null,
        length: 3,
      },
      {
        id: 'pv4-l2',
        title: 'Mi♭ mayor a dos manos',
        description: 'Tres bemoles: Si♭, Mi♭ y La♭. La izquierda, fundamental y quinta.',
        type: 'sight',
        sight: { key: 'Eb', time: '3/4', position: [63, 65, 67, 68, 70], clef: 'treble', measures: 8, rhythms: ['dotted', 'rests'], skips: true, dynamics: true, left: 'moving', leftPosition: [51, 53, 55, 56, 58] },
        bpm: null,
        length: 3,
      },
      {
        id: 'pv4-l3',
        title: 'Síncopas',
        description: 'Corchea, negra, corchea: la negra empieza entre dos pulsos.',
        intro: [
          {
            title: 'La síncopa',
            text: [
              'En una síncopa, una nota empieza en la parte débil del pulso (en la «y») y dura hasta la parte débil del siguiente: corchea, negra, corchea. Se cuenta «1 y 2 y»: tocas en «1», en «y» y en la «y» del 2; en el «2» no tocas, la negra sigue sonando.',
              'Marca el pulso con el pie o con la cabeza. La negra de en medio, un poco acentuada: ahí está la gracia de la síncopa.',
            ],
            rhythm: { pattern: '8 q 8 q q', meter: 4, counts: ['1', 'y', 'y', '3', '4'] },
          },
        ],
        type: 'sight',
        sight: { key: 'C', time: '4/4', position: [60, 62, 64, 65, 67, 69], clef: 'treble', measures: 8, rhythms: ['syncopation', 'eighths'], skips: true, dynamics: false },
        bpm: null,
        length: 3,
      },
      {
        id: 'pv4-l4',
        title: 'Tresillos',
        description: 'Tres corcheas en un pulso, en 3/4 y Fa mayor.',
        intro: [
          {
            title: 'Tresillos en la lectura',
            text: [
              'Ya los tocaste en Ritmo 2: tres corcheas en el tiempo de dos, con un 3 encima. Cuéntalos «tre-si-llo», las tres iguales, y vuelve a las negras sin correr.',
            ],
            rhythm: { pattern: '8t 8t 8t q q', meter: 3, counts: ['tre', 'si', 'llo', '2', '3'] },
          },
        ],
        type: 'sight',
        sight: { key: 'F', time: '3/4', position: [65, 67, 69, 70, 72], clef: 'treble', measures: 8, rhythms: ['triplets'], skips: true, dynamics: true },
        bpm: null,
        length: 3,
      },
      {
        id: 'pv4-l5',
        title: 'Mi menor con la sensible',
        description: 'La melodía usa la menor armónica: el Re♯ no está en la armadura.',
        intro: [
          {
            title: 'La sensible en la lectura',
            text: [
              'En las piezas en menor, el 7.º grado casi siempre se sube un semitono: es la sensible, la de la menor armónica. En Mi menor, Re♯. No está en la armadura: lleva su sostenido delante cada vez (y vale todo el compás).',
              'Antes de tocar, busca los Re♯ y fíjate en el salto de Do a Re♯: es una segunda aumentada, de tres semitonos.',
            ],
          },
        ],
        type: 'sight',
        sight: { key: 'Em', time: '3/4', position: [64, 66, 67, 69, 71, 72, 75, 76], clef: 'treble', measures: 8, rhythms: ['dotted', 'eighths'], skips: true, dynamics: true },
        bpm: null,
        length: 3,
      },
      {
        id: 'pv4-l6',
        title: 'Acordes en la izquierda',
        description: 'Sol mayor: la izquierda toca I, IV o V, un acorde por compás, como al acompañar.',
        intro: [
          {
            title: 'Acordes a primera vista',
            text: [
              'La izquierda toca un acorde por compás, con los enlaces de las canciones: I en estado fundamental, IV en segunda inversión y V en primera inversión. El pulgar casi no se mueve.',
              'No leas las tres notas una a una: reconoce la forma. Si la nota de abajo es la tónica, mira si es I o IV; si baja un semitono, es el V. Aquí, en Sol: Sol–Si–Re, Sol–Do–Mi y Fa♯–La–Re.',
            ],
          },
        ],
        type: 'sight',
        sight: { key: 'G', time: '4/4', position: [67, 69, 71, 72, 74], clef: 'treble', measures: 8, rhythms: ['eighths', 'dotted'], skips: true, dynamics: true, left: 'chords', leftPosition: [43, 45, 47, 48, 50] },
        bpm: null,
        length: 3,
      },
      {
        id: 'pv4-l7',
        title: 'Do menor a dos manos',
        description: 'Tres bemoles en la armadura y el Si natural (becuadro) de la sensible, en las dos manos.',
        type: 'sight',
        sight: { key: 'Cm', time: '4/4', position: [60, 62, 63, 65, 67, 68, 71, 72], clef: 'treble', measures: 8, rhythms: ['eighths', 'dotted'], skips: true, dynamics: true, left: 'chords', leftPosition: [48, 50, 51, 53, 55] },
        bpm: null,
        length: 3,
      },
      {
        id: 'pv4-l8',
        title: 'La melodía en clave de Fa',
        description: 'Re mayor, solo la izquierda, con síncopas: en clave de Fa también hay que leer deprisa.',
        type: 'sight',
        sight: { key: 'D', time: '4/4', position: [50, 52, 54, 55, 57, 59, 61, 62], clef: 'bass', measures: 8, rhythms: ['eighths', 'syncopation'], skips: true, dynamics: true },
        bpm: null,
        length: 3,
      },
      {
        id: 'pv4-l9',
        title: 'Ocho compases con metrónomo',
        description: 'Mi♭ mayor a dos manos, con acordes, a 66 bpm y sin parar: la prueba del nivel 5.',
        type: 'sight',
        sight: { key: 'Eb', time: '4/4', position: [63, 65, 67, 68, 70], clef: 'treble', measures: 8, rhythms: ['eighths', 'dotted', 'syncopation'], skips: true, dynamics: true, left: 'chords', leftPosition: [51, 53, 55, 56, 58] },
        bpm: 66,
        length: 3,
      },
    ],
  },
  {
    id: 'analisis4',
    // Grados y cifrado (Cifrado y funciones), V7 (Séptima de dominante), menores armónicas (Menores).
    requires: ['funciones', 'septima', 'menores'],
    stage: 4,
    block: 'teoria',
    title: 'Análisis armónico y modulación',
    description:
      'Leer los acordes de una partitura por su grado, reconocer las cadencias y saber cuándo una pieza cambia de tonalidad, como en la teoría de los niveles 5 y 6 del RCM.',
    lessons: [
      {
        id: 'an-l1',
        title: 'Grados escritos: I, IV y V',
        description: 'Un acorde en el pentagrama doble: ¿qué grado es en su tonalidad?',
        intro: [
          {
            title: 'Analizar es poner números',
            text: [
              'Analizar la armonía es escribir debajo de cada acorde su grado en la tonalidad: I, IV, V… Así ves la estructura de una pieza o una canción, y la recuerdas mejor.',
              'Tres pasos: 1) la armadura te dice la tonalidad; 2) la nota del bajo, aquí siempre la fundamental, te dice el grado (cuenta desde la tónica: Do = 1, Fa = 4, Sol = 5); 3) la derecha lo confirma: sus tres notas son las del acorde, en cualquier orden.',
            ],
            clef: 'grand',
            notes: [
              { midis: [48, 64, 67, 72], label: 'I' },
              { midis: [53, 65, 69, 72], label: 'IV' },
              { midis: [43, 62, 67, 71], label: 'V' },
            ],
          },
        ],
        type: 'analysis',
        mode: 'numeral',
        keys: ['C', 'G', 'F', 'D', 'Bb'],
        numerals: ['I', 'IV', 'V'],
        length: 10,
      },
      {
        id: 'an-l2',
        title: 'ii y vi',
        description: 'Los acordes menores de una tonalidad mayor: el 2.º y el 6.º grado.',
        intro: [
          {
            title: 'Los grados menores',
            text: [
              'En una tonalidad mayor, los acordes del 2.º y del 6.º grado son menores: se escriben con números romanos en minúscula, ii y vi. En Do, ii = Re–Fa–La y vi = La–Do–Mi.',
              'El vi es el de la relativa menor; el ii suele ir antes del V.',
            ],
            clef: 'grand',
            notes: [
              { midis: [50, 62, 65, 69], label: 'ii' },
              { midis: [45, 64, 69, 72], label: 'vi' },
            ],
          },
        ],
        type: 'analysis',
        mode: 'numeral',
        keys: ['C', 'G', 'F', 'D', 'Bb', 'A', 'Eb'],
        numerals: ['I', 'ii', 'IV', 'V', 'vi'],
        length: 12,
      },
      {
        id: 'an-l3',
        title: 'El V7',
        description: 'La dominante con séptima: el bajo es el 5.º grado y arriba aparece la séptima.',
        intro: [
          {
            title: 'V o V7',
            text: [
              'Con el bajo en el 5.º grado, mira la derecha: si tiene la séptima del acorde (en Do, el Fa sobre el Sol del bajo), es V7. Aquí la derecha toca tercera, quinta y séptima: Si–Re–Fa.',
            ],
            clef: 'grand',
            notes: [
              { midis: [43, 62, 67, 71], label: 'V' },
              { midis: [43, 65, 71, 74], label: 'V7' },
            ],
          },
        ],
        type: 'analysis',
        mode: 'numeral',
        keys: ['C', 'G', 'F', 'D', 'Bb', 'A', 'Eb'],
        numerals: ['I', 'IV', 'V', 'V7', 'vi'],
        length: 12,
      },
      {
        id: 'an-l4',
        title: 'En menor',
        description: 'i, iv, V, V7 y VI en las tonalidades menores: el V lleva la sensible.',
        intro: [
          {
            title: 'Los grados en menor',
            text: [
              'En menor, i y iv son menores (minúscula) y VI es mayor. El V se hace con la menor armónica: lleva la sensible, que no está en la armadura y se escribe con su alteración. En La menor, V = Mi–Sol♯–Si.',
              'Así se reconoce enseguida: un sostenido o un becuadro que no es de la armadura, en un acorde cuyo bajo es el 5.º grado.',
            ],
          },
        ],
        type: 'analysis',
        mode: 'numeral',
        keys: ['Am', 'Em', 'Dm', 'Gm', 'Cm'],
        numerals: ['i', 'iv', 'V', 'V7', 'VI'],
        length: 12,
      },
      {
        id: 'an-l5',
        title: 'Cadencias: perfecta o semicadencia',
        description: 'Cómo termina una frase: en el I (punto) o en el V (coma).',
        intro: [
          {
            title: 'Las cadencias',
            text: [
              'Una cadencia es el final de una frase, sus dos últimos acordes. En la cadencia perfecta (o auténtica) el V (o el V7) va al I: suena a punto final. En la semicadencia la frase se detiene en el V: suena a coma, a pregunta.',
              'La cadencia I–IV–V–I que tocas en las escalas acaba en una cadencia perfecta.',
            ],
            clef: 'grand',
            notes: [
              { midis: [48, 64, 67, 72], label: 'I' },
              { midis: [53, 65, 69, 72], label: 'IV' },
              { midis: [43, 62, 67, 71], label: 'V' },
              { midis: [48, 64, 67, 72], label: 'I' },
            ],
          },
        ],
        type: 'analysis',
        mode: 'cadence',
        keys: ['C', 'G', 'F', 'D', 'Bb'],
        cadences: ['perfect', 'half'],
        length: 10,
      },
      {
        id: 'an-l6',
        title: 'Las cuatro cadencias',
        description: 'Perfecta, plagal, semicadencia y rota.',
        intro: [
          {
            title: 'Plagal y rota',
            text: [
              'La cadencia plagal va del IV al I: es el «A-mén» de los himnos, un final más suave. La cadencia rota parece perfecta, pero el V va al vi en vez de al I: la frase no termina donde esperabas y tiene que seguir.',
              'Mira siempre los dos últimos acordes: ¿acaban en I (perfecta o plagal, según venga del V o del IV), en V (semicadencia) o en vi (rota)?',
            ],
          },
        ],
        type: 'analysis',
        mode: 'cadence',
        keys: ['C', 'G', 'F', 'D', 'Bb', 'A', 'Eb'],
        cadences: ['perfect', 'plagal', 'half', 'deceptive'],
        length: 12,
      },
      {
        id: 'an-l7',
        title: 'Modulación a la dominante',
        description: 'Ocho acordes: ¿se quedan en la tonalidad o pasan a la de su dominante?',
        intro: [
          {
            title: 'Modular',
            text: [
              'Modular es cambiar de tonalidad dentro de una pieza, sin cambiar la armadura. Las sonatinas, por ejemplo, pasan a la tonalidad de la dominante (de Do a Sol) en su segundo tema. Las tonalidades a las que se modula más a menudo son las vecinas: la dominante, la subdominante y la relativa menor.',
              'Dos pistas: 1) aparece una alteración que no está en la armadura y se repite (de Do a Sol, el Fa♯: la sensible de Sol); 2) la frase acaba con una cadencia perfecta, V7–I, en la tonalidad nueva. El paso se hace con un acorde pivote, que pertenece a las dos tonalidades.',
            ],
          },
        ],
        type: 'analysis',
        mode: 'modulation',
        keys: ['C', 'G', 'F', 'D'],
        modulations: ['stay', 'dominant'],
        length: 8,
      },
      {
        id: 'an-l8',
        title: 'Dominante, subdominante o relativa',
        description: 'Las tres tonalidades vecinas: ¿adónde va la frase?',
        intro: [
          {
            title: 'Las tonalidades vecinas',
            text: [
              'A la subdominante (de Do a Fa) se llega bajando un semitono el 7.º grado: aparece el Si♭. A la relativa menor (de Do a La menor), con la sensible de la menor: el Sol♯. A la dominante, como ya viste, con el Fa♯.',
              'La nueva alteración te dice adónde va, y el último acorde te lo confirma: es el I de la tonalidad nueva.',
            ],
          },
        ],
        type: 'analysis',
        mode: 'modulation',
        keys: ['C', 'G', 'F', 'D', 'Bb'],
        modulations: ['stay', 'dominant', 'subdominant', 'relative'],
        length: 12,
      },
    ],
  },
  {
    id: 'oido4',
    // El vi (Cifrado y funciones) y I–IV–V de oído (Oído: acordes y ritmos).
    requires: ['oido3', 'funciones'],
    stage: 4,
    block: 'teoria',
    title: 'Oído: cadencias, progresiones y melodías',
    description:
      'Reconocer de oído cómo termina una frase y las progresiones más comunes de las canciones, y repetir en el piano una melodía corta después de oírla, como en las pruebas de oído del RCM.',
    lessons: [
      {
        id: 'o4-l1',
        title: 'Punto o coma',
        description: 'Cuatro acordes: ¿la frase termina en el I (cadencia perfecta) o se queda en el V (semicadencia)?',
        intro: [
          {
            title: 'Cómo termina una frase',
            text: [
              'Una frase termina en una cadencia. Si acaba en el I después del V, suena a punto final: es la cadencia perfecta. Si se queda en el V, suena a coma o a pregunta: es una semicadencia.',
              'Escucha las dos: I–IV–V–I y I–IV–I–V.',
            ],
            notes: [
              { midis: [48, 64, 67, 72], label: 'I' },
              { midis: [53, 65, 69, 72], label: 'IV' },
              { midis: [43, 62, 67, 71], label: 'V' },
              { midis: [48, 64, 67, 72], label: 'I' },
              { midis: [48, 64, 67, 72], label: 'I' },
              { midis: [53, 65, 69, 72], label: 'IV' },
              { midis: [48, 64, 67, 72], label: 'I' },
              { midis: [43, 62, 67, 71], label: 'V' },
            ],
          },
        ],
        type: 'ear',
        mode: 'cadence',
        keys: ['C', 'G', 'F', 'D'],
        cadences: ['perfect', 'half'],
        length: 10,
      },
      {
        id: 'o4-l2',
        title: 'Las cuatro cadencias',
        description: 'Perfecta, plagal, semicadencia y rota.',
        intro: [
          {
            title: 'Plagal y rota',
            text: [
              'La plagal (IV–I) también termina en casa, pero llega sin la tensión del V: el «A-mén». La rota (V–vi) te engaña: esperas el I y suena un acorde menor; la frase queda abierta.',
              'Escucha: IV–I y luego V–vi.',
            ],
            notes: [
              { midis: [53, 65, 69, 72], label: 'IV' },
              { midis: [48, 64, 67, 72], label: 'I' },
              { midis: [43, 62, 67, 71], label: 'V' },
              { midis: [45, 64, 69, 72], label: 'vi' },
            ],
          },
        ],
        type: 'ear',
        mode: 'cadence',
        keys: ['C', 'G', 'F', 'D', 'Bb'],
        cadences: ['perfect', 'plagal', 'half', 'deceptive'],
        length: 12,
      },
      {
        id: 'o4-l3',
        title: 'Progresiones de las canciones',
        description: 'I–IV–V–I, I–V–vi–IV o I–vi–IV–V: las que más se repiten.',
        intro: [
          {
            title: 'Progresiones comunes',
            text: [
              'Muchísimas canciones usan las mismas progresiones de cuatro acordes. I–IV–V–I es la de los himnos y las canciones populares; I–V–vi–IV, la de gran parte del pop; I–vi–IV–V, la de las baladas de los años cincuenta.',
              'Para distinguirlas, fíjate en el segundo acorde: ¿sube un poco (IV), sube mucho (V) o suena menor (vi)? Y en el último: ¿vuelve a casa o se queda abierto?',
            ],
          },
        ],
        type: 'ear',
        mode: 'progression',
        keys: ['C', 'G', 'F', 'D'],
        progressions: ['I IV V I', 'I V vi IV', 'I vi IV V'],
        length: 10,
      },
      {
        id: 'o4-l4',
        title: 'Cuatro progresiones',
        description: 'Se suman I–IV–I–V y vi–IV–I–V.',
        intro: [
          {
            title: 'Dos más',
            text: [
              'I–IV–I–V se queda en el V, a la espera de volver a empezar. vi–IV–I–V es la misma que I–V–vi–IV empezada por otro sitio: arranca en menor.',
            ],
          },
        ],
        type: 'ear',
        mode: 'progression',
        keys: ['C', 'G', 'F', 'D', 'Bb'],
        progressions: ['I IV V I', 'I V vi IV', 'I vi IV V', 'I IV I V', 'vi IV I V'],
        length: 12,
      },
      {
        id: 'o4-l5',
        title: 'Repetir una melodía',
        description: 'Suenan el acorde de la tonalidad y una melodía de cuatro notas por grados conjuntos; tócala.',
        intro: [
          {
            title: 'Sacar melodías de oído',
            text: [
              'Sacar de oído una melodía empieza así: oír una frase corta y repetirla. Primero suena el acorde de la tonalidad, para situarte; luego la melodía. Te digo la primera nota.',
              'Antes de tocar, cántala en voz baja. Luego pregúntate en cada nota: ¿sube o baja? ¿Por paso o por salto? Puedes escucharla otra vez con R antes de empezar.',
            ],
          },
        ],
        type: 'ear',
        mode: 'playback',
        keys: ['C', 'G'],
        notes: 4,
        skips: false,
        length: 8,
      },
      {
        id: 'o4-l6',
        title: 'Cinco notas, con saltos',
        description: 'Ahora con saltos de tercera, en Do, Sol y Fa.',
        type: 'ear',
        mode: 'playback',
        keys: ['C', 'G', 'F'],
        notes: 5,
        skips: true,
        length: 8,
      },
      {
        id: 'o4-l7',
        title: 'Seis notas',
        description: 'Melodías más largas, en Do, Sol, Fa y Re.',
        type: 'ear',
        mode: 'playback',
        keys: ['C', 'G', 'F', 'D'],
        notes: 6,
        skips: true,
        length: 8,
      },
      {
        id: 'o4-l8',
        title: 'Melodías en menor',
        description: 'Cinco notas en La, Mi y Re menor (natural).',
        type: 'ear',
        mode: 'playback',
        keys: ['Am', 'Em', 'Dm'],
        notes: 5,
        skips: true,
        length: 8,
      },
    ],
  },
  {
    id: 'bach4',
    // Acordes quebrados (Canciones en menor…), Re menor (Armaduras), semicorcheas y silencios (Ritmo 2).
    requires: ['sonatina'],
    stage: 4,
    block: 'repertorio',
    title: 'Pequeños preludios de Bach',
    description:
      'Dos de los pequeños preludios que Bach escribió para enseñar a su hijo Wilhelm Friedemann (h. 1720): Do mayor, BWV 939, y Re menor, BWV 926. Acordes quebrados que forman una armonía que avanza.',
    lessons: [
      ...pieceLessons('b939', 'bwv-939', 'Preludio en Do', [[1, 4], [5, 8], [9, 12], [13, 16]], [[1, 8], [9, 16]], 72, false, [
        {
          title: 'Un preludio hecho de acordes',
          text: [
            'Bach escribió sus pequeños preludios en un cuaderno para enseñar a tocar a su hijo mayor. Este, en Do mayor, es casi todo acordes quebrados: la derecha recorre las notas del acorde y la izquierda pone el bajo.',
            'Antes de tocar un compás, busca de qué acorde son sus notas: si lo reconoces, la mano ya sabe dónde ir. Sin pedal: en la época de Bach no existía, y la claridad la dan los dedos.',
          ],
        },
      ]),
      ...pieceLessons('b926', 'bwv-926', 'Preludio en Re menor', [[1, 8], [9, 14], [15, 20], [21, 28], [29, 38], [39, 44], [45, 48]], [[1, 20], [21, 48]], 80, false, [
        {
          title: 'El preludio en Re menor',
          text: [
            'Del mismo cuaderno de Bach. Re menor, un bemol (Si♭); el Do♯ es la sensible, como en la escala menor armónica. La derecha toca acordes quebrados en corcheas, sin parar; la izquierda pone un bajo en negras.',
            'La edición lleva mordentes y trinos (adornos rápidos); aquí no se escriben: primero, las notas. Cuando la sepas, un mordente es tocar la nota, la de abajo y otra vez la nota, muy rápido.',
            'En los compases 39 a 42 las dos manos se pasan una carrera de semicorcheas: que no se note el cambio de mano. El silencio de semicorchea dura lo que una semicorchea: un cuarto de pulso.',
          ],
        },
      ]),
    ],
  },
  {
    id: 'album4',
    // Anacrusa, puntillos y dos voces en una mano (Álbumes para la juventud), 8va, sf y picados (Burgmüller 2),
    // Do menor (Menores armónicas).
    requires: ['schumann', 'burgmuller2', 'menores'],
    stage: 4,
    block: 'repertorio',
    title: 'Más piezas de los álbumes',
    description:
      'Oración de la mañana (Chaikovski), Primera pérdida (Schumann) y la Balada de Burgmüller: un coral, una melodía triste y una pieza de carácter.',
    lessons: [
      ...pieceLessons('or1', 'oracion-manana', 'Oración de la mañana', [[1, 4], [5, 8], [9, 12], [13, 16], [17, 20], [21, 24]], [[1, 16], [17, 24]], 56, true, [
        {
          title: 'Un coral a cuatro voces',
          text: [
            'Es la primera pieza del álbum de Chaikovski: un coral, como el canto de un coro a cuatro voces. Dos voces en cada mano; cuando una sostiene y otra se mueve, la nota larga se queda apretada con su dedo.',
            '«Lento» quiere decir despacio. Muy ligado: pasa de un acorde al siguiente sin levantar la mano, como si respiraras. En los compases 16 a 20 la izquierda repite un Sol grave mientras arriba cambia la armonía: es una nota pedal.',
          ],
        },
      ]),
      ...pieceLessons('sc4', 'primera-perdida', 'Primera pérdida', [[1, 9], [10, 17], [18, 21], [22, 25], [26, 29], [30, 33]], [[1, 17], [18, 33]], 66, true, [
        {
          title: 'La primera pérdida',
          text: [
            'Schumann la tituló «Erster Verlust»: la tristeza de perder algo por primera vez (dicen que un pájaro). Mi menor, con anacrusa: aquí la anacrusa es el compás 1.',
            'La melodía, en la derecha y ligada; la izquierda contesta con dos voces: una nota larga que se sostiene mientras otra se mueve. Al final, los acordes en forte (f) son el llanto: que suenen, pero sin golpear.',
          ],
        },
      ]),
      ...pieceLessons('bg15', 'balada', 'Balada', [[1, 8], [9, 18], [19, 30], [31, 38], [39, 46], [47, 56], [57, 74], [75, 86], [87, 96]], [[1, 30], [31, 56], [57, 96]], null, true, [
        {
          title: 'El compás de 3/8',
          text: [
            'El compás de 3/8 tiene tres corcheas: cada corchea es un pulso, y se cuenta «1 2 3». «Allegro con brio» es rápido y con brío: se siente más bien un pulso por compás.',
            'Do menor, tres bemoles (Si♭, Mi♭, La♭). La derecha repite acordes picados, misteriosos y en piano (p), y la izquierda canta la melodía con semicorcheas. Los sf (sforzando) son golpes aislados.',
            'La parte central pasa a Do mayor y canta «dolce», dulce. Luego vuelve la primera parte, ahora en pianissimo (pp), y al final, el 8va que ya conoces.',
          ],
          rhythm: { pattern: '8 8 8 8 8 8', meter: 1.5, counts: ['1', '2', '3', '1', '2', '3'], time: '3/8' },
        },
      ]),
    ],
  },
  {
    id: 'sonatinas4',
    // Tresillos (Ritmo 2), forma de sonata (La primera sonatina), trinos y notas de adorno (Burgmüller 2).
    requires: ['sonatina', 'burgmuller2'],
    stage: 4,
    block: 'repertorio',
    title: 'Sonatinas',
    description:
      'Clementi Op. 36 n.º 1 completa (Andante y Vivace) y el primer movimiento de la Sonatina Op. 20 n.º 1 de Kuhlau.',
    lessons: [
      ...pieceLessons('cl2', 'clementi-36-1-andante', 'Andante de Clementi', [[1, 4], [5, 8], [9, 12], [13, 18], [19, 22], [23, 26]], [[1, 12], [13, 26]], 72, false, [
        {
          title: 'El movimiento lento',
          text: [
            'Una sonatina tiene varios movimientos: el primero, rápido; el segundo, lento y cantable; el tercero, rápido otra vez. Este Andante está en Fa mayor, la tonalidad de la subdominante.',
            'Casi todo va en tresillos de corchea: tres corcheas en un pulso, «tre-si-llo». Donde la edición pone un trino, aquí queda la nota y su terminación: dos notas de adorno pequeñas que caen sobre la nota siguiente.',
          ],
          rhythm: { pattern: 'q 8t 8t 8t 8t 8t 8t', meter: 3, counts: ['1', 'tre', 'si', 'llo', 'tre', 'si', 'llo'] },
        },
      ]),
      ...pieceLessons('cl3', 'clementi-36-1-vivace', 'Vivace de Clementi', [[1, 8], [9, 16], [17, 24], [25, 34], [35, 42], [43, 50], [51, 58], [59, 70]], [[1, 34], [35, 70]], null, false, [
        {
          title: 'El final',
          text: [
            'El último movimiento vuelve a Do mayor, en 3/8 y Vivace: vivo. Tres corcheas por compás, que se sienten como un solo pulso.',
            'La izquierda toca el acorde quebrado de Do (Do-Mi-Sol) casi todo el tiempo: deja la mano en su sitio y que la derecha cante. Las escalas de semicorcheas de los compases 25 a 29 y 55 a 57 son las de la técnica.',
          ],
        },
      ]),
      ...pieceLessons('ku1', 'kuhlau-20-1', 'Sonatina de Kuhlau', [[1, 8], [9, 16], [17, 23], [24, 31], [32, 40], [41, 49], [50, 57], [58, 65], [66, 72], [73, 80]], [[1, 31], [32, 49], [50, 80]], 96, true, [
        {
          title: 'Una sonatina más grande',
          text: [
            'Friedrich Kuhlau, alemán que vivió en Dinamarca, escribió sonatinas que hoy siguen en todos los programas. La forma es la de Clementi: exposición (compases 1–31), desarrollo (32–49) y reexposición (50–80).',
            'La izquierda empieza en clave de Sol con acordes quebrados; en los compases 13 a 16 la derecha toca tresillos, y cada grupo de cuatro empieza con un silencio de tresillo: el primer tercio del pulso, callado. Las escalas de semicorcheas de los compases 24 a 29 están en Sol mayor, y las de la reexposición, en Do: son las de la técnica.',
            '«Dolce» (compases 17 y 32) quiere decir dulce; donde la edición pone «cresc.» o «dim.», aquí hay reguladores.',
          ],
        },
      ]),
    ],
  },
  {
    id: 'invenciones',
    // Etapa 5: primeras piezas que se aprenden sin «Antes de tocar, mira». Re menor (Menores armónicas), 3/8 (la Balada),
    // los pequeños preludios de Bach.
    requires: ['bach4', 'album4', 'menores4'],
    stage: 5,
    block: 'repertorio',
    title: 'Invenciones a dos voces',
    description:
      'Tres Invenciones de Bach: n.º 1 en Do, n.º 4 en Re menor y n.º 8 en Fa. Dos voces que se imitan, una en cada mano. Y desde aquí, cada pieza la aprendes tú: la app ya no te dice qué mirar.',
    lessons: [
      ...pieceLessons('iv1', 'invencion-1', 'Invención n.º 1', [[1, 4], [5, 7], [8, 11], [12, 15], [16, 19], [20, 22]], [[1, 7], [8, 15], [16, 22]], 60, true, [
        {
          title: 'Aprender una pieza sin ayuda',
          text: [
            'Hasta ahora, antes de cada fragmento la app te decía qué mirar. En esta etapa lo haces tú, con los cuatro pasos que siguen los pianistas (y que piden los métodos para adultos, como el de Barbara English Maris).',
            '1. Mírala antes de tocar: tonalidad, compás, dónde acaba cada parte y qué se repite. 2. Elige las digitaciones de los pasajes difíciles, apúntalas en tu partitura impresa y usa siempre las mismas. 3. Practica por fragmentos, cada mano y luego juntas, empezando por el que más cueste. 4. Busca el tempo al que te sale sin errores, ese es tu tempo de trabajo, y súbelo de 4 en 4.',
          ],
        },
        {
          title: 'Dos voces que conversan',
          text: [
            'Bach escribió las Invenciones (1723) para que sus alumnos aprendieran a tocar dos voces con claridad y, en sus palabras, a «tocar cantando». Cada mano es una voz y las dos importan igual: no hay melodía y acompañamiento.',
            'La n.º 1 está en Do mayor. Todo sale de un motivo de siete semicorcheas tras un silencio de semicorchea (Do-Re-Mi-Fa-Re-Mi-Do): la derecha lo presenta y la izquierda lo repite medio compás después, una octava más abajo. Búscalo en la partitura: aparece entero, al revés y por grados distintos. Cadencias en Sol (compás 7) y en La menor (compás 15): ahí acaban las partes.',
            'La edición lleva mordentes y trinos cortos; aquí no se escriben, como en los pequeños preludios. Sin pedal.',
          ],
        },
      ], true),
      ...pieceLessons('iv4', 'invencion-4', 'Invención n.º 4', [[1, 4], [5, 8], [9, 13], [14, 18], [19, 22], [23, 26], [27, 30], [31, 34], [35, 38], [39, 42], [43, 46], [47, 49], [50, 52]], [[1, 18], [19, 38], [39, 52]], null, true, [
        {
          title: 'La Invención en Re menor',
          text: [
            'En 3/8, una corchea por pulso, aunque se siente un pulso por compás. El motivo es una escala que sube de Re a Si♭; en el compás 2 salta al Do♯, la sensible de Re menor, y baja. La izquierda lo imita dos compases después, una octava más abajo.',
            'Las partes acaban en las cadencias: Fa mayor (compás 18), La menor (compás 38) y Re menor al final. Las notas largas de los compases 19 a 21 y 29 a 33 llevan en la edición un trino; aquí se tocan lisas, y la otra mano sigue moviéndose debajo.',
          ],
        },
      ], true),
      ...pieceLessons('iv8', 'invencion-8', 'Invención n.º 8', [[1, 4], [5, 8], [9, 12], [13, 16], [17, 20], [21, 25], [26, 29], [30, 34]], [[1, 12], [13, 25], [26, 34]], 80, true, [
        {
          title: 'Un canon',
          text: [
            'La n.º 8, en Fa mayor y 3/4, es casi un canon: la izquierda toca lo mismo que la derecha un compás después y una octava más abajo. Si aprendes un fragmento de la derecha, ya conoces el que sigue de la izquierda.',
            'Arranca con un arpegio de Fa en corcheas y sigue con una bajada en semicorcheas. La primera parte acaba con una cadencia en Do mayor (compás 12); la segunda pasa por Re menor y Si♭, y la tercera vuelve a Fa.',
          ],
        },
      ], true),
    ],
  },
  {
    id: 'chopin',
    // Tresillos y alla breve (Ritmo 2), pedal (Pedal), anacrusa y corchea con puntillo (Álbumes para la juventud),
    // notas de adorno (Burgmüller 2).
    requires: ['burgmuller2', 'schumann', 'pedal', 'ritmo2', 'invenciones'],
    // RCM nivel 7: etapa 5 del plan.
    stage: 5,
    block: 'repertorio',
    title: 'Chopin: Preludio en Mi menor',
    description:
      'El Preludio Op. 28 n.º 4: una melodía casi quieta sobre acordes que cambian nota a nota. La primera pieza romántica de verdad.',
    lessons: [
      ...pieceLessons('ch4', 'preludio-mi-menor', 'Preludio en Mi menor', [[1, 5], [6, 9], [10, 13], [14, 17], [18, 21], [22, 26]], [[1, 13], [14, 26]], 48, false, [
        {
          title: 'Acordes que cambian nota a nota',
          text: [
            'Chopin escribió este preludio en 1839. La derecha canta una melodía casi quieta (Si-Do, Si-Do); la izquierda repite acordes en corcheas, y en casi cada cambio solo se mueve una nota, medio tono hacia abajo.',
            'El secreto es no levantar la mano: los dedos de las notas que se quedan siguen en su tecla y solo se mueve el que cambia. Prueba los tres primeros acordes con la izquierda, dedos 5-3-1: Mi menor (Sol-Si-Mi); baja el Sol a Fa♯ con el 5; luego el Mi a Re♯ con el 1.',
          ],
          notes: [
            { midis: [55, 59, 64], label: 'Sol-Si-Mi' },
            { midis: [54, 57, 64], label: 'Fa♯-La-Mi' },
            { midis: [54, 57, 63], label: 'Fa♯-La-Re♯' },
          ],
          play: true,
        },
        {
          title: 'Alla breve, Largo',
          text: [
            'El compás es ¢ (alla breve), como en Ritmo 2, pero el tempo es Largo: tan lento que conviene contar negras, «1 y 2 y 3 y 4 y», con las corcheas de la izquierda en cada número y cada «y».',
            'Hay dos tresillos de corchea en la derecha: «tre-si-llo», sin correr. Las corcheas de la izquierda, muy suaves y unidas; la melodía, por encima. Chopin pide pedal en cada cambio de acorde: úsalo como en la unidad del pedal, cambiándolo justo después de tocar el acorde nuevo.',
          ],
          rhythm: { pattern: '8 8 8 8 8t 8t 8t q', meter: 4, counts: ['1', 'y', '2', 'y', 'tre', 'si', 'llo', '4'], time: 'C|' },
        },
        {
          title: 'La nota tachada',
          text: [
            'En los compases 12 y 20 hay una nota de adorno pequeña, con una raya que la cruza: es una acciaccatura. Como las de Tendre fleur, no cuenta en el compás; la raya pide que sea lo más breve posible, casi a la vez que la nota grande.',
            'Aquí es un Si que cae enseguida sobre el La: un suspiro dentro de la melodía.',
          ],
          clef: 'treble',
          notes: [
            { midis: [71], label: 'adorno' },
            { midis: [69], label: 'a tiempo' },
          ],
          play: true,
        },
        {
          title: 'El final',
          text: [
            'En los dos últimos compases Chopin escribe los acordes de en medio en el pentagrama de abajo, pero se tocan con la derecha, junto con la melodía. La izquierda toca solo las octavas graves (Si, y al final Mi).',
          ],
        },
      ], true),
    ],
  },
  {
    id: 'elisa',
    // Pedal (Pedal), escala cromática (Cromática), 3/8 y 8va (Álbumes 4 y Burgmüller), tresillos.
    requires: ['album4', 'pedal', 'cromatica', 'sonatinas4', 'invenciones'],
    stage: 5,
    block: 'repertorio',
    title: 'Para Elisa',
    description:
      'La bagatela en La menor de Beethoven, la pieza de piano más conocida. Un rondó: el tema vuelve tres veces, con dos episodios distintos entre medias.',
    lessons: [
      ...pieceLessons('el', 'para-elisa', 'Para Elisa', [[1, 5], [6, 10], [11, 15], [16, 23], [24, 27], [28, 31], [32, 35], [36, 38], [61, 64], [65, 68], [69, 72], [73, 77], [78, 82]], [[1, 23], [24, 60], [61, 104]], null, false, [
        {
          title: 'Un tema que vuelve',
          text: [
            'Beethoven la escribió en 1810; se publicó cuarenta años después de su muerte. Es un rondó, A-B-A-C-A: el tema A (compases 1–23) vuelve igual en los compases 39–60 y 83–104. Por eso solo hay fragmentos para A y para los dos episodios: lo que vuelve, ya lo sabes. Míralo tú en la partitura antes de empezar: ese es el primer paso.',
            '«Poco moto» quiere decir con un poco de movimiento: sin prisa. 3/8, con anacrusa (aquí, el compás 1). El tema se pasa de una mano a otra: la izquierda sube el acorde en semicorcheas, calla con un silencio de semicorchea y la derecha sigue desde donde lo deja, sin que se note el cambio.',
            'La edición pide pedal en cada compás del tema: písalo con el bajo de la izquierda y levántalo justo antes del compás siguiente.',
          ],
        },
        {
          title: 'Los episodios',
          text: [
            'El primero (compases 24–38) pasa a Fa mayor y luego a Do. En los compases 24 y 25 hay una semicorchea con puntillo y una fusa: la fusa es la mitad de una semicorchea, y el par suena largo-corto. Los compases 31 a 34 van en fusas, ocho por corchea.',
            'El segundo (compases 61–82) empieza con acordes sobre un La repetido en la izquierda (una nota pedal), muy suave y creciendo. Después llegan tresillos de semicorcheas, tres en cada corchea, que suben en arpegio de La menor tres octavas (con 8va), y una bajada cromática: la escala cromática de la técnica.',
          ],
        },
      ], true),
    ],
  },
  {
    id: 'gymnopedie',
    requires: ['album4', 'pedal', 'invenciones'],
    stage: 5,
    block: 'repertorio',
    title: 'Gymnopédie n.º 1',
    description: 'Satie (1888): una melodía lenta y desnuda sobre dos acordes que se mecen. Todo el arte está en el sonido y el pedal.',
    lessons: [
      ...pieceLessons('gy', 'gymnopedie-1', 'Gymnopédie', [[1, 4], [5, 8], [9, 12], [13, 16], [17, 21], [22, 26], [27, 31], [32, 35], [36, 39], [72, 75], [76, 78]], [[1, 39], [40, 78]], 66, true, [
        {
          title: 'Lento y doloroso',
          text: [
            '«Lent et douloureux» es francés: lento y doloroso. Re mayor (Fa♯ y Do♯), 3/4, casi todo en pp (pianissimo). La izquierda toca un bajo en el primer tiempo y salta a un acorde en el segundo; la derecha canta por encima, como si nada tuviera prisa.',
            'El bajo suena todo el compás (la edición lo escribe como blanca con puntillo; aquí, como negra, porque lo sostiene el pedal). Písalo con cada bajo y cámbialo en el siguiente, como en la unidad del pedal. La edición escribe los acordes en el pentagrama de arriba; aquí van en el de abajo, que es la mano que los toca.',
            'La segunda mitad (compases 40–78) repite la primera hasta el compás 71 y cambia el final. Las ligaduras largas de los compases 9–12 son una sola nota que se sostiene cuatro compases.',
          ],
        },
      ], true),
    ],
  },
  {
    id: 'sonata49',
    // Forma sonata y tresillos (Sonatinas), alla breve (Ritmo 2), notas de adorno.
    requires: ['sonatinas4', 'ritmo2', 'burgmuller2', 'invenciones'],
    stage: 5,
    block: 'repertorio',
    title: 'Sonata Op. 49 n.º 2',
    description:
      'Beethoven, Sonata en Sol mayor: la «sonata fácil» que se toca en todos los conservatorios. Un Allegro en forma de sonata y un Tempo di Menuetto en rondó.',
    lessons: [
      ...pieceLessons('sb1', 'sonata-49-2-1', 'Allegro de la Sonata', [[1, 4], [5, 8], [9, 14], [15, 20], [21, 28], [29, 36], [37, 44], [45, 52], [53, 58], [59, 66], [67, 74], [75, 82], [83, 90], [91, 98], [99, 106], [107, 114], [115, 122]], [[1, 52], [53, 66], [67, 122]], 96, false, [
        {
          title: 'Una sonata de verdad',
          text: [
            'Beethoven publicó las dos sonatas Op. 49 en 1805 como «sonatas fáciles». Tiene la forma de las sonatinas, pero más grande: exposición (compases 1–52), desarrollo (53–66) y reexposición (67–122). Aquí la exposición no se repite.',
            '«Allegro, ma non troppo»: rápido, pero no demasiado. El compás es ¢, alla breve: se siente en dos, en blancas. El primer tema mezcla tresillos de corchea con corcheas normales; cuenta despacio hasta que los dos ritmos queden claros.',
            'La edición lleva algunos trinos y un grupeto (compás 12); aquí se toca la nota principal. Las apoyaturas están escritas como notas de adorno: se tocan a tiempo, rápidas, y caen sobre la nota grande.',
          ],
        },
      ], true),
      ...pieceLessons('sb2', 'sonata-49-2-2', 'Menuetto de la Sonata', [[1, 5], [6, 9], [10, 13], [14, 17], [18, 21], [22, 25], [26, 29], [30, 33], [34, 37], [38, 41], [42, 45], [46, 48], [69, 72], [73, 76], [77, 81], [82, 87], [108, 111], [112, 115], [116, 121]], [[1, 48], [49, 87], [88, 121]], 96, false, [
        {
          title: 'Tempo di Menuetto',
          text: [
            'A tiempo de minueto: tres pulsos tranquilos, con gracia. Es un rondó: el tema (compases 1–21) vuelve en los compases 49 y 88, y entre medias hay dos episodios. Su melodía le gustó tanto a Beethoven que la volvió a usar en su Septimino, Op. 20.',
            'El ritmo de corchea con puntillo y semicorchea es el alma del tema: largo-corto, sin convertirlo en tresillo. En el primer episodio, la izquierda arranca sus escalas tras un silencio de semicorchea. El episodio de los compases 69–87 pasa a Do mayor: la edición cambia la armadura; aquí se mantiene la de Sol y los Fa llevan becuadro (♮).',
          ],
        },
      ], true),
    ],
  },
  {
    id: 'canciones5',
    // Acompañar a dos manos (Canciones 4), Mi♭ mayor (Escalas 3), pedal.
    requires: ['canciones4', 'escalas3', 'pedal'],
    stage: 5,
    block: 'canciones',
    title: 'Canciones para piano y voz',
    description:
      'Partituras de canción como las que se venden: la voz arriba, con su letra, y la parte de piano debajo. La app canta y tú acompañas. Y cuando la parte de piano es difícil, se simplifica.',
    lessons: [
      {
        id: 'cv-l1',
        title: 'Heidenröslein, compases 1–8',
        description: 'Cada mano y luego juntas, mientras la app canta la voz.',
        intro: [
          {
            title: 'Leer piano y voz',
            text: [
              'Una partitura de canción tiene tres pentagramas por sistema. El de arriba, con la letra debajo, es la voz: no lo tocas, lo canta quien canta (aquí, la app). Los dos de abajo, unidos por la llave, son el piano: los de siempre.',
              'Mira la voz aunque no la toques: así sabes por dónde va la canción y puedes esperar a quien canta. A veces el piano dobla la melodía; otras, como aquí, solo la acompaña.',
            ],
          },
          {
            title: 'Heidenröslein',
            text: [
              'Schubert le puso música en 1815 a un poema de Goethe: un muchacho ve una rosa en el campo («Röslein auf der Heiden»). Sol mayor, 2/4, «Lieblich» (alemán: amable, dulce), pp (pianissimo).',
              'Es el acompañamiento de muchas canciones: la izquierda toca el bajo en cada tiempo y la derecha el acorde a contratiempo, en la segunda corchea. Que el acorde quede ligero, sin tapar la voz.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['heidenroslein@1-4:right', 'heidenroslein@1-4:left', 'heidenroslein@1-4', 'heidenroslein@5-8:right', 'heidenroslein@5-8:left', 'heidenroslein@5-8'],
        bpm: null,
        prepare: false,
        length: 6,
      },
      {
        id: 'cv-l2',
        title: 'Heidenröslein, compases 9–16',
        description: 'Los calderones, el final del piano solo y sus notas de adorno.',
        intro: [
          {
            title: 'Esperar a quien canta',
            text: [
              'En los compases 10 y 12 hay un calderón en la voz y en el piano: quien canta sostiene la nota lo que quiera, y el piano espera para seguir juntos. Con la app, espera a que termine la nota.',
              'Los compases 15 y 16 son del piano solo, cuando la voz ya acabó. El sf (sforzando) es un acento en una sola nota; en el último compás, una semicorchea con puntillo y una fusa (la mitad de una semicorchea): largo-corto.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['heidenroslein@9-12:right', 'heidenroslein@9-12:left', 'heidenroslein@9-12', 'heidenroslein@13-16:right', 'heidenroslein@13-16:left', 'heidenroslein@13-16'],
        bpm: null,
        prepare: false,
        length: 6,
      },
      {
        id: 'cv-l3',
        title: 'Heidenröslein entera',
        description: 'Las dos manos y la voz, a tu ritmo.',
        type: 'piece',
        pieces: ['heidenroslein'],
        bpm: null,
        prepare: false,
        length: 1,
      },
      {
        id: 'cv-l4',
        title: 'Canción de cuna, compases 1–10',
        description: 'Cada mano y luego juntas, mientras la app canta.',
        intro: [
          {
            title: 'La canción de cuna de Brahms',
            text: [
              'Brahms la escribió en 1868 para el hijo de una amiga. La letra es popular: «Guten Abend, gut’ Nacht» (buenas noches), «mañana temprano, si Dios quiere, te volverás a despertar». «Zart bewegt» es alemán: con un movimiento tierno.',
              'Mi♭ mayor (Si♭, Mi♭ y La♭), 3/4 y anacrusa (el compás 1). La izquierda: un Mi♭ grave en cada primer tiempo y dos notas más arriba. La derecha: acordes que empiezan a contratiempo y se ligan, como un balanceo. La voz entra al final del compás 3.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['cuna-brahms@1-5:right', 'cuna-brahms@1-5:left', 'cuna-brahms@1-5', 'cuna-brahms@6-10:right', 'cuna-brahms@6-10:left', 'cuna-brahms@6-10'],
        bpm: null,
        prepare: false,
        length: 6,
      },
      {
        id: 'cv-l5',
        title: 'Canción de cuna, compases 11–19',
        description: 'La segunda mitad, con el mismo balanceo. Cada mano y luego juntas.',
        type: 'piece',
        pieces: ['cuna-brahms@11-15:right', 'cuna-brahms@11-15:left', 'cuna-brahms@11-15', 'cuna-brahms@16-19:right', 'cuna-brahms@16-19:left', 'cuna-brahms@16-19'],
        bpm: null,
        prepare: false,
        length: 6,
      },
      {
        id: 'cv-l6',
        title: 'Canción de cuna entera',
        description: 'Las dos manos y la voz, a tu ritmo.',
        type: 'piece',
        pieces: ['cuna-brahms'],
        bpm: null,
        prepare: false,
        length: 1,
      },
      {
        id: 'cv-l7',
        title: 'Canción de cuna, a tempo',
        description: 'Quien canta no espera: la app canta a tempo con el metrónomo, aunque falles.',
        type: 'piece',
        pieces: ['cuna-brahms'],
        bpm: 72,
        prepare: false,
        length: 1,
      },
      {
        id: 'cv-l8',
        title: 'Simplificar un arreglo',
        description: 'La melodía con la derecha y los acordes en vals con la izquierda.',
        intro: [
          {
            title: 'Cuando la parte de piano es difícil',
            text: [
              'Muchas partituras de piano y voz traen el cifrado encima, y si no, se saca de la parte de piano: qué acorde suena en cada compás. Con él puedes simplificar: la melodía de la voz con la derecha y los acordes con la izquierda, en el patrón que ya conoces.',
              'Aquí, la canción de cuna con sus tres acordes: Mi♭ (Eb), La♭ (Ab) y Si♭ con séptima (Bb7). Vals: la fundamental en el primer tiempo y el acorde en el segundo y el tercero. Es el arreglo para tocarla tú solo, cantando o no.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['cuna-simple'],
        bpm: null,
        prepare: true,
        length: 1,
      },
    ],
  },
  {
    id: 'mantenimiento',
    requires: ['arpegios4', 'melodicas', 'cromatica', 'menores4'],
    stage: 5,
    block: 'tecnica',
    title: 'Técnica de mantenimiento',
    description:
      'Ya tienes todas las escalas y arpegios. Ahora se mantienen: un poco cada día, más rápido que en su unidad y sin tensión.',
    lessons: [
      {
        id: 'mt-l1',
        title: 'Las doce mayores a 80',
        description: 'Manos juntas, dos octavas, una nota por pulso.',
        intro: [
          {
            title: 'Mantener, no aprender',
            text: [
              'En esta etapa la técnica sale sobre todo de tus piezas: el pasaje difícil de una pieza es tu ejercicio de ese día. Las escalas y los arpegios se mantienen con una rutina corta, como piden los exámenes del RCM: unos diez minutos, un grupo de tonalidades cada día.',
              'Sube el tempo de 4 en 4 solo cuando salga limpio y con la mano suelta. Si notas tensión en la muñeca, el antebrazo o los hombros, para y baja el tempo: tocar más tiempo sin lesionarse depende de eso. Para entender por qué, el plan recomienda «What Every Pianist Needs to Know About the Body», de Thomas Mark.',
            ],
          },
        ],
        type: 'scale',
        scales: (['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'] as const).map((tonic) => ({ tonic, hand: 'both' as const })),
        octaves: 2,
        bpm: 80,
        length: 12,
      },
      {
        id: 'mt-l2',
        title: 'Diez menores armónicas a 80',
        description: 'Manos juntas, dos octavas.',
        type: 'scale',
        scales: (['A', 'E', 'B', 'F#', 'C#', 'G#', 'D', 'G', 'C', 'F'] as const).map((tonic) => ({ tonic, hand: 'both' as const, minor: 'harmonic' as const })),
        octaves: 2,
        bpm: 80,
        length: 10,
      },
      {
        id: 'mt-l3',
        title: 'Siete menores melódicas a 80',
        description: 'Manos juntas: suben con el 6.º y el 7.º grado altos y bajan como la natural.',
        type: 'scale',
        scales: (['A', 'E', 'B', 'D', 'G', 'C', 'F'] as const).map((tonic) => ({ tonic, hand: 'both' as const, minor: 'melodic' as const })),
        octaves: 2,
        bpm: 80,
        length: 7,
      },
      {
        id: 'mt-l4',
        title: 'Los doce arpegios a 96',
        description: 'Mayores y menores, manos juntas, dos octavas.',
        type: 'scale',
        arpeggio: true,
        scales: (['C', 'A', 'G', 'E', 'F', 'D'] as const).flatMap((tonic) => [
          { tonic, hand: 'both' as const },
          { tonic, hand: 'both' as const, minor: true },
        ]),
        bpm: 96,
        length: 12,
      },
      {
        id: 'mt-l5',
        title: 'Las doce mayores a 100',
        description: 'El círculo entero, un poco más deprisa. Solo si a 80 te salen limpias.',
        type: 'scale',
        scales: (['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'] as const).map((tonic) => ({ tonic, hand: 'both' as const })),
        octaves: 2,
        bpm: 100,
        length: 12,
      },
    ],
  },
  // --- Etapa 6, «Para seguir», el camino popular: acordes con tensiones, voicings y acompañamiento por estilos.
  // Fuentes: Mark Levine, The Jazz Piano Book (shells, voicings sin fundamental, ii–V–I); Mark Harrison, Contemporary
  // Music Theory y su método de blues (tensiones, shuffle); Jovino Santos Neto (bossa nova); el patrón clásico del bolero.
  {
    id: 'tensiones',
    requires: ['canciones5'],
    stage: 6,
    block: 'canciones',
    title: 'Acordes con tensiones',
    description:
      'Los acordes del cifrado popular y del jazz: con sexta, semidisminuidos, disminuidos, con novena y con trecena.',
    lessons: [
      {
        id: 't6-l1',
        title: 'Acordes con sexta: C6 y Am6',
        description: 'El acorde más la sexta, un tono por encima de la quinta.',
        intro: [
          {
            title: 'El cifrado popular',
            text: [
              'En los cancioneros y en el jazz los acordes llevan más notas que la tríada: el cifrado las dice con números. Ya conoces 7, maj7 y m7. Aquí vienen los demás.',
              'Un 6 suma la sexta: C6 = Do–Mi–Sol–La. Suena dulce y estable, y por eso se usa como acorde final en vez de Cmaj7, sobre todo cuando la melodía termina en la tónica. Am6 = La–Do–Mi–Fa♯: el acorde menor con la sexta mayor.',
              'Como en las séptimas, la quinta se puede omitir. Tócalos.',
            ],
            notes: [
              { midis: [48, 52, 55, 57], label: 'C6' },
              { midis: [45, 48, 52, 54], label: 'Am6' },
              { midis: [48, 52, 55, 59], label: 'Cmaj7' },
            ],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'symbol',
        symbols: ['C6', 'F6', 'G6', 'Am6', 'Dm6', 'Cmaj7'],
        range: [36, 84],
        length: 10,
      },
      {
        id: 't6-l2',
        title: 'Semidisminuido y disminuido',
        description: 'm7♭5 y °7: los acordes de séptima con la quinta disminuida.',
        intro: [
          {
            title: 'Con la quinta disminuida',
            text: [
              'm7♭5 (semidisminuido, a veces escrito ø) es un m7 con la quinta un semitono más baja: Bm7♭5 = Si–Re–Fa–La. Es el acorde de séptima del VII grado de la escala mayor, y el ii de las tonalidades menores.',
              '°7 (disminuido con séptima, también dim7) son terceras menores, de tres semitonos, una sobre otra: B°7 = Si–Re–Fa–La♭. Suena tenso y lleva hacia el acorde que está un semitono más arriba.',
              'Aquí la quinta no se omite: es lo que los distingue. Tócalos.',
            ],
            notes: [
              { midis: [47, 50, 53, 57], label: 'Bm7♭5' },
              { midis: [47, 50, 53, 56], label: 'B°7' },
              { midis: [48, 52, 55], label: 'C' },
            ],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'symbol',
        symbols: ['Bm7b5', 'F#m7b5', 'Em7b5', 'Bdim7', 'C#dim7', 'G#dim7'],
        range: [36, 84],
        length: 10,
      },
      {
        id: 't6-l3',
        title: 'Acordes con novena',
        description: 'add9, maj9, m9 y 9: la segunda, una octava más arriba.',
        intro: [
          {
            title: 'Las tensiones',
            text: [
              'Las notas que se añaden por encima de la séptima se llaman tensiones: la novena (9), la oncena (11) y la trecena (13). Son la segunda, la cuarta y la sexta, una octava más arriba, y dan el color del jazz y de la balada moderna.',
              'add9 suma la novena a la tríada, sin séptima: Cadd9 = Do–Mi–Sol–Re. maj9, m9 y 9 la suman a los acordes de séptima: Dm9 = Re–Fa–La–Do–Mi. La quinta se omite.',
              'Las notas ya no caben en una octava: tócalas abiertas o repartidas entre las dos manos, por ejemplo la fundamental con la izquierda y las demás con la derecha.',
            ],
            notes: [
              { midis: [48, 52, 55, 62], label: 'Cadd9' },
              { midis: [38, 53, 60, 64], label: 'Dm9' },
              { midis: [36, 52, 59, 62], label: 'Cmaj9' },
            ],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'symbol',
        symbols: ['Cadd9', 'Fadd9', 'Cmaj9', 'Fmaj9', 'Dm9', 'Am9', 'G9', 'C9'],
        range: [36, 84],
        length: 10,
      },
      {
        id: 't6-l4',
        title: 'La trecena, y todos juntos',
        description: 'G13 y un repaso de los acordes de la unidad.',
        intro: [
          {
            title: 'El acorde con trecena',
            text: [
              '13 es un acorde de séptima de dominante (como G7) con la trecena: la sexta, una octava más arriba. G13 = Sol–Si–Fa–Mi, con la novena (La) si quieres. Es el V más usado en el jazz.',
              'Lo que tiene que sonar: fundamental, tercera, séptima y trecena. La quinta y la novena son opcionales.',
            ],
            notes: [
              { midis: [43, 53, 59, 64], label: 'G13' },
              { midis: [36, 52, 59, 62], label: 'Cmaj9' },
            ],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'symbol',
        symbols: ['G13', 'C13', 'F13', 'D13', 'Dm9', 'Cmaj9', 'Bm7b5', 'C6'],
        range: [36, 84],
        length: 12,
      },
    ],
  },
  {
    id: 'voicings',
    requires: ['tensiones'],
    stage: 6,
    block: 'canciones',
    title: 'Voicings: shells y sin fundamental',
    description:
      'Cómo colocan los acordes los pianistas de jazz y de música popular: la melodía arriba, el acorde reducido a sus notas esenciales debajo.',
    lessons: [
      {
        id: 'vo-l1',
        title: 'Shells: Auld Lang Syne, primera mitad',
        description: 'La melodía con la derecha y el acorde reducido a dos notas con la izquierda.',
        intro: [
          {
            title: 'Las voces guía',
            text: [
              'La tercera y la séptima dicen qué acorde es: mayor o menor, maj7 o 7. Se llaman voces guía. La quinta casi no aporta, y la fundamental la puede tocar el bajo.',
              'Un shell (cáscara) es el acorde reducido a la fundamental y una voz guía: la fundamental con la séptima o con la tercera (Mark Levine, The Jazz Piano Book). Con la izquierda deja libre la derecha para la melodía, y suena limpio aunque el acorde sea complejo.',
              'Aquí: la melodía con la derecha, como está escrita, y en cada letra el shell con la izquierda. Valen la séptima o la tercera; en F6, la sexta o la tercera.',
            ],
            notes: [
              { midis: [41, 52, 60], label: 'Fmaj7' },
              { midis: [43, 53, 58], label: 'Gm7' },
              { midis: [36, 46, 55], label: 'C7' },
              { midis: [41, 50, 53], label: 'F6' },
            ],
            play: true,
          },
        ],
        type: 'piece',
        pieces: ['auld-lang-syne-septimas@1-9'],
        bpm: null,
        prepare: false,
        length: 1,
      },
      {
        id: 'vo-l2',
        title: 'Shells: Auld Lang Syne entera',
        description: 'La segunda mitad y después la canción entera.',
        type: 'piece',
        pieces: ['auld-lang-syne-septimas@10-17', 'auld-lang-syne-septimas'],
        bpm: null,
        prepare: false,
        length: 2,
      },
      {
        id: 'vo-l3',
        title: 'ii–V–I sin fundamental',
        description: 'Dm9–G13–Cmaj9 con la izquierda, sin la fundamental.',
        intro: [
          {
            title: 'El ii–V–I',
            text: [
              'La progresión más común del jazz y de mucha música popular es ii–V–I: en Do mayor, Dm7–G7–Cmaj7. Con tensiones: Dm9–G13–Cmaj9.',
              'Cuando un bajista toca la fundamental, el pianista no la necesita: toca tercera, séptima y tensiones, cerca del Do central (con la nota de abajo entre Do3 y Do4). Son los voicings sin fundamental (rootless) de Levine.',
              'Mira cómo se mueven las voces: Fa–Do–Mi, Fa–Si–Mi, Mi–Si–Re. Cada nota va a la más cercana del acorde siguiente; la séptima de un acorde baja un semitono a la tercera del siguiente (Do → Si, Fa → Mi). Así se encadenan los acordes sin saltos.',
              'Aquí no hay melodía: es una tabla de acordes, como las de los libros de jazz. Toca cada acorde sin la fundamental, con cualquier orden de sus notas.',
            ],
            notes: [
              { midis: [53, 60, 64], label: 'Dm9' },
              { midis: [53, 59, 64], label: 'G13' },
              { midis: [52, 59, 62], label: 'Cmaj9' },
            ],
            play: true,
          },
        ],
        type: 'piece',
        pieces: ['ii-v-i@1-4'],
        bpm: null,
        prepare: false,
        length: 1,
      },
      {
        id: 'vo-l4',
        title: 'ii–V–I en Fa y en Si♭',
        description: 'La misma progresión, en otras dos tonalidades.',
        intro: [
          {
            title: 'En todas las tonalidades',
            text: [
              'El ii–V–I se practica en todas las tonalidades: los temas cambian de tonalidad con él. En Fa: Gm9–C13–Fmaj9. En Si♭: Cm9–F13–B♭maj9. Busca el mismo movimiento de voces: la séptima baja un semitono.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['ii-v-i@5-8', 'ii-v-i@9-12'],
        bpm: null,
        prepare: false,
        length: 2,
      },
      {
        id: 'vo-l5',
        title: 'ii–V–I a tempo',
        description: 'Las tres tonalidades seguidas, con metrónomo.',
        type: 'piece',
        pieces: ['ii-v-i'],
        bpm: 72,
        prepare: false,
        length: 1,
      },
    ],
  },
  {
    id: 'estilos',
    requires: ['canciones5'],
    stage: 6,
    block: 'canciones',
    title: 'Acompañar por estilos',
    description:
      'El mismo cifrado suena distinto según el estilo: balada, bolero, bossa nova y blues. Tú acompañas y la app canta.',
    lessons: [
      {
        id: 'es-l1',
        title: 'Balada: Red River Valley',
        description: 'La izquierda en corcheas, el acorde con la derecha.',
        intro: [
          {
            title: 'El estilo balada',
            text: [
              'El acompañamiento de la balada pop: la izquierda toca corcheas, fundamental–quinta–octava–quinta, y la derecha el acorde en los tiempos 1 y 3, mientras la izquierda sigue. Sin tercera en la izquierda: abajo suena turbio.',
              'Con G: Sol2–Re3–Sol3–Re3 y el acorde Sol–Si–Re con la derecha. Que la izquierda fluya, sin acentos, y que el acorde de la derecha suene suave, debajo de la voz.',
            ],
            notes: [
              { midis: [43, 55, 59, 62], label: 'G' },
              { midis: [50], label: 'Re' },
              { midis: [55], label: 'Sol' },
              { midis: [50], label: 'Re' },
            ],
            play: true,
          },
        ],
        type: 'piece',
        pieces: ['rio-rojo-balada'],
        bpm: null,
        prepare: false,
        length: 1,
      },
      {
        id: 'es-l2',
        title: 'Balada a tempo',
        description: 'Red River Valley con metrónomo.',
        type: 'piece',
        pieces: ['rio-rojo-balada'],
        bpm: 66,
        prepare: false,
        length: 1,
      },
      {
        id: 'es-l3',
        title: 'Bolero: Bella ciao',
        description: 'El patrón clásico: bajo, acorde, acorde; bajo, acorde, bajo, acorde.',
        intro: [
          {
            title: 'El bolero',
            text: [
              'El bolero nació en Cuba en el siglo XIX y se cantó en toda América Latina. Su acompañamiento clásico, en 4/4, tiene dos células. La primera, una síncopa: el bajo en la primera corchea y el acorde en la negra y la corchea siguientes. La segunda, cuatro corcheas: bajo, acorde, bajo, acorde.',
              'Los bajos se alternan: el principal, la fundamental, y el secundario, la quinta. En la segunda célula el primer bajo es la fundamental y el segundo, la quinta. El bajo con la izquierda; el acorde con la derecha.',
              'Con Dm: Re (bajo), Re–Fa–La (acorde, negra), acorde; Re, acorde, La (quinta), acorde.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['bella-ciao-bolero'],
        bpm: null,
        prepare: false,
        length: 1,
      },
      {
        id: 'es-l4',
        title: 'Bolero a tempo',
        description: 'Bella ciao en bolero, con metrónomo.',
        type: 'piece',
        pieces: ['bella-ciao-bolero'],
        bpm: 72,
        prepare: false,
        length: 1,
      },
      {
        id: 'es-l5',
        title: 'Bossa nova: Michael, con séptimas',
        description: 'El bajo en 1 y 3; el acorde con la derecha, a la vez.',
        intro: [
          {
            title: 'La bossa nova',
            text: [
              'La bossa nova nació en Río de Janeiro a finales de los años 50, del samba. Sus acordes son de séptima y con tensiones, por eso Michael viene rearmonizada: Cmaj7, Am7, Dm7–G7 y C6 al final.',
              'La izquierda hace de bombo (surdo): sin síncopa, la fundamental en el tiempo 1 y la quinta en el 3. La derecha, primero, toca el acorde a la vez que el bajo, en 1 y en 3 (así lo enseña Jovino Santos Neto: por capas).',
              'Con Cmaj7: Do2 con Si–Do–Mi (en la posición que quieras); luego Sol2 con el mismo acorde.',
            ],
            notes: [
              { midis: [36, 59, 60, 64], label: 'Cmaj7' },
              { midis: [43, 59, 60, 64], label: 'Cmaj7, Sol en el bajo' },
            ],
            play: true,
          },
        ],
        type: 'piece',
        pieces: ['michael-bossa'],
        bpm: null,
        prepare: false,
        length: 1,
      },
      {
        id: 'es-l6',
        title: 'Bossa nova con síncopas',
        description: 'La derecha añade el acorde justo después del 2 y justo antes del 4.',
        intro: [
          {
            title: 'La segunda capa',
            text: [
              'Ahora la derecha añade dos acordes a contratiempo: en la corchea justo después del tiempo 2 y en la corchea justo antes del 4 (después del 3). Son cortos y ligeros: el balanceo de la bossa nova sale de ahí.',
              'El bajo no cambia: fundamental en 1, quinta en 3. Cuenta «1 y 2 y 3 y 4 y»: los acordes caen en 1, «y» del 2, 3 y «y» del 3.',
            ],
          },
        ],
        type: 'piece',
        pieces: ['michael-bossa-sincopas'],
        bpm: null,
        prepare: false,
        length: 1,
      },
      {
        id: 'es-l7',
        title: 'Bossa nova a tempo',
        description: 'Con las síncopas y metrónomo.',
        type: 'piece',
        pieces: ['michael-bossa-sincopas'],
        bpm: 80,
        prepare: false,
        length: 1,
      },
      {
        id: 'es-l8',
        title: 'Blues de 12 compases',
        description: 'La forma del blues y el shuffle con la izquierda.',
        intro: [
          {
            title: 'El blues',
            text: [
              'El blues de doce compases es una forma fija: cuatro compases de I, dos de IV, dos de I, uno de V, uno de IV, uno de I y uno de V para volver a empezar. En Do: C7, F7 y G7. Los tres acordes llevan séptima de dominante, aunque no sean el V.',
              'La izquierda toca el shuffle, la base del boogie-woogie y del rock and roll: fundamental y quinta, dos veces, y fundamental y sexta, dos veces. Con C7: Do–Sol, Do–Sol, Do–La, Do–La. En cada acorde, lo mismo desde su fundamental.',
              'Aquí va en negras. Los pianistas de blues lo tocan en corcheas «swing», largas y cortas, cuando ya sale solo.',
            ],
            notes: [
              { midis: [36, 43], label: 'Do–Sol' },
              { midis: [36, 43], label: 'Do–Sol' },
              { midis: [36, 45], label: 'Do–La' },
              { midis: [36, 45], label: 'Do–La' },
            ],
            play: true,
          },
        ],
        type: 'piece',
        pieces: ['blues-do'],
        bpm: null,
        prepare: false,
        length: 1,
      },
      {
        id: 'es-l9',
        title: 'Blues a tempo, en Do y en Fa',
        description: 'El shuffle con metrónomo, y la misma forma en Fa.',
        type: 'piece',
        pieces: ['blues-do', 'blues-fa'],
        bpm: 96,
        prepare: false,
        length: 2,
      },
    ],
  },
  // --- Etapa 6, el camino clásico: obras grandes de dominio público (Mutopia), comprobadas con su MIDI.
  {
    id: 'mozart545',
    requires: ['sonata49'],
    stage: 6,
    block: 'repertorio',
    title: 'Mozart: Sonata K. 545',
    description:
      'La sonata que Mozart apuntó en su catálogo como «para principiantes»: tres movimientos, Allegro, Andante y Rondó, con escalas, bajo de Alberti y melodías cantables.',
    lessons: [
      ...pieceLessons('mz1', 'k545-1', 'Allegro de la K. 545', [[1, 4], [5, 8], [9, 12], [13, 17], [18, 21], [22, 25], [26, 28], [29, 32], [33, 36], [37, 41], [42, 45], [46, 49], [50, 53], [54, 58], [59, 62], [63, 66], [67, 70], [71, 73]], [[1, 28], [29, 41], [42, 73]], 100, false, [
        {
          title: 'Una sonata «para principiantes»',
          text: [
            'Mozart la escribió en 1788 y la anotó en su catálogo como «una pequeña sonata para principiantes». Hoy se conoce como «Sonata facile» y la tocan casi todos los pianistas.',
            'Forma sonata: exposición (compases 1–28), desarrollo (29–41) y reexposición (42–73). Mira la reexposición: el primer tema vuelve en Fa mayor, no en Do. Es poco habitual, y por eso la izquierda lleva la melodía unos compases.',
            'Lo que pide: escalas de semicorcheas parejas (compases 5–12), un bajo de Alberti que no tape la melodía y apoyaturas rápidas. Los trinos de la edición se tocan aquí como la nota principal.',
          ],
        },
      ], true),
      ...pieceLessons('mz2', 'k545-2', 'Andante de la K. 545', [[1, 4], [5, 8], [9, 12], [13, 16], [17, 20], [21, 24], [25, 28], [29, 32], [33, 36], [37, 40], [41, 44], [45, 48], [64, 68], [69, 74]], [[1, 32], [33, 48], [49, 74]], 72, false, [
        {
          title: 'Andante',
          text: [
            'Andante: al paso, tranquilo. La derecha canta y la izquierda acompaña con un bajo de Alberti en semicorcheas, muy suave y parejo.',
            'Sol mayor, 3/4. La parte central (compases 33–48) pasa a Sol menor: la armadura no cambia, así que mira los bemoles escritos (Si♭ y Mi♭). Los compases 49–63 repiten el principio.',
          ],
        },
      ], true),
      ...pieceLessons('mz3', 'k545-3', 'Rondó de la K. 545', [[1, 5], [6, 9], [10, 13], [14, 17], [18, 21], [22, 25], [26, 29], [30, 33], [34, 37], [38, 41], [42, 45], [46, 49], [50, 52], [61, 64], [65, 68], [69, 74]], [[1, 21], [22, 52], [53, 74]], 88, false, [
        {
          title: 'Rondó',
          text: [
            'Allegretto: algo rápido, con gracia. 2/4 y anacrusa (el compás 1). Es un rondó: el tema vuelve entre episodios; la segunda vez que vuelve (compases 53–60) es igual al principio.',
            'Las terceras de la derecha y los acordes de la izquierda van ligeros, casi staccato. En el episodio en La menor la izquierda se mueve en semicorcheas: que no corra.',
          ],
        },
      ], true),
    ],
  },
  {
    id: 'sinfonias',
    requires: ['invenciones'],
    stage: 6,
    block: 'repertorio',
    title: 'Bach: Sinfonías a tres voces',
    description:
      'Después de las Invenciones a dos voces, tres: dos voces en una mano y la tercera en la otra. La n.º 1 en Do mayor y la n.º 2 en Do menor.',
    lessons: [
      ...pieceLessons('sf1', 'sinfonia-1', 'Sinfonía n.º 1', [[1, 4], [5, 8], [9, 12], [13, 16], [17, 21]], [[1, 11], [12, 21]], 60, true, [
        {
          title: 'Tres voces',
          text: [
            'Bach escribió las quince Sinfonías junto a las Invenciones, en 1723, para aprender «a tocar limpiamente no solo dos, sino tres voces» y a conseguir un modo de tocar cantabile, como dice su prólogo.',
            'Ahora una mano lleva dos voces a la vez: una sostiene una nota larga mientras la otra se mueve. En la partitura se ven como acordes con una ligadura en la nota que se sostiene: esa no se vuelve a tocar, se mantiene con el dedo hasta que termina. Es lo difícil de esta música, y lo que la hace sonar.',
            'La n.º 1: Do mayor, el tema es una escala de semicorcheas que pasa de voz en voz, a veces boca abajo. Busca dónde entra en cada voz antes de tocar.',
          ],
        },
      ], true),
      ...pieceLessons('sf2', 'sinfonia-2', 'Sinfonía n.º 2', [[1, 4], [5, 8], [9, 12], [13, 16], [17, 20], [21, 24], [25, 28], [29, 32]], [[1, 16], [17, 32]], 66, true, [
        {
          title: 'La Sinfonía en Do menor',
          text: [
            'Do menor (Si♭, Mi♭ y La♭; el Si natural es la sensible) y 12/8: cuatro pulsos de negra con puntillo, cada uno con tres corcheas. Se siente en cuatro, como una danza lenta.',
            'Las voces imitan el tema con corcheas legato y notas largas ligadas. En los compases con ligaduras, sostén la nota larga mientras la otra voz de la misma mano sigue.',
          ],
        },
      ], true),
    ],
  },
  {
    id: 'debussy',
    requires: ['sonata49'],
    stage: 6,
    block: 'repertorio',
    title: 'Debussy: Arabesque n.º 1',
    description:
      'Una pieza temprana de Debussy: arpegios en tresillos que pasan de una mano a otra, melodías que flotan encima y tres cambios de tonalidad.',
    lessons: [
      ...pieceLessons('ar', 'arabesque-1', 'Arabesque n.º 1', [[1, 5], [6, 10], [11, 16], [17, 21], [22, 26], [27, 32], [33, 38], [39, 42], [43, 46], [47, 50], [51, 54], [55, 58], [59, 62], [63, 66], [67, 70], [71, 76], [77, 82], [83, 88], [89, 94], [95, 100], [101, 107]], [[1, 38], [39, 70], [71, 107]], 66, false, [
        {
          title: 'Arabesque',
          text: [
            'Debussy la escribió joven, hacia 1890. Una arabesca es un adorno de líneas curvas que se enlazan: así son los arpegios en tresillos que suben y bajan, repartidos entre las dos manos. Lo que toca una mano lo continúa la otra, sin que se note el paso.',
            '«Andantino con moto»: un poco rápido, con movimiento, y siempre flexible. Tiene tres partes: Mi mayor (compases 1–38), una parte central más lenta, «Tempo rubato», en La mayor que pasa a Do mayor (39–70), y la vuelta al principio en Mi mayor (71–107). La armadura cambia en cada parte: mírala al empezar cada fragmento. El compás 94 es de 2/4, solo dos pulsos.',
            'Desde el primer compás hay tresillos con una negra dentro: la negra de tresillo vale dos corcheas del tresillo (y su silencio, igual). Desde el compás 6, la derecha toca corcheas normales contra los tresillos de la izquierda: dos contra tres. Las dos manos empiezan juntas; la segunda corchea cae justo entre la segunda y la tercera nota del tresillo. Practica cada mano sola, despacio, y luego júntalas sin acelerar.',
          ],
        },
      ], true),
    ],
  },
  {
    id: 'nocturno',
    requires: ['chopin', 'sonata49'],
    stage: 6,
    block: 'repertorio',
    title: 'Chopin: Nocturno Op. 9 n.º 2',
    description:
      'El nocturno más conocido de Chopin: una melodía que canta como una voz sobre un vals lento de la izquierda, adornada cada vez que vuelve, y una cadencia libre al final.',
    lessons: [
      ...pieceLessons('nc', 'nocturno-9-2', 'Nocturno', [[1, 3], [4, 5], [6, 7], [8, 9], [10, 11], [12, 13], [14, 15], [16, 17], [18, 19], [20, 21], [22, 23], [24, 25], [26, 27], [28, 29], [30, 31], [32, 32], [33, 41], [42, 43]], [[1, 13], [14, 25], [26, 43]], 50, false, [
        {
          title: 'Un nocturno',
          text: [
            'Chopin publicó sus tres Nocturnos Op. 9 en 1832. Un nocturno es una pieza de noche, tranquila: la derecha canta una melodía larga, como una cantante de ópera, y la izquierda acompaña con un bajo y dos acordes, como un vals lento.',
            '«Andante», en 12/8: cuatro pulsos de negra con puntillo, cada uno con tres corcheas. La melodía vuelve varias veces, cada vez más adornada: es lo que hacían los cantantes con las arias.',
            'Grupos irregulares: en el compás 19, cuatro corcheas en el tiempo de tres (llevan un 4 encima); en el 30, ocho semicorcheas en el tiempo de seis (llevan un 8). Reparte las notas por igual en ese tiempo, sin apurar al final. Hay también tresillos de fusas (compases 17 y 25): tres fusas en el tiempo de dos. Y figuras con puntillo pequeñas: la semicorchea con puntillo seguida de una fusa (compases 11 y 14), y un silencio de fusa en el compás 31.',
            'Las notas pequeñas son notas de adorno: rápidas, justo antes de la nota grande. Los trinos, mordentes y grupetos de la edición se tocan aquí como la nota principal.',
            'El compás 33 es una cadencia, «senza tempo»: sin compás fijo, por eso no lleva indicación de compás. La derecha repite cuatro notas (Do♭, Si♭, Do, La) cada vez más rápido y fuerte y luego se apaga. Con metrónomo se cuenta como está escrito; tocándola sola puedes darle libertad. Los calderones (𝄐) alargan la nota a tu gusto.',
          ],
        },
      ], true),
    ],
  },
  {
    id: 'funciones',
    requires: ['acordes', 'armaduras'],
    // Etapa 2 del plan: leer el cifrado antes de acompañar canciones.
    stage: 2,
    block: 'teoria',
    title: 'Cifrado y funciones',
    description:
      "Leer cifrados (C, Am, G7) y los acordes de cada tonalidad por su grado (I, IV, V, V7, vi), como en Alfred's Essentials of Music Theory: lo que hace falta para acompañar canciones.",
    lessons: [
      {
        id: 'fn-l1',
        title: 'El cifrado: mayores y menores',
        description: 'C, F, G, Am, Dm, Em: la letra es la fundamental; la «m», menor. En cualquier inversión.',
        intro: [
          {
            title: 'Qué es el cifrado',
            text: [
              'En los cancioneros y en la música popular, encima de la melodía se escriben letras: son los acordes del acompañamiento. Es el cifrado americano, con las letras que ya conoces: C = Do, D = Re, E = Mi, F = Fa, G = Sol, A = La, B = Si.',
              'Una letra sola es un acorde mayor: C es Do mayor (Do–Mi–Sol). Con «m» detrás, menor: Am es La menor (La–Do–Mi).',
            ],
            clef: 'treble',
            notes: [{ midis: [60, 64, 67], label: 'C' }, { midis: [57, 60, 64], label: 'Am' }],
            play: true,
          },
          {
            title: 'Mayor y menor',
            text: [
              'El acorde menor tiene la nota del medio (la tercera) un semitono más baja que el mayor: C es Do–Mi–Sol y Cm es Do–Mi♭–Sol. De la fundamental a la tercera hay 4 semitonos en el mayor y 3 en el menor.',
              'Aquí vale cualquier inversión: lo que importa son las tres notas, juntas dentro de una octava.',
            ],
          },
        ],
        type: 'keys',
        mode: 'symbol',
        symbols: ['C', 'F', 'G', 'Am', 'Dm', 'Em'],
        range: [48, 84],
        length: 12,
      },
      {
        id: 'fn-l2',
        title: 'Los grados: I, IV y V',
        description: 'Los tres acordes principales de Do, Sol y Fa mayor, por su número romano.',
        intro: [
          {
            title: 'Acordes con número',
            text: [
              'Sobre cada nota de una escala mayor se puede construir un acorde con notas de la escala: se nombran con números romanos según el grado. Los principales son el I (tónica), el IV (subdominante) y el V (dominante).',
              'En Do mayor: I = C (Do–Mi–Sol), IV = F (Fa–La–Do), V = G (Sol–Si–Re). En cualquier tonalidad mayor, los tres son mayores: por eso se escriben con mayúsculas.',
            ],
            clef: 'treble',
            notes: [{ midis: [60, 64, 67], label: 'I' }, { midis: [65, 69, 72], label: 'IV' }, { midis: [67, 71, 74], label: 'V' }],
            play: true,
          },
          {
            title: 'Por qué importan',
            text: [
              'Con I, IV y V se acompañan miles de canciones: el I es casa (reposo), el V pide volver al I y el IV se aleja un poco. Saberlos en cada tonalidad es lo que permite acompañar una melodía sin partitura.',
              'Truco: cuenta en la escala hasta el grado y usa solo notas de la escala. En Sol mayor, el V es Re–Fa♯–La (Fa♯ por la armadura).',
            ],
          },
        ],
        type: 'keys',
        mode: 'degree',
        chords: ['C', 'G', 'F'],
        degrees: ['I', 'IV', 'V'],
        range: [48, 84],
        length: 12,
      },
      {
        id: 'fn-l3',
        title: 'El acorde de séptima: V7',
        description: 'G7, C7, D7 y el V7 de Do, Sol y Fa. Con cuatro notas o con la forma de tres.',
        intro: [
          {
            title: 'La séptima de dominante',
            text: [
              'Al acorde de V se le añade a menudo una cuarta nota, una séptima por encima de la fundamental: G7 = Sol–Si–Re–Fa. Suena con más tensión, con más ganas de volver al I. Se escribe V7 (o G7 en cifrado).',
              "Para tocarlo cómodo, como en Alfred, se suele quitar la quinta y subir la fundamental: Si–Fa–Sol. Desde el acorde de Do (Do–Mi–Sol) apenas se mueven los dedos.",
            ],
            clef: 'treble',
            notes: [{ midis: [55, 59, 62, 65], label: 'G7' }, { midis: [59, 65, 67], label: 'G7 en 3 notas' }, { midis: [60, 64, 67], label: 'C' }],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'symbol',
        symbols: ['G7', 'C7', 'D7', 'G', 'C', 'D'],
        range: [48, 84],
        length: 12,
      },
      {
        id: 'fn-l4',
        title: 'V7 en cada tonalidad',
        description: 'I, IV, V y V7 en Do, Sol, Fa y Re mayor.',
        type: 'keys',
        mode: 'degree',
        chords: ['C', 'G', 'F', 'D'],
        degrees: ['I', 'IV', 'V7'],
        range: [48, 84],
        length: 12,
      },
      {
        id: 'fn-l5',
        title: 'El vi: el acorde menor de la tonalidad',
        description: 'El vi es el acorde de la relativa menor: Am en Do, Em en Sol, Dm en Fa, Bm en Re.',
        intro: [
          {
            title: 'Grados menores',
            text: [
              'No todos los acordes de una tonalidad mayor son mayores: los del ii, iii y vi son menores, y se escriben con minúscula. El más usado es el vi: su fundamental es la tónica de la relativa menor.',
              'En Do mayor el vi es Am (La–Do–Mi): comparte dos notas con el I (Do–Mi–Sol), por eso suena como su versión triste.',
            ],
            clef: 'treble',
            notes: [{ midis: [60, 64, 67], label: 'I = C' }, { midis: [57, 60, 64], label: 'vi = Am' }],
            play: true,
          },
        ],
        type: 'keys',
        mode: 'degree',
        chords: ['C', 'G', 'F', 'D'],
        degrees: ['I', 'IV', 'V', 'vi'],
        range: [48, 84],
        length: 12,
      },
      {
        id: 'fn-l6',
        title: 'Cifrados en más tonalidades',
        description: 'Mayores, menores y séptimas con sostenidos y bemoles: A, E, B♭, Bm, F♯m, A7, E7…',
        type: 'keys',
        mode: 'symbol',
        symbols: ['D', 'A', 'E', 'Bb', 'Bm', 'F#m', 'Gm', 'A7', 'E7', 'D7', 'C7'],
        range: [48, 84],
        length: 14,
      },
    ],
  },
  {
    id: 'terminos3',
    requires: ['partituras'],
    stage: 3,
    block: 'teoria',
    title: 'Términos y forma',
    description: 'Antes de las piezas de esta etapa: sus términos (andantino, dolce, cantabile, D.C. al Fine…) y su forma.',
    lessons: [
      {
        id: 'fn-l7',
        title: 'Términos y forma',
        description: 'Los términos de las piezas de esta etapa (dolce, cantabile, D.C. al Fine…) y la forma: binaria y ternaria.',
        intro: [
          {
            title: 'La forma de una pieza',
            text: [
              'Las piezas se construyen con partes que se repiten o contrastan, y se nombran con letras. Forma binaria (A B): dos partes distintas, cada una suele repetirse; es la de los minuetos del Cuaderno de Ana Magdalena.',
              'Forma ternaria (A B A): una parte, otra distinta y vuelta a la primera. La Canción antigua francesa es así: la melodía (A), una parte nueva (B) y otra vez la melodía. A menudo se indica con «D.C. al Fine»: volver al principio y acabar en «Fine».',
            ],
          },
        ],
        type: 'term',
        terms: ['largo', 'andantino', 'allegretto', 'dolce', 'cantabile', 'espressivo', 'scherzando', 'rall', 'dc-fine', 'binaria', 'ternaria'],
        length: 12,
      },
    ],
  },
  {
    id: 'oido3',
    requires: ['oido', 'acordes'],
    stage: 3,
    block: 'teoria',
    title: 'Oído: acordes y ritmos',
    description:
      'Reconocer la tónica, la subdominante y la dominante después de oír la tónica, y dictado rítmico: oír un compás y elegir cómo se escribe.',
    lessons: [
      {
        id: 'o3-l1',
        title: 'I o V',
        description: 'Primero suena la tónica (I); después, otra vez la tónica o la dominante (V).',
        intro: [
          {
            title: 'Casa y tensión',
            text: [
              'Primero sonará el acorde de tónica (I), para que sepas dónde está «casa». Después, un segundo acorde: si suena a reposo, es el I otra vez; si suena a pregunta, con ganas de volver, es el V (dominante).',
              'Escúchalos: Do mayor y después Sol mayor. El Sol pide volver al Do.',
            ],
            notes: [{ midis: [48, 60, 64, 67], label: 'I' }, { midis: [43, 55, 59, 62], label: 'V' }, { midis: [48, 60, 64, 67], label: 'I' }],
          },
        ],
        type: 'ear',
        mode: 'function',
        functions: ['I', 'V'],
        length: 10,
      },
      {
        id: 'o3-l2',
        title: 'I, IV o V',
        description: 'Ahora también la subdominante (IV): se aleja de casa, pero sin la tensión del V.',
        intro: [
          {
            title: 'La subdominante',
            text: [
              'El IV suena como un paso fuera de casa, más suave que el V: abre, pero no empuja. Es el «A-mén» del final de los himnos (IV–I).',
              'Escucha I, IV, V y I: tónica, subdominante, dominante y vuelta a casa.',
            ],
            notes: [
              { midis: [48, 60, 64, 67], label: 'I' },
              { midis: [53, 65, 69, 72], label: 'IV' },
              { midis: [43, 55, 59, 62], label: 'V' },
              { midis: [48, 60, 64, 67], label: 'I' },
            ],
          },
        ],
        type: 'ear',
        mode: 'function',
        functions: ['I', 'IV', 'V'],
        length: 12,
      },
      {
        id: 'o3-l3',
        title: 'Dictado rítmico: negras y blancas',
        description: 'Suena un compás de cuenta y después un ritmo de 4/4. Elige cuál de los tres es.',
        intro: [
          {
            title: 'Dictado rítmico',
            text: [
              'Primero oirás un compás de clics (la cuenta) y después un ritmo en una sola nota, con el clic de cada pulso. Cuenta en voz baja «1, 2, 3, 4» mientras suena y fíjate en qué pulsos hay nota y cuánto dura.',
              'Luego elige cuál de los tres ritmos escritos es (o pulsa 1, 2 o 3). Puedes volver a escucharlo con R.',
            ],
          },
        ],
        type: 'ear',
        mode: 'rhythm',
        patterns: ['q q q q', 'h q q', 'q q h', 'h h', 'q h q', 'w', 'hd q', 'q q qr q'],
        meter: 4,
        length: 10,
      },
      {
        id: 'o3-l4',
        title: 'Dictado rítmico: corcheas y puntillo',
        description: 'Ritmos de 4/4 con corcheas, negra con puntillo y silencios.',
        type: 'ear',
        mode: 'rhythm',
        patterns: ['8 8 q q q', 'q 8 8 q q', 'q q 8 8 q', 'qd 8 q q', 'q qd 8 q', '8 8 8 8 h', 'h 8 8 q', 'q 8 8 h'],
        meter: 4,
        length: 10,
      },
      {
        id: 'o3-l5',
        title: 'Dictado rítmico en 3/4',
        description: 'Ritmos de vals y minueto: negras, blancas, blanca con puntillo y corcheas.',
        type: 'ear',
        mode: 'rhythm',
        patterns: ['q q q', 'h q', 'q h', 'hd', '8 8 q q', 'q 8 8 q', 'qd 8 q', 'q q 8 8'],
        meter: 3,
        length: 10,
      },
    ],
  },
];

export const ALL_LESSONS: Lesson[] = COURSE.flatMap((u) => u.lessons);

export function findLesson(id: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.id === id);
}

export function unitOf(lesson: Lesson): Unit {
  return COURSE.find((u) => u.lessons.includes(lesson))!;
}

/**
 * Una lección está disponible si su unidad lo está (todas las unidades requeridas, completas)
 * y la lección anterior de la misma unidad ya se completó.
 */
export function isUnlocked(lesson: Lesson, completed: (id: string) => boolean): boolean {
  const unit = unitOf(lesson);
  // Lo ya hecho sigue abierto aunque el curso gane lecciones nuevas por delante.
  if (completed(lesson.id)) return true;
  const startedUnit = unit.lessons.some((l) => completed(l.id));
  const unitOpen =
    startedUnit ||
    (unit.requires ?? []).every((uid) => COURSE.find((u) => u.id === uid)!.lessons.every((l) => completed(l.id)));
  if (!unitOpen) return false;
  const i = unit.lessons.indexOf(lesson);
  return i === 0 || completed(unit.lessons[i - 1].id);
}

export const blockOf = (lesson: Lesson): Block => lesson.block ?? unitOf(lesson).block;
