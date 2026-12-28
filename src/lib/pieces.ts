// Piezas y ejercicios en formato de texto (ver score.ts).
// Melodías tradicionales y de dominio público, en la posición de cinco dedos de Do, como en los
// métodos para principiantes. Las dinámicas de las melodías tradicionales son sugeridas.
import { beatsOf, parseScore, type PieceNote } from './score.ts';
import type { Clef } from './notes.ts';
import { HANON } from './hanon.ts';
import { parseChords, type Accompaniment, type ChordMark, type Transpose } from './song.ts';
import { arpeggioExercise, chromaticExercise, keySigOf, scaleExercise, scaleTitle, tonicName, type ScaleMode, type Tonic } from './theory.ts';

export interface Piece {
  id: string;
  title: string;
  /** Origen, para que se sepa qué es y de dónde viene. */
  source: string;
  clef: Clef;
  /** Indicación de compás tal como se escribe: "C" (compasillo), "4/4", "3/4". */
  time: string;
  meter: number;
  /** Término de expresión escrito al principio, si lo hay. */
  expression?: string;
  /** Tonalidad para la armadura, como en VexFlow ("G", "F", "D"…). Sin ella, Do mayor. */
  key?: string;
  /** Número del primer compás, si es un fragmento de una pieza más larga (por defecto, 1). */
  firstMeasure?: number;
  /** Mano derecha (o la única mano). */
  measures: PieceNote[][];
  /** Mano izquierda, en clave de Fa: pieza para las dos manos. */
  left?: PieceNote[][];
  /** Clave de cada compás de la mano derecha, cuando baja al registro grave (Hanon). Por defecto, siempre clef. */
  rightClefs?: Clef[];
  /** Clave de cada compás de la mano izquierda, cuando sube al agudo. Por defecto, siempre Fa. */
  leftClefs?: Clef[];
  /**
   * Cifrado encima de la melodía, por compás. Sin `left`, es una canción con cifrado: la izquierda no está escrita
   * y toca esos acordes en la posición que quiera.
   */
  chords?: ChordMark[][];
  /** Cómo acompaña la izquierda el cifrado: plaqué (por defecto), quebrado, vals o Alberti. */
  accompaniment?: Accompaniment;
  /**
   * Acompañar a alguien que canta: la melodía la toca la app (a tu ritmo, frase a frase cuando tocas cada acorde;
   * con metrónomo, entera y a tempo) y tú solo tocas los acordes.
   */
  sing?: boolean;
  /** Transportar: la partitura se lee como está y se toca en otra tonalidad (melodía y acordes). */
  transpose?: Transpose;
  /**
   * Canción para piano y voz: la línea de la voz, con su letra, en un pentagrama encima del piano. La canta la app
   * mientras tú tocas la parte de piano (measures y left). Mismos compases que measures.
   */
  vocal?: PieceNote[][];
  /** Armadura de cada compás, si cambia a mitad de la pieza (como key). */
  keys?: string[];
  /** Compás escrito de cada compás, si cambia a mitad de la pieza (como time; "free" = sin medida, una cadencia). */
  times?: string[];
  /**
   * Compases que continúan el anterior sin barra (una cadencia larga partida en trozos para que quepa en la
   * pantalla, como el \bar "" de la edición): no llevan número propio.
   */
  continued?: boolean[];
  /** Número que se muestra de cada compás, si hay compases que continúan (por defecto, firstMeasure + índice). */
  numbers?: number[];
}

interface PieceSource extends Omit<Piece, 'measures' | 'left' | 'rightClefs' | 'leftClefs' | 'chords' | 'vocal' | 'keys' | 'times' | 'continued' | 'numbers'> {
  score: string;
  /** Cambios de armadura o de compás: desde el compás n (contando desde 1), hasta el siguiente cambio. */
  changes?: Record<number, { key?: string; time?: string }>;
  /** Compases (desde 1, como en score) que continúan el anterior: ver Piece.continued. */
  continues?: number[];
  /** La línea de la voz (piano y voz), en clave de Sol. */
  vocal?: string;
  /**
   * Su letra: una sílaba por nota cantada (no los silencios ni las continuaciones de ligadura), separadas por
   * espacios. «Gu-» lleva el guion de la palabra que sigue; «_» = esa nota no lleva sílaba (melisma).
   */
  lyrics?: string;
  /** Cifrado por compás: "C | C G7 | F@1 C@3" (ver song.ts). */
  chords?: string;
  left?: string;
  /** Compases (desde 1) en que la izquierda se escribe en clave de Sol. */
  leftTreble?: number[];
  /** Compases en que la derecha baja a clave de Fa. */
  rightBass?: number[];
}


const CADENCE_SOURCE =
  'Cadencia I–IV–V–I: la derecha en posición cercana (I en estado fundamental, IV en 2.ª inversión, V en 1.ª inversión) ' +
  'y la izquierda en la fundamental de cada acorde, como en el Complete Book of Scales, Chords, Arpeggios & Cadences de Alfred. ' +
  'Dedos de la derecha: I 1-3-5 · IV 1-4-5 · V 1-2-5.';

/** I–IV–V–I en redondas: derecha en posición cercana, izquierda en la fundamental. */
function cadence(id: string, title: string, key: string, right: string[], left: string[]): PieceSource {
  return {
    id,
    title,
    source: CADENCE_SOURCE,
    clef: 'treble',
    time: '4/4',
    meter: 4,
    key,
    score: `| ${right.map((c) => `${c}:w`).join(' | ')} |`,
    left: `| ${left.map((n) => `${n}:w`).join(' | ')} |`,
  };
}

const CADENCES: PieceSource[] = [
  cadence('cadencia-do', 'Cadencia en Do mayor', 'C', ['c4+e4+g4', 'c4+f4+a4', 'b3+d4+g4', 'c4+e4+g4'], ['c3', 'f2', 'g2', 'c3']),
  cadence('cadencia-sol', 'Cadencia en Sol mayor', 'G', ['g3+b3+d4', 'g3+c4+e4', 'f#3+a3+d4', 'g3+b3+d4'], ['g2', 'c3', 'd3', 'g2']),
  cadence('cadencia-re', 'Cadencia en Re mayor', 'D', ['d4+f#4+a4', 'd4+g4+b4', 'c#4+e4+a4', 'd4+f#4+a4'], ['d3', 'g2', 'a2', 'd3']),
  cadence('cadencia-fa', 'Cadencia en Fa mayor', 'F', ['f4+a4+c5', 'f4+bb4+d5', 'e4+g4+c5', 'f4+a4+c5'], ['f2', 'bb2', 'c3', 'f2']),
  cadence('cadencia-la', 'Cadencia en La mayor', 'A', ['a3+c#4+e4', 'a3+d4+f#4', 'g#3+b3+e4', 'a3+c#4+e4'], ['a2', 'd3', 'e3', 'a2']),
];


// --- Cuaderno de Ana Magdalena Bach (1725) ---
// Transcritos de la edición de la Bach-Gesellschaft que publica Mutopia Project (dominio público, CC0),
// comprobados nota a nota con el MIDI de la misma edición.

const ANNA_SOURCE = (bwv: string, mutopia: string) =>
  `Cuaderno de Ana Magdalena Bach (1725), ${bwv}, atribuido a Christian Petzold. Edición de la Bach-Gesellschaft ` +
  `(Mutopia Project, ${mutopia}, dominio público). Sin ornamentos; las repeticiones no se tocan.`;

const MINUETS: PieceSource[] = [
  {
    id: 'minueto-sol',
    title: 'Minueto en Sol',
    source:
      ANNA_SOURCE('BWV Anh. 114', 'anna-magdalena-04') +
      ' En los compases 25, 26 y 29 la izquierda tiene dos voces: aquí se tocan como una sola.',
    clef: 'treble',
    time: '3/4',
    meter: 3,
    key: 'G',
    score: `
      | d5:q g4:8 a4:8 b4:8 c5:8 | d5:q g4:q g4:q | e5:q c5:8 d5:8 e5:8 f#5:8 | g5:q g4:q g4:q
      | c5:q d5:8 c5:8 b4:8 a4:8 | b4:q c5:8 b4:8 a4:8 g4:8 | f#4:q g4:8 a4:8 b4:8 g4:8 | a4:hd
      | d5:q g4:8 a4:8 b4:8 c5:8 | d5:q g4:q g4:q | e5:q c5:8 d5:8 e5:8 f#5:8 | g5:q g4:q g4:q
      | c5:q d5:8 c5:8 b4:8 a4:8 | b4:q c5:8 b4:8 a4:8 g4:8 | a4:q b4:8 a4:8 g4:8 f#4:8 | g4:hd
      | b5:q g5:8 a5:8 b5:8 g5:8 | a5:q d5:8 e5:8 f#5:8 d5:8 | g5:q e5:8 f#5:8 g5:8 d5:8 | c#5:q b4:8 c#5:8 a4:q
      | a4:8 b4:8 c#5:8 d5:8 e5:8 f#5:8 | g5:q f#5:q e5:q | f#5:q a4:q c#5:q | d5:hd
      | d5:q g4:8 f#4:8 g4:q | e5:q g4:8 f#4:8 g4:q | d5:q c5:q b4:q | a4:8 g4:8 f#4:8 g4:8 a4:q
      | d4:8 e4:8 f#4:8 g4:8 a4:8 b4:8 | c5:q b4:q a4:q | b4:8 d5:8 g4:q f#4:q | b3+d4+g4:hd |`,
    left: `
      | g3+b3+d4:h a3:q | b3:hd | c4:hd | b3:hd
      | a3:hd | g3:hd | d4:q b3:q g3:q | d4:q d3:8 c4:8 b3:8 a3:8
      | b3:h a3:q | g3:q b3:q g3:q | c4:hd | b3:q c4:8 b3:8 a3:8 g3:8
      | a3:h f#3:q | g3:h b3:q | c4:q d4:q d3:q | g3:h g2:q
      | g3:hd | f#3:hd | e3:q g3:q e3:q | a3:h a2:q
      | a3:hd | b3:q d4:q c#4:q | d4:q f#3:q a3:q | d4:q d3:q c4:q
      | b3:q d4:q b3:q | c4:q e4:q c4:q | b3:q a3:q g3:q | d4:h r:q
      | d3:h f#3:q | e3:q g3:q f#3:q | g3:q b2:q d3:q | g3:q d3:q g2:q |`,
  },
  {
    id: 'minueto-sol-menor',
    title: 'Minueto en Sol menor',
    source: ANNA_SOURCE('BWV Anh. 115', 'anna-magdalena-05'),
    clef: 'treble',
    time: '3/4',
    meter: 3,
    key: 'Gm',
    score: `
      | bb5:q a5:q g5:q | a5:q d5:q d5:q | g5:q g4:8 a4:8 bb4:8 c5:8 | d5:hd
      | eb5:q f5:8 eb5:8 d5:8 c5:8 | d5:q eb5:8 d5:8 c5:8 bb4:8 | c5:q d5:8 c5:8 bb4:8 c5:8 | a4:hd
      | bb5:q a5:q g5:q | a5:q d5:q d5:q | g5:q g4:8 a4:8 bb4:8 c5:8 | d5:hd
      | f5:q g5:8 f5:8 eb5:8 d5:8 | eb5:q f5:8 eb5:8 d5:8 c5:8 | d5:q g5:q c5:q | d4+f4+bb4:hd
      | d5:q bb4:8 c5:8 d5:8 e5:8 | f5:q g5:q a5:q | bb5:q g5:8 a5:8 bb5:8 g5:8 | a5:q g5:8 a5:8 f5:q
      | f4:8 g4:8 a4:8 bb4:8 c5:8 d5:8 | eb5:q d5:q c5:q | f5:q bb4:q a4:q | bb4:hd
      | g4:q d5:8 c5:8 d5:q | g4:q eb5:8 d5:8 eb5:q | g4:8 d5:8 f#4:8 c5:8 g4:8 bb4:8 | a4:h r:q
      | d4:8 e4:8 f#4:8 g4:8 a4:8 bb4:8 | c5:q bb4:q a4:q | bb4:8 c5:16 d5:16 g4:q f#4:q | bb3+d4+g4:hd |`,
    left: `
      | g3:hd | f3:hd | eb3:hd | d3:q d4:8 c4:8 bb3:8 a3:8
      | g3+bb3:h a3:q | bb3:h g3:q | a3:q f#3:q g3:q | d3:q d4:8 c4:8 bb3:8 a3:8
      | g3:hd | f3:hd | eb3:hd | d3:q d4:8 c4:8 b3:8 a3:8
      | b3+d4:h g3:q | c4:q a3:q f3:q | bb3:q eb3:q f3+a3:q | bb3:q bb2:h
      | bb3:hd | a3:q g3:q f3:q | g3:q e3:q c3:q | f3:h r:q
      | a3:q g3:q f3:q | g3:q f3:q eb3:q | d3:q eb3:q f3:q | bb2:q d4:q c4:q
      | b3+d4:hd | c4:hd | bb3:q a3:q g3:q | d4:q a3:8 g3:8 f#3:8 e3:8
      | d3:h r:q | eb3:q d3:q c3:q | bb2:q c3:q d3:q | g3:q g2:h |`,
  },
  {
    id: 'musette-re',
    title: 'Musette en Re',
    source:
      'Cuaderno de Ana Magdalena Bach (1725), BWV Anh. 126, anónimo. Edición de la Bach-Gesellschaft ' +
      '(Mutopia Project, anna-magdalena-22, dominio público). Las repeticiones no se tocan. ' +
      'La izquierda imita la gaita (musette): un bajo que salta de octava.',
    clef: 'treble',
    time: '2/4',
    meter: 2,
    key: 'D',
    score: `
      | a5:q g5:16 f#5:16 e5:16 d5:16 | a5:q g5:16 f#5:16 e5:16 d5:16 | f#4:16 g4:16 a4:8 g4:8 f#4:8 | e4:8 a4:8 f#4:8 d4:8
      | a5:q g5:16 f#5:16 e5:16 d5:16 | a5:q g5:16 f#5:16 e5:16 d5:16 | f#4:16 g4:16 a4:8 g4:8 f#4:8 | e4:8 a4:8 d4:q
      | c#5:16 d5:16 e5:8 c#5:16 d5:16 e5:8 | a5:8 e5:8 e5:q | a5:8 e5:8 a5:8 e5:8 | d5:16 c#5:16 b4:16 a4:16 b4:8 e4:8
      | e5:8 d#5:8 e4:8 d5:8:~ | d5:8 c#5:8 a5:8 g#5:8 | e5:8 d#5:8 e4:8 d5:8:~ | d5:8 c#5:8 a5:8 g#5:8
      | e5:16 d#5:16 c#5:16 d#5:16 e5:16 d#5:16 c#5:16 d#5:16 | e5:8 g#4:8 a4:8 d5:8 | c#5:16 d5:16 e5:8 a4:8 d4:8 | c#4:16 d4:16 e4:8 a3:q |`,
    left: `
      | d2:8 d3:8 d2:8 d3:8 | d2:8 d3:8 d2:8 d3:8 | f#3:16 g3:16 a3:8 g3:8 f#3:8 | e3:8 a3:8 f#3:8 d3:8
      | d2:8 d3:8 d2:8 d3:8 | d2:8 d3:8 d2:8 d3:8 | f#3:16 g3:16 a3:8 g3:8 f#3:8 | e3:8 a3:8 d3:q
      | a2:8 a3:8 a2:8 a3:8 | a2:8 a3:8 a2:8 a3:8 | a2:8 a3:8 a2:8 a3:8 | a2:8 a3:8 e2:8 e3:8
      | e2:8 e3:8 e2:8 e3:8 | e2:8 e3:8 e2:8 e3:8 | e2:8 e3:8 e2:8 e3:8 | e2:8 e3:8 e2:8 e3:8
      | e2:8 e3:8 e2:8 e3:8 | e2:8 d3:8 c#3:8 d3:8 | e3:q a2:8 d3:8 | c#3:16 d3:16 e3:8 a2:q |`,
  },
];

const SOURCES: PieceSource[] = [
  // --- Ejercicios de dinámica: el patrón de cinco dedos tocado a distintas intensidades ---
  {
    id: 'cinco-p-f',
    title: 'Cinco dedos: piano y forte',
    source: 'Ejercicio clásico de control de la dinámica con la posición de cinco dedos.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: '| c4:p:1 d4:2 e4:3 f4:4 | g4:w:5 | c4:f:1 d4 e4 f4 | g4:w |',
  },
  {
    id: 'cinco-f-p',
    title: 'Cinco dedos: forte y piano',
    source: 'Ejercicio clásico de control de la dinámica con la posición de cinco dedos.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: '| g4:f:5 f4:4 e4:3 d4:2 | c4:w:1 | g4:p:5 f4 e4 d4 | c4:w |',
  },
  {
    id: 'eco',
    title: 'Eco',
    source: 'Ejercicio de eco: la misma frase fuerte y luego suave, como en los métodos para principiantes.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: '| c4:f:1 e4:3 g4:5 e4:3 | c4:w:1 | c4:p:1 e4 g4 e4 | c4:w |',
  },
  {
    id: 'crescendo',
    title: 'Crescendo',
    source: 'Ejercicio clásico: subir el volumen poco a poco, nota a nota.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: '| c4:p:<:1 d4:2 e4:3 f4:4 | g4:w:f:!:5 |',
  },
  {
    id: 'diminuendo',
    title: 'Diminuendo',
    source: 'Ejercicio clásico: bajar el volumen poco a poco, nota a nota.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: '| g4:f:>:5 f4:4 e4:3 d4:2 | c4:w:p:!:1 |',
  },
  {
    id: 'ola',
    title: 'La ola',
    source: 'Crescendo al subir y diminuendo al bajar, en una sola frase.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: '| c4:p:<:1 d4:2 e4:3 f4:4 | g4:f:!:>:5 f4:4 e4:3 d4:2 | c4:w:p:!:1 |',
  },

  // --- Tu partitura ---
  {
    id: 'escala-do-sostenuto',
    title: 'Escala de Do, sostenuto',
    source: 'Transcrita de la partitura que compartiste. La digitación es la estándar de la escala de Do.',
    clef: 'treble',
    time: 'C',
    meter: 4,
    expression: 'sostenuto',
    score: `
      | c4:h:p:1 d4:2 e4:3
      | f4:<:1 g4:2 a4:3 b4:!:4
      | c5:h:f:1 d5:h:2
      | e5:h:3 r d5:p:2
      | c5:1 b4:4 a4:3 g4:2
      | f4:<:1 e4:3 d4:2 c4:1
      | b3:h:f:!:3 a3:h:2
      | g3:h:1 r:h |`,
  },

  // --- Melodías tradicionales (dinámicas sugeridas) ---
  {
    id: 'oda',
    title: 'Oda a la alegría',
    source: 'Beethoven, Sinfonía n.º 9 (tema, en versión simplificada como en los métodos). Dominio público.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: `
      | e4:mf:3 e4 f4:4 g4:5 | g4 f4:4 e4:3 d4:2 | c4:1 c4 d4:2 e4:3 | e4:qd d4:8:2 d4:h
      | e4:3 e4 f4 g4 | g4 f4 e4 d4 | c4:1 c4 d4 e4 | d4:qd:2 c4:8:1 c4:h |`,
  },
  {
    id: 'luna',
    title: 'Au clair de la lune',
    source: 'Canción popular francesa. Dominio público. Segunda frase en eco.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: `
      | c4:mf:1 c4 c4 d4:2 | e4:h:3 d4:h:2 | c4:1 e4:3 d4:2 d4 | c4:w:1
      | c4:p:1 c4 c4 d4 | e4:h d4:h | c4 e4 d4 d4 | c4:w |`,
  },
  {
    id: 'fray',
    title: 'Fray Santiago',
    source: 'Canon tradicional francés (Frère Jacques). Dominio público. Fíjate en el Sol3, debajo del Do central.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: `
      | c4:mf:1 d4:2 e4:3 c4:1 | c4 d4 e4 c4 | e4:3 f4:4 g4:h:5 | e4:3 f4:4 g4:h:5
      | g4:8 a4:8 g4:8 f4:8 e4 c4 | g4:8 a4:8 g4:8 f4:8 e4 c4 | c4 g3 c4:h | c4 g3 c4:h |`,
  },
  {
    id: 'estrellita',
    title: 'Estrellita',
    source: 'Canción popular francesa (Ah, vous dirai-je, maman). Dominio público. El La se alcanza abriendo la mano.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: `
      | c4:mf:1 c4 g4 g4 | a4 a4 g4:h | f4 f4 e4 e4 | d4 d4 c4:h
      | g4:p g4 f4 f4 | e4 e4 d4:h | g4 g4 f4 f4 | e4 e4 d4:h
      | c4:mf c4 g4 g4 | a4 a4 g4:h | f4 f4 e4 e4 | d4 d4 c4:h |`,
  },

  // Lectura de alteraciones, como en los libros de teoría (Alfred's Essentials, la lección del becuadro): la
  // alteración vale hasta la barra de compás y el becuadro la anula. Los signos los pone la partitura sola:
  // un Fa♯ repetido en el mismo compás va sin ♯, y en el compás siguiente vuelve a escribirse.
  {
    id: 'alteraciones-1',
    title: 'Sostenidos y becuadros',
    source: 'Ejercicio de lectura: la alteración vale todo el compás; el becuadro (♮) la anula.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: `
      | c4:1 e4:3 f#4:4 g4:5 | f#4:4 e4:3 f#4:4 g4:5 | g4:5 f#4:4 f4:4 e4:3 | d4:2 e4:3 c4:h:1 |`,
  },
  {
    id: 'alteraciones-2',
    title: 'Bemoles y becuadros',
    source: 'Ejercicio de lectura: la alteración vale todo el compás; el becuadro (♮) la anula.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: `
      | g4:5 f4:4 e4:3 eb4:3 | d4:2 eb4:3 e4:3 f4:4 | g4:h:5 eb4:3 eb4:3 | d4:2 eb4:3 c4:h:1 |`,
  },

  // --- Manos juntas, en posición de Do: derecha Do4–Sol4, izquierda Do3–Sol3 ---
  // Orden de los métodos para adultos (Alfred, Faber): manos alternadas, una mano que sostiene,
  // movimiento paralelo y contrario, y por último melodía con acordes en la izquierda.
  {
    id: 'alternadas-1',
    title: 'Manos alternadas: subir y bajar',
    source: 'Ejercicio de manos alternadas en posición de Do: primero la izquierda, luego la derecha.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: '| r:w | r:w | g4:5 f4:4 e4:3 d4:2 | c4:w:1 |',
    left: '| c3:5 d3:4 e3:3 f3:2 | g3:w:1 | r:w | r:w |',
  },
  {
    id: 'alternadas-2',
    title: 'Manos alternadas: pregunta y respuesta',
    source: 'Ejercicio de manos alternadas: la derecha pregunta y la izquierda responde.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: '| c4:1 e4:3 g4:h:5 | r:w | g4:5 e4:3 c4:h:1 | r:w |',
    left: '| r:w | c3:5 e3:3 g3:h:1 | r:w | g3:1 e3:3 c3:h:5 |',
  },
  {
    id: 'tenida-do',
    title: 'La izquierda sostiene un Do',
    source: 'Primer paso de manos juntas en los métodos: una nota larga en la izquierda bajo la melodía.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: '| c4:1 d4:2 e4:3 f4:4 | g4:w:5 | g4:5 f4:4 e4:3 d4:2 | c4:w:1 |',
    left: '| c3:w:5 | c3:w | c3:w | c3:w |',
  },
  {
    id: 'tenida-quinta',
    title: 'La izquierda sostiene una quinta',
    source: 'Acompañamiento de bordón: la quinta Do–Sol sostenida bajo la melodía.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: '| e4:3 d4:2 c4:h:1 | e4:3 f4:4 g4:h:5 | g4:5 e4:3 d4:2 f4:4 | e4:3 d4:2 c4:h:1 |',
    left: '| c3+g3:w | c3+g3:w | c3+g3:w | c3+g3:w |',
  },
  {
    id: 'fray-manos',
    title: 'Fray Santiago con bordón',
    source: 'Canon tradicional francés. Dominio público. La izquierda sostiene la quinta Do–Sol.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: `
      | c4:mf:1 d4:2 e4:3 c4:1 | c4 d4 e4 c4 | e4:3 f4:4 g4:h:5 | e4 f4 g4:h
      | g4:8 a4:8 g4:8 f4:8 e4 c4 | g4:8 a4:8 g4:8 f4:8 e4 c4 | c4 g3 c4:h | c4 g3 c4:h |`,
    left: `
      | c3+g3:w | c3+g3:w | c3+g3:w | c3+g3:w
      | c3+g3:w | c3+g3:w | c3+g3:w | c3+g3:w |`,
  },
  {
    id: 'paralelo',
    title: 'Movimiento paralelo',
    source: 'Ejercicio clásico: las dos manos en la misma dirección, a una octava. Los dedos no coinciden.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: '| c4:1 d4:2 e4:3 f4:4 | g4:w:5 | g4:5 f4:4 e4:3 d4:2 | c4:w:1 |',
    left: '| c3:5 d3:4 e3:3 f3:2 | g3:w:1 | g3:1 f3:2 e3:3 d3:4 | c3:w:5 |',
  },
  {
    id: 'paralelo-2',
    title: 'Movimiento paralelo con saltos',
    source: 'Ejercicio de movimiento paralelo con terceras, a una octava.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: '| c4:1 e4:3 d4:2 f4:4 | e4:3 g4:5 c4:h:1 |',
    left: '| c3:5 e3:3 d3:4 f3:2 | e3:3 g3:1 c3:h:5 |',
  },
  {
    id: 'contrario',
    title: 'Movimiento contrario',
    source: 'Ejercicio clásico en espejo: las manos se alejan y se acercan con los mismos dedos a la vez.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: '| c4:1 d4:2 e4:3 f4:4 | g4:w:5 | g4:5 f4:4 e4:3 d4:2 | c4:w:1 |',
    left: '| g3:1 f3:2 e3:3 d3:4 | c3:w:5 | c3:5 d3:4 e3:3 f3:2 | g3:w:1 |',
  },
  {
    id: 'contrario-2',
    title: 'Movimiento contrario con saltos',
    source: 'Ejercicio en espejo con terceras.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: '| c4:1 e4:3 g4:h:5 | e4:3 d4:2 c4:h:1 |',
    left: '| g3:1 e3:3 c3:h:5 | e3:3 f3:2 g3:h:1 |',
  },
  {
    id: 'acordes-do-sol7',
    title: 'Acordes de Do y Sol7',
    source:
      'Los acordes de la posición de Do de los métodos para adultos: Do = Do-Mi-Sol (dedos 5-3-1) y Sol7 = Si-Fa-Sol (5-2-1).',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: '| r:w | r:w | r:w | r:w |',
    left: '| c3+e3+g3:w | b2+f3+g3:w | c3+e3+g3:w | b2+f3+g3:h c3+e3+g3:h |',
  },
  {
    id: 'acorde-fa',
    title: 'Acorde de Fa',
    source: 'El acorde de Fa en posición de Do: Do-Fa-La (dedos 5-2-1). El meñique no se mueve.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: '| r:w | r:w | r:w | r:w |',
    left: '| c3+e3+g3:w | c3+f3+a3:w | c3+e3+g3:w | b2+f3+g3:h c3+e3+g3:h |',
  },
  {
    id: 'oda-manos',
    title: 'Oda a la alegría con acordes',
    source: 'Beethoven, Sinfonía n.º 9 (tema simplificado). Dominio público. Acompañamiento habitual con Do y Sol7.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: `
      | e4:mf:3 e4 f4:4 g4:5 | g4 f4:4 e4:3 d4:2 | c4:1 c4 d4:2 e4:3 | e4:qd d4:8:2 d4:h
      | e4:3 e4 f4 g4 | g4 f4 e4 d4 | c4:1 c4 d4 e4 | d4:qd:2 c4:8:1 c4:h |`,
    left: `
      | c3+e3+g3:w | b2+f3+g3:w | c3+e3+g3:w | b2+f3+g3:w
      | c3+e3+g3:w | b2+f3+g3:w | c3+e3+g3:w | b2+f3+g3:h c3+e3+g3:h |`,
  },
  {
    id: 'luna-manos',
    title: 'Au clair de la lune con acordes',
    source: 'Canción popular francesa. Dominio público. Acompañamiento habitual con Do y Sol7.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: `
      | c4:mf:1 c4 c4 d4:2 | e4:h:3 d4:h:2 | c4:1 e4:3 d4:2 d4 | c4:w:1
      | c4:p:1 c4 c4 d4 | e4:h d4:h | c4 e4 d4 d4 | c4:w |`,
    left: `
      | c3+e3+g3:w | c3+e3+g3:h b2+f3+g3:h | c3+e3+g3:h b2+f3+g3:h | c3+e3+g3:w
      | c3+e3+g3:w | c3+e3+g3:h b2+f3+g3:h | c3+e3+g3:h b2+f3+g3:h | c3+e3+g3:w |`,
  },
  {
    id: 'estrellita-manos',
    title: 'Estrellita con acordes',
    source: 'Canción popular francesa. Dominio público. Acompañamiento habitual con Do, Fa y Sol7.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: `
      | c4:mf:1 c4 g4 g4 | a4 a4 g4:h | f4 f4 e4 e4 | d4 d4 c4:h
      | g4:p g4 f4 f4 | e4 e4 d4:h | g4 g4 f4 f4 | e4 e4 d4:h
      | c4:mf c4 g4 g4 | a4 a4 g4:h | f4 f4 e4 e4 | d4 d4 c4:h |`,
    left: `
      | c3+e3+g3:w | c3+f3+a3:h c3+e3+g3:h | c3+f3+a3:h c3+e3+g3:h | b2+f3+g3:h c3+e3+g3:h
      | c3+e3+g3:h b2+f3+g3:h | c3+e3+g3:h b2+f3+g3:h | c3+e3+g3:h b2+f3+g3:h | c3+e3+g3:h b2+f3+g3:h
      | c3+e3+g3:w | c3+f3+a3:h c3+e3+g3:h | c3+f3+a3:h c3+e3+g3:h | b2+f3+g3:h c3+e3+g3:h |`,
  },

  // Canciones con cifrado: la misma melodía, con las letras de los acordes encima y la izquierda sin escribir.
  {
    id: 'oda-cifrado',
    title: 'Oda a la alegría con cifrado',
    source:
      'Beethoven, Sinfonía n.º 9 (tema simplificado). Dominio público. Cifrado: el acompañamiento habitual con C y G7 de los métodos para adultos.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: `
      | e4:mf:3 e4 f4:4 g4:5 | g4 f4:4 e4:3 d4:2 | c4:1 c4 d4:2 e4:3 | e4:qd d4:8:2 d4:h
      | e4:3 e4 f4 g4 | g4 f4 e4 d4 | c4:1 c4 d4 e4 | d4:qd:2 c4:8:1 c4:h |`,
    chords: '| C | G7 | C | G7 | C | G7 | C | G7 C |',
  },
  {
    id: 'luna-cifrado',
    title: 'Au clair de la lune con cifrado',
    source: 'Canción popular francesa. Dominio público. Cifrado: el acompañamiento habitual con C y G7.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: `
      | c4:mf:1 c4 c4 d4:2 | e4:h:3 d4:h:2 | c4:1 e4:3 d4:2 d4 | c4:w:1
      | c4:p:1 c4 c4 d4 | e4:h d4:h | c4 e4 d4 d4 | c4:w |`,
    chords: '| C | C G7 | C G7 | C | C | C G7 | C G7 | C |',
  },
  {
    id: 'estrellita-cifrado',
    title: 'Estrellita con cifrado',
    source: 'Canción popular francesa (Ah, vous dirai-je, maman). Dominio público. Cifrado: el acompañamiento habitual con C, F y G7.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: `
      | c4:mf:1 c4 g4 g4 | a4 a4 g4:h | f4 f4 e4 e4 | d4 d4 c4:h
      | g4:p g4 f4 f4 | e4 e4 d4:h | g4 g4 f4 f4 | e4 e4 d4:h
      | c4:mf c4 g4 g4 | a4 a4 g4:h | f4 f4 e4 e4 | d4 d4 c4:h |`,
    chords: '| C | F C | F C | G7 C | C G7 | C G7 | C G7 | C G7 | C | F C | F C | G7 C |',
  },

  // --- Etapa 2: canciones nuevas con I, IV y V7 en Do, Sol y Fa ---
  // Melodías transcritas de las partituras (LilyPond) de sus artículos de Wikipedia. Cifrado: la armonización
  // habitual con I, IV y V7 (sugerida); song.test.ts comprueba que cada acorde encaja con la melodía.
  {
    id: 'michael',
    title: 'Michael, Row the Boat Ashore',
    source: 'Espiritual afroamericano (siglo XIX). Dominio público. Melodía de la partitura del artículo «Michael, Row the Boat Ashore» de Wikipedia (en inglés). Cifrado sugerido con C, F y G7.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: `
      | s:h c4:mf:1 e4:3 | g4:qd:5 e4:8 g4 a4 | g4:h e4 g4 | a4:w
      | g4:h e4 g4 | g4:qd e4:8 f4 e4 | d4:h c4 d4 | e4:h d4:h | c4:h r:h |`,
    chords: '| | C | C | F | C | C | G7 | C G7 | C |',
  },
  {
    id: 'gracia',
    title: 'Sublime gracia (Amazing Grace)',
    source: 'Himno, melodía «New Britain» (1829). Dominio público. Melodía de la partitura del artículo «Amazing Grace» de Wikipedia (en inglés). Cifrado sugerido con G, C y D7, a partir de la armonización del artículo.',
    clef: 'treble',
    time: '3/4',
    meter: 3,
    key: 'G',
    score: `
      | s:h d4:mf:1 | g4:h:4 b4:8 g4:8 | b4:h a4 | g4:h e4 | d4:h d4
      | g4:h b4:8 g4:8 | b4:h a4 | d5:h b4 | d5:qd b4:8 d5:8 b4:8
      | g4:h d4 | e4:qd g4:8 g4:8 e4:8 | d4:h d4 | g4:h b4:8 g4:8 | b4:h a4 | g4:hd |`,
    chords: '| | G | G D7@3 | C | G | G | G D7@3 | G | G | G | C | G | G | G D7@3 | G |',
  },
  {
    id: 'rio-rojo',
    title: 'El valle del río Rojo (Red River Valley)',
    source: 'Canción popular norteamericana (siglo XIX). Dominio público. Melodía de la partitura del artículo «Red River Valley (song)» de Wikipedia (en inglés). Cifrado sugerido con G, C y D7.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    key: 'G',
    score: `
      | s:hd d4:8:mf:1 g4:8:2 | b4 b4:8 b4:8 b4 a4:8 b4:8 | a4 g4:h b4:8 b4:8 | b4 g4:8 b4:8 d5 c5:8 b4:8
      | a4:hd d5:8 c5:8 | b4 b4:8 a4:8 g4 a4:8 b4:8 | d5 c5:q:~ c5 e4:8 e4:8 | d4 f#4:8 g4:8 a4 b4:8 a4:8 | g4:w |`,
    chords: '| | G | G | G | D7 | G | C | G D7@3 | G |',
  },
  {
    id: 'cucaracha',
    title: 'La cucaracha',
    source: 'Canción popular mexicana. Dominio público. Melodía de la partitura del artículo «La Cucaracha» de Wikipedia (en inglés). (estribillo). Cifrado sugerido con F y C7.',
    clef: 'treble',
    time: '3/4',
    meter: 3,
    key: 'F',
    score: `
      | s:qd c4:8:mf:1 c4:8 c4:8 | f4 a4:8:5 c4:8:1 c4:8 c4:8 | f4 a4:h:5 | f4:8:4 f4:8 e4:8:3 e4:8 d4:8:2 d4:8
      | c4:qd:1 c4:8 c4:8 c4:8 | e4:3 g4:8:5 c4:8:1 c4:8 c4:8 | e4:3 g4:h:5 | c5:8:5 d5:8 c5:8 bb4:8 a4:8 g4:8 | f4:hd |`,
    chords: '| | F | F | F | C7 | C7 | C7 | C7 | F |',
  },

  // --- Etapa 3: canciones en menor, con el vi, en 6/8 y con pedal ---
  {
    id: 'korobeiniki',
    title: 'Korobeiniki',
    source: 'Canción popular rusa (1861). Dominio público. Melodía de la partitura del artículo «Korobeiniki» de Wikipedia (en inglés). Cifrado sugerido con Am, Dm y E7.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    key: 'Am',
    score: `
      | e4:qd:mf:1 g#4:8:2 b4:4 g#4:8:2 e4:8:1 | a4:qd:2 c5:8:3 e5:5 d5:8:4 c5:8:3 | b4:qd:2 c5:8:3 d5:4 e5:5 | c5:3 a4:1 a4:h
      | f5:qd:3 g5:8:4 a5:5 g5:8:4 f5:8:3 | e5:qd:2 f5:8:3 e5:2 d5:8:1 c5:8 | b4:qd:1 c5:8:2 d5:3 e5:4 | c5:2 a4:1 a4:h |`,
    chords: '| E7 | Am | E7 | Am | Dm | Am | E7 | Am |',
  },
  {
    id: 'auld-lang-syne',
    title: 'Auld Lang Syne (Canción del adiós)',
    source: 'Canción tradicional escocesa (letra de Robert Burns, 1788). Dominio público. Melodía de la partitura del artículo «Auld Lang Syne» de Wikipedia (en inglés). Cifrado sugerido con F, B♭, C7 y Dm.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    key: 'F',
    score: `
      | s:hd c4:mf:1 | f4:qd:2 f4:8 f4 a4:4 | g4:qd:3 f4:8:2 g4:3 a4:4 | f4:qd:2 f4:8 a4:4 c5:5 | d5:hd d5
      | c5:qd:5 a4:8:4 a4 f4:2 | g4:qd:3 f4:8:2 g4:3 a4:4 | f4:qd:3 d4:8:2 d4 c4:1 | f4:hd:4 d5
      | c5:qd:5 a4:8:4 a4 f4:2 | g4:qd:3 f4:8:2 g4:3 d5 | c5:qd a4:8 a4 c5 | d5:hd d5
      | c5:qd:5 a4:8:4 a4 f4:2 | g4:qd:3 f4:8:2 g4:3 a4:4 | f4:qd:3 d4:8:2 d4 c4:1 | f4:hd:4 r |`,
    chords: '| | F | C7 | F | Bb | F | C7 | Dm C7@4 | F | F | C7 | F | Bb | F | C7 | Dm C7@4 | F |',
  },
  {
    id: 'noche-de-paz',
    title: 'Noche de paz',
    source:
      'Franz Xaver Gruber (1818). Dominio público. Melodía de la partitura «Contemporary» del artículo «Silent Night» de Wikipedia (en inglés), en Do, sin el transporte a Re. Cifrado sugerido con C, F y G7.',
    clef: 'treble',
    time: '6/8',
    meter: 3,
    score: `
      | g4:8d:mp:3 a4:16:4 g4:8:3 e4:qd:1 | g4:8d:3 a4:16 g4:8 e4:qd:1 | d5:q:5 d5:8 b4:qd:3 | c5:q:4 c5:8 g4:qd:1
      | a4:q:2 a4:8 c5:8d:4 b4:16:3 a4:8:2 | g4:8d:1 a4:16 g4:8 e4:qd | a4:q:2 a4:8 c5:8d:4 b4:16:3 a4:8:2 | g4:8d:1 a4:16 g4:8 e4:qd
      | d5:q:4 d5:8 f5:8d:5 d5:16:4 b4:8:2 | c5:qd:3 e5:q:5 r:8 | c5:8d:5 g4:16:3 e4:8:1 g4:8d:3 f4:16:2 d4:8:1 | c4:qd:~ c4:q r:8 |`,
    chords: '| C | C | G7 | C | F | C | F | C | G7 | C | C G7 | C |',
  },
  {
    id: 'mananitas',
    title: 'Las mañanitas',
    source:
      'Canción tradicional mexicana. Dominio público. Melodía de la partitura del artículo «Las Mañanitas» de Wikipedia (en inglés); el último compás se completa con un silencio. Cifrado sugerido con A, D y E7.',
    clef: 'treble',
    time: '3/4',
    meter: 3,
    key: 'A',
    score: `
      | s:h e4:8:mf:1 e4:8 | a4:qd:2 a4:8 g#4:8:1 a4:8:2 | b4:qd:3 g#4:8:1 a4:8:2 b4:8:3 | c#5:qd:4 a4:8:2 b4:8:3 c#5:8:4 | d5:h:5 d5:8 d5:8
      | c#5:qd:4 b4:8:3 a4:8:2 g#4:8:1 | b4:3 a4:8:2 g#4:8:1 a4:8:2 b4:8:3 | c#5:4 d5:5 b4:3 | a4:h:2 c#5:4
      | b4:3 g#4:8:1 g#4:8 a4:8:2 b4:8:3 | c#5:4 a4:2 c#5:4 | b4:3 g#4:8:1 g#4:8 a4:8:2 b4:8:3 | c#5:h:4 a4:8:2 a4:8
      | d5:qd:4 d5:8 e5:8:5 d5:8:4 | c#5:4 a4:8:2 g#4:8:1 a4:8:2 b4:8:3 | c#5:4 d5:5 b4:3 | a4:h:2 r |`,
    chords: '| | A | E7 | A | D | A | E7 | A E7@2 | A | E7 | A | E7 | A | D | A | A E7@2 | A |',
  },
  // --- Etapa 4: acompañar a dos manos (la app canta la melodía) ---
  {
    id: 'red-river',
    title: 'Red River Valley',
    source: 'Canción vaquera tradicional de Norteamérica (h. 1870). Dominio público. Melodía de la partitura del artículo «Red River Valley (song)» de Wikipedia (en inglés): la primera estrofa, de 8 compases. Cifrado sugerido con G, C y D7, y G/B para que el bajo camine.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    key: 'G',
    accompaniment: 'twohand',
    sing: true,
    score: `
      | s:h s:q d4:8:mf g4:8 | b4:q b4:8 b4:8 b4:q a4:8 b4:8 | a4:q g4:h b4:8 b4:8 | b4:q g4:8 b4:8 d5:q c5:8 b4:8
      | a4:hd d5:8 c5:8 | b4:q b4:8 a4:8 g4:q a4:8 b4:8 | d5:q c5:h e4:8 e4:8 | d4:q f#4:8 g4:8 a4:q b4:8 a4:8 | g4:w |`,
    chords: '| | G | G | G/B | D7 | G G/B@3 | C | D7 | G |',
  },
  {
    id: 'bella-ciao',
    title: 'Bella ciao',
    source: 'Canción popular italiana (siglo XX), de música tradicional. Dominio público. Melodía de la partitura del artículo «Bella ciao» de Wikipedia (en inglés); el último compás se completa con un silencio. Cifrado sugerido en Re menor: Dm, Gm y A7.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    key: 'Dm',
    accompaniment: 'twohand',
    sing: true,
    score: `
      | s:h s:8 a3:8:mf d4:8 e4:8 | f4:8 d4:qd:~ d4:8 a3:8 d4:8 e4:8 | f4:8 d4:qd:~ d4:8 a3:8 d4:8 e4:8 | f4:q e4:8 d4:8 f4:q e4:8 d4:8
      | a4:q a4:q a4:8 a4:8 g4:8 a4:8 | bb4:8 bb4:qd:~ bb4:8 bb4:8 a4:8 g4:8 | bb4:8 a4:qd:~ a4:8 a4:8 g4:8 f4:8 | e4:q a4:q f4:q e4:q | d4:h r:h |`,
    chords: '| | Dm | Dm | Dm | Dm | Gm | Dm | A7 | Dm |',
  },
  {
    id: 'scarborough',
    title: 'Scarborough Fair',
    source: 'Balada tradicional inglesa. Dominio público. Melodía de la partitura del artículo «Scarborough Fair (ballad)» de Wikipedia (en inglés): la versión que se canta hoy, en Re dórico, con el cifrado de esa misma partitura (Dm, Am, G y Am7).',
    clef: 'treble',
    time: '3/4',
    meter: 3,
    accompaniment: 'twohand',
    sing: true,
    score: `
      | d4:h:mp d4:q | a4:8 a4:qd a4:q | e4:qd f4:8 e4:q | d4:hd | r:q a4:q c5:q | d5:h c5:q | a4:q b4:q g4:q | a4:h d5:q
      | d5:h d5:q | c5:h a4:q | a4:q g4:q f4:q | e4:hd | d4:h a4:q | g4:h f4:q | e4:q d4:q c4:q | d4:hd |`,
    chords: '| Dm | Dm | Am | Dm | Am | Dm | Dm G@2 | Dm | Dm | Am | Dm | Am | Dm | Am7 | Am7 | Dm |',
  },
  {
    id: 'aura-lea',
    title: 'Aura Lea',
    source: 'George R. Poulton (música) y W. W. Fosdick (letra), 1861. Dominio público; es la melodía de «Love Me Tender». Melodía de la partitura del artículo «Aura Lea» de Wikipedia (en inglés): la estrofa, de 8 compases. Cifrado sugerido con G, A7 y D7.',
    clef: 'treble',
    time: '2/4',
    meter: 2,
    key: 'G',
    accompaniment: 'twohand',
    sing: true,
    score: `
      | d4:8d:mp g4:16 f#4:8 g4:8 | a4:8 e4:8 a4:q | g4:8 f#4:8 e4:8 f#4:8 | g4:qd r:8
      | d4:8d g4:16 f#4:8 g4:8 | a4:8 e4:8 a4:q | g4:8 f#4:8 e4:8 f#4:8 | g4:h |`,
    chords: '| G | A7 | D7 | G | G | A7 | D7 | G |',
  },
];

// Las mismas canciones con otro acompañamiento o en otra tonalidad (para transportar).
const variant = (id: string, suffix: string, title: string, note: string, extra: Partial<PieceSource>): PieceSource => {
  const p = SOURCES.find((x) => x.id === id)!;
  return { ...p, id: `${id}-${suffix}`, title: `${p.title}${title}`, source: `${p.source} ${note}`, ...extra };
};
const BROKEN: PieceSource[] = [
  ...['michael', 'gracia', 'korobeiniki'].map((id) =>
    variant(id, 'quebrado', ', acordes quebrados', 'Izquierda en acordes quebrados: fundamental, tercera, quinta, tercera.', {
      accompaniment: 'broken',
    }),
  ),
  variant('mananitas', 'vals', ', en vals', 'Izquierda en vals: el bajo en el primer tiempo y el acorde en los otros dos.', {
    accompaniment: 'waltz',
  }),
  variant('gracia', 'vals', ', en vals', 'Izquierda en vals: el bajo en el primer tiempo y el acorde en los otros dos.', {
    accompaniment: 'waltz',
  }),
  variant('oda-cifrado', 'alberti', ', bajo de Alberti', 'Izquierda en bajo de Alberti: fundamental, quinta, tercera, quinta.', {
    accompaniment: 'alberti',
  }),
  // Etapa 4: a dos manos, mientras la app canta la melodía.
  ...['michael', 'mananitas'].map((id) =>
    variant(id, 'dos-manos', ', a dos manos', 'A dos manos: el bajo con la izquierda y el acorde con la derecha; la melodía la canta la app.', {
      accompaniment: 'twohand',
      sing: true,
    }),
  ),
  variant('noche-de-paz', 'dos-manos', ', a dos manos', 'A dos manos, con inversiones: el bajo camina por grados (C/E, G7/D, G7/B).', {
    accompaniment: 'twohand',
    sing: true,
    chords: '| C | C | G7/D | C/E | F | C/E | F | C | G7/B | C | C/G G7 | C |',
  }),
  variant('auld-lang-syne', 'dos-manos', ', a dos manos', 'A dos manos, con acordes suspendidos: Csus4 resuelve en C7.', {
    accompaniment: 'twohand',
    sing: true,
    chords: '| | F | Csus4 C7@3 | F | Bb | F | Csus4 C7@3 | Dm C7@4 | F | F | Csus4 C7@3 | F | Bb | F | Csus4 C7@3 | Dm C7@4 | F |',
  }),
  variant('oda-cifrado', 'sol', ', en Sol', 'Escrita en Do; se toca transportada a Sol mayor.', {
    transpose: { semitones: 7, steps: 4, name: 'Sol mayor' },
  }),
  variant('michael', 'fa', ', en Fa', 'Escrita en Do; se toca transportada a Fa mayor.', {
    transpose: { semitones: 5, steps: 3, name: 'Fa mayor' },
  }),
];

// --- Etapa 6: piano popular. Las mismas canciones con acordes de séptima y en estilos; y tablas de acordes sin melodía
// (como las de los cancioneros y los libros de jazz), para el blues y el ii–V–I.
/** Una tabla de acordes de 4/4: compases vacíos (solo el cifrado), como se practica una progresión. */
const chart = (id: string, title: string, source: string, chords: string, accompaniment: PieceSource['accompaniment']): PieceSource => {
  const bars = chords.split('|').map((b) => b.trim()).filter(Boolean).length;
  return { id, title, source, clef: 'treble', time: '4/4', meter: 4, accompaniment, score: `| ${Array(bars).fill('s:w').join(' | ')} |`, chords };
};
const POPULAR: PieceSource[] = [
  variant('auld-lang-syne', 'septimas', ', con séptimas', 'Rearmonizada con acordes de séptima y sexta (Fmaj7, Gm7–C7, Dm7, F6), sobre la armonización de la etapa 3; la melodía con la derecha y la izquierda en shells (Levine, The Jazz Piano Book).', {
    accompaniment: 'shell',
    chords: '| | Fmaj7 | Gm7 C7@3 | Fmaj7 | Bbmaj7 | Fmaj7 | Gm7 C7@3 | Dm7 C7@4 | F6 | Fmaj7 | Gm7 C7@3 | Fmaj7 | Bbmaj7 | Fmaj7 | Gm7 C7@3 | Dm7 C7@4 | F6 |',
  }),
  variant('rio-rojo', 'balada', ', en balada', 'En estilo balada: la izquierda en corcheas (fundamental, quinta, octava, quinta) y el acorde con la derecha; la melodía la canta la app.', {
    accompaniment: 'ballad',
    sing: true,
  }),
  variant('bella-ciao', 'bolero', ', en bolero', 'En ritmo de bolero (el patrón clásico cubano): el bajo con la izquierda y el acorde con la derecha; la melodía la canta la app.', {
    accompaniment: 'bolero',
  }),
  variant('michael', 'bossa', ', en bossa nova', 'En bossa nova, rearmonizada con acordes de séptima (Cmaj7, Am7, Dm7–G7, C6): el bajo en 1 y 3, el acorde con la derecha; la melodía la canta la app.', {
    accompaniment: 'bossa',
    sing: true,
    chords: '| | Cmaj7 | Cmaj7 | Fmaj7 | Cmaj7 | Am7 | Dm7 G7@3 | Cmaj7 G7@3 | C6 |',
  }),
  variant('michael', 'bossa-sincopas', ', bossa nova con síncopas', 'En bossa nova con las síncopas de la derecha (justo después del 2 y justo antes del 4), rearmonizada con acordes de séptima; la melodía la canta la app.', {
    accompaniment: 'bossa-sync',
    sing: true,
    chords: '| | Cmaj7 | Cmaj7 | Fmaj7 | Cmaj7 | Am7 | Dm7 G7@3 | Cmaj7 G7@3 | C6 |',
  }),
  chart(
    'blues-do',
    'Blues de 12 compases en Do',
    'La forma del blues de doce compases (I–IV–V con séptimas, con el V en el último compás para volver a empezar). Izquierda en shuffle: fundamental y quinta, fundamental y sexta.',
    '| C7 | C7 | C7 | C7 | F7 | F7 | C7 | C7 | G7 | F7 | C7 | G7 |',
    'shuffle',
  ),
  chart(
    'blues-fa',
    'Blues de 12 compases en Fa',
    'La forma del blues de doce compases, en Fa: F7, B♭7 y C7. Izquierda en shuffle: fundamental y quinta, fundamental y sexta.',
    '| F7 | F7 | F7 | F7 | Bb7 | Bb7 | F7 | F7 | C7 | Bb7 | F7 | C7 |',
    'shuffle',
  ),
  chart(
    'ii-v-i',
    'ii–V–I en Do, Fa y Si♭',
    'La progresión ii–V–I mayor (Levine, The Jazz Piano Book), en tres tonalidades, con novenas y trecenas: voicings sin fundamental con la izquierda.',
    '| Dm9 | G13 | Cmaj9 | Cmaj9 | Gm9 | C13 | Fmaj9 | Fmaj9 | Cm9 | F13 | Bbmaj9 | Bbmaj9 |',
    'rootless',
  ),
];

// --- Etapa 3: Burgmüller, 25 estudios fáciles y progresivos Op. 100 ---
// Transcritos de la edición Litolff que publica Mutopia Project (dominio público), comprobados con su MIDI.

const BURGMULLER: PieceSource[] = [
  {
    id: 'candeur',
    title: 'La candeur (La franqueza)',
    source:
      'J. F. F. Burgmüller, 25 estudios fáciles y progresivos Op. 100, n.º 1 (1851). Edición Litolff ' +
      '(Mutopia Project, 25EF-01, dominio público). Sin repeticiones: después del compás 15 se toca la 2.ª casilla. ' +
      'En el compás 13 la derecha tiene dos voces (Sol y Fa♯ blancas sobre corcheas): aquí se tocan como una sola. ' +
      'En el último compás el Sol de la izquierda está ligado: aquí se vuelve a tocar.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    expression: 'Allegro moderato',
    score: `
      | g5:8:5:p e5:8:3 d5:8 c5:8 g5:8 e5:8 d5:8 c5:8 | c6:8:5:> a5:8 g5:8 f5:8:! c6:8 a5:8 g5:8 f5:8
      | g5:8:5 e5:8 d5:8 c5:8 b4:8:2 c5:8:1 e5:8:3 f5:8 | g5:8 e5:8 d5:8 c5:8 b4:8:2 c5:8:1 d5:8 e5:8
      | g5:8 f5:8 e5:8 d5:8 g5:8 f5:8 e5:8 d5:8 | f5:8:4 e5:8 d5:8 c5:8 f5:8 e5:8 d5:8 c5:8
      | b4:8:3:< a4:8 c5:8:4 b4:8:! d5:8 c5:8 b4:8 a4:8 | g4:8 b4:8 c5:8 d5:8 g5:q r:q
      | f5:8:5:p d5:8 c5:8 b4:8 f5:8 d5:8 c5:8 b4:8 | c5+e5:w
      | f5:8:5 d5:8 c5:8 b4:8 f5:8 d5:8 c5:8 b4:8 | c5+e5:w
      | g5:8:5 eb5:8 d5:8 c5:8 f#5:8 eb5:8 d5:8 c5:8 | a5:8:5 g5:8 c5:8:1 d5:8 f5:8:5 e5:8 g4:8:1 a4:8
      | c5:8:4:p b4:8 g4:8 a4:8 c5:8:4 b4:8:1 e5:8:5 d5:8 | c5:8:3 b4:8 c5:8:3 d5:8 e5:8 f5:8 g5:8 c5:8:1
      | f5:8:5 d5:8 c5:8 b4:8 f5:8 d5:8 c5:8 b4:8 | c5:8:3 b4:8 c5:8:1 d5:8 e5:8 f5:8 g5:8 c5:8
      | f5:8:5 d5:8 c5:8 b4:8 f5:8 d5:8 c5:8 b4:8 | c5:q r:q r:h
      | g4+c5+e5:h r:h | e4+c5:w:pp |`,
    left: `
      | c3+e3+g3:w | c3+f3+a3:w | c3+e3+g3:w:~ | c3+e3+g3:w
      | b2+f3+g3:w | c3+e3+g3:w | d3+f#3+c4:w | g3+b3:hd r:q
      | g3:8:5 b3:8 c4:8 d4:8 g3:8 b3:8 c4:8 d4:8 | g3:8:5 a3:8 b3:8 c4:8 d4:8 c4:8:2 e4:8:1 c4:8:2
      | g3:8:5 b3:8 c4:8 d4:8 g3:8 b3:8 c4:8 d4:8 | g3:8:5 a3:8 b3:8 c4:8 d4:8 c4:8:2 e4:8:1 c4:8:2
      | a3:h a3+c4:h | g3+c4+e4:w | g3+f4:h g3+f4:h | c4+e4:h r:h
      | c4+f4+ab4:h c4+f4+ab4:h | c4+e4+g4:w | c4+f4+ab4:h c4+f4+ab4:h
      | c4+e4+g4:q r:q c3:8:5 e3:8 f3:8 g3:8 | c3:h c3:8 e3:8 f3:8 g3:8 | c3+g3:w |`,
  },
  {
    id: 'arabesque',
    title: "L'arabesque (El arabesco)",
    source:
      'J. F. F. Burgmüller, 25 estudios fáciles y progresivos Op. 100, n.º 2 (1851). Edición Litolff ' +
      '(Mutopia Project, 25EF-02, dominio público). Sin repeticiones: se toca la 2.ª casilla de cada parte. ' +
      'Las corcheas sueltas van picadas (staccato): cortas y ligeras.',
    clef: 'treble',
    time: '2/4',
    meter: 2,
    key: 'Am',
    expression: 'Allegro scherzando',
    score: `
      | r:h | r:h
      | a4:16:1:p b4:16 c5:16 b4:16 a4:8 r:8 | a4:16 b4:16 c5:16 d5:16 e5:8 r:8
      | d5:16:1 e5:16 f5:16 g5:16 a5:8 r:8 | a5:16:1 b5:16 c6:16 d6:16 e6:8 r:8
      | r:8 e5:8:3 e5:8 f5:8 | d5:8 r:8 d5:q:~ | d5:8 g5:8 d5:8 e5:8 | c5:q c6:8 r:8
      | e5:qd:5:f b4:8 | c5:qd a4:8 | e5:qd b4:8 | c5:qd a4:8
      | a5:qd e5:8:2 | f5:qd e5:8 | d5:8 c5:8:3 b4:8 a4:8 | g#4:q e5:q:5
      | a4:16:1:p b4:16 c5:16 b4:16 a4:8 r:8 | a4:16 b4:16 c5:16 d5:16 e5:8 r:8
      | d5:16:1 e5:16 f5:16 g5:16 a5:8 r:8 | a5:16:1 b5:16 c6:16 d6:16 e6:8 r:8
      | r:8 b4:8:2 b4:8 c5:8 | a4:q e5:q:~ | e5:8 b4:8 b4:8 c5:8 | a4:16 b4:16 c5:16 b4:16 a4:8 r:8
      | d5:16:1 e5:16 f5:16 g5:16 a5:8 r:8 | a5:16:1 b5:16 c6:16 b5:16 a5:8 r:8
      | d6:16:1 e6:16 f6:16 g6:16 a6:8 r:8 | e4:16:f d4:16 c4:16 b3:16 a3:8 r:8 | c5+a5:h |`,
    left: `
      | a3+c4+e4:q a3+c4+e4:q | a3+c4+e4:q a3+c4+e4:q
      | a3+c4+e4:q a3+c4+e4:q | a3+c4+e4:q a3+c4+e4:q | a3+d4+f4:q a3+d4+f4:q | a3+c4+e4:q a3+c4+e4:q
      | g3+c4+e4:q g3+c4+e4:q | g3+b3+f4:q g3+b3+f4:q | g3+b3+f4:q g3+b3+f4:q | c4+e4:qd r:8
      | g#3:16:3 a3:16 b3:16 a3:16 g#3:8 r:8 | a3:16:5 b3:16 c4:16 d4:16 e4:8 r:8
      | g#3:16:3 a3:16 b3:16 a3:16 g#3:8 r:8 | a3:16:5 b3:16 c4:16 d4:16 e4:8 r:8
      | c#4:16:3 d4:16 e4:16 d4:16 c#4:8 r:8 | d4:16:5 e4:16 f4:16 g4:16 a4:8 g4:8
      | f4:8:1 e4:8 d4:8 d#4:8 | e4:8 d4:8 c4:8 b3:8
      | a3+c4+e4:q a3+c4+e4:q | a3+c4+e4:q a3+c4+e4:q | a3+d4+f4:q a3+d4+f4:q | a3+c4+e4:q a3+c4+e4:q
      | a3+d4+e4:q a3+d4+e4:q | a3+c4+e4:q a3+c4+e4:q | a3+d4+e4:q a3+d4+e4:q | a3+c4+e4:q a3+c4+e4:q
      | a3+d4+f4:q a3+d4+f4:q | a3+c4+e4:q a3+c4+e4:q | a3+d4+f4:q a3+d4+f4:q
      | e3:16 d3:16 c3:16 b2:16 a2:8 r:8 | a3+e4:h |`,
  },
  {
    id: 'pastorale',
    title: 'La pastorale',
    source:
      'J. F. F. Burgmüller, 25 estudios fáciles y progresivos Op. 100, n.º 3 (1851). Edición Litolff ' +
      '(Mutopia Project, 25EF-03, dominio público). Sin adornos (notas de gracia) y sin repetir los compases 3–10. ' +
      'En los compases 11–14 y 18 la izquierda tiene dos voces: aquí se escriben en una, y el bajo se sostiene con el dedo.',
    clef: 'treble',
    time: '6/8',
    meter: 3,
    key: 'G',
    expression: 'Andantino',
    score: `
      | g4:8:1:p b4:8:2 c5:8 d5:8 b4:8:1 e5:8:3 | d5:8 g5:8:5 e5:8:3 d5:8 b4:8 c5:8:2
      | d5:qd:p b4:8:1 d5:8:2 e5:8 | d5:qd g5:8 d5:8 b4:8:1 | a4:qd:2 c5:8 a4:8 b4:8 | g4:qd g4:8:1 b4:8:2 c5:8
      | d5:qd b4:8:1 d5:8:2 e5:8 | d5:qd d5:8 b4:8 g5:8 | f#5:qd e5:8 f#5:8 e5:8 | d5:qd d6:q r:8
      | a5:qd:mf c5:8:1 e5:8:4 d5:8 | b4:qd:1 d5:8 c#5:8 d5:8:1 | a5:qd c5:8:1 e5:8:4 d5:8 | b4:qd d5:8 e5:8 d5:8
      | c#5:hd:2 | d5:8 eb5:8:3 eb5:8:3 eb5:8:3 d5:8 c5:8 | b4:8:2 c5:8:1 d5:8 f#5:8:4 e5:8 c5:8:1 | b4:qd:2 a4:8:1 d5:8:4 d5:8:3
      | d5:qd:p b4:8 d5:8 e5:8 | d5:qd g5:8 d5:8 b4:8:1 | a4:qd:2 c5:8 a4:8 b4:8 | g4:qd g4:8:1 b4:8:2 c5:8
      | d5:qd:4 b4:8:1 d5:8:2 e5:8 | d5:qd c5:8 e5:8 g5:8 | g5:8 d5:8 b4:8:1 b4:q a4:8
      | g4:qd:p a4:8 e4:8 f#4:8 | g4:qd a4:8 e4:8 f#4:8 | g4:8:1 b4:8:2 d5:8:3 g5:8:1 b5:8 d6:8 | g6:q:pp r:8 r:qd |`,
    left: `
      | r:hd | r:hd
      | g3+b3+d4:8 g3+b3+d4:8 g3+b3+d4:8 g3+b3+d4:qd | g3+b3+d4:8 g3+b3+d4:8 g3+b3+d4:8 g3+b3+d4:qd
      | g3+c4+d4:8 g3+c4+d4:8 g3+c4+d4:8 g3+c4+d4:qd | g3+b3+d4:8 g3+b3+d4:8 g3+b3+d4:8 g3+b3+d4:qd
      | g3+b3+d4:8 g3+b3+d4:8 g3+b3+d4:8 g3+b3+d4:qd | g3+b3+d4:8 g3+b3+d4:8 g3+b3+d4:8 g3+b3+d4:qd
      | a3:8 a4:8 a4:8 g4:8 a4:8 g4:8 | f#4:8 a4:8 f#4:8 d4:q r:8
      | f#3+c4:8 d4:8 d4:8 d4:qd | g3+b3:8 d4:8 d4:8 d4:qd | f#3+c4:8 d4:8 d4:8 d4:qd | g3+b3:8 d4:8 d4:8 d4:qd
      | r:8 bb4:8:2 bb4:8 bb4:8 a4:8 g4:8 | f#4:hd | g4:qd c4+e4:qd | d4:8 g4:8 g4:8 f#4:q r:8
      | g3+b3+d4:8 g3+b3+d4:8 g3+b3+d4:8 g3+b3+d4:qd | g3+b3+d4:8 g3+b3+d4:8 g3+b3+d4:8 g3+b3+d4:qd
      | g3+c4+d4:8 g3+c4+d4:8 g3+c4+d4:8 g3+c4+d4:qd | g3+b3+d4:8 g3+b3+d4:8 g3+b3+d4:8 g3+b3+d4:qd
      | f3+g3+b3+d4:8 f3+g3+b3+d4:8 f3+g3+b3+d4:8 f3+g3+b3+d4:qd | e3+g3+c4:8 e3+g3+c4:8 e3+g3+c4:8 e3+g3+c4:qd
      | d3+g3+b3:qd d3:8 d4:8 c4:8 | g3+b3:8 g3+b3+d4:8 g3+b3+d4:8 g3+c4+d4:qd
      | g3+b3+d4:8 g3+b3+d4:8 g3+b3+d4:8 g3+c4+d4:qd | g3+b3+d4:q r:8 g3+b3+d4:q r:8 | g2:q r:8 r:qd |`,
  },
  {
    id: 'petite-reunion',
    title: 'Petite réunion',
    source:
      'J. F. F. Burgmüller, 25 estudios fáciles y progresivos Op. 100, n.º 4 (1851). Edición Litolff (Mutopia Project, 25EF-04, ' +
      'dominio público). Sin repetir las dos partes. En el compás 7 la edición pone sf (sforzando: un acento fuerte); aquí, f.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    expression: 'Allegretto',
    leftTreble: [19, 20],
    score: `
      | r:w | d5+f5:8:> c5+e5:8 b4+d5:8 a4+c5:8 g4+b4:8 f4+a4:8 e4+g4:8 d4+f4:8:! | c4+e4:q r:q r:h | d5+f5:8:> c5+e5:8 b4+d5:8 a4+c5:8 g4+b4:8 f4+a4:8 e4+g4:8 d4+f4:8:! | c4+e4:q r:q e4+c5:q r:q | c4+d4:q r:q b3+g4:q r:q | c6+e6:q:f:> b5+d6:8 a5+c6:8:! a5+c6:q:p g5+b5:8 f5+a5:8 | e5+g5:q c5+e5:8 d5+f5:8 e5+g5:q d5+f5:8 c5+e5:8 | c5+e5:q b4+d5:8 c5+e5:8 d5+f5:q d5+f5:8 c5+e5:8 | b4+d5:8:< c5+e5:8 d5+f5:8 e5+g5:8 f5+a5:8 g5+b5:8 a5+c6:8 b5+d6:8:! | c6+e6:q:f:> b5+d6:8 a5+c6:8:! a5+c6:q:p g5+b5:8 f5+a5:8 | e5+g5:q c5+e5:8 d5+f5:8 e5+g5:q d5+f5:8 c5+e5:8 | a4+f5:q:f g4+e5:8 f4+d5:8 f4+d5:q e4+c5:8 d4+b4:8 | e4+c5:q e4:8 d4:8 c4:q r:q | r:w | g4+b4:q a4+c5:8 b4+d5:8 b4+d5:q c5+e5:8 d5+f5:8 | d5+f5:h r:h | g4+b4:q:< a4+c5:8 b4+d5:8 b4+d5:q c5+e5:8 d5+f5:8:! | d5+f5:q b4+d5:8 c5+e5:8 d5+f5:h:~ | d5+f5:q b4+d5:8 c5+e5:8 d5+f5:h:~ | d5+f5:q b4+d5:8 c5+e5:8 d5+f5:q b4+d5:8 c5+e5:8 | d5+f5:q d5+f5:8:< e5+g5:8 f5+a5:8 g5+b5:8 a5+c6:8 b5+d6:8:! | c6+e6:q:f:> b5+d6:8 a5+c6:8:! a5+c6:q:p g5+b5:8 f5+a5:8 | e5+g5:q c5+e5:8 d5+f5:8 e5+g5:q d5+f5:8 c5+e5:8 | c5+e5:q b4+d5:8 c5+e5:8 d5+f5:q d5+f5:8 c5+e5:8 | b4+d5:8:< c5+e5:8 d5+f5:8 e5+g5:8 f5+a5:8 g5+b5:8 a5+c6:8 b5+d6:8:! | c6+e6:q:f:> b5+d6:8 a5+c6:8:! a5+c6:q:p g5+b5:8 f5+a5:8 | e5+g5:q c5+e5:8 d5+f5:8 e5+g5:q d5+f5:8 c5+e5:8 | a4+f5:q:f g4+e5:8 f4+d5:8 f4+d5:q e4+c5:8 d4+b4:8 | e4+c5:q e4:8 d4:8 c4:q r:q |`,
    left: `
      | g3:q:4:p a3:8 b3:8 c4:q e3:8 f3:8 | g3:w | g3:q:4 a3:8 b3:8 c4:8 e3:8 b3:8 a3:8 | g3:w | c3:q r:q a3:q:f r:q | f3:q r:q g3:q r:q | c3:h f3:q:3 a3:q:2 | c4:h:1 c3:h | a3:h:1 d3:h | g3:w:1 | c3:h f3:q:3 a3:q:2 | c4:h:1 c3:h | f3:h g3:h | c3:q g3:8 f3:8 c3+e3:q r:q | g3+b3:q:p a3+c4:8 b3+d4:8 b3+d4:q c4+e4:8 d4+f4:8 | d4+f4:h r:h | g3+b3:q a3+c4:8 b3+d4:8 b3+d4:q c4+e4:8 d4+f4:8 | d4+f4:q c4+e4:8 b3+d4:8 b3+d4:q a3+c4:8 g3+b3:8 | g3+b3:q r:q r:q ab4:q | g4:q r:q r:q ab3:q | g3:q r:q r:h | r:w | c3:h f3:q:3 a3:q:2 | c4:h:1 c3:h | a3:h:1 d3:h | g3:w:1 | c3:h f3:q:3 a3:q:2 | c4:h:1 c3:h | f3:h g3:h | c3:q g3:8 f3:8 c3+e3:q r:q |`,
  },
  {
    id: 'innocence',
    title: "L'innocence",
    source:
      'J. F. F. Burgmüller, 25 estudios fáciles y progresivos Op. 100, n.º 5 (1851). Edición Litolff (Mutopia Project, 25EF-05, ' +
      'dominio público). Sin repetir las dos partes: de las casillas de 1.ª y 2.ª vez se toca la 2.ª.',
    clef: 'treble',
    time: '3/4',
    meter: 3,
    key: 'F',
    expression: 'Moderato',
    score: `
      | a5:16:4:p g5:16 f5:16 e5:16 f5:16:4 e5:16 d5:16 c5:16 d5:16:4 c5:16 bb4:16 a4:16 | c5:8:3:> bb4:8:! bb4:q r:q | g5:16:5 f5:16 e5:16 d5:16 c5:16:< d5:16 e5:16 f5:16:1 g5:16 a5:16 bb5:16 c6:16:! | bb5:8:> a5:8:! a5:q r:q |
      | a5:16:5 g5:16 f5:16 e5:16 f5:16:3 e5:16 d5:16 c#5:16:2 d5:q:1 | g5:16:4 f5:16 e5:16 d5:16 e5:16:4 d5:16 c5:16 b4:16 c5:16:4 b4:16 a4:16 g4:16 | ab4:8:acc g4:8 a4:8:acc g4:8 e5:8:acc d5:8 | c5:8:. c5:8 b4:8 c5:8 d5:8 c5:8 |
      | c5:8:2:p:. c5:16:1 d5:16 e5:8:. e5:16:1 f5:16 g5:q | f5:8:. f5:16:1 g5:16 a5:8:. a5:16:1 bb5:16 c6:q | c6:8:2:.:8va c6:16:1:8va d6:16:8va e6:8:.:8va e6:16:1:8va f6:16:8va g6:q:8va | f6:8:.:8va f6:16:1:8va g6:16:8va a6:8:.:8va a6:16:1:8va bb6:16:8va c7:q:8va |
      | c7:16:5:f:8va bb6:16:8va a6:16:8va g6:16:8va f6:16:8va e6:16:3:8va d6:16:8va c6:16:8va bb5:16:4 a5:16 g5:16 f5:16 | d6:8:5:. d6:16 c6:16 bb5:8:. bb5:16:3 a5:16 g5:8:. g5:16:5 f5:16 | e5:16 d5:16 c5:16 d5:16 e5:16 f5:16:1 g5:16 a5:16 bb5:16 c6:16:1 d6:16 e6:16 | f6:8:. r:8 a3+f4:q:f r:q |`,
    left: `
      | f3+a3+c4:hd | f3+g3+d4:q f3+g3+d4:q f3+g3+d4:q | e3+bb3+c4:hd | f3+a3+c4:q f3+a3+c4:q f3+a3+c#4:q |
      | f3+a3+d4:h f3+a3+d4:q | g3+c4+e4:h g3+c4+e4:q | g3+b3+f4:q g3+b3+f4:q g3+b3+f4:q | c4+e4:8 r:8 r:q r:q |
      bb3:8 c4:8 bb3:8 c4:8 bb3:8 c4:8 | a3:8 c4:8 a3:8 c4:8 a3:8 c4:8 | bb3:8 c4:8 bb3:8 c4:8 bb3:8 c4:8 |
      | a3:8 c4:8 a3:8 c4:8 a3:8 c4:8 | f3+a3:hd | bb3+d4:8 r:8 r:q r:q | c3+bb3:hd |
      | f3+a3:8 r:8 f2:q r:q |`,
  },
  {
    id: 'la-chasse',
    title: "La chasse",
    source:
      "J. F. F. Burgmüller, 25 estudios fáciles y progresivos Op. 100, n.º 9 (1851). Edición Litolff (Mutopia Project" +
      ", 25EF-09, dominio público). La parte central se toca una vez, sin repetir.",
    clef: 'treble',
    time: '6/8',
    meter: 3,
    key: 'C',
    expression: "Allegro vivace",
    leftTreble: [14, 15, 16, 30, 31, 32, 33, 34, 35],
    score: `
      | s:h s:8 r:8 | r:hd | r:hd | r:hd |
      | r:hd:fermata | g5:8:5:f:.:ten g4:8:2:. g4:8:1:. g5:8:5:.:ten g4:8:2:. g4:8:1:. | g5:8:5:.:ten g4:8:2:. g4:8:1:. g5:8:.:ten g4:8:. g4:8:. | g5:8:.:ten g4:8:. g4:8:. g5:8:.:ten g4:8:. g4:8:. |
      | g5:8:5:>:. f5:8:. d5:8:2:. b4:8:1:. a4:8:2:. g4:8:!:. | g5:8:p:.:ten g4:8:. g4:8:. g5:8:.:ten g4:8:. g4:8:. | g5:8:.:ten g4:8:. g4:8:. g5:8:.:ten g4:8:. g4:8:. | g5:8:.:ten g4:8:. g4:8:. g5:8:.:ten g4:8:. g4:8:. |
      | g5:8 e5:8 c5:8 c6:q r:8 | b4+d5:qd:p b4+d5:qd | d5+f5:qd:> c5+eb5:qd:! | eb5+g5:qd c5+eb5:qd |
      | b4+d5:hd | b4+d5:qd b4+d5:qd | d5+f5:qd:> c5+eb5:qd:! | eb5+g5:qd c5+eb5:qd |
      | b4+d5:qd:~ b4+d5:8 r:8 r:8 | g5:8:5:f:.:ten g4:8:2:. g4:8:1:. g5:8:.:ten g4:8:. g4:8:. | g5:8:.:ten g4:8:. g4:8:. g5:8:.:ten g4:8:. g4:8:. | g5:8:.:ten g4:8:. g4:8:. g5:8:.:ten g4:8:. g4:8:. |
      | g5:8:5:>:. f5:8:. d5:8:2:. b4:8:. a4:8:2:. g4:8:!:. | g5:8:p:.:ten g4:8:. g4:8:. g5:8:.:ten g4:8:. g4:8:. | g5:8:.:ten g4:8:. g4:8:. g5:8:.:ten g4:8:. g4:8:. | g5:8:.:ten g4:8:. g4:8:. g5:8:.:ten g4:8:. g4:8:. |
      | g5:8 e5:8 c5:8 c6:q r:8 | e5:qd:4 a4:qd | c5:qd:> b4:qd:! | a4:qd:1 g#4:qd:2 |
      | b4:qd:4 a4:qd:1 | e5:qd:2:< a5:qd:5:! | g5:8:> f5:8 e5:8 d5:8 c5:8:3 b4:8:! | a4:8 f5:8:5 e5:8 b4:8:1 d5:8:3 c5:8 |
      | a4:8 c5:8:2 e5:8:3 a5:q r:8 | g5:8:5:f:.:ten g4:8:2:. g4:8:1:. g5:8:.:ten g4:8:. g4:8:. | g5:8:.:ten g4:8:. g4:8:. g5:8:.:ten g4:8:. g4:8:. | g5:8:.:ten g4:8:. g4:8:. g5:8:.:ten g4:8:. g4:8:. |
      | g5:8:5:>:. f5:8:. d5:8:2:. b4:8:. a4:8:2:. g4:8:!:. | g5:8:p:.:ten g4:8:. g4:8:. g5:8:.:ten g4:8:. g4:8:. | g5:8:.:ten g4:8:. g4:8:. g5:8:.:ten g4:8:. g4:8:. | g5:8:.:ten g4:8:. g4:8:. g5:8:.:ten g4:8:. g4:8:. |
      | g5:8 e5:8 c5:8 c6:8 r:8 r:8 | r:hd | r:hd | r:hd |
      | g5:8:5:f:.:ten g4:8:2:. g4:8:1:. g5:8:. r:8 r:8 | r:hd | r:hd | r:hd |
      | g5:8:5:.:ten g4:8:2:. g4:8:1:. g5:8:. r:8 r:8 | g5:8:5:.:ten g4:8:2:. g4:8:1:. g5:8:. r:8 r:8 | g5:8:5:.:ten g4:8:2:. g4:8:1:. g5:8:. r:8 c4+e4:8:. | c4+e4:q:.:ten c4+e4:8:. c4+e4:q:.:ten c4+e4:8:. |
      | c4+e4:hd:fermata |`,
    left: `
      | s:h s:8 c3+e3+g3:8:p:. | c3+e3+g3:q:.:ten c3+e3+g3:8:. c3+e3+g3:q:.:ten c3+e3+g3:8:. | c3+e3+g3:q:.:ten e3+g3+c4:8:. e3+g3+c4:q:.:ten g3+c4+e4:8:. | g3+c4+e4:q:.:ten e3+g3+c4:8:. e3+g3+c4:q:.:ten g3+b3+d4:8:. |
      | g3+b3+d4:hd:f:fermata | e3+c4:qd g3+d4:qd | d4+f4:qd c4+e4:qd | e3+c4:qd c4+e4:qd |
      | g3+d4:hd | e3+c4:qd g3+d4:qd | d4+f4:qd c4+e4:qd | e3+c4:qd g3+d4:qd |
      | e3+c4:qd c3:q r:8 | r:8 f#4:8:2 g4:8 r:8 f#4:8 g4:8 | r:8 f#4:8 g4:8 r:8 f#4:8 g4:8 | r:8 f#4:8 g4:8 r:8 f#4:8 g4:8 |
      | r:8 g3:8:5 b3:8 d4:8 b3:8 g3:8 | r:8 f#3:8:2 g3:8 r:8 f#3:8 g3:8 | r:8 f#3:8 g3:8 r:8 f#3:8 g3:8 | r:8 f#3:8 g3:8 r:8 f#3:8 g3:8 |
      | r:8 f#3:8 g3:8 g2:8:. r:8 r:8 | e3+c4:qd g3+d4:qd | d4+f4:qd c4+e4:qd | e3+c4:qd c4+e4:qd |
      | g3+d4:hd | e3+c4:qd g3+d4:qd | d4+f4:qd:acc c4+e4:qd | e3+c4:qd g3+d4:qd |
      | e3+c4:qd c3:q r:8 | a3:8:p c4:8 e4:8 a3:8 c4:8 e4:8 | a3:8 d4:8 f4:8 a3:8 d4:8 f4:8 | a3:8 d4:8 f4:8 a3:8 d4:8 f4:8 |
      | a3:8 c4:8 e4:8 a3:8 c4:8 e4:8 | a3:8 c#4:8 g4:8 a3:8 c#4:8 g4:8 | d4+f4:q r:8 r:q r:8 | e3+a3+c4:q r:8 e3+g#3+d4:q r:8 |
      | a3+c4:q r:8 a2:q r:8 | e3+c4:qd g3+d4:qd | d4+f4:qd c4+e4:qd | e3+c4:qd c4+e4:qd |
      | g3+d4:hd | e3+c4:qd g3+d4:qd | d4+f4:qd:acc c4+e4:qd | e3+c4:qd g3+d4:qd |
      | e3+c4:qd:~ e3+c4:8 r:8 c3+e3+g3:8:p:. | c3+e3+g3:q:.:ten c3+e3+g3:8:. c3+e3+g3:q:.:ten c3+e3+g3:8:. | c3+e3+g3:q:.:ten e3+g3+c4:8:. e3+g3+c4:q:.:ten g3+c4+e4:8:. | g3+c4+e4:q:.:ten e3+g3+c4:8:. e3+g3+c4:q:.:ten g3+b3+d4:8:. |
      | g3+b3+d4:qd:~ g3+b3+d4:8 r:8 c3+e3+g3:8:p:. | c3+e3+g3:q:.:ten c3+e3+g3:8:. c3+e3+g3:q:.:ten c3+e3+g3:8:. | c3+e3+g3:q:.:ten e3+g3+c4:8:. e3+g3+c4:q:.:ten g3+c4+e4:8:. | g3+c4+e4:q:.:ten e3+g3+c4:8:. e3+g3+c4:q:.:ten g3+b3+d4:8:. |
      | g3+b3+d4:qd:~ g3+b3+d4:q g3+d4:8 | e3+c4:qd:~ e3+c4:q g3+d4:8 | e3+c4:qd:~ e3+c4:8 r:8 c3+g3:8:pp | c3+g3:q c3+g3:8 c3+g3:q c3+g3:8 |
      | c3+g3:hd:fermata |`,
  },
  {
    id: 'bergeronnette',
    title: "La bergeronnette",
    source:
      "J. F. F. Burgmüller, 25 estudios fáciles y progresivos Op. 100, n.º 11 (1851). Edición Litolff (Mutopia Projec" +
      "t, 25EF-11, dominio público). Sin repetir las partes: de las casillas de 1.ª y 2.ª vez se toca la 2.ª. Los com" +
      "pases en que la izquierda baja a un Do grave van en clave de Fa.",
    clef: 'treble',
    time: '2/4',
    meter: 2,
    key: 'C',
    expression: "Allegretto",
    leftTreble: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27],
    score: `
      | g6:16 e6:16 c6:8:. e6:16 c6:16 g5:8:. | c6:16 g5:16 e5:8:. g5:16 e5:16 c5:8:. | c5+f#5:8:. r:8 c5+f5:8:. r:8 | c5+e5:8:. r:8 c5+eb5+a5:8:. r:8 |
      | c5+d5:q:. r:q | b4+g5:q:. r:q:fermata | c5:16:1 e5:16:2 g5:8:4:. g5:8:4:. g5:8:4:. | e5:16:1 g5:16:2 c6:8:5:. c6:8:5:. c6:8:5:. |
      | c6:16:5:> a5:16 f5:8:. c6:16 ab5:16 f5:8:!:. | c6:16:5 g5:16 e5:8:1:. e5:8:2:. e5:8:2:. | g5:16:4 f5:16 d5:8:. g5:16 f5:16 d5:8:. | a5:16:5 g5:16 c5:8:1:. c5:8:2:. c5:8:2:. |
      | e5:16:4 d5:16 a4:8:. c5:16:4 b4:16 g4:8:. | c5:q r:q | c5+e5:q a4+c5:q | c5+e5:q a4+c5:q |
      | f5+a5:q:acc d5+f5:q | c5+e5:h | e5:16:5 c5:16 g4:8:. g5:16 e5:16 c5:8:. | c6:16 g5:16 e5:8:. e6:16 c6:16 g5:8:. |
      | g6:16:5:8va f6:16:8va e6:16:8va d6:16:8va e6:16:8va d6:16:8va c6:16:8va b5:16:2:8va | c6:16:8va e6:16:8va g6:8:.:8va g6:8:.:8va g6:8:.:8va | g6:q:>:8va b5:q:2:!:8va | c6:16:1:8va e6:16:8va g6:8:.:8va g6:8:.:8va g6:8:.:8va |
      | g6:q:>:8va b5:q:2:!:8va | c6:16:8va e6:16:8va g6:8:.:8va b5:16:8va d6:16:8va g6:8:.:8va | c6:16:8va e6:16:8va g6:8:.:8va b5:16:8va d6:16:8va g6:8:.:8va | c6:8:8va r:8 e4+c5:q |
      | e4+c5:q r:q |`,
    left: `
      | c5:16:p e5:16 g5:8:. g4:16 c5:16 e5:8:. | e4:16 g4:16 c5:8:. c4:16 e4:16 g4:8:1:. | a4:8:2:. r:8 ab4:8:3:. r:8 | g4:8:1:. r:8 f#4:8:. r:8
      | g4:q:sf:. r:q | g3+f4:q:. r:q:fermata | c4+e4:8:p:. r:8 r:q | c4+e4+g4:8:. r:8 r:q
      | c4+f4+a4:8:. r:8 c4+f4+ab4:8:. r:8 | c4+e4+g4:q r:q | b3+g4:8:. r:8 b3+g4:8:. r:8 | c4+e4:q r:q
      | c4+f#4:8:. r:8 c4+f4:8:. r:8 | c4+e4:8:. r:8 c3:8 r:8 | a3:16:5:mf c4:16 e4:8:. e4:8:. e4:8:. | a3:16 c4:16 e4:8:. e4:8:. e4:8:.
      | d4:16 f4:16 a4:8:. d4:16 f4:16 a4:8:. | a3:16 c4:16 e4:8:. e4:8:. e4:8:. | g3:16 c4:16 e4:8:. c4:16 e4:16 g4:8:. | e4:16 g4:16 c5:8:. g4:16 c5:16 e5:8:.
      | g4:8:f r:8 g3+f4:q | c4+e4:q r:q | g3:16 b3:16 d4:8:1:. d4:8:2:. d4:8:2:. | c4+e4:q r:q
      | g3:16 b3:16 d4:8:1:. d4:8:2:. d4:8:2:. | c4+e4:8 r:8 d4:16 b3:16 g3:8:. | e4:16 c4:16 g3:8:. d4:16 b3:16 g3:8:. | c4+e4:8 r:8 c3+g3:q:f
      | c3+g3:q r:q |`,
  },
  {
    id: 'gracieuse',
    title: "La gracieuse",
    source:
      "J. F. F. Burgmüller, 25 estudios fáciles y progresivos Op. 100, n.º 8 (1851). Edición Litolff (Mutopia Project" +
      ", 25EF-08, dominio público). Sin repetir la primera parte; el «D.C. al Fine» está escrito: los compases 17 a 2" +
      "4 son los 1 a 8 otra vez.",
    clef: 'treble',
    time: '3/4',
    meter: 3,
    key: 'F',
    expression: "Moderato",
    score: `
      | c5:8:3 d5:32 c5:32 b4:32 c5:32:1 f5:8:3 g5:32 f5:32 e5:32 f5:32:1 a5:8:3 r:8 | c5:8:3 d5:32 c5:32 b4:32 c5:32:1 g5:8:3 a5:32 g5:32 f#5:32 g5:32:1 bb5:8 r:8 | e5:8:3 f5:32 e5:32 d#5:32 e5:32:1 g5:8:3 a5:32 g5:32 f#5:32 g5:32:1 c6:8:4 r:8 | c6:8:2:< d6:32:1 e6:32 f6:32 g6:32:! a6:8:> g6:32 f6:32 e6:32 d6:32 c6:8:2:! r:8
      | c6:8:3:acc d6:32 c6:32 b5:32 c6:32 a5:8:1 bb5:32:4 a5:32 g#5:32 a5:32:5 d5:8:1 r:8 | bb5:8:3 c6:32 bb5:32 a5:32 bb5:32 g5:8:1 a5:32:4 g5:32 f#5:32 g5:32 d5:8 r:8 | e5:8:3 f5:32 e5:32 d#5:32 e5:32:1 g5:8 a5:32 g5:32 f#5:32 g5:32:1 c6:8:3 d6:32 c6:32 b5:32 c6:32:1 | f6:8:3:8va g6:32:8va f6:32:8va e6:32:8va f6:32:1:8va c7:8:3:8va d7:32:8va c7:32:8va b6:32:8va c7:32:1:8va f7:8:4:8va r:8
      | g4+c5+e5:qd g4+c5+e5:8:. g4+b4+d5:8:. g4+c5+e5:8:. | g4+b4+f5:qd:acc g4+b4+f5:8:. g4+b4+f5:8:. g4+b4+e5:8:. | g4+b4+e5:8:. g4+b4+d5:8:. g4+b4+e5:8:. g4+b4+d5:8:. g4+b4+e5:8:. g4+b4+d5:8:. | g4+c5:8 d5:32:4 c5:32 b4:32 c5:32 e5:8:3 f5:32 e5:32 d#5:32 e5:32 g5:8 r:8
      | g4+c5+e5:qd g4+c5+e5:8:. g4+b4+d5:8:. g4+c5+e5:8:. | g4+b4+f5:qd:acc g4+b4+f5:8:. g4+b4+f5:8:. g4+b4+e5:8:. | g4+b4+e5:8:. g4+b4+d5:8:. g4+b4+e5:8:. g4+b4+d5:8:. g4+b4+e5:8:. g4+b4+d5:8:. | g4+c5:8:. c5:q c5:q c5:8
      | c5:8:3 d5:32 c5:32 b4:32 c5:32:1 f5:8:3 g5:32 f5:32 e5:32 f5:32:1 a5:8:3 r:8 | c5:8:3 d5:32 c5:32 b4:32 c5:32:1 g5:8:3 a5:32 g5:32 f#5:32 g5:32:1 bb5:8 r:8 | e5:8:3 f5:32 e5:32 d#5:32 e5:32:1 g5:8:3 a5:32 g5:32 f#5:32 g5:32:1 c6:8:4 r:8 | c6:8:2:< d6:32:1 e6:32 f6:32 g6:32:! a6:8:> g6:32 f6:32 e6:32 d6:32 c6:8:2:! r:8
      | c6:8:3:acc d6:32 c6:32 b5:32 c6:32 a5:8:1 bb5:32:4 a5:32 g#5:32 a5:32:5 d5:8:1 r:8 | bb5:8:3 c6:32 bb5:32 a5:32 bb5:32 g5:8:1 a5:32:4 g5:32 f#5:32 g5:32 d5:8 r:8 | e5:8:3 f5:32 e5:32 d#5:32 e5:32:1 g5:8 a5:32 g5:32 f#5:32 g5:32:1 c6:8:3 d6:32 c6:32 b5:32 c6:32:1 | f6:8:3:8va g6:32:8va f6:32:8va e6:32:8va f6:32:1:8va c7:8:3:8va d7:32:8va c7:32:8va b6:32:8va c7:32:1:8va f7:8:4:8va r:8 |`,
    left: `
      | f3+a3+c4:h:p f3+a3+c4:8:. f3+a3+c4:8:. | e3+bb3+c4:h e3+bb3+c4:8:. e3+bb3+c4:8:. | g3+bb3+c4:h g3+bb3+c4:8:. g3+bb3+c4:8:. | f3+a3+c4:h f3+a3+c4:8:. f3+a3+c4:8:.
      | d3+f#3+c4:h d3+f#3+c4:8:. d3+f#3+c4:8:. | g3+bb3:h g3+bb3:8:. g3+bb3:8:. | c3+g3+bb3:8 r:8 c3+g3+bb3:8 r:8 c3+g3+bb3:8 r:8 | f3+a3:h f2:8:pp r:8
      | c4:8:3:mf d4:32 c4:32 b3:32 c4:32:. g3:h | d4:8:2 e4:32 d4:32 c#4:32 d4:32 g3:h | g3+f4:8 g3+f4:8 g3+f4:8 g3+f4:8 g3+f4:8 g3+f4:8 | c4+e4:h:~ c4+e4:8 g3:8:5:.
      | c4:8:3 d4:32 c4:32 b3:32 c4:32:. g3:h | d4:8:2 e4:32 d4:32 c#4:32 d4:32 g3:h | g3+f4:8 g3+f4:8 g3+f4:8 g3+f4:8 g3+f4:8 g3+f4:8 | c4+e4:8 c4:8:1:. b3+c4:8:. bb3+c4:8:. a3+c4:8:. g3+c4:8:.
      | f3+a3+c4:h:p f3+a3+c4:8:. f3+a3+c4:8:. | e3+bb3+c4:h e3+bb3+c4:8:. e3+bb3+c4:8:. | g3+bb3+c4:h g3+bb3+c4:8:. g3+bb3+c4:8:. | f3+a3+c4:h f3+a3+c4:8:. f3+a3+c4:8:.
      | d3+f#3+c4:h d3+f#3+c4:8:. d3+f#3+c4:8:. | g3+bb3:h g3+bb3:8:. g3+bb3:8:. | c3+g3+bb3:8 r:8 c3+g3+bb3:8 r:8 c3+g3+bb3:8 r:8 | f3+a3:h f2:8:pp r:8 |`,
  },
  {
    id: 'tendre-fleur',
    title: "Tendre fleur",
    source:
      "J. F. F. Burgmüller, 25 estudios fáciles y progresivos Op. 100, n.º 10 (1851). Edición Litolff (Mutopia Projec" +
      "t, 25EF-10, dominio público). Sin repetir las partes.",
    clef: 'treble',
    time: '4/4',
    meter: 4,
    key: 'D',
    expression: "Moderato",
    leftTreble: [2, 3, 4, 5, 6, 7, 8, 18, 19, 20, 21, 22, 23, 24],
    score: `
      | d4:8:1:p e4:8:3:. f#4:8:2 a4:8:4:. a4:8:1 d5:8:3:. d5:8:2 f#5:8:4:. | f#5:8:4 e5:8 c#5:8 a4:8 a5:h:5 | a5:8:1 f#6:8:4:. f#6:8 d6:8:. d6:8:3 a5:8:1:. a5:8:4 f#5:8:2:. | f#5:8:4 e5:8 c#5:8 a4:8 a5:h |
      | a5:8:5 g5:8 f#5:8 e5:8 d5:q:< e5:8 f#5:8 | g5:8:>:! f#5:8 e5:8 d5:8:! c#5:8:2 e5:8:1 a5:8:2 c#6:8:4 | d6:8:5 b5:8:3 a5:8 g5:8 f#5:8:3 g5:8 f#5:8 e5:8 | d5:8 b4:8:3 a4:8 g4:8 f#4+d5:q r:q |
      | c#5:h:2:mf:~ c#5:8 c#5:8:< e5:8 a5:8 | g#5:h:>:!:~ g#5:8:! f#5:8 e5:8 d5:8 | c#5:h:2:~ c#5:8 c#5:8:< e5:8 a5:8 | g#5:h:>:!:~ g#5:8:! f#5:8 e5:8 d5:8 |
      | c#5:8:2 e5:8:4 d5:16:grace e5:16:grace d5:8 c#5:8 b4:8 d5:8:4 c#5:16:grace d5:16:grace c#5:8 b4:8 | a4:8 e5:8 c#5:8 a4:8 g#4:8:3 e4:8 f#4:8 g#4:8 | a4:8 g#4:8 b4:8 a4:8 g4:8 f#4:8 a4:8 g4:8 | f#4:8 e4:8 g4:8:4 f#4:8 a4:8:. g4:8:. f#4:8:. e4:8:. |
      | d4:8:1:p f#4:8:3:. f#4:8:2 a4:8:4:. a4:8:1 d5:8:3:. d5:8:2 f#5:8:4:. | f#5:8:4 e5:8 c#5:8 a4:8 a5:h:5 | a5:8:1 f#6:8:4:. f#6:8 d6:8:. d6:8:3 a5:8:1:. a5:8:4 f#5:8:2:. | f#5:8:4 e5:8 c#5:8 a4:8 a5:h |
      | a5:8:5 g5:8 f#5:8 e5:8 d5:q:< e5:8 f#5:8 | g5:8:>:! f#5:8 e5:8 d5:8:! c#5:8:2 e5:8:1 a5:8:2 c#6:8:4 | d6:8:5 b5:8 a5:8 g5:8 f#5:8:3 g5:8 f#5:8 e5:8 | d5:8 b4:8:3 a4:8 g4:8 f#4+d5:q r:q |`,
    left: `
      | r:w | a3+g4:h g4:8 e4:8 c#4:8 a3:8 | d4+f#4:q r:q r:h | a3+g4:h g4:8 e4:8 c#4:8 a3:8 |
      | d4+f#4:q r:q b4:8:1 a4:8 g4:8 f#4:8 | e4:8 f#4:8 g4:8 g#4:8 a4:qd g4:8:2 | f#4:8 g4:8 f#4:8 b4:8 a4:8 b4:8 a4:8 g4:8 | f#4:8 g4:8:1 f#4:8 e4:8 d4:q r:q |
      | a3:8:5 c#4:8 c#4:8 e4:8 e4:h | b3:8:4 d4:8 d4:8 e4:8 e4:h | a3:8 c#4:8 c#4:8 e4:8 e4:h | b3:8 d4:8 d4:8 e4:8 e4:h |
      | a3:q r:q d4+f#4:q r:q | e3+c#4:q r:q e3+d4:q r:q | a3+c#4:q r:q r:h | r:w |
      | r:w | a3+g4:h g4:8 e4:8 c#4:8 a3:8 | d4+f#4:q r:q r:h | a3+g4:h g4:8 e4:8 c#4:8 a3:8 |
      | d4+f#4:q r:q b4:8:1 a4:8 g4:8 f#4:8 | e4:8 f#4:8 g4:8 g#4:8 a4:qd g4:8:2 | f#4:8 g4:8 f#4:8 b4:8 a4:8 b4:8 a4:8 g4:8 | f#4:8 g4:8:1 f#4:8 e4:8 d4:q r:q |`,
  },
  {
    id: 'progres',
    title: 'Le progrès',
    source:
      'J. F. F. Burgmüller, 25 estudios fáciles y progresivos Op. 100, n.º 6 (1851). Edición Litolff (Mutopia Project, 25EF-06, ' +
      'dominio público). Sin repetir los compases 1–8. Al final pone «D.C. al Fine»: se vuelve al principio y se termina ' +
      'donde pone Fine. Aquí la vuelta está escrita: los compases 17–24 son los 1–8 otra vez.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    expression: 'Allegro',
    score: `
      | e4:8:1:p f4:16 g4:16 a4:16:1 b4:16 c5:16 d5:16 e5:8 b4:8:2 c5:8:4 a4:8:2 | g4:8 a4:16 b4:16 c5:16:1 d5:16 e5:16 f5:16 g5:8 f#5:8 g5:8 e5:8:3 | f5:8:1 d6:8 d5:8:1 b5:8 b4:8:1 g5:8 f5:8 d5:8 | c5+e5:w | e4:8:1:p f4:16 g4:16 a4:16:1 b4:16 c5:16 d5:16 e5:8 b4:8:2 c5:8:4 a4:8:2 | g4:8 a4:16 b4:16 c5:16:1 d5:16 e5:16 f5:16 g5:8 f#5:8 g5:8 e5:8:3 | f5:8:1 d6:8 d5:8:1 b5:8 b4:8:1 g5:8 f5:8 d5:8 | c5:8 d5:16 e5:16 f5:16:1 g5:16 a5:16 b5:16 c6:q:f r:q
      | r:8 c6:8:2:f e6:8 a5:8:2 c6:8 e5:8:1 a5:8 c5:8:1 | d5+f5:w | r:8 b5:8:2 d6:8 g5:8:2 b5:8 d5:8:1 g5:8 b4:8:1 | c5+e5:w | r:8 e4:8:1:p f4:8:2 e4:8 f#4:8:3 e4:8 g#4:8:3 e4:8 | a4:8:3 e4:8 b4:8:4:< e4:8 c5:8:5:! e4:8 a4:8 e4:8 | g#4:8 e5:8:5 b4:8:2 e5:8 c5:8 e5:8 a4:8 e5:8 | r:8 e5:q:f:> e5:q e5:q e5:8:!
      | e4:8:1:p f4:16 g4:16 a4:16:1 b4:16 c5:16 d5:16 e5:8 b4:8:2 c5:8:4 a4:8:2 | g4:8 a4:16 b4:16 c5:16:1 d5:16 e5:16 f5:16 g5:8 f#5:8 g5:8 e5:8:3 | f5:8:1 d6:8 d5:8:1 b5:8 b4:8:1 g5:8 f5:8 d5:8 | c5+e5:w | e4:8:1:p f4:16 g4:16 a4:16:1 b4:16 c5:16 d5:16 e5:8 b4:8:2 c5:8:4 a4:8:2 | g4:8 a4:16 b4:16 c5:16:1 d5:16 e5:16 f5:16 g5:8 f#5:8 g5:8 e5:8:3 | f5:8:1 d6:8 d5:8:1 b5:8 b4:8:1 g5:8 f5:8 d5:8 | c5:8 d5:16 e5:16 f5:16:1 g5:16 a5:16 b5:16 c6:q:f r:q |`,
    left: `
      | c3:8:5 d3:16 e3:16 f3:16 g3:16 a3:16:3 b3:16 c4:8 g#3:8:3 a3:8:2 f3:8:4 | e3:8 f3:16 g3:16 a3:16 b3:16 c4:16:3 d4:16 e4:8 d#4:8 e4:8 c4:8 | g3+d4:w | c4:8:2 e4:8:1 a3:8:4 c4:8:1 g3:8:4 c4:8:1 e3:8:5 c4:8:1 | c3:8:5 d3:16 e3:16 f3:16 g3:16 a3:16:3 b3:16 c4:8 g#3:8:3 a3:8:2 f3:8:4 | e3:8 f3:16 g3:16 a3:16 b3:16 c4:16:3 d4:16 e4:8 d#4:8 e4:8 c4:8 | g3+d4:hd g3+b3:q | c4:8:1 b3:16 a3:16 g3:16:1 f3:16 e3:16 d3:16 c3:q r:q
      | a3+c4:w | r:8 d4:8:2 f4:8:1 a3:8:4 d4:8:1 f3:8:4 a3:8:1 d3:8:5 | g3+b3:w | r:8 c4:8:2 e4:8:1 g3:8:4 c4:8:1 e3:8:4 g3:8 c3:8:5 | e3:h r:q d4:q:1 | c4:q:2 g#3:q:4 a3:q:3 c4:q:1 | b3:q:2 g#3:q:4 a3:q:3 c4:q:2 | e4:q:1 e4:q e4:q e4:q
      | c3:8:5 d3:16 e3:16 f3:16 g3:16 a3:16:3 b3:16 c4:8 g#3:8:3 a3:8:2 f3:8:4 | e3:8 f3:16 g3:16 a3:16 b3:16 c4:16:3 d4:16 e4:8 d#4:8 e4:8 c4:8 | g3+d4:w | c4:8:2 e4:8:1 a3:8:4 c4:8:1 g3:8:4 c4:8:1 e3:8:5 c4:8:1 | c3:8:5 d3:16 e3:16 f3:16 g3:16 a3:16:3 b3:16 c4:8 g#3:8:3 a3:8:2 f3:8:4 | e3:8 f3:16 g3:16 a3:16 b3:16 c4:16:3 d4:16 e4:8 d#4:8 e4:8 c4:8 | g3+d4:hd g3+b3:q | c4:8:1 b3:16 a3:16 g3:16:1 f3:16 e3:16 d3:16 c3:q r:q |`,
  },
];

// --- Etapa 3: Schumann, Álbum para la juventud Op. 68 ---

const SCHUMANN: PieceSource[] = [
  {
    id: 'melodie',
    title: 'Melodía',
    source:
      'R. Schumann, Álbum para la juventud Op. 68, n.º 1 (1848). Edición Peters (Mutopia Project, ' +
      'schumann-op68-01-melodie, dominio público). Sin repetir los compases 1–4. En los compases 8 y 16 la derecha ' +
      'tiene una voz interior: aquí se escribe en una sola, y el Fa de arriba se sostiene con el dedo.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    expression: 'Pas vite',
    score: `
      | e5:q:5:p d5:q c5:q b4:q | a4:8 c5:8 b4:8 d5:8 c5:q g4:q | g5:q:5 f5:q e5:q c5:q | b4:q:1 f#4+a4:q g4:q:1 r:q
      | d5:q:3 c5:q b4:q r:q | f5:q:3 e5:q d5:q r:q | a5:q:5 g5:q:> f5:q e5:q:! | d5:8 f5:8 e5:8 g5:8 a4+f5:8 c5:8 b4:8 d5:8
      | c5+e5:q d5:q c5:q b4:q | a4:8 c5:8 b4:8 d5:8 c5:q g4:q | a5:q:5 g5:q b4+f5:q c5+e5:q | d5:8:3 f5:8:5 b4:8:1 d5:8:3 c5:q:2 r:q
      | d5:q:3 c5:q b4:q r:q | f5:q:3 e5:q d5:q r:q | a5:q:5 g5:q:> f5:q e5:q:! | d5:8 f5:8 e5:8 g5:8 a4+f5:8 c5:8 b4:8 d5:8
      | c5+e5:q d5:q c5:q b4:q | a4:8 c5:8 b4:8 d5:8 c5:q g4:q | a5:q g5:q b4+f5:q c5+e5:q | d5:8 f5:8 b4:8 d5:8 c5:q r:q |`,
    left: `
      | c4:8:5 g4:8 f4:8 g4:8 e4:8 g4:8 c4:8 e4:8 | f4:8 d4:8 g4:8 f4:8 e4:8 f4:8 e4:8 d4:8
      | e4:8:3 g4:8 d4:8 g4:8 c4:8 g4:8 e4:8 g4:8 | d4:8 g4:8 c4:8 d4:8 b3:8 d4:8 g3:q
      | f4:8:2 g4:8 e4:8 g4:8 d4:8 g4:8 f#4:8 g4:8 | d4:8:3 g4:8 c4:8 g4:8 b3:8 g4:8 f#4:8 g4:8
      | f4:8:2 g4:8 e4:8 g4:8 d4:8 g4:8 c4:8 g4:8 | b3:8 g4:8 c4:8 c#4:8 d4:q g4:q
      | c4:8:5 g4:8 f4:8 g4:8 e4:8 g4:8 c4:8 e4:8 | f4:8 d4:8 g4:8 f4:8 e4:8 f4:8 e4:8 c4:8
      | f4:8 c5:8 e4:8 c5:8 d4:8 g4:8 c4:8 g4:8 | f4:8 a4:8 g4:8 f4:8 e4:8 g4:8 c4:8 e4:8
      | f4:8 g4:8 e4:8 g4:8 d4:8 g4:8 f#4:8 g4:8 | d4:8 g4:8 c4:8 g4:8 b3:8 g4:8 f#4:8 g4:8
      | f4:8 g4:8 e4:8 g4:8 d4:8 g4:8 c4:8 g4:8 | b3:8 g4:8 c4:8 c#4:8 d4:q g4:q
      | c4:8 g4:8 f4:8 g4:8 e4:8 g4:8 c4:8 e4:8 | f4:8 d4:8 g4:8 f4:8 e4:8 f4:8 e4:8 c4:8
      | f4:8 c5:8 e4:8 c5:8 d4:8 g4:8 c4:8 g4:8 | f4:8 a4:8 g4:8 f4:8 e4:8 g4:8 c4:q |`,
  },
  {
    id: 'marcha-soldados',
    title: 'Marcha de los soldados',
    source:
      'R. Schumann, Álbum para la juventud Op. 68, n.º 2 (1848). Edición Peters (Mutopia Project, ' +
      'schumann-op68-02-marche-militaire, dominio público). Sin repetir la segunda parte. ' +
      'Las corcheas con silencio detrás van cortas y marcadas, como pasos de soldado.',
    clef: 'treble',
    time: '2/4',
    meter: 2,
    key: 'G',
    expression: 'Gaiement et bien rythmé',
    score: `
      | g4+b4:8d:f g4+c5:16 g4+d5:8 r:8 | g4+e5:8 r:8 g4+d5:8 r:8 | f#4+c5:8 r:8 g4+b4:8 r:8 | f#4+a4:8 r:8 g4:8 r:8 | g4+b4:8d g4+c5:16 g4+d5:8 r:8 | g4+e5:8 r:8 g4+d5:8 r:8 | e5+g5:8 r:8 d5+f#5:8 r:8 | c#5+e5:8 r:8 d5:8 r:8
      | g4+b4:8d:f g4+c5:16 g4+d5:8 r:8 | g4+e5:8 r:8 g4+d5:8 r:8 | f#4+c5:8 r:8 g4+b4:8 r:8 | f#4+a4:8 r:8 g4:8 r:8 | g4+b4:8d g4+c5:16 g4+d5:8 r:8 | g4+e5:8 r:8 g4+d5:8 r:8 | e5+g5:8 r:8 d5+f#5:8 r:8 | c#5+e5:8 r:8 d5:8 r:8
      | d4:8d:f e4:16 f#4:q | e4:q d4:q | f#4+e5:8 r:8 g4+d5:8 r:8 | a4+c5:8 r:8 g4+b4:8 r:8
      | d4+f#4+a4:8d e4:16 f#4:q | e4:q d4:q | a4+c5:8 r:8 g4+b4:8 r:8 | f#4+a4:8 r:8 g4+b4:8 r:8
      | g4+b4:8d:f g4+c5:16 g4+d5:8 r:8 | g4+e5:8 r:8 g4+d5:8 r:8 | f#4+c5:8 r:8 g4+b4:8 r:8 | f#4+a4:8 r:8 g4:8 r:8 | c4:8d d4:16 e4:q | d4:q c4:q | d4:q a4+d5+f#5:8:f r:8 | b4+d5+g5:8:f r:8 r:q |`,
    left: `
      | g3:8d a3:16 b3:8 r:8 | c4:8 r:8 b3:8 r:8 | a3:8 r:8 g3:8 r:8 | d3+c4:8 r:8 g3+b3:8 r:8 | g3:8d a3:16 b3:8 r:8 | c4:8 r:8 b3:8 r:8 | c#4:8 r:8 d4:8 r:8 | a3+g4:8 r:8 d4+f#4:8 r:8
      | g3:8d a3:16 b3:8 r:8 | c4:8 r:8 b3:8 r:8 | a3:8 r:8 g3:8 r:8 | d3+c4:8 r:8 g3+b3:8 r:8 | g3:8d a3:16 b3:8 r:8 | c4:8 r:8 b3:8 r:8 | c#4:8 r:8 d4:8 r:8 | a3+g4:8 r:8 d4+f#4:8 r:8
      | d3:8d e3:16 f#3:q | e3:q d3:q | c4:8 r:8 b3:8 r:8 | f#3+d4:8 r:8 g3+d4:8 r:8
      | d3:8d e3:16 f#3:q | e3:q d3:q | f#3+d4:8 r:8 g3+d4:8 r:8 | d3+d4:8 r:8 g3+d4:8 r:8
      | g3:8d a3:16 b3:8 r:8 | c4:8 r:8 b3:8 r:8 | a3:8 r:8 g3:8 r:8 | d3+c4:8 r:8 g3+b3:8 r:8 | c3:8d d3:16 e3:q | d3:q c3:q | d3:q d4:8 r:8 | g3:8 r:8 r:q |`,
  },
];

// --- Etapa 3: Chaikovski, Álbum para la juventud Op. 39 ---

const TCHAIKOVSKY: PieceSource[] = [
  {
    id: 'cancion-francesa',
    title: 'Canción antigua francesa',
    source:
      'P. I. Chaikovski, Álbum para la juventud Op. 39, n.º 16 (1878). Mutopia Project (16OldFrenchSong, dominio público). ' +
      'La izquierda tiene dos voces (un bajo largo y una voz que se mueve): aquí se escriben en una, y cada nota larga ' +
      'se sostiene con el dedo hasta la siguiente. Lo mismo en el penúltimo compás de la derecha.',
    clef: 'treble',
    time: '2/4',
    meter: 2,
    key: 'Gm',
    expression: 'Moderato assai',
    score: `
      | s:q s:8 d4:8:p | g4:8 a4:8 bb4:8 c5:8 | d5:qd d5:8 | c5:8 d5:8 eb5:8 c5:8 | d5:qd d5:8 | c5:8 d5:8 eb5:8 c5:8 | d5:8 eb5:16 d5:16 c5:8 bb4:8 | a4:qd:~ a4:16 g4:16 | g4:qd d4:8:pp
      | g4:8 a4:8 bb4:8 c5:8 | d5:qd d5:8 | c5:8 d5:8 eb5:8 c5:8 | d5:qd d5:8 | c5:8 d5:8 eb5:8 c5:8 | d5:8 eb5:16 d5:16 c5:8 bb4:8 | a4:qd:~ a4:16 g4:16 | g4:h
      | g4:q:p g4:8 a4:8 | bb4:qd bb4:8 | c5:q c5:q | a4:qd:< a4:8 | d5:qd d5:8:! | eb5:8:mf f5:16 eb5:16 d5:8 c5:8
      | bb4:q a4:8:> g4:8 | f#4+a4:qd d4:8:p:!
      | g4:8 a4:8 bb4:8 c5:8 | d5:qd d5:8 | c5:8 d5:8 eb5:8 c5:8 | d5:qd d5:8 | c5:8 d5:8 eb5:8 c5:8 | d5:8 eb5:16 d5:16 c5:8 bb4:8 | eb4+a4:q d4:8d g4:16 | bb3+g4:h |`,
    left: `
      | s:q s:8 s:8 | g3+bb3:8 c4:8 d4:8 c4:8 | bb3:q g3:q | eb4:q c4:q | bb3:q g3:q | eb4:q c4:q | bb3:q g3:q | f#3+c4:q d3:q | g3+bb3:q g2:q
      | g3+bb3:8 c4:8 d4:8 c4:8 | bb3:q g3:q | eb4:q c4:q | bb3:q g3:q | eb4:q c4:q | bb3:q g3:q | f#3+c4:q d3:q | g3+bb3:h
      | c3:8 g3:8 c4:8 eb4:8 | g2:8 g3:8 c4:8 eb4:8 | c3:8 g3:8 c4:8 eb4:8 | d3:8 a3:8 c4:8 f#4:8
      | g3+bb3:8 d4:8 g4:8 r:8 | c4+eb4+g4:h | d4+g4:q r:q | d4:q d3:q
      | g3+bb3:8 c4:8 d4:8 c4:8 | bb3:q g3:q | eb4:q c4:q | bb3:q g3:q | eb4:q c4:q | bb3:q g3:q | c3+g3:q d3+f#3:q | g2+d3:h |`,
  },
  {
    id: 'campesino',
    title: 'El alegre campesino',
    source:
      'R. Schumann, Álbum para la juventud Op. 68, n.º 10 (1848). Edición Peters (Mutopia Project, ' +
      'schumann-op68-10-gai-laboureur), comprobada con su MIDI. Sin repeticiones. El compás 1 es aquí la anacrusa: la numeración va uno por delante de la edición. Desde el compás 10 la derecha tiene dos voces ' +
      '(la melodía y unos acordes por dentro): aquí se escriben en una, y cada nota larga de la melodía se sostiene con el dedo.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    key: 'F',
    score: `
      | s:hd s:8 r:8
      | r:8 c4+f4+a4:8 c4+f4+a4:8 r:8 r:8 f4+a4+c5:8 f4+a4+c5:8 r:8 | r:8 f4+bb4+d5:8 bb4+d5:8 r:8 r:8 f4+a4+c5:8 f4+a4+c5:8 r:8
      | r:8 bb3+c4+e4:8 bb3+c4+e4:q r:8 c4+f4+a4:8 c4+f4+a4:q | r:8 c4+g4:8 r:8 f4+g4+b4:8 r:8 e4+g4+c5:8 e4+g4+c5:q
      | r:8 c4+f4+a4:8 c4+f4+a4:8 r:8 r:8 f4+a4+c5:8 f4+a4+c5:8 r:8 | r:8 f4+bb4+d5:8 bb4+d5:8 r:8 r:8 f4+a4+c5:8 f4+a4+c5:8 r:8
      | r:8 e4+bb4+c5:8 e4+bb4+c5:q r:8 c4+f4+a4:8 c4+f4+a4:q | r:8 c4+g4:8 r:8 f4+g4+b4:8 r:8 e4+g4+c5:8 e4+g4+c5:8 c4:8:f
      | bb4:8:acc c4+e4:8 c4+e4:8 a4:8 g4:8 bb3+c4:8 bb3+c4:8 c4:8 | bb4:8:acc c4+a4:8 c4+g4:8 b3+f4:8 g4:8 c4:8 c4:8 c4:8
      | f4:8 a3+c4:8 a3+c4:8 a4:8 c5:8 f4+a4:8 f4+a4:8 f4:8 | bb4:8 f4+bb4+d5:8 f5:8 f4+bb4+d5:8 c5:8 f4+a4:8 f4+a4:8 r:8
      | r:8 e4+bb4+c5:8 e4+bb4+c5:q r:8 c4+f4+a4:8 c4+f4+a4:8 c4+f4+a4:8 | r:8 d4+g4:8 r:8 bb3+c4:8 r:8 a3+c4+f4:8 a3+c4+f4:8 c4:8:f
      | bb4:8:acc c4+e4:8 c4+e4:8 a4:8 g4:8 bb3+c4:8 bb3+c4:8 c4:8 | bb4:8:acc c4+a4:8 c4+g4:8 b3+f4:8 g4:8 c4:8 c4:8 c4:8
      | f4:8 a3+c4:8 a3+c4:8 a4:8 c5:8 f4+a4:8 f4+a4:8 f4:8 | bb4:8 f4+bb4+d5:8 f5:8 f4+bb4+d5:8 c5:8 f4+a4:8 f4+a4:8 r:8
      | r:8 e4+bb4+c5:8 e4+bb4+c5:q r:8 c4+f4+a4:8 c4+f4+a4:8 c4+f4+a4:8 | r:8 d4+g4:8 r:8 bb3+c4:8 r:8 a3+c4+f4:8 a3+c4+f4:8 r:8 |`,
    left: `
      | s:hd s:8 c3:8:f:5
      | f3:qd:4 a3:8:2 c4:qd:1 f3:8 | bb3:8 d4:8 f4:8 d4:8 c4:qd a3:8 | bb3:8 g3:8 c3:8 bb3:8 a3:8 f3:8 c3:8 a3:8 | e3:q d3:q c3:q r:8 c3:8
      | f3:qd a3:8 c4:qd f3:8 | bb3:8 d4:8 f4:8 d4:8 c4:qd a3:8 | bb3:8 g3:8 c3:8 bb3:8 a3:8 f3:8 c3:8 a3:8 | e3:q d3:q c3:q r:8 c3:8
      | g3:qd:acc f3:8 e3:qd c3:8 | g3:8:acc f3:8 e3:8 d3:8 e3:qd c3:8 | f3:qd a3:8 c4:qd f3:8 | bb3:8 d4:8 f4:8 d4:8 c4:qd a3:8
      | bb3:8 g3:8 c3:8 bb3:8 a3:8 f3:8 c3:8 a3:8 | bb2+g3:q c3+e3:q f3:q r:8 c3:8
      | g3:qd:acc f3:8 e3:qd c3:8 | g3:8:acc f3:8 e3:8 d3:8 e3:qd c3:8 | f3:qd a3:8 c4:qd f3:8 | bb3:8 d4:8 f4:8 d4:8 c4:qd a3:8
      | bb3:8 g3:8 c3:8 bb3:8 a3:8 f3:8 c3:8 a3:8 | bb2+g3:q c3+e3:q f3:q r:q |`,
  },
  {
    id: 'clementi-36-1',
    title: 'Sonatina Op. 36 n.º 1',
    source:
      'M. Clementi, Sonatinas Op. 36, n.º 1 (1797), primer movimiento. Sonatina Album, G. Schirmer, 1893 (Mutopia Project, sonatina-1, ' +
      'dominio público), comprobada con su MIDI. Sin repeticiones.',
    clef: 'treble',
    time: 'C|',
    meter: 4,
    expression: 'Spiritoso',
    score: `
      | c5:q:3 e5:8:5 c5:8:3 g4:q:1 g4:q | c5:q e5:8 c5:8 g4:q g5:q | f5:8 e5:8 d5:8 c5:8 b4:8 c5:8 b4:8 c5:8 | d5:8 c5:8 b4:8 a4:8 g4:q r:q
      | c5:q e5:8 c5:8 g4:q g4:q | e5:q g5:8 e5:8 c5:q e5:8 c5:8 | d5:8 b4:8 c5:8 a4:8 b4:8 g4:8 a4:8 f#4:8 | g4:8 a4:8 b4:8 c5:8 d5:8 e5:8 f#5:8 g5:8
      | a4:q a5:q a5:q a5:q | b4:8 c5:8 d5:8 e5:8 f#5:8 g5:8 a5:8 b5:8 | c5:q c6:q c6:q c6:q | d5:8 g5:8 b5:8 d6:8 c6:8 b5:8 a5:8 g5:8
      | f#5:8 e5:8 g5:8 f#5:8 a5:8 g5:8 f#5:8 e5:8 | e5:8 d5:8 c5:8 b4:8 d5:8 c5:8 b4:8 a4:8 | g4:h r:h
      | b4:q d5:8 b4:8 g4:q g4:q | c5:q eb5:8 c5:8 g4:q g5:q | f5:q d5:q eb5:q c5:q | b4:8 c5:8 d5:8 b4:8 g4:q g4:q
      | g5:8 g4:8 g5:8 g4:8 g5:8 g4:8 g5:8 g4:8 | g5:8 g4:8 g5:8 g4:8 g5:8 g4:8 g5:8 g4:8 | d5:8 eb5:8 f5:8 d5:8 f5:8 eb5:8 d5:8 c5:8 | b4+g5:q r:q r:h
      | c4:q e4:8 c4:8 g3:q g3:q | c4:q e4:8 c4:8 g3:q g4:q | f4:8 e4:8 d4:8 c4:8 b3:8 c4:8 b3:8 c4:8 | d4:8 c4:8 b3:8 a3:8 g3:q r:q
      | c4:q g3:8 c4:8 e4:q e4:q | e4:q c4:8 e4:8 g4:q c5:q | e4+g4:q d4+f4:q c4+e4:q b3+d4:q | c4:8 d4:8 e4:8 f4:8 g4:8 a4:8 b4:8 c5:8
      | d4:q d5:q d5:q d5:q | e4:8 f4:8 g4:8 a4:8 b4:8 c5:8 d5:8 e5:8 | f4:q f5:q f5:q f5:q | g4:8 c5:8 e5:8 g5:8 f5:8 e5:8 d5:8 c5:8
      | a5:8 g5:8 f5:8 e5:8 d5:8 c5:8 b4:8 a4:8 | g4:8 a4:8 f4:8 g4:8 e4:8 f4:8 d4:8 e4:8 | c4:q r:q r:h |`,
    left: `
      | c3:q:5 r:q r:h | c3:q r:q r:h | c3:q r:q c3:q r:q | g2:q r:q g3:8 f3:8 e3:8 d3:8
      | c3:q r:q r:h | c4:q r:q r:q f#3:q | g3:q c3:q d3:q d2:q | g2:q r:q r:h
      | f#3:8 d4:8 a3:8 d4:8 f#3:8 d4:8 a3:8 d4:8 | g3:q r:q r:h | a3:8 d4:8 c4:8 d4:8 a3:8 d4:8 c4:8 d4:8 | b3:q r:q r:h
      | c4:q r:q c3:q r:q | d3:q r:q d2:q r:q | g2:8 b2:8 d3:8 g3:8 g2:q r:q
      | f4:w | eb4:w | b3:h c4:h | g3:h r:h
      | f4:q g3:q d4:q g3:q | eb4:q g3:q c4:q g3:q | b3:q r:q c4:q r:q | g3:q g2:q g3:8 f3:8 e3:8 d3:8
      | c3:q r:q r:h | c3:q r:q r:h | c3:q r:q c3:q r:q | g2:q r:q g2:8 f2:8 e2:8 d2:8
      | c2:q r:q r:h | c3:q r:q r:h | g3:q r:q g2:q r:q | c3:q r:q r:h
      | b2:8 g3:8 d3:8 g3:8 b2:8 g3:8 d3:8 g3:8 | c3:q r:q r:h | d3:8 g3:8 f3:8 g3:8 d3:8 g3:8 f3:8 g3:8 | e3:q r:q r:h
      | f3:q r:q f3:q r:q | g3:q r:q g2:q r:q | c2:8 e2:8 g2:8 c3:8 c2:q r:q |`,
  },
];

// --- Pedal ---

const PEDAL_SOURCES: PieceSource[] = [
  {
    id: 'pedal-notas',
    title: 'Pedal en cada nota',
    source:
      'Ejercicio de iniciación al pedal sincopado, como los de Faber (Adult Piano Adventures) y Alfred: una redonda ' +
      'por compás, y en cada nota el pedal se levanta y se vuelve a pisar.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: '| c4:w:1 | d4:w:2 | e4:w:3 | f4:w:4 | g4:w:5 |',
  },
  {
    id: 'pedal-bajos',
    title: 'Pedal con la izquierda',
    source: 'Una redonda por compás con la mano izquierda (Do, Fa, Sol, Do): los bajos de la cadencia I–IV–V–I.',
    clef: 'bass',
    time: '4/4',
    meter: 4,
    score: '| c3:w:1 | f3:w:4 | g3:w:5 | c3:w:1 |',
  },
];

// --- Hanon, El pianista virtuoso, ejercicios 1–10 ---

const HANON_PIECES: PieceSource[] = HANON.map(({ n, right, left }) => ({
  id: `hanon-${n}`,
  title: `Hanon n.º ${n}`,
  source:
    'C.-L. Hanon, El pianista virtuoso (1873), 1.ª parte. Edición Schirmer de 1900 publicada por Mutopia Project ' +
    '(dominio público), comprobada nota a nota con su MIDI. Las manos van a una octava; la derecha empieza en el ' +
    'registro grave, por eso su pentagrama cambia a clave de Fa al principio y al final.',
  clef: 'treble',
  time: '2/4',
  meter: 2,
  score: right,
  left,
}));

// --- Etapa 4: repertorio ---
// Transcrito de Mutopia Project y comprobado con su MIDI (tools/compare2.ts).

const STAGE4: PieceSource[] = [
  {
    id: 'bwv-939',
    title: 'Pequeño preludio en Do',
    source:
      'J. S. Bach, Pequeño preludio en Do mayor, BWV 939. Edición de la Bach-Gesellschaft, tomo 36 (Ernst Naumann, 1890), ' +
      'Mutopia Project (bwv-939), comprobada con su MIDI. Sin los mordentes de la izquierda (compases 9–11). ' +
      'Donde la derecha tiene dos voces se escriben en una, en acordes; las notas largas se sostienen con el dedo.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: `
      | r:8 c4:8:1 e4:8:2 g4:8:3 e4:8:2 c4:8:1 bb4:8:5 g4:8:3 | a4:8:4 c4:8:1 f4:8:2 a4:8:4 f4:8:2 c4:8:1 c5:8:5 a4:8:4
      | b4:8:3 g4:8:1 b4:8:3 d5:8:4 b4:8:3 g4:8:1 f5:8:5 d5:8:4 | g4+c5+e5:h r:q g4+c5+e5:q
      | a4+c5+d5:h r:q a4+c5+d5:q | g4+b4+d5:8 g4:8 b4:8 d5:8 g4+b4:q b4+e5:q | c5:h r:q e4+a4+c5:q:~
      | e4+a4+c5:8 d4:8:1 f#4:8:2 a4:8:4 f#4:8:2 d4:8:1 c5:8:5 a4:8:4 | b4:8:3 g4:8:1 b4:8:3 d5:8:4 b4:8:3 g4:8:1 f5:8:5 d5:8:4
      | e5:8:3 g4:8:1 c5:8:2 e5:8:3 c5:8:2 g4:8:1 g5:8:5 e5:8:3 | f#5:8:4 a4:8:1 c5:8:2 f#5:8:4 c5:8:2 a4:8:1 a5:8:5 f#5:8:4
      | b4+d5+g5:h r:q b4:q | c5:8:1 e5:8:2 g5:8:3 c6:8:5 g5:8:3 e5:8:2 bb5:8:4 g5:8:3
      | a5:16:5 g5:16 f5:16 e5:16 d5:16 c5:16 b4:16 a4:16 b4:16 g4:16 a4:16 b4:16 c5:16 d5:16 e5:16 f5:16
      | g5:q c5+g4:h d4+b4:q | e4+c5:w |`,
    left: `
      | c2+c3:w:~ | c2+c3:w:~ | c2+c3:w | r:8 c3:8:5 e3:8:3 g3:8:1 e3:8 c3:8 c4:8 e3:8
      | f#3:8 d3:8 f#3:8 a3:8 f#3:8 d3:8 d4:8 f#3:8 | g3:h r:q g3:q | a3:8 a2:8 c3:8 e3:8 c3:8 a2:8 g3:8 e3:8 | f#3:h r:q d3:q
      | g3:q g2:q g3:q g2:q | g3:q g2:q g3:q g2:q | g3:q g2:q g3:q g2:q | g3:8 g2:8 b2:8 d3:8 b2:8 g2:8 f3:8 d3:8
      | e3:8 c3:8 e3:8 g3:8 e3:8 c3:8 c4:8 e3:8 | f3:w:~ | f3:8 d3:8 e3:8 c3:8 g3:q g2:q | c2:w |`,
  },
  {
    id: 'oracion-manana',
    title: 'Oración de la mañana',
    source:
      'P. I. Chaikovski, Álbum para la juventud Op. 39, n.º 1 (1878). Edición Schirmer, 1904 (Mutopia Project, 01MorningPrayer, ' +
      'dominio público), comprobada con su MIDI. Es un coral a cuatro voces: donde una voz sostiene mientras otra se mueve, ' +
      'se escriben juntas y la nota larga se sostiene con el dedo.',
    clef: 'treble',
    time: '3/4',
    meter: 3,
    key: 'G',
    expression: 'Lento',
    score: `
      | g4+b4:q:p g4+b4:qd f#4+a4:8 | g4+c5:q g4+b4:h | f#4+a4:q:< e4+g4:q e4+a4:q | d#4+b4:hd:!
      | d4+b4:q c#4+e4:qd a4:8 | c4+a4:q b3+d4:q c4:8 f#4:8 | d4+g4:q e4+g4:q g4+e5:8d a4:16:4 | g4+a4:q:mf f#4:8 e4:8 f#4:q
      | g4+b4:q:p g4+b4:qd f#4+a4:8 | g4+c5:q:< g4+b4:qd g4+b4:8 | g4+c5:q g4+b4+d5:q g4+c5+e5:q:! | f#4+c#5+f#5:h:f f#5:q:4
      | b4+d#5:q b4+e5:q a4:8 c#5:8 | a4+d5:q g4+b4:q g4+c5:q | e4+b4:8d a4:16:3 a4:q:5 d4+f#4:8 c4:8:1 | b3+g4:q r:q b4+g5:q:f
      | c5+f#5:8d c5:16:2 c5:q f#4+b4:8 a4:8 | g4+b4:q r:q b3+g4:q:mf | c4+f#4:8d c4:16 c4:q f#3+b3:8 a3:8 | g3+b3:q g3+e4:q g3+d4:q
      | c#4+e4:h c4+f#4:q | b3+g4:h b3:q | b3+d4:q g4:q g4+b4:q | g4+b4+d5:hd:pp |`,
    left: `
      | g3+d4:q g3+d4:qd d3+d4:8 | e3+c4:q g3+d4:h | d3+d4:q e3+b3:q c3+e3:q | b2+f#3:hd
      | g#2+e3:q a2+e3:q g2:q | f#2+d3:q g2+d3:q a2:q | b2+g3:q c3+g3:q c#3+a3:q | d3+a3:h d4:q
      | g3+d4:q g3+d4:qd d3+d4:8 | e3+c4:q g3+d4:q f4:q:2 | e4:q:1 d4:q c4:8:1 b3:8 | a#3:hd
      | a3+f#4:q g#3+e4:q g3:q:4 | f#3+d4:q g3+d4:q e3+c4:q | c3+g3:h d3:q:1 | g2:8 g2:8 g2:8 g2:8 g2+d3:8 g2:8
      | g2+eb3:8 g2:8 g2:8 g2:8 g2:8 g2:8 | g2+d3:8 g2:8 g2:8 g2:8 g2+d3:8 g2:8 | g2+eb3:8 g2:8 g2:8 g2:8 g2:8 g2:8 | g2+d3:8 g2:8 g2+c3:8 g2:8 g2+b2:8 g2:8
      | g2+bb2:8 g2:8 g2:8 g2:8 g2+a2:8 g2:8 | g2:q d3:h | g2+d3:hd | g2+d3:hd |`,
  },
  {
    id: 'primera-perdida',
    title: 'Primera pérdida',
    source:
      'R. Schumann, Álbum para la juventud Op. 68, n.º 16 (1848). Edición Peters (Mutopia Project, schumann-op68-16-premier-chagrin), ' +
      'comprobada con su MIDI. Sin repetir la segunda parte. El compás 1 es aquí la anacrusa: la numeración va uno por delante de la edición. ' +
      'Donde una mano tiene dos voces se escriben en una y la nota larga se sostiene con el dedo; el último compás se completa con un silencio.',
    clef: 'treble',
    time: '2/4',
    meter: 2,
    key: 'Em',
    leftTreble: [3, 4, 5, 6, 11, 12, 13, 14, 22, 23, 24, 25, 26, 27, 28, 29],
    score: `
      | s:q s:8 g5:8:p | f#5:8 e5:8 d#5:8 e5:8 | b4:qd e5:8 | c5:qd e5:8 | b4:qd b4:8 | c5:8 c5:8 b4:8 a4:8 | g4:8 g4:8 f#4:8 e4:8 | d#4:qd e4:8
      | d#4+f#4:qd g5:8 | f#5:8 e5:8 d#5:8 e5:8 | b4:qd e5:8 | c5:qd e5:8 | b4:qd b4:8 | c5:8 c5:8 b4:8 a4:8 | g4:8 g4:8 f#4:8 e4:8 | d#4:qd f#4:8
      | e4:q r:8 e5:8 | d5:8:< c5:8 b4:8 c5:8 | a4:8 f4+b4:8 e4+c5:8:! e5:8 | d5:8 c5:8 b4:8 c5:8 | e4:8 d#4+f#4:8 e4+g4:8 r:8
      | r:qd g5:8 | f#5:8 e5:8 d#5:8 e5:8 | d5:8 c5:8 b4:8 c5:8 | b4:8 a4:8 g4:8 a4+g5:8 | f#5:8 e5:8 d#5:8 e5:8
      | b4:qd e5:8 | c5:qd e5:8 | b4:qd e4:8 | e4+d5:8:f e4+c5:8 r:8 e4:8 | d#4+c5:8 e4+b4:8 c4+f#4+a4:8 c#4+e4+g4:8
      | b3+e4+g4:q a3+b3+d#4+f#4:q | g3+b3+e4:q r:q |`,
    left: `
      | s:q s:8 r:8 | r:h | r:8 g4:8 e4:q | r:8 a4:8 e4:q | r:8 g4:8 e4:q | r:8 f#4:8 d#4:8 f#4:8 | r:8 e4:8 a3:8 a#3:8 | r:8 a#3:8 b3:q:~
      | b3:8 b3:8 b2:8 r:8 | r:h | r:8 g4:8 e4:q | r:8 a4:8 e4:q | r:8 g4:8 e4:q | r:8 f#4:8 d#4:8 f#4:8 | r:8 e4:8 a3:8 a#3:8 | r:8 a#3:8 b3:8 a3:8
      | e3+g3:8 e3:8 e2:8 r:8 | r:qd e4:8 | f4:8 d4:8 c4:8 r:8 | r:qd a3:8 | c4:8 a3:8 e3:8 g4:8
      | c4+f#4:8 e4:8 d#4:8 e4:8 | b3:qd g4:8 | a3+f#4:8 e4:8 d#4:8 e4:8 | d4:8 c4:8 b3:8 d#4:8 | e4+g4:h
      | r:8 g4:8 e4:q | r:8 a4:8 e4:q | r:8 g4:8 e4:8 r:8 | g#3+b3:8 a3+c4:8 r:8 e3:8 | f#3+a3:8 g3+b3:8 a2:8 a#2:8
      | b2:q b2:q:~ | b2:8 e3:8 e2:8 r:8 |`,
  },
  {
    id: 'bwv-926',
    title: 'Pequeño preludio en Re menor',
    source:
      'J. S. Bach, Pequeño preludio en Re menor, BWV 926 (h. 1720). Edición de la Bach-Gesellschaft (Mutopia Project, bach-praeludium-02, ' +
      'dominio público), comprobada con su MIDI. Sin los mordentes y trinos. En los compases 21 y 44 la derecha tiene dos voces: ' +
      'se escriben en una y la nota larga se sostiene con el dedo.',
    clef: 'treble',
    time: '3/4',
    meter: 3,
    key: 'Dm',
    score: `
      | d4:8 a4:8 f4:8 d4:8 a4:8 f4:8 | d4:8 a4:8 f4:8 d4:8 a4:8 f4:8 | d4:8 bb4:8 g4:8 d4:8 bb4:8 g4:8 | d4:8 bb4:8 g4:8 d4:8 bb4:8 g4:8
      | c#4:8 g4:8 e4:8 c#4:8 g4:8 e4:8 | c#4:8 bb4:8 g4:8 e4:8 a4:8 g4:8 | f4:8 d4:8 f4:8 a4:8 f4:8 a4:8 | d5:8 a4:8 d5:8 f5:8 d5:8 f5:8
      | b5:8 f5:8 e5:8 d5:8 c5:8 b4:8 | a4:8 g#4:8 f#4:8 e4:8 d5:8 b4:8 | a4+c5:q r:q r:q | a4+c5:q r:q r:q
      | a5:8 eb5:8 d5:8 c5:8 bb4:8 a4:8 | g4:8 f#4:8 e4:8 d4:8 c5:8 a4:8 | bb4:8 d5:8 bb4:8 g4:8 g5:q | r:8 d5:8 c5:8 bb4:8 a4:8 g4:8
      | a4:8 c5:8 a4:8 f4:8 f5:q | r:8 c5:8 bb4:8 a4:8 g4:8 f4:8 | g4:8 bb4:8 a4:8 g4:8 f4:8 e4:8 | f4:8 d4:8 f4:8 a4:8 d5:8 g4:8
      | a4+c#5:8 e5:8 c#5:8 a4:8 e5:8 c#5:8 | a4:8 e5:8 c#5:8 a4:8 bb4:8 a4:8 | g4:8 e5:8 c#5:8 g4:8 e5:8 c#5:8 | g4:8 e5:8 c#5:8 g4:8 a4:8 g4:8
      | f4:8 d5:8 bb4:8 f4:8 d5:8 bb4:8 | f4:8 d5:8 bb4:8 f4:8 d5:8 bb4:8 | f#4:8 c5:8 a4:8 f#4:8 c5:8 a4:8 | f#4:8 c5:8 a4:8 f#4:8 c5:8 a4:8
      | bb4:8 g4:8 f#4:8 g4:8 d4:8 g4:8 | bb4:8 g4:8 d4:8 bb4:8 g4:8 d4:8 | eb4:8 g4:8 f#4:8 g4:8 bb4:8 g4:8 | eb4:8 bb4:8 g4:8 eb4:8 bb4:8 g4:8
      | c#4:8 bb4:8 g4:8 c#4:8 bb4:8 g4:8 | c#4:8 bb4:8 g4:8 c#4:8 a4:8 g4:8 | f4:8 a4:8 f4:8 d4:8 a4:8 f4:8 | d4:8 a4:8 f4:8 d4:8 c#4:8 d4:8
      | e4:8 g4:8 e4:8 bb3:8 g4:8 e4:8 | bb3:8 g4:8 e4:8 c#4:8 a3:8 g4:8 | f4:16 d4:16 c4:16 bb3:16 r:q r:q | r:q r:q r:q
      | r:q r:16 d4:16 f4:16 a4:16 d4:16 f4:16 a4:16 d5:16 | f5:16 a5:16 f5:16 d5:16 f5:16 d5:16 b4:16 d5:16 g#4:16 b4:16 a4:16 g#4:16
      | a4+e5+g5:qd a5:8 a4+d5+f5:q:~ | a4+d5+f5:8 e5:8 c#5+e5:qd d5:8 | d5:8 c5:8 a4:8 d5:8 bb4:8 g4:8 | c5:8 a4:8 f#4:8 bb4:8 g4:8 e4:8
      | a4:8 f#4:8 d4:8 g4:8 e4:8 c#4:8 | a3+d4+f#4:hd |`,
    left: `
      | d3:q r:q r:q | d2:q r:q r:q | d3:q r:q r:q | d2:q r:q r:q | d3:q r:q r:q | d2:q r:q r:q
      | d3:8 a2:8 d3:8 f3:8 d3:8 f3:8 | a3:8 f3:8 a3:8 d4:8 a3:8 d4:8 | g#3:q r:q r:q | e3:q g#3:q e3:q
      | a3:8 e4:8 c4:8 a3:8 e4:8 c4:8 | g3:8 eb4:8 c4:8 g3:8 eb4:8 c4:8 | f#3:q r:q r:q | d3:q f#3:q d3:q
      | g3:q r:q r:8 f3:8 | e3:q r:q r:q | f3:q r:q r:8 e3:8 | d3:q r:8 f3:8 e3:8 d3:8 | e3:8 d3:8 c#3:8 e3:8 d3:8 c#3:8 | d3:q c3:q bb2:q
      | a2:q a3:q a2:q | a2:q a3:q a2:q | a2:q a3:q a2:q | a2:q a3:q a2:q | bb2:q r:q r:q | bb2:q bb3:q bb2:q | a2:q r:q r:q | a2:q d3:q d2:q
      | g2:q r:q r:q | g2:q g3:q g2:q | g2:q r:q r:q | g2:q g3:q g2:q | a2:q r:q r:q | a2:q a3:q a2:q | a2:q r:q r:q | a2:q a3:q a2:q
      | c#2:q r:q r:q | c#2:q c#3:q c#3:q | d3:q a3:16 g3:16 f3:16 e3:16 f3:16 a3:16 d3:16 f3:16
      | a2:16 d3:16 c3:16 bb2:16 a2:16 g2:16 f2:16 e2:16 d2:16 f2:16 a2:16 d3:16 | f3:16 a3:16 d3:16 f3:16 a3:16 r:16 r:8 r:q | r:q r:q r:q
      | c#3:8 e3:8 c#3:8 a2:8 d3:8 b2:8 | g2:8 g3:8 a3:8 g3:8 a3:8 g2:8 | d3:q d4:q d3:q | d3:q r:q r:q | d2:q d3:q d2:q | d2:hd |`,
  },
  {
    id: 'balada',
    title: 'Balada',
    source:
      'F. Burgmüller, 25 estudios fáciles Op. 100, n.º 15 «Ballade» (1851). Edición de Mutopia Project (25EF-15, dominio público), ' +
      'comprobada con su MIDI. Sin repetir la parte en Do mayor. En esa parte (compases 31 a 56) la edición cambia la armadura; aquí se mantiene ' +
      'la de Do menor y las notas llevan becuadro.',
    clef: 'treble',
    time: '3/8',
    meter: 1.5,
    key: 'Cm',
    expression: 'Allegro con brio',
    leftTreble: [92, 93, 94],
    score: `
      | c4+eb4+g4:8:.:p c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:.
      | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+f#4:8:. c4+eb4+f#4:8:. c4+eb4+f#4:8:.
      | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+f#4:8:. c4+eb4+f#4:8:. c4+eb4+f#4:8:. | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:.
      | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+f#4:8:. c4+eb4+f#4:8:. c4+eb4+f#4:8:.
      | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+f#4:8:. c4+eb4+f#4:8:. c4+eb4+f#4:8:. | c4+eb4+g4:8:. c4+eb4+g4:8:. r:8 | g4+c5:8:.:< g4+c5:8:.:! r:8
      | g4+b4:8:. g4+b4:8:. r:8 | g4+f5:8:. g4+f5:8:. r:8 | g4+eb5:8:. g4+eb5:8:. r:8 | g5:8:.:f:5 eb5:8:.:3 c5:8:.:2
      | g4:8:.:1 eb4:8:.:3 c4:8:.:2 | r:qd | r:qd | eb4+g4:q:acc r:8
      | g3:q:acc r:8 | d4+g4:q:acc r:8:fermata | g4:qd:1 | c5:qd
      | b4:qd:1 | g5:qd:5 | g4:qd:1 | c5:qd:<:3
      | b4:qd:!:1 | a5:q g5:8 | g5:qd:4 | f5:q e5:8
      | g5:q:>:4 f5:8 | e5:q:! d5:8:1 | c5:qd:2 | e5:q d5:8
      | c5:8:.:> c5:8:.:4 b4:8:. | bb4:8:. a4:8:.:1 ab4:8:.:!:2 | ab4:q:>:3 g4:8:! | ab4:q:> g4:8:!
      | g4:8:<:1 c5:8:!:4 b4:8:. | bb4:8:. a4:8:. ab4:8:.:2 | ab4:q:>:3 g4:8:! | ab4:q:> g4:8:!
      | ab4:qd:sf:acc:4 | f4:qd | d4:qd:1 | g4:qd:5
      | c4+eb4+g4:8:.:pp c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:.
      | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+f#4:8:. c4+eb4+f#4:8:. c4+eb4+f#4:8:.
      | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+f#4:8:. c4+eb4+f#4:8:. c4+eb4+f#4:8:. | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:.
      | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+f#4:8:. c4+eb4+f#4:8:. c4+eb4+f#4:8:.
      | c4+eb4+g4:8:. c4+eb4+g4:8:. c4+eb4+g4:8:. | c4+eb4+f#4:8:. c4+eb4+f#4:8:. c4+eb4+f#4:8:. | c4+eb4+g4:8:. c4+eb4+g4:8:. r:8 | g4+c5:8:.:< g4+c5:8:.:! r:8
      | g4+b4:8:. g4+b4:8:. r:8 | g4+f5:8:. g4+f5:8:. r:8 | g4+eb5:8:. g4+eb5:8:. r:8 | g5:8:.:f:5 eb5:8:.:3 c5:8:.:2
      | g4:8:.:1 eb4:8:.:3 c4:8:.:2 | r:qd | r:qd | eb4+g4:q:acc r:8
      | g3:q:acc r:8 | d4+g4:q:acc r:8 | c4:16:f:4 b3:16 c4:16 g3:16 a3:16 b3:16 | c4:16 b3:16 c4:16 g3:16 a3:16 b3:16
      | c4:16 b3:16 c4:16 g3:16 a3:16 b3:16 | c4:16 b3:16 c4:16 g3:16 a3:16 b3:16 | c4:q r:8 | g4+c5:8:.:p g4+c5:8:. r:8
      | g5+c6:8:. g5+c6:8:. r:8 | g6+c7:8:.:8va g6+c7:8:.:8va r:8 | c4+eb4:qd:sf:~ | c4+eb4:q r:8 |`,
    left: `
      | r:qd | r:qd | c3:16:mp b2:16 c3:16 g2:16 a2:16 b2:16 | c3:16 b2:16 c3:16 g2:16 a2:16 b2:16
      | c3:8:.:1 r:8 eb3:8:.:3 | g3:8:. r:8 c3:8:. | a3:qd:sf:~ | a3:q c3:8:.
      | a3:qd:sf:~ | a3:q r:8 | c3:16:mp:1 b2:16 c3:16 g2:16 a2:16 b2:16 | c3:16 b2:16 c3:16 g2:16 a2:16 b2:16
      | c3:8:. r:8 eb3:8:.:3 | g3:8:. r:8 c3:8:. | a3:qd:sf:~ | a3:q c3:8:.
      | a3:qd:sf:~ | a3:q r:8 | g3:8 g3:8 r:8 | eb3+g3:8 eb3+g3:8 r:8
      | d3+g3:8 d3+g3:8 r:8 | b2+g3:8 b2+g3:8 r:8 | c3+g3:8 c3+g3:8 r:8 | r:qd
      | r:qd | g3:8:.:1 eb3:8:.:2 c3:8:.:3 | g2:q:5 r:8 | g3+c4:q r:8
      | g2:q r:8 | g3+b3:q r:8:fermata | r:8 e3+g3+c4:8 e3+g3+c4:8 | r:8 e3+g3+c4:8 e3+g3+c4:8
      | r:8 f3+g3+d4:8 f3+g3+d4:8 | r:8 f3+g3+d4:8 f3+g3+d4:8 | r:8 e3+g3+c4:8 e3+g3+c4:8 | r:8 e3+g3+c4:8 e3+g3+c4:8
      | r:8 f3+g3+d4:8 f3+g3+d4:8 | r:8 f3+g3+d4:8 f3+g3+d4:8 | r:8 e3+g3+c4:8 e3+g3+c4:8 | r:8 a3+c#4:8 a3+c#4:8
      | r:8 d3+f3+a3:8 d3+f3+a3:8 | r:8 f3+a3+d4:8 f3+a3+d4:8 | r:8 g3+c4+e4:8 g3+c4+e4:8 | r:8 g3+b3+f4:8 g3+b3+f4:8
      | c4+e4:8 r:8 r:8 | r:qd | r:8 g3+b3+d4:8 g3+b3+d4:8 | r:8 g3+b3+d4:8 g3+b3+d4:8
      | c4+e4:8 r:8 r:8 | r:qd | r:8 g3+b3+d4:8 g3+b3+d4:8 | r:8 g3+b3+d4:8 g3+b3+d4:8
      | ab3:qd:2 | f3:qd:3 | d3:qd:5 | g3:qd:1
      | c3:q r:8 | r:qd | c3:16:mp:1 b2:16 c3:16 g2:16 a2:16 b2:16 | c3:16 b2:16 c3:16 g2:16 a2:16 b2:16
      | c3:8:.:1 r:8 eb3:8:.:3 | g3:8:. r:8 c3:8:. | a3:qd:sf:~ | a3:q c3:8:.
      | a3:qd:sf:~ | a3:q r:8 | c3:16:mp:1 b2:16 c3:16 g2:16 a2:16 b2:16 | c3:16 b2:16 c3:16 g2:16 a2:16 b2:16
      | c3:8:. r:8 eb3:8:.:3 | g3:8:. r:8 c3:8:. | a3:qd:sf:~ | a3:q c3:8:.
      | a3:qd:sf:~ | a3:q r:8 | g3:8 g3:8 r:8 | eb3+g3:8 eb3+g3:8 r:8
      | d3+g3:8 d3+g3:8 r:8 | b2+g3:8 b2+g3:8 r:8 | c3+g3:8 c3+g3:8 r:8 | r:qd
      | r:qd | g3:8:.:1 eb3:8:.:2 c3:8:.:3 | g2:q:5 r:8 | g3+c4:q r:8
      | g2:q r:8 | g3+b3:q r:8 | c3:16 b2:16 c3:16 g2:16 a2:16 b2:16 | c3:16 b2:16 c3:16 g2:16 a2:16 b2:16
      | c3:16 b2:16 c3:16 g2:16 a2:16 b2:16 | c3:16 b2:16 c3:16 g2:16 a2:16 b2:16 | c3:q r:8 | c4+eb4:8:. c4+eb4:8:. r:8
      | c5+eb5:8:. c5+eb5:8:. r:8 | c6+eb6:8:. c6+eb6:8:. r:8 | c3+g3:qd:~ | c3+g3:q r:8 |`,
  },
  {
    id: 'clementi-36-1-andante',
    title: 'Sonatina Op. 36 n.º 1: Andante',
    source:
      'M. Clementi, Sonatina Op. 36 n.º 1, segundo movimiento (1797). Edición de Mutopia Project (sonatina-1, dominio público), ' +
      'comprobada con su MIDI. Los trinos de los compases 3, 21 y 25 no se escriben: queda la nota y su terminación (las dos notas de adorno).',
    clef: 'treble',
    time: '3/4',
    meter: 3,
    key: 'F',
    expression: 'Andante',
    score: `
      | c5:h f5:q | a4:h c5:q | f4:h g4:q
      | f4:16:grace g4:16:grace a4:q f4:8t a4:8t c5:8t f5:8t f5:8t f5:8t | d5:q f4:8t bb4:8t d5:8t f5:8t f5:8t f5:8t | c5:q a5:8t g5:8t f5:8t e5:8t d5:8t c5:8t
      | c5:8t e4:8t g4:8t c5:8t f4:8t a4:8t c5:8t f4:8t a4:8t | c5:8d a4:16 g4:q r:q | d5+f5:8t d5+f5:8t d5+f5:8t c5+e5:8t c5+e5:8t c5+e5:8t b4+d5:8t b4+d5:8t b4+d5:8t
      | g5:q g4:8t a4:8t b4:8t c5:8t d5:8t e5:8t | a4:8t f5:8t d5:8t e4+c5:8t e4+c5:8t e4+c5:8t d4+b4:8t d4+b4:8t d4+b4:8t | f4+d5:h e4+c5:q
      | c5:8t c5:8t c5:8t eb5:8t d5:8t c5:8t bb4:8t a4:8t g4:8t | f#4:8t a4:8t d4:8t g4:8t bb4:8t d4:8t a4:8t c5:8t d4:8t | bb4:8t bb4:8t bb4:8t d5:8t c5:8t bb4:8t a4:8t g4:8t f4:8t
      | e4:8t g4:8t c4:8t f4:8t a4:8t c5:8t a4+c5:8t g4+bb4:8t f4+a4:8t | f4+a4:q e4+g4:8t a4+c5:8t a4+c5:8t a4+c5:8t g4+bb4:8t f4+a4:8t | f4+a4:q e4+g4:q r:q
      | c5:h f5:q | a4:h c5:q | eb4:h eb4:q
      | d4:16:grace eb4:16:grace d4:8t f4:8t bb4:8t d5:8t d5:8t d5:8t d5:q | g4+bb4:8t g4+bb4:8t g4+bb4:8t f4+a4:8t f4+a4:8t f4+a4:8t e4+g4:8t e4+g4:8t e4+g4:8t | c5:8d f4:16 f5:8t e5:8t d5:8t c5:8t bb4:8t a4:8t
      | g4:8t bb4:8t d5:8t f4:q g4:q | f4:16:grace g4:16:grace f4:hd |`,
    left: `
      | f3:8t a3:8t c4:8t f3:8t a3:8t c4:8t f3:8t a3:8t c4:8t | f3:8t a3:8t c4:8t f3:8t a3:8t c4:8t f3:8t a3:8t c4:8t | c3:8t f3:8t a3:8t c3:8t f3:8t a3:8t c3:8t e3:8t g3:8t
      | f3:8t a3:8t c4:8t r:q r:q | f3:8t bb3:8t d4:8t r:q r:q | f3:8t a3:8t c4:8t f3:8t a3:8t c4:8t f3:8t a3:8t c4:8t
      | bb3:q a3:q f3:q | c3:8t f3:8t a3:8t c3:8t e3:8t g3:8t c3:8t e3:8t g3:8t | g2:h f3:q
      | e3:8t g3:8t c4:8t e3:h | f3:q g3:q g2:q | c2:q g2:q c3:q
      | r:q r:q r:q | c4:q bb3:q f#3:q | g3:q r:q r:q
      | bb3:q a3:q f3:q | c3:8t c4:8t c4:8t c4:q r:q | c3:8t c4:8t c4:8t c4:8t d4:8t c4:8t bb3:8t a3:8t g3:8t
      | f3:8t a3:8t c4:8t f3:8t a3:8t c4:8t f3:8t a3:8t c4:8t | f3:8t a3:8t c4:8t f3:8t a3:8t c4:8t f3:8t a3:8t c4:8t | f3:8t a3:8t c4:8t f3:8t a3:8t c4:8t f3:8t a3:8t c4:8t
      | bb3:h r:q | c2:h bb2:q | a2:8t c3:8t f3:8t a2:8t c3:8t f3:8t a2:8t c3:8t f3:8t
      | bb2:8t d3:8t g3:8t c3:8t f3:8t a3:8t c3:8t e3:8t g3:8t | f2:8t a2:8t c3:8t f3:8t c3:8t a2:8t f2:q |`,
  },
  {
    id: 'clementi-36-1-vivace',
    title: 'Sonatina Op. 36 n.º 1: Vivace',
    source:
      'M. Clementi, Sonatina Op. 36 n.º 1, tercer movimiento (1797). Edición de Mutopia Project (sonatina-1, dominio público), ' +
      'comprobada con su MIDI.',
    clef: 'treble',
    time: '3/8',
    meter: 1.5,
    key: 'C',
    expression: 'Vivace',
    score: `
      | e5:16 d5:16 c5:8 c5:8 | g5:q f5:16 e5:16 | d5:8 f5:8 b4:8 | c5:8 g4:8 g4:8
      | e5:16 d5:16 c5:8 c5:8 | g5:q f5:16 e5:16 | d5:16 e5:16 f5:16 e5:16 f5:16 d5:16 | c5:8 r:8 r:8
      | e5:16 d5:16 c5:8 c5:8 | g5:q f5:16 e5:16 | d5:8 f5:8 b4:8 | c5:8 g4:8 g4:8
      | e5:16 d5:16 c5:8 c5:8 | g5:q f5:16 e5:16 | d5:16 e5:16 f5:16 e5:16 f5:16 d5:16 | c5:8 r:8 r:8
      | g4:16 f4:16 e4:8 e4:8 | a4:16 g4:16 f4:8 f4:8 | d4:16 f4:16 b4:16 f4:16 b4:16 f4:16 | e4:8 g4:8 c5:8
      | g4:16 f4:16 e4:8 e4:8 | e5:16 d5:16 c5:8 c5:8 | f#4:16 g4:16 a4:16 b4:16 c5:16 a4:16 | g4:8 r:8 b5:16 c6:16
      | d6:16 c6:16 b5:16 a5:16 g5:16 f#5:16 | e5:16 d5:16 c5:16 b4:16 a4:16 g4:16 | f#4:16 g4:16 a4:16 b4:16 c5:16 a4:16 | g4:8 r:8 b5:16 c6:16
      | d6:16 c6:16 b5:16 a5:16 g5:16 f#5:16 | f5:8 f5:8 d6:16 b5:16 | f5:8 f5:8 d6:16 b5:16 | f5:8 r:8 r:8
      | d5:8 r:8 r:8 | b4:16 g4:16 a4:16 b4:16 c5:16 d5:16 | e5:16 d5:16 c5:8 c5:8 | g5:q f5:16 e5:16
      | d5:8 f5:8 b4:8 | c5:8 g4:8 g4:8 | e5:16 d5:16 c5:8 c5:8 | g5:q f5:16 e5:16
      | d5:16 e5:16 f5:16 e5:16 f5:16 d5:16 | c5:8 r:8 r:8 | e5:16 d5:16 c5:8 c5:8 | g5:q f5:16 e5:16
      | d5:8 f5:8 b4:8 | c5:8 g4:8 g4:8 | e5:16 d5:16 c5:8 c5:8 | g5:q f5:16 e5:16
      | d5:16 e5:16 f5:16 e5:16 f5:16 d5:16 | c5:8 r:8 r:8 | g4:16 f4:16 e4:8 e4:8 | a4:16 g4:16 f4:8 f4:8
      | d4:16 f4:16 b4:16 f4:16 b4:16 f4:16 | e4:8 r:8 e5:16 f5:16 | g5:16 f5:16 e5:16 d5:16 c5:16 b4:16 | a4:16 g4:16 f4:16 e4:16 d4:16 c4:16
      | b3:16 c4:16 d4:16 e4:16 f4:16 d4:16 | c4:q r:8 | g4:16 f4:16 e4:8 e4:8 | a4:16 g4:16 f4:8 f4:8
      | d4:16 f4:16 b4:16 f4:16 b4:16 f4:16 | e4:8 r:8 e5:16 f5:16 | g5:16 f5:16 e5:16 d5:16 c5:16 b4:16 | a4:16 g4:16 f4:16 e4:16 d4:16 c4:16
      | b3:16 c4:16 d4:16 e4:16 f4:16 d4:16 | c4:8 r:8 r:8 | e4+g4:8 r:8 r:8 | e4+g4+c5:8 r:8 r:8
      | e5+g5:8 r:8 r:8 | e5+g5+c6:q r:8 |`,
    left: `
      | c3:8 e3:8 g3:8 | c3:8 e3:8 g3:8 | c3:8 d3:8 f3:8 | c3:8 e3:8 g3:8
      | c3:8 e3:8 g3:8 | c3:8 e3:8 g3:8 | g2:8 d3:8 g3:8 | c3:8 e3:8 g3:8
      | c3:8 e3:8 g3:8 | c3:8 e3:8 g3:8 | c3:8 d3:8 f3:8 | c3:8 e3:8 g3:8
      | c3:8 e3:8 g3:8 | c3:8 e3:8 g3:8 | g2:8 d3:8 g3:8 | c3:8 e3:8 g3:8
      | c4:q r:8 | c4:q r:8 | c4:8 c4:8 c4:8 | c4:8 c4:8 c4:8
      | c4:q r:8 | a3+c4:q r:8 | d3+a3:8 d3+a3:8 d3+a3:8 | g3+b3:8 g3+b3:8 g3+b3:8
      | g3+b3:8 g3+b3:8 g3+b3:8 | g3+c4:8 g3+c4:8 g3+c4:8 | g3+c4:8 g3+c4:8 g3+c4:8 | g3+b3:8 g3+b3:8 g3+b3:8
      | g3+b3:8 g3+b3:8 g3+b3:8 | g3+b3:8 r:8 r:8 | g3+b3:8 r:8 r:8 | g3:8 b3:8 d4:8
      | g3:8 b3:8 d4:8 | g3:q r:8 | c3:8 e3:8 g3:8 | c3:8 e3:8 g3:8
      | c3:8 d3:8 f3:8 | c3:8 e3:8 g3:8 | c3:8 e3:8 g3:8 | c3:8 e3:8 g3:8
      | g2:8 d3:8 g3:8 | c3:8 e3:8 g3:8 | c3:8 e3:8 g3:8 | c3:8 e3:8 g3:8
      | c3:8 d3:8 f3:8 | c3:8 e3:8 g3:8 | c3:8 e3:8 g3:8 | c3:8 e3:8 g3:8
      | g2:8 d3:8 g3:8 | c3:8 e3:8 g3:8 | c4:q r:8 | c4:q r:8
      | c4:8 c4:8 c4:8 | c4:8 g3:8 e3:8 | c3:8 d3:8 e3:8 | f3:q r:8
      | g2:q r:8 | c3:8 e3:8 g3:8 | c4:q r:8 | c4:q r:8
      | c4:8 c4:8 c4:8 | c4:8 g3:8 e3:8 | c3:8 d3:8 e3:8 | f3:8 f3:8 f3:8
      | g2:8 g2:8 g2:8 | c3:8 e3:8 g3:8 | c3:8 e3:8 g3:8 | c3:8 e3:8 g3:8
      | c3:8 e3:8 g3:8 | c3:q r:8 |`,
  },
  {
    id: 'kuhlau-20-1',
    title: 'Sonatina Op. 20 n.º 1: Allegro',
    source:
      'F. Kuhlau, Sonatina Op. 20 n.º 1, primer movimiento (1820). Edición Schott, siglo XIX (Mutopia Project, sonatine-1-allegro, ' +
      'dominio público), comprobada con su MIDI. Sin repetir la exposición; los «cresc.», «dim.» y «decresc.» de la edición se escriben como reguladores.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    key: 'C',
    expression: 'Allegro',
    leftTreble: [1, 2, 3, 4, 5, 6, 7, 50, 51, 52, 53, 54, 55, 56, 66, 67, 68, 69, 70, 71, 78],
    rightBass: [80],
    score: `
      | c5:h:p e5:h | g5:h:~ g5:8 g5:8 g5:8 g5:8
      | g5:q c6:q e6:qd c6:8 | c6:h b5:q r:8 b5:8
      | d6:h f5:q r:8 f5:8:4 | e5:h g5:q r:8 e5:8:4
      | c#5:8 d5:8 f5:8 e5:8 d5:8 a5:8 f5:8 d5:8 | c5:8 b4:8 d5:8 b4:8 g4:q r:q
      | r:8 g4:8 c5+e5:8 g4:8 c5+e5:8 g4:8 c5+e5:8 g4:8 | r:8 g4:8 c5+e5:8 g4:8 c5+e5:8 g4:8 c5+e5:8 g4:8
      | r:8 g4:8 d5+f5:8 g4:8 d5+f5:8 g4:8 d5+f5:8 g4:8 | r:8 g4:8 d5+f5:8 g4:8 d5+f5:8 g4:8 d5+f5:8 g4:8
      | r:8t:f g4:8t c5:8t eb5:8t c5:8t g4:8t eb5:8t c5:8t g4:8t eb5:8t c5:8t g4:8t | r:8t g4:8t c5:8t eb5:8t c5:8t g4:8t eb5:8t c5:8t g4:8t eb5:8t c5:8t g4:8t
      | r:8t a4:8t c5:8t d5:8t c5:8t a4:8t d5:8t c5:8t a4:8t d5:8t c5:8t a4:8t | r:8t a4:8t c5:8t d5:8t c5:8t a4:8t d5:8t c5:8t a4:8t d5:8t c5:8t a4:8t
      | b4:q:p b5:h a5:8 g5:8 | f#5:8 e5:8 d#5:8 e5:8 e5:q d5:8 c5:8
      | b4:8:4 a4:8 g#4:8 a4:8 a4:8 c5:8 e5:8 d5:8 | d5:h b4:q r:q
      | r:8 b5:8 d6:8 c6:8 b5:8 a5:8 g5:8 f#5:8:4 | d#5:8 e5:8:1 a5:8:5 g5:8 f#5:8 e5:8 d5:8 c5:8:3
      | a#4:8 b4:8:1 e5:8:5 d5:8 c#5:8 d5:8 c5:8 a4:8 | g4:8:f a4:16 b4:16 c5:16:1 d5:16 e5:16 f#5:16 g5:16:1 a5:16 b5:16 a5:16 g5:16 f#5:16:3 e5:16 d5:16
      | c#5:16:3 d5:16 e5:16 d5:16 c5:16 b4:16 a4:16 g4:16:3 f#4:8 f#4:8 f#4:8 f#4:8 | g4:8:1 a4:16 b4:16 c5:16 d5:16 e5:16 f#5:16 g5:16 a5:16 b5:16 a5:16 g5:16 f#5:16 e5:16 d5:16
      | c#5:16 d5:16 e5:16 d5:16 c5:16 b4:16 a4:16 g4:16 f#4:8 f#4:8 f#4:8 f#4:8 | g4:8:1 a4:16 b4:16 c5:16:1 d5:16 e5:16 f#5:16 g5:16:1 b4:16:1 c5:16 d5:16 e5:16 f#5:16 g5:16 a5:16
      | b5:16 d5:16 e5:16 f#5:16 g5:16:1 a5:16 b5:16 c6:16 d6:16 g5:16 a5:16 b5:16 c6:16:1 d6:16 e6:16 f#6:16 | g6:8:> f#6:8 f6:8 e6:8 d6:8 c6:8 b5:8 a5:8
      | g5:8 g#5:8 b5:8 a5:8 g5:8 f5:8 e5:8 d5:8:! | c5:q:p b4:q r:q b4:q
      | d5:q c5:q r:q c5:q | e5:q d5:q r:q g5:q
      | f5:q e5:q r:8 g4:8 g4:8 g4:8 | c5:q b4:q r:8 b4:8 b4:8 b4:8
      | d5:q c5:q r:8 c5:8 c5:8 c5:8 | e5:8 d5:8 c#5:8 d5:8 g5:qd f5:8
      | eb5:8 c5+eb5:8 c5+eb5:8 c5+eb5:8 c5+eb5:8 c5+eb5:8 c5+eb5:8 c5+eb5:8 | c5+eb5:8 c5+eb5:8 c5+eb5:8 c5+eb5:8 c5+eb5:8 c5+eb5:8 c5+eb5:8 c5+eb5:8
      | b4+d5:h:~:f b4+d5:8 b4+d5:8 b4+d5:8 b4+d5:8 | c5+eb5:h:~ c5+eb5:8 c5+eb5:8 c5+eb5:8 c5+eb5:8
      | b4+d5:h:~ b4+d5:8 b4+d5:8 b4+d5:8 b4+d5:8 | c5+eb5:h:~ c5+eb5:8 c5+eb5:8 c5+eb5:8 c5+eb5:8
      | b4+d5:q c5+eb5:q b4+d5:q c5+eb5:q | d5:q:p g4:16:< a4:16 b4:16 c5:16 d5:q b4:16 c5:16 d5:16 e5:16
      | f5:q g5:16 a5:16 b5:16 c6:16 d6:q b5:16 c6:16:! d6:16 e6:16 | f6:16:f e6:16 d6:16 c6:16 b5:16 c6:16 d6:16 e6:16 f6:16 e6:16 d6:16 c6:16 b5:16 c6:16 d6:16 e6:16
      | f6:16 e6:16:> d6:16 c6:16 b5:16 c6:16 d6:16 c6:16 b5:16 a5:16:3 g5:16 f5:16 e5:16:3 d5:16 c5:16 b4:16:!:2 | c5:h:p e5:h
      | g5:h:~ g5:8 g5:8 g5:8 g5:8 | g5:q c6:q e6:qd c6:8
      | c6:h b5:q r:8 b5:8 | d6:h f5:q r:8 f5:8:4
      | e5:h g5:q r:8 e5:8:4 | c#5:8 d5:8 f5:8 e5:8 d5:8 a5:8 f5:8 d5:8
      | c5:8 b4:8 d5:8 b4:8 g4:q r:q | r:8 g4:8 c5+e5:8 g4:8 c5+e5:8 g4:8 c5+e5:8 g4:8
      | r:8 g4:8 c5+e5:8 g4:8 c5+e5:8 g4:8 c5+e5:8 g4:8 | r:8 g4:8 d5+f5:8 g4:8 d5+f5:8 g4:8 d5+f5:8 g4:8
      | r:8 g4:8 d5+f5:8 g4:8 d5+f5:8 g4:8 d5+f5:8 g4:8 | r:8t:f g4:8t c5:8t eb5:8t c5:8t g4:8t eb5:8t c5:8t g4:8t eb5:8t c5:8t g4:8t
      | r:8t g4:8t c5:8t eb5:8t c5:8t g4:8t eb5:8t c5:8t g4:8t eb5:8t c5:8t g4:8t | r:8t g4:8t d5:8t f5:8t d5:8t g4:8t f5:8t d5:8t g4:8t f5:8t d5:8t g4:8t
      | r:8t g4:8t d5:8t f5:8t d5:8t g4:8t f5:8t d5:8t g4:8t f5:8t d5:8t g4:8t | e5:q:p e6:h d6:8 c6:8
      | b5:8 a5:8 g#5:8:2 a5:8:3 a5:q g5:8 f5:8 | e5:8:4 d5:8 c#5:8 d5:8 d5:8:1 f5:8 a5:8 g5:8
      | g5:h e5:q r:q | r:8 e6:8:3 g6:8 f6:8 e6:8 d6:8 c6:8 b5:8:4
      | g#5:8 a5:8:1 d6:8 c6:8 b5:8 a5:8 g5:8:4 f5:8 | d#5:8 e5:8:1 a5:8:5 g5:8 f#5:8 g5:8 f5:8 d5:8:2
      | c5:8:f d5:16 e5:16 f5:16:1 g5:16 a5:16 b5:16 c6:16:1 d6:16 e6:16 d6:16 c6:16 b5:16:3 a5:16 g5:16 | f#5:16:3 g5:16 a5:16 g5:16 f5:16 e5:16 d5:16 c5:16:3 b4:8:2 b4:8 b4:8 b4:8
      | c5:8:1 d5:16 e5:16 f5:16 g5:16 a5:16 b5:16 c6:16 d6:16 e6:16 d6:16 c6:16 b5:16:3 a5:16 g5:16 | f#5:16:3 g5:16 a5:16 g5:16 f5:16 e5:16 d5:16 c5:16:3 b4:8:2 b4:8 b4:8 b4:8
      | c5:8:1 d5:16 e5:16 f5:16:1 g5:16 a5:16 b5:16 c6:16 e5:16:1 f5:16 g5:16 a5:16:1 b5:16 c6:16 d6:16 | e6:16 g5:16:1 a5:16 b5:16 c6:16:1 d6:16 e6:16 f6:16 g6:16 c6:16:1 d6:16 e6:16 f6:16:1 g6:16 a6:16 b6:16
      | c7:q r:q e4+g4+c5:q r:q | e3+g3+c4:q r:q r:h |`,
    left: `
      | c4:8 g4:8 e4:8 g4:8 c4:8 g4:8 e4:8 g4:8 | c4:8 g4:8 e4:8 g4:8 c4:8 g4:8 e4:8 g4:8
      | c4:8 g4:8 e4:8 g4:8 c4:8 g4:8 e4:8 g4:8 | d4:8 g4:8 f4:8 g4:8 d4:8 g4:8 f4:8 g4:8
      | b3:8 g4:8 d4:8 g4:8 b3:8 g4:8 d4:8 g4:8 | c4:8 g4:8 e4:8 g4:8 c4:8 g4:8 e4:8 g4:8
      | f4+a4:w | g4:q r:qd g2:8 a2:8 b2:8
      | c3:h e3:h | g3:w
      | b2:h d3:h | g3:w
      | c2+c3:h eb2+eb3:h | g2+g3:w
      | f#2+f#3:h a2+a3:h | d3+d4:w
      | g3:8 d4:8 b3:8 d4:8 g3:8 d4:8 b3:8 d4:8 | g3:8 e4:8 c4:8 e4:8 g3:8 e4:8 c4:8 e4:8
      | f#3:8 d4:8 c4:8 d4:8 f#3:8 d4:8 c4:8 d4:8 | g3:8 d4:8 b3:8 d4:8 g3:8 d4:8 b3:8 d4:8
      | g3:w | c4:w
      | d4:h d3:h | g3:q r:q r:h
      | r:h r:8 d3+a3+c4:8 d3+a3+c4:8 d3+a3+c4:8 | g3+b3:q r:q r:h
      | r:h r:8 d3+a3+c4:8 d3+a3+c4:8 d3+a3+c4:8 | g3+b3:q r:q r:h
      | g3+b3+d4:q r:q g3+b3+d4:q r:q | g3+b3+d4:q r:q r:h
      | r:w | g3:8 f4:8 d4:8 f4:8 g3:8 f4:8 d4:8 f4:8
      | g3:8 e4:8 c4:8 e4:8 g3:8 e4:8 c4:8 e4:8 | g3:8 d4:8 b3:8 d4:8 g3:8 d4:8 b3:8 d4:8
      | g3:8 e4:8 c4:8 e4:8 g3:8 e4:8 c4:8 e4:8 | g3:8 f4:8 d4:8 f4:8 g3:8 f4:8 d4:8 f4:8
      | g3:8 e4:8 c4:8 e4:8 g3:8 e4:8 c4:8 e4:8 | g3:8 d4:8 b3:8 d4:8 g3:8 d4:8 b3:8 d4:8
      | ab3+c4:h ab2+ab3:h | g2+g3:h f#2+f#3:h
      | g2:8 a2:16 b2:16 c3:16 d3:16 e3:16:3 f#3:16 g3:q r:q | c3:8 d3:16 eb3:16 f3:16 g3:16 a3:16:3 b3:16 c4:q r:q
      | g3:8 a3:16 b3:16 c4:16 d4:16 e4:16 f#4:16 g4:q r:q | c3:8 d3:16 eb3:16 f3:16 g3:16 a3:16 b3:16 c4:q r:q
      | g3:q c3:16 d3:16 eb3:16 f3:16 g3:q c3:16 d3:16 eb3:16 f3:16 | g3:q r:q g3+b3+d4:q r:q
      | g3+b3+d4:q r:q g3+b3+d4:q r:q | g3+b3+d4:w:~
      | g3+b3+d4:q r:q r:h | c4:8 g4:8 e4:8 g4:8 c4:8 g4:8 e4:8 g4:8
      | c4:8 g4:8 e4:8 g4:8 c4:8 g4:8 e4:8 g4:8 | c4:8 g4:8 e4:8 g4:8 c4:8 g4:8 e4:8 g4:8
      | d4:8 g4:8 f4:8 g4:8 d4:8 g4:8 f4:8 g4:8 | b3:8 g4:8 d4:8 g4:8 b3:8 g4:8 d4:8 g4:8
      | c4:8 g4:8 e4:8 g4:8 c4:8 g4:8 e4:8 g4:8 | f4+a4:w
      | g4:q r:qd g2:8 a2:8 b2:8 | c3:h e3:h
      | g3:w | b2:h d3:h
      | g3:w | c2+c3:h eb2+eb3:h
      | g2+g3:w | b1+b2:h d2+d3:h
      | g2+g3:w | c4:8 g4:8 e4:8 g4:8 c4:8 g4:8 e4:8 g4:8
      | c4:8 a4:8 f4:8 a4:8 c4:8 a4:8 f4:8 a4:8 | b3:8 g4:8 f4:8 g4:8 b3:8 g4:8 f4:8 g4:8
      | c4:8 g4:8 e4:8 g4:8 c4:8 g4:8 e4:8 g4:8 | c4:w
      | f4:w | g4:h g3:h
      | c4:q r:q r:h | r:h r:8 g3+d4+f4:8 g3+d4+f4:8 g3+d4+f4:8
      | c4+e4:q r:q r:h | r:h r:8 g3+d4+f4:8 g3+d4+f4:8 g3+d4+f4:8
      | c4+e4:q r:q r:h | c4+e4+g4:q r:q c4+e4+g4:q r:q
      | c4+e4+g4:q r:q c3+c4:q r:q | c2+c3:q r:q r:h |`,
  },
  {
    id: 'adieu',
    title: 'El adiós',
    source:
      'J. F. F. Burgmüller, 25 estudios fáciles y progresivos Op. 100, n.º 12 «L\'Adieu» (1851). Edición Litolff (Mutopia Project, 25EF-12, ' +
      'dominio público), comprobada con su MIDI. El compás 1 es aquí la anacrusa: la numeración va uno por delante de la edición.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    key: 'Am',
    expression: 'Allegro molto agitato',
    leftTreble: [2, 3, 6, 7, 8, 10, 11, 12, 13, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 30, 31, 32, 33],
    score: `
      | s:h s:8 e5:8:p:2 f5:8 e5:8 | e5:q:3 d5:q r:8 d5:8:2 f5:16:acciac e5:8 d5:8
      | d5:q:3 c5:q r:8 e5:8:<:3 d#5:8 e5:8:1 | d6:qd:sf:!:5 c6:8 b5:8 a5:8:1 g#5:8:3 f5:8
      | e5:8 d5:8:3 c5:8 b4:8 a#4:8:2 b4:8:1 e5:8:5 d5:8 | c5:8t a4:8t c5:8t d5:8t:4 e5:8t d5:8t c5:8t d5:8t c5:8t b4:8t c5:8t d5:8t
      | e5:8t c5:8t a4:8t d5:8t e5:8t d5:8t c5:8t d5:8t c5:8t b4:8t c5:8t d5:8t | e5:8t c5:8t a4:8t f5:8t d5:8t a4:8t e5:8t c5:8t a4:8t d#5:8t c5:8t a4:8t
      | e5:8t a4:8t b4:8t c5:8t b4:8t a4:8t e5:8t b4:8t c5:8t d5:8t c5:8t b4:8t | c5:8t a4:8t c5:8t d5:8t e5:8t d5:8t c5:8t d5:8t c5:8t b4:8t c5:8t d5:8t
      | e5:8t d5:8t a4:8t d5:8t e5:8t d5:8t c5:8t d5:8t c5:8t b4:8t c5:8t d5:8t | e5:8t c5:8t a4:8t g5:8t e5:8t a4:8t f5:8t d5:8t a4:8t a5:8t f#5:8t c5:8t
      | a5:8t:5 e5:8t:2 c5:8t:1 e5:8t:3 d#5:8t e5:8t:1 a5:8t:3 g#5:8t a5:8t:1 c6:8t:3 b5:8t c6:8t:3 | e6:8:f r:8 e4:q c5:q b4:q
      | a4:8 r:8 f5:8t:sf:4 e5:8t d5:8t d5:8t:4 c5:8t b4:8t b4:8t:4 a4:8t g#4:8t | a4:8:1 r:8 f5:8t:sf e5:8t d5:8t d5:8t c5:8t b4:8t b4:8t a4:8t g#4:8t
      | a4:8t:1 c5:8t:3 b4:8t a4:8t c5:8t:2 e5:8t:3 a5:q r:q | g5:q:2 e5:q:1 c6:q:4 a5:q:2
      | g5:q e6:q c6:q g5:q:1 | g5:q:3 f5:q f5:q:3 e5:q
      | d5:q g5:q f5:q d5:q:1 | g5:q:2 e5:q:1 c6:q:4 a5:q:2
      | g5:q g6:q:5 e6:q:4 c6:q:2 | b5:q:1 ab5:q:3 f5:q:2 d5:q:1
      | c5:q:2 e5:q:4 e5:q:5 d5:q | c5:8t a4:8t c5:8t d5:8t e5:8t d5:8t c5:8t d5:8t c5:8t b4:8t c5:8t d5:8t
      | e5:8t c5:8t a4:8t d5:8t e5:8t d5:8t c5:8t d5:8t c5:8t b4:8t c5:8t d5:8t | e5:8t c5:8t a4:8t f5:8t d5:8t a4:8t e5:8t c5:8t a4:8t d#5:8t c5:8t a4:8t
      | e5:8t a4:8t b4:8t c5:8t b4:8t a4:8t e5:8t b4:8t c5:8t d5:8t c5:8t b4:8t | c5:8t a4:8t c5:8t d5:8t e5:8t d5:8t c5:8t d5:8t c5:8t b4:8t c5:8t d5:8t
      | e5:8t c5:8t a4:8t d5:8t e5:8t d5:8t c5:8t d5:8t c5:8t b4:8t c5:8t d5:8t | e5:8t c5:8t a4:8t g5:8t e5:8t a4:8t f5:8t d5:8t a4:8t a5:8t f#5:8t c5:8t
      | a5:8t:5 e5:8t:2 c5:8t:1 e5:8t:3 d#5:8t e5:8t:1 a5:8t:3 g#5:8t a5:8t:1 c6:8t:3 b5:8t c6:8t:3 | e6:8:f r:8 e4:q c5:q b4:q
      | a4:8 r:8 f5:8t:sf:4 e5:8t d5:8t d5:8t:4 c5:8t b4:8t b4:8t:4 a4:8t g#4:8t | a4:8:1 r:8 f5:8t:sf e5:8t d5:8t d5:8t c5:8t b4:8t b4:8t a4:8t g#4:8t
      | a4:8t:1 c5:8t:3 b4:8t a4:8t c5:8t:2 e5:8t:3 a5:q r:q | a5:8t:3 c6:8t b5:8t a5:8t c6:8t:2 e6:8t:3 a6:q r:q
      | a4:8t c5:8t b4:8t a4:8t c5:8t:2 e5:8t:3 a5:q r:q | a5:8t c6:8t b5:8t a5:8t c6:8t:2 e6:8t:3 a6:q r:q
      | a4:q:. r:q c5+a5:q:f:. r:q | c4+a4:h:acc r:h |`,
    left: `
      | s:h s:8 r:8 r:q | r:8 f4+a4:8 f4+a4:8 f4+a4:8 f4+a4:8 r:qd
      | r:8 e4+a4:8 e4+a4:8 e4+a4:8 e4+a4:8 r:qd | e3+g#3+b3+d4:hd r:q
      | r:w | a3:q:p f4:q e4:q d4:q
      | c4:q f4:q e4:q d4:q | c4:q d4:q e4:q f4:q
      | e4:q r:q e3+g#3+d4:h | a3+c4:8 r:8 f4:q e4:q d4:q
      | c4:q f4:q e4:q d4:q | c4:q:4 c#4:q d4:q:1 d#4:q:2
      | e4:h r:h | e3:8t a3:8t c4:8t e3:8t a3:8t c4:8t e3:8t g#3:8t d4:8t e3:8t g#3:8t d4:8t
      | a3+c4:8 r:8 a3+d4+f4:h a3+d4+f4:q | a3+c4+e4:8 r:8 a3+d4+f4:h a3+d4+f4:q
      | a3+c4+e4:q r:q a2:q r:q | c4:8t:p e4:8t g4:8t c4:8t e4:8t g4:8t c4:8t f4:8t a4:8t c4:8t f4:8t a4:8t
      | c4:8t e4:8t g4:8t c4:8t e4:8t g4:8t c4:8t e4:8t g4:8t c4:8t e4:8t g4:8t | b3:8t d4:8t g4:8t b3:8t d4:8t g4:8t c4:8t e4:8t g4:8t c4:8t e4:8t g4:8t
      | g3:8t b3:8t d4:8t g3:8t b3:8t d4:8t g3:8t b3:8t d4:8t g3:8t b3:8t d4:8t | c4:8t e4:8t g4:8t c4:8t e4:8t g4:8t c4:8t f4:8t a4:8t c4:8t f4:8t a4:8t
      | c4:8t e4:8t g4:8t c4:8t e4:8t g4:8t c4:8t e4:8t g4:8t c4:8t e4:8t g4:8t | c4:8t f4:8t ab4:8t c4:8t f4:8t ab4:8t c4:8t f4:8t ab4:8t c4:8t f4:8t ab4:8t
      | c4:8t e4:8t g4:8t c4:8t e4:8t g4:8t b3:8t e4:8t g#4:8t b3:8t e4:8t g#4:8t | a3:q f4:q e4:q d4:q
      | c4:q f4:q e4:q d4:q | c4:q d4:q e4:q f4:q
      | e4:q r:q e3+g#3+d4:h | a3+c4:8 r:8 f4:q e4:q d4:q
      | c4:q f4:q e4:q d4:q | c4:q:4 c#4:q d4:q:1 d#4:q:2
      | e4:h r:h | e3:8t a3:8t c4:8t e3:8t a3:8t c4:8t e3:8t g#3:8t d4:8t e3:8t g#3:8t d4:8t
      | a3+c4:8 r:8 a3+d4+f4:h a3+d4+f4:q | a3+c4+e4:8 r:8 a3+d4+f4:h a3+d4+f4:q
      | a3+c4+e4:q r:h d4+f4:q | c4+e4:hd:p b3+d4:q
      | a3+c4:hd d4+f4:q | c4+e4:hd b3+d4:q
      | a3+c4:q r:q a3+e4:q r:q | a2+e3:h r:h |`,
  },
  {
    id: 'consuelo',
    title: 'Consuelo',
    source:
      'J. F. F. Burgmüller, 25 estudios fáciles y progresivos Op. 100, n.º 13 «Consolation» (1851). Edición Litolff (Mutopia Project, 25EF-13, ' +
      'dominio público), comprobada con su MIDI. Sin repetir las partes: de las casillas se toca la 2.ª. Cada mano toca lo de su pentagrama; ' +
      'donde un pentagrama tiene dos voces se escriben juntas y la nota larga se sostiene con el dedo.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    key: 'C',
    expression: 'Allegro moderato',
    leftTreble: [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25],
    score: `
      | g4:8:p d5:8:4 e5:8:5 d5:8 e5:8 d5:8 e5:8 d5:8 | g4:8 c5:8:3 d5:8:4 c5:8 d5:8 c5:8 d5:8 c5:8
      | b4:8:< f5:8:4 g5:8 f5:8 g5:8 f5:8 g5:8 f5:8 | c5:8:!:1 e5:8:3 f5:8 e5:8 f5:8 e5:8 f5:8 e5:8
      | a4:8 e5:8:4 f5:8 e5:8 d#5:8 e5:8 f5:8 e5:8 | e5:8:4 d5:8 c#5:8 d5:8:1 b5:8:5 a5:8 f5:8 d5:8
      | c5:8:3 g4:8 b4:8:2 c5:8 e5:8 g4:8 d5:8 g4:8 | r:8:p g4:8:< c5:8 g4:8 d5:8 g4:8 e5:8 g4:8:!
      | e5:8 g4:8 d5:8 g4:8 c#5:8 g4:8 d5:8 g4:8 | c5:8 g4:8 b4:8 g4:8 a4:8 g4:8 b4:8 g4:8
      | d5:8 g4:8 c5:8 g4:8 a4:8:2 g4:8 f#4:8:2 g4:8:1 | a4:8 g4:8 c5:8 g4:8 d5:8 g4:8 e5:8 g4:8
      | e5:8 g4:8 b4:8 g4:8 c5:8 g4:8 b4:8 g4:8 | b4:8:3 a#4:8 b4:8 c5:8 b4:8:1 a5:8:5 g5:8 f#5:8
      | e5:8 b4:8 g5:8 b4:8 e5:q r:q | d5:q:4 c#5:q d5:q b4:q
      | c5:q b4:q c5:q a4:q | b4:q:2 c5:q:1 c#5:q:2 d5:q
      | c5:q:1 d5:q d#5:q e5:q | d5:8:2 g5:8 c#5:8:2 g5:8 d5:8:2 g5:8 b4:8:1 g5:8
      | c5:8 g5:8 b4:8 g5:8 c5:8 g5:8 a4:8 g5:8 | b4:8:1 c5:8 d5:8 e5:8 f5:8 d5:8 a4:8 b4:8
      | c5:8 g4:8 e5:8 g4:8 d5:8:5 a4:8:2 b4:8 g4:8 | c5:8 g4:8 e5:8 g4:8 d5:8 a4:8 b4:8 g4:8
      | c5:8:3 b4:8 c5:8:1 e5:8:3 g5:8:5 d#5:8:2 e5:8:1 g5:8:2 | c6:q:5 r:hd |`,
    left: `
      | g3+f4:w | g3+e4:w
      | g3+d4:w | g3+c4:w
      | g3+a3+c#4:w | f3+a3+d4:w
      | g3+c4+e4:h g3+b3+f4:h | c4+e4:w
      | b3+f4:w | g3+f4:w
      | c4+e4:w | c4+e4:w
      | b3+e4:w | b3+d#4:h:~ b3+d#4:8 f#4:8:2 b4:8:1 a4:8
      | e4+g4:hd r:q | f4:8:p:2 g4:8 e4:8 g4:8 f4:8 g4:8 d4:8 g4:8
      | e4:8 g4:8 d4:8 g4:8 e4:8 g4:8 c4:8 g4:8 | d4:8:< g4:8 e4:8 g4:8:! e4:8 g4:8 f4:8 g4:8
      | e4:8 g4:8 b3:8 g4:8 b3:8 g4:8 c4:8 g4:8 | f4:q:mf e4:q f4:q d4:q
      | e4:q d4:q e4:q c4:q | d4:h:2 g3:h
      | c4+e4:h g3+f4:h | c4+e4:h g3+f4:h
      | c4+e4:h r:h | c3:q:p r:hd |`,
  },
  {
    id: 'styrienne',
    title: 'Danza de Estiria',
    source:
      'J. F. F. Burgmüller, 25 estudios fáciles y progresivos Op. 100, n.º 14 «La Styrienne» (1851). Mutopia Project (25EF-14, dominio público), ' +
      'comprobada con su MIDI. Sin repetir las partes; el «D.C. al Fine» está escrito: los compases 37 a 64 repiten los 1 a 28 y terminan en el Fine. ' +
      'Donde un pentagrama tiene dos voces se escriben juntas y la nota larga se sostiene con el dedo. El trío (compases 29 a 36) está en Do mayor: ' +
      'la edición cambia la armadura; aquí se mantiene la de Sol y los Fa llevan becuadro.',
    clef: 'treble',
    time: '3/4',
    meter: 3,
    key: 'G',
    expression: 'Tempo di Valse',
    leftTreble: [14, 15, 18, 19, 20, 50, 51, 54, 55, 56],
    score: `
      | c#4:16:acciac d4:q:acc a4:q a4:q | c#4:16:acciac d4:q:acc g#4:q g#4:q | c#4:16:acciac d4:q:acc g4:q g4:q | d4+f#4:q r:8 d5:8:.:p:1 e5:8:. f#5:8:.
      | a5:8:5 g5:8 b4:8:1 c5:8 c#5:8 d5:8 | e5:8:. r:8 f#4:8:.:2 r:8 f#4:8:.:2 r:8 | d#5:16:acciac e5:8:. r:8 f#4:8:. r:8 f#4:8:. r:8 | g4:8:1 b4:8:2 d5:8:4 d5:8:.:<:1 e5:8:. f#5:8:.:!
      | a5:8:> g5:8 b4:8:! c5:8 c#5:8 d5:8 | e5:8:. r:8 f#4:8:. r:8 f#4:8:. r:8 | d#5:16:acciac e5:8:. r:8 f#4:8:. r:8 f#4:8:. r:8 | g4:q:3 r:8 f#5:8:.:mf:2 g5:8:. a5:8:.
      | b5:8 g5:8 f#5:8 g5:8 f#5:8 e5:8 | e5:16:grace f#5:16:grace e5:q:acc d#5:8 f#5:8 b4:q | e5:16:grace f#5:16:grace e5:q:acc d#5:8 f#5:8 b4:8 d#5:8 | e5:8:<:3 d#5:8 e5:8:1 f#5:8 g5:8:1 a5:8:!
      | c6:8:>:4 b5:8 a5:8 g5:8 f#5:8:3 e5:8:! | e5:16:grace f#5:16:grace e5:q:acc d#5:8 f#5:8 b4:q | e5:16:grace f#5:16:grace e5:q:acc d#5:8 f#5:8 b4:8:1 d#5:8:3 | e5:q:~ e5:8 eb5:8 d5:8 c5:8
      | b4:16:grace c5:16:grace b4:q a4:q a4:q:1 | a4:16:grace b4:16:grace a4:q g4:q g4:q:1 | d5:8:3 c#5:8 c5:8 a5:8 a4:8:1 f#5:8:4 | b4:8:1 g5:8 b4:q:1 b4:q:2
      | b4:16:grace c5:16:grace b4:q a4:q a4:q:1 | a4:16:grace b4:16:grace a4:q g4:q g4:q:1 | d5:8:3 c#5:8 c5:8 a5:8 a4:8:1 f#5:8:4 | b4+g5:q r:8 g4:8:.:f:2 a4:8:. g4:8:.
      | f4:8:. r:8 d6:8:. r:8 f4:q:2 | e4:qd e4:8:.:2 f4:8:. e4:8:. | d4:8:. r:8 g5:8:. r:8 d4:q:> | g4:qd:! g4:8:.:2 a4:8:. g4:8:.
      | f4:8:. r:8 c6:8:. r:8 f4:q:>:2 | e4:qd:! g4:8:3 a4:8 g4:8 | f#4:8 g4:8:1 e5:q:5 f4+d5:q | e4+c5:h r:q
      | c#4:16:acciac d4:q:acc a4:q a4:q | c#4:16:acciac d4:q:acc g#4:q g#4:q | c#4:16:acciac d4:q:acc g4:q g4:q | d4+f#4:q r:8 d5:8:.:p:1 e5:8:. f#5:8:.
      | a5:8:5 g5:8 b4:8:1 c5:8 c#5:8 d5:8 | e5:8:. r:8 f#4:8:.:2 r:8 f#4:8:.:2 r:8 | d#5:16:acciac e5:8:. r:8 f#4:8:. r:8 f#4:8:. r:8 | g4:8:1 b4:8:2 d5:8:4 d5:8:.:<:1 e5:8:. f#5:8:.:!
      | a5:8:> g5:8 b4:8:! c5:8 c#5:8 d5:8 | e5:8:. r:8 f#4:8:. r:8 f#4:8:. r:8 | d#5:16:acciac e5:8:. r:8 f#4:8:. r:8 f#4:8:. r:8 | g4:q:3 r:8 f#5:8:.:mf:2 g5:8:. a5:8:.
      | b5:8 g5:8 f#5:8 g5:8 f#5:8 e5:8 | e5:16:grace f#5:16:grace e5:q:acc d#5:8 f#5:8 b4:q | e5:16:grace f#5:16:grace e5:q:acc d#5:8 f#5:8 b4:8 d#5:8 | e5:8:<:3 d#5:8 e5:8:1 f#5:8 g5:8:1 a5:8:!
      | c6:8:>:4 b5:8 a5:8 g5:8 f#5:8:3 e5:8:! | e5:16:grace f#5:16:grace e5:q:acc d#5:8 f#5:8 b4:q | e5:16:grace f#5:16:grace e5:q:acc d#5:8 f#5:8 b4:8:1 d#5:8:3 | e5:q:~ e5:8 eb5:8 d5:8 c5:8
      | b4:16:grace c5:16:grace b4:q a4:q a4:q:1 | a4:16:grace b4:16:grace a4:q g4:q g4:q:1 | d5:8:3 c#5:8 c5:8 a5:8 a4:8:1 f#5:8:4 | b4:8:1 g5:8 b4:q:1 b4:q:2
      | b4:16:grace c5:16:grace b4:q a4:q a4:q:1 | a4:16:grace b4:16:grace a4:q g4:q g4:q:1 | d5:8:3 c#5:8 c5:8 a5:8 a4:8:1 f#5:8:4 | b4+g5:q r:8 r:8 r:q |`,
    left: `
      | r:q:mf d3+c4:q d3+c4:q | r:q d3+b3:q d3+b3:q | r:q d3+bb3:q d3+bb3:q | d3+a3:q r:8 r:8 r:q
      | g3:8 r:8 b3+d4:8 r:8 b3+d4:8 r:8 | d3:8 r:8 c4+d4:8 r:8 c4+d4:8 r:8 | d3:8 r:8 c4+d4:8 r:8 c4+d4:8 r:8 | g3:8 r:8 b3+d4:8 r:8 b3+d4:8 r:8
      | g3:8 r:8 b3+d4:8 r:8 b3+d4:8 r:8 | d3:8 r:8 c4+d4:8 r:8 c4+d4:8 r:8 | d3:8 r:8 c4+d4:8 r:8 c4+d4:8 r:8 | g3+b3+d4:q r:8 r:8 r:q
      | e3:8 r:8 b3+e4+g4:q b3+e4+g4:q | b3:q f#4+a4:q f#4+a4:q | b3:q f#4+a4:q f#4+a4:q | e3:8 r:8 b3+e4+g4:q b3+e4+g4:q
      | e3:8 r:8 b3+e4+g4:q b3+e4+g4:q | b3:q f#4+a4:q f#4+a4:q | b3:q f#4+a4:q f#4+a4:q | e4+g4:q f#4+a4:q r:q
      | d3:q:p c4+d4:q c4+d4:q | g3:q b3+d4:q b3+d4:q | d3:q d4:q d4:q | g3:q d4:q d4:q
      | d3:q c4+d4:q c4+d4:q | g3:q b3+d4:q b3+d4:q | d3:q:f d4:q d4:q | g3+d4:q r:8 r:8 r:q
      | g2:q g3+b3:q g3+b3:q | c3:q g3+c4:q g3+c4:q | f3:q g3+b3:q g3+b3:q | e3:q g3+c4:q g3+c4:q
      | a3:q c4:q c4:q | g3:q c4:q c4:q | g2:q g3:q b3:q | c4:h r:q
      | r:q:mf d3+c4:q d3+c4:q | r:q d3+b3:q d3+b3:q | r:q d3+bb3:q d3+bb3:q | d3+a3:q r:8 r:8 r:q
      | g3:8 r:8 b3+d4:8 r:8 b3+d4:8 r:8 | d3:8 r:8 c4+d4:8 r:8 c4+d4:8 r:8 | d3:8 r:8 c4+d4:8 r:8 c4+d4:8 r:8 | g3:8 r:8 b3+d4:8 r:8 b3+d4:8 r:8
      | g3:8 r:8 b3+d4:8 r:8 b3+d4:8 r:8 | d3:8 r:8 c4+d4:8 r:8 c4+d4:8 r:8 | d3:8 r:8 c4+d4:8 r:8 c4+d4:8 r:8 | g3+b3+d4:q r:8 r:8 r:q
      | e3:8 r:8 b3+e4+g4:q b3+e4+g4:q | b3:q f#4+a4:q f#4+a4:q | b3:q f#4+a4:q f#4+a4:q | e3:8 r:8 b3+e4+g4:q b3+e4+g4:q
      | e3:8 r:8 b3+e4+g4:q b3+e4+g4:q | b3:q f#4+a4:q f#4+a4:q | b3:q f#4+a4:q f#4+a4:q | e4+g4:q f#4+a4:q r:q
      | d3:q:p c4+d4:q c4+d4:q | g3:q b3+d4:q b3+d4:q | d3:q d4:q d4:q | g3:q d4:q d4:q
      | d3:q c4+d4:q c4+d4:q | g3:q b3+d4:q b3+d4:q | d3:q:f d4:q d4:q | g3+d4:q r:8 r:8 r:q |`,
  },
  {
    id: 'douce-plainte',
    title: 'Dulce lamento',
    source:
      'J. F. F. Burgmüller, 25 estudios fáciles y progresivos Op. 100, n.º 16 «Douce plainte» (1851). Edición Litolff (Mutopia Project, 25EF-16, ' +
      'dominio público), comprobada con su MIDI. Sin repetir las partes: de las casillas se toca la 2.ª.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    key: 'Gm',
    expression: 'Allegro moderato',
    leftTreble: [7, 9, 10, 11, 12],
    score: `
      | d5:h:~:5 d5:8 c5:8 bb4:8 a4:8 | g4:h:~ g4:8 d5:8:2 g5:8 f5:8
      | eb5:h:~ eb5:8 eb5:8 d5:8 c5:8 | d5:h:~ d5:8 r:8 r:q
      | a4:16:1 c5:16 a4:16 c5:16 d5:16 c5:16 d5:16 c5:16 a4:8 r:8 r:q | g4:16:< bb4:16 g4:16 bb4:16 d5:16 bb4:16 d5:16 bb4:16:! g4:8 r:8 r:q
      | r:q g5:8:sf:>:5 e5:8:3 c#5:8:2 a4:8:1 g4:8:4 e4:8:!:2 | d4:8 d5:8 f#4:8 d5:8 a4:8:1 d5:8:3 c#5:8 d5:8
      | c5+eb5:8:p:< c5+d5:8 c5+eb5:8 c5+d5:8 c5+eb5:8 c5+d5:8 c5+eb5:8 c5+d5:8:! | d5:8:>:2 g5:8 f5:8 eb5:8 d5:8:! d5:8:1 eb5:8 e5:8
      | eb5+g5:8:< eb5+f5:8 eb5+g5:8 eb5+f5:8 eb5+g5:8 eb5+f5:8 eb5+g5:8 eb5+f5:8:! | f5:8:>:1 bb5:8 a5:8 g5:8 f5:8:! bb5:8:3 c6:8 d6:8
      | d6:qd:f a5:8 bb5:qd g5:8:1 | f#5:qd:2 a5:8 g5:qd d5:8
      | f5:8:>:4 eb5:8 d5:8 c5:8:!:1 bb4:8:p:3 g4:8 d5:8 f#4:8:2 | g4:16:1 bb4:16 d5:16 bb4:16 g4:16:. r:16 r:8 r:h |`,
    left: `
      | g3:16:p:5 bb3:16 g3:16 bb3:16 d4:16 bb3:16 d4:16 bb3:16 g3:8 r:8 r:q | g3:16:5 bb3:16 g3:16 bb3:16 d4:16 bb3:16 d4:16 bb3:16 g3:8 r:8 r:q
      | c4:16 eb4:16 c4:16 eb4:16 g4:16 eb4:16 g4:16 eb4:16 c4:8 r:8 r:q | g3:16:5 bb3:16 g3:16 bb3:16 d4:16 bb3:16 d4:16 bb3:16 g3:8 d4:8:1 eb4:8:2 d4:8:1
      | f#3:h:~:2 f#3:8 d4:8:1 eb4:8:2 d4:8:1 | g3:h:~:5 g3:8 bb3:8:4 d4:8:2 g4:8:1
      | bb4:8:2 a4:8:1 r:hd | d3:q r:hd
      | f#4+a4:8 f#4+a4:8 f#4+a4:8 f#4+a4:8 f#4+a4:8 f#4+a4:8 f#4+a4:8 f#4+a4:8 | g4+bb4:h:~ g4+bb4:8 r:8 r:q
      | a4+c5:8 a4+c5:8 a4+c5:8 a4+c5:8 a4+c5:8 a4+c5:8 a4+c5:8 a4+c5:8 | bb4+d5:h:~ bb4+d5:8 r:8 r:q
      | f#3:16:3 a3:16:1 f#3:16 a3:16 f#3:8 r:8 g3:16:4 bb3:16 g3:16 bb3:16 g3:8 r:8 | a3:16:3 c4:16 a3:16 c4:16 a3:8 r:8 bb3:16:4 d4:16:1 bb3:16 d4:16 b3:16:3 d4:16 b3:16 d4:16
      | c4:q:2 d4:8 eb4:8:2 d4:8:1 r:8 d3+c4:q | g3+bb3:q r:16 c#4:16 d4:16 bb3:16 g3:8 r:8 r:q |`,
  },
  {
    id: 'babillarde',
    title: 'La parlanchina',
    source:
      'J. F. F. Burgmüller, 25 estudios fáciles y progresivos Op. 100, n.º 17 «La babillarde» (1851). Edición Litolff (Mutopia Project, 25EF-17, ' +
      'dominio público), comprobada con su MIDI. Sin repetir las partes: de las casillas se toca la 2.ª. En la introducción la derecha tiene dos voces: ' +
      'se escriben juntas y la nota larga se sostiene con el dedo.',
    clef: 'treble',
    time: '3/8',
    meter: 1.5,
    key: 'F',
    expression: 'Allegro moderato',
    score: `
      | e4+g4:qd:~:p | e4+g4:8 e4+g4:8 bb4:8 | f4+a4:qd:~ | f4+a4:8 f4+a4:8 d5:8
      | e4+c5:qd:~ | e4+c5:8 bb4:8:3 g4:8:1 | r:8 c5:16:3 c5:16:2 c5:16:1 a5:16 | g5:8:. c5:16:3 c5:16:2 c5:16:1 g5:16
      | f5:8:. a4:16:3 a4:16:2 a4:16:1 d5:16:5 | c5:16:4 e4:16:1 d#4:16:2 e4:16:1 d5:16:5 c5:16 | r:8 c5:16:<:3 c5:16:2 c5:16:!:1 a5:16 | g5:8:. g4:16:3 g4:16:2 g4:16:1 e5:16
      | d5:8:. g4:16:3 g4:16:2 g4:16:1 d5:16:5 | c5:8 b4:16 c5:16 d5:16 c5:16 | e4+g4:q:p f4+a4:8 | g4+bb4:q e4+g4:8
      | bb4+d5:q:> a4+c5:8:! | bb4+d5:q:> a4+c5:8:! | g4+bb4:q:< g4+bb4:8:! | f4+a4:q f4+a4:8
      | e4+g4:8 g4:16:3 f#4:16 g4:16:1 a4:16 | bb4:16:> a4:16:!:1 bb4:16:2 b4:16 d5:16:5 c5:16 | r:8 c5:16:3 c5:16:2 c5:16:1 a5:16 | g5:8:. c5:16 c5:16 c5:16 g5:16
      | f5:8:. a4:16 a4:16 a4:16 d5:16 | c5:16 e4:16 d#4:16 e4:16 d5:16 c5:16 | r:8 c5:16:<:3 c5:16:2 c5:16:!:1 a5:16 | g5:8:. g4:16:3 g4:16:2 g4:16:1 d5:16
      | e4:8:. e4:16:3 e4:16:2 e4:16:1 c5:16 | f4:8 a4:16:3 a4:16:2 a4:16:1 c5:16:2 | f5:8:. c5:16:<:3 c5:16:!:2 c5:16:1 f5:16:3 | a5:8:. f5:16:3 f5:16:2 f5:16:1 a5:16
      | c6:8:. a5:16:3 a5:16:2 a5:16:1 c6:16 | f6:q:f r:8 |`,
    left: `
      | r:8 c2:8:5 c3:8:1 | c4:q:2 r:8 | r:8 c2:8:<:5 c3:8:!:1 | c4:q:2 r:8
      | r:8 c2:8:5 c3:8:1 | c4:q:2 r:8 | f3+a3+c4:8:p r:8 f3+a3+c4:8 | e3+bb3+c4:8 r:8 e3+bb3+c4:8
      | f3+a3+c4:8 r:8 f3+a3+c4:8 | g3+bb3+c4:qd | f3+a3+c4:8 r:8 f3+a3+c4:8 | g3+c4+e4:8 r:8 g3+c4+e4:8
      | g3+b3+f4:8 r:8 g3+b3+f4:8 | c4+e4:8 r:q | c3:16:5 c4:16:1 c4:16:2 c4:16:1 c4:16:2 c4:16:1 | c3:16 c4:16 c4:16 c4:16 c4:16 c4:16
      | c3:16 c4:16 c4:16 c4:16 c4:16 c4:16 | c3:16 c4:16 c4:16 c4:16 c4:16 c4:16 | e3:16:5 c4:16:1 b3:16 c4:16 e3:16 c4:16 | f3:16:4 c4:16:1 b3:16 c4:16 f3:16 c4:16
      | c3:8 r:q | r:qd | f3+a3+c4:8 r:8 f3+a3+c4:8 | e3+bb3+c4:8 r:8 e3+bb3+c4:8
      | f3+a3+c4:8 r:8 f3+a3+c4:8 | g3+bb3+c4:qd | f3+a3+c4:8 r:8 f3+a3+c4:8 | f3+b3+d4:8 r:8 f3+b3+d4:8
      | f3+bb3+c4:8 r:8 f3+bb3+c4:8 | f3+a3+c4:qd | f3+a3+c4:qd | f3+a3+c4:qd
      | f3+a3+c4:qd | f2:q r:8 |`,
  },
  {
    id: 'inquietude',
    title: 'Inquietud',
    source:
      'J. F. F. Burgmüller, 25 estudios fáciles y progresivos Op. 100, n.º 18 «Inquiétude» (1851). Edición Litolff (Mutopia Project, 25EF-18, ' +
      'dominio público), comprobada con su MIDI. Sin repetir la parte central: de las casillas se toca la 2.ª.',
    clef: 'treble',
    time: '2/4',
    meter: 2,
    key: 'Em',
    expression: 'Allegro agitato',
    leftTreble: [15, 16],
    score: `
      | r:16 g5:16:3 f#5:16 e5:16 r:16 e5:16:3 d5:16 c5:16 | r:16 b4:16:3 a#4:16 b4:16 r:16 b4:16 c5:16 b4:16
      | r:16 g5:16 f#5:16 e5:16 r:16 e5:16 d5:16 c5:16 | r:16 b4:16 a#4:16 b4:16 r:16 b4:16 c5:16 b4:16
      | r:16 b4:16:1 g5:16:4 f#5:16 r:16 b4:16 g5:16 f#5:16 | r:16 b4:16:<:1 f#5:16:4 e5:16:! r:16 b4:16 f#5:16 e5:16
      | r:16 d5:16:2 e5:16 d5:16 r:16 c#5:16:2 d5:16 c#5:16 | r:16 b4:16:1 a#4:16:2 b4:16:1 b5:8:.:5 r:8
      | r:16 b5:16:3 a5:16 g5:16 r:16 g5:16:3 f#5:16 e5:16 | r:16 d5:16:3 c#5:16 d5:16 r:16 d5:16 e5:16 d5:16
      | r:16 b5:16 a5:16 g5:16 r:16 g5:16 f#5:16 e5:16 | r:16 d5:16 c#5:16 d5:16 r:16 d5:16 e5:16 d5:16
      | r:16 c5:16:1 b5:16 a5:16 r:16 c5:16 b5:16 a5:16 | r:16 b4:16:1 a5:16 g5:16 r:16 b4:16 a5:16 g5:16
      | r:16 b4:16 g5:16 f#5:16 r:16 b4:16 g5:16 f#5:16 | r:16 b4:16 f#5:16 e5:16 r:16 b4:16 f#5:16 e5:16
      | r:16 g5:16:3 f#5:16 e5:16 r:16 e5:16:3 d5:16 c5:16 | r:16 b4:16 a#4:16 b4:16 r:16 b4:16 c5:16 b4:16
      | r:16 g5:16 f#5:16 e5:16 r:16 e5:16 d5:16 c5:16 | r:16 b4:16:< a#4:16 b4:16:! r:16 b4:16 c5:16 b4:16
      | r:16 b4:16:1 g5:16:4 f#5:16 r:16 b4:16 g5:16 f#5:16 | r:16 b4:16:1 f#5:16:4 e5:16 r:16 b4:16 f#5:16 e5:16
      | r:16 b4:16:2 c5:16 b4:16 r:16 f#4:16:2 g4:16 f#4:16 | r:16 e4:16 f#4:16 e4:16 r:16 c4:16 d4:16 c4:16
      | r:16 a3:16:2 b3:16 a3:16 r:16 b3:16:2 c4:16 b3:16 | r:16 e4:16:2 f#4:16 e4:16 r:16 c4:16:2 d4:16 c4:16
      | r:16 a3:16:2 b3:16 a3:16 r:16 b3:16 c4:16 b3:16 | e4:q r:16 b4:16:>:2 c5:16 b4:16:!
      | e5:8:. r:8 r:16 b5:16:p c6:16 b5:16 | e6:8:. r:8 r:q |`,
    left: `
      | e3+g3+b3:8:p r:8 e3+a3+c4:8 r:8 | e3+g3+b3:8 r:8 e3+g3+b3:8 r:8
      | e3+g3+b3:8 r:8 e3+a3+c4:8 r:8 | e3+g3+b3:8 r:8 e3+g3+b3:8 r:8
      | d#3+a3+b3:8 r:8 d#3+a3+b3:8 r:8 | e3+g3+b3:8 r:8 e3+g3+b3:8 r:8
      | f#3+b3:8 r:8 f#3+a#3+e4:q | b3+d4:8 r:8 b2:8 r:8
      | g3+b3+d4:8:mf r:8 g3+a#3+c#4:8 r:8 | g3+b3+d4:8 r:8 g3+b3+d4:8 r:8
      | g3+b3+d4:8 r:8 g3+a#3+c#4:8 r:8 | g3+b3+d4:8 r:8 g3+b3+d4:8 r:8
      | f#3+c4+d4:8 r:8 f#3+c4+d4:8 r:8 | g3+b3+d4:8 r:8 g3+b3+d4:8 r:8
      | b3+d#4+a4:8 r:8 b3+d#4+a4:8 r:8 | e4+g4:8 r:8 e4+g4:8 r:8
      | e3+g3+b3:8 r:8 e3+a3+c4:8 r:8 | e3+g3+b3:8 r:8 e3+g3+b3:8 r:8
      | e3+g3+b3:8 r:8 e3+a3+c4:8 r:8 | e3+g3+b3:8 r:8 e3+g3+b3:8 r:8
      | d#3+a3+b3:8 r:8 d#3+a3+b3:8 r:8 | e3+g3+b3:8 r:8 e3+g3+b3:8 r:8
      | b2+d#3+a3:8 r:8 b2+d#3+a3:8 r:8 | e3+g3:8 r:8 c3:q:f:2
      | a2:q b2:q:3 | e3:q:1 c3:q:2
      | a2:q:4 b2:q:3 | e3:q r:q
      | e3+g3+b3:8 r:8 r:q | e2:8 r:8 r:q |`,
  },
];

// --- Etapa 3: Chopin, Preludios Op. 28 ---

const CHOPIN: PieceSource[] = [
  {
    id: 'preludio-mi-menor',
    title: 'Preludio en Mi menor',
    source:
      'F. Chopin, Preludios Op. 28, n.º 4 (1839). Mutopia Project (Chop-28-4, dominio público). El compás 1 es aquí la anacrusa: ' +
      'la numeración va uno por delante de la edición. Sin el grupeto del compás 17. ' +
      'Los acordes del final, que Chopin escribe en el pentagrama de abajo, los toca la derecha; la izquierda, las octavas del bajo.',
    clef: 'treble',
    time: 'C|',
    meter: 4,
    key: 'Em',
    expression: 'Largo',
    score: `
      | s:h s:q b3:8d:p b4:16 | b4:hd c5:q | b4:hd c5:q | b4:hd c5:q
      | b4:hd bb4:q | a4:hd b4:q | a4:hd b4:q | a4:hd b4:8d a4:16
      | a4:hd g#4:q:~ | g#4:q a4:8:< b4:8:! d5:8:> c5:8 e4:8 a4:8:! | f#4:hd a4:q | f#4:hd b4:8:acciac a4:q
      | g4:8 f#4:8 c4:8:< b3:8 d#4:8 f#4:8:! d5:8t:> c5:8t b4:8t:! | b4:hd:p c5:q | b4:hd c5:q | b4:hd c5:q
      | b4:8d:< a#4:16 a#4:q:! g##5:q:> f#5:8d e5:16:! | e5:8:f:< d#5:8 c6:8 d#5:8:! d#5:8:> e5:8 g5:8 b4:8:! | d5:8 c5:8 e5:8t e4:8t a4:8t f#4:qd a4:8 | f#4:hd:p b4:8:acciac a4:q
      | f#4:hd:~ f#4:8d:< e4:16:! | e4:hd:> f#4:q | e4:hd:! f#4:q | e4:h r:h
      | e4:h:pp d#4:h | e4:w |`,
    left: `
      | s:h s:q r:q | g3+b3+e4:8 g3+b3+e4:8 g3+b3+e4:8 g3+b3+e4:8 g3+b3+e4:8 g3+b3+e4:8 g3+b3+e4:8 g3+b3+e4:8 | f#3+a3+e4:8 f#3+a3+e4:8 f#3+a3+e4:8 f#3+a3+e4:8 f#3+a3+d#4:8 f#3+a3+d#4:8 f#3+a3+d#4:8 f#3+a3+d#4:8 | f3+a3+d#4:8 f3+a3+d#4:8 f3+a3+d#4:8 f3+a3+d#4:8 f3+a3+d4:8 f3+a3+d4:8 f3+g#3+d4:8 f3+g#3+d4:8
      | e3+g#3+d4:8 e3+g#3+d4:8 e3+g#3+d4:8 e3+g#3+d4:8 e3+g3+d4:8 e3+g3+d4:8 e3+g3+c#4:8 e3+g3+c#4:8 | e3+g3+c4:8 e3+g3+c4:8 e3+g3+c4:8 e3+g3+c4:8 e3+f#3+c4:8 e3+f#3+c4:8 e3+f#3+c4:8 e3+f#3+c4:8 | e3+f#3+c4:8 e3+f#3+c4:8 e3+f#3+c4:8 e3+f#3+c4:8 d#3+f#3+c4:8 d#3+f#3+c4:8 d#3+f#3+c4:8 d#3+f#3+c4:8 | d3+f#3+c4:8 d3+f#3+c4:8 d3+f#3+c4:8 d3+f#3+c4:8 d3+f#3+c4:8 d3+f#3+c4:8 d3+f#3+c4:8 d3+f#3+c4:8
      | d3+f3+c4:8 d3+f3+c4:8 d3+f3+c4:8 d3+f3+c4:8 d3+f3+b3:8 d3+f3+b3:8 d3+f3+b3:8 d3+f3+b3:8 | c3+e3+b3:8 c3+e3+b3:8 c3+e3+a3:8 c3+e3+a3:8 c3+e3+a3:8 c3+e3+a3:8 c3+e3+a3:8 c3+e3+a3:8 | b2+e3+a3:8 b2+e3+a3:8 b2+d#3+a3:8 b2+d#3+a3:8 c3+e3+a3:8 c3+e3+a3:8 c3+e3+a3:8 c3+e3+a3:8 | b2+d#3+a3:8 b2+d#3+a3:8 b2+d#3+a3:8 b2+d#3+a3:8 c3+e3+a3:8 c3+e3+a3:8 c3+e3+a3:8 c3+e3+a3:8
      | b2+d#3+a3:q r:q r:h | g3+b3+e4:8 g3+b3+e4:8 g3+b3+e4:8 g3+b3+e4:8 g3+b3+e4:8 g3+b3+e4:8 g3+b3+e4:8 g3+b3+e4:8 | f#3+a3+e4:8 f#3+a3+e4:8 f#3+a3+e4:8 f#3+a3+e4:8 f3+a3+d#4:8 f3+a3+d#4:8 f3+a3+d#4:8 f3+a3+d#4:8 | f3+g#3+d#4:8 f3+g#3+d#4:8 f3+g#3+d4:8 f3+g#3+d4:8 e3+g#3+d4:8 e3+g#3+d4:8 e3+g#3+d4:8 e3+g#3+d4:8
      | e3+g3+d4:8 e3+g3+d4:8 e3+g3+c#4:8 e3+g3+c#4:8 c#3+e3+a#3:8 c#3+e3+a#3:8 c3+e3+a3:8 c3+e3+a3:8 | b1+b2:8 a3+c4+f#4+a4:8 a3+c4+f#4+a4:8 a3+c4+f#4+a4:8 g3+b3+d#4+f#4:8 g3+b3+e4:8 g3+b3+e4:8 g3+b3+e4:8 | a3+c4+e4:8 a3+c4+e4:8 a2:8 e3+f#3+c4:8 b2+e3+b3:8 b2+e3+b3:8 c3+e3+a3:8 c3+e3+a3:8 | b2+e3+b3:8 b2+e3+b3:8 b2+e3+b3:8 b2+e3+b3:8 c3+e3+a3:8 c3+e3+a3:8 c3+e3+a3:8 c3+e3+a3:8
      | b2+e3+b3:8 b2+e3+b3:8 b2+e3+b3:8 b2+e3+b3:8 b2+d#3+b3:8 b2+d#3+b3:8 b2+d#3+a3:8 b2+d#3+a3:8 | c3+g3:8 c3+g3:8 c3+g3:8 c3+g3:8 c3+bb3:8 c3+bb3:8 c3+e3+a3:8 c3+e3+a3:8 | b2+e3+a3:8 b2+e3+a3:8 b2+e3+g#3:8 b2+e3+g#3:8 b2+e3+g3:8 b2+e3+g3:8 b2+e3+g3:8 b2+e3+g3:8 | bb2+c3+g3:h r:h
      | b1+b2+e3+f#3+b3:h b1+f#2+b2+d#3+f#3+b3:h | e1+e2+e3+g3+b3:w |`,
  },
];

/** Clave para cada compás de la derecha: de Fa mientras la mano está por debajo del Do central (como en la edición). */
function autoClefs(ms: PieceNote[][]): Clef[] {
  return ms.map((m) => {
    const midis = m.flatMap((n) => n.midis);
    const avg = midis.reduce((a, b) => a + b, 0) / Math.max(1, midis.length);
    return avg < 60 ? 'bass' : 'treble';
  });
}

// --- Etapa 5: Autonomía ---
const STAGE5: PieceSource[] = [
  {
    id: 'invencion-4',
    title: 'Invención n.º 4',
    source: 'J. S. Bach, Invención a dos voces n.º 4 en Re menor, BWV 775 (1723). Edición de la Bach-Gesellschaft (Mutopia Project, bach-invention-04, dominio público), comprobada con su MIDI. Sin los adornos (trinos): se tocan las notas escritas.',
    clef: 'treble',
    time: '3/8',
    meter: 1.5,
    key: 'Dm',
    score: `
      | d4:16 e4:16 f4:16 g4:16 a4:16 bb4:16 | c#4:16 bb4:16 a4:16 g4:16 f4:16 e4:16
      | f4:8 a4:8 d5:8 | g4:8 c#5:8 e5:8
      | d5:16 e5:16 f5:16 g5:16 a5:16 bb5:16 | c#5:16 bb5:16 a5:16 g5:16 f5:16 e5:16
      | f5:16 d5:16 e5:16 f5:16 g5:16 a5:16 | bb4:16 a5:16 g5:16 f5:16 e5:16 d5:16
      | e5:16 c5:16 d5:16 e5:16 f5:16 g5:16 | a4:16 g5:16 f5:16 e5:16 d5:16 c5:16
      | d5:16 e5:16 f5:16 d5:16 e5:16 f5:16 | g4:8 r:q
      | c5:16 d5:16 e5:16 c5:16 d5:16 e5:16 | f4:8 r:8 bb4:8:~
      | bb4:8 a4:8 g4:8 | c5:16 bb4:16 a4:16 g4:16 f4:16 e4:16
      | f4:16 g4:16 g4:8d f4:16 | f4:8 c5:8 c5:8
      | c5:qd:~ | c5:qd:~
      | c5:qd:~ | c5:16 bb4:16 a4:16 g4:16 f4:16 e4:16
      | c5:16 d4:16 e4:16 f#4:16 g4:16 a4:16 | bb4:16 a4:16 g4:16 f4:16 e4:16 d4:16
      | bb4:16 c4:16 d4:16 e4:16 f4:16 g4:16 | a4:16 b4:16 c5:16 d5:16 e5:16 f5:16
      | g#4:16 f5:16 e5:16 d5:16 c5:16 b4:16 | c5:16 b4:16 d5:16 c5:16 b4:16 a4:16
      | g#4:16 a4:16 g#4:16 f#4:16 e4:16 d4:16 | c4:16 d4:16 e4:16 f#4:16 g#4:16 a4:16
      | d4:16 c5:16 b4:16 a4:16 g#4:16 f#4:16 | e4:16 f#4:16 g#4:16 a4:16 b4:16 c5:16
      | f#4:16 e5:16 d5:16 c5:16 b4:16 a4:16 | g#4:16 a4:16 b4:16 c5:16 d5:16 e5:16
      | a4:16 f5:16 e5:16 d5:16 c5:16 b4:16 | a5:16 g#5:16 f#5:16 e5:16 a5:8:~
      | a5:16 d5:16 b4:8d a4:16 | a4:8d a4:16 bb4:16 c5:16
      | d4:8 f#4:8 a4:8 | bb4:16 g4:16 a4:16 bb4:16 c5:16 d5:16
      | e4:16 d5:16 c5:16 bb4:16 a4:16 g4:16 | a4:8 f5:16 e5:16 f5:8
      | g4:8 e5:8 r:8 | d5:16 e5:16 f5:16 g5:16 a5:16 bb5:16
      | c#5:16 bb5:16 a5:16 g5:16 f5:16 e5:16 | f5:8 d5:8 g4:8:~
      | g4:16 d5:16 c#5:16 e5:16 a4:16 c#5:16 | d5:16 b4:16 c#5:8d d5:16
      | d5:16 c5:16 bb4:16 a4:16 g4:16 f4:16 | bb4:16 c#4:16 d4:16 e4:16 f4:16 g4:16
      | a4:16 d5:16 f4:8 e4:16 d4:16 | d4:qd |`,
    left: `
      | r:q r:8 | r:q r:8
      | d3:16 e3:16 f3:16 g3:16 a3:16 bb3:16 | c#3:16 bb3:16 a3:16 g3:16 f3:16 e3:16
      | f3:8 a3:8 d4:8 | e3:8 g3:8 c#4:8
      | d3:8 d4:8 f3:8 | g3:8 a3:8 bb3:8
      | c3:8 c4:8 e3:8 | f3:8 g3:8 a3:8
      | bb3:16 g3:16 a3:16 bb3:16 c4:16 d4:16 | e3:16 d4:16 c4:16 bb3:16 a3:16 g3:16
      | a3:16 f3:16 g3:16 a3:16 bb3:16 c4:16 | d3:16 c4:16 bb3:16 a3:16 g3:16 f3:16
      | e3:16 c3:16 d3:16 e3:16 f3:16 g3:16 | a2:16 g3:16 f3:16 e3:16 d3:16 c3:16
      | d3:16 bb2:16 c3:8 c2:8 | f2:16 g2:16 a2:16 bb2:16 c3:16 d3:16
      | e2:16 d3:16 c3:16 bb2:16 a2:16 g2:16 | a2:16 bb2:16 c3:16 d3:16 e3:16 f3:16
      | g2:16 f3:16 e3:16 d3:16 c3:16 bb2:16 | a2:16 bb2:16 c3:16 a2:16 bb2:16 c3:16
      | f#2:8 r:q | g2:16 a2:16 bb2:16 g2:16 a2:16 bb2:16
      | e2:8 r:q | f2:8 f3:8 d3:8
      | b2:8 g#2:8 e2:8 | a2:16 g#2:16 a2:16 b2:16 c3:16 d3:16
      | e3:qd:~ | e3:qd:~
      | e3:qd:~ | e3:qd:~
      | e3:qd:~ | e3:8 e4:8 d4:8
      | c4:8 b3:8 a3:8 | d4:8 e4:8 f4:8
      | d4:8 e4:8 e3:8 | a3:16 a2:16 bb2:16 c3:16 d3:16 eb3:16
      | f#2:16 eb3:16 d3:16 c3:16 bb2:16 a2:16 | g2:8d g2:16 a2:16 bb2:16
      | c2:8 g2:8 c3:8 | f3:16 g3:16 a3:16 b3:16 c#4:16 d4:16
      | e3:16 d4:16 c#4:16 b3:16 a3:16 g3:16 | f3:8 a3:8 d4:8
      | e3:8 g3:8 c#4:8 | d3:16 e3:16 f3:16 g3:16 a3:16 bb3:16
      | c#3:16 bb3:16 a3:16 g3:16 f3:16 e3:16 | f3:16 g3:16 a3:8 a2:8
      | bb2:8d c3:16 bb2:16 a2:16 | g2:16 bb3:16 a3:16 g3:16 f3:16 e3:16
      | f3:16 g3:16 a3:8 a2:8 | d2:qd |`,
  },
  {
    id: 'invencion-8',
    title: 'Invención n.º 8',
    source: 'J. S. Bach, Invención a dos voces n.º 8 en Fa mayor, BWV 779 (1723). Edición de la Bach-Gesellschaft (Mutopia Project, bach-invention-08, dominio público), comprobada con su MIDI.',
    clef: 'treble',
    time: '3/4',
    meter: 3,
    key: 'F',
    leftTreble: [5, 6, 7],
    score: `
      | r:8 f4:8 a4:8 f4:8 c5:8 f4:8 | f5:8 e5:16 d5:16 c5:16 d5:16 c5:16 bb4:16 a4:16 bb4:16 a4:16 g4:16
      | f4:8 a4:8 c5:8 a4:8 f5:8 c5:8 | a5:16 c6:16 bb5:16 c6:16 a5:16 c6:16 bb5:16 c6:16 a5:16 c6:16 bb5:16 c6:16
      | f5:16 a5:16 g5:16 a5:16 f5:16 a5:16 g5:16 a5:16 f5:16 a5:16 g5:16 a5:16 | d5:16 f5:16 e5:16 f5:16 d5:16 f5:16 e5:16 f5:16 d5:16 f5:16 e5:16 f5:16
      | b4:8 g4:8 d5:8 b4:8 f5:8 d5:8 | g5:16 a5:16 g5:16 f5:16 e5:16 f5:16 e5:16 d5:16 c5:16 d5:16 c5:16 bb4:16
      | a4:8 d5:16 c5:16 b4:16 c5:16 b4:16 a4:16 g4:16 a4:16 g4:16 f4:16 | e4:16 f4:16 e4:16 d4:16 c4:8 c5:16 b4:16 c5:8 e4:8
      | f4:8 c5:8 e4:8 c5:8 d4:8 b4:8 | c5:q r:h
      | r:8 c5:8 e5:8 c5:8 g5:8 c5:8 | c6:8 b5:16 a5:16 g5:16 a5:16 g5:16 f5:16 e5:16 f5:16 e5:16 d5:16
      | c5:16 bb4:16 c5:16 a5:16 c5:16 a5:16 bb4:16 a5:16 c5:16 a5:16 a4:16 a5:16 | bb4:8 g4:8 bb4:8 g4:8 d5:8 g4:8
      | g5:8 f5:16 eb5:16 d5:16 eb5:16 d5:16 c5:16 bb4:16 c5:16 bb4:16 a4:16 | g4:8 bb4:8 d5:8 bb4:8 g5:8 d5:8
      | bb5:8 c#5:8 bb5:8 c#5:8 bb5:8 c#5:8 | d5:8 a4:8 f5:8 d5:8 a5:8 f5:8
      | g5:16 f5:16 g5:16 bb5:16 c5:16 bb5:16 d5:16 bb5:16 e5:16 bb5:16 c5:16 bb5:16 | f5:16 e5:16 f5:16 a5:16 b4:16 a5:16 c#5:16 a5:16 d5:16 a5:16 b4:16 a5:16
      | e5:16 d5:16 e5:16 g5:16 a4:16 g5:16 b4:16 g5:16 c#5:16 g5:16 a4:16 g5:16 | f5:8 d5:8 bb4:8 d5:8 g4:8 f5:8
      | e5:8 c5:8 a4:8 c5:8 f4:8 eb5:8 | d5:16 f5:16 eb5:16 f5:16 d5:16 f5:16 eb5:16 f5:16 d5:16 f5:16 eb5:16 f5:16
      | bb4:16 d5:16 c5:16 d5:16 bb4:16 d5:16 c5:16 d5:16 bb4:16 d5:16 c5:16 d5:16 | g4:16 bb4:16 a4:16 bb4:16 g4:16 bb4:16 a4:16 bb4:16 g4:16 bb4:16 a4:16 bb4:16
      | e4:8 c4:8 g4:8 e4:8 bb4:8 g4:8 | c5:16 d5:16 c5:16 bb4:16 a4:16 bb4:16 a4:16 g4:16 f4:16 g4:16 f4:16 eb4:16
      | d4:8 g4:16 f4:16 e4:16 f4:16 e4:16 d4:16 c4:16 d4:16 c4:16 bb3:16 | a3:16 bb3:16 a3:16 g3:16 f3:8 f4:16 e4:16 f4:8 a3:8
      | bb3:8 f4:8 a3:8 f4:8 g3:8 e4:8 | a3+c4+f4:q r:h |`,
    left: `
      | r:h r:q | r:8 f3:8 a3:8 f3:8 c4:8 f3:8
      | f4:8 e4:16 d4:16 c4:16 d4:16 c4:16 bb3:16 a3:16 bb3:16 a3:16 g3:16 | f3:8 a3:8 c4:8 a3:8 f4:8 c4:8
      | a4:16 c5:16 bb4:16 c5:16 a4:16 c5:16 bb4:16 c5:16 a4:16 c5:16 bb4:16 c5:16 | f4:16 a4:16 g4:16 a4:16 f4:16 a4:16 g4:16 a4:16 f4:16 a4:16 g4:16 a4:16
      | d4:16 f4:16 e4:16 f4:16 d4:16 f4:16 e4:16 f4:16 d4:16 f4:16 e4:16 f4:16 | b3:8 g3:8 c4:8 g3:8 e4:8 c4:8
      | f4:16 g4:16 f4:16 e4:16 d4:16 e4:16 d4:16 c4:16 b3:16 c4:16 b3:16 a3:16 | g3:8 c4:16 b3:16 a3:16 b3:16 a3:16 g3:16 f3:16 g3:16 f3:16 e3:16
      | d3:16 e3:16 d3:16 c3:16 g3:16 f3:16 e3:16 f3:16 g3:8 g2:8 | r:8 c3:8 e3:8 c3:8 g3:8 c3:8
      | c4:8 b3:16 a3:16 g3:16 a3:16 g3:16 f3:16 e3:16 f3:16 e3:16 d3:16 | c3:8 e3:8 g3:8 e3:8 c4:8 g3:8
      | eb4:8 f#3:8 eb4:8 f#3:8 eb4:8 f#3:8 | g3:8 f3:16 eb3:16 d3:16 eb3:16 d3:16 c3:16 bb2:16 c3:16 bb2:16 a2:16
      | g2:8 g3:8 bb3:8 g3:8 d4:8 g3:8 | g4:8 f4:16 eb4:16 d4:16 eb4:16 d4:16 c4:16 bb3:16 c4:16 bb3:16 a3:16
      | g3:16 f3:16 g3:16 e4:16 g3:16 e4:16 f3:16 e4:16 g3:16 e4:16 e3:16 e4:16 | f3:16 e3:16 f3:16 d4:16 f3:16 d4:16 e3:16 d4:16 f3:16 d4:16 d3:16 d4:16
      | bb3:8 g3:8 e3:8 g3:8 c3:8 e3:8 | a3:8 f3:8 d3:8 f3:8 b2:8 d3:8
      | g3:8 e3:8 c#3:8 e3:8 a2:8 c#3:8 | d2:16 d3:16 c3:16 d3:16 g2:16 d3:16 a2:16 d3:16 bb2:16 d3:16 g2:16 d3:16
      | c2:16 c3:16 bb2:16 c3:16 f2:16 c3:16 g2:16 c3:16 a2:16 c3:16 f2:16 c3:16 | bb2:8 d3:8 f3:8 d3:8 bb3:8 f3:8
      | d4:16 f4:16 eb4:16 f4:16 d4:16 f4:16 eb4:16 f4:16 d4:16 f4:16 eb4:16 f4:16 | bb3:16 d4:16 c4:16 d4:16 bb3:16 d4:16 c4:16 d4:16 bb3:16 d4:16 c4:16 d4:16
      | g3:16 bb3:16 a3:16 bb3:16 g3:16 bb3:16 a3:16 bb3:16 g3:16 bb3:16 a3:16 bb3:16 | e3:8 c3:8 f3:8 c3:8 a3:8 f3:8
      | bb3:16 c4:16 bb3:16 a3:16 g3:16 a3:16 g3:16 f3:16 e3:16 f3:16 e3:16 d3:16 | c3:8 f3:16 e3:16 d3:16 e3:16 d3:16 c3:16 bb2:16 c3:16 bb2:16 a2:16
      | g2:16 a2:16 g2:16 f2:16 c3:16 bb2:16 a2:16 bb2:16 c3:8 c2:8 | f2:q r:h |`,
  },
  {
    id: 'para-elisa',
    title: 'Para Elisa',
    source: 'L. van Beethoven, Para Elisa (Bagatela en La menor, WoO 59, 1810). Edición Breitkopf & Härtel de 1888 (Mutopia Project, fur_Elise_WoO59, dominio público), comprobada con su MIDI. Sin repetir las partes: de las casillas se toca la 2.ª. El compás 1 es aquí la anacrusa: la numeración va uno por delante de la edición. Las marcas de pedal de la edición no se muestran.',
    clef: 'treble',
    time: '3/8',
    meter: 1.5,
    key: 'Am',
    expression: 'Poco moto',
    leftTreble: [14, 15, 51, 52, 95, 96],
    score: `
      | s:q e5:16:pp d#5:16 | e5:16 d#5:16 e5:16 b4:16 d5:16 c5:16
      | a4:8 r:16 c4:16 e4:16 a4:16 | b4:8 r:16 e4:16 g#4:16 b4:16
      | c5:8 r:16 e4:16 e5:16 d#5:16 | e5:16 d#5:16 e5:16 b4:16 d5:16 c5:16
      | a4:8 r:16 c4:16 e4:16 a4:16 | b4:8 r:16 e4:16 c5:16 b4:16
      | a4:8 r:16 b4:16 c5:16 d5:16 | e5:8d g4:16 f5:16 e5:16
      | d5:8d f4:16 e5:16 d5:16 | c5:8d e4:16 d5:16 c5:16
      | b4:8 r:16 e4:16 e5:16 r:16 | r:16 e5:16 e6:16 r:8 d#5:16
      | e5:8 r:16 d#5:16 e5:16 d#5:16 | e5:16 d#5:16 e5:16 b4:16 d5:16 c5:16
      | a4:8 r:16 c4:16 e4:16 a4:16 | b4:8 r:16 e4:16 g#4:16 b4:16
      | c5:8 r:16 e4:16 e5:16 d#5:16 | e5:16 d#5:16 e5:16 b4:16 d5:16 c5:16
      | a4:8 r:16 c4:16 e4:16 a4:16 | b4:8 r:16 e4:16 c5:16 b4:16
      | a4:8 r:16 e4+c5:16 f4+c5:16 e4+g4+c5:16 | f4:16:grace a4:16:grace c5:q f5:16d e5:32
      | e5:8 d5:8 bb5:16d a5:32 | a5:16 g5:16 f5:16 e5:16 d5:16 c5:16
      | bb4:8 a4:8 bb4:32:grace a4:32 g4:32 a4:32 bb4:32 | c5:q d5:16 d#5:16
      | e5:8d e5:16 f5:16 a4:16 | c5:q d5:16d b4:32
      | c5:32 g5:32 g4:32 g5:32 a4:32 g5:32 b4:32 g5:32 c5:32 g5:32 d5:32 g5:32 | e5:32 g5:32 c6:32 b5:32 a5:32 g5:32 f5:32 e5:32 d5:32 g5:32 f5:32 d5:32
      | c5:32 g5:32 g4:32 g5:32 a4:32 g5:32 b4:32 g5:32 c5:32 g5:32 d5:32 g5:32 | e5:32 g5:32 c6:32 b5:32 a5:32 g5:32 f5:32 e5:32 d5:32 g5:32 f5:32 d5:32
      | e5:32 f5:32 e5:32 d#5:32 e5:32 b4:32 e5:32 d#5:32 e5:32 b4:32 e5:32 d#5:32 | e5:8d b4:16 e5:16 d#5:16
      | e5:8d b4:16 e5:16 d#5:16 | e5:16 d#5:16 e5:16 d#5:16 e5:16 d#5:16
      | e5:16 d#5:16 e5:16 b4:16 d5:16 c5:16 | a4:8 r:16 c4:16 e4:16 a4:16
      | b4:8 r:16 e4:16 g#4:16 b4:16 | c5:8 r:16 e4:16 e5:16 d#5:16
      | e5:16 d#5:16 e5:16 b4:16 d5:16 c5:16 | a4:8 r:16 c4:16 e4:16 a4:16
      | b4:8 r:16 e4:16 c5:16 b4:16 | a4:8 r:16 b4:16 c5:16 d5:16
      | e5:8d g4:16 f5:16 e5:16 | d5:8d f4:16 e5:16 d5:16
      | c5:8d e4:16 d5:16 c5:16 | b4:8 r:16 e4:16 e5:16 r:16
      | r:16 e5:16 e6:16 r:8 d#5:16 | e5:16 r:8 d#5:16 e5:16 d#5:16
      | e5:16 d#5:16 e5:16 b4:16 d5:16 c5:16 | a4:8 r:16 c4:16 e4:16 a4:16
      | b4:8 r:16 e4:16 g#4:16 b4:16 | c5:8 r:16 e4:16 e5:16 d#5:16
      | e5:16 d#5:16 e5:16 b4:16 d5:16 c5:16 | a4:8 r:16 c4:16 e4:16 a4:16
      | b4:8 r:16 e4:16 c5:16 b4:16 | a4:8 r:q
      | e4+g4+bb4+c#5:qd | f4+a4+d5:q c#5+e5:16 d5+f5:16
      | g#4+d5+f5:q g#4+d5+f5:8 | a4+c5+e5:qd
      | f4+d5:q e4+c5:16 d4+b4:16 | c4+f#4+a4:q c4+a4:8
      | c4+a4:8 e4+c5:8 d4+b4:8 | c4+a4:qd
      | e4+g4+bb4+c#5:qd | f4+a4+d5:q c#5+e5:16 d5+f5:16
      | d5+f5:q d5+f5:8 | d5+f5:qd
      | g4+eb5:q f4+d5:16 eb4+c5:16 | d4+f4+bb4:q d4+f4+a4:8
      | d4+f4+g#4:q d4+f4+g#4:8 | c4+e4+a4:q r:8
      | e4+b4:8 r:q | a3:16t:pp c4:16t e4:16t a4:16t c5:16t e5:16t d5:16t c5:16t b4:16t
      | a4:16t c5:16t e5:16t a5:16t c6:16t e6:16t d6:16t c6:16t b5:16t | a5:16t:8va c6:16t:8va e6:16t:8va a6:16t:8va c7:16t:8va e7:16t:8va d7:16t:8va c7:16t:8va b6:16t:8va
      | bb6:16t:8va a6:16t:8va g#6:16t:8va g6:16t:8va f#6:16t f6:16t e6:16t d#6:16t d6:16t | c#6:16t c6:16t b5:16t bb5:16t a5:16t g#5:16t g5:16t f#5:16t f5:16t
      | e5:16 d#5:16 e5:16 b4:16 d5:16 c5:16 | a4:8 r:16 c4:16 e4:16 a4:16
      | b4:8 r:16 e4:16 g#4:16 b4:16 | c5:8 r:16 e4:16 e5:16 d#5:16
      | e5:16 d#5:16 e5:16 b4:16 d5:16 c5:16 | a4:8 r:16 c4:16 e4:16 a4:16
      | b4:8 r:16 e4:16 c5:16 b4:16 | a4:8 r:16 b4:16 c5:16 d5:16
      | e5:8d g4:16 f5:16 e5:16 | d5:8d f4:16 e5:16 d5:16
      | c5:8d e4:16 d5:16 c5:16 | b4:8 r:16 e4:16 e5:16 r:16
      | r:16 e5:16 e6:16 r:8 d#5:16 | e5:16 r:8 d#5:16 e5:16 d#5:16
      | e5:16 d#5:16 e5:16 b4:16 d5:16 c5:16 | a4:8 r:16 c4:16 e4:16 a4:16
      | b4:8 r:16 e4:16 g#4:16 b4:16 | c5:8 r:16 e4:16 e5:16 d#5:16
      | e5:16 d#5:16 e5:16 b4:16 d5:16 c5:16 | a4:8 r:16 c4:16 e4:16 a4:16
      | b4:8 r:16 e4:16 c5:16 b4:16 | a4:8 r:q |`,
    left: `
      | s:q r:8 | r:q r:8
      | a2:16 e3:16 a3:16 r:8 r:16 | e2:16 e3:16 g#3:16 r:8 r:16
      | a2:16 e3:16 a3:16 r:8 r:16 | r:q r:8
      | a2:16 e3:16 a3:16 r:8 r:16 | e2:16 e3:16 g#3:16 r:8 r:16
      | a2:16 e3:16 a3:16 r:8 r:16 | c3:16 g3:16 c4:16 r:8 r:16
      | g2:16 g3:16 b3:16 r:8 r:16 | a2:16 e3:16 a3:16 r:8 r:16
      | e2:16 e3:16 e4:16 r:8 e4:16 | e5:16 r:8 d#5:16 e5:16 r:16
      | r:16 d#5:16 e5:16 r:8 r:16 | r:q r:8
      | a2:16 e3:16 a3:16 r:8 r:16 | e2:16 e3:16 g#3:16 r:8 r:16
      | a2:16 e3:16 a3:16 r:8 r:16 | r:q r:8
      | a2:16 e3:16 a3:16 r:8 r:16 | e2:16 e3:16 g#3:16 r:8 r:16
      | a2:16 e3:16 a3:16 bb3+c4:16 a3+c4:16 g3+bb3+c4:16 | f3:16 a3:16 c4:16 a3:16 c4:16 a3:16
      | f3:16 bb3:16 d4:16 bb3:16 d4:16 bb3:16 | f3:16 e4:16 f3+g3+bb3:16 e4:16 f3+g3+bb3:16 e4:16
      | f3:16 a3:16 c4:16 a3:16 c4:16 a3:16 | f3:16 a3:16 c4:16 a3:16 c4:16 a3:16
      | e3:16 a3:16 c4:16 a3:16 d3+d4:16 f3:16 | g3:16 e4:16 g3:16 e4:16 g3:16 f4:16
      | c4+e4:8 r:16 f4+g4:16 e4+g4:16 d4+f4+g4:16 | c4+e4+g4:8 f3+a3:8 g3+b3:8
      | c4:8 r:16 f4+g4:16 e4+g4:16 d4+f4+g4:16 | c4+e4+g4:8 f3+a3:8 g3+b3:8
      | g#3+b3:8 r:q | r:q r:8
      | r:q r:8 | r:q r:8
      | r:q r:8 | a2:16 e3:16 a3:16 r:8 r:16
      | e2:16 e3:16 g#3:16 r:8 r:16 | a2:16 e3:16 a3:16 r:8 r:16
      | r:q r:8 | a2:16 e3:16 a3:16 r:8 r:16
      | e2:16 e3:16 g#3:16 r:8 r:16 | a2:16 e3:16 a3:16 r:8 r:16
      | c3:16 g3:16 c4:16 r:8 r:16 | g2:16 g3:16 b3:16 r:8 r:16
      | a2:16 e3:16 a3:16 r:8 r:16 | e2:16 e3:16 e4:16 r:8 e4:16
      | e5:16 r:8 d#5:16 e5:16 r:16 | r:16 d#5:16 e5:16 r:8 r:16
      | r:q r:8 | a2:16 e3:16 a3:16 r:8 r:16
      | e2:16 e3:16 g#3:16 r:8 r:16 | a2:16 e3:16 a3:16 r:8 r:16
      | r:q r:8 | a2:16 e3:16 a3:16 r:8 r:16
      | e2:16 e3:16 g#3:16 r:8 r:16 | a2:16 a2:16 a2:16 a2:16 a2:16 a2:16
      | a2:16 a2:16 a2:16 a2:16 a2:16 a2:16 | a2:16 a2:16 a2:16 a2:16 a2:16 a2:16
      | a2:16 a2:16 a2:16 a2:16 a2:16 a2:16 | a2:16 a2:16 a2:16 a2:16 a2:16 a2:16
      | d2+a2:16 d2+a2:16 d2+a2:16 d2+a2:16 d2+a2:16 d2+a2:16 | d#2+a2:16 d#2+a2:16 d#2+a2:16 d#2+a2:16 d#2+a2:16 d#2+a2:16
      | e2+a2:16 e2+a2:16 e2+a2:16 e2+a2:16 e2+g#2:16 e2+g#2:16 | a1+a2:16 a2:16 a2:16 a2:16 a2:16 a2:16
      | a2:16 a2:16 a2:16 a2:16 a2:16 a2:16 | a2:16 a2:16 a2:16 a2:16 a2:16 a2:16
      | a2:16 a2:16 a2:16 a2:16 a2:16 a2:16 | bb2:16 bb2:16 bb2:16 bb2:16 bb2:16 bb2:16
      | bb2:16 bb2:16 bb2:16 bb2:16 bb2:16 bb2:16 | bb2:16 bb2:16 bb2:16 bb2:16 bb2:16 bb2:16
      | b2:16 b2:16 b2:16 b2:16 b2:16 b2:16 | c3:q r:8
      | e3+g#3:8 r:q | a1:8 r:8 a3+c4+e4:8
      | a3+c4+e4:8 r:8 a3+c4+e4:8 | a3+c4+e4:8 r:8 a3+c4+e4:8
      | a3+c4+e4:8 r:q | r:q r:8
      | r:q r:8 | a2:16 e3:16 a3:16 r:8 r:16
      | e2:16 e3:16 g#3:16 r:8 r:16 | a2:16 e3:16 a3:16 r:8 r:16
      | r:q r:8 | a2:16 e3:16 a3:16 r:8 r:16
      | e2:16 e3:16 g#3:16 r:8 r:16 | a2:16 e3:16 a3:16 r:8 r:16
      | c3:16 g3:16 c4:16 r:8 r:16 | g2:16 g3:16 b3:16 r:8 r:16
      | a2:16 e3:16 a3:16 r:8 r:16 | e2:16 e3:16 e4:16 r:8 e4:16
      | e5:16 r:8 d#5:16 e5:16 r:16 | r:16 d#5:16 e5:16 r:8 r:16
      | r:q r:8 | a2:16 e3:16 a3:16 r:8 r:16
      | e2:16 e3:16 g#3:16 r:8 r:16 | a2:16 e3:16 a3:16 r:8 r:16
      | r:q r:8 | a2:16 e3:16 a3:16 r:8 r:16
      | e2:16 e3:16 g#3:16 r:8 r:16 | a1+a2:8 r:q |`,
  },
  {
    id: 'gymnopedie-1',
    title: 'Gymnopédie n.º 1',
    source: 'E. Satie, Gymnopédie n.º 1 (1888). Edición Dover (Mutopia Project, gymnopedie_1, dominio público), comprobada con su MIDI. La edición abrevia con una repetición y dos casillas; aquí van los 78 compases seguidos, como los escribió Satie. Los acordes del 2.º tiempo, que la edición escribe en el pentagrama de arriba, van en el de abajo: los toca la izquierda después del bajo. El bajo se escribe como negra: suena gracias al pedal.',
    clef: 'treble',
    time: '3/4',
    meter: 3,
    key: 'D',
    expression: 'Lent et douloureux',
    score: `
      | r:hd | r:hd
      | r:hd | r:hd
      | r:q f#5:q:pp:< a5:q | g5:q f#5:q c#5:q
      | b4:q c#5:q:! d5:q:> | a4:hd
      | f#4:hd:~:! | f#4:hd:~
      | f#4:hd:~ | f#4:hd
      | r:q f#5:q:< a5:q | g5:q f#5:q c#5:q
      | b4:q c#5:q d5:q:! | a4:hd:>
      | c#5:hd | f#5:hd
      | e4:hd:~:! | e4:hd:~
      | e4:hd | a4:q:< b4:q c5:q
      | e5:q d5:q b4:q | d5:q c5:q b4:q:!
      | d5:hd:~:> | d5:h:! d5:q:<
      | e5:q f5:q g5:q | a5:q c5:q d5:q:!
      | e5:q:> d5:q b4:q | d5:hd:~:!
      | d5:h d5:q | g5:hd:<
      | f#5:hd:! | b4:q a4:q b4:q
      | c#5:q d5:q e5:q | c#5:q d5:q:> e5:q
      | f#4:hd | c4+e4+a4+c5:hd:!
      | d4+f#4+a4+d5:hd | r:hd
      | r:hd | r:hd
      | r:hd | r:q f#5:q:pp:< a5:q
      | g5:q f#5:q c#5:q | b4:q c#5:q:! d5:q:>
      | a4:hd | f#4:hd:~:!
      | f#4:hd:~ | f#4:hd:~
      | f#4:hd | r:q f#5:q:< a5:q
      | g5:q f#5:q c#5:q | b4:q c#5:q d5:q:!
      | a4:hd:> | c#5:hd
      | f#5:hd | e4:hd:~:!
      | e4:hd:~ | e4:hd
      | a4:q:< b4:q c5:q | e5:q d5:q b4:q
      | d5:q c5:q b4:q:! | d5:hd:~:>
      | d5:h:! d5:q:< | e5:q f5:q g5:q
      | a5:q c5:q d5:q:! | e5:q:> d5:q b4:q
      | d5:hd:~:! | d5:h d5:q
      | g5:hd:< | f5:hd:!
      | b4:q c5:q f5:q | e5:q d5:q c5:q
      | e5:q d5:q c5:q:> | f4:hd
      | c4+e4+a4+c5:hd | d4+f4+a4+d5:hd:! |`,
    left: `
      | g2:q b3+d4+f#4:h | d2:q a3+c#4+f#4:h
      | g2:q b3+d4+f#4:h | d2:q a3+c#4+f#4:h
      | g2:q b3+d4+f#4:h | d2:q a3+c#4+f#4:h
      | g2:q b3+d4+f#4:h | d2:q a3+c#4+f#4:h
      | g2:q b3+d4+f#4:h | d2:q a3+c#4+f#4:h
      | g2:q b3+d4+f#4:h | d2:q a3+c#4+f#4:h
      | g2:q b3+d4+f#4:h | d2:q a3+c#4+f#4:h
      | g2:q b3+d4+f#4:h | d2:q a3+c#4+f#4:h
      | f#2:q a3+c#4+f#4:h | b1:q b3+d4+f#4:h
      | e2:q g3+b3:h | e2:q b3+d4+g4:h
      | d2:q f3+a3+d4:h | a1:q a3+c4+e4:h:p
      | d2:q g3+b3+e4:h | d2:q d3+g3+b3+e4:h
      | d2:q c3+e3+a3+d4:h | d2:q c3+f#3+a3+d4:h
      | d2:q a3+c4+f4:h | d2:q a3+c4+e4:h
      | d2:q d3+g3+b3+e4:h | d2:q c3+e3+a3+d4:h
      | d2:q c3+f#3+a3+d4:h | e2:q b3+e4+g4:h
      | f#2:q a3+c#4+f#4:h | b1:q b3+d4+f#4:h
      | e2:q c#4+e4+a4:h | e2:q a3+c#4+f#4+a4:h
      | e2:q b2+a3+d4:q e3+b3+d4+g4:q | a2+g3:hd
      | d2+a2+d3:hd | g2:q b3+d4+f#4:h
      | d2:q a3+c#4+f#4:h | g2:q b3+d4+f#4:h
      | d2:q a3+c#4+f#4:h | g2:q b3+d4+f#4:h
      | d2:q a3+c#4+f#4:h | g2:q b3+d4+f#4:h
      | d2:q a3+c#4+f#4:h | g2:q b3+d4+f#4:h
      | d2:q a3+c#4+f#4:h | g2:q b3+d4+f#4:h
      | d2:q a3+c#4+f#4:h | g2:q b3+d4+f#4:h
      | d2:q a3+c#4+f#4:h | g2:q b3+d4+f#4:h
      | d2:q a3+c#4+f#4:h | f#2:q a3+c#4+f#4:h
      | b1:q b3+d4+f#4:h | e2:q g3+b3:h
      | e2:q b3+d4+g4:h | d2:q f3+a3+d4:h
      | a1:q a3+c4+e4:h:p | d2:q g3+b3+e4:h
      | d2:q d3+g3+b3+e4:h | d2:q c3+e3+a3+d4:h
      | d2:q c3+f#3+a3+d4:h | d2:q a3+c4+f4:h
      | d2:q a3+c4+e4:h | d2:q d3+g3+b3+e4:h
      | d2:q c3+e3+a3+d4:h | d2:q c3+f#3+a3+d4:h
      | e2:q b3+e4+g4:h | e2:q a3+d4+f4+a4:h
      | e2:q a3+c4+f4:h | e2:q c4+e4+a4:h
      | e2:q a3+c4+f4+a4:h | e2:q b2+a3+d4:q e3+b3+d4+g4:q
      | a2+g3:hd | d2+a2+d3:hd |`,
  },
  {
    id: 'invencion-1',
    title: 'Invención n.º 1',
    source: 'J. S. Bach, Invención a dos voces n.º 1 en Do mayor, BWV 772 (1723). Edición de la Bach-Gesellschaft (Mutopia Project, bach-invention-01, dominio público), comprobada con su MIDI. Sin los adornos (mordentes y trinos): se tocan las notas escritas.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    key: 'C',
    score: `
      | r:16 c4:16 d4:16 e4:16 f4:16 d4:16 e4:16 c4:16 g4:8 c5:8 b4:8 c5:8 | d5:16 g4:16 a4:16 b4:16 c5:16 a4:16 b4:16 g4:16 d5:8 g5:8 f5:8 g5:8
      | e5:16 a5:16 g5:16 f5:16 e5:16 g5:16 f5:16 a5:16 g5:16 f5:16 e5:16 d5:16 c5:16 e5:16 d5:16 f5:16 | e5:16 d5:16 c5:16 b4:16 a4:16 c5:16 b4:16 d5:16 c5:16 b4:16 a4:16 g4:16 f#4:16 a4:16 g4:16 b4:16
      | a4:8 d4:8 c5:8d d5:16 b4:16 a4:16 g4:16 f#4:16 e4:16 g4:16 f#4:16 a4:16 | g4:16 b4:16 a4:16 c5:16 b4:16 d5:16 c5:16 e5:16 d5:16 b4:32 c5:32 d5:16 g5:16 b4:8 a4:16 g4:16
      | g4:8 r:q r:8 r:16 g4:16 a4:16 b4:16 c5:16 a4:16 b4:16 g4:16 | f#4:8 r:q r:8 r:16 a4:16 b4:16 c5:16 d5:16 b4:16 c5:16 a4:16
      | b4:8 r:q r:8 r:16 d5:16 c5:16 b4:16 a4:16 c5:16 b4:16 d5:16 | c5:8 r:q r:8 r:16 e5:16 d5:16 c5:16 b4:16 d5:16 c#5:16 e5:16
      | d5:8 c#5:8 d5:8 e5:8 f5:8 a4:8 b4:8 c#5:8 | d5:8 f#4:8 g#4:8 a4:8 b4:8 c5:8 d5:q:~
      | d5:16 e4:16 f#4:16 g#4:16 a4:16 f#4:16 g#4:16 e4:16 e5:16 d5:16 c5:16 e5:16 d5:16 c5:16 b4:16 d5:16 | c5:16 a5:16 g#5:16 b5:16 a5:16 e5:16 f5:16 d5:16 g#4:16 f5:16 e5:16 d5:16 c5:8 b4:16 a4:16
      | a4:16 a5:16 g5:16 f5:16 e5:16 g5:16 f5:16 a5:16 g5:h:~ | g5:16 e5:16 f5:16 g5:16 a5:16 f5:16 g5:16 e5:16 f5:h:~
      | f5:16 g5:16 f5:16 e5:16 d5:16 f5:16 e5:16 g5:16 f5:h:~ | f5:16 d5:16 e5:16 f5:16 g5:16 e5:16 f5:16 d5:16 e5:h:~
      | e5:16 c5:16 d5:16 e5:16 f5:16 d5:16 e5:16 c5:16 d5:16 e5:16 f5:16 g5:16 a5:16 f5:16 g5:16 e5:16 | f5:16 g5:16 a5:16 b5:16 c6:16 a5:16 b5:16 g5:16 c6:8 g5:8 e5:8 d5:16 c5:16
      | c5:16 bb4:16 a4:16 g4:16 f4:16 a4:16 g4:16 bb4:16 a4:16 b4:16 c5:16 e4:16 d4:16 c5:16 f4:16 b4:16 | e4+g4+c5:w |`,
    left: `
      | r:h r:16 c3:16 d3:16 e3:16 f3:16 d3:16 e3:16 c3:16 | g3:8 g2:8 r:q r:16 g3:16 a3:16 b3:16 c4:16 a3:16 b3:16 g3:16
      | c4:8 b3:8 c4:8 d4:8 e4:8 g3:8 a3:8 b3:8 | c4:8 e3:8 f#3:8 g3:8 a3:8 b3:8 c4:q:~
      | c4:16 d3:16 e3:16 f#3:16 g3:16 e3:16 f#3:16 d3:16 g3:8 b2:8 c3:8 d3:8 | e3:8 f#3:8 g3:8 e3:8 b2:8d c3:16 d3:8 d2:8
      | r:16 g2:16 a2:16 b2:16 c3:16 a2:16 b2:16 g2:16 d3:8 g3:8 f#3:8 g3:8 | a3:16 d3:16 e3:16 f#3:16 g3:16 e3:16 f#3:16 d3:16 a3:8 d4:8 c4:8 d4:8
      | g3:16 g4:16 f4:16 e4:16 d4:16 f4:16 e4:16 g4:16 f4:8 e4:8 f4:8 d4:8 | e4:16 a4:16 g4:16 f4:16 e4:16 g4:16 f4:16 a4:16 g4:8 f4:8 g4:8 e4:8
      | f4:16 bb4:16 a4:16 g4:16 f4:16 a4:16 g4:16 bb4:16 a4:16 g4:16 f4:16 e4:16 d4:16 f4:16 e4:16 g4:16 | f4:16 e4:16 d4:16 c4:16 b3:16 d4:16 c4:16 e4:16 d4:16 c4:16 b3:16 a3:16 g#3:16 b3:16 a3:16 c4:16
      | b3:8 e3:8 d4:8d e4:16 c4:16 b3:16 a3:16 g3:16 f#3:16 a3:16 g#3:16 b3:16 | a3:16 c4:16 b3:16 d4:16 c4:16 e4:16 d4:16 f4:16 e4:8 a3:8 e4:8 e3:8
      | a3:8 a2:8 r:q r:16 e4:16 d4:16 c4:16 b3:16 d4:16 c#4:16 e4:16 | d4:h:~ d4:16 a3:16 b3:16 c4:16 d4:16 b3:16 c4:16 a3:16
      | b3:h:~ b3:16 d4:16 c4:16 b3:16 a3:16 c4:16 b3:16 d4:16 | c4:h:~ c4:16 g3:16 a3:16 bb3:16 c4:16 a3:16 bb3:16 g3:16
      | a3:8 bb3:8 a3:8 g3:8 f3:8 d4:8 c4:8 bb3:8 | a3:8 f4:8 e4:8 d4:8 e4:16 d3:16 e3:16 f3:16 g3:16 e3:16 f3:16 d3:16
      | e3:8 c3:8 d3:8 e3:8 f3:16 d3:16 e3:16 f3:16 g3:8 g2:8 | c2+c3:w |`,
  },
  {
    id: 'sonata-49-2-1',
    title: 'Sonata en Sol, Op. 49 n.º 2 · I',
    source: 'L. van Beethoven, Sonata en Sol mayor, Op. 49 n.º 2, 1.er movimiento (publicada en 1805). Edición Breitkopf & Härtel (Mutopia Project, LVB_Sonate_49no2_1, dominio público), comprobada con su MIDI. Sin repetir la exposición. Se omiten los trinos y el grupeto (se toca la nota principal); las apoyaturas se escriben como notas de adorno. Donde la izquierda tiene dos voces (compases 42, 66, 100 y 101) se escriben en una.',
    clef: 'treble',
    time: 'C|',
    meter: 4,
    key: 'G',
    expression: 'Allegro, ma non troppo',
    leftTreble: [6, 7, 8, 9, 10, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 44, 45, 46, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 72, 73, 74, 75, 96, 97, 98, 99, 100, 101, 102, 103, 111, 112, 113],
    score: `
      | b3+d4+g4:h d4:8t g4:8t b4:8t d5:8t c5:8t a4:8t | g4:q g4:q f#4:q g4:q
      | a4:qd a4:8 b4:qd b4:8 | d5:q c5:q b4:q r:q
      | b4+d5+g5:h d5:8t g5:8t b5:8t d6:8t c6:8t a5:8t | g5:q g5:q f#5:q g5:q
      | a5:qd a5:8 b5:qd b5:8 | d6:q c6:q b5:8 c6:8 c#6:8 d6:8
      | d#6:8 e6:8 r:8 e6:8 d6:8 c6:8 b5:8 a5:8 | c#6:8 d6:8 r:8 d6:8 c6:8 b5:8 a5:8 g5:8
      | f#5:8 e5:8 d5:8 c5:8 b4:8 a4:8 g4:8 f#4:8 | g4:qd a4:8 b4:8 c5:8 c#5:8 d5:8
      | d#5:8 e5:8 r:8 e5:8 d5:8 c5:8 b4:8 a4:8 | d#5:8 e5:8 r:8 e5:8 e5:8 c#5:8 a4:8 g4:8
      | f#4:q:f a5:8t f#5:8t d5:8t c5:q a5:8t f#5:8t c5:8t | b4:q g5:8t d5:8t b4:8t g4:q d5:8t b4:8t g4:8t
      | f#4:q a5:8t f#5:8t d5:8t c5:q a5:8t f#5:8t c5:8t | b4:q g5:8t d5:8t b4:8t g4:q d5:8t b4:8t g4:8t
      | d4:q d5:8t b4:8t g4:8t d4:q d5:8t b4:8t g4:8t | d4:q r:q r:8 a4:8 a4:8 a4:8
      | d5:q c#5:q d5:q e5:q | g5:8 f#5:8 e5:q r:8 a4:8 a4:8 a4:8
      | e5:q d5:q c#5+e5:q d5+f#5:q | e5+a5:8 g5:8 d5+f#5:q r:8 a5:8 g5:8 f#5:8
      | f#5:8 e5:8 e5:8 e5:8 d5:8 a5:8 g5:8 f#5:8 | f#5:8 e5:8 e5:8 e5:8 d5:8 a5:8 g5:8 f#5:8
      | f#5:8 e5:8 r:8 e5:8 e5:8 d5:8 r:8 d5:8 | d5:8 c#5:8 b4:8 a4:8 g#4:8 a4:8 b4:8 c#5:8
      | d5:q c#5:q d5:q e5:q | d5+g5:8 f#5:8 c#5+e5:q r:8 a4:8 a4:8 a4:8
      | e5:q d5:q c#5+e5:q d5+f#5:q | e5+a5:8 g5:8 d5+f#5:q r:8 a5:8 g5:8 f#5:8
      | f#5:8 e5:8 e5:8 e5:8 d5:8 a5:8 g5:8 f#5:8 | f#5:8 e5:8 e5:8 e5:8 d5:8 a5:8 g5:8 f#5:8
      | f#5:8 e5:8 g5:8 e5:8 e5:8 d5:8 d5:8 c#5:8 | d5:16:grace a5:8t g5:8t f#5:8t e5:8t d5:8t c#5:8t b4:8t a4:8t g4:8t f#4:8t e4:8t d4:8t
      | c#4:q c#4:q c#4:q c#4:q | d4:8t e4:8t f#4:8t g4:8t a4:8t b4:8t c#5:8t d5:8t e5:8t f#5:8t g5:8t a5:8t
      | g5:q g5:q g5:q g5:q | f#5:16:grace a5:8t g5:8t f#5:8t e5:8t d5:8t c#5:8t b4:8t a4:8t g4:8t f#4:8t e4:8t d4:8t
      | c4:q c4:q c4:q c4:q | b3:8t e4:8t g4:8t b4:8t g4:8t e4:8t d4:q f#4:16:grace e4:q
      | d4:8t e4:8t f#4:8t g4:8t a4:8t b4:8t c#5:8t d5:8t e5:8t f#5:8t g5:8t a5:8t | g5+b5:w
      | f#5+a5:q e5+g5:q d5+f#5:q c#5+e5:q | a5:8t g5:8t f#5:8t e5:8t d5:8t c#5:8t b4:8t a4:8t g4:8t f#4:8t e4:8t d4:8t
      | g4+b4:w | f#4+a4:q e4+g4:q d4+f#4:q c#4+e4:q
      | d4:q a5:8t f#5:8t d5:8t c#5:q g5:8t e5:8t c#5:8t | d5:q a4:8t f#4:8t d4:8t c#4:q g4:8t e4:8t c#4:8t
      | d4:q g4:8t e4:8t c#4:8t d4:q g4:8t e4:8t c#4:8t | d4:q f#3+a3+d4:q f#3+a3+d4:q r:q
      | f4+a4+d5:h:~:f d5:8t f5:8t e5:8t d5:8t c5:8t b4:8t | a4:q g#4:q a4:q b4:q
      | c5:q d5:q e5:q d5:q | c5:16:grace e5:16:grace a5:h:~ a5:8t c6:8t b5:8t a5:8t g5:8t f#5:8t
      | e5:q d#5:q e5:q f#5:q | g5:qd f#5:16 g5:16 a5:8 g5:8 f#5:8 e5:8
      | d#5:q r:8 g5+b5:8 f#5+a5:q r:8 d#5+f#5:8 | e5+g5:q r:8 e5+g5:8 d#5+f#5:q e5+g5:q
      | d#5+f#5:q r:8 g5+b5:8 f#5+a5:q r:8 d#5+f#5:8 | e5+g5:q r:8 e5+g5:8 d#5+f#5:q e5+g5:q
      | d#5+f#5:q r:h r:q | e5+g5:q r:h r:q
      | c6:8 b5:8 c6:8 b5:8 c6:8 b5:8 a5:8 g5:8 | f#5:8 e5:8 d5:8 c5:8 b4:8 a4:8 g4:8 f#4:8
      | b3+d4+g4:h d4:8t g4:8t b4:8t d5:8t c5:8t a4:8t | g4:q g4:q f#4:q g4:q
      | a4:qd a4:8 b4:qd b4:8 | d5:q c5:q b4:q r:q
      | b4+d5+g5:h d5:8t g5:8t b5:8t d6:8t c6:8t a5:8t | g5:q g5:q f#5:q g5:q
      | a5:q r:8 a5:8 b5:q r:8 b5:8 | c6:8 g5:8 a5:8 f5:8 e5:8 g5:8 f5:8 d5:8
      | c5:16:grace g5:8t f5:8t e5:8t d5:8t c5:8t b4:8t a4:8t g4:8t f4:8t e4:8t d4:8t c4:8t | b3:q b3:q b3:q b3:q
      | c4:8t d4:8t e4:8t f4:8t g4:8t a4:8t b4:8t c5:8t d5:8t e5:8t f5:8t g5:8t | f5:q f5:q f5:q f5:q
      | e5:8t d5:8t c5:8t b4:8t a4:8t g4:8t f4:8t e4:8t d4:8t c4:8t b3:8t a3:8t | g#3:q g#3:q g#3:q g#3:q
      | a3:q a4:h g4:q | f#4:q a5:8t f#5:8t d5:8t c5:q a5:8t f#5:8t c5:8t
      | b4:q g5:8t d5:8t b4:8t g4:q d5:8t b4:8t g4:8t | f#4:q a5:8t f#5:8t d5:8t c5:q a5:8t f#5:8t c5:8t
      | b4:q g5:8t d5:8t b4:8t g4:q d5:8t b4:8t g4:8t | d4:q d5:8t b4:8t g4:8t d4:q d5:8t b4:8t g4:8t
      | d4:q r:q r:8 d4:8 d4:8 d4:8 | g4:q f#4:q g4:q a4:q
      | c5:8 b4:8 a4:q r:8 d4:8 d4:8 d4:8 | a4:q g4:q f#4+a4:q g4+b4:q
      | a4+d5:8 c5:8 g4+b4:q r:8 d5:8 c5:8 b4:8 | b4:8 a4:8 a4:8 a4:8 g4:8 d5:8 c5:8 b4:8
      | b4:8 a4:8 a4:8 a4:8 g4:8 d5:8 c5:8 b4:8 | b4:8 a4:8 r:8 a4:8 a4:8 g4:8 r:8 g4:8
      | f#4:8 g4:8 a4:8 b4:8 c5:8 d5:8 e5:8 f#5:8 | g5:q f#5:q g5:q a5:q
      | c6:8 b5:8 a5:q r:8 d5:8 d5:8 d5:8 | a5:q g5:q f#5+a5:q g5+b5:q
      | a5+d6:8 c6:8 g5+b5:q r:8 d6:8 c6:8 b5:8 | b5:8 a5:8 a5:8 a5:8 g5:8 d6:8 c6:8 b5:8
      | b5:8 a5:8 a5:8 a5:8 g5:8 d6:8 c6:8 b5:8 | b5:8 a5:8 c6:8 a5:8 a5:8 g5:8 g5:8 f#5:8
      | g5:16:grace d6:8t c6:8t b5:8t a5:8t g5:8t f#5:8t e5:8t d5:8t c5:8t b4:8t a4:8t g4:8t | f#4:q f#4:q f#4:q f#4:q
      | g4:8t a4:8t b4:8t c5:8t d5:8t e5:8t f#5:8t g5:8t a5:8t b5:8t c6:8t d6:8t | c6:q c6:q c6:q c6:q
      | b5:16:grace d6:8t c6:8t b5:8t a5:8t g5:8t f#5:8t e5:8t d5:8t c5:8t b4:8t a4:8t g4:8t | f4:q f4:q f4:q f4:q
      | e4:8t a4:8t c5:8t e5:8t c5:8t a4:8t g4:q a4:q | g4:8t a4:8t b4:8t c5:8t d5:8t e5:8t f#5:8t g5:8t a5:8t b5:8t c6:8t d6:8t
      | c6+e6:w | b5+d6:q a5+c6:q g5+b5:q f#5+a5:q
      | d6:8t c6:8t b5:8t a5:8t g5:8t f#5:8t e5:8t d5:8t c5:8t b4:8t a4:8t g4:8t | c5+e5:w
      | b4+d5:q a4+c5:q g4+b4:q f#4+a4:q | g4:q d6:8t b5:8t g5:8t f#5:q c6:8t a5:8t f#5:8t
      | g5:q d5:8t b4:8t g4:8t f#4:q c5:8t a4:8t f#4:8t | g4:q d6:8t b5:8t g5:8t f#5:q c6:8t a5:8t f#5:8t
      | g5:q d5:8t b4:8t g4:8t f#4:q c5:8t a4:8t f#4:8t | g4:q c5:8t a4:8t f#4:8t g4:q c5:8t a4:8t f#4:8t
      | g4:q r:q a4+c5+d5+f#5:q r:q | b4+d5+g5:q r:h r:q |`,
    left: `
      | g2+g3:h r:h | r:q b3:q a3:q g3:q
      | f#3:q d3:q g3:q f3:q | e3:q f#3:q g3:8 g3:8 b3:8 d4:8
      | g3+g4:h r:h | r:q b4:8:p d5:8 a4:8 d5:8 g4:8 d5:8
      | f#4:8 d5:8 d4:8 d5:8 g4:8 d5:8 f4:8 d5:8 | e4:8 g4:8 f#4:8 a4:8 g4:q r:q
      | r:q c4+e4+a4:q r:h | r:q b3+d4+g4:q r:h
      | c4:q r:q d4:q r:q | g3:q r:h r:q
      | r:q c3+e3+a3:q r:h | r:q c#3+e3+a3:q r:h
      | d3:8t f#3:8t a3:8t d3:8t f#3:8t a3:8t d3:8t f#3:8t a3:8t d3:8t f#3:8t a3:8t | d3:8t g3:8t b3:8t d3:8t g3:8t b3:8t d3:8t g3:8t b3:8t d3:8t g3:8t b3:8t
      | d3:8t f#3:8t a3:8t d3:8t f#3:8t a3:8t d3:8t f#3:8t a3:8t d3:8t f#3:8t a3:8t | d3:8t g3:8t b3:8t d3:8t g3:8t b3:8t d3:8t g3:8t b3:8t d3:8t g3:8t b3:8t
      | d3:8t f#3:8t a3:8t d3:8t g3:8t b3:8t d3:8t f#3:8t a3:8t d3:8t g3:8t b3:8t | d3+f#3:q r:h r:q
      | f#4:8 a4:8 g4:8 a4:8 f#4:8 a4:8 c#4:8 a4:8 | d4:8 a4:8 c#4:8 a4:8 a3:q r:q
      | g4:8 a4:8 f#4:8 a4:8 e4:8 a4:8 d4:8 a4:8 | c#4:8 a4:8 d4:8 a4:8 d4:q r:q
      | g4+b4:h f#4+a4:q r:q | g4+b4:h f#4+a4:q r:q
      | r:q g4:q r:q g#4:q | a4:q a3:q r:h
      | f#4:8 a4:8 g4:8 a4:8 f#4:8 a4:8 c#4:8 a4:8 | d4:8 a4:8 a3:8 a4:8 a3:q r:q
      | g4:8 a4:8 f#4:8 a4:8 e4:8 a4:8 d4:8 a4:8 | c#4:8 a4:8 d4:8 a4:8 d4:q r:q
      | g4+b4:h f#4+a4:q r:q | g4+b4:h f#4+a4:q r:q
      | r:q g3:q a3:q a2:q | d3:q r:h r:q
      | e3:8t g3:8t a3:8t e3:8t g3:8t a3:8t e3:8t g3:8t a3:8t e3:8t g3:8t a3:8t | d3+f#3:q r:h r:q
      | c#3:8t e3:8t a3:8t c#3:8t e3:8t a3:8t c#3:8t e3:8t a3:8t c#3:8t e3:8t a3:8t | d3:q r:h r:q
      | d3:8t f#3:8t a3:8t d3:8t f#3:8t a3:8t d3:8t f#3:8t a3:8t d3:8t f#3:8t a3:8t | g2:q g3:q a2+f#3:q a2+g3:q
      | d3+f#3:q r:h r:q | r:8t g3:8t a3:8t b3:8t c#4:8t d4:8t e4:8t f#4:8t g4:8t a4:8t b4:8t c#5:8t
      | d5:q g4:q a4:q a3:q | r:w
      | r:8t g2:8t a2:8t b2:8t c#3:8t d3:8t e3:8t f#3:8t g3:8t a3:8t b3:8t c#4:8t | d4:q g3:q a3:q a2:q
      | d3:8t f#3:8t a3:8t d3:8t f#3:8t a3:8t d3:8t g3:8t a3:8t d3:8t g3:8t a3:8t | d3:8t f#3:8t a3:8t d3:8t f#3:8t a3:8t d3:8t g3:8t a3:8t d3:8t g3:8t a3:8t
      | d3:8t f#3:8t a3:8t d3:8t g3:8t a3:8t d3:8t f#3:8t a3:8t d3:8t g3:8t a3:8t | d3+f#3:q d2+d3:q d2+d3:q r:q
      | d3+d4:h r:h | r:8 e4:8 d4:8 e4:8 c4:8 e4:8 g#3:8 e4:8
      | a3:8 e4:8 b3:8 e4:8 c4:8 e4:8 b3:8 e4:8 | a3:8t c4:8t e4:8t a4:8t e4:8t c4:8t a3:q r:q
      | r:8 b4:8 a4:8 b4:8 g4:8 b4:8 d#4:8 b4:8 | e4:8 b4:8 e4:8 b4:8 c4:8 a#4:8 c4:8 a#4:8
      | b3:8 b4:8 b4:8 b4:8 b4:8 b4:8 b4:8 b4:8 | b4:8 b4:8 b4:8 b4:8 b4:8 b4:8 b4:8 b4:8
      | b3:8 b4:8 b4:8 b4:8 b4:8 b4:8 b4:8 b4:8 | b4:8 b4:8 b4:8 b4:8 b4:8 b4:8 b4:8 b4:8
      | b4:8 a#4:8 b4:8 a#4:8 b4:8 a4:8 g4:8 f#4:8 | e4:8 d#4:8 e4:8 d#4:8 e4:8 d4:8 c4:8 b3:8
      | a3:8 g#3:8 a3:8 g#3:8 a3:8 g3:8 f#3:8 e3:8 | d3:h c4:h
      | g2+g3:h r:h | r:q b3:q a3:q g3:q
      | f#3:q d3:q g3:q f3:q | e3:q f#3:q g3:8 g3:8 b3:8 d4:8
      | g3+g4:h r:h | r:8 d5:8 b4:8 d5:8 a4:8 d5:8 g4:8 d5:8
      | f#4:8 d5:8 d4:8 d5:8 g4:8 d5:8 f4:8 d5:8 | e4:q f4:q g4:q g3:q
      | c4:q r:h r:q | d3:8t f3:8t g3:8t d3:8t f3:8t g3:8t d3:8t f3:8t g3:8t d3:8t f3:8t g3:8t
      | c3:q r:h r:q | b2:8t d3:8t g3:8t b2:8t d3:8t g3:8t b2:8t d3:8t g3:8t b2:8t d3:8t g3:8t
      | c3:q r:h r:q | b2:8t d3:8t e3:8t b2:8t d3:8t e3:8t b2:8t d3:8t e3:8t b2:8t d3:8t e3:8t
      | c3:8t e3:8t a3:8t c3:8t e3:8t a3:8t c#3:8t e3:8t a3:8t c#3:8t e3:8t a3:8t | d3:8t f#3:8t a3:8t d3:8t f#3:8t a3:8t d3:8t f#3:8t a3:8t d3:8t f#3:8t a3:8t
      | d3:8t g3:8t b3:8t d3:8t g3:8t b3:8t d3:8t g3:8t b3:8t d3:8t g3:8t b3:8t | d3:8t f#3:8t a3:8t d3:8t f#3:8t a3:8t d3:8t f#3:8t a3:8t d3:8t f#3:8t a3:8t
      | d3:8t g3:8t b3:8t d3:8t g3:8t b3:8t d3:8t g3:8t b3:8t d3:8t g3:8t b3:8t | d3:8t f#3:8t a3:8t d3:8t g3:8t b3:8t d3:8t f#3:8t a3:8t d3:8t g3:8t b3:8t
      | d3:q r:h r:q | b3:8 d4:8 c4:8 d4:8 b3:8 d4:8 f#3:8 d4:8
      | g3:8 d4:8 f#3:8 d4:8 d3:q r:q | c4:8 d4:8 b3:8 d4:8 a3:8 d4:8 g3:8 d4:8
      | f#3:8 d4:8 g3:8 d4:8 g3:q r:q | c4+e4:h b3+d4:q r:q
      | c4+e4:h b3+d4:q r:q | r:q c4+e4:q r:q c#4+e4:q
      | d4:q r:h r:q | b4:8 d5:8 c5:8 d5:8 b4:8 d5:8 f#4:8 d5:8
      | g4:8 d5:8 f#4:8 d5:8 d4:q r:q | c5:8 d5:8 b4:8 d5:8 a4:8 d5:8 g4:8 d5:8
      | f#4:8 d5:8 g4:8 d5:8 g4:8 r:q r:8 | c5+e5:q f#5:q b4+d5:q r:q
      | c5+e5:q f#5:q b4+d5:q r:q | r:q c5:q d5:q d4:q
      | g4:q r:h r:q | a3:8t c4:8t d4:8t a3:8t c4:8t d4:8t a3:8t c4:8t d4:8t a3:8t c4:8t d4:8t
      | g3+b3:q r:h r:q | f#3:8t a3:8t d4:8t f#3:8t a3:8t d4:8t f#3:8t a3:8t d4:8t f#3:8t a3:8t d4:8t
      | g3+b3:q r:h r:q | b2:8t d3:8t g3:8t b2:8t d3:8t g3:8t b2:8t d3:8t g#3:8t b2:8t d3:8t g#3:8t
      | c3:8t e3:8t a3:8t c3:8t e3:8t a3:8t d3:8t g3:8t b3:8t d3:8t f#3:8t c4:8t | g3:q r:h r:q
      | r:8t c4:8t d4:8t e4:8t f#4:8t g4:8t a4:8t b4:8t c5:8t d5:8t e5:8t f#5:8t | g5:q c5:q d5:q d4:q
      | r:w | r:8t c3:8t:f d3:8t e3:8t f#3:8t g3:8t a3:8t b3:8t c4:8t d4:8t e4:8t f#4:8t
      | g4:q c4:q d4:q d3:q | g2:8t b2:8t d3:8t g2:8t b2:8t d3:8t g2:8t c3:8t d3:8t g2:8t c3:8t d3:8t
      | g2:8t b2:8t d3:8t g2:8t b2:8t d3:8t g2:8t c3:8t d3:8t g2:8t c3:8t d3:8t | g2:8t b2:8t d3:8t g2:8t b2:8t d3:8t g2:8t c3:8t d3:8t g2:8t c3:8t d3:8t
      | g2:8t b2:8t d3:8t g2:8t b2:8t d3:8t g2:8t c3:8t d3:8t g2:8t c3:8t d3:8t | g2:8t b2:8t d3:8t g2:8t c3:8t d3:8t g2:8t b2:8t d3:8t g2:8t c3:8t d3:8t
      | g2:q r:q d2+d3:q r:q | g1+g2:q r:h r:q |`,
  },
  {
    id: 'sonata-49-2-2',
    title: 'Sonata en Sol, Op. 49 n.º 2 · II',
    source: 'L. van Beethoven, Sonata en Sol mayor, Op. 49 n.º 2, 2.º movimiento, Tempo di Menuetto (publicada en 1805). Edición Breitkopf & Härtel (Mutopia Project, LVB_Sonate_49no2_2, dominio público), comprobada con su MIDI. El compás 1 es aquí la anacrusa: la numeración va uno por delante de la edición. La apoyatura se escribe como nota de adorno. La parte central (compases 69–86) está en Do mayor: la edición cambia la armadura; aquí se mantiene la de Sol y los Fa llevan becuadro. Donde la izquierda tiene dos voces (compases 13, 60, 76 y 100) se escriben en una.',
    clef: 'treble',
    time: '3/4',
    meter: 3,
    key: 'G',
    expression: 'Tempo di Menuetto',
    leftTreble: [10, 11, 25, 26, 27, 39, 40, 41, 42, 43, 44, 45, 46, 47, 57, 58, 97, 98, 117, 118, 119],
    score: `
      | s:h g4:8d f#4:16 | f#4:h f#4:8d g4:16
      | g4:h g4:8d b4:16 | d5:qd e5:8 d5:8 c5:8
      | b4:q g4:8 r:8 g4:8d f#4:16 | f#4:h f#4:8d g4:16
      | g4:h g4:8d b4:16 | d5:qd c#5:8 c5:8 a4:8
      | g4:q r:q b4:8d b4:16 | b4:q c5:8 r:8 c5:8d c5:16
      | c5:q b4:8 r:8 b4:8d b4:16 | b4:8 a4:8 g#4:8 a4:8 d#5:8 e5:8
      | g4:q f#4:8 r:8 g5:8d f#5:16 | f#5:h f#5:8d g5:16
      | g5:h g5:8d b5:16 | d6:qd e6:8 d6:8 c6:8
      | b5:q g5:8 r:8 g5:8d f#5:16 | f#5:h f#5:8d g5:16
      | g5:h g5:8d b5:16 | d6:q d6:16 c#6:16 d6:16 c#6:16 d6:16 c6:16 b5:16 a5:16
      | g5:q r:q b4+d5:q | e5+g5:q r:q d5+f#5:q
      | c5+e5:q r:q b4+d5:q | c5+d5:q c5+d5:q c5+d5:q
      | b4+d5:q r:h | r:16 d5:16 e5:16 f#5:16 g5:16 a5:16 b5:16 c#6:16 d6:8 d6:8
      | r:16 d5:16 e5:16 f#5:16 g5:16 a5:16 b5:16 c#6:16 d6:8 d6:8 | b5:8 a5:8 g5:8 f#5:8 e5:8 d5:8
      | c#5:16:grace a5:qd:f b5:16 a5:16 g5:8 a5:16 g5:16 | f#5:8 g5:16 f#5:16 e5:8 f#5:16 e5:16 d5:8 e5:16 d5:16
      | c#5:q r:8 c#5:8 d5:16 c#5:16 b4:16 c#5:16 | d5:q r:8 d5:8 e5:16 d5:16 c#5:16 d5:16
      | a5:qd b5:16 a5:16 g5:8 a5:16 g5:16 | f#5:8 g5:16 f#5:16 e5:8 f#5:16 e5:16 d5:8 e5:16 d5:16
      | c#5:q r:8 c#5:8 e5:16 d5:16 c#5:16 d5:16 | e5:8d g5:16 d5:q c#5:q
      | d5:8 e5:16 f#5:16 g5:16 a5:16 b5:16 c#6:16 d6:8 d6:8 | d6:8 a5:8 a5:8 f#5:8 f#5:8 d5:8
      | d5:h e5:8d c#5:16 | d5:8 e5:16 f#5:16 g5:16 a5:16 b5:16 c#6:16 d6:8 d6:8
      | d6:8t a5:8t a5:8t a5:8t f#5:8t f#5:8t f#5:8t d5:8t d5:8t | d5:h e5:8d c#5:16
      | d5:8d d5:16 c#5:8d d5:16 c5:8d d5:16 | b4:8d d5:16 b4:8d d5:16 c#5:8d e5:16
      | d5:8d d5:16 c#5:8d d5:16 c5:8d d5:16 | b4:8d d5:16 b4:8d d5:16 c#5:8d e5:16
      | d5:8d d5:16 c#5:8d:pp d5:16 c5:8d d5:16 | b4:8d d5:16 a4:8d d5:16 g4:8d f#4:16
      | f#4:h f#4:8d g4:16 | g4:h g4:8d b4:16
      | d5:qd e5:8 d5:8 c5:8 | b4:q g4:8 r:8 g4:8d f#4:16
      | f#4:h f#4:8d g4:16 | g4:h g4:8d b4:16
      | d5:qd c#5:8 c5:8 a4:8 | g4:q r:q b4:8d b4:16
      | b4:q c5:8 r:8 c5:8d c5:16 | c5:q b4:8 r:8 b4:8d b4:16
      | b4:8 a4:8 g#4:8 a4:8 d#5:8 e5:8 | g4:q f#4:8 r:8 g5:8d f#5:16
      | f#5:h f#5:8d g5:16 | g5:h g5:8d b5:16
      | d6:qd e6:8 d6:8 c6:8 | b5:q g5:8 r:8 g5:8d f#5:16
      | f#5:h f#5:8d g5:16 | g5:h g5:8d b5:16
      | d6:q d6:16 c#6:16 d6:16 c#6:16 d6:16 c6:16 b5:16 a5:16 | g5:q r:q c5:8d e5:16
      | e5+g5:qd g4+e5:8 a4+f5:8 f4+d5:8 | e4+c5:q e4+c5:8 g4:8 c5:8 e5:8
      | e5+g5:qd g4+e5:8 a4+f5:8 f4+d5:8 | e4+c5:q r:8 c5:8 b4:8 c5:8
      | d5:8 b4:8 g4:8 d5:8 c5:8 d5:8 | e5:8 c5:8 g4:8 e5:8 d5:8 e5:8
      | f5:8 g5:8 a5:8 e5:8 f5:8 d5:8 | c5:q b4:8 g4:8 c5:8 e5:8
      | e5+g5:qd g4+e5:8 a4+f5:8 f4+d5:8 | e4+c5:q e4+c5:8 g4:8 c5:8 e5:8
      | e5+g5:qd g4+e5:8 a4+f5:8 f4+d5:8 | e4+c5:q r:8 c5:8 b4:8 c5:8
      | d5:8 b4:8 g4:8 d5:8 c5:8 d5:8 | e5:8 c5:8 g4:8 e5:8 d5:8 e5:8
      | f#5:8 c5:8 a4:8 f#5:8 e5:8 f#5:8 | g5:8 d5:8 b4:8 g5:8 a5:8 b5:8
      | c6:8 b5:8 a5:8 g5:8 f#5:8 e5:8 | d5:8 c5:8 b4:8 a4:8 g4:8 f#4:8
      | e4:8 d4:8 r:h | r:h g4:8d f#4:16
      | f#4:h f#4:8d g4:16 | g4:h g4:8d b4:16
      | d5:qd e5:8 d5:8 c5:8 | b4:q g4:8 r:8 g4:8d f#4:16
      | f#4:h f#4:8d g4:16 | g4:h g4:8d b4:16
      | d5:qd c#5:8 c5:8 a4:8 | g4:q r:q b4:8d b4:16
      | b4:q c5:8 r:8 c5:8d c5:16 | c5:q b4:8 r:8 b4:8d b4:16
      | b4:8 a4:8 g#4:8 a4:8 d#5:8 e5:8 | g4:q f#4:8 r:8 g5:8d f#5:16
      | f#5:h f#5:8d g5:16 | g5:h g5:8d b5:16
      | d6:qd e6:8 d6:8 c6:8 | b5:q g5:8 r:8 g5:8d f#5:16
      | f#5:h f#5:8d g5:16 | g5:h g5:8d b5:16
      | d6:q d6:16 c#6:16 d6:16 c#6:16 d6:16 c6:16 b5:16 a5:16 | g5:q r:q g5:8d:p f5:16
      | f5:q r:q f5:8d e5:16 | e5:q r:q e5:8d d5:16
      | d5:q r:q d5:8d c5:16 | c5:q r:q c5:8d a4:16
      | g4:8:< f#4:8:! d5:qd:> g4:8:! | g4:8:< f#4:8:! d5:qd:> b4:8:!
      | r:8 a4:16 c5:16 r:8 g4:16 b4:16 r:8 f#4:16 a4:16 | r:16 g4:16 a4:16 b4:16 c5:16 d5:16 e5:16 f#5:16 g5:16 a5:16 b5:16 g5:16
      | f#5:8 d6:q d6:8 c6:16 b5:16 a5:16 g5:16 | f#5:16 d6:16 c#6:16 d6:16 c#6:16 d6:16 c#6:16 d6:16 c6:16 b5:16 a5:16 g5:16
      | d#6:16 e6:16 d#6:16 e6:16 g5:q b5:16 a5:16 g5:16 a5:16 | g5:q r:q c4+f#4:q
      | b3+g4:q r:h |`,
    left: `
      | s:h g3+b3:8 d4:8 | a3+c4:8 d4:8 d3:8 d4:8 a3+c4:8 d4:8
      | g3+b3:8 d4:8 d3:8 d4:8 g3+b3:8 d4:8 | f#3+a3:8 d4:8 d3:8 d4:8 f#3+a3:8 d4:8
      | g3+b3:8 d4:8 d3:8 d4:8 g3+b3:8 d4:8 | a3+c4:8 d4:8 d3:8 d4:8 a3+c4:8 d4:8
      | g3+b3:8 d4:8 d3:8 d4:8 g3+b3:8 d4:8 | r:q d3+c4:q d3+c4:q
      | g3+b3:q g2:q r:q | d#4+f#4:q e4+g4:8 r:q r:8
      | e4+g4:q d4+f#4:8 r:q r:8 | r:q c4:q c4:q
      | d3+b3:q a3:8 r:q r:8 | a3+c4:8 d4:8 d3:8 d4:8 a3+c4:8 d4:8
      | g3+b3:8 d4:8 d3:8 d4:8 g3+b3:8 d4:8 | f#3+a3:8 d4:8 d3:8 d4:8 f#3+a3:8 d4:8
      | g3+b3:8 d4:8 d3:8 d4:8 g3+b3:8 d4:8 | a3+c4:8 d4:8 d3:8 d4:8 a3+c4:8 d4:8
      | g3+b3:8 d4:8 d3:8 d4:8 g3+b3:8 d4:8 | r:q d3+c4:q d3+c4:q
      | g3+b3:q g2:q r:q | r:16 g3:16 a3:16 b3:16 c4:16 d4:16 e4:16 f#4:16 g4:8 g4:8
      | r:16 g3:16 a3:16 b3:16 c4:16 d4:16 e4:16 f#4:16 g4:8 g4:8 | f#4:8 e4:8 f#4:8 d4:8 e4:8 f#4:8
      | g4:8 d4:8 e4:8 f#4:8 g4:8 a4:8 | g4+b4:q r:q f#4+a4:q
      | e4+g4:q r:q d4+f#4:q | r:q g3:q g#3:q
      | a3:16 c#4:16 e4:16 c#4:16 a3:16 c#4:16 e4:16 c#4:16 a3:16 c#4:16 e4:16 c#4:16 | a3:16 d4:16 f#4:16 d4:16 a3:16 d4:16 f#4:16 d4:16 a3:16 d4:16 f#4:16 d4:16
      | a3:16 e4:16 g4:16 e4:16 a3:16 e4:16 g4:16 e4:16 a3:16 e4:16 g4:16 e4:16 | a3:16 d4:16 f#4:16 d4:16 a3:16 d4:16 f#4:16 d4:16 a3:16 d4:16 f#4:16 d4:16
      | a3:16 c#4:16 e4:16 c#4:16 a3:16 c#4:16 e4:16 c#4:16 a3:16 c#4:16 e4:16 c#4:16 | a3:16 d4:16 f#4:16 d4:16 a3:16 d4:16 f#4:16 d4:16 a3:16 d4:16 f#4:16 d4:16
      | a3:16 e4:16 g4:16 e4:16 a#3:16 e4:16 g4:16 e4:16 b3:16 d4:16 f#4:16 d4:16 | g3:8 g4:8 a3+f#4:q a3+e4:q
      | d4+f#4:q r:h | r:h r:q
      | r:q a3+f#4:q a3+g4:q | d4+f#4:q r:h
      | r:h r:q | r:q a3+f#4:q a3+g4:q
      | d4+f#4:q r:q d4+f#4:q | d4+g4:q r:q d4+e4:q
      | d4+f#4:q r:q d4+f#4:q | d4+g4:q r:q d4+e4:q
      | d4+f#4:q r:h | r:h g3+b3:8 d4:8
      | a3+c4:8 d4:8 d3:8 d4:8 a3+c4:8 d4:8 | g3+b3:8 d4:8 d3:8 d4:8 g3+b3:8 d4:8
      | f#3+a3:8 d4:8 d3:8 d4:8 f#3+a3:8 d4:8 | g3+b3:8 d4:8 d3:8 d4:8 g3+b3:8 d4:8
      | a3+c4:8 d4:8 d3:8 d4:8 a3+c4:8 d4:8 | g3+b3:8 d4:8 d3:8 d4:8 g3+b3:8 d4:8
      | r:q d3+c4:q d3+c4:q | g3+b3:q g2:q r:q
      | d#4+f#4:q e4+g4:8 r:q r:8 | e4+g4:q d4+f#4:8 r:q r:8
      | r:q c4:q c4:q | d3+b3:q a3:8 r:q r:8
      | a3+c4:8 d4:8 d3:8 d4:8 a3+c4:8 d4:8 | g3+b3:8 d4:8 d3:8 d4:8 g3+b3:8 d4:8
      | f#3+a3:8 d4:8 d3:8 d4:8 f#3+a3:8 d4:8 | g3+b3:8 d4:8 d3:8 d4:8 g3+b3:8 d4:8
      | a3+c4:8 d4:8 d3:8 d4:8 a3+c4:8 d4:8 | g3+b3:8 d4:8 d3:8 d4:8 g3+b3:8 d4:8
      | r:q d3+c4:q d3+c4:q | g3+b3:q g2:q r:q
      | c3:8 c4:8 c3:8 c4:8 c3:8 c4:8 | c3:8 c4:8 c3:8 c4:8 c3:8 c4:8
      | c3:8 c4:8 c3:8 c4:8 c3:8 c4:8 | c3:8 c4:8 c3:8 r:q r:8
      | r:q g3+b3+d4:q r:q | r:q c4+e4:q r:q
      | r:q r:8 c#4:8 d4:8 f4:8 | g3+e4:q d4:8 r:q r:8
      | c3:8 c4:8 c3:8 c4:8 c3:8 c4:8 | c3:8 c4:8 c3:8 c4:8 c3:8 c4:8
      | c3:8 c4:8 c3:8 c4:8 c3:8 c4:8 | c3:8 c4:8 c3:8 r:q r:8
      | r:q g3+b3+d4:q r:q | r:q c4+e4:q r:q
      | r:q c4+d4:q r:q | r:q b3+d4:q r:q
      | r:q f#3+d4:q r:q | r:h r:q
      | r:q c#4:8:pp d4:8 c#4:8 d4:8 | c4:8 d4:8 c4:8 d4:8 g3+b3:8 d4:8
      | a3+c4:8 d4:8 d3:8 d4:8 a3+c4:8 d4:8 | g3+b3:8 d4:8 d3:8 d4:8 g3+b3:8 d4:8
      | f#3+a3:8 d4:8 d3:8 d4:8 f#3+a3:8 d4:8 | g3+b3:8 d4:8 d3:8 d4:8 g3+b3:8 d4:8
      | a3+c4:8 d4:8 d3:8 d4:8 a3+c4:8 d4:8 | g3+b3:8 d4:8 d3:8 d4:8 g3+b3:8 d4:8
      | r:q d3+c4:q d3+c4:q | g3+b3:q g2:q r:q
      | d#4+f#4:q e4+g4:8 r:q r:8 | e4+g4:q d4+f#4:8 r:q r:8
      | r:q c4:q c4:q | d3+b3:q a3:8 r:8 g3+b3:8 d4:8
      | a3+c4:8 d4:8 d3:8 d4:8 a3+c4:8 d4:8 | g3+b3:8 d4:8 d3:8 d4:8 g3+b3:8 d4:8
      | f#3+a3:8 d4:8 d3:8 d4:8 f#3+a3:8 d4:8 | g3+b3:8 d4:8 d3:8 d4:8 g3+b3:8 d4:8
      | a3+c4:8 d4:8 d3:8 d4:8 a3+c4:8 d4:8 | g3+b3:8 d4:8 d3:8 d4:8 g3+b3:8 d4:8
      | r:q d3+c4:q d3+c4:q | g3+b3:q g2:q r:q
      | b3:8 g4:8 d4:8 g4:8 b3:8 g4:8 | c4:8 e4:8 c4:8 e4:8 c4:8 e4:8
      | g#3:8 e4:8 b3:8 e4:8 g#3:8 e4:8 | a3:8 e4:8 c4:8 e4:8 c4:8 e4:8
      | a3+c4:8 d4:8 f#3+a3:8 d4:8 g3+b3:8 d4:8 | a3+c4:8 d4:8 f#3+a3:8 d4:8 g3+b3:8 d4:8
      | c3:q d3:q d3:q | g3:q r:q r:8 g4+b4:8
      | a4+c5:8 d5:8 f#4+a4:8 d5:8 g4+b4:8 d5:8 | a4+c5:8 d5:8 f#4+a4:8 d5:8 g4+b4:8 d5:8
      | c4:q d4+b4:q d4+c5:q | g4+b4:q r:q d3+a3:q
      | g2+g3:q r:h |`,
  },
  {
    id: 'cuna-brahms',
    title: 'Canción de cuna (Wiegenlied)',
    source: 'J. Brahms, Wiegenlied, Op. 49 n.º 4 (1868), para voz y piano; letra popular alemana (primera estrofa). Edición de la Indiana University (Mutopia Project, Wiegenlied, dominio público), comprobada con su MIDI: la voz y el piano por separado. El compás 1 es aquí la anacrusa.',
    clef: 'treble',
    time: '3/4',
    meter: 3,
    key: 'Eb',
    expression: 'Zart bewegt',
    score: `
      | s:h s:8 g4+bb4:8:~ | g4+bb4:8 eb4+g4:8 g4+bb4:qd g4+bb4:8:~
      | g4+bb4:8 eb4+g4:8 g4+bb4:qd g4+bb4:8:~ | g4+bb4:8 eb4+g4:q bb3:q g4+bb4:8:~
      | g4+bb4:8 eb4+g4:q bb3:q g4+bb4:8:~ | g4+bb4:8 eb5+g5:q eb5+g5:q eb5+g5:8:~
      | eb5+g5:8 d5+ab5:q ab4+d5:q g4+bb4:8:~ | g4+bb4:8 f4+ab4:q bb3+f4:q ab4+c5:8:~
      | ab4+c5:8 f4+ab4:q bb3+f4:q ab4+c5:8:~ | ab4+c5:8 f4+ab4:q ab4+d5:q ab4+f5:8:~
      | ab4+f5:8 g4+eb5:q g4+bb4:q eb4+db5+eb5:8:~ | eb4+db5+eb5:8 ab4+c5:8 c5+eb5:qd ab4+c5:8
      | g4+bb4:8 eb4+g4:8 g4+bb4:qd eb4+g4:8 | d4+f4:8 bb3+d4:8 d4+f4:8 ab3+c4:8 d4+f4:8 g3+bb3:8
      | eb4+g4:h r:8 eb4+db5+eb5:8:~ | eb4+db5+eb5:8 ab4+c5:8 c5+eb5:qd ab4+c5:8
      | g4+bb4:8 eb4+g4:8 g4+bb4:qd eb4+g4:8 | d4+f4:8 bb4:8 eb4+g4:8 c5:8 f4+ab4:8 d5:8
      | g4+bb4+eb5:h r:q |`,
    left: `
      | s:h s:8 r:8 | eb2:q g3:q bb2:q
      | eb2:q g3:q bb2:q | eb2:q g3:q bb2:q
      | eb2:q g3:q bb2:q | eb2:q bb3:q bb2:q
      | eb2:q f3:q bb2:q | eb2:q f3:q bb2:q
      | eb2:q f3:q bb2:q | eb2:q bb3:q bb2:q
      | eb2:q bb3:q eb3:q | eb2:q ab3:q ab2:q
      | eb2:q g3:q bb2:q | eb2:q f3:q bb2:q
      | eb2:q g3:q bb2:q | eb2:q ab3:q ab2:q
      | eb2:q g3:q bb2:q | eb2:q bb3:q bb2:q
      | eb2:q bb2+eb3+g3:q r:q |`,
    vocal: `
      | s:h s:8 r:8 | r:h r:q
      | r:h g4:8 g4:8 | bb4:qd g4:8 g4:q
      | bb4:q r:q g4:8 bb4:8 | eb5:q d5:qd c5:8
      | c5:q bb4:q f4:8 g4:8 | ab4:q f4:q f4:8 g4:8
      | ab4:q r:q f4:8 ab4:8 | d5:8 c5:8 bb4:q d5:q
      | eb5:q r:q eb4:8 eb4:8 | eb5:h c5:8 ab4:8
      | bb4:h g4:8 eb4:8 | ab4:q bb4:q c5:q
      | g4:8:acciac bb4:h eb4:8 eb4:8 | eb5:h c5:8 ab4:8
      | bb4:h g4:8 eb4:8 | ab4:q bb4:16:grace ab4:16:grace g4:q f4:q
      | eb4:h r:q |`,
    lyrics: `Gu- ten A- bend gut’ Nacht, mit _ Ro- sen be- dacht, _ mit _ Näg’- lein be- _ steckt, schlupf’ _ un- _ ter die Deck’: Mor- gen früh, wenn Gott will, wirst du wie- der ge- weckt, Mor- gen früh, wenn Gott will, wirst du wieder _ ge- weckt.`,
  },
  {
    id: 'heidenroslein',
    title: 'Heidenröslein',
    source: 'F. Schubert, Heidenröslein, D 257 (1815), para voz y piano; poema de J. W. von Goethe (primera estrofa). Edición Breitkopf & Härtel (Mutopia Project, SchubertF-D257-Heidenroeslein, dominio público), comprobada con su MIDI: la voz y el piano por separado. Donde la edición pone «cresc.», aquí hay un regulador; las dos voces de la izquierda en el compás 14 se escriben en una.',
    clef: 'treble',
    time: '2/4',
    meter: 2,
    key: 'G',
    expression: 'Lieblich',
    score: `
      | r:8 d4+g4+b4:8:pp r:8 d4+g4+b4:8 | r:8 e4+a4+c5:8 r:8 e4+a4+c5:8
      | r:8 d4+a4+c5:8 r:8 d4+f#4+a4:8 | r:8 d4+g4+d5:8 r:8 d4+g4+b4:8
      | r:8 d4+g4+b4:8 r:8 d4+g4+b4:8 | r:8 e4+a4+c#5:8 r:8 e4+a4+c#5:8
      | r:8 a4+d5:8 r:8 b4+e5:8 | r:8 g4+c#5:8 r:8 f#4+d5:8
      | r:8 a4+d5:8:< r:8 b4+e5:8 | r:8 g4+c#5:8 r:8 f#4+d5:8:!:fermata
      | r:8 f#4+a4:8:pp r:8 d4+f#4+a4:8 | r:8 d4+g4+d5:8 r:8 d4+g4+b4:8:fermata
      | r:8 e4+g4+c5:8 r:8 c4+g4+c5:8 | g4+b4:8 f#4+a4:8 g4:16:. b4:16 c5:16 d5:16
      | e5:8:. e5:16:grace g5:8:sf c5:8:. c5:16:grace e5:8:sf | g4:8:. f#4+a4:16d b4:32 g4:q |`,
    left: `
      | g3:8 r:8 g3:8 r:8 | g3:8 r:8 g3:8 r:8
      | f#3:8 r:8 c3:8 r:8 | b2:8 r:8 g2:8 r:8
      | g3:8 r:8 g3:8 r:8 | g3:8 r:8 g3:8 r:8
      | f#3:8 r:8 g3:8 r:8 | a3:8 r:8 b3:8 r:8
      | f#3:8 r:8 g3:8 r:8 | a3:8 r:8 d3:8 r:8:fermata
      | d3:8 r:8 c3:8 r:8 | b2:8 r:8 g2:q:fermata
      | c3:8 r:8 e3:8 r:8 | d3+d4:8 c4:8 g3+b3:16 g3:16 a3:16 b3:16
      | c4:8:. c4:16:grace e4:8 a3:8:. a3:16:grace c4:8 | d3+b3:8 d3+c4:8 g3+b3:q |`,
    vocal: `
      | b4:8 b4:8 b4:8 b4:8 | d5:16 c5:16 c5:16 b4:16 a4:q
      | a4:8 a4:8 b4:8 c5:8 | d5:q g5:8 r:8
      | b4:8 b4:8 b4:8 b4:8 | d5:16 c#5:16 c#5:16 b4:16 a4:q
      | d5:8 d5:8 e5:8d d5:16 | c#5:16 d5:16 e5:16 f#5:16 d5:q
      | d5:16 f#5:16 e5:16 d5:16 c#5:16 b4:16 a#4:16 b4:16 | g5:8d c#5:16 d5:q:fermata
      | a4:8 a4:8 b4:8 c5:8 | d5:8 e5:16 f#5:16 g5:q:fermata
      | e5:8 g5:8 c5:8 e5:8 | g4:8 b4:16 a4:16 g4:q
      | r:h | r:h |`,
    lyrics: `Sah ein Knab’ ein Rös- _ lein _ stehn, Rös- lein auf der Hei- den, War so jung und mor- _ gen- _ schön, Lief er schnell, es nah _ zu _ sehn, Sah’s _ mit _ vie- _ len _ Freu- _ den. Rös- lein, Rös- lein, Rös- lein _ rot, Rös- lein auf der Hei- _ _ den.`,
  },
  {
    id: 'cuna-simple',
    title: 'Canción de cuna, simplificada',
    source: 'La melodía de la voz del Wiegenlied de Brahms, Op. 49 n.º 4 (Mutopia Project, dominio público), desde su anacrusa, con el cifrado de la armonía de su parte de piano: Mi♭ (Eb), La♭ (Ab) y Si♭ con séptima (Bb7), sobre el Mi♭ que Brahms mantiene en el bajo.',
    clef: 'treble',
    time: '3/4',
    meter: 3,
    key: 'Eb',
    accompaniment: 'waltz',
    chords: '| | Eb | Eb | Eb | Bb7 | Bb7 | Bb7 | Bb7 | Eb | Ab | Eb | Bb7 | Eb | Ab | Eb | Bb7 | Eb |',
    score: `
      | s:h g4:8 g4:8 | bb4:qd g4:8 g4:q
      | bb4:q r:q g4:8 bb4:8 | eb5:q d5:qd c5:8
      | c5:q bb4:q f4:8 g4:8 | ab4:q f4:q f4:8 g4:8
      | ab4:q r:q f4:8 ab4:8 | d5:8 c5:8 bb4:q d5:q
      | eb5:q r:q eb4:8 eb4:8 | eb5:h c5:8 ab4:8
      | bb4:h g4:8 eb4:8 | ab4:q bb4:q c5:q
      | g4:8:acciac bb4:h eb4:8 eb4:8 | eb5:h c5:8 ab4:8
      | bb4:h g4:8 eb4:8 | ab4:q bb4:16:grace ab4:16:grace g4:q f4:q
      | eb4:h r:q |`,
  },
];

const STAGE6: PieceSource[] = [
  {
    id: 'k545-1',
    title: 'Sonata K. 545 · I',
    source: 'W. A. Mozart, Sonata en Do mayor, K. 545, 1.er movimiento, Allegro (1788). Mutopia Project (K545-1, CC BY-SA 3.0); como fuente, Mutopia solo indica «IMSLP», sin la edición. Comprobada con su MIDI. Sin repetir las dos partes. Se omiten los trinos (se toca la nota principal) y los reguladores; las apoyaturas se escriben como notas de adorno. La clave de la izquierda se elige por compás.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    key: 'C',
    expression: 'Allegro',
    leftTreble: [1, 2, 3, 4, 13, 14, 15, 16, 17, 18, 19, 20, 22, 23, 24, 25, 26, 31, 32, 38, 39, 42, 43, 44, 45, 46, 47, 48, 58, 59, 60, 61, 62, 65, 66, 67, 69, 70, 71],
    score: `
      | c5:h:mp e5:q g5:q | b4:qd c5:16 d5:16 c5:q r:q
      | a5:h g5:q c6:q | g5:q f5:8 e5:16 f5:16 e5:q r:q
      | a4:8:p b4:16 c5:16 d5:16 e5:16 f5:16 g5:16 a5:16 g5:16 f5:16 e5:16 d5:16 c5:16 b4:16 a4:16 | g4:8 a4:16 b4:16 c5:16 d5:16 e5:16 f5:16 g5:16 f5:16 e5:16 d5:16 c5:16 b4:16 a4:16 g4:16
      | f4:8 g4:16 a4:16 b4:16 c5:16 d5:16 e5:16 f5:16 e5:16 d5:16 c5:16 b4:16 a4:16 g4:16 f4:16 | e4:8 f4:16 g4:16 a4:16 b4:16 c5:16 d5:16 e5:16 d5:16 c5:16 b4:16 a4:16 g4:16 f4:16 e4:16
      | d4:8:p e4:16 f4:16 g4:16 a4:16 b4:16 c#5:16 d5:16 a4:16 b4:16 c#5:16 d5:16 e5:16 f5:16 g5:16 | a5:16 b5:16 c6:16 b5:16 a5:16 g5:16 f5:16 e5:16 f5:16 g5:16 a5:16 g5:16 f5:16 e5:16 d5:16 c5:16
      | b4:8:f g5:8 e5:8 c5:8 d5:8 g5:8 e5:8 c5:8 | d5:q b4+d5+g5:q g4:q r:q
      | r:w | d6:8:mp b5:8 g5:qd a5:16 b5:16 a5:8 g5:8
      | a5:8:acciac g5:8d f#5:16 f#5:q r:h | d6:8 b5:8 g5:qd a5:16 b5:16 a5:8 g5:8
      | a5:8:acciac g5:8d f#5:16 f#5:q r:h | d6:q r:16 d6:16 b5:16 g5:16 e5:q r:16 e5:16 g5:16 e5:16
      | c6:q r:16 c6:16 a5:16 f#5:16 d5:q r:16 d5:16 f#5:16 d5:16 | b5:q r:16 b5:16 g5:16 e5:16 c5:q r:16 c5:16 e5:16 c5:16
      | a5:q r:16 a5:16 f#5:16 d5:16 b4:q r:16 g5:16 d5:16 b4:16 | a4:h:p b4:8:acciac c5:q d#5:8:acciac e5:q
      | g#5:8:acciac a5:qd b5:32 a5:32 g#5:32 a5:32 c6:8 a5:8 c6:8 a5:8 | b5:8:f g5:8 d6:h c6:16 b5:16 a5:16 g5:16
      | b5:8:acciac a5:w | g5:16:grace a5:16:grace g5:q g5:16 d5:16 g5:16 b5:16 d6:16 b5:16 g5:16 b5:16 c6:16 a5:16 f#5:16 a5:16
      | g5:q g4:16 d4:16 g4:16 b4:16 d5:16 b4:16 g4:16 b4:16 c5:16 a4:16 f#4:16 a4:16 | g4:q d5+b5:q b4+g5:q r:q
      | g4:q g5:16 d5:16 g5:16 bb5:16 d6:16 bb5:16 g5:16 bb5:16 c6:16 a5:16 f#5:16 a5:16 | g5:q g4:16 d4:16 g4:16 bb4:16 d5:16 bb4:16 g4:16 bb4:16 c5:16 a4:16 f#4:16 a4:16
      | g4:q r:q r:16 g5:16 bb5:16 a5:16 g5:16 f5:16 e5:16 d5:16 | c#5:q r:q r:16 c#6:16 e6:16 d6:16 c#6:16 bb5:16 a5:16 g5:16
      | f5:q d5:16 a4:16 d5:16 f5:16 a5:16 f5:16 d5:16 f5:16 g5:16 e5:16 c#5:16 e5:16 | d5:q d4:16 a3:16 d4:16 f4:16 a4:16 f4:16 d4:16 f4:16 g4:16 e4:16 c#4:16 e4:16
      | r:16 d4:16 e4:16 f4:16 g4:16 a4:16 b4:16 c#5:16 d5:q r:q | r:16 b4:16 c5:16 d5:16 e5:16 f#5:16 g#5:16 a5:16 b5:q r:q
      | r:16 a5:16 e6:16 d6:16 c6:16 b5:16 a5:16 g5:16 f5:q r:q | r:16 g5:16 d6:16 c6:16 b5:16 a5:16 g5:16 f5:16 e5:q r:q
      | r:16 f5:16 c6:16 b5:16 a5:16 g5:16 f5:16 e5:16 d5:q r:q | r:16 e5:16 b5:16 a5:16 g#5:16 f5:16 e5:16 d5:16 c5:q r:q
      | r:16 bb4:16 d5:16 c5:16 bb4:16 a4:16 g4:16 f4:16 e4:16 f4:16 g4:16 a4:16 bb4:16 c5:16 d5:16 e5:16 | f5:h a5:q c6:q
      | e5:qd f5:16 g5:16 f5:q r:q | d6:h c6:q f6:q
      | c6:q bb5:8 a5:16 bb5:16 a5:q r:q | d5:8 e5:16 f5:16 g5:16 a5:16 bb5:16 c6:16 d6:16 c6:16 bb5:16 a5:16 g5:16 f5:16 e5:16 d5:16
      | c5:8 d5:16 e5:16 f5:16 g5:16 a5:16 bb5:16 c6:16 bb5:16 a5:16 g5:16 f5:16 e5:16 d5:16 c5:16 | bb4:8 c5:16 d5:16 e5:16 f5:16 g5:16 a5:16 bb5:16 a5:16 g5:16 f5:16 e5:16 d5:16 c5:16 bb4:16
      | a4:8 bb4:16 c5:16 d5:16 e5:16 f5:16 g5:16 a5:16 g5:16 f5:16 e5:16 d5:16 c5:16 bb4:16 a4:16 | a5:q r:h c5+a5:q
      | c5+g5:q r:h c5+g5:q | c5+f5:q r:h b4+f5:q
      | c5+e5:q r:h c5+e5:q | d5:16 d4:16 e4:16 f4:16 g4:16 a4:16 b4:16 c#5:16 d5:16 a4:16 b4:16 c#5:16 d5:16 e5:16 f5:16 g5:16
      | a5:16 b5:16 c6:16 b5:16 a5:16 g5:16 f5:16 e5:16 f5:16 g5:16 a5:16 g5:16 f5:16 e5:16 d5:16 c5:16 | b4:8 g5:8 e5:8 c5:8 d5:8 g5:8 e5:8 c5:8
      | d5:q b4+d5+g5:q g4:q r:q | r:w
      | g5:8 e5:8 c5:qd d5:16 e5:16 d5:8 c5:8 | d5:8:acciac c5:8d b4:16 b4:q r:h
      | g5:8 e5:8 c5:qd d5:16 e5:16 d5:8 c5:8 | d5:8:acciac c5:8d b4:16 b4:q r:h
      | g5:q r:16 g5:16 e5:16 c5:16 a4:q r:16 a4:16 c5:16 a4:16 | f5:q r:16 f5:16 d5:16 b4:16 g4:q r:16 g5:16 b5:16 g5:16
      | e6:q r:16 e6:16 c6:16 a5:16 f5:q r:16 f5:16 a5:16 f5:16 | d6:q r:16 d6:16 b5:16 g5:16 e5:q r:16 c6:16 g5:16 e5:16
      | d5:h:p c#5:8:acciac d5:q c#5:8:acciac d5:q | a5:h g#5:8:acciac a5:q g#5:8:acciac a5:q
      | g5:8:f a5:16 b5:16 c6:16 d6:16 e6:16 d6:16 c6:16 b5:16 a5:16 g5:16 f5:16 e5:16 d5:16 c5:16 | e5:8:acciac d5:w
      | c5:16:grace d5:16:grace c5:q c5:16 g4:16 c5:16 e5:16 g5:16 e5:16 c5:16 e5:16 f5:16 d5:16 b4:16 d5:16 | c5:q c4:16 g3:16 c4:16 e4:16 g4:16 e4:16 c4:16 e4:16 f4:16 d4:16 b3:16 d4:16
      | c4:q e5+g5+c6:q c5:q r:q |`,
    left: `
      | c4:8 g4:8 e4:8 g4:8 c4:8 g4:8 e4:8 g4:8 | d4:8 g4:8 f4:8 g4:8 c4:8 g4:8 e4:8 g4:8
      | c4:8 a4:8 f4:8 a4:8 c4:8 g4:8 e4:8 g4:8 | b3:8 g4:8 d4:8 g4:8 c4:8 g4:8 e4:8 g4:8
      | f4:q r:h f3+c4:q | e3+c4:q r:h e3+c4:q
      | d3+c4:q r:h d3+b3:q | c3+c4:q r:h c3+e3:q
      | f3+a3:w | f3:qd g3:8 a3:qd f#3:8
      | g2:16 b2:16 d3:16 g3:16 g2:16 c3:16 e3:16 g3:16 g2:16 b2:16 d3:16 g3:16 g2:16 c3:16 e3:16 g3:16 | g2:q g3:q g2:q r:q
      | c#4:16 d4:16 c#4:16 d4:16 c#4:16 d4:16 c#4:16 d4:16 c4:16 d4:16 c4:16 d4:16 c4:16 d4:16 c4:16 d4:16 | b3:16 d4:16 b3:16 d4:16 b3:16 d4:16 b3:16 d4:16 b3:16 d4:16 b3:16 d4:16 b3:16 d4:16 b3:16 d4:16
      | c4:16 d4:16 b3:16 d4:16 a3:16 d4:16 b3:16 d4:16 c4:16 d4:16 b3:16 d4:16 c4:16 d4:16 a3:16 d4:16 | b3:16 d4:16 b3:16 d4:16 b3:16 d4:16 b3:16 d4:16 b3:16 d4:16 b3:16 d4:16 b3:16 d4:16 b3:16 d4:16
      | c4:16 d4:16 b3:16 d4:16 a3:16 d4:16 b3:16 d4:16 c4:16 d4:16 b3:16 d4:16 c4:16 d4:16 a3:16 d4:16 | r:16 b3:16 d4:16 g4:16 b4:q r:16 c4:16 e4:16 g4:16 c5:q
      | r:16 a3:16 c4:16 f#4:16 a4:q r:16 b3:16 d4:16 f#4:16 b4:q | r:16 g3:16 b3:16 e4:16 g4:q r:16 a3:16 c4:16 e4:16 a4:q
      | r:16 f#3:16 a3:16 d4:16 f#4:q r:16 g3:16 b3:16 d4:16 g4:q | c4+e4:8 c4+e4:8 c4+e4:8 c4+e4:8 c4+e4:8 c4+e4:8 c4+e4:8 c4+e4:8
      | c4+e4:8 c4+e4:8 c4+e4:8 c4+e4:8 c4+e4:8 c4+e4:8 c4+e4:8 c4+e4:8 | d4:16 b4:16 g4:16 b4:16 d4:16 b4:16 g4:16 b4:16 d4:16 b4:16 g4:16 b4:16 d4:16 b4:16 g4:16 b4:16
      | d4:16 c5:16 f#4:16 c5:16 d4:16 c5:16 f#4:16 c5:16 d4:16 c5:16 f#4:16 c5:16 d4:16 c5:16 f#4:16 c5:16 | g4+b4:q r:h d4+a4+c5:q
      | g4+b4:q r:h d3+a3+c4:q | g3+b3:q g2+g3:q g2+g3:q r:q
      | g2+g3:q r:h d4+a4+c5:q | g4+bb4:q r:h d3+a3+c4:q
      | r:16 g3:16 a3:16 bb3:16 c4:16 d4:16 e4:16 f#4:16 g4:q r:q | r:16 a3:16 b3:16 c4:16 d4:16 e4:16 f#4:16 g#4:16 a4:q r:q
      | d2+d3:q r:h a3+e4+g4:q | d4+f4:q r:h a2+e3+g3:q
      | d3+f3:q r:q r:16 d4:16 f4:16 e4:16 d4:16 c4:16 b3:16 a3:16 | g#3:q r:q r:16 g#3:16 b3:16 a3:16 g#3:16 f3:16 e3:16 d3:16
      | c3:q r:q r:16 d4:16 a4:16 g4:16 f4:16 e4:16 d4:16 c4:16 | b3:q r:q r:16 c4:16 g4:16 f4:16 e4:16 d4:16 c4:16 b3:16
      | a3:q r:q r:16 b3:16 f4:16 e4:16 d4:16 c4:16 b3:16 a3:16 | g#3:q r:q r:16 a3:16 c4:16 b3:16 a3:16 g3:16 f3:16 e3:16
      | d3:h c3+g3+bb3:h | f4:8 c5:8 a4:8 c5:8 f4:8 c5:8 a4:8 c5:8
      | g4:8 c5:8 bb4:8 c5:8 f4:8 c5:8 a4:8 c5:8 | f4:8 d5:8 bb4:8 d5:8 f4:8 c5:8 a4:8 c5:8
      | e4:8 c5:8 g4:8 c5:8 f4:8 c5:8 a4:8 c5:8 | bb4:q r:h bb3+f4:q
      | a3+f4:q r:h a3+f4:q | g3+f4:q r:h g3+e4:q
      | f3+f4:q r:h r:q | f3:8 g3:16 a3:16 bb3:16 c4:16 d4:16 e4:16 f4:16 e4:16 d4:16 c4:16 bb3:16 a3:16 g3:16 f3:16
      | e3:8 f3:16 g3:16 a3:16 b3:16 c4:16 d4:16 e4:16 d4:16 c4:16 b3:16 a3:16 g3:16 f3:16 e3:16 | d3:8 e3:16 f3:16 g3:16 a3:16 b3:16 c4:16 d4:16 c4:16 b3:16 a3:16 g3:16 f3:16 e3:16 d3:16
      | c3:8 d3:16 e3:16 f3:16 g3:16 a3:16 b3:16 c4:16 b3:16 a3:16 g3:16 f3:16 e3:16 d3:16 c3:16 | f3+a3:w
      | f3:qd g3:8 a3:qd f#3:8 | g2:16 b2:16 d3:16 g3:16 g2:16 c3:16 e3:16 g3:16 g2:16 b2:16 d3:16 g3:16 g2:16 c3:16 e3:16 g3:16
      | g2:q g3:q g2:q r:q | f#4:16 g4:16 f#4:16 g4:16 f#4:16 g4:16 f#4:16 g4:16 f4:16 g4:16 f4:16 g4:16 f4:16 g4:16 f4:16 g4:16
      | e4:16 g4:16 e4:16 g4:16 e4:16 g4:16 e4:16 g4:16 e4:16 g4:16 e4:16 g4:16 e4:16 g4:16 e4:16 g4:16 | f4:16 g4:16 e4:16 g4:16 d4:16 g4:16 e4:16 g4:16 f4:16 g4:16 e4:16 g4:16 f4:16 g4:16 d4:16 g4:16
      | e4:16 g4:16 e4:16 g4:16 e4:16 g4:16 e4:16 g4:16 e4:16 g4:16 e4:16 g4:16 e4:16 g4:16 e4:16 g4:16 | f4:16 g4:16 e4:16 g4:16 d4:16 g4:16 e4:16 g4:16 f4:16 g4:16 e4:16 g4:16 f4:16 g4:16 d4:16 g4:16
      | r:16 e3:16 g3:16 c4:16 e4:q r:16 f3:16 a3:16 c4:16 f4:q | r:16 d3:16 f3:16 b3:16 d4:q r:16 e3:16 g3:16 b3:16 e4:q
      | r:16 c4:16 e4:16 a4:16 c5:q r:16 d4:16 f4:16 a4:16 d5:q | r:16 b3:16 d4:16 g4:16 b4:q r:16 c4:16 e4:16 g4:16 c5:q
      | r:8 f4+a4:8 f4+a4:8 f4+a4:8 f4+a4:8 f4+a4:8 f4+a4:8 f4+a4:8 | r:8 f#3+c4+eb4:8 f#3+c4+eb4:8 f#3+c4+eb4:8 f#3+c4+eb4:8 f#3+c4+eb4:8 f#3+c4+eb4:8 f#3+c4+eb4:8
      | g3:16 e4:16 c4:16 e4:16 g3:16 e4:16 c4:16 e4:16 g3:16 e4:16 c4:16 e4:16 g3:16 e4:16 c4:16 e4:16 | g3:16 f4:16 b3:16 f4:16 g3:16 f4:16 b3:16 f4:16 g3:16 f4:16 b3:16 f4:16 g3:16 f4:16 b3:16 f4:16
      | c4+e4:q r:h g3+d4+f4:q | c4+e4:q r:h g2+d3+f3:q
      | c3+e3:q c3+c4:q c2+c3:q r:q |`,
  },
  {
    id: 'k545-2',
    title: 'Sonata K. 545 · II',
    source: 'W. A. Mozart, Sonata en Do mayor, K. 545, 2.º movimiento, Andante (1788). Mutopia Project (K545-2, CC BY-SA 3.0); como fuente, Mutopia solo indica «IMSLP», sin la edición. Comprobada con su MIDI. Sin repetir las dos partes. La parte central, en Sol menor, mantiene la armadura de Sol mayor, como la edición. La clave de la izquierda se elige por compás.',
    clef: 'treble',
    time: '3/4',
    meter: 3,
    key: 'G',
    expression: 'Andante',
    leftTreble: [1, 2, 3, 4, 5, 9, 10, 11, 12, 13, 16, 17, 18, 19, 20, 22, 23, 24, 25, 26, 27, 28, 29, 32, 33, 34, 36, 37, 40, 48, 49, 50, 51, 52, 53, 57, 58, 59, 60, 61, 64, 65, 66, 68],
    score: `
      | b4:h d5:16 c5:16 b4:16 c5:16 | d5:8d b4:16 g4:q r:q
      | g5:qd a5:16 g5:16 f#5:16 e5:16 d5:16 c#5:16 | d5:8d b4:16 g4:q r:q
      | c5:8d a4:16 f#4:8 a4:8 b4:8 c5:8 | d5:8d b4:16 g5:q r:q
      | a5:16 g5:16 f#5:16 g5:16 f#5:16 e5:16 d#5:16 e5:16 d5:16 c5:16 b4:16 c5:16 | b4:8d c5:32 b4:32 a4:8 d5:8 c#5:8 c5:8
      | b4:q:~ b4:16 g4:16 b4:16 d5:16 c5:16 a4:16 c5:16 e5:16 | d5:8d b4:16 g4:16 g4:16 a4:16 b4:16 c5:16 d5:16 e5:16 f#5:16
      | g5:16 f#5:16 g5:16 f#5:16 a5:16 g5:16 f#5:16 g5:16 f#5:16 e5:16 d5:16 c#5:16 | d5:16 b4:16 d5:16 b4:16 g4:q r:q
      | c5:16 a4:16 c5:16 a4:16 f#4:16 a4:16 g#4:16 a4:16 a#4:16 b4:16 c5:16 c#5:16 | d5:16 b4:16 d5:16 b4:16 g5:q r:16 b5:16 f#5:16 g5:16
      | d#5:16 e5:16 c5:16 a4:16 g4:8d g4:16 b4:16 a4:16 g4:16 a4:16 | f#4+a4:q g4:q r:q
      | d5:q:~ d5:16 c#5:16 e5:16 d5:16 g5:16 f#5:16 e5:16 d5:16 | c#5:8d d5:16 e5:q r:q
      | e5:q:~ e5:16 d#5:16 f#5:16 e5:16 a5:16 g5:16 f#5:16 e5:16 | d5:8d e5:16 f#5:q r:q
      | f#5:q:~ f#5:16 e5:16 g5:16 e5:16 b5:16 a5:16 g5:16 f#5:16 | e5:q:~ e5:16 d#5:16 f#5:16 e5:16 a5:16 g5:16 f#5:16 e5:16
      | e5:16 d5:16 d5:8 d5:16 a4:16 d5:16 f#5:16 c5+f#5:16 e5:16 d5:16 e5:16 | c#5+e5:q d5:16 d#5:16 e5:16 d#5:16 f#5:16 e5:16 d5:16 c5:16
      | b4:q:~ b4:16 g4:16 b4:16 d5:16 c5:16 a4:16 c5:16 e5:16 | d5:8d b4:16 g4:16 g4:16 a4:16 b4:16 c5:16 d5:16 e5:16 f#5:16
      | g5:16 f#5:16 g5:16 f#5:16 a5:16 g5:16 f#5:16 g5:16 f#5:16 e5:16 d5:16 c#5:16 | d5:16 b4:16 d5:16 b4:16 g4:q r:q
      | c5:16 a4:16 c5:16 a4:16 f#4:16 a4:16 g#4:16 a4:16 a#4:16 b4:16 c5:16 c#5:16 | d5:16 b4:16 d5:16 b4:16 g5:q r:16 b5:16 f#5:16 g5:16
      | d#5:16 e5:16 c5:16 a4:16 g4:8d g4:16 b4:16 a4:16 g4:16 a4:16 | f#4+a4:q g4:q r:q
      | bb4:q:~ bb4:16 a4:16 c5:16 bb4:16 bb4:16 a4:16 g4:16 f#4:16 | g4:8d bb4:16 d5:q r:q
      | d5:q:~ d5:16 c#5:16 eb5:16 d5:16 d5:16 c5:16 bb4:16 a4:16 | bb4:8d d5:16 g5:q r:q
      | f5:q:~ f5:16 a5:16 c6:16 bb5:16 a5:16 g5:16 f5:16 eb5:16 | d5:q:~ d5:16 g5:16 bb5:16 a5:16 g5:16 f5:16 eb5:16 d5:16
      | b4:16 c5:16 eb5:16 g5:16 bb4:8d bb4:16 d5:16 c5:16 bb4:16 c5:16 | a4+c5:q bb4:16 a4:16 c5:16 bb4:16 d5:16 c5:16 eb5:16 d5:16
      | f5:q:~ f5:16 ab5:16 g5:16 f5:16 eb5:16 d5:16 c5:16 b4:16 | c5:8d eb5:16 g5:q r:q
      | g5:q:~ g5:16 f#5:16 a5:16 g5:16 bb5:16 c#5:16 bb5:16 c#5:16 | c#5:q d5:q r:q
      | eb5:q:~ eb5:16 c5:16 a5:16 f#5:16 c6:16 a5:16 eb6:16 f#5:16 | d6:q:~ d6:16 a5:16 bb5:16 f#5:16 g5:16 c#5:16 d5:16 bb4:16
      | bb4:16 a4:16 c5:16 eb5:16 g4:8d g4:16 bb4:16 a4:16 g4:16 a4:16 | f#4+a4:q g4:16 f#4:16 g4:16 ab4:16 a4:16 ab4:16 a4:16 bb4:16
      | b4:h d5:16 c5:16 b4:16 c5:16 | d5:8d b4:16 g4:q r:q
      | g5:qd a5:16 g5:16 f#5:16 e5:16 d5:16 c#5:16 | d5:8d b4:16 g4:q r:q
      | c5:8d a4:16 f#4:8 a4:8 b4:8 c5:8 | d5:8d b4:16 g5:q r:q
      | a5:16 g5:16 f#5:16 g5:16 f#5:16 e5:16 d#5:16 e5:16 d5:16 c5:16 b4:16 c5:16 | b4:8d c5:32 b4:32 a4:8 d5:8 c#5:8 c5:8
      | b4:q:~ b4:16 g4:16 b4:16 d5:16 c5:16 a4:16 c5:16 e5:16 | d5:8d b4:16 g4:16 g4:16 a4:16 b4:16 c5:16 d5:16 e5:16 f#5:16
      | g5:16 f#5:16 g5:16 f#5:16 a5:16 g5:16 f#5:16 g5:16 f#5:16 e5:16 d5:16 c#5:16 | d5:16 b4:16 d5:16 b4:16 g4:q r:q
      | c5:16 a4:16 c5:16 a4:16 f#4:16 a4:16 g#4:16 a4:16 a#4:16 b4:16 c5:16 c#5:16 | d5:16 b4:16 d5:16 b4:16 g5:q r:16 b5:16 f#5:16 g5:16
      | d#5:16 e5:16 c5:16 a4:16 g4:8d g4:16 b4:16 a4:16 g4:16 a4:16 | g4:16 f#4:16 a4:16 g4:16 b4:16 a4:16 c5:16 b4:16 d5:16 c5:16 e5:16 d5:16
      | f5:qd g5:16 a5:16 g5:16 f5:16 e5:16 d5:16 | d#5:q e5:q r:16 g5:16 f#5:16 e5:16
      | d5:16 b4:16 a4:16 e5:16 g4:8d g4:16 f#4+b4:16 a4:16 g4:16 a4:16 | g4:16 f#4:16 a4:16 g4:16 b4:16 a4:16 c5:16 b4:16 d5:16 c5:16 e5:16 d5:16
      | f5:qd g5:16 a5:16 g5:16 f5:16 e5:16 d5:16 | e5:q f#5:q g5:q
      | g4:qd a4:32 g4:32 f#4:32 g4:32 f#4+b4:8 a4:8 | g4:16 d4:16 b4:16 b4:16 b4:16 g4:16 d5:16 d5:16 d5:16 b4:16 a4:16 b4:16
      | g4:16 d4:16 b4:16 b4:16 b4:16 g4:16 d5:16 d5:16 d5:16 b4:16 a4:16 b4:16 | g4:8 r:8 b3+g4:8 r:q r:8 |`,
    left: `
      | g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16 a3:16 d4:16 c4:16 d4:16 | g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16
      | g3:16 e4:16 c4:16 e4:16 g3:16 e4:16 c4:16 e4:16 g3:16 c#4:16 a#3:16 c#4:16 | g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16
      | a3:16 d4:16 c4:16 d4:16 a3:16 d4:16 c4:16 d4:16 a3:16 d4:16 c4:16 d4:16 | g3:16 d4:16 b3:16 d4:16 e3:16 b3:16 g3:16 b3:16 b2:16 g3:16 d3:16 g3:16
      | c3+e3:q g3:q e3:q | d3+g3:q f#3:q r:q
      | g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16 | g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16
      | g3:16 e4:16 c4:16 e4:16 g3:16 e4:16 c4:16 e4:16 g3:16 c#4:16 a#3:16 c#4:16 | g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16
      | a3:16 d4:16 c4:16 d4:16 a3:16 d4:16 c4:16 d4:16 a3:16 d4:16 c4:16 d4:16 | g3:16 d4:16 b3:16 d4:16 e3:16 b3:16 g3:16 b3:16 b2:16 g3:16 d3:16 g3:16
      | c3:16 a3:16 e3:16 a3:16 d3:16 b3:16 g3:16 b3:16 d3:16 c4:16 a3:16 c4:16 | g3+c4:q b3:q r:q
      | d4:16 a4:16 f#4:16 a4:16 d4:16 a4:16 f#4:16 a4:16 d4:16 a4:16 f#4:16 a4:16 | e4:16 a4:16 g4:16 a4:16 e4:16 a4:16 g4:16 a4:16 e4:16 a4:16 g4:16 a4:16
      | c#4:16 a4:16 g4:16 a4:16 c#4:16 a4:16 g4:16 a4:16 c#4:16 a4:16 g4:16 a4:16 | d4:16 a4:16 f#4:16 a4:16 c#4:16 a4:16 d4:16 a4:16 b3:16 g4:16 d4:16 g4:16
      | a3:16 f#4:16 d4:16 f#4:16 g3:16 e4:16 c#4:16 e4:16 f#3:16 d4:16 a3:16 d4:16 | b3:16 g4:16 e4:16 g4:16 a3:16 f#4:16 eb4:16 f#4:16 g3:16 e4:16 b3:16 e4:16
      | a3:16 f#4:16 d4:16 f#4:16 a3:16 f#4:16 d4:16 f#4:16 a3:16 g4:16 d4:16 g4:16 | d4+g4:q f#4:q r:q
      | g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16 a3:16 d4:16 c4:16 d4:16 | g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16
      | g3:16 e4:16 c4:16 e4:16 g3:16 e4:16 c4:16 e4:16 g3:16 c#4:16 a#3:16 c#4:16 | g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16
      | a3:16 d4:16 c4:16 d4:16 a3:16 d4:16 c4:16 d4:16 a3:16 d4:16 c4:16 d4:16 | g3:16 d4:16 b3:16 d4:16 e3:16 b3:16 g3:16 b3:16 b2:16 g3:16 d3:16 g3:16
      | c3:16 a3:16 e3:16 a3:16 d3:16 b3:16 g3:16 b3:16 d3:16 c4:16 a3:16 c4:16 | g3+c4:q b3:q r:q
      | g3:16 d4:16 bb3:16 d4:16 g3:16 d4:16 bb3:16 d4:16 g3:16 eb4:16 bb3:16 eb4:16 | g3:16 d4:16 bb3:16 d4:16 g3:16 d4:16 bb3:16 d4:16 g3:16 d4:16 bb3:16 d4:16
      | f#3:16 d4:16 a3:16 d4:16 f#3:16 d4:16 a3:16 d4:16 f#3:16 d4:16 a3:16 d4:16 | g3:16 d4:16 bb3:16 d4:16 g3:16 d4:16 bb3:16 d4:16 g3:16 eb4:16 bb3:16 eb4:16
      | a3:16 f4:16 c4:16 f4:16 a3:16 f4:16 c4:16 f4:16 a3:16 f4:16 c4:16 f4:16 | bb3:16 f4:16 d4:16 f4:16 g3:16 d4:16 bb3:16 d4:16 d3:16 bb3:16 f3:16 bb3:16
      | eb3:16 c4:16 g3:16 c4:16 f3:16 d4:16 bb3:16 d4:16 f3:16 eb4:16 a3:16 eb4:16 | bb3+eb4:q d4:q r:q
      | g#3:16 f4:16 c4:16 f4:16 g3:16 d4:16 b3:16 d4:16 f3:16 d4:16 g3:16 d4:16 | eb3:16 c4:16 g3:16 c4:16 d3:16 b3:16 f3:16 b3:16 c3:16 c4:16 eb3:16 c4:16
      | c#3:16 bb3:16 e3:16 b3:16 d3:16 b3:16 g3:16 b3:16 eb3:16 b3:16 g3:16 b3:16 | d3:16 bb3:16 g3:16 bb3:16 d3:16 a3:16 f#3:16 a3:16 d3:16 a3:16 f#3:16 a3:16
      | c3:16 a3:16 f#3:16 a3:16 c3:16 a3:16 f#3:16 a3:16 c3:16 a3:16 f#3:16 a3:16 | bb2:16 g3:16 d3:16 g3:16 bb2:16 g3:16 d3:16 g3:16 bb2:16 g3:16 d3:16 g3:16
      | c3:16 a3:16 eb3:16 a3:16 d3:16 a3:16 g3:16 a3:16 d3:16 c4:16 f#3:16 c4:16 | g3+c4:q bb3:q r:q
      | g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16 a3:16 d4:16 c4:16 d4:16 | g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16
      | g3:16 e4:16 c4:16 e4:16 g3:16 e4:16 c4:16 e4:16 g3:16 c#4:16 a#3:16 c#4:16 | g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16
      | a3:16 d4:16 c4:16 d4:16 a3:16 d4:16 c4:16 d4:16 a3:16 d4:16 c4:16 d4:16 | g3:16 d4:16 b3:16 d4:16 e3:16 b3:16 g3:16 b3:16 b2:16 g3:16 d3:16 g3:16
      | c3+e3:q g3:q e3:q | d3+g3:q f#3:q r:q
      | g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16 | g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16
      | g3:16 e4:16 c4:16 e4:16 g3:16 e4:16 c4:16 e4:16 g3:16 c#4:16 a#3:16 c#4:16 | g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16 g3:16 d4:16 b3:16 d4:16
      | a3:16 d4:16 c4:16 d4:16 a3:16 d4:16 c4:16 d4:16 a3:16 d4:16 c4:16 d4:16 | g3:16 d4:16 b3:16 d4:16 e3:16 b3:16 g3:16 b3:16 b2:16 g3:16 d3:16 g3:16
      | c3:16 a3:16 e3:16 a3:16 d3:16 b3:16 g3:16 b3:16 d3:16 c4:16 a3:16 c4:16 | g3+b3:q r:h
      | a3:16 f4:16 c4:16 f4:16 a3:16 f4:16 c4:16 f4:16 b3:16 g4:16 d4:16 g4:16 | c4:16 g4:16 e4:16 g4:16 c4:16 g4:16 e4:16 g4:16 c4:16 g4:16 e4:16 g4:16
      | b3:16 d4:16 c4:16 e4:16 d3:16 b3:16 g3:16 b3:16 d3:16 c4:16 a3:16 c4:16 | g3+b3:q r:h
      | a2:16 f3:16 c3:16 f3:16 b2:16 g3:16 d3:16 g3:16 g2:16 g3:16 b2:16 g3:16 | c3:16 g3:16 e3:16 g3:16 c3:16 g3:16 eb3:16 g3:16 c#3:16 bb3:16 e3:16 bb3:16
      | d3:16 b3:16 g3:16 b3:16 d3:16 b3:16 g3:16 b3:16 d3:16 c4:16 a3:16 c4:16 | g3+b3:q r:q r:8 d3+c4:8
      | g3+b3:q r:q r:8 d3+c4:8 | g3+b3:8 r:8 g2:8 r:q r:8 |`,
  },
  {
    id: 'k545-3',
    title: 'Sonata K. 545 · III',
    source: 'W. A. Mozart, Sonata en Do mayor, K. 545, 3.er movimiento, Rondó, Allegretto (1788). Mutopia Project (K545-3, CC BY-SA 3.0); como fuente, Mutopia solo indica «IMSLP», sin la edición. Comprobada con su MIDI. El compás 1 es aquí la anacrusa: la numeración va uno por delante de la edición. Sin repetir los primeros ocho compases. Donde la izquierda tiene dos voces (compases 16, 35, 47 y 48) se escriben en una. La clave de la izquierda se elige por compás.',
    clef: 'treble',
    time: '2/4',
    meter: 2,
    key: 'C',
    expression: 'Allegretto',
    leftTreble: [5, 14, 15, 25, 30, 31, 32, 33, 34, 35, 36, 42, 46, 47, 52, 57, 64, 68, 70],
    score: `
      | s:q e5+g5:8:p e5+g5:8 | c5+e5:8 r:8 d5+f5:8 d5+f5:8
      | b4+d5:8 r:8 c5:16 d5:16 e5:16 c5:16 | a4:16 b4:16 c5:16 c#5:16 d5:16 e5:16 f5:16 d5:16
      | c5:16 b4:16 a4:16 g4:16 e5+g5:8 e5+g5:8 | c5+e5:8 r:8 f5+a5:8 f5+a5:8
      | b4+d5:8 r:8 a5:16 g5:16 f5:16 e5:16 | c#5:16 d5:16 e5:16 f5:16 a4:16 c5:16 b4:16 d5:16
      | c5:8 r:8 e5:16 f#5:16 g5:16 g5:16 | a5:16 g5:16 f#5:16 e5:16 d5:16 d5:16 d5:16 d5:16
      | e5:16 d5:16 c5:16 b4:16 e6:16 d6:16 c6:16 b5:16 | g#5:16 a5:16 b5:16 c6:16 e5:16 f#5:16 g5:16 a5:16
      | g5:16 f#5:16 e5:16 d5:16 b5+d6:8 b5+d6:8 | g5+b5:8 r:8 a5+c6:8 a5+c6:8
      | f#5+a5:8 r:8 g5:16 a5:16 b5:16 g5:16 | d#5:16 e5:16 g5:16 e5:16 d5:16 b4:16 c5:16 a4:16
      | g4:8 r:8 g4:16 a4:16 b4:16 c5:16 | d5:8 r:8 b4:16 c5:16 d5:16 e5:16
      | f5:8 r:8 d5:16 e5:16 f5:16 g5:16 | a5:8 ab5:8 g5:8 f#5:8
      | f5:8 r:8 e5+g5:8 e5+g5:8 | c5+e5:8 r:8 d5+f5:8 d5+f5:8
      | b4+d5:8 r:8 c5:16 d5:16 e5:16 c5:16 | a4:16 b4:16 c5:16 c#5:16 d5:16 e5:16 f5:16 d5:16
      | c5:16 b4:16 a4:16 g4:16 e5+g5:8 e5+g5:8 | c5+e5:8 r:8 f5+a5:8 f5+a5:8
      | b4+d5:8 r:8 a5:16 g5:16 f5:16 e5:16 | c#5:16 d5:16 e5:16 f5:16 a4:16 c5:16 b4:16 d5:16
      | c5:8 r:q r:8 | e5:16 eb5:16 f5:16 e5:16 r:q
      | e5:16 eb5:16 f5:16 e5:16 e5+c6:8 e5+c6:8 | c5+a5:8 r:8 d5+b5:8 d5+b5:8
      | b4+g#5:8 r:8 a5:16 e5:16 c5:16 a4:16 | c5:16 bb4:16 bb4:16 bb4:16 d5:16 c#5:16 c#5:16 c#5:16
      | e5:16 d5:16 f5:16 e5:16 g5:16 f5:16 f5:16 e5:16 | e5:16 eb5:16 c6:q d#5:8
      | e5:8 r:8 b5:16 g#5:16 e5:16 d5:16 | c5:16 e5:16 a5:16 g#5:16 a5:16 e5:16 c5:16 a4:16
      | g#4:16 b4:16 e5:16 g#5:16 b5:16 g#5:16 e5:16 d5:16 | c5:16 e5:16 a5:16 g#5:16 a5:16 e5:16 c5:16 a4:16
      | e4:8 r:8 c5+e5:8 c5+e5:8 | a4+c5:8 r:8 b4+d5:8 b4+d5:8
      | g#4+b4:8 r:q r:8 | e4:16 eb4:16 f4:16 e4:16 r:q
      | e6:16 eb6:16 f6:16 e6:16 d6:16 c#6:16 e6:16 d6:16 | d6:16 c6:16 c6:16 b5:16 b5:16 a5:16 a5:16 g5:16
      | g5:16 f5:16 f5:16 e5:16 e5:16 d5:16 d5:16 c5:16 | bb4:16 f5:16 d5:16 b4:16 a4:8 g#4:8
      | a4:8 r:8 g#4:16 d5:16 b4:16 g#4:16 | a4:8 r:8 g#4:16 d5:16 b4:16 g#4:16
      | a4:8 r:8 g#4:16 d5:16 b4:16 g#4:16 | a4:16 e5:16 c5:16 a4:16 b4:16 f5:16 d5:16 b4:16
      | r:q e5+g5:8 e5+g5:8 | c5+e5:8 r:8 d5+f5:8 d5+f5:8
      | b4+d5:8 r:8 c5:16 d5:16 e5:16 c5:16 | a4:16 b4:16 c5:16 c#5:16 d5:16 e5:16 f5:16 d5:16
      | c5:16 b4:16 a4:16 g4:16 e5+g5:8 e5+g5:8 | c5+e5:8 r:8 f5+a5:8 f5+a5:8
      | b4+d5:8 r:8 a5:16 g5:16 f5:16 e5:16 | c#5:16 d5:16 e5:16 f5:16 a4:16 c5:16 b4:16 d5:16
      | c5:8 r:8 b4:16 f5:16 d5:16 b4:16 | a5:16 g5:16 f5:16 e5:16 d5:16 f5:16 d5:16 b4:16
      | a5:16 g5:16 f5:16 e5:16 d6:16 c6:16 b5:16 a5:16 | a5:16 g5:16 f5:16 e5:16 e5:16 d5:16 c5:16 b4:16
      | d5:8 c5:8 b4:16 f5:16 d5:16 b4:16 | a5:16 g5:16 f5:16 e5:16 d5:16 f5:16 d5:16 b4:16
      | a5:16 g5:16 f5:16 e5:16 d6:16 c6:16 b5:16 a5:16 | a5:16 g5:16 f5:16 e5:16 e5:16 d5:16 c5:16 b4:16
      | c5:16 e5:16 g4:16 c5:16 e4:16 g4:16 c4:16 e4:16 | g4:16 c5:16 c5+e5:16 e5+g5:16 e5+g5:16 d5+f5:16 c5+e5:16 b4+d5:16
      | c5:16 e5:16 g4:16 c5:16 e4:16 g4:16 c4:16 e4:16 | g4:16 c5:16 c5+e5:16 e5+g5:16 e5+g5:16 d5+f5:16 c5+e5:16 b4+d5:16
      | c5:8 e5+g5+c6:8 e4+c5:8 e4+c5:8 | e4+c5:q r:q |`,
    left: `
      | s:h | a3+c4:8 a3+c4:8 f3+a3:8 r:8
      | g3+b3:8 g3+b3:8 e3+g3:8 r:8 | f3:qd d3:8
      | g3:8 r:q r:8 | a3+c4:8 a3+c4:8 d3+f3:8 r:8
      | g3+b3:8 g3+b3:8 c3+e3:8 r:8 | f3+a3:qd g3+f4:8
      | c4+e4:8 c3:8 c4:16 g4:16 e4:16 g4:16 | b3:16 g4:16 d4:16 g4:16 f#3:16 d4:16 a3:16 d4:16
      | g3:16 d4:16 b3:16 d4:16 b2:16 g3:16 d3:16 g3:16 | c3:16 a3:16 e3:16 a3:16 c#3:16 a3:16 e3:16 a3:16
      | d3:8 r:q r:8 | e4+g4:8 e4+g4:8 c4+e4:8 r:8
      | d4+f#4:8 d4+f#4:8 b3+d4:8 r:8 | c3+g3:q d3:8 f#3:8
      | g3:8 g2:8 r:q | g3+b3:8 g2:8 r:q
      | g3+b3:8 g2:8 r:q | r:h
      | r:h | a3+c4:8 a3+c4:8 f3+a3:8 r:8
      | g3+b3:8 g3+b3:8 e3+g3:8 r:8 | f3:qd d3:8
      | g3:8 r:q r:8 | a3+c4:8 a3+c4:8 d3+f3:8 r:8
      | g3+b3:8 g3+b3:8 c3+e3:8 r:8 | f3+a3:qd g3+f4:8
      | c4+e4:8 c3:8 c4+e4:8 c4+e4:8 | a3+c4:8 r:8 b3+d4:8 b3+d4:8
      | g#3+b3:8 r:q r:8 | e4:16 eb4:16 f4:16 e4:16 r:q
      | e4:16 eb4:16 f4:16 e4:16 c4+e4:q | d4+f4:q e4+g4:q
      | f4+a4:8 c#4:8 d4:8 e4:8 | f4+a4:8 r:8 f4+a4:8 r:8
      | e3:16 e4:16 g#3:16 e4:16 b3:16 e4:16 g#3:16 e4:16 | e3:16 e4:16 a3:16 e4:16 c4:16 e4:16 a3:16 e4:16
      | e3:16 e4:16 g#3:16 e4:16 b3:16 e4:16 g#3:16 e4:16 | e3:16 e4:16 a3:16 e4:16 c4:16 e4:16 a3:16 e4:16
      | c3:8 r:q r:8 | e4:16 eb4:16 f4:16 e4:16 r:q
      | e4:16 eb4:16 f4:16 e4:16 e3+c4:8 e3+c4:8 | c3+a3:8 r:8 d3+b3:8 d3+b3:8
      | b2+g#3:8 r:8 g#3+b3:q | a3+c4:8 b3+d4:8 c4+e4:8 c#4:8
      | d4+a4:8 e4:8 f4:8 e4:8 | d4+f4:q e3+c4:8 b3:8
      | a3:16 c4:16 e4:16 c4:16 e3:16 b3:16 d4:16 b3:16 | a3:16 c4:16 e4:16 c4:16 e3:16 b3:16 d4:16 b3:16
      | a3:16 c4:16 e4:16 c4:16 e3:16 b3:16 d4:16 b3:16 | a3:16 c4:16 d4:16 c4:16 g3:16 d4:16 f4:16 d4:16
      | r:h | a3+c4:8 a3+c4:8 f3+a3:8 r:8
      | g3+b3:8 g3+b3:8 e3+g3:8 r:8 | f3:qd d3:8
      | g3:8 r:q r:8 | a3+c4:8 a3+c4:8 d3+f3:8 r:8
      | g3+b3:8 g3+b3:8 c3+e3:8 r:8 | f3+a3:qd g3+f4:8
      | c4+e4:8 c3:8 f3:16 b3:16 g3:16 b3:16 | e3:16 c4:16 g3:16 c4:16 f3:16 b3:16 g3:16 b3:16
      | e3:16 c4:16 g3:16 c4:16 f3:16 d4:16 g3:16 d4:16 | g3:16 e4:16 c4:16 e4:16 g3:16 f4:16 d4:16 f4:16
      | g3:16 g3:16 e3:16 g3:16 f3:16 b3:16 g3:16 b3:16 | e3:16 c4:16 g3:16 c4:16 f3:16 b3:16 g3:16 b3:16
      | e3:16 c4:16 g3:16 c4:16 f3:16 d4:16 g3:16 d4:16 | g3:16 e4:16 c4:16 e4:16 g3:16 f4:16 d4:16 f4:16
      | c4:16 e4:16 g3:16 c4:16 e3:16 g3:16 c3:16 e3:16 | g3:8 r:8 g3:8 r:8
      | c4:16 e4:16 g3:16 c4:16 e3:16 g3:16 c3:16 e3:16 | g3:8 r:8 g2:8 r:8
      | c2+c3:8 e2+e3:8 g2+g3:8 e2+e3:8 | c2+c3:q r:q |`,
  },
  {
    id: 'sinfonia-1',
    title: 'Sinfonía n.º 1 en Do',
    source: 'J. S. Bach, Sinfonía a tres voces n.º 1 en Do mayor, BWV 787 (1723). Mutopia Project (bwv787, dominio público); Mutopia no indica la edición de origen. Comprobada con su MIDI y con la edición independiente de Knute Snortum (bach-15-sinfonias): coinciden salvo en los adornos y en unas notas de las voces interiores de los compases 6, 10, 18 y 19, donde se sigue a Mutopia. Sin los adornos (mordentes): se tocan las notas escritas. Las voces que comparten pentagrama se escriben como acordes, con ligaduras en la nota que se sostiene.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    key: 'C',
    expression: '',
    leftTreble: [],
    score: `
      | r:16 g4:16 a4:16 b4:16 c5:16 d5:16 e5:16 f5:16 g5:16 f5:16 g5:16 a5:16 f5:16 a5:16 g5:16 f5:16 | e5~:16 c4+e5~:16 d4+e5~:16 e4+e5~:16 f4+e5~:16 g4+e5~:16 a4+e5~:16 b4+e5~:16 c5+e5~:16 b4+e5~:16 c5+e5~:16 d5+e5:16 c5+f#5~:16 e5+f#5~:16 d5+f#5~:16 c5+f#5:16
      | b4+g5:8 d5~+f5:8 d5+e5~:8 c5~+e5:8 c5~+d5:8 c5~+e5:16 c5+f5:16 b4+d5:q:~ | b4~+d5:8 b4~+g5:16 b4+f5:16 e5~:16 d5+e5~:16 c5+e5~:16 b4+e5~:16 a4~+e5:8 a4~+e5:8 a4+d5~:8 a4+d5~:8
      | g4+d5~:8 f4+d5~:8 e4~+d5:8 e4+c5~:8 d4~+c5:8 d4~+b4:16 d4~+a4:16 d4~+b4:16 d4~+c5:16 d4~+d5:16 d4~+b4:16 | d4+g4~:16 f4+g4~:16 e4+g4~:16 d4+g4~:16 c4+g4:16 c5:16 d5:16 e5:16 a4:16 b4:16 a4:16 b4:16 b4:8d a4:32 b4:32
      | c5:8 g4:8 c5~:8 e4+c5~:8 f#4~+c5:8 f#4~+b4:16 f#4+a4:16 d5~:16 c5+d5~:16 b4+d5~:16 a4+d5~:16 | g4~+d5:16 g4~+b4:16 g4~+c5:16 g4~+d5:16 g4+e5~:16 g4+e5~:16 c5+e5~:16 b4+e5~:16 c5~+e5:8 c5+a5~:8 b4~+a5:8 b4+g5~:8
      | a4~+g5:8 a4~+f#5:16 a4~+e5:16 a4~+f#5:16 a4~+g5:16 a4~+a5:16 a4~+f#5:16 a4+d5~:16 c5+d5~:16 b4+d5~:16 a4+d5~:16 g4+d5:16 f#4+g5:16 e4+a5:16 b5:16 | e5:16 f#5:16 e5:16 f#5:16 f#5:8d e5:32 f#5:32 g5:16 a5:16 g5:16 f#5:16 e5:16 d5:16 c5:16 b4:16
      | a4:16 b4:16 a4:16 g4:16 a4:16 f#4:16 g4:16 a4:16 b4:q:~ b4:16 g4:16 a4:16 bb4:16 | a4:16 e4:16 f4:16 g4:16 a4:16 b4:16 c#5:16 d5:16 e5:16 d5:16 e5:16 f5:16 e5:16 bb5:16 a5:16 g5:16
      | f5:16 g5:16 e4+f5:16 f4+e5:16 g4+d5:16 a4+c#5:16 b4+d5:16 c#5+e5:16 d5+f5~:16 c#5+f5~:16 d5+f5~:16 e5+f5:16 c5+f#5~:16 eb5+f#5~:16 d5+f#5~:16 c5+f#5:16 | bb4+g5~:16 a4+g5~:16 bb4+g5~:16 c5+g5:16 a4+f5~:16 c5+f5~:16 bb4+f5~:16 a4+f5~:16 g4~+f5:8 g4~+e5:16 g4~+d5:16 g4+e5~:8 g4+e5~:8
      | f4~+e5:8 f4+d5~:8 e4+d5:8 c5:q b4:16 a4:16 b4:8 d5:8 | g5~:16 f4+g5~:16 g4+g5~:16 a4+g5~:16 b4+g5:16 c5+a5:16 d5+f5:16 e5+g5:16 f5+a5~:16 e5+a5~:16 f5+a5~:16 g5+a5:16 f5+b5~:16 a5+b5~:16 g5+b5~:16 f5+b5:16
      | e5+c6~:8 a5~+c6:8 a5+bb5~:8 g5~+bb5:8 g5+a5~:16 c5+a5~:16 d5+a5~:16 e5+a5:16 f5~:16 e5+f5~:16 d5+f5~:16 c5+f5~:16 | b4+f5~:16 d5+f5~:16 e5+f5~:16 f5:16 g5~:16 f5+g5~:16 e5+g5~:16 d5+g5~:16 c5+g5~:16 d5+g5~:16 c5+g5~:16 bb4+g5~:16 a4~+g5:16 a4~+c5:16 a4~+f5:16 a4~+e5:16
      | a4+f5~:8 d5~+f5:8 d5+e5~:8 c5~+e5:8 c5+d5~:8 b4+d5~:16 a4+d5~:16 b4+d5~:16 c5+d5~:16 d5~:16 b4+d5~:16 | g4~+d5:16 g4~+f5:16 g4~+e5:16 g4+d5:16 c5~:16 bb4+c5~:16 a4+c5~:16 g4+c5~:16 f4+c5~:16 g4+c5~:16 f4+c5~:16 e4+c5:16 f4+b4~:16 d4+b4~:16 e4+b4~:16 f4+b4:16
      | e4+c5:w |`,
    left: `
      | c3:q r:8 c4:8 b3:8 g3:8 a3:8 b3:8 | c4:q r:8 b3:8 a3:8 g3:8 a3:8 d3:8
      | g2:16 g3:16 a3:16 b3:16 c4:16 d4:16 e4:16 f4:16 g4:16 f4:16 g4:16 a4:16 f4:16 a4:16 g4:16 f4:16 | e4:16 f4:16 e4:16 d4:16 c4:16 b3:16 a3:16 g3:16 f3:16 g3:16 f3:16 e3:16 f3:16 d3:16 e3:16 f3:16
      | e3:16 g2:16 a2:16 b2:16 c3:16 d3:16 e3:16 f3:16 g3:16 f3:16 g3:16 a3:16 f3:16 a3:16 g3:16 f3:16 | e3:q:~ e3~:16 e3~+b3:16 e3~+a3:16 e3~+g3:16 e3~+f3:16 e3~+g3:16 e3~+f3:16 e3:16 d3~+f3:16 d3~:16 d3~+e3:16 d3+f3:16
      | c3+e3~:16 d3+e3~:16 c3+e3~:16 b2+e3:16 a2:16 g2:16 f#2:16 e2:16 d2:16 e3:16 d3:16 c3:16 b2:16 a2:16 g2:16 f#2:16 | e2:16 f3:16 e3:16 d3:16 c3:16 b2:16 a2:16 g2:16 f#2:16 d2:16 e2:16 f#2:16 g2:16 a2:16 b2:16 c3:16
      | d3:16 c3:16 d3:16 e3:16 c3:16 e3:16 d3:16 c3:16 b2:q b3~:8d b3~+d4:16 | b3~+c4:16 b3~+d4:16 b3~+c4:16 b3:16 a3~+c4:16 a3~:16 a3~+b3:16 a3+c4:16 e3+b3~:8 d3+b3~:8 c3~+b3:16 c3~+b3:16 c3~+a3:16 c3+g3:16
      | d3+f#3~:16 f#3+g3:16 f#3:16 e3:16 d3:16 c3:16 b2:16 a2:16 g2:16 a2+d4:16 g2+e4:16 f2+f4:16 g2+e4~:16 e2+e4~:16 f2+e4~:16 g2+e4~:16 | c#2~+e4:16 c#2:16 d3:8 c#3:8 b2:8 a2:8 g3+a3:8 f3+b3:8 e3+c#4:8
      | d3~+d4:16 d3+d4:16 r:q r:8 r:16 g4:16 f4:16 e4:16 d4:16 c4:16 bb3:16 a3:16 | g3:16 c3:16 d3:16 e3:16 f3:16 g3:16 a3:16 bb3:16 c4:16 bb3:16 c4:16 d4:16 bb3:16 d4:16 c4:16 bb3:16
      | a3:16 g3:16 a3:16 b3:16 c4:16 d4:16 e4:16 f4:16 g4:16 f4:16 g4:16 a4:16 f4:16 a4:16 g4:16 f4:16 | e4:q r:q r:16 c5:16 b4:16 a4:16 g4:16 f4:16 e4:16 d4:16
      | c4:16 d4:16 c4:16 bb3:16 c4:16 a3:16 bb3:16 c4:16 f3:16 g3:16 f3:16 e3:16 d3:16 c3:16 b2:16 a2:16 | g2:16 a3:16 g3:16 f3:16 e3:16 d3:16 c3:16 bb2:16 a2:16 bb3:16 a3:16 g3:16 f3:16 e3:16 d3:16 c3:16
      | b2:16 g2:16 a2:16 b2:16 c3:16 d3:16 e3:16 f3:16 g3:16 f3:16 g3:16 a3:16 f3:16 a3:16 g3:16 f3:16 | e3:8 f3:16 g3:16 a3:8 c3:8 d3:8 e3:16 f3:16 g3:8 g2:8
      | c3:w |`,
  },
  {
    id: 'sinfonia-2',
    title: 'Sinfonía n.º 2 en Do menor',
    source: 'J. S. Bach, Sinfonía a tres voces n.º 2 en Do menor, BWV 788 (1723). Mutopia Project (bwv788, dominio público); Mutopia no indica la edición de origen. Comprobada con su MIDI y con la edición independiente de Knute Snortum (bach-15-sinfonias): coinciden salvo en los adornos y en una nota de los compases 16 y 18, donde se sigue a Mutopia. Sin los adornos (mordentes y trinos): se tocan las notas escritas. Las voces que comparten pentagrama se escriben como acordes, con ligaduras en la nota que se sostiene.',
    clef: 'treble',
    time: '12/8',
    meter: 6,
    key: 'Cm',
    leftTreble: [],
    score: `
      | c5:8 g4:8 eb5:8 eb5:8 c5:8 g5:8 g5:qd g4:qd | c5:8 d5:8 eb5:8 f5:8 g5:8 ab5:8 b4:8 ab5:8 g5:8 f5:8 eb5:8 d5:8
      | c4+eb5~:8 g3+eb5~:8 eb4+eb5:8 eb4+c5~:8 c4+c5~:8 g4+c5~:8 g4~+c5:8 g4~+b4:8 g4+c5:8 g3~+d5:8 g3~+eb5:8 g3+f5:8 | c4+eb5:8 d4+f5:8 eb4+eb5:8 f4+d5:8 g4+eb5:8 ab4+c5:8 b3+g5~:8 ab4+g5~:8 g4+g5~:8 f4+g5~:8 eb4+g5~:8 d4+g5~:8
      | eb4+g5:q g5:8 c5:q eb5:8 f4~:16 c4+f4~:16 d4+f4~:16 eb4+f4:16 f4:16 g4:16 ab4:16 bb4:16 ab4:16 g4:16 f4:16 eb4:16 | d4:q f5:8 bb4:q d5:8 eb4~:16 bb3+eb4~:16 c4+eb4~:16 d4+eb4:16 eb4:16 f4:16 g4:16 ab4:16 g4:16 f4:16 eb4:16 d4:16
      | c4+eb5~:q eb5~:qd c5+eb5~:8 bb4+eb5:h:~ bb4+eb5~:8 c5+eb5~:8 | ab4~+eb5:q ab4~+f5:8 ab4+d5~:q bb4+d5~:8 g4~+d5:8 g4~+g5:16 g4+f5:16 eb5:16 d5:16 c5:16 d5:16 c5:16 bb4:16 a4:16 g4:16
      | f#4:8 a5:16 g5:16 f#5:16 e5:16 d5:16 eb5:16 d5:16 c5:16 bb4:16 a4:16 bb4~:qd g4+bb4:qd | f#4+a4~:8 e4+a4~:8 d4+a4:8 c5+f#5~:8 bb4+f#5~:8 a4+f#5:8 bb4+g5~:8 c5+g5~:8 bb4+g5:8 a4:8 bb4:8 g4:8
      | d5:8 c5:8 bb4:8 a4:8 g4:8 f#4:8 g4~:8 d4+g4:8 bb4:8 d4~+bb4:8 d4+g4:8 d5:8 | a4+d5~:q d5:8 d4~+f#4:q d4:8 g4~:8 g4+a4:8 bb4:8 c5:8 d5:8 eb5:8
      | f#4:8 eb5:8 d5:8 c5:8 bb4:8 a4:8 g4+bb4~:8 d4+bb4:8 bb4:8 bb4:8 g4:8 d5:8 | eb4~:16 eb4~+g4:16 eb4~+a4:16 eb4+bb4:16 c5:16 d5:16 eb5:16 f5:16 eb5:16 d5:16 c5:16 bb4:16 f4+a4~:8 c4+a4:8 a4:8 a4:8 f4:8 c5:8
      | d4~:16 d4~+f4:16 d4~+g4:16 d4+a4:16 bb4:16 c5:16 d5:16 eb5:16 d5:16 c5:16 bb4:16 a4:16 eb4+g4~:8 bb3+g4:8 g4:8 g4:8 eb4:8 g4+bb4:8 | d4+f4~:8 bb3+f4:8 f4:8 f4:8 d4:8 g4+bb4:8 c4+eb4~:8 d4+eb4:8 eb4:8 f4:8 g4:8 f4+a4:8
      | bb3+d4:q d5:8 bb4~:q g4+bb4~:8 eb4~+bb4:q eb4~+eb5:8 eb4+c5~:q a4+c5~:8 | f#4+c5~:8 c5~+d5:16 c5~:16 bb4+c5~:16 a4+c5:16 g4+bb4~:16 a4+bb4~:16 g4+bb4~:16 f4+bb4~:16 eb4+bb4~:16 d4+bb4~:16 eb4~+bb4:8 eb4~+a4:8 eb4~+g4:8 eb4+f#4~:8 a3+f#4~:8 c4+f#4:8
      | bb3~+g4:8 bb3+d4:8 bb4:8 bb4:8 g4:8 db5:8 db5~:q bb4+db5~:8 g4+db5~:q bb4+db5~:8 | e4~+db5:8 e4+bb4:8 e5:8 e5:8 c5:8 g5:8 ab5~:16 f5+ab5~:16 eb5+ab5~:16 db5+ab5~:16 c5+ab5~:16 bb4+ab5~:16 ab4+ab5~:16 bb4+ab5~:16 ab4+ab5~:16 g4+ab5~:16 f4+ab5~:16 eb4+ab5~:16
      | d4+ab5~:8 bb3+ab5~:8 f4+ab5~:8 f4~+ab5:16 f4+bb5:16 d4~+ab5:16 d4+g5:16 ab4~+f5:16 ab4+eb5:16 ab4~+d5:16 ab4~+eb5:16 ab4~+d5:16 ab4~+c5:16 ab4~+bb4:16 ab4~+c5:16 ab4~+d5:16 ab4~+eb5:16 ab4~+f5:16 ab4~+g5:16 ab4~+ab5:16 ab4~+bb5:16 | ab4~+c6:16 ab4+bb5:16 f4~+ab5:16 f4+g5:16 d5~+f5:16 d5+eb5:16 d5~+f5:16 d5+g5:16 bb4~+ab5:16 bb4+c6:16 d5~+bb5:16 d5+ab5:16 eb5+g5:hd:~
      | eb5+g5~:8 c5~+g5:8 c5~+g5:8 c5~+g5:8 c5+eb5:8 eb5+c6:8 d5+f5:hd:~ | d5+f5~:8 b4~+f5:8 b4~+f5:8 b4~+f5:8 b4+d5:8 d5+b5:8 c5+eb5:hd:~
      | c5~+eb5:8 c5~+ab5:16 c5+g5:16 f5:16 eb5:16 d5:16 eb5:16 d5:16 c5:16 b4:16 a4:16 b4~:8 g4+b4~:16 f4+b4~:16 eb4+b4~:16 d4+b4:16 c4+c5~:16 d4+c5~:16 c4+c5~:16 bb3+c5~:16 ab3+c5~:16 g3+c5:16 | ab3+f5~:q ab4+f5~:q f4+f5~:8 b4+f5~:q g4+f5:8 c5+eb5~:8 ab4~+eb5:8 ab4~+d5:8 ab4~+f5:8
      | ab4+b4~:8 g4+b4~:8 f4+b4:8 eb4+c5~:8 d4+c5~:8 c4+c5:8 f4+d5:q eb4+c5~:8 d4~+c5:q d4+b4:8 | eb4+c5:q g5:8 c5:q eb5:8 ab4~:16 c4+ab4~:16 d4+ab4~:16 eb4+ab4:16 f4:16 g4:16 ab4:16 bb4:16 ab4:16 g4:16 f4:16 eb4:16
      | d4:8 r:8 d4+f5:8 d4+bb4~:8 bb3+bb4:8 f4+d5:8 eb4~+g4:16 eb4+bb4:16 bb3~+c5:16 bb3+d5:16 g4~+eb5:16 g4+f5:16 g4~+g5:16 g4+ab5:16 eb4~+g5:16 eb4+f5:16 bb4~+eb5:16 bb4+d5:16 | ab4+c5~:qd c5~:q ab4+c5~:8 g4+c5:h:~ g4+c5~:8 ab4+c5~:8
      | f4~+c5:qd f4~+b4:8 f4~+c5:8 f4~+d5:8 f4+g4~:16 g3+g4~:16 a3+g4~:16 b3+g4~:16 c4+g4~:16 d4+g4~:16 eb4+g4~:16 d4+g4~:16 c4+g4~:16 d4+g4~:16 eb4+g4~:16 f4+g4~:16 | g4~:16 g4~+b4:16 g4~+c5:16 g4+d5:16 eb5:16 f5:16 g5:8 eb4+c5:8 d4+b4:8 e4+c5:hd |`,
    left: `
      | c3:qd c4:qd b3:8 a3:8 g3:8 f4:8 eb4:8 d4:8 | eb4:q c4:8 ab3:q f3:8 g3:q a3:8 b3:q g3:8
      | c4:q r:w r:q | r:w r:h
      | c4:8 g3:8 eb4:8 eb4:8 c4:8 g4:8 ab3:qd r:q r:8 | bb3:8 f3:8 d4:8 d4:8 bb3:8 f4:8 g3:qd r:q r:8
      | ab3:8 eb3:8 c4:8 c4:8 ab3:8 eb4:8 g3:8 eb3:8 bb3:8 bb3:8 g3:8 eb4:8 | f3:8 g3:8 ab3:8 bb3:8 c4:8 d4:8 eb3:qd eb4:qd
      | d4:qd f#3:qd g3:8 d3:8 bb3:8 bb3:8 g3:8 d4:8 | d4:qd d3:qd g3:8 a3:8 bb3:8 c4:8 d4:8 eb4:8
      | f#3:8 eb4:8 d4:8 c4:8 bb3:8 a3:8 bb3:qd g3:qd:~ | g3:8 f#3:8 g3:8 a3:8 bb3:8 c4:8 bb3:8 c4:8 bb3:8 a3:8 bb3:8 g3:8
      | d4:8 c4:8 bb3:8 a3:8 g3:8 f#3:8 g3:q d4:8 g3:q bb3:8 | c3:q r:h r:q c4:8 f3:q a3:8
      | bb2:q r:h bb2:hd:~ | bb2:w:~ bb2:8 a2:qd:~
      | a2:8 d3:16 c3:16 bb2:16 a2:16 g2:16 a2:16 g2:16 f2:16 eb2:16 d2:16 c2:8 eb3:16 d3:16 c3:16 bb2:16 a2:16 bb2:16 a2:16 g2:16 f#2:16 e2:16 | d2:qd r:8 r:16 g2:16 a2:16 bb2:16 c3:16 bb2:16 c3:16 d3:16 eb3:16 c3:16 d3:16 eb3:16 d3:16 c3:16 bb2:16 a2:16
      | g2:q r:h r:8 bb3:16 ab3:16 g3:16 f3:16 e3:16 f3:16 e3:16 d3:16 c3:16 bb2:16 | ab2:16 f3:16 e3:16 d3:16 c3:16 bb2:16 ab2:16 bb2:16 ab2:16 g2:16 f2:16 e2:16 f2:q r:h
      | r:w g4:8 f4:q eb4:8 | d4:q ab4:8 g4:q f4:8 eb4:16 g3:16 ab3:16 bb3:16 c4:16 d4:16 eb4:16 f4:16 eb4:16 d4:16 c4:16 bb3:16
      | ab3:hd:~ ab3:16 f3:16 g3:16 a3:16 b3:16 c4:16 d4:16 eb4:16 d4:16 c4:16 b3:16 a3:16 | g3:hd:~ g3:16 eb3:16 f3:16 g3:16 a3:16 b3:16 c4:16 d4:16 c4:16 bb3:16 ab3:16 g3:16
      | f3:w:~ f3:8 eb3:qd:~ | eb3:16 g3:16 f3:16 eb3:16 d3:16 c3:16 b2:16 c3:16 b2:16 a2:16 g2:16 f2:16 eb2:qd f2:qd
      | g2:qd a2:qd b2:8 g2:8 c3:8 ab2:8 f2:8 g2:8 | c3:8 g2:8 eb3:8 eb3:8 c3:8 g3:8 f3:8 c3:8 ab3:8 ab3:8 f3:8 c4:8
      | bb3~:8 f3+bb3:8 r:w r:q | f3:8 c3:8 ab3:8 ab3:8 f3:8 c4:8 eb3:8 c3:8 g3:8 g3:8 eb3:8 c4:8
      | d3:8 eb3:8 f3:8 g3:8 a3:8 b3:8 eb3:hd:~ | eb3:16 g3:16 f3:16 eb3:16 d3:16 c3:16 g3:q g2:8 c2:hd |`,
  },
  {
    id: 'arabesque-1',
    title: 'Arabesque n.º 1',
    source: 'C. Debussy, Première Arabesque, L. 66 n.º 1 (1888–1891). Mutopia Project (n.º 1777, dominio público), según la edición de Durand et Fils (1904). Comprobada con su MIDI. Cambia de armadura como la edición (Mi, La, Do y otra vez Mi mayor) y lleva un compás de 2/4 (el 94). Las voces que comparten pentagrama se escriben como acordes, con ligaduras en la nota que se sostiene; algunas notas que la edición cruza de pentagrama van en el de la mano que las escribe la edición en su pentagrama.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    key: 'E',
    expression: 'Andantino con moto',
    leftTreble: [1, 15, 16, 17, 32, 36, 38, 43, 59, 67, 68, 69, 70, 71, 85, 86, 87, 89, 105, 106],
    changes: {"39": {"key": "A"}, "63": {"key": "C"}, "71": {"key": "E"}, "94": {"time": "2/4"}, "95": {"time": "4/4"}},
    score: `
      | c#4:8t r:qt c#5:8t e5:8t f#5:8t g#5:8t d#5:8t b4:8t r:qt b3:8t | a3:8t r:qt a4:8t c#5:8t d#5:8t e5:8t b4:8t g#4:8t r:qt g#3:8t
      | r:q c#5~:8t f#4+c#5~:8t a4~+c#5:8t a4+f#5:q c#5~:8t f#4+c#5~:8t a4+c#5:8t:~ | a4+c#5:q c#5~:8t f#4+c#5~:8t a4~+c#5:8t a4+f#5:q a5~:8t a4+a5~:8t c#5+a5~:8t
      | a5:q a5:h:~ a5:8t g#5:8t f#5:8t | r:q e5:8t f#5:8t c#5:8t e5:8t b4:8t c#5:8t g#4:8t b4:8t f#4:8t
      | g#4:8t e4:8t g#4:8t d#4:h c#4:q | b3:8 r:8 e5:8t f#5:8t c#5:8t e5:8t b4:8t c#5:8t g#4:8t b4:8t f#4:8t
      | g#4:8t e4:8t g#4:8t d#4:h c#4:q | b3:8t a3:8t b3:8t c#4:qd e4:8 d#4:8 e4:8
      | c#4:q g#4:h e4:q | d#4:8t c#4:8t d#4:8t e4:qd g#4:8 f#4:8 g#4:8
      | e4:q c#5:h a#4:8t c#5:8t a#4:8t | g#4:q e5:h c#5:8t e5:8t c#5:8t
      | g#5:qd f#5:8 g#5:qd f#5:8 | g#5:qd f#5:8 g#5:8 f#5:q g#5:8
      | a5~:q c#5+a5~:8t e5+a5~:8t f#5+a5:8t g#5~:8t d#5+g#5~:8t b4+g#5~:8t g#5:q | f#5~:q a4+f#5~:8t c#5+f#5~:8t d#5+f#5:8t e5~:8t b4+e5~:8t g#4+e5~:8t e5:q
      | d#5:h e5:q g#5:8 b5:8 | d#5:h:~ d#5:8 c#5:8 e5:8 g#5:8
      | b4:h:~ b4:8 a4:8 c#5:8 e5:8 | g#4:h r:8t a4:8t c#5:8t e5:8t g#5:8t f#5:8t
      | d#5:q g#4:q r:8 f#4:8 a4:8 c#5:8 | e4:h r:8t f#4:8t a4:8t c#5:8t e5:8t d5:8t
      | g#4:q f#4:h d4:q | c#4~:qt e3+c#4~:8t g3+c#4~:8t a3+c#4~:8t b3+c#4~:8t a3+c#4~:8t e3+c#4~:8t g3+c#4~:8t a3+c#4~:8t b3+c#4~:8t a3+c#4~:8t
      | g3~+c#4:q g3~+c#4:q g3~+e4:q g3+c#4:q | f#4~:q a3+f#4~:8t b3+f#4~:8t c#4+f#4~:8t b3+f#4~:8t a3+f#4~:8t b3+f#4~:8t c#4+f#4~:8t b3+f#4~:8t a3+f#4~:8t
      | c#4~+f#4:q c#4+f#4:q d#4~+a4:q d#4~+f#4:q | d#4~+b4:q d#4+g#4:q e4~+b4:q e4+g#4:q
      | a4+c#5:h:~ a4~+c#5~:8t e4+a4~+c#5~:8t f#4+a4~+c#5~:8t a4~+c#5~:8t g#4+a4~+c#5~:8t f#4+a4~+c#5~:8t | e4~+a4+c#5:q e4+f#4+a4:q g#4+b4:q a4+c#5:q
      | a4+c#5:h:~ a4~+c#5~:8t e4+a4~+c#5~:8t f#4+a4~+c#5~:8t a4~+c#5~:8t g#4+a4~+c#5~:8t f#4+a4~+c#5~:8t | e4~+a4+c#5:q e4~+f#4+a4~:8t c#4+e4~+a4~:8t e4+a4:8t g#4+b4~:8t d#4+b4~:8t f#4+b4:8t a4+c#5~:8t e4+c#5~:8t g#4+c#5:8t
      | b4+d#5~:8t f#4+d#5~:8t a4+d#5:8t c#5+e5~:8t g#4+e5~:8t b4+e5:8t d#5+f#5~:8t a4+f#5~:8t c#5+f#5:8t e5+g#5~:8t b4+g#5~:8t d#5+g#5:8t | f#5+a5~:8t c#5+a5~:8t e5+a5:8t g#5+b5~:8t d#5+b5~:8t f#5+b5:8t a5+c#6~:8t e5+c#6~:8t g#5+c#6:8t b5+d#6~:8t f#5+d#6~:8t a5+d#6:8t
      | g#5~+b5~+f#6:h g#5+b5+e6:h | e5~:w
      | a4~+e5:8t a4~+d5:8t a4~+e5:8t a4~+c#5:qd a4+b4:8 g#4~+b4:8 g#4+c#5:8 | f#4+a4:q d#4~+f#4:h d#4+g#4:q
      | g#3~+d4~+f#4:8 g#3+d4+e4:8 b4~+d5~+f#5:h b4+d5+e5:q | a3~+c#4~+f#4:8 a3+c#4+e4:8 a4~+c#5~+g#5:qd a4~+c#5~+b5:8 a4~+c#5~+a5:8 a4+c#5+f#5:8
      | a4~+e5:8t a4~+d5:8t a4~+e5:8t a4~+c#5:qd a4+b4:8 g#4~+b4:8 g#4+c#5:8 | e4~+a4:q e4+f#4~:q d#4~+f#4:8 d#4+f#4:8 c#4~+f#4:8 c#4+g#4:8
      | b3~+f#4:8t b3~+e4:8t b3:8t a3+c#4:h a3+c#4+e4:q | a3+b3~+e4~:q g#3+b3+e4:h r:q
      | d3:8t f#3:8t a3:8t c#4:8t b3:8t a3:8t g#3:8t b3:8t d4:8t f#4:8t e4:8t d4:8t | c#4:8t e4:8t g#4:8t b4:8t a4:8t g#4:8t f#4:8t a4:8t c#5:8t e5:8t d5:8t c#5:8t
      | b4:8t d5:8t f#5:8t a5~:q b4~+d5~+a5:8 b4+d5+g#5:8 g#4~+d5~+f#5:8 g#4+d5+e5:8 | a4~+c#5~+f#5:8 a4~+c#5~+e5:8 a4~+c#5~+d5:8 a4+c#5:8 a4~+d5:8 a4~+c#5:8 a4~+b4:8 a4:8
      | d3:8t f#3:8t a3:8t c#4:8t b3:8t a3:8t g#3:8t b3:8t d4:8t f#4:8t e4:8t d4:8t | c#4:8t e4:8t g#4:8t b4:8t a4:8t g#4:8t f#4:8t a4:8t c#5:8t e5:8t d5:8t c#5:8t
      | b4:8t d5:8t f#5:8t a5~:q b4~+d5~+a5:8 b4~+d5~+g#5:8 b4~+d5~+f#5:8 b4+d5+g#5:8 | b4:8t d5:8t f#5:8t a5~:q b4~+d5~+a5:8 b4~+d5~+g#5:8 b4~+d5~+f#5:8 b4+d5+g#5:8
      | g#4~+e5:8t g#4~+d5:8t g#4~+e5:8t g#4+c#5~:q f#4~+c#5:8 f#4+b4:8 f4~+b4:8 f4+c#5:8 | e4~+a4:q e4+f#4~:q d#4~+f#4:q d#4+g#4:q
      | g#3~+d4~+f#4:8 g#3+d4+e4:8 b4~+d5~+f#5:h b4+d5+e5:q | a3~+c#4~+f#4:8 a3+c#4+e4:8 a4~+c#5~+g#5:qd a4~+c#5~+b5:8 a4~+c#5~+a5:8 a4+c#5+f#5:8
      | a4~+e5:8t a4~+d5:8t a4~+e5:8t a4~+c#5:qd a4+b4:8 g#4~+b4:8 g#4+c#5:8 | e4~+a4:q e4+g#4~:q d#4~+g#4:8 d#4+f#4:8 c#4~+f#4:8 c#4+g#4:8
      | b3~+f#4:8t b3~+e4:8t b3:8t a3+c#4:h a3+c#4+e4:q | a3+b3~+e4~:q g#3+b3+e4:h r:q
      | g3~+c4~+g4:8t g3~+c4~+f4:8t g3+c4+g4:8t a3+c4+e4:h f3+b3+d4:q | e3+a3+c4:q d3+f3+g3:h e3+a3+c4:q
      | f3+b3+d4:q a3+c4+f4:q g3+c4+g4:q c4~+f4~+a4:8 c4+f4+c5:8 | f4~+b4+d5:h f4+g4:h
      | c5~+g5:8t c5~+f5:8t c5~+g5:8t c5~+e5:h c5~+d5:q | c5~+e5:h c5+f5:h
      | c5~+g5:8t c5~+f5:8t c5~+g5:8t c5~+e5:h c5~+g5:q | c5~+g#5:8t c5~+f#5:8t c5~+g#5:8t c5+e5~:q c#5~+e5:q c#5+g#5:q
      | a5~:q c#5+a5~:8t e5+a5~:8t f#5+a5:8t g#5~:8t d#5+g#5~:8t b4+g#5~:8t g#5:q | f#5~:q a4+f#5~:8t c#5+f#5~:8t d#5+f#5:8t e5~:8t b4+e5~:8t g#4+e5~:8t e5:q
      | r:q c#5~:8t f#4+c#5~:8t a4~+c#5:8t a4+f#5:q c#5~:8t f#4+c#5~:8t a4+c#5:8t:~ | a4+c#5:q c#5~:8t f#4+c#5~:8t a4~+c#5:8t a4+f#5:q a5~:8t a4+a5~:8t c#5+a5~:8t
      | a5:q a5:h:~ a5:8t g#5:8t f#5:8t | r:q e5:8t f#5:8t c#5:8t e5:8t b4:8t c#5:8t g#4:8t b4:8t f#4:8t
      | g#4:8t e4:8t g#4:8t d#4:h c#4:q | b3:8 r:8 e5:8t f#5:8t c#5:8t e5:8t b4:8t c#5:8t g#4:8t b4:8t f#4:8t
      | g#4:8t e4:8t g#4:8t d#4:h c#4:q | b3:8t a3:8t b3:8t c#4:qd e4:8 d#4:8 e4:8
      | c#4:q g#4:h e4:q | d#4:8t c#4:8t d#4:8t e4:qd g#4:8 f#4:8 g#4:8
      | e4:q c#5:h a#4:8t c#5:8t a#4:8t | g#4:q e5:h c#5:8t e5:8t c#5:8t
      | g#5:qd f#5:8 g#5:qd f#5:8 | g#5:qd f#5:8 g#5:8 f#5:q g#5:8
      | a5~:q c#5+a5~:8t e5+a5~:8t f#5+a5:8t g#5~:8t d#5+g#5~:8t b4+g#5~:8t g#5:q | f#5~:q a4+f#5~:8t c#5+f#5~:8t d#5+f#5:8t e5~:8t b4+e5~:8t g#4+e5~:8t e5:q
      | a5:q e5~+b5:8 e5+c#6:8 a5:8 g#5:8 d#5~+a5:8 d#5+g#5~:8 | c#5~+g#5:q c#5+f#5~:q b4~+f#5:q b4+e5~:q
      | e5:8 d5:8 a4~+e5:8 a4+f#5:8 d5:8 c#5:8 g#4~+d5:8 g#4+c#5~:8 | f#4~+c#5:q f#4+b4~:q e4~+b4:q e4+a4~:q
      | d4~+a4:8 d4~+g#4:8 d4~+a4:8 d4+g#4:8 c#4~+c#5:8 c#4~+a4:8 c#4+f#4~:q | b3~+f#4:8 b3~+e4:8 b3~+f#4:8 b3+e4:8
      | a4:h:~ a4~:8t e4+a4~:8t a4~:8t a4~+b4:8t a4~+c#5:8t a4~+e5:8t | a4~+a5:8t a4~+b5:8t a4~+c#6:8t a4~+e6:8t a4~+c#6:8t a4~+b5:8t a4~+a5:8t a4~+e5:8t a4~+c#5:8t a4~+b4:8t a4~:8t e4+a4:8t
      | g#4:q:~ g#4:8t:~ g#4~:8t d#4+g#4~:8t g#4~:8t g#4~+b4:8t g#4~+d#5:8t g#4~+g#5:8t g#4~+b5:8t g#4+b4:8t | f#4:q:~ f#4:8t:~ f#4~:8t d#4+f#4~:8t f#4~+a4:8t f#4~+b4:8t f#4~+d#5:8t f#4~+a5:8t f#4~+b5:8t f#4+b4:8t
      | e4:q e6:8t f#6:8t c#6:8t e6:8t b5:8t c#6:8t g#5:8t b5:8t f#5:8t | g#5:8t e5:8t g#5:8t d#5:h c#5:q
      | b4:q e5:8t f#5:8t c#5:8t e5:8t b4:8t c#5:8t g#4:8t b4:8t f#4:8t | g#4:8t e4:8t g#4:8t d#4:h c#4:q
      | r:h r:8t e4:8t b3:8t r:8t f#4:8t c#4:8t | r:8t b4:8t e4:8t r:8t c#5:8t g#4:8t r:8t e5:8t b4:8t r:8t f#5:8t c#5:8t
      | r:8t b5:8t e5:8t r:8t c#6:8t g#5:8t r:8t e6:8t b5:8t r:8t f#6:8t c#6:8t | e6+g#6:q e6+g#6:h e6+g#6:q
      | e4:q r:h r:q |`,
    left: `
      | c#4:8t e4:8t a4:8t r:h g#4:8t d#4:8t b3:8t | a3:8t c#4:8t f#4:8t r:h e4:8t b3:8t g#3:8t
      | f#3~:8t f#3~+a3:8t f#3~+c#4:q f#3:8t e3~:8t e3~+a3:8t e3~+c#4:q e3:8t | d#3~:8t d#3~+a3:8t d#3~+c#4:q d#3:8t c#3~:8t c#3~+a3:8t c#3~+e4:q c#3:8t
      | b2:8t f#3:8t a3:8t c#4:8t d#4:8t f#4:8t a4:8t c#5:8t d#5:8t c#5:8t b4:8t a4:8t | e2:8 b2:8 e3:8 g#3:8 b3:8 g#3:8 e3:8 b2:8
      | e2:8 c#3:8 e3:8 g#3:8 c#4:8 g#3:8 e3:8 b2:8 | e2:8 b2:8 e3:8 g#3:8 b3:8 g#3:8 e3:8 b2:8
      | e2:8 c#3:8 e3:8 g#3:8 c#4:8 g#3:8 e3:8 b2:8 | f#2:8 c#3:8 e3:8 f#3:8 a3:8 f#3:8 e3:8 c#3:8
      | g#2:8 c#3:8 e3:8 g#3:8 b3:8 g#3:8 e3:8 c#3:8 | a2:8 e3:8 f#3:8 a3:8 c#4:8 a3:8 f#3:8 e3:8
      | a#2:8 e3:8 g#3:8 c#4:8 c#3:8 f#3:8 a#3:8 e4:8 | e3:8 a#3:8 c#4:8 g#4:8 f#3:8 c#4:8 e4:8 a#4:8
      | a#3:8 e4:8 g#4:8 c#5:8 c#4:8 f#4:8 a#4:8 e5:8 | a#3:8 e4:8 g#4:8 c#5:8 c#4:8 f#4:8 a#4:8 e5:8
      | c#4:8t e4:8t a4:8t r:h g#4:8t d#4:8t b3:8t | a3:8t c#4:8t f#4:8t r:h e4:8t b3:8t g#3:8t
      | f##3:8t c#4:8t d#4:8t a#4:8t d#4:8t c#4:8t g#3:8t c#4:8t e4:8t b4:8t e4:8t c#4:8t | f##3:8t c#4:8t d#4:8t a#4:8t d#4:8t c#4:8t e3:8t a3:8t c#4:8t g#4:8t c#4:8t a3:8t
      | d#3:8t a3:8t b3:8t f#4:8t b3:8t a3:8t c#3:8t f#3:8t a3:8t e4:8t a3:8t f#3:8t | b#2:8t f#3:8t g#3:8t d#4:8t g#3:8t f#3:8t c#3:8t f#3:8t a3:8t e4:8t a3:8t f#3:8t
      | b#2:8t f#3:8t g#3:8t d#4:8t g#3:8t f#3:8t b2:8t f#3:8t a3:8t d4:8t a3:8t f#3:8t | b2:8t e3:8t g#3:8t d4:8t g#3:8t e3:8t b2:8t f#3:8t a3:8t d4:8t a3:8t f#3:8t
      | b2:8t e3:8t g#3:8t d4:8t g#3:8t e3:8t e2:8t b2:8t e3:8t f#3:8t g#3:8t b3:8t | a1:8t a2:hd:~ a2:qt:~
      | a2:w | d2:8 a2:8 f#3:hd
      | b1:8 b2:8 f#3:8 a3:8 b3:q r:q | g#1:8 g#2:8 e3:8 g#3:8 b3:q r:q
      | f#1:8t f#2:8t c#3:8t e3:8t f#3:8t a3:8t c#4:8t r:8t r:8t r:q | r:h d#4:q c#4:q
      | f#1:8t f#2:8t c#3:8t e3:8t f#3:8t a3:8t c#4:8t r:8t r:8t r:q | r:h f#3:h
      | b2:q f#3:q a3:q b3:q | d#4:q f#4:q a4:q b4:q
      | e1:8 e2:8 b2:8 e3:8 g#3:8 b3:8 e4:8 g#4:8 | r:h e4:h
      | b3+f#4~:8 c#4+f#4~:8 d4+f#4:h e3+d4:q | f#3+c#4:q b2+a3:hd
      | e2+b2:q g#3~+d4~+f#4:h g#3+d4+e4:q | a2+e3:q e3+a3+c#4+e4:hd
      | b3+f#4~:8 c#4+f#4~:8 d4~+f#4:h d4+f4:q | f#3+c#4:q b2+a3:h a2+d#3:q
      | g#2+e3:q f#2+e3:h b1+b2:q | e2+b2:h e2:q e3:q
      | r:q f#2:h e2:q | r:q a1+a2:h d2+d3:q
      | r:q b1+b2:q f#3+b3+d4+f#4:q e2+e3:q | a1+a2:q e3:q f#4:8 e4:8 d4:8 c#4:8
      | r:q f#2:h e2:q | r:q a1+a2:h d2+d3:q
      | r:q b1+b2:8 r:8 f#3+b3+d4+f#4:h | r:q d2+d3:8 r:8 f#3+b3+d4+f#4:h
      | e3+d4~:h f#3+d4~:q g#3+d4:q | a3+c#4:h b2+a3:h
      | e2+b2:q g#3~+d4~+f#4:h g#3+d4+e4:q | a2+e3:q e3+a3+c#4+e4:hd
      | b3+f#4~:8 c#4+f#4~:8 d4~+f#4:h d4+f4:q | f#3+c#4:h b2+a3:q a2+d#3:q
      | g#2+e3:q f#2+e3:h b1+b2:q | e2+b2:h e2:q e3:q
      | e2+c3:q f2+c3:h g2:q | a2:q b2:h a2:q
      | g2:q f2:q e2:q d2+d3:q | g1:8 g2:8 d3:8 f3:8 g3:8 b3:8 d4:8 f4:8
      | e4+g4:h f4+a4:h | g4+bb4:h f4+a4:h
      | e4~+g4:w | e4+g#4:hd:~ e4+g#4~:8 d#4+g#4:8
      | c#4:8t e4:8t a4:8t r:h g#4:8t d#4:8t b3:8t | a3:8t c#4:8t f#4:8t r:h e4:8t b3:8t g#3:8t
      | f#3~:8t f#3~+a3:8t f#3~+c#4:q f#3:8t e3~:8t e3~+a3:8t e3~+c#4:q e3:8t | d#3~:8t d#3~+a3:8t d#3~+c#4:q d#3:8t c#3~:8t c#3~+a3:8t c#3~+e4:q c#3:8t
      | b2:8t f#3:8t a3:8t c#4:8t d#4:8t f#4:8t a4:8t c#5:8t d#5:8t c#5:8t b4:8t a4:8t | e2:8 b2:8 e3:8 g#3:8 b3:8 g#3:8 e3:8 b2:8
      | e2:8 b2:8 e3:8 g#3:8 c#4:8 g#3:8 e3:8 b2:8 | e2:8 b2:8 e3:8 g#3:8 b3:8 g#3:8 e3:8 b2:8
      | e2:8 b2:8 e3:8 g#3:8 c#4:8 g#3:8 e3:8 b2:8 | f#2:8 c#3:8 e3:8 f#3:8 a3:8 f#3:8 e3:8 c#3:8
      | g#2:8 c#3:8 e3:8 g#3:8 b3:8 g#3:8 e3:8 c#3:8 | a2:8 e3:8 f#3:8 a3:8 c#4:8 a3:8 f#3:8 e3:8
      | a#2:8 e3:8 g#3:8 c#4:8 c#3:8 f#3:8 a#3:8 e4:8 | e3:8 a#3:8 c#4:8 g#4:8 f#3:8 c#4:8 e4:8 a#4:8
      | a#3:8 e4:8 g#4:8 c#5:8 c#4:8 f#4:8 a#4:8 e5:8 | a#3:8 e4:8 g#4:8 c#5:8 c#4:8 f#4:8 a#4:8 e5:8
      | c#4:8t e4:8t a4:8t r:h g#4:8t d#4:8t b3:8t | a3:8t c#4:8t f#4:8t r:h e4:8t b3:8t g#3:8t
      | c#4~:8t c#4~+e4:8t c#4~+a4:8t c#4~+c#5:8t c#4~+a4:8t c#4+e4:8t b3~:8t b3~+d#4:8t b3~+g#4:8t b3~+b4:8t b3~+g#4:8t b3+d#4:8t | a3~:8t a3~+c#4:8t a3~+f#4:8t a3~+a4:8t a3~+f#4:8t a3+c#4:8t g#3~:8t g#3~+b3:8t g#3~+e4:8t g#3~+g#4:8t g#3~+e4:8t g#3+b3:8t
      | f#3~:8t f#3~+a3:8t f#3~+d4:8t f#3~+f#4:8t f#3~+d4:8t f#3+a3:8t e3~:8t e3~+g#3:8t e3~+c#4:8t e3~+e4:8t e3~+c#4:8t e3+g#3:8t | d3~:8t d3~+f#3:8t d3~+b3:8t d3~+d4:8t d3~+b3:8t d3+f#3:8t c#3~:8t c#3~+e3:8t c#3~+a3:8t c#3~+c#4:8t c#3~+a3:8t c#3+e3:8t
      | b2~:8t b2~+e#3:8t b2~+g#3:8t b2~+b3:8t b2~+g#3:8t b2+e#3:8t a2~:8t a2~+c#3:8t a2~+f#3:8t a2~+a3:8t a2~+f#3:8t a2+c#3:8t | g#2~:8t g#2~+b2:8t g#2~+e3:8t g#2~+g#3:8t g#2~+e3:8t g#2+b2:8t
      | f#2:8t c#3:8t e3:8t f#3:8t a3:8t b3:8t c#4:8t r:8t r:8t r:q | r:w
      | b1:8t b2:8t d#3:8t g#3:8t b3:8t r:h r:8t | b1:8t b2:8t d#3:8t a3:8t b3:8t r:h r:8t
      | e2:8 b2:8 e3:8 g#3:8 b3:8 g#3:8 e3:8 b3:8 | e2:8 c#3:8 e3:8 g#3:8 c#4:8 g#3:8 e3:8 c#3:8
      | e2:8 b2:8 e3:8 g#3:8 b3:8 g#3:8 e3:8 b3:8 | e2:8 c#3:8 e3:8 g#3:8 c#4:8 g#3:8 e3:8 c#3:8
      | e2~:8t e2~+b3:8t e2+e3:8t b2~:8t b2~+c#4:8t b2+g#3:8t e3:q g#3:q | e3:q b3:q e4:q g#4:q
      | e4:q b4:q e5:q g#5:q | e5+b5:q e5+b5:h e5+b5:q
      | e2+e3:q r:h r:q |`,
  },
  {
    id: 'nocturno-9-2',
    title: 'Nocturno Op. 9 n.º 2',
    source: 'F. Chopin, Nocturno en Mi bemol mayor, Op. 9 n.º 2 (1830–1832). Mutopia Project (n.º 1590, CC BY-SA 3.0), según la edición de G. Schirmer (Nueva York, 1881). Comprobada con su MIDI. El compás 1 es aquí la anacrusa: la numeración va uno por delante de la edición. Sin los trinos, mordentes y grupetos: se toca la nota principal; las notas de adorno escritas (el final de los trinos, las acciaccaturas) sí se tocan. Las voces que comparten pentagrama se escriben como acordes, con ligaduras en la nota que se sostiene. La cadencia (compás 33, «senza tempo») se escribe sin medida, en notas de tamaño normal, partida en trozos sin barra entre ellos para que quepa en la pantalla.',
    clef: 'treble',
    time: '12/8',
    meter: 6,
    key: 'Eb',
    expression: 'Andante',
    leftTreble: [],
    changes: {"33": {"time": "free"}, "42": {"time": "12/8"}},
    continues: [34, 35, 36, 37, 38, 39, 40, 41],
    score: `
      | s:w s:qd bb4:8 | g5:h f5:8 g5:8 f5:qd eb5:q bb4:8
      | g5:q c5:8 c6:q g5:8 bb5:qd ab5:q g5:8 | f5:qd g5:q d5:8 eb5:qd c5:qd
      | bb4:8 d6:8 c6:8 bb5:16 ab5:16 g5:16 ab5:16 c5:16 d5:16 eb5:qd r:q bb4:8 | g5:qd f5:16 g5:16 f5:16 e5:16 f5:16 g5:16 f5:8 eb5:q:~ eb5:16 f5:16 eb5:16 d5:16 eb5:16 f5:16
      | g5:16 b4:16 c5:16 db5:16 c5:16 f5:16 e5:16 ab5:16 g5:16 db6:16 c6:16 g5:16 bb5:qd ab5:q g5:8 | f5:qd e5:16:grace f5:16:grace g5:8 g5:8 d5:8 eb5:qd c5:qd
      | bb4:8 d6:8 c6:8 bb5:16 ab5:16 g5:16 ab5:16 ab5:8:acciac c5:16 d5:16 eb5:h d5:8 eb5:8 | f5:qd g5:q f5:8 f5:qd c5:qd
      | eb5:8 eb5:8 eb5:8 eb5:8 d5:16 eb5:16 f5:16d eb5:32 eb5:qd bb4:qd | bb5:qd a5:q g5:8 a4+f5:qd bb4+d5:qd
      | g4+eb5:qd a4+d5:8 a4+c5:8 a4+d5:8 f4+bb4:8 f#4+b4:8 e4+b4:8 e4+bb4+c5:8 f4+a4+c5:8 ab4+d5:8 | g4:16:grace bb4:16:grace eb5:16:grace g5:q a4:16 bb4:16 cb5:16 bb4:16 c#5:16 d5:16 g5:16d f5:32 f5:q eb5:8d f5:16 eb5:16 d5:16 eb5:16 f5:16
      | g5:16 b4:16 c5:16 db5:16 c5:16 f5:16 e5:16 ab5:16 g5:16 db6:16 c6:16 g5:16 bb5:qd ab5:q g5:8 | f5:qd e5:16:grace f5:16:grace g5:8 g5:8 d5:8 eb5:qd c5:qd
      | bb4:8 d6:8 c#6:8 c6:32 b5:32 bb5:32 a5:32 ab5:32 f5:32 d5:32 cb5:32 bb4:32 d5:32 g5:32t f5:32t eb5:32t eb5:h d5:8 eb5:8 | f5:qd g5:q f5:8 f5:qd c5:qd
      | eb5:8:tup4/3 eb5:8:tup4/3 eb5:8:tup4/3 eb5:8:tup4/3 eb5:8 d5:16 eb5:16 f5:16d eb5:32 eb5:qd bb4:qd | bb5:qd a5:q g5:8 a4+f5:qd bb4+d5:qd
      | g4+eb5:qd a4+d5:8 a4+c5:8 a4+d5:8 f4+bb4:8 f#4+b4:8 e4+b4:8 e4+bb4+c5:8 f4+a4+c5:8 ab4+d5:8 | g4:16:grace bb4:16:grace eb5:16:grace g5:q a4:16 bb4:16 cb5:16 bb4:16 c#5:16 d5:16 g5:16d f5:32 f5:q eb5:8d f5:16 eb5:16 d5:16 eb5:16 f5:16
      | g5:16 b4:16 c5:16 db5:16 c5:16 f5:16 e5:16 ab5:16 g5:16 db6:16 c6:16 g5:16 g5:8:acciac bb5:qd ab5:q g5:8 | f5:qd e5:16:grace f5:16:grace g5:8 g5:8 d5:8 eb5:qd c5:qd
      | bb4:16 d6:8 c#6:16 c6:16 b5:32 bb5:16 a5:16 ab5:32 a4:32 bb4:32 b4:32 c5:32 c#5:32 d5:32 g5:32t f5:32t eb5:32t eb5:hd | eb5:qd f5:8 eb5:8 f5:8 g5:hd
      | eb5:qd:~ eb5:16 f5:16 eb5:16 f5:16 eb5:16 f5:16 g5:q eb5:8 eb6:8 d6:8 c6:8 | bb5:q a5:8 ab5:8 c5:8 d5:8 eb5:8 f5:16 eb5:16 d5:16 eb5:16 eb5:8:acciac g6:8 f6:16 eb6:16 d6:16 c6:16
      | cb6:8 bb5:8 bbb5:8 bbb5:16 ab5:16 ab5:16 g5:16 g5:16d f5:32 eb5:hd | eb5:qd:~ eb5:16:tup8/6 f5:16:tup8/6 eb5:16:tup8/6 f5:16:tup8/6 eb5:16:tup8/6 f5:16:tup8/6 eb5:16:tup8/6 f5:16:tup8/6 g5:qd r:q r:8
      | eb5:8 ab4:16 bb4:16 ab4:16 g4:16 ab4:16 cb5:16 eb5:16 ab5:16 eb6:16 r:32 f6:32 g6:8:8va eb6:8:8va eb6+eb7:q:8va d6+d7:8:8va c6+c7:8:8va | cb6+cb7:8:8va bb5+bb6:8:8va bbb5+bbb6:8:8va ab5+ab6:8:8va g5+g6:8:8va d5+d6:8:8va eb5+eb6:8:8va eb6+eb7:qd:8va f5+f6:8:8va c6+c7:8:8va
      | cb6+cb7:hd:8va s:q bb5+bb6:hd:fermata:8va | cb7:16:8va bb6:16:8va c7:16:8va a6:16:8va cb7:16:8va bb6:16:8va c7:16:8va a6:16:8va
      | cb7:16:8va bb6:16:8va c7:16:8va a6:16:8va cb7:16:8va bb6:16:8va c7:16:8va a6:16:8va | cb7:16:8va bb6:16:8va c7:16:8va a6:16:8va cb7:16:8va bb6:16:8va c7:16:8va a6:16:8va
      | cb7:16:8va bb6:16:8va c7:16:8va a6:16:8va cb7:16:8va bb6:16:8va c7:16:8va a6:16:8va | cb7:16:8va bb6:16:8va c7:16:8va a6:16:8va cb7:16:8va bb6:16:8va c7:16:8va a6:16:8va
      | cb7:16:8va bb6:16:8va c7:16:8va a6:16:8va cb7:16:8va bb6:16:8va c7:16:8va a6:16:8va | cb7:16:8va bb6:16:8va d7:16:8va c7:16:8va bb6:16:8va a6:16:8va ab6:16:8va g6:16:8va
      | f6:16:8va d6:16:8va eb6:16:8va cb6:16:8va bb5:8 ab5:8 c5:8 d5:8 | g4+eb5:8 bb4:8 g5:8 g4+eb5:8 bb4:8 g5:8 g4+eb5:8 bb4:8 g5:8 g4+eb5:8 bb4:8 g5:8
      | g4+eb5:qd g5+eb6:qd g3+eb4:hd |`,
    left: `
      | s:w s:h | eb2:8 g3+eb4:8 bb3+eb4+g4:8 eb3:8 ab3+d4:8 cb4+d4+ab4:8 eb2:8 g3+eb4:8 bb3+eb4+g4:8 d2:8 g3+eb4:8 bb3+eb4+g4:8
      | c2:8 g3+e4:8 bb3+e4+g4:8 c3:8 g3+e4:8 c4+e4+bb4:8 f2:8 f3+db4:8 bb3+db4+e4:8 f2:8 f3+c4:8 ab3+c4+f4:8 | bb2:8 f3+d4:8 bb3+d4+ab4:8 b2:8 g3+f4:8 d4+f4+g4:8 c3:8 g3+eb4:8 c4+eb4+g4:8 a2:8 gb3+eb4:8 c4+eb4+gb4:8
      | bb2:8 f3+eb4:8 bb3+eb4+ab4:8 bb1:8 f3+d4:8 bb3+ab4:8 eb2:8 g3+eb4:8 bb3+eb4+g4:8 eb3:8 g3+eb4:8 bb3+eb4+g4:8 | eb3:8 g3+eb4:8 bb3+eb4+g4:8 eb3:8 ab3+d4:8 cb4+d4+ab4:8 eb3:8 g3+eb4:8 bb3+eb4+g4:8 d3:8 g3+eb4:8 bb3+eb4+g4:8
      | c3:8 g3+e4:8 bb3+e4+g4:8 c3:8 g3+e4:8 c4+e4+bb4:8 f2:8 f3+db4:8 bb3+db4+e4:8 f2:8 f3+c4:8 ab3+c4+f4:8 | bb2:8 f3+d4:8 bb3+d4+ab4:8 b2:8 g3+f4:8 d4+f4+g4:8 c3:8 g3+eb4:8 c4+eb4+g4:8 a2:8 gb3+eb4:8 c4+eb4+gb4:8
      | bb2:8 f3+eb4:8 bb3+eb4+ab4:8 bb1:8 f3+d4:8 bb3+ab4:8 eb2:8 g3+eb4:8 bb3+eb4+g4:8 eb3:8 g3+eb4:8 bb3+eb4+g4:8 | bb2:8 f3+d4:8 bb3+d4+f4:8 bb2:8 f3+d4:8 bb3+d4+f4:8 a2:8 f3+c4:8 c4+f4:8 a2:8 f3+c4:8 c4+f4:8
      | ab2:8 eb3+c4:8 ab3+c4+eb4:8 ab1:8 eb3+cb4:8 ab3+cb4+eb4:8 eb2:8 g3+eb4:8 bb3+eb4+g4:8 eb3:8 g3+eb4:8 bb3+eb4+g4:8 | e2:8 e3+db4:8 bb3+db4+g4:8 e2:8 e3+c4:8 bb3+c4+g4:8 f2:8 f3+eb4:8 c4+eb4+f4:8 g2:8 g3+d4:8 bb3+d4+g4:8
      | c2:8 g3+eb4:8 c4+eb4+g4:8 f2:8 f3+eb4:8 c4+eb4+f4:8 bb3+d4:8 a3+d#4:8 g#3:8 g3:8 f3+c4+eb4:8 bb3+f4:8 | eb2:8 g3+eb4:8 bb3+eb4+g4:8 eb3:8 ab3+d4:8 bb3+d4+ab4:8 eb3:8 g3+eb4:8 bb3+g4:8 d3:8 g3+eb4:8 bb3+eb4+g4:8
      | c3:8 g3+e4:8 bb3+e4+g4:8 c3:8 g3+e4:8 c4+e4+bb4:8 f2:8 f3+db4:8 bb3+db4+e4:8 f2:8 f3+c4:8 ab3+c4+f4:8 | bb2:8 f3+d4:8 bb3+d4+ab4:8 b2:8 g3+f4:8 d4+f4+g4:8 c3:8 g3+eb4:8 c4+eb4+g4:8 a2:8 gb3+eb4:8 c4+eb4+gb4:8
      | bb2:8 f3+eb4:8 bb3+eb4+ab4:8 bb1:8 f3+d4:8 bb3+d4+ab4:8 eb2:8 g3+eb4:8 bb3+g4:8 eb3:8 g3+eb4:8 bb3+g4:8 | bb2:8 f3+d4:8 bb3+d4+f4:8 bb2:8 f3+d4:8 bb3+d4+f4:8 a2:8 f3+c4:8 c4+f4:8 a2:8 f3+c4:8 c4+f4:8
      | ab2:8 eb3+c4:8 ab3+c4+eb4:8 ab1:8 eb3+cb4:8 ab3+cb4+eb4:8 eb2:8 g3+eb4:8 bb3+eb4+g4:8 eb3:8 g3+eb4:8 bb3+eb4+g4:8 | e2:8 e3+db4:8 bb3+db4+g4:8 e2:8 e3+c4:8 bb3+c4+g4:8 f2:8 f3+eb4:8 c4+eb4+a4:8 g2:8 g3+d4:8 bb3+d4+bb4:8
      | c2:8 g3+eb4:8 c4+eb4+g4:8 f2:8 f3+eb4:8 c4+eb4+f4:8 bb3+d4:8 a3+d#4:8 g#3:8 g3:8 f3+c4+eb4:8 bb3+f4:8 | eb2:8 g3+eb4:8 bb3+eb4+g4:8 eb3:8 ab3+d4:8 bb3+d4+ab4:8 eb3:8 g3+eb4:8 bb3+eb4+g4:8 d3:8 g3+eb4:8 bb3+eb4+g4:8
      | c3:8 g3+e4:8 bb3+e4+g4:8 c3:8 g3+e4:8 c4+e4+bb4:8 f2:8 f3+bb3+db4:8 bb3+db4+e4:8 f2:8 f3+c4:8 ab3+c4+f4:8 | bb2:8 f3+d4:8 bb3+d4+ab4:8 b2:8 g3+f4:8 d4+f4+g4:8 c3:8 g3+eb4:8 c4+eb4+g4:8 a2:8 gb3+eb4:8 c4+eb4+gb4:8
      | bb2:8 f3+eb4:8 bb3+eb4+ab4:8 bb1:8 f3+d4:8 bb3+d4+ab4:8 eb2:8 g3+eb4:8 bb3+eb4+g4:8 eb3:8 g3+eb4:8 bb3+eb4+g4:8 | eb2:8 ab3+cb4+eb4:8 cb4+eb4+ab4:8 eb3:8 ab3+cb4+eb4:8 cb4+eb4+ab4:8 eb2:8 g3+eb4:8 bb3+eb4+g4:8 eb3:8 g3+eb4:8 bb3+eb4+g4:8
      | eb2:8 ab3+cb4+eb4:8 cb4+eb4+ab4:8 eb3:8 ab3+cb4+eb4:8 cb4+eb4+ab4:8 eb2:8 g3+bb3+eb4:8 bb3+eb4+g4:8 eb3:8 g3+eb4:8 bb3+eb4+g4:8 | eb3:8 f3+d4:8 bb3+ab4:8 eb3:8 f3+d4:8 bb3+ab4:8 eb3:8 g3+eb4:8 bb3+g4:8 a2:8 f3+eb4:8 c4+eb4+f4:8
      | bb2:8 f3+eb4:8 bb3+eb4+ab4:8 bb1:8 f3+d4:8 bb3+d4+ab4:8 eb2:8 g3+eb4:8 bb3+eb4+g4:8 eb3:8 g3+eb4:8 bb3+eb4+g4:8 | ab1:8 eb3+ab3+cb4:8 ab3+cb4+eb4:8 cb4+eb4+ab4:8 ab3+cb4+eb4:8 eb3+ab3+cb4:8 eb2:8 g3+eb4:8 bb3+eb4+g4:8 eb3:8 g3+eb4:8 bb3+eb4+g4:8
      | ab1:8 eb3+ab3+cb4:8 ab3+cb4+eb4:8 eb3+ab3+cb4:8 ab3+cb4+eb4:8 eb3+ab3+cb4:8 eb2:8 g3+eb4:8 bb3+eb4+g4:8 a2:8 f3+eb4:8 cb4+eb4+f4:8 | bb2:8 f3+bb3+eb4:8 bb3+eb4+ab4:8 b2:8 g3+f4:8 d4+f4+g4:8 c3:8 g3+eb4:8 c4+g4:8 a2:8 f3~+c4+eb4:8 f3+c4+eb4+f4:8
      | bb1:8 bb2:8 f3:8 ab3:8 d4:8 bb3:8 f4:8 ab4:8 d5:hd:fermata | s:h
      | s:h | s:h
      | s:h | s:h
      | s:h | s:h
      | s:h s:8 s:8 | eb2:8 bb3~:8 bb2+bb3:8 eb3:8 bb3~:8 bb2+bb3:8 eb2:8 bb3~:8 bb2+bb3:8 eb3:8 bb3~:8 bb2+bb3~:8
      | eb3+bb3:qd eb4+bb4:qd eb2+bb2:hd |`,
  },
];

/**
 * Canciones del gimnasio, por imitación: se escucha una frase y se copia, guiado por el teclado (rote pieces, como en
 * Piano Safari). Transcritas de fuentes verificables; sin digitación (no se inventa).
 */
const GYM: PieceSource[] = [
  {
    id: 'gym-chopsticks',
    title: 'Chopsticks',
    source:
      'Euphemia Allen (como «Arthur de Lulli»), The Celebrated Chop Waltz, 1877: primera sección, hasta FINE, solo la mano derecha (como se toca con dos dedos). Dominio público. Fuente: el impreso de 1877 en Wikimedia Commons (File:The Celebrated Chop Waltz (Solo), 1877, pp.1-2.png).',
    clef: 'treble',
    time: '3/4',
    meter: 3,
    score: `
      | f5+g5 f5+g5 f5+g5 | f5+g5 f5+g5 f5+g5 | e5+g5 e5+g5 e5+g5 | e5+g5 e5+g5 e5+g5
      | d5+b5 d5+b5 d5+b5 | d5+b5 d5+b5 d5+b5 | c5+c6 c5+c6 c5+c6 | c5+c6 d5+b5 e5+a5
      | f5+g5 f5+g5 f5+g5 | f5+g5 f5+g5 f5+g5 | e5+g5 e5+g5 e5+g5 | e5+g5 e5+g5 e5+g5
      | d5+b5 d5+b5 d5+b5 | d5+b5 d5+b5 d5+b5 | c5+c6 g5 e5 | c5 r r |`,
  },
  {
    id: 'gym-estrellita',
    title: 'Estrellita, ¿dónde estás?',
    source:
      'Melodía francesa «Ah! vous dirai-je, maman» (s. XVIII), con la que se canta «Twinkle, Twinkle, Little Star» (1806). Dominio público. Fuente: la partitura del artículo «Twinkle, Twinkle, Little Star» de la Wikipedia en inglés (revisión 1393041061).',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    score: `
      | c4 c4 g4 g4 | a4 a4 g4:h | f4 f4 e4 e4 | d4 d4 c4:h
      | g4 g4 f4 f4 | e4 e4 d4:h | g4 g4 f4 f4 | e4 e4 d4:h
      | c4 c4 g4 g4 | a4 a4 g4:h | f4 f4 e4 e4 | d4 d4 c4:h |`,
  },
  {
    id: 'gym-martinillo',
    title: 'Martinillo (Frère Jacques)',
    source:
      'Canción popular francesa (impresa en 1811). Dominio público. Fuente: las cuatro voces del canon en la partitura del artículo «Frère Jacques» de la Wikipedia en inglés (revisión 1393247427), una tras otra.',
    clef: 'treble',
    time: '4/4',
    meter: 4,
    key: 'F',
    score: `
      | f4 g4 a4 f4 | f4 g4 a4 f4 | a4 bb4 c5:h | a4 bb4 c5:h
      | c5:8 d5:8 c5:8 bb4:8 a4 f4 | c5:8 d5:8 c5:8 bb4:8 a4 f4 | f4 c4 f4:h | f4 c4 f4:h |`,
  },
];

export const PIECES: Record<string, Piece> = Object.fromEntries(
  [...SOURCES, ...GYM, ...BROKEN, ...POPULAR, ...CADENCES, ...MINUETS, ...BURGMULLER, ...SCHUMANN, ...TCHAIKOVSKY, ...STAGE4, ...CHOPIN, ...STAGE5, ...STAGE6, ...HANON_PIECES, ...PEDAL_SOURCES].map(({ score, left, leftTreble, rightBass, chords, vocal, lyrics, changes, continues, ...p }) => {
    // Armadura y compás de cada compás, si cambian.
    let keys: string[] | undefined, times: string[] | undefined;
    if (changes) {
      const n = score.split('|').map((m) => m.trim()).filter(Boolean).length;
      let key = p.key ?? 'C', time = p.time;
      keys = [];
      times = [];
      for (let i = 0; i < n; i++) {
        key = changes[i + 1]?.key ?? key;
        time = changes[i + 1]?.time ?? time;
        keys.push(key);
        times.push(time);
      }
    }
    const meter = times ? times.map(beatsOf) : p.meter;
    const piece: Piece = { ...p, measures: parseScore(score, meter, p.clef) };
    if (keys?.some((k) => k !== keys![0])) piece.keys = keys;
    if (times?.some((t) => t !== times![0])) piece.times = times;
    if (continues) {
      piece.continued = piece.measures.map((_, i) => continues.includes(i + 1));
      let n = (p.firstMeasure ?? 1) - 1;
      piece.numbers = piece.continued.map((c) => (c ? n : ++n));
    }
    if (vocal) {
      piece.vocal = parseScore(vocal, meter, 'treble');
      if (piece.vocal.length !== piece.measures.length) throw new Error(`${p.id}: la voz y el piano no tienen los mismos compases`);
      const sung = piece.vocal.flat().filter((n) => n.midis.length && !n.tied && !n.grace);
      const syllables = (lyrics ?? '').split(/\s+/).filter(Boolean);
      if (syllables.length !== sung.length) throw new Error(`${p.id}: ${syllables.length} sílabas para ${sung.length} notas cantadas`);
      sung.forEach((n, i) => {
        if (syllables[i] !== '_') n.lyric = syllables[i];
      });
    }
    if (chords) piece.chords = parseChords(chords, piece.measures.map((m) => m.reduce((a, n) => a + n.beats, 0)));
    if (left) {
      piece.left = parseScore(left, meter, 'bass');
      if (piece.left.length !== piece.measures.length) throw new Error(`${p.id}: las dos manos no tienen los mismos compases`);
      // En un compás sin medida, las dos manos tienen que durar lo mismo.
      const sum = (m: PieceNote[]) => m.reduce((t, n) => t + n.beats, 0);
      piece.measures.forEach((m, i) => {
        if (Math.abs(sum(m) - sum(piece.left![i])) > 1e-9) throw new Error(`${p.id}: el compás ${i + 1} no dura lo mismo en las dos manos`);
      });
    }
    if (p.id.startsWith('hanon-')) piece.rightClefs = autoClefs(piece.measures);
    if (rightBass) piece.rightClefs = piece.measures.map((_, i) => (rightBass.includes(i + 1) ? 'bass' : p.clef));
    if (leftTreble) piece.leftClefs = piece.measures.map((_, i) => (leftTreble.includes(i + 1) ? 'treble' : 'bass'));
    return [p.id, piece];
  }),
);

/**
 * Un fragmento de la pieza (compases from..to, ambos incluidos, desde 0) para practicarlo aparte.
 * hand: 'right' o 'left' para practicar una sola mano (la izquierda, en clave de Fa).
 */
/** Compases de un fragmento: una ligadura que viene de fuera se toca; una que sale del fragmento, se quita. */
function cutMeasures(ms: PieceNote[][], from: number, to: number): PieceNote[][] {
  const out = ms.slice(from, to + 1).map((m) => [...m]);
  const first = out[0]?.[0];
  if (first?.tied || first?.held) out[0][0] = { ...first, tied: false, held: undefined };
  const lastM = out[out.length - 1];
  const last = lastM?.[lastM.length - 1];
  if (last?.tie) lastM[lastM.length - 1] = { ...last, tie: false, tiePitches: undefined };
  return out;
}

/** Número que se muestra del compás i (desde 0) de la pieza o fragmento. */
export function barNumber(p: Pick<Piece, 'firstMeasure' | 'numbers'>, i: number): number {
  return p.numbers?.[i] ?? (p.firstMeasure ?? 1) + i;
}

export function slicePiece(p: Piece, from: number, to: number, hand: 'both' | 'right' | 'left' = 'both'): Piece {
  const base = p.firstMeasure ?? 1;
  const [na, nb] = [barNumber(p, from), barNumber(p, to)];
  const range = na === nb ? `Compás ${na}` : `Compases ${na}–${nb}`;
  const right = cutMeasures(p.measures, from, to);
  const left = p.left ? cutMeasures(p.left, from, to) : undefined;
  const firstMeasure = barNumber(p, from);
  const rightClefs = p.rightClefs?.slice(from, to + 1);
  const leftClefs = p.leftClefs?.slice(from, to + 1);
  const chords = p.chords?.slice(from, to + 1);
  const vocal = p.vocal ? cutMeasures(p.vocal, from, to) : undefined;
  // La armadura y el compás del fragmento son los de su primer compás.
  const keys = p.keys?.slice(from, to + 1);
  const times = p.times?.slice(from, to + 1);
  const changed = { keys, times, continued: p.continued?.slice(from, to + 1), numbers: p.numbers?.slice(from, to + 1), key: keys?.[0] ?? p.key, time: times?.[0] ?? p.time, meter: (times && beatsOf(times[0])) || p.meter };
  if (hand === 'left' && left)
    return {
      ...p,
      title: `${range} · mano izquierda`,
      clef: 'bass',
      measures: left,
      left: undefined,
      // Sola, la izquierda es el único pentagrama: sus cambios de clave pasan a ser los de arriba.
      rightClefs: leftClefs,
      leftClefs: undefined,
      chords: undefined,
      expression: undefined,
      firstMeasure,
      vocal,
      ...changed,
    };
  return {
    ...p,
    title: hand === 'right' && left ? `${range} · mano derecha` : range,
    measures: right,
    left: hand === 'both' ? left : undefined,
    rightClefs,
    leftClefs: hand === 'both' ? leftClefs : undefined,
    // Sola la derecha de una canción con cifrado: solo la melodía.
    chords: hand === 'both' ? chords : undefined,
    expression: from === 0 ? p.expression : undefined,
    firstMeasure,
    vocal,
    ...changed,
  };
}

/**
 * Una pieza o un fragmento, para usar en las lecciones:
 * "minueto-sol" (entera), "minueto-sol@5-8" (compases 5 a 8), "minueto-sol@5-8:left" (solo la izquierda).
 */
export function getPiece(ref: string): Piece {
  const m = /^([a-z0-9-]+)(?:@(\d+)-(\d+))?(?::(right|left))?$/.exec(ref);
  const p = m && PIECES[m[1]];
  if (!m || !p) throw new Error(`Pieza desconocida: ${ref}`);
  if (!m[2] && !m[4]) return p;
  const from = m[2] ? Number(m[2]) - 1 : 0;
  const to = m[3] ? Number(m[3]) - 1 : p.measures.length - 1;
  if (from < 0 || to >= p.measures.length || from > to) throw new Error(`Compases fuera de la pieza: ${ref}`);
  const slice = slicePiece(p, from, to, (m[4] as 'right' | 'left' | undefined) ?? 'both');
  const whole = from === 0 && to === p.measures.length - 1;
  const hand = m[4] === 'right' ? 'mano derecha' : m[4] === 'left' ? 'mano izquierda' : '';
  slice.title = whole ? `${p.title} · ${hand}` : `${p.title} · ${slice.title.toLowerCase()}`;
  return slice;
}

/**
 * Escala mayor con las dos manos juntas, en movimiento paralelo, como pieza para el ejercicio a dos manos.
 * Negras de ida y vuelta; la última nota dura hasta el final del compás. Digitación de cada mano encima/debajo.
 */
export function scalePiece(tonic: Tonic, octaves: 1 | 2, mode: ScaleMode = 'major', arpeggio = false, chromatic = false): Piece {
  // Arpegios en 3/4: tres notas por compás (Do Mi Sol | Do Mi Sol | Do Sol Mi | Do Sol Mi | Do).
  const meter = arpeggio ? 3 : 4;
  const hand = (h: 'right' | 'left') => {
    const { notes, fingers } = arpeggio
      ? arpeggioExercise(tonic, h, mode !== 'major')
      : chromatic
        ? chromaticExercise(tonic, h, octaves)
        : scaleExercise(tonic, h, octaves, mode);
    const lastDur = arpeggio ? 'hd' : octaves === 1 && !chromatic ? 'h' : 'w';
    const toks = notes.map((n, i) => {
      const pitch = n.vex.replace('/', '');
      return `${pitch}:${i === notes.length - 1 ? lastDur : 'q'}:${fingers[i]}`;
    });
    const measures: string[] = [];
    let cur: string[] = [];
    let beats = 0;
    for (const t of toks) {
      cur.push(t);
      beats += t.includes(':q:') ? 1 : t.includes(':h:') ? 2 : t.includes(':hd:') ? 3 : 4;
      if (beats % meter === 0) {
        measures.push(cur.join(' '));
        cur = [];
      }
    }
    return `| ${measures.join(' | ')} |`;
  };
  const what = arpeggio
    ? `Arpegio de ${scaleTitle(tonic, mode === 'major' ? 'major' : 'natural').replace(' natural', '')}`
    : chromatic
      ? `Escala cromática desde ${tonicName(tonic)}`
      : scaleTitle(tonic, mode);
  return {
    id: chromatic ? `cromatica-${tonic}-${octaves}` : `${arpeggio ? 'arpegio' : 'escala'}-${tonic}${mode === 'major' ? '' : mode === 'melodic' ? 'mm' : mode[0]}-${octaves}`,
    title: `${what}, manos juntas`,
    source: arpeggio
      ? 'Arpegio en movimiento paralelo, a dos octavas, con la digitación de Faber y Alfred.'
      : "Escala en movimiento paralelo, con la digitación de Alfred's Complete Book of Scales.",
    clef: 'treble',
    time: `${meter}/4`,
    meter,
    key: chromatic ? undefined : keySigOf(tonic, mode),
    measures: parseScore(hand('right'), meter, 'treble'),
    left: parseScore(hand('left'), meter, 'bass'),
  };
}
