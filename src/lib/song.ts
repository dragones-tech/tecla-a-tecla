// Canciones con cifrado: la melodía escrita y, encima, las letras de los acordes (C, G7…) que acompaña la izquierda.
// Es lo que enseña el piano funcional (class piano) y lo que traen los cancioneros: la izquierda no está escrita,
// el pianista elige cómo tocar cada acorde. Por eso se acepta cualquier inversión.
import { pitchClass, SOLFEGE } from './notes.ts';
import { bassPc, parseSymbol, symbolDegreePc, symbolPcs, symbolSpellings, symbolText } from './harmony.ts';
import type { PieceNote } from './score.ts';

/** Un acorde del cifrado: empieza `offset` negras después del principio del compás. */
export interface ChordMark {
  offset: number;
  symbol: string;
}

/**
 * "C | C G7 | F@1 C@3 | G7" → acordes por compás. Sin @, los acordes del compás se reparten a partes iguales;
 * con @n, empiezan en la negra n (desde 1). `lengths`: negras de cada compás.
 */
export function parseChords(text: string, lengths: number[]): ChordMark[][] {
  const bars = text
    .split('|')
    .map((b) => b.trim())
    .filter((b, i, all) => b || (i > 0 && i < all.length - 1));
  if (bars.length !== lengths.length) throw new Error(`Cifrado: ${bars.length} compases, la melodía tiene ${lengths.length}`);
  return bars.map((bar, i) => {
    const toks = bar.split(/\s+/).filter(Boolean);
    return toks.map((tok, k) => {
      const [symbol, at] = tok.split('@');
      parseSymbol(symbol);
      const offset = at ? Number(at) - 1 : (lengths[i] / toks.length) * k;
      if (!(offset >= 0 && offset < lengths[i])) throw new Error(`Cifrado fuera del compás ${i + 1}: ${tok}`);
      return { offset, symbol };
    });
  });
}

/**
 * La forma de tocarlo que se enseña primero: la posición de Do de los métodos para adultos (Alfred), con las notas
 * entre Si2 y La♯3: C = Do–Mi–Sol, G7 = Si–Fa–Sol, F = Do–Fa–La. Es la que se marca como ayuda tras un fallo
 * y la que suena en «Escuchar». En la séptima, sin la quinta.
 */
export function defaultVoicing(symbol: string): number[] {
  return symbolPcs(parseSymbol(symbol))
    .required.map((pc) => 47 + ((pc - 47 + 120) % 12))
    .sort((a, b) => a - b);
}

/**
 * Cómo acompaña la izquierda, en el orden del piano funcional: plaqué = el acorde entero en cada letra;
 * quebrado = una nota por tiempo desde la fundamental (fundamental, tercera, quinta, tercera…);
 * vals = la fundamental en el primer tiempo y el acorde en los otros dos;
 * Alberti = corcheas grave–agudo–medio–agudo (fundamental, quinta, tercera, quinta);
 * a dos manos = el bajo con la izquierda y el acorde con la derecha, juntos en cada letra (etapa 4).
 *
 * Etapa 6, piano popular, en 4/4 (ver STYLES): balada, bolero, bossa nova (básica y con síncopas) y el shuffle del
 * blues; y los voicings de Levine (The Jazz Piano Book): shell = la fundamental con la tercera o la séptima, debajo
 * de la melodía; sin fundamental (rootless) = tercera, séptima y tensiones, sin el bajo.
 */
export type Accompaniment =
  | 'block'
  | 'broken'
  | 'waltz'
  | 'alberti'
  | 'twohand'
  | 'ballad'
  | 'bolero'
  | 'bossa'
  | 'bossa-sync'
  | 'shuffle'
  | 'shell'
  | 'rootless';

/**
 * Qué se pide en cada nota de la izquierda: el acorde, su fundamental, cualquier nota suya o, en el vals,
 * el acorde de los tiempos débiles (dos notas suyas, sin exigir la fundamental). Etapa 6: la quinta sola
 * (el bajo secundario), el acorde con la quinta en el bajo (full5), fundamental y quinta o fundamental y sexta
 * (el shuffle del blues), el shell y el voicing sin fundamental.
 */
export type ChordRole = 'chord' | 'root' | 'tone' | 'upper' | 'full' | 'fifth' | 'full5' | 'r5' | 'r6' | 'shell' | 'rootless';

/** Los papeles en los que se tocan varias teclas a la vez. */
export const MANY_KEYS: ChordRole[] = ['chord', 'upper', 'full', 'full5', 'r5', 'r6', 'shell', 'rootless'];

/**
 * Los patrones de estilo, por posición en el compás de 4/4 (en negras): qué papel empieza en cada punto.
 * - Balada: la izquierda en corcheas, fundamental–quinta–octava–quinta, y el acorde con la derecha en 1 y 3
 *   (los métodos de piano pop: «Playing Pop Ballads»; Pianist Magazine).
 * - Bolero: el patrón clásico cubano, de dos células: bajo en la primera corchea y acorde en la negra y la corchea
 *   siguientes; luego cuatro corcheas bajo–acorde–bajo–acorde, alternando el bajo principal (fundamental) y el
 *   secundario (quinta) (Ayuntamiento de Toledo, Iniciación musical: «El bolero»).
 * - Bossa nova: el bajo, sin síncopa, en 1 (fundamental) y 3 (quinta) (J. Kovarsky, Yamaha); la derecha, como enseña
 *   Jovino Santos Neto: primero el acorde en 1 y 3; después, además, justo tras el 2 y justo antes del 4.
 * - Shuffle: fundamental y quinta, fundamental y sexta, en negras (M. Harrison, blues piano; la base del boogie-woogie).
 */
const STYLES: Partial<Record<Accompaniment, [number, ChordRole][]>> = {
  ballad: [[0, 'full'], [0.5, 'fifth'], [1, 'root'], [1.5, 'fifth'], [2, 'full'], [2.5, 'fifth'], [3, 'root'], [3.5, 'fifth']],
  bolero: [[0, 'root'], [0.5, 'upper'], [1.5, 'upper'], [2, 'root'], [2.5, 'upper'], [3, 'fifth'], [3.5, 'upper']],
  bossa: [[0, 'full'], [2, 'full5']],
  'bossa-sync': [[0, 'full'], [1.5, 'upper'], [2, 'full5'], [2.5, 'upper']],
  shuffle: [[0, 'r5'], [1, 'r5'], [2, 'r6'], [3, 'r6']],
};

/** El acorde quebrado, de la fundamental hacia arriba, entre Do3 y Si3 (la séptima, sin la quinta). */
function brokenVoicing(symbol: string): number[] {
  const c = parseSymbol(symbol);
  const pcs = symbolPcs(c).required;
  const root = 48 + ((pcs[0] - 48 + 120) % 12);
  return pcs.map((pc) => root + ((pc - pcs[0] + 12) % 12));
}

/**
 * La izquierda que no está escrita, a partir del cifrado: en plaqué, un acorde por letra (en la posición de Do)
 * hasta la siguiente; en quebrado, una nota por tiempo. Sirve para el ejemplo, el teclado y los momentos de la pieza;
 * no se dibuja.
 */
export function chordHand(
  chords: ChordMark[][],
  lengths: number[],
  pattern: Accompaniment = 'block',
): { notes: PieceNote[]; symbols: (string | null)[]; roles: ChordRole[]; sizes: number[] } {
  const notes: PieceNote[] = [];
  const symbols: (string | null)[] = [];
  const roles: ChordRole[] = [];
  const sizes: number[] = [];
  const rest = (beats: number): PieceNote => ({ midi: null, vex: 'b/4', midis: [], vexes: [], duration: 'q', dotted: false, beats });
  const push = (n: PieceNote, symbol: string | null, role: ChordRole) => {
    notes.push(n);
    symbols.push(symbol);
    roles.push(role);
  };
  const note = (midis: number[], beats: number): PieceNote => ({ midi: midis[0], vex: 'c/3', midis, vexes: [], duration: 'q', dotted: false, beats });
  chords.forEach((marks, i) => {
    const before = notes.length;
    const ends = [...marks.slice(1).map((m) => m.offset), lengths[i]];
    if (!marks.length || marks[0].offset > 0) push(rest(marks[0]?.offset ?? lengths[i]), null, 'chord');
    marks.forEach((m, k) => {
      const span = ends[k] - m.offset;
      const c = parseSymbol(m.symbol);
      const style = STYLES[pattern];
      if (style) {
        // Las teclas que suenan en el ejemplo: el bajo entre Do2 y Si2 y el acorde de la derecha alrededor del Do central.
        const bass = 36 + ((bassPc(c) - 36 + 120) % 12);
        const fifthPc = symbolDegreePc(c, 'fifth') ?? bassPc(c);
        const fifth = bass + ((fifthPc - bass + 120) % 12);
        const upper = symbolPcs(c).required.map((pc) => 55 + ((pc - 55 + 120) % 12)).sort((a, b) => a - b);
        const keys: Record<ChordRole, number[]> = {
          full: [bass, ...upper],
          full5: [fifth - (fifth - bass > 6 ? 12 : 0), ...upper],
          upper,
          chord: upper,
          root: [bass],
          tone: [bass],
          fifth: [fifth],
          r5: [bass, bass + 7],
          r6: [bass, bass + 9],
          shell: [bass],
          rootless: upper,
        };
        const points = style.filter(([at]) => at >= m.offset - 1e-6 && at < ends[k] - 1e-6);
        if (!points.length || Math.abs(points[0][0] - m.offset) > 1e-6)
          throw new Error(`El acorde ${m.symbol} del compás ${i + 1} no empieza en un punto del patrón ${pattern}`);
        points.forEach(([at, role], j) => {
          const end = j + 1 < points.length ? points[j + 1][0] : ends[k];
          // En la balada, la segunda fundamental es la octava de arriba.
          const midis = pattern === 'ballad' && role === 'root' ? [bass + 12] : keys[role];
          push(note(midis, end - at), m.symbol, role);
        });
        return;
      }
      if (pattern === 'shell' || pattern === 'rootless') {
        const { required } = symbolPcs(c);
        const root = required[0];
        let midis: number[];
        if (pattern === 'shell') {
          // La fundamental en el bajo y encima la séptima (o la sexta), o la tercera si no hay ninguna.
          const bass = 43 + ((bassPc(c) - 43 + 120) % 12);
          const top = symbolDegreePc(c, 'seventh') ?? required[required.length - 1] ?? symbolDegreePc(c, 'third')!;
          midis = [bass, bass + ((top - bass + 120) % 12)];
        } else {
          // Sin fundamental, en posición cerrada, con la nota de abajo entre Do3 y Do4 (Levine): de las dos formas,
          // la que empieza por la tercera (A) o por la séptima (B), la más cercana a Fa3.
          const rest = required.filter((pc) => pc !== root);
          const third = symbolDegreePc(c, 'third');
          const starts = [third, symbolDegreePc(c, 'seventh')].filter((x): x is number => x !== null);
          const forms = starts.map((st) => {
            const low = 48 + ((st - 48 + 120) % 12);
            return rest.map((pc) => low + ((pc - low + 120) % 12)).sort((a, b) => a - b);
          });
          midis = forms.sort((a, b) => Math.abs(a[0] - 53) - Math.abs(b[0] - 53))[0];
        }
        push(note(midis, span), m.symbol, pattern);
        return;
      }
      if (pattern === 'twohand') {
        // El bajo entre Do2 y Si2 y el acorde de la derecha alrededor del Do central.
        const bass = 36 + ((bassPc(c) - 36 + 120) % 12);
        const upper = symbolPcs(c).required.map((pc) => 55 + ((pc - 55 + 120) % 12)).sort((a, b) => a - b);
        const midis = [bass, ...upper];
        push({ midi: bass, vex: 'c/3', midis, vexes: [], duration: 'w', dotted: false, beats: span }, m.symbol, 'full');
        return;
      }
      if (pattern === 'block') {
        const midis = defaultVoicing(m.symbol);
        push({ midi: midis[0], vex: 'c/3', midis, vexes: [], duration: 'w', dotted: false, beats: span }, m.symbol, 'chord');
        return;
      }
      const v = brokenVoicing(m.symbol);
      if (pattern === 'waltz') {
        // El bajo una octava más grave que el acorde, como en un vals.
        const upper = defaultVoicing(m.symbol);
        for (let b = 0; b < span - 1e-6; b += 1) {
          const beats = Math.min(1, span - b);
          const midis = b === 0 ? [v[0] - 12] : upper;
          push({ midi: midis[0], vex: 'c/3', midis, vexes: [], duration: 'q', dotted: false, beats }, m.symbol, b === 0 ? 'root' : 'upper');
        }
        return;
      }
      const step = pattern === 'alberti' ? 0.5 : 1;
      const order = pattern === 'alberti' ? [0, 2, 1, 2] : [0, 1, 2, 1];
      for (let t = 0, b = 0; b < span - 1e-6; t++, b += step) {
        const midi = v[order[t % 4] % v.length];
        const beats = Math.min(step, span - b);
        const duration = step === 1 ? 'q' : '8';
        push({ midi, vex: 'c/3', midis: [midi], vexes: [], duration, dotted: false, beats }, m.symbol, t === 0 ? 'root' : 'tone');
      }
    });
    sizes.push(notes.length - before);
  });
  return { notes, symbols, roles, sizes };
}

/** ¿Lo pulsado ya cumple lo que se pide? El acorde entero, su fundamental o una nota suya. */
export function roleCovered(symbol: string, role: ChordRole, keys: number[]): boolean {
  if (role === 'chord') return chordCovered(symbol, keys);
  if (role === 'full') {
    // El bajo es la tecla más grave, y el acorde está entero sin contarla (con la otra mano).
    const sorted = [...new Set(keys)].sort((a, b) => a - b);
    return sorted.length > 1 && pitchClass(sorted[0]) === bassPc(parseSymbol(symbol)) && chordCovered(symbol, sorted.slice(1));
  }
  const c = parseSymbol(symbol);
  const sorted = [...new Set(keys)].sort((a, b) => a - b);
  const pcs = new Set(sorted.map(pitchClass));
  const root = symbolPcs(c).all[0];
  if (role === 'full5')
    return sorted.length > 1 && pitchClass(sorted[0]) === symbolDegreePc(c, 'fifth') && chordCovered(symbol, sorted.slice(1));
  if (role === 'fifth') return keys.some((k) => pitchClass(k) === symbolDegreePc(c, 'fifth'));
  if (role === 'r5' || role === 'r6')
    return sorted.length > 0 && pitchClass(sorted[0]) === root && pcs.has((root + (role === 'r5' ? 7 : 9)) % 12);
  if (role === 'shell') {
    // La fundamental abajo y una voz guía: la tercera o la séptima (o la sexta, en un acorde con sexta).
    const guides = [symbolDegreePc(c, 'third'), symbolDegreePc(c, 'seventh') ?? symbolPcs(c).required[2]].filter((x) => x !== null);
    return sorted.length > 1 && pitchClass(sorted[0]) === bassPc(c) && guides.some((g) => pcs.has(g!));
  }
  if (role === 'rootless') return symbolPcs(c).required.filter((pc) => pc !== root).every((pc) => pcs.has(pc));
  if (role === 'root') return keys.some((k) => pitchClass(k) === root);
  if (role === 'upper') return new Set(keys.filter((k) => inChord(symbol, k)).map(pitchClass)).size >= 2;
  return keys.some((k) => inChord(symbol, k));
}

/** ¿Esta tecla puede ser parte de lo que se pide? En el shuffle vale la sexta, que no es del acorde. */
export function roleAccepts(symbol: string, role: ChordRole, midi: number): boolean {
  const c = parseSymbol(symbol);
  const pc = pitchClass(midi);
  const root = symbolPcs(c).all[0];
  if (role === 'root') return pc === root;
  if (role === 'fifth') return pc === symbolDegreePc(c, 'fifth');
  if (role === 'r5') return pc === root || pc === (root + 7) % 12;
  if (role === 'r6') return pc === root || pc === (root + 9) % 12;
  return inChord(symbol, midi);
}

/** Lo que se pide, dicho en palabras: «el acorde C = Do–Mi–Sol», «la fundamental de C (Do)». */
export function roleLabel(symbol: string, role: ChordRole): string {
  if (role === 'chord' || role === 'upper') return `el acorde ${chordLabel(symbol)}`;
  const c = parseSymbol(symbol);
  if (role === 'full') {
    const b = c.bass ?? c.root;
    return `${SOLFEGE[b.letter]}${b.alt === 1 ? '♯' : b.alt === -1 ? '♭' : ''} en el bajo con la izquierda y el acorde ${chordLabel(symbol)} con la derecha`;
  }
  const sp = symbolSpellings(c);
  const name = (x: { letter: number; alt: number }) => SOLFEGE[x.letter] + (x.alt === 1 ? '♯' : x.alt === -1 ? '♭' : '');
  const root = name(sp[0]);
  const t = symbolText(c);
  const at = (pc: number | null) => (pc === null ? '' : name(sp[symbolPcs(c).all.indexOf(pc)]));
  if (role === 'fifth') return `la quinta de ${t} (${at(symbolDegreePc(c, 'fifth'))})`;
  if (role === 'full5') return `${at(symbolDegreePc(c, 'fifth'))} en el bajo con la izquierda y el acorde ${chordLabel(symbol)} con la derecha`;
  if (role === 'r5' || role === 'r6') {
    // La quinta o la sexta escritas desde la fundamental (la sexta de C7 es La, aunque no sea del acorde).
    const letter = (sp[0].letter + (role === 'r5' ? 4 : 5)) % 7;
    const pc = (symbolPcs(c).all[0] + (role === 'r5' ? 7 : 9)) % 12;
    let alt = (pc - [0, 2, 4, 5, 7, 9, 11][letter] + 12) % 12;
    if (alt > 6) alt -= 12;
    return `${root} y ${name({ letter, alt })} (la fundamental de ${t} y su ${role === 'r5' ? 'quinta' : 'sexta'})`;
  }
  if (role === 'shell') {
    const third = at(symbolDegreePc(c, 'third'));
    const seventhPc = symbolDegreePc(c, 'seventh');
    const top = seventhPc !== null ? `la séptima (${at(seventhPc)})` : `la sexta (${name(sp[3])})`;
    return `${root} en el bajo, con la tercera (${third}) o ${top}: el shell de ${t}`;
  }
  if (role === 'rootless') {
    const rootPc = symbolPcs(c).all[0];
    const notes = symbolPcs(c).required.filter((pc) => pc !== rootPc).map(at);
    return `${t} sin la fundamental: ${notes.join('–')}`;
  }
  return role === 'root' ? `la fundamental de ${t} (${root})` : `una nota de ${chordLabel(symbol)}`;
}

/** ¿Esta tecla puede ser parte del acorde? */
export function inChord(symbol: string, midi: number): boolean {
  const c = parseSymbol(symbol);
  return symbolPcs(c).all.includes(pitchClass(midi)) || bassPc(c) === pitchClass(midi);
}

/** ¿Las teclas pulsadas ya forman el acorde? Tríadas: sus tres notas; séptima: fundamental, tercera y séptima. */
export function chordCovered(symbol: string, keys: number[]): boolean {
  const pcs = new Set(keys.map(pitchClass));
  return symbolPcs(parseSymbol(symbol)).required.every((pc) => pcs.has(pc));
}

/** "C = Do–Mi–Sol": cómo se nombra el acorde que se pide (la letra ya es el cifrado; las notas, en solfeo). */
export function chordLabel(symbol: string): string {
  const c = parseSymbol(symbol);
  const names = symbolSpellings(c).map((x) => SOLFEGE[x.letter] + (x.alt === 1 ? '♯' : x.alt === -1 ? '♭' : ''));
  const b = c.bass ? `, con ${SOLFEGE[c.bass.letter]}${c.bass.alt === 1 ? '♯' : c.bass.alt === -1 ? '♭' : ''} en el bajo` : '';
  return `${symbolText(c)} = ${names.join('–')}${b}`;
}

/** El cifrado como se escribe (G7, F♯m, B♭). */
export const chordText = (symbol: string) => symbolText(parseSymbol(symbol));

/** Transporte: subir `steps` notas (letras) y `semitones` semitonos. C → G: 4 y 7; C → F: 3 y 5. */
export interface Transpose {
  semitones: number;
  steps: number;
  /** La tonalidad de llegada, para decirla: «Sol mayor». */
  name: string;
}

/** El cifrado transportado, bien escrito: C → G, G7 → D7, F → B♭ (no A♯). */
export function transposeSymbol(symbol: string, t: Transpose): string {
  const c = parseSymbol(symbol);
  const letter = (c.root.letter + t.steps) % 7;
  const pc = (symbolPcs(c).all[0] + t.semitones) % 12;
  const natural = [0, 2, 4, 5, 7, 9, 11][letter];
  let alt = (pc - natural + 12) % 12;
  if (alt > 6) alt -= 12;
  const acc = alt === 1 ? '#' : alt === -1 ? 'b' : '';
  const suffix = c.kind === 'M' ? '' : c.kind;
  let bass = '';
  if (c.bass) {
    const bl = (c.bass.letter + t.steps) % 7;
    const bpc = (bassPc(c) + t.semitones) % 12;
    let ba = (bpc - [0, 2, 4, 5, 7, 9, 11][bl] + 12) % 12;
    if (ba > 6) ba -= 12;
    bass = `/${'CDEFGAB'[bl]}${ba === 1 ? '#' : ba === -1 ? 'b' : ''}`;
  }
  return `${'CDEFGAB'[letter]}${acc}${suffix}${bass}`;
}
