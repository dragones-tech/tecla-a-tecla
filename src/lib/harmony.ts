// Teoría en el teclado: tonos y semitonos, sostenidos y bemoles, acordes mayores y sus inversiones.
// Se enseña como en los métodos para adultos (Alfred, Faber): primero en el teclado, contando teclas.
import { diatonicIndex, formatNames, fromDiatonic, isBlack, LETTER_NAMES, pitchClass, SOLFEGE } from './notes.ts';
import { majorScale, tonicName, type Tonic } from './theory.ts';

const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];

// --- Tonos y semitonos ---

/** "un semitono por encima", "un tono por debajo". */
export function stepPrompt(step: number): string {
  return `un ${Math.abs(step) === 1 ? 'semitono' : 'tono'} por ${step > 0 ? 'encima' : 'debajo'}`;
}

export interface Diagnosis {
  ok: boolean;
  message: string;
}

/** Desde `start`, se pidió moverse `step` semitonos (±1 o ±2) y se tocó `played`. */
export function checkStep(start: number, step: number, played: number): Diagnosis {
  const moved = played - start;
  if (moved === step) return { ok: true, message: '' };
  if (moved === 0) return { ok: false, message: 'Esa es la tecla de partida. Muévete a otra tecla.' };
  if (Math.sign(moved) !== Math.sign(step))
    return {
      ok: false,
      message: `Has ido hacia ${moved > 0 ? 'arriba (a la derecha)' : 'abajo (a la izquierda)'}; se pedía hacia ${step > 0 ? 'arriba, a la derecha' : 'abajo, a la izquierda'}.`,
    };
  const dist = Math.abs(moved);
  if (dist === 1) return { ok: false, message: 'Eso es un semitono: la tecla de al lado. Un tono son dos semitonos: deja una tecla en medio.' };
  if (dist === 2) return { ok: false, message: 'Eso es un tono: hay una tecla en medio. Un semitono es la tecla de al lado, sin saltar ninguna.' };
  return { ok: false, message: `Te has alejado ${dist} semitonos. Cuenta tecla a tecla, blancas y negras.` };
}

export function stepHint(step: number): string {
  return Math.abs(step) === 1
    ? 'Un semitono es la tecla más cercana, blanca o negra. Ojo: entre Mi y Fa, y entre Si y Do, no hay tecla negra.'
    : 'Un tono son dos semitonos: cuenta dos teclas, blancas o negras, sin saltarte ninguna.';
}

// --- Sostenidos y bemoles ---

export interface Spelling {
  /** Índice de letra: 0 = Do/C … 6 = Si/B. */
  letter: number;
  /** +1 = sostenido, -1 = bemol, 0 = natural. */
  alt: -1 | 0 | 1;
}

export const SHARPS: Spelling[] = [0, 1, 3, 4, 5].map((letter) => ({ letter, alt: 1 }));
export const FLATS: Spelling[] = [1, 2, 4, 5, 6].map((letter) => ({ letter, alt: -1 }));

export function spellingPc(s: Spelling): number {
  return (LETTER_PC[s.letter] + s.alt + 12) % 12;
}

/** "Fa♯ (F♯)", "Si♭", "B♭" según la nomenclatura. */
export function spelledName(s: Spelling): string {
  const acc = s.alt === 1 ? '♯' : s.alt === -1 ? '♭' : '';
  return formatNames(SOLFEGE[s.letter] + acc, LETTER_NAMES[s.letter] + acc);
}

export function checkAccidental(s: Spelling, played: number): Diagnosis {
  const pc = pitchClass(played);
  const target = spellingPc(s);
  if (pc === target) return { ok: true, message: '' };
  const natural = LETTER_PC[s.letter];
  const plain = spelledName({ letter: s.letter, alt: 0 });
  if (pc === natural)
    return {
      ok: false,
      message: `Ese es ${plain}, sin alteración. El ${s.alt === 1 ? 'sostenido sube' : 'bemol baja'} un semitono.`,
    };
  if (pc === (natural - s.alt + 12) % 12)
    return {
      ok: false,
      message: `Has ido hacia ${s.alt === 1 ? 'abajo' : 'arriba'}. El ${s.alt === 1 ? 'sostenido (♯) sube: a la derecha' : 'bemol (♭) baja: a la izquierda'} de ${plain}.`,
    };
  return { ok: false, message: `Busca primero ${plain} y muévete un semitono ${s.alt === 1 ? 'a la derecha' : 'a la izquierda'}.` };
}

export function accidentalHint(s: Spelling): string {
  const plain = spelledName({ letter: s.letter, alt: 0 });
  return `Encuentra ${plain} y toca la tecla justo a su ${s.alt === 1 ? 'derecha' : 'izquierda'}.`;
}

// --- Acordes mayores ---

/** 0 = estado fundamental, 1 = primera inversión, 2 = segunda inversión, 3 = tercera (solo los de séptima). */
export type Inversion = 0 | 1 | 2 | 3;

export const INVERSION_NAMES = ['estado fundamental', '1.ª inversión', '2.ª inversión', '3.ª inversión'] as const;

export interface ChordInfo {
  /** Clases de altura de tónica, tercera y quinta. */
  pcs: [number, number, number];
  /** Nombres escritos de tónica, tercera y quinta ("Re", "Fa♯", "La"), según la nomenclatura. */
  names: [string, string, string];
  /** "Re mayor". */
  title: string;
}

export function majorChord(tonic: Tonic): ChordInfo {
  const scale = majorScale(tonic, 4);
  const deg = [scale[0], scale[2], scale[4]];
  const names = deg.map((n) => {
    const letter = 'cdefgab'.indexOf(n.vex[0]);
    const acc = n.vex[1] === '#' ? '♯' : n.vex[1] === 'b' && n.vex[2] === '/' ? '♭' : '';
    return formatNames(SOLFEGE[letter] + acc, LETTER_NAMES[letter] + acc);
  }) as [string, string, string];
  return { pcs: deg.map((n) => pitchClass(n.midi)) as ChordInfo['pcs'], names, title: `${tonicName(tonic)} mayor` };
}

/** El acorde en posición cerrada, con la nota grave lo más cerca posible de `near`. */
export function voicing(tonic: Tonic, inversion: Inversion, near = 60): number[] {
  const { pcs } = majorChord(tonic);
  const order = [...pcs.slice(inversion), ...pcs.slice(0, inversion)];
  let bass = near - ((near - order[0] + 120) % 12);
  if (near - bass > 6) bass += 12;
  const out = [bass];
  for (const pc of order.slice(1)) {
    let n = out[out.length - 1] + 1;
    while (pitchClass(n) !== pc) n++;
    out.push(n);
  }
  return out;
}

/** Se pidió `tonic` mayor en `inversion` y se tocaron `played` (tres teclas). */
export function checkChord(tonic: Tonic, inversion: Inversion, played: number[]): Diagnosis {
  const chord = majorChord(tonic);
  const notes = [...new Set(played)].sort((a, b) => a - b);
  const pcs = new Set(notes.map(pitchClass));
  const same = pcs.size === 3 && chord.pcs.every((p) => pcs.has(p));
  const bassPc = pitchClass(notes[0]);
  const wantBass = chord.pcs[inversion as 0 | 1 | 2];
  if (same && notes[notes.length - 1] - notes[0] < 12 && bassPc === wantBass) return { ok: true, message: '' };
  if (same && notes[notes.length - 1] - notes[0] >= 12)
    return { ok: false, message: 'Las notas son las del acorde, pero muy separadas: tócalas juntas, dentro de una octava.' };
  if (same) {
    const got = chord.pcs.indexOf(bassPc) as Inversion;
    return {
      ok: false,
      message: `Son las notas de ${chord.title}, pero en ${INVERSION_NAMES[got]}: abajo tiene que estar ${chord.names[inversion as 0 | 1 | 2]}.`,
    };
  }
  // ¿Acorde menor? La tercera, un semitono más baja.
  const minorThird = (chord.pcs[1] + 11) % 12;
  if (pcs.size === 3 && pcs.has(chord.pcs[0]) && pcs.has(chord.pcs[2]) && pcs.has(minorThird))
    return {
      ok: false,
      message: `Eso es ${tonicName(tonic)} menor: la nota del medio está un semitono más baja. En el acorde mayor hay 4 semitonos de la tónica a la tercera.`,
    };
  const right = notes.filter((n) => chord.pcs.includes(pitchClass(n))).length;
  return {
    ok: false,
    message:
      right > 0
        ? `${right === 1 ? 'Una nota es' : `${right} notas son`} del acorde; ${3 - right === 1 ? 'la otra no' : 'las otras no'}.`
        : `Ninguna de esas notas es de ${chord.title}.`,
  };
}

export function chordHint(tonic: Tonic, inversion: Inversion): string {
  const { names } = majorChord(tonic);
  if (inversion === 0)
    return `Pon la mano en la posición de cinco dedos de ${tonicName(tonic)} y toca los dedos 1, 3 y 5: tónica, tercera y quinta.`;
  const order = [...names.slice(inversion), ...names.slice(0, inversion)];
  return `Toma el acorde en estado fundamental (${names.join('–')}) y sube ${inversion === 1 ? 'la nota de abajo' : 'las dos notas de abajo'} una octava: ${order.join('–')}.`;
}

// --- Armaduras (Alfred's Essentials of Music Theory, libro 1) ---
// Con sostenidos, el último sostenido es la sensible: la tónica está un semitono por encima.
// Con bemoles, el penúltimo bemol es la tónica (Fa mayor, con un solo bemol, se memoriza).
// La relativa menor comparte la armadura y está tres semitonos por debajo de la tónica mayor (6.º grado).

export type KeyName = 'C' | 'G' | 'D' | 'A' | 'E' | 'F' | 'Bb' | 'Eb';

interface KeySigInfo {
  tonic: Spelling;
  minor: Spelling;
  /** Alteraciones de la armadura, en su orden. */
  accidentals: Spelling[];
}

const S = (letter: number, alt: -1 | 0 | 1 = 0): Spelling => ({ letter, alt });
/** Orden de los sostenidos: Fa Do Sol Re La Mi Si. Orden de los bemoles: Si Mi La Re Sol Do Fa. */
const SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6].map((l) => S(l, 1));
const FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3].map((l) => S(l, -1));

export const KEY_SIGS: Record<KeyName, KeySigInfo> = {
  C: { tonic: S(0), minor: S(5), accidentals: [] },
  G: { tonic: S(4), minor: S(2), accidentals: SHARP_ORDER.slice(0, 1) },
  D: { tonic: S(1), minor: S(6), accidentals: SHARP_ORDER.slice(0, 2) },
  A: { tonic: S(5), minor: S(3, 1), accidentals: SHARP_ORDER.slice(0, 3) },
  E: { tonic: S(2), minor: S(0, 1), accidentals: SHARP_ORDER.slice(0, 4) },
  F: { tonic: S(3), minor: S(1), accidentals: FLAT_ORDER.slice(0, 1) },
  Bb: { tonic: S(6, -1), minor: S(4), accidentals: FLAT_ORDER.slice(0, 2) },
  Eb: { tonic: S(2, -1), minor: S(0), accidentals: FLAT_ORDER.slice(0, 3) },
};

/** "Sol mayor", "Mi menor". */
export function keyTitle(k: KeyName, minor = false): string {
  const i = KEY_SIGS[k];
  return `${spelledName(minor ? i.minor : i.tonic)} ${minor ? 'menor' : 'mayor'}`;
}

/** Se ve la armadura de `k` y se tocó `played`; se pedía la tónica mayor o la de la relativa menor. */
export function checkKeySig(k: KeyName, played: number, minor = false): Diagnosis {
  const info = KEY_SIGS[k];
  const pc = pitchClass(played);
  const want = spellingPc(minor ? info.minor : info.tonic);
  if (pc === want) return { ok: true, message: '' };
  const accs = info.accidentals;
  const last = accs[accs.length - 1];
  if (!minor && pc === spellingPc(info.minor))
    return { ok: false, message: 'Esa es la tónica de su relativa menor. Aquí se pide la tonalidad mayor.' };
  if (minor && pc === spellingPc(info.tonic))
    return { ok: false, message: 'Esa es la tonalidad mayor. Su relativa menor está tres semitonos por debajo.' };
  if (!minor && last && last.alt === 1 && pc === spellingPc(last))
    return { ok: false, message: `Ese es el último sostenido (${spelledName(last)}). La tónica está un semitono por encima.` };
  if (!minor && last && last.alt === -1 && pc === spellingPc(last) && accs.length > 1)
    return { ok: false, message: `Ese es el último bemol. La tónica es el penúltimo: ${spelledName(accs[accs.length - 2])}.` };
  if (minor && (pc - spellingPc(info.tonic) + 12) % 12 === 3)
    return { ok: false, message: 'Has subido tres semitonos. La relativa menor está por debajo de la tónica mayor.' };
  return { ok: false, message: 'Esa no es.' };
}

export function keySigHint(k: KeyName, minor = false): string {
  const accs = KEY_SIGS[k].accidentals;
  const major =
    accs.length === 0
      ? 'Sin sostenidos ni bemoles: Do mayor.'
      : accs[0].alt === 1
        ? 'Con sostenidos: el último sostenido (el de más a la derecha) está un semitono por debajo de la tónica.'
        : accs.length === 1
          ? 'Un solo bemol (Si♭) es Fa mayor: esta hay que recordarla.'
          : 'Con bemoles: el penúltimo bemol es la tónica.';
  return minor ? `${major} Después baja tres semitonos: ahí está la relativa menor (el 6.º grado de la escala mayor).` : major;
}

// --- Intervalos (por número, contando letras: líneas y espacios) ---

export const INTERVAL_NUMBER_NAMES: Record<number, string> = {
  2: '2.ª',
  3: '3.ª',
  4: '4.ª',
  5: '5.ª',
  6: '6.ª',
  7: '7.ª',
  8: '8.ª (octava)',
};

/** Número de intervalo entre dos teclas blancas: se cuentan las dos notas (Do–Mi = 3.ª). */
export function intervalNumber(a: number, b: number): number {
  return Math.abs(diatonicIndex(b) - diatonicIndex(a)) + 1;
}

/** La tecla blanca un intervalo `n` por encima de `start`. */
export function whiteAbove(start: number, n: number): number {
  return fromDiatonic(diatonicIndex(start) + n - 1);
}

/** Se pidió un intervalo `n` por encima de `start` (tecla blanca) y se tocó `played`. */
export function checkIntervalUp(start: number, n: number, played: number): Diagnosis {
  const target = whiteAbove(start, n);
  if (played === target) return { ok: true, message: '' };
  if (played === start) return { ok: false, message: 'Esa es la nota de partida. Sube hacia la derecha.' };
  if (played < start) return { ok: false, message: 'Has bajado. Un intervalo «por encima» se cuenta hacia la derecha.' };
  if (isBlack(played))
    return { ok: false, message: 'En estos intervalos se cuentan letras (teclas blancas): la respuesta es una tecla blanca.' };
  const got = intervalNumber(start, played);
  if (got === n - 1)
    return { ok: false, message: `Eso es una ${INTERVAL_NUMBER_NAMES[got]}. La nota de partida cuenta como 1: te quedaste corto por una.` };
  if (got === n + 1)
    return { ok: false, message: `Eso es una ${INTERVAL_NUMBER_NAMES[got]}: una de más. La nota de partida ya cuenta como 1.` };
  return { ok: false, message: `Eso es una ${INTERVAL_NUMBER_NAMES[got] ?? `${got}.ª`}.` };
}

/** Se veía un intervalo `n` y se eligió `chosen`. */
export function checkIntervalName(n: number, chosen: number): Diagnosis {
  if (chosen === n) return { ok: true, message: '' };
  if (Math.abs(chosen - n) === 1)
    return { ok: false, message: 'Por una. Cuenta las dos notas: la de abajo es 1, y sigue línea, espacio, línea… hasta la de arriba.' };
  return { ok: false, message: 'No es esa. Cuenta líneas y espacios desde la nota de abajo (que es 1) hasta la de arriba.' };
}

export function intervalHint(): string {
  return 'Cuenta letras incluyendo las dos notas: Do(1) Re(2) Mi(3) es una 3.ª. En el pentagrama: de línea a línea o de espacio a espacio es impar (3.ª, 5.ª, 7.ª); de línea a espacio, par (2.ª, 4.ª, 6.ª). La 8.ª es la misma letra.';
}

// --- Cifrado americano y funciones (Alfred's Essentials of Music Theory, libros 2 y 3; Adult All-in-One, libro 2) ---
// El cifrado nombra el acorde con la letra de su fundamental: C = Do mayor, Am = La menor, G7 = Sol con séptima.
// Las funciones lo nombran por el grado de la escala sobre el que se construye: en Do mayor, I = C, IV = F, V = G, vi = Am.

/**
 * M = mayor, m = menor, 7 = séptima de dominante (mayor con 7.ª menor); desde la etapa 4 (Alfred's Group Piano
 * for Adults, libro 2): maj7 = mayor con séptima mayor, m7 = menor con séptima, sus4 = cuarta suspendida (sin tercera).
 * Etapa 6, piano popular (Levine, The Jazz Piano Book; Harrison, Contemporary Music Theory): 6 y m6 = con sexta,
 * m7b5 = semidisminuido, dim7 = disminuido con séptima, add9 = con novena añadida, 9 / maj9 / m9 = con séptima
 * y novena, 13 = dominante con trecena.
 */
export type ChordKind = 'M' | 'm' | '7' | 'maj7' | 'm7' | 'sus4' | '6' | 'm6' | 'm7b5' | 'dim7' | 'add9' | '9' | 'maj9' | 'm9' | '13';

export interface ChordSymbol {
  root: Spelling;
  kind: ChordKind;
  /** Acorde con bajo distinto ("C/E"): la nota que va en el bajo. */
  bass?: Spelling;
}

/**
 * Cada tipo: semitonos de cada nota sobre la fundamental, a cuántas letras está, cuáles tienen que sonar (índices;
 * la quinta justa se puede omitir en cuanto hay séptima, sexta o tensión) y cómo se escribe.
 */
const KINDS: Record<ChordKind, { steps: number[]; letters: number[]; required: number[]; text: string }> = {
  M: { steps: [0, 4, 7], letters: [0, 2, 4], required: [0, 1, 2], text: '' },
  m: { steps: [0, 3, 7], letters: [0, 2, 4], required: [0, 1, 2], text: 'm' },
  '7': { steps: [0, 4, 7, 10], letters: [0, 2, 4, 6], required: [0, 1, 3], text: '7' },
  maj7: { steps: [0, 4, 7, 11], letters: [0, 2, 4, 6], required: [0, 1, 3], text: 'maj7' },
  m7: { steps: [0, 3, 7, 10], letters: [0, 2, 4, 6], required: [0, 1, 3], text: 'm7' },
  sus4: { steps: [0, 5, 7], letters: [0, 3, 4], required: [0, 1, 2], text: 'sus4' },
  '6': { steps: [0, 4, 7, 9], letters: [0, 2, 4, 5], required: [0, 1, 3], text: '6' },
  m6: { steps: [0, 3, 7, 9], letters: [0, 2, 4, 5], required: [0, 1, 3], text: 'm6' },
  // La quinta disminuida es lo que lo distingue: no se omite.
  m7b5: { steps: [0, 3, 6, 10], letters: [0, 2, 4, 6], required: [0, 1, 2, 3], text: 'm7♭5' },
  dim7: { steps: [0, 3, 6, 9], letters: [0, 2, 4, 6], required: [0, 1, 2, 3], text: '°7' },
  add9: { steps: [0, 4, 7, 14], letters: [0, 2, 4, 1], required: [0, 1, 3], text: 'add9' },
  '9': { steps: [0, 4, 7, 10, 14], letters: [0, 2, 4, 6, 1], required: [0, 1, 3, 4], text: '9' },
  maj9: { steps: [0, 4, 7, 11, 14], letters: [0, 2, 4, 6, 1], required: [0, 1, 3, 4], text: 'maj9' },
  m9: { steps: [0, 3, 7, 10, 14], letters: [0, 2, 4, 6, 1], required: [0, 1, 3, 4], text: 'm9' },
  // La trecena es la sexta una octava más arriba; con ella la novena y la quinta son opcionales.
  '13': { steps: [0, 4, 7, 10, 14, 21], letters: [0, 2, 4, 6, 1, 5], required: [0, 1, 3, 5], text: '13' },
};

/** Los acordes de cuatro o más notas (con séptima, sexta o tensión): la quinta justa se puede omitir. */
export const isSeventh = (c: ChordSymbol) => KINDS[c.kind].required.length < KINDS[c.kind].steps.length;
/** ¿El acorde lleva séptima? (la voz guía de los voicings, con la tercera). */
export const hasSeventh = (c: ChordSymbol) => KINDS[c.kind].steps.some((x) => x === 10 || x === 11) || c.kind === 'dim7';
const MINOR_KINDS: ChordKind[] = ['m', 'm7', 'm6', 'm9'];

/** "C", "Am", "G7", "F#m", "Bb", "Cmaj7", "Am7", "Dsus4", "C/E", "Bm7b5", "Bdim7", "Dm9", "G13" → acorde. */
export function parseSymbol(text: string): ChordSymbol {
  const m = /^([A-G])(#|b)?(maj9|maj7|m7b5|m9|m7|m6|dim7|add9|sus4|13|m|9|7|6)?(?:\/([A-G])(#|b)?)?$/.exec(text);
  if (!m) throw new Error(`Cifrado desconocido: ${text}`);
  const spell = (l: string, a?: string): Spelling => ({ letter: 'CDEFGAB'.indexOf(l), alt: a === '#' ? 1 : a === 'b' ? -1 : 0 });
  const c: ChordSymbol = { root: spell(m[1], m[2]), kind: (m[3] as ChordKind | undefined) ?? 'M' };
  if (m[4]) c.bass = spell(m[4], m[5]);
  // Sin dobles alteraciones: un acorde que las necesite se escribe con otra fundamental (C#dim7, no Dbdim7).
  for (const x of symbolSpellingsRaw(c)) if (Math.abs(x.alt) > 1) throw new Error(`Cifrado con doble alteración: ${text}`);
  return c;
}

const accText = (s: Spelling) => (s.alt === 1 ? '♯' : s.alt === -1 ? '♭' : '');

/** El cifrado tal como se escribe sobre una partitura: siempre con letras ("F♯m", "B♭", "G7", "C/E", "Bm7♭5"). */
export function symbolText(c: ChordSymbol): string {
  const bass = c.bass ? `/${LETTER_NAMES[c.bass.letter]}${accText(c.bass)}` : '';
  return `${LETTER_NAMES[c.root.letter]}${accText(c.root)}${KINDS[c.kind].text}${bass}`;
}

/** "La menor", "Sol con séptima", según la nomenclatura. */
export function symbolTitle(c: ChordSymbol): string {
  const root = spelledName(c.root);
  const names: Record<ChordKind, string> = {
    M: `${root} mayor`,
    m: `${root} menor`,
    '7': `${root} con séptima (${root}7)`,
    maj7: `${root} mayor con séptima mayor`,
    m7: `${root} menor con séptima`,
    sus4: `${root} con cuarta suspendida`,
    '6': `${root} mayor con sexta`,
    m6: `${root} menor con sexta`,
    m7b5: `${root} semidisminuido (menor con séptima y quinta disminuida)`,
    dim7: `${root} disminuido con séptima`,
    add9: `${root} mayor con novena añadida`,
    '9': `${root} con séptima y novena`,
    maj9: `${root} mayor con séptima mayor y novena`,
    m9: `${root} menor con séptima y novena`,
    '13': `${root} con séptima y trecena`,
  };
  return c.bass ? `${names[c.kind]}, con ${spelledName(c.bass)} en el bajo` : names[c.kind];
}

function symbolSpellingsRaw(c: ChordSymbol): { letter: number; alt: number }[] {
  const rootPc = spellingPc(c.root);
  const k = KINDS[c.kind];
  return k.steps.map((semis, i) => {
    const letter = (c.root.letter + k.letters[i]) % 7;
    let alt = (rootPc + semis - LETTER_PC[letter] + 24) % 12;
    if (alt > 6) alt -= 12;
    return { letter, alt };
  });
}

/** Notas del acorde escritas: fundamental, tercera (o cuarta), quinta, y séptima, sexta o tensiones. */
export function symbolSpellings(c: ChordSymbol): Spelling[] {
  return symbolSpellingsRaw(c) as Spelling[];
}

/**
 * Clases de altura que tienen que sonar; con séptima, sexta o tensión se puede omitir la quinta (como en Alfred:
 * Si–Fa–Sol). El bajo de un acorde con bajo distinto no cuenta aquí: lo toca la izquierda (ver bassPc).
 */
export function symbolPcs(c: ChordSymbol): { all: number[]; required: number[] } {
  const all = symbolSpellings(c).map(spellingPc);
  return { all, required: KINDS[c.kind].required.map((i) => all[i]) };
}

/** La nota que hay a `semis` semitonos de la fundamental, si el acorde la tiene (3: tercera, 7: séptima…). */
export function symbolDegreePc(c: ChordSymbol, which: 'third' | 'fifth' | 'seventh'): number | null {
  const steps = KINDS[c.kind].steps;
  const i =
    which === 'third'
      ? steps.findIndex((x) => x === 3 || x === 4)
      : which === 'fifth'
        ? steps.findIndex((x) => x === 6 || x === 7)
        : c.kind === 'dim7'
          ? 3
          : steps.findIndex((x) => x === 10 || x === 11);
  return i < 0 ? null : symbolPcs(c).all[i];
}

/** La nota del bajo: la escrita tras la barra o, si no hay, la fundamental. */
export function bassPc(c: ChordSymbol): number {
  return spellingPc(c.bass ?? c.root);
}

/**
 * Con `keys` pulsadas, ¿ya se puede corregir? Cuando están todas las notas que tienen que sonar, cuando ya hay tantas
 * teclas como notas tiene el acorde, o cuando hay una tecla que no es del acorde y ya son tantas como las obligatorias.
 */
export function symbolComplete(c: ChordSymbol, keys: number[]): boolean {
  const { all, required } = symbolPcs(c);
  const pcs = new Set(keys.map(pitchClass));
  if (required.every((p) => pcs.has(p))) return true;
  if (keys.length >= all.length) return true;
  const optional = keys.filter((k) => all.includes(pitchClass(k)) && !required.includes(pitchClass(k))).length;
  return keys.length - optional >= required.length || (keys.length >= required.length && keys.some((k) => !all.includes(pitchClass(k))));
}

/** Se pidió el acorde `c` (en cualquier inversión, dentro de una octava) y se tocaron `played`. */
export function checkSymbol(c: ChordSymbol, played: number[]): Diagnosis {
  const notes = [...new Set(played)].sort((a, b) => a - b);
  const pcs = new Set(notes.map(pitchClass));
  const { all, required } = symbolPcs(c);
  const names = symbolSpellings(c).map(spelledName);
  const list = `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
  const extra = [...pcs].filter((p) => !all.includes(p));
  const missing = required.filter((p) => !pcs.has(p));
  const tensions = KINDS[c.kind].steps.some((x) => x > 12);
  if (!extra.length && !missing.length) {
    // Con novena o trecena las notas no caben en una octava: se tocan abiertas, a veces con las dos manos.
    if (!tensions && notes[notes.length - 1] - notes[0] >= 12)
      return { ok: false, message: 'Son las notas del acorde, pero muy separadas: tócalas juntas, dentro de una octava.' };
    return { ok: true, message: '' };
  }
  // ¿Mayor por menor (o al revés)? La tercera, un semitono más alta o más baja.
  const third = all[1];
  const minor = MINOR_KINDS.includes(c.kind);
  const other = minor ? (third + 1) % 12 : (third + 11) % 12;
  if (c.kind !== 'sus4' && c.kind !== 'm7b5' && c.kind !== 'dim7' && extra.length === 1 && extra[0] === other && missing.length === 1 && missing[0] === third)
    return {
      ok: false,
      message:
        minor
          ? `Ese es el acorde mayor. «m» quiere decir menor: la tercera (${names[1]}) está un semitono más baja.`
          : `Ese es el acorde menor. Sin «m» el acorde es mayor: la tercera (${names[1]}) está un semitono más alta.`,
    };
  const seventh = symbolDegreePc(c, 'seventh');
  if (seventh !== null && c.kind !== 'dim7' && missing.length === 1 && missing[0] === seventh && !extra.length) {
    const i = all.indexOf(seventh);
    return {
      ok: false,
      message: `Falta la séptima, ${names[i]}. Está ${KINDS[c.kind].steps[i] === 11 ? 'un semitono' : 'un tono'} por debajo de la fundamental.`,
    };
  }
  if (tensions && missing.length === 1 && !extra.length) {
    const i = all.indexOf(missing[0]);
    const what = KINDS[c.kind].steps[i] === 14 ? 'la novena' : KINDS[c.kind].steps[i] === 21 ? 'la trecena' : null;
    if (what)
      return {
        ok: false,
        message: `Falta ${what}, ${names[i]}: ${what === 'la novena' ? 'un tono por encima de la fundamental' : 'la sexta, una octava más arriba'}.`,
      };
  }
  return { ok: false, message: `Las notas de ${symbolText(c)} son ${list}.` };
}

export function symbolHint(c: ChordSymbol): string {
  const names = symbolSpellings(c).map(spelledName);
  const t = symbolText(c);
  const triad = `${names[0]}–${names[1]}–${names[2]}`;
  switch (c.kind) {
    case 'maj7':
    case 'm7':
      return `${t}: el acorde ${c.kind === 'm7' ? 'menor' : 'mayor'} de ${names[0]} (${triad}) más la séptima, ${names[3]}${c.kind === 'maj7' ? ', un semitono por debajo de la fundamental' : ''}.`;
    case 'sus4':
      return `${t}: ${triad}. La cuarta (${names[1]}) ocupa el lugar de la tercera; suele resolver bajando a la tercera.`;
    case '7':
      return `${t}: el acorde mayor de ${names[0]} (${triad}) más la séptima, ${names[3]}. Con tres notas basta ${names[1]}–${names[3]}–${names[0]}.`;
    case '6':
    case 'm6':
      return `${t}: el acorde ${c.kind === 'm6' ? 'menor' : 'mayor'} de ${names[0]} (${triad}) más la sexta, ${names[3]}, un tono por encima de la quinta.`;
    case 'm7b5':
      return `${t}: ${names.join('–')}. Es Xm7 con la quinta un semitono más baja; en una tonalidad mayor es el acorde del VII grado.`;
    case 'dim7':
      return `${t}: ${names.join('–')}. Terceras menores una sobre otra (tres semitonos cada una).`;
    case 'add9':
      return `${t}: el acorde mayor de ${names[0]} (${triad}) más la novena, ${names[3]}: la segunda, una octava más arriba. Sin séptima.`;
    case '9':
    case 'maj9':
    case 'm9':
      return `${t}: ${names[0]}${c.kind === '9' ? '7' : c.kind === 'maj9' ? 'maj7' : 'm7'} (${names.slice(0, 4).join('–')}) más la novena, ${names[4]}, un tono por encima de la fundamental. La quinta se puede omitir.`;
    case '13':
      return `${t}: ${names[0]}7 (${names[0]}–${names[1]}–${names[3]}) más la trecena, ${names[5]}: la sexta, una octava más arriba. La quinta y la novena son opcionales.`;
  }
  return `${t} = ${symbolTitle(c)}: ${c.kind === 'm' ? 'en la posición de cinco dedos menor' : 'en la posición de cinco dedos'} de ${names[0]}, los dedos 1, 3 y 5 (${names.join('–')}).`;
}

/** El acorde en posición fundamental, cerca de `near` (con séptima o tensiones, las notas que tienen que sonar). */
export function symbolVoicing(c: ChordSymbol, near = 60): number[] {
  const root = spellingPc(c.root);
  let bass = near - ((near - root + 120) % 12);
  if (near - bass > 6) bass += 12;
  const k = KINDS[c.kind];
  return k.required.map((i) => bass + k.steps[i]);
}

// --- Funciones: los grados de la tonalidad ---

export type Degree = 'I' | 'ii' | 'IV' | 'V' | 'V7' | 'vi';

const DEGREE_INDEX: Record<Degree, number> = { I: 0, ii: 1, IV: 3, V: 4, V7: 4, vi: 5 };
const DEGREE_KIND: Record<Degree, ChordKind> = { I: 'M', ii: 'm', IV: 'M', V: 'M', V7: '7', vi: 'm' };
/** Lo que se dice en clase de cada función. */
export const DEGREE_NAMES: Record<Degree, string> = {
  I: 'tónica',
  ii: 'supertónica',
  IV: 'subdominante',
  V: 'dominante',
  V7: 'dominante con séptima',
  vi: 'superdominante (relativo menor)',
};

/** El acorde de un grado en una tonalidad mayor: en Sol, IV = C; V7 = D7; vi = Em. */
export function degreeChord(tonic: Tonic, degree: Degree): ChordSymbol {
  const n = majorScale(tonic, 4)[DEGREE_INDEX[degree]];
  const letter = 'cdefgab'.indexOf(n.vex[0]);
  const acc = n.vex.slice(1, n.vex.indexOf('/'));
  return { root: { letter, alt: acc === '#' ? 1 : acc === 'b' ? -1 : 0 }, kind: DEGREE_KIND[degree] };
}

export function degreeHint(tonic: Tonic, degree: Degree): string {
  const c = degreeChord(tonic, degree);
  const n = DEGREE_INDEX[degree] + 1;
  const quality = c.kind === 'm' ? 'menor' : c.kind === '7' ? 'mayor con séptima' : 'mayor';
  return `Cuenta en la escala de ${tonicName(tonic)} mayor hasta el ${n}.º grado: ${spelledName(c.root)}. Sobre él, el acorde es ${quality} (${symbolText(c)}): ${symbolSpellings(c).map(spelledName).join('–')}. Usa solo notas de la escala.`;
}

// --- La séptima de dominante y sus inversiones (RCM, niveles 5 y 6) ---

export interface SeventhInfo {
  /** Clases de altura de fundamental, tercera, quinta y séptima. */
  pcs: number[];
  /** Sus nombres escritos: "Sol", "Si", "Re", "Fa". */
  names: string[];
  /** El cifrado: "G7". */
  title: string;
}

/** El V7 de una tonalidad mayor: en Do, Sol7 (Sol–Si–Re–Fa). */
export function dominantChord(key: Tonic): SeventhInfo {
  const c = degreeChord(key, 'V7');
  const sp = symbolSpellings(c);
  return { pcs: sp.map(spellingPc), names: sp.map(spelledName), title: symbolText(c) };
}

/** Las cuatro notas en posición cerrada, en el estado pedido, con la de abajo cerca de `near`. */
export function voicing7(key: Tonic, inversion: Inversion, near = 60): number[] {
  const { pcs } = dominantChord(key);
  const order = [...pcs.slice(inversion), ...pcs.slice(0, inversion)];
  let bass = near - ((near - order[0] + 120) % 12);
  if (near - bass > 6) bass += 12;
  const out = [bass];
  for (const pc of order.slice(1)) {
    let n = out[out.length - 1] + 1;
    while (pitchClass(n) !== pc) n++;
    out.push(n);
  }
  return out;
}

/** Se pidió el V7 de `key` en `inversion` y se tocaron `played` (cuatro teclas). */
export function checkChord7(key: Tonic, inversion: Inversion, played: number[]): Diagnosis {
  const chord = dominantChord(key);
  const notes = [...new Set(played)].sort((a, b) => a - b);
  const pcs = new Set(notes.map(pitchClass));
  const missing = chord.pcs.filter((p) => !pcs.has(p));
  const extra = [...pcs].filter((p) => !chord.pcs.includes(p));
  if (!missing.length && !extra.length) {
    if (notes[notes.length - 1] - notes[0] >= 12)
      return { ok: false, message: 'Son las notas del acorde, pero muy separadas: tócalas juntas, dentro de una octava.' };
    const got = chord.pcs.indexOf(pitchClass(notes[0])) as Inversion;
    if (got === inversion) return { ok: true, message: '' };
    return {
      ok: false,
      message: `Son las notas de ${chord.title}, pero en ${INVERSION_NAMES[got]}: abajo tiene que estar ${chord.names[inversion]}.`,
    };
  }
  const list = `${chord.names[0]}, ${chord.names[1]}, ${chord.names[2]} y ${chord.names[3]}`;
  if (missing.length === 1 && missing[0] === chord.pcs[3] && !extra.length)
    return { ok: false, message: `Falta la séptima, ${chord.names[3]}: un tono por debajo de la fundamental.` };
  return { ok: false, message: `Las notas de ${chord.title} son ${list}.` };
}

export function chordHint7(key: Tonic, inversion: Inversion): string {
  const { names } = dominantChord(key);
  if (inversion === 0)
    return `El acorde mayor de ${names[0]} (${names[0]}–${names[1]}–${names[2]}) más la séptima, ${names[3]}, encima.`;
  const order = [...names.slice(inversion), ...names.slice(0, inversion)];
  const moved = ['', 'la nota de abajo', 'las dos notas de abajo', 'las tres notas de abajo'][inversion];
  return `Toma el acorde en estado fundamental (${names.join('–')}) y sube ${moved} una octava: ${order.join('–')}.`;
}
