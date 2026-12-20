// Análisis armónico y oído armónico (RCM, teoría y oído de los niveles 5–6):
// - grados escritos (I, ii, IV, V, V7, vi; en menor i, iv, V, VI) con el bajo en la fundamental;
// - cadencias: perfecta (V–I), plagal (IV–I), semicadencia (acaba en V) y rota (V–vi);
// - modulación a tonalidades vecinas: dominante, subdominante y relativa menor, con un acorde pivote
//   y la cadencia V7–I en la nueva tonalidad;
// - progresiones comunes de las canciones (I–IV–V–I, I–V–vi–IV…) y melodías cortas para repetir de oído.
// Las notas se escriben con la escala de su tonalidad (una letra por grado), así salen bien las alteraciones.
import { majorScale, tonicName, type SpelledNote, type Tonic } from './theory.ts';

export type Numeral = 'I' | 'ii' | 'iii' | 'IV' | 'V' | 'V7' | 'vi' | 'i' | 'iv' | 'VI';

const DEGREE: Record<Numeral, number> = { I: 0, i: 0, ii: 1, iii: 2, IV: 3, iv: 3, V: 4, V7: 4, vi: 5, VI: 5 };

export interface AKey {
  tonic: Tonic;
  minor: boolean;
}

/** "Am" → La menor; "Bb" → Si♭ mayor. */
export function parseKey(k: string): AKey {
  const minor = k.endsWith('m');
  return { tonic: (minor ? k.slice(0, -1) : k) as Tonic, minor };
}
export const keyString = (k: AKey): string => `${k.tonic}${k.minor ? 'm' : ''}`;
export const keyTitle = (k: AKey): string => `${tonicName(k.tonic)} ${k.minor ? 'menor' : 'mayor'}`;

/** La escala escrita de la tonalidad, siete notas por octava, de la octava 1 a la 6. En menor, la armónica. */
function scaleRun(k: AKey): SpelledNote[] {
  return [1, 2, 3, 4, 5, 6].flatMap((o) => majorScale(k.tonic, o, k.minor ? 'harmonic' : 'major').slice(0, 7));
}

export interface Voiced {
  numeral: Numeral;
  key: AKey;
  /** La fundamental, en la clave de Fa. */
  bass: SpelledNote;
  /** Tres notas en posición cerrada, en la clave de Sol (en el V7: tercera, quinta y séptima). */
  upper: SpelledNote[];
}

/**
 * Un acorde de la tonalidad: el bajo en su fundamental (entre Fa2 y Mi3) y la derecha en posición cerrada,
 * lo más cerca posible del acorde anterior (o del centro de la clave de Sol, si es el primero).
 */
export function voice(k: AKey, numeral: Numeral, prev?: number[]): Voiced {
  const run = scaleRun(k);
  const d = DEGREE[numeral];
  const bass = run.find((n, i) => i % 7 === d && n.midi >= 41 && n.midi <= 52)!;
  const rel = numeral === 'V7' ? [2, 4, 6] : [0, 2, 4];
  const tones = run.map((n, i) => ({ n, i })).filter(({ i }) => rel.includes((((i - d) % 7) + 7) % 7));
  let best: SpelledNote[] = [];
  let score = Infinity;
  for (let s = 0; s + 2 < tones.length; s++) {
    const set = tones.slice(s, s + 3).map((t) => t.n);
    if (set[0].midi < 57 || set[2].midi > 79) continue;
    const mids = set.map((n) => n.midi);
    const sc = prev ? mids.reduce((a, m, i) => a + Math.abs(m - prev[i]), 0) : Math.abs(mids[1] - 67);
    if (sc < score) (score = sc), (best = set);
  }
  return { numeral, key: k, bass, upper: best };
}

/** Una sucesión de acordes, cada uno con su tonalidad, enlazados por la derecha. */
export function voiceAll(chords: { key: AKey; numeral: Numeral }[]): Voiced[] {
  const out: Voiced[] = [];
  for (const c of chords) out.push(voice(c.key, c.numeral, out[out.length - 1]?.upper.map((n) => n.midi)));
  return out;
}

export const midisOf = (v: Voiced): number[] => [v.bass.midi, ...v.upper.map((n) => n.midi)];

// --- Cadencias ---

export type Cadence = 'perfect' | 'plagal' | 'half' | 'deceptive';

export const CADENCE_NAMES: Record<Cadence, string> = {
  perfect: 'Perfecta (V–I)',
  plagal: 'Plagal (IV–I)',
  half: 'Semicadencia (acaba en V)',
  deceptive: 'Rota (V–vi)',
};

const pick = <T>(xs: T[], rng: () => number): T => xs[Math.floor(rng() * xs.length)];

/** Cuatro acordes en una tonalidad mayor: dos de comienzo y los dos de la cadencia. */
export function cadencePhrase(cadence: Cadence, rng: () => number): Numeral[] {
  const end: Numeral[] =
    cadence === 'perfect'
      ? [pick(['V', 'V7'], rng), 'I']
      : cadence === 'plagal'
        ? ['IV', 'I']
        : cadence === 'half'
          ? [pick(['I', 'IV', 'ii'], rng), 'V']
          : [pick(['V', 'V7'], rng), 'vi'];
  const starts: Numeral[][] = [['I', 'vi'], ['I', 'IV'], ['I', 'ii'], ['vi', 'ii']];
  // Sin repetir acorde entre el comienzo y la cadencia, y sin un ii justo antes del I.
  const ok = starts.filter((s) => s[1] !== end[0] && !(s[1] === 'ii' && end[0] === 'I'));
  return [...pick(ok, rng), ...end];
}

// --- Modulación ---

export type Modulation = 'stay' | 'dominant' | 'subdominant' | 'relative';

/** La tonalidad de destino desde una tonalidad mayor. */
export function targetKey(home: AKey, m: Modulation): AKey {
  const run = scaleRun(home);
  const deg = (d: number) => {
    const v = run[d].vex;
    return (v[0].toUpperCase() + v.slice(1, v.indexOf('/'))) as Tonic;
  };
  if (m === 'dominant') return { tonic: deg(4), minor: false };
  if (m === 'subdominant') return { tonic: deg(3), minor: false };
  if (m === 'relative') return { tonic: deg(5), minor: true };
  return home;
}

export function modulationName(home: AKey, m: Modulation): string {
  const t = targetKey(home, m);
  if (m === 'stay') return `Se queda en ${keyTitle(home)}`;
  return `${keyTitle(t)} (${m === 'dominant' ? 'dominante' : m === 'subdominant' ? 'subdominante' : 'relativa menor'})`;
}

/**
 * Ocho acordes: I–vi–IV–V en la tonalidad de partida (semicadencia a mitad de frase) y cuatro más que llevan a
 * la de destino. El primero de los cuatro es el pivote (común a las dos); los dos últimos, V7–I de la nueva:
 * - se queda:      vi–ii–V7–I (en Do: Am–Dm–G7–C);
 * - dominante:     iii = vi, vi = ii, y V7–I (Em–Am–D7–G);
 * - subdominante:  ii = vi, IV de la nueva (con la séptima rebajada), V7–I (Dm–B♭–C7–F);
 * - relativa:      IV = VI, ii = iv, V7–i (F–Dm–E7–Am).
 */
export function modulationPhrase(home: AKey, m: Modulation): { key: AKey; numeral: Numeral }[] {
  const start = (['I', 'vi', 'IV', 'V'] as Numeral[]).map((numeral) => ({ key: home, numeral }));
  const t = targetKey(home, m);
  const tail: Numeral[] =
    m === 'stay' ? ['vi', 'ii', 'V7', 'I'] : m === 'dominant' ? ['vi', 'ii', 'V7', 'I'] : m === 'subdominant' ? ['vi', 'IV', 'V7', 'I'] : ['VI', 'iv', 'V7', 'i'];
  return [...start, ...tail.map((numeral) => ({ key: t, numeral }))];
}

/** Notas de los acordes que no son de la escala de `home`: la alteración nueva que anuncia la modulación. */
export function foreignNotes(home: AKey, chords: Voiced[]): string[] {
  const pcs = new Set(scaleRun(home).map((n) => n.midi % 12));
  const out = new Set<string>();
  for (const c of chords) for (const n of [c.bass, ...c.upper]) if (!pcs.has(n.midi % 12)) out.add(n.name.replace(/\d/, ''));
  return [...out];
}

// --- Progresiones de las canciones ---

/** Progresiones de cuatro acordes, escritas con espacios: «I V vi IV». */
export const progressionLabel = (p: string): string => p.split(' ').join(' – ');

export function progressionChords(k: AKey, p: string): { key: AKey; numeral: Numeral }[] {
  return p.split(' ').map((numeral) => ({ key: k, numeral: numeral as Numeral }));
}

// --- Melodías para repetir de oído (RCM, «playback») ---

/**
 * Una melodía de `length` notas en la escala (mayor o menor natural), desde la tónica hasta su octava.
 * Empieza en la tónica, la tercera o la quinta; va por pasos (y saltos de tercera si `skips`) y acaba en la tónica.
 */
export function playbackMelody(k: AKey, low: number, length: number, skips: boolean, rng: () => number): number[] {
  const scale = majorScale(k.tonic, Math.floor(low / 12) - 1, k.minor ? 'natural' : 'major').map((n) => n.midi);
  const max = skips ? 2 : 1;
  for (;;) {
    const idx = [pick([0, 2, 4], rng)];
    while (idx.length < length - 1) {
      const prev = idx[idx.length - 1];
      const size = skips && rng() < 0.35 ? 2 : 1;
      const next = prev + (rng() < 0.5 ? -size : size);
      if (next >= 0 && next <= 7 && next !== prev) idx.push(next);
    }
    const last = idx[idx.length - 1];
    const end = Math.abs(last) <= max ? 0 : Math.abs(7 - last) <= max ? 7 : -1;
    if (end >= 0 && end !== last) return [...idx, end].map((i) => scale[i]);
  }
}
