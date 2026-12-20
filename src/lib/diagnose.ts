// Diagnóstico de errores de lectura: qué tipo de error es y qué decirle al alumno.
//
// Se aprende más intentando y recibiendo una corrección informativa que recibiendo la respuesta antes
// (Kornell, Hays y Bjork, 2009; Metcalfe, 2017). Por eso la ayuda va por pasos, siempre después de un
// intento: 1) qué hiciste mal; 2) la estrategia (nota guía o referencia del teclado); 3) la respuesta.
import {
  type Clef,
  diatonicIndex,
  fromDiatonic,
  isBlack,
  noteName,
  pcName,
  pitchClass,
  staffWhere,
  staffPosition,
  friendlyName,
} from './notes.ts';

export type ReadingError =
  /** Línea por espacio: la nota de al lado. */
  | 'line-space'
  /** Una línea o un espacio de más o de menos. */
  | 'count'
  /** Nombre correcto en otra octava. */
  | 'octave'
  /** Leída en la otra clave. */
  | 'clef'
  /** Error en una nota con líneas adicionales. */
  | 'ledger'
  /** Tecla negra vecina. */
  | 'semitone'
  /** Perdido en el teclado (sin pentagrama). */
  | 'landmark'
  | 'other';

export interface Diagnosis {
  kind: ReadingError;
  message: string;
}

/** Notas guía de cada clave: las mismas de las lecciones "Notas guía". */
export const GUIDES: Record<Clef, number[]> = {
  treble: [60, 67, 72, 77], // Do central, Sol (2.ª línea), Do5 (3.er espacio), Fa5 (5.ª línea)
  bass: [43, 48, 53, 60], // Sol2 (1.ª línea), Do3 (2.º espacio), Fa3 (4.ª línea), Do central
};

/** Referencias del teclado: los grupos de 2 y 3 teclas negras. */
const LANDMARK: Record<number, string> = {
  0: 'está justo a la izquierda del grupo de 2 teclas negras',
  2: 'está entre las 2 teclas negras del grupo de 2',
  4: 'está justo a la derecha del grupo de 2 teclas negras',
  5: 'está justo a la izquierda del grupo de 3 teclas negras',
  7: 'está entre la 1.ª y la 2.ª tecla negra del grupo de 3',
  9: 'está entre la 2.ª y la 3.ª tecla negra del grupo de 3',
  11: 'está justo a la derecha del grupo de 3 teclas negras',
};

export function landmark(pc: number): string {
  return `El ${pcName(pc)} ${LANDMARK[pc]}.`;
}

const CLEF_NAME: Record<Clef, string> = { treble: 'clave de Sol', bass: 'clave de Fa' };

/** La nota que estaría en la misma posición en la otra clave. */
function otherClefNote(target: number, clef: Clef): number {
  // Misma línea: en clave de Sol se lee 12 notas blancas (una 13.ª) más arriba que en clave de Fa.
  return fromDiatonic(diatonicIndex(target) + (clef === 'bass' ? 12 : -12));
}

const isLine = (pos: number) => pos % 2 === 0;

export interface DiagnoseOptions {
  clef: Clef | null;
  /** La lección mezcla claves: se busca también la confusión de clave en clave de Sol. */
  mixedClefs?: boolean;
  /** "Tocaste" o "Elegiste". */
  verb?: string;
  /** Si importa la octava (tocar la nota exacta). */
  exact?: boolean;
}

/** Primer paso: qué pasó, sin decir la respuesta (salvo cuando el nombre ya era correcto). */
export function diagnose(target: number, played: number, o: DiagnoseOptions): Diagnosis {
  const verb = o.verb ?? 'Tocaste';
  const p = noteName(played);

  if (pitchClass(played) === pitchClass(target)) {
    const dir = played < target ? 'más arriba (a la derecha)' : 'más abajo (a la izquierda)';
    return {
      kind: 'octave',
      message: `${verb} ${p}: el nombre es correcto, pero la octava no. La nota está ${dir}.`,
    };
  }

  if (!o.clef) {
    if (isBlack(played)) return { kind: 'landmark', message: `${verb} una tecla negra. Buscamos una tecla blanca.` };
    const group = [0, 2, 4].includes(pitchClass(target)) ? 2 : 3;
    return {
      kind: 'landmark',
      message: `${verb} ${pcName(played)}. Busca primero un grupo de ${group} teclas negras.`,
    };
  }

  if (isBlack(played) && Math.abs(played - target) === 1)
    return {
      kind: 'semitone',
      message: `${verb} una tecla negra vecina. Esta nota no lleva sostenido ni bemol: es una tecla blanca.`,
    };

  const other = otherClefNote(target, o.clef);
  if ((o.clef === 'bass' || o.mixedClefs) && pitchClass(played) === pitchClass(other)) {
    const wrongClef = o.clef === 'bass' ? 'treble' : 'bass';
    return {
      kind: 'clef',
      message: `${verb} ${pcName(played)}: así se llamaría en ${CLEF_NAME[wrongClef]}. Mira la clave del principio: es ${CLEF_NAME[o.clef]}.`,
    };
  }

  if (isBlack(played)) return { kind: 'other', message: `${verb} ${p}, una tecla negra. Esta nota es una tecla blanca.` };

  // Distancia en notas blancas. Si no importa la octava, la más corta entre los dos nombres.
  let steps = diatonicIndex(played) - diatonicIndex(target);
  if (!o.exact) steps = ((((steps + 3) % 7) + 7) % 7) - 3;
  const pos = staffPosition(target, o.clef);
  const ledger = pos < 0 || pos > 8;
  const up = steps > 0;

  if (ledger && Math.abs(steps) <= 2)
    return {
      kind: 'ledger',
      message: `${verb} ${p}. La nota tiene líneas adicionales: se cuentan igual que las del pentagrama (línea, espacio, línea…).`,
    };
  if (Math.abs(steps) === 1)
    return {
      kind: 'line-space',
      message: `${verb} ${p}, la nota de ${up ? 'arriba' : 'abajo'}. La nota está en ${isLine(pos) ? 'una línea' : 'un espacio'}; ${p} estaría en ${isLine(pos) ? 'el espacio' : 'la línea'} de ${up ? 'encima' : 'debajo'}.`,
    };
  if (Math.abs(steps) === 2)
    return {
      kind: 'count',
      message: `${verb} ${p}: te desviaste ${isLine(pos) ? 'una línea' : 'un espacio'} hacia ${up ? 'arriba' : 'abajo'}. Cuenta las ${isLine(pos) ? 'líneas' : 'espacios'} desde abajo.`,
    };
  return { kind: 'other', message: `${verb} ${p}, bastante lejos. Busca primero la nota guía más cercana.` };
}

/** La nota guía más cercana a la nota buscada (en notas blancas). */
export function nearestGuide(target: number, clef: Clef): number {
  const d = diatonicIndex(target);
  return GUIDES[clef].reduce((a, b) => (Math.abs(diatonicIndex(b) - d) < Math.abs(diatonicIndex(a) - d) ? b : a));
}

/** Segundo paso: la estrategia para encontrarla uno mismo. */
export function strategy(target: number, clef: Clef | null): { message: string; guide?: number } {
  if (!clef) return { message: landmark(pitchClass(target)) };
  const guide = nearestGuide(target, clef);
  if (guide === target)
    return { message: `Es una de las notas guía: mira la clave y en qué ${isLine(staffPosition(target, clef)) ? 'línea' : 'espacio'} está.`, guide };
  return {
    message: `Cuenta desde la nota guía: ${noteName(guide)}, en ${staffWhere(guide, clef)}. Línea, espacio, línea…`,
    guide,
  };
}

/** Tercer paso: la respuesta. */
export function reveal(target: number, clef: Clef | null, exact: boolean): string {
  const name = exact ? friendlyName(target) : pcName(pitchClass(target));
  return clef ? `Es ${name}, en ${staffWhere(target, clef)}.` : `Es ${name}: ${LANDMARK[pitchClass(target)]}.`;
}

// --- Para el resumen de errores frecuentes ---

export const ERROR_INFO: Record<Exclude<ReadingError, 'other'>, { label: string; advice: string; lesson: string }> = {
  'line-space': {
    label: 'Confundes línea y espacio',
    advice: 'Antes de tocar, di si la nota está en una línea o en un espacio.',
    lesson: 'u1-l4',
  },
  count: {
    label: 'Cuentas una línea de más o de menos',
    advice: 'Lee por distancias desde la nota anterior: paso o salto.',
    lesson: 'u1-p1',
  },
  octave: {
    label: 'Aciertas el nombre, pero no la octava',
    advice: 'Ubica primero el Do central y cuenta las octavas desde él.',
    lesson: 'u0-l5',
  },
  clef: {
    label: 'Lees en la clave equivocada',
    advice: 'Mira siempre la clave antes de la primera nota.',
    lesson: 'u3-l1',
  },
  ledger: {
    label: 'Te pierdes en las líneas adicionales',
    advice: 'Cuéntalas desde el pentagrama, de dos en dos.',
    lesson: 'p-l5',
  },
  semitone: {
    label: 'Tocas teclas negras vecinas',
    advice: 'Mira la tecla antes de tocarla; sin alteraciones, todo es blanco.',
    lesson: 'u0-l4',
  },
  landmark: {
    label: 'Te pierdes en el teclado',
    advice: 'Usa los grupos de 2 y 3 teclas negras como referencia.',
    lesson: 'u0-l4',
  },
};
