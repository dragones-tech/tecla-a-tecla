// Ritmo: patrones, momentos esperados de cada nota y evaluación de la precisión.

/**
 * Un patrón es una lista de figuras separadas por espacios:
 * w = redonda, h = blanca, hd = blanca con puntillo, q = negra, qd = negra con puntillo, 8 = corchea, 16 = semicorchea.
 * Con "r" al final es un silencio: qr = silencio de negra.
 * Con "t", figura de tresillo: 8t 8t 8t = tres corcheas en un pulso (cada una dura 1/3).
 * Con "~" al final, ligadura de prolongación: la figura siguiente continúa el sonido y no se vuelve a tocar.
 */
export interface Figure {
  /** Duración para VexFlow: "q", "h", "8"... (sin la "d" del puntillo). */
  duration: string;
  dotted: boolean;
  rest: boolean;
  /** Duración en pulsos de negra. */
  beats: number;
  /** Parte de un tresillo (tres figuras en el tiempo de dos). */
  triplet?: boolean;
  /** Ligada a la siguiente: la siguiente no se toca. */
  tie?: boolean;
  /** Continuación de una ligadura: suena, pero no se toca. */
  tied?: boolean;
}

const BEATS: Record<string, number> = { w: 4, h: 2, q: 1, '8': 0.5, '16': 0.25, '32': 0.125 };

export function parsePattern(pattern: string): Figure[] {
  return pattern
    .trim()
    .split(/\s+/)
    .map((tok, i, all) => {
      const m = /^(w|h|q|8|16|32)(d|t)?(r?)(~?)$/.exec(tok);
      if (!m) throw new Error(`Figura desconocida: ${tok}`);
      const base = BEATS[m[1]];
      const dotted = m[2] === 'd';
      const triplet = m[2] === 't';
      const f: Figure = {
        duration: m[1],
        dotted,
        rest: m[3] === 'r',
        beats: dotted ? base * 1.5 : triplet ? (base * 2) / 3 : base,
      };
      if (triplet) f.triplet = true;
      if (m[4]) f.tie = true;
      if (i > 0 && all[i - 1].endsWith('~')) f.tied = true;
      return f;
    });
}

export function totalBeats(figures: Figure[]): number {
  // Redondeado: tres tercios de tresillo suman 1 exacto, no 0,999….
  return Math.round(figures.reduce((a, f) => a + f.beats, 0) * 1e6) / 1e6;
}

/** Posición (en pulsos desde el inicio) de cada figura. */
export function positions(figures: Figure[]): number[] {
  let t = 0;
  return figures.map((f) => {
    const p = t;
    t += f.beats;
    return p;
  });
}

/** Cómo se cuenta en voz alta la posición: "1", "2"... o "y" para la segunda corchea. */
export function countLabel(pos: number, beatsPerMeasure: number, triplet = false): string {
  const inMeasure = pos % beatsPerMeasure;
  // Tresillo: «tre-si-llo», la primera sílaba en el pulso.
  if (triplet) {
    const third = Math.round((inMeasure % 1) * 3);
    return ['tre', 'si', 'llo'][third] ?? '';
  }
  const near = Math.round(inMeasure);
  return Math.abs(inMeasure - near) < 1e-6 ? String(near + 1) : 'y';
}

/** Pulsos (desde el inicio) en que hay que tocar: sin silencios ni continuaciones de ligadura. */
export function attackBeats(figures: Figure[], offset = 0): number[] {
  const pos = positions(figures);
  return figures.flatMap((f, i) => (f.rest || f.tied ? [] : [pos[i] + offset]));
}

export type HitStatus = 'perfect' | 'good' | 'off' | 'miss' | 'wrong';

export interface Hit {
  status: HitStatus;
  /** Diferencia en ms (positivo = tarde). Ausente si no se tocó. */
  delta?: number;
  played?: number;
  /** Fuerza de la pulsación (1–127), si se conoce. */
  velocity?: number;
}

export interface Played {
  time: number;
  midi: number;
  velocity?: number;
}

export interface TimingResult {
  hits: Hit[];
  /** Notas tocadas que no corresponden a ninguna esperada. */
  extras: Played[];
  /** Proporción de notas a tiempo (perfect + good). */
  score: number;
  /** Media de la diferencia, en ms: positivo = tiendes a ir tarde. */
  meanDelta: number;
  meanAbsDelta: number;
}

export interface TimingOptions {
  beatMs: number;
  /** Si se da, la nota tocada debe tener esta altura. */
  pitches?: number[];
}

/** Márgenes de tolerancia según el tempo. */
export function windows(beatMs: number) {
  return {
    perfect: Math.min(60, beatMs * 0.12),
    good: Math.min(140, beatMs * 0.25),
    /** Más allá de esto, la nota no cuenta para esa posición. */
    match: Math.min(beatMs * 0.5, 320),
  };
}

/**
 * Empareja cada nota esperada con la tocada más cercana dentro del margen,
 * en orden, sin reutilizar notas tocadas.
 */
export function evaluateTiming(expected: number[], played: Played[], opts: TimingOptions): TimingResult {
  const w = windows(opts.beatMs);
  const used = new Set<number>();
  // La pulsación más cercana a t que cumpla la condición y no esté usada.
  const nearest = (t: number, ok: (p: Played) => boolean) => {
    let best = -1;
    for (let j = 0; j < played.length; j++) {
      if (used.has(j) || !ok(played[j])) continue;
      const d = played[j].time - t;
      if (Math.abs(d) > w.match) continue;
      if (best < 0 || Math.abs(d) < Math.abs(played[best].time - t)) best = j;
    }
    return best;
  };
  // Con alturas, primero se empareja cada nota con una pulsación de la misma nota (acordes y
  // manos juntas: varias notas a la vez); lo que quede, con la pulsación más cercana.
  const match: number[] = expected.map(() => -1);
  if (opts.pitches) {
    expected.forEach((t, i) => {
      const j = nearest(t, (p) => p.midi === opts.pitches![i]);
      if (j >= 0) {
        used.add(j);
        match[i] = j;
      }
    });
  }
  expected.forEach((t, i) => {
    if (match[i] >= 0) return;
    const j = nearest(t, () => true);
    if (j >= 0) {
      used.add(j);
      match[i] = j;
    }
  });
  const hits: Hit[] = expected.map((t, i) => {
    const best = match[i];
    if (best < 0) return { status: 'miss' };
    const delta = played[best].time - t;
    const p = played[best].midi;
    const velocity = played[best].velocity;
    if (opts.pitches && opts.pitches[i] !== p) return { status: 'wrong', delta, played: p, velocity };
    const a = Math.abs(delta);
    const status: HitStatus = a <= w.perfect ? 'perfect' : a <= w.good ? 'good' : 'off';
    return { status, delta, played: p, velocity };
  });
  const extras = played.filter((_, j) => !used.has(j));
  const onTime = hits.filter((h) => h.status === 'perfect' || h.status === 'good').length;
  const deltas = hits.filter((h) => h.delta !== undefined && h.status !== 'wrong').map((h) => h.delta!);
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  return {
    hits,
    extras,
    score: expected.length ? onTime / expected.length : 1,
    meanDelta: mean(deltas),
    meanAbsDelta: mean(deltas.map(Math.abs)),
  };
}

/** Consejo breve a partir del resultado. */
export function timingTip(r: TimingResult): string | null {
  if (r.hits.some((h) => h.status === 'miss')) return 'Faltaron notas. Cuenta en voz alta y prepara la siguiente nota antes.';
  if (r.extras.length) return 'Tocaste notas de más. En los silencios y en las notas largas, espera sin tocar.';
  if (r.meanDelta > 40) return 'Tiendes a ir tarde. Escucha el clic y anticípate un poco.';
  if (r.meanDelta < -40) return 'Tiendes a adelantarte. Espera al clic con calma.';
  return null;
}

/**
 * Regularidad de una serie de tiempos (sin metrónomo): 1 = todos los intervalos iguales.
 * Se calcula como 1 − coeficiente de variación de los intervalos.
 */
export function evenness(times: number[]): number {
  if (times.length < 3) return 1;
  const iois = times.slice(1).map((t, i) => t - times[i]);
  const mean = iois.reduce((a, b) => a + b, 0) / iois.length;
  const sd = Math.sqrt(iois.reduce((a, b) => a + (b - mean) ** 2, 0) / iois.length);
  return Math.max(0, 1 - sd / mean);
}

export type InstantTone = 'ok' | 'off' | 'bad';

const fits = (x: { midi: number; accepts?: (midi: number) => boolean }, midi: number) => (x.accepts ? x.accepts(midi) : x.midi === midi);

/**
 * Al instante (mientras se toca con metrónomo): a qué nota esperada corresponde la tecla recién pulsada. La más
 * cercana en el tiempo que no se haya emparejado aún, prefiriendo la de la misma altura (acordes); fuera del margen,
 * ninguna. `tone`: a tiempo, un poco fuera, o nota equivocada.
 */
export function instantHit(
  /** `accepts`: si la nota vale con más de una altura (acorde de cifrado, cualquier posición). */
  expected: { time: number; midi: number; accepts?: (midi: number) => boolean }[],
  taken: Set<number>,
  p: Played,
  beatMs: number,
): { k: number; delta: number; tone: InstantTone } | null {
  const w = windows(beatMs);
  let best = -1;
  let bestScore = Infinity;
  expected.forEach((x, k) => {
    if (taken.has(k)) return;
    const d = Math.abs(p.time - x.time);
    if (d > w.match) return;
    // La misma altura gana a una distinta dentro del margen.
    const score = d + (fits(x, p.midi) ? 0 : w.match);
    if (score < bestScore) {
      bestScore = score;
      best = k;
    }
  });
  if (best < 0) return null;
  const delta = p.time - expected[best].time;
  const tone: InstantTone = !fits(expected[best], p.midi) ? 'bad' : Math.abs(delta) <= w.good ? 'ok' : 'off';
  return { k: best, delta, tone };
}
