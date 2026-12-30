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
  vexName,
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
  const d = diatonicIndex(target) - diatonicIndex(guide);
  return {
    message: `Lee desde la nota guía: ${noteName(guide)}, en ${staffWhere(guide, clef)}. Desde ahí, la nota ${d > 0 ? 'sube' : 'baja'} ${distanceName(d)}, ${distanceHow(d, isLine(staffPosition(target, clef)))}.`,
    guide,
  };
}

// --- Leer por distancias (lectura por intervalos) ---
//
// Como enseñan Music Tree (Frances Clark) y Faber («guide notes», «step/skip»): no se cuenta línea por línea desde
// abajo, se lee la distancia desde una nota que ya se conoce, la anterior o una nota guía. Paso = 2.ª (de línea al
// espacio de al lado), salto = 3.ª (de línea a línea), y desde la 4.ª, el número.

/** Una nota escrita: su tecla y, si se conoce, cómo está escrita ("f#/4"), que manda para leer la distancia. */
export interface Written {
  midi: number;
  vex?: string;
}

/** Índice diatónico de la nota tal como está escrita (la letra, sin la alteración). */
export function writtenIndex(w: Written): number {
  const m = w.vex ? /^([a-g])(?:##|#|bb|b|n)?\/(-?\d+)$/i.exec(w.vex) : null;
  if (m) return Number(m[2]) * 7 + 'cdefgab'.indexOf(m[1].toLowerCase());
  return isBlack(w.midi) ? diatonicIndex(w.midi - 1) : diatonicIndex(w.midi);
}

/** Nombre de la distancia: «un paso (2.ª)», «un salto (3.ª)», «una 4.ª»… */
export function distanceName(steps: number): string {
  const n = Math.abs(steps);
  if (n === 0) return 'la misma nota';
  if (n === 1) return 'un paso (2.ª)';
  if (n === 2) return 'un salto (3.ª)';
  if (n === 7) return 'una octava';
  if (n > 7) return 'más de una octava';
  return `una ${n + 1}.ª`;
}

/** Cómo se ve y cómo se toca una distancia: «del espacio a la línea de al lado: la tecla blanca de al lado». */
export function distanceHow(steps: number, targetOnLine: boolean): string {
  const n = Math.abs(steps);
  const to = targetOnLine ? 'línea' : 'espacio';
  const fromPlace = (onLine: boolean) => (onLine ? 'la línea' : 'el espacio');
  const de = (onLine: boolean) => (onLine ? 'de la línea' : 'del espacio');
  if (n === 0) return `en ${fromPlace(targetOnLine)} de antes: la misma tecla`;
  const staff =
    n === 1
      ? `${de(!targetOnLine)} ${targetOnLine ? 'a la línea' : 'al espacio'} de al lado`
      : n % 2 === 0
        ? `de ${to} a ${to}`
        : `${de(!targetOnLine)} ${targetOnLine ? 'a una línea' : 'a un espacio'}`;
  const keys = n === 1 ? 'la tecla blanca de al lado' : `deja ${n - 1} tecla${n > 2 ? 's' : ''} blanca${n > 2 ? 's' : ''} en medio`;
  return `${staff}: ${keys}`;
}

const nameOf = (w: Written) => (w.vex ? vexName(w.vex) : noteName(w.midi));

/**
 * Pista tras un fallo leyendo en el pentagrama, sin dar la respuesta: qué distancia tocaste y cuál está escrita,
 * desde la nota anterior (si está cerca, hasta una 5.ª) o desde la nota guía más cercana.
 * `played` es la tecla tocada (en la octava escrita, si la nota va bajo 8va).
 */
export function readingHint(target: Written, played: number, clef: Clef | null, from?: Written | null): string {
  const p = noteName(played);
  const t = writtenIndex(target);
  const natural = fromDiatonic(t);
  const acc = target.midi - natural;

  if (pitchClass(played) === pitchClass(target.midi) && played !== target.midi)
    return `Tocaste ${p}: el nombre es correcto, pero la octava no. La nota está ${played < target.midi ? 'más arriba (a la derecha)' : 'más abajo (a la izquierda)'}.`;
  if (!isBlack(played) && diatonicIndex(played) === t && acc !== 0) {
    const written = !!target.vex && /^[a-g](#|b)/i.test(target.vex);
    return `Tocaste ${p}: es esa nota, pero lleva ${acc > 0 ? 'sostenido' : 'bemol'}${written ? '' : ' (por la armadura)'}: la tecla negra de ${acc > 0 ? 'la derecha' : 'la izquierda'}.`;
  }
  if (!clef) return `Tocaste ${p}. ${landmark(pitchClass(natural))}`;

  const onLine = isLine(staffPosition(natural, clef));
  const black = isBlack(played) && acc === 0 ? ', una tecla negra (esta nota es blanca)' : '';
  if (from && Math.abs(t - writtenIndex(from)) <= 4) {
    const f = writtenIndex(from);
    const d = t - f;
    const dp = isBlack(played) ? null : diatonicIndex(played) - f;
    const yours = dp === null || black ? black : dp === 0 ? ': repetiste la nota' : `: ${dp > 0 ? 'subiste' : 'bajaste'} ${distanceName(dp)}`;
    const move = d === 0 ? 'se repite' : `${d > 0 ? 'sube' : 'baja'} ${distanceName(d)}`;
    return `Tocaste ${p}${yours}. Desde ${nameOf(from)}, la nota escrita ${move}, ${distanceHow(d, onLine)}.`;
  }
  const guide = nearestGuide(natural, clef);
  if (guide === natural)
    return `Tocaste ${p}${black}. Es una de tus notas guía: mira la clave y en qué ${onLine ? 'línea' : 'espacio'} está.`;
  const d = t - diatonicIndex(guide);
  return `Tocaste ${p}${black}. Busca la nota guía más cercana: ${noteName(guide)}, en ${staffWhere(guide, clef)}. Desde ahí, la nota ${d > 0 ? 'sube' : 'baja'} ${distanceName(d)}, ${distanceHow(d, onLine)}.`;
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
