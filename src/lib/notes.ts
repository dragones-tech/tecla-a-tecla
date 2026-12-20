// Utilidades de notas: números MIDI, nombres (solfeo o letras) y posición en el pentagrama.
// Convención de octavas científica: Do4 = C4 = Do central = MIDI 60.

export const PIANO_LOW = 21; // La0
export const PIANO_HIGH = 108; // Do8
export const MIDDLE_C = 60;

export type Clef = 'treble' | 'bass';

/** Clases de altura (0-11) de las teclas blancas. */
export const WHITE_PCS = [0, 2, 4, 5, 7, 9, 11] as const;

export const SOLFEGE = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'] as const;
/** Nomenclatura en letras (anglosajona), en el mismo orden que SOLFEGE. */
export const LETTER_NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
const LETTERS = ['c', 'd', 'e', 'f', 'g', 'a', 'b'] as const;

/** Nombre de cada clase de altura, con sostenidos. */
const PC_SOLFEGE = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
const PC_LETTERS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

/** Cómo se nombran las notas: solfeo (Do), letras (C) o ambas (Do (C)). */
export type Naming = 'solfege' | 'letters' | 'both';

let naming: Naming = 'solfege';

export function setNaming(n: Naming): void {
  naming = n;
}

export function getNaming(): Naming {
  return naming;
}

/** Ejecuta fn con otra nomenclatura (p. ej., una lección que fuerza las letras). */
export function withNaming<T>(n: Naming | undefined, fn: () => T): T {
  if (!n || n === naming) return fn();
  const prev = naming;
  naming = n;
  try {
    return fn();
  } finally {
    naming = prev;
  }
}

/** Combina los dos nombres según la nomenclatura activa. */
export function formatNames(solfege: string, letters: string, n: Naming = naming): string {
  if (n === 'solfege') return solfege;
  if (n === 'letters') return letters;
  return `${solfege} (${letters})`;
}

export function pitchClass(midi: number): number {
  return ((midi % 12) + 12) % 12;
}

export function octave(midi: number): number {
  return Math.floor(midi / 12) - 1;
}

export function isBlack(midi: number): boolean {
  return !WHITE_PCS.includes(pitchClass(midi) as (typeof WHITE_PCS)[number]);
}

/** "Do", "C" o "Do (C)", según la nomenclatura. */
export function pcName(pc: number, n: Naming = naming): string {
  const i = pitchClass(pc);
  return formatNames(PC_SOLFEGE[i], PC_LETTERS[i], n);
}

/** "Do4", "C4" o "Do4 (C4)", según la nomenclatura. */
export function noteName(midi: number, n: Naming = naming): string {
  const i = pitchClass(midi);
  const o = octave(midi);
  return formatNames(`${PC_SOLFEGE[i]}${o}`, `${PC_LETTERS[i]}${o}`, n);
}

/** Nombre de una nota escrita, con su alteración tal como está en la partitura: "bb/4" → "Si♭4 (B♭4)". */
export function vexName(vex: string, n: Naming = naming): string {
  const m = /^([a-g])(##|#|bb|b)?\/(\d)$/.exec(vex);
  if (!m) return vex;
  const i = 'cdefgab'.indexOf(m[1]);
  const acc = ({ '##': '𝄪', '#': '♯', b: '♭', bb: '𝄫' } as Record<string, string>)[m[2] ?? ''] ?? '';
  return formatNames(`${SOLFEGE[i]}${acc}${m[3]}`, `${LETTER_NAMES[i]}${acc}${m[3]}`, n);
}

/** Índice diatónico absoluto (Do0 = 0, Re0 = 1...). Solo para teclas blancas. */
export function diatonicIndex(midi: number): number {
  const step = WHITE_PCS.indexOf(pitchClass(midi) as (typeof WHITE_PCS)[number]);
  if (step < 0) throw new Error(`${midi} no es una tecla blanca`);
  return octave(midi) * 7 + step;
}

/** Inverso de diatonicIndex. */
export function fromDiatonic(index: number): number {
  const oct = Math.floor(index / 7);
  const step = ((index % 7) + 7) % 7;
  return (oct + 1) * 12 + WHITE_PCS[step];
}

/** Teclas blancas entre low y high, ambas incluidas. */
export function whiteKeysBetween(low: number, high: number): number[] {
  const out: number[] = [];
  for (let m = low; m <= high; m++) if (!isBlack(m)) out.push(m);
  return out;
}

/** Clave de VexFlow, p. ej. "c/4". */
export function vexKey(midi: number): string {
  const step = WHITE_PCS.indexOf(pitchClass(midi) as (typeof WHITE_PCS)[number]);
  return `${LETTERS[step]}/${octave(midi)}`;
}

/** Clave de VexFlow con alteración: las teclas negras con ♭ si la armadura lleva bemoles, si no con ♯. */
export function vexSpelled(midi: number, flats = false): string {
  if (!isBlack(midi)) return vexKey(midi);
  const base = flats ? midi + 1 : midi - 1;
  return vexKey(base).replace('/', flats ? 'b/' : '#/');
}

/**
 * Posición en el pentagrama: 0 = línea inferior, 1 = primer espacio, 2 = segunda línea...
 * Negativo = por debajo (líneas adicionales).
 */
export function staffPosition(midi: number, clef: Clef): number {
  const bottomLine = clef === 'treble' ? 64 /* Mi4 */ : 43; /* Sol2 */
  return diatonicIndex(midi) - diatonicIndex(bottomLine);
}

/**
 * Dónde está la nota en el pentagrama, para las pistas: "1.ª línea", "2.º espacio" o, fuera del
 * pentagrama, con artículo ("la 1.ª línea adicional de abajo", "el espacio justo encima del pentagrama").
 */
export function staffHint(midi: number, clef: Clef): string {
  const pos = staffPosition(midi, clef);
  if (pos >= 0 && pos <= 8) {
    const n = Math.floor(pos / 2) + 1;
    if (pos % 2 === 0) return `${n}.ª línea`;
    return `${n}${n === 1 || n === 3 ? '.er' : '.º'} espacio`;
  }
  const below = pos < 0;
  const over = below ? -pos : pos - 8;
  if (over === 1) return `el espacio justo ${below ? 'debajo' : 'encima'} del pentagrama`;
  const n = Math.floor(over / 2);
  if (over % 2 === 0) return `la ${n}.ª línea adicional de ${below ? 'abajo' : 'arriba'}`;
  return `el espacio ${below ? 'bajo' : 'sobre'} la ${n}.ª línea adicional`;
}

/** Igual que staffHint, siempre con artículo, para usarlo en una frase: "en la 1.ª línea". */
export function staffWhere(midi: number, clef: Clef): string {
  const h = staffHint(midi, clef);
  if (h.startsWith('la ') || h.startsWith('el ')) return h;
  return `${h.endsWith('línea') ? 'la' : 'el'} ${h}`;
}

/** Nombre con apodo para el Do central. */
export function friendlyName(midi: number): string {
  if (midi !== MIDDLE_C) return noteName(midi);
  return formatNames('Do central (Do4)', 'C central (C4)', naming === 'both' ? 'solfege' : naming) +
    (naming === 'both' ? ' = C4' : '');
}

/** Consigna "Toca un Do" / "Toca la nota C" / "Toca un Do (C)". */
export function playPrompt(pc: number): string {
  return naming === 'letters' ? `Toca la nota ${pcName(pc)}` : `Toca un ${pcName(pc)}`;
}
