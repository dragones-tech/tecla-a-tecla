// Técnica («memoria muscular»): combos de dedos, como los ejercicios de cinco dedos de los métodos (Schmitt,
// Beyer), medidos con lo que envía el piano. Lo que el profesor mira y escucha, en datos:
// - regularidad: cuándo entra cada nota;
// - fuerza por dedo: la velocidad de cada nota (con la digitación fija del combo, cada nota es un dedo);
// - legato: cuándo se suelta cada tecla respecto a la siguiente;
// - notas sostenidas (independencia): que la tecla siga abajo mientras los otros dedos tocan;
// - sincronía entre manos y acordes limpios: diferencia en ms entre notas que van juntas.
// El piano no sabe qué dedo se usó: la digitación es la del combo, a la vista.
import { windows } from './rhythm.ts';

export type HandIx = 0 | 1; // 0 = derecha, 1 = izquierda

export interface ComboNote {
  midi: number;
  finger: number;
  hand: HandIx;
}

export interface ComboStep {
  notes: ComboNote[];
  /** Duración en negras hasta el paso siguiente. */
  beats: number;
}

/** Nota que se mantiene pulsada desde el paso `from` hasta el comienzo del paso `to`. */
export interface ComboHold {
  midi: number;
  hand: HandIx;
  from: number;
  to: number;
}

export interface Combo {
  id: string;
  title: string;
  /** De dónde sale (fuente verificable). */
  source: string;
  hands: 'right' | 'left' | 'both';
  steps: ComboStep[];
  holds?: ComboHold[];
  /**
   * Parte del maestro (los dúos de los métodos, «a tres manos»): suena en el piano junto con el metrónomo mientras
   * se toca el combo. Pulso de inicio, notas y duración en negras.
   */
  teacher?: { beat: number; midis: number[]; beats: number }[];
  /** Qué vigilar (por ejemplo, qué nota se sostiene). */
  hint?: string;
  /**
   * Pulsos por compás, el de la fuente (4 en compasillo, 3 en 3/4). Obligatorio: deducirlo de la duración total falla
   * cuando el último compás está incompleto (Schmitt n.º 1: dos compases de 4/4 y una negra, que no es 3/4).
   */
  meter: number;
  /** Etapa del curso en que los métodos lo introducen (para «Recomendado ahora»). */
  stage: number;
  /** Tempo de inicio y máximo (negra). */
  bpm: [number, number];
}

/** Lo que se registró de cada nota del combo: cuándo entró, con qué fuerza y cuándo se soltó. */
export interface NoteHit {
  on: number;
  velocity: number;
  off?: number;
}

export interface TakeAnalysis {
  /** Regularidad 0–1 (1 = todas las notas igual de espaciadas, contando sus duraciones). */
  evenness: number;
  /** Fuerza media por mano y dedo. */
  force: { hand: HandIx; finger: number; avg: number }[];
  /** Dedo más débil (si se nota: menos del 80 % de la media de su mano). */
  weakest: { hand: HandIx; finger: number } | null;
  /** Legato: proporción de pasos bien ligados, y cuántos cortados o solapados. null si no hay pasos que ligar. */
  legato: { ok: number; cut: number; blurred: number } | null;
  /** Sincronía media entre manos (ms), si hay pasos con las dos. */
  sync: number | null;
  /** Dispersión media de los acordes de una mano (ms). */
  spread: number | null;
  /** Notas sostenidas que se soltaron antes de tiempo. */
  holdsBroken: number;
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const HOLD_SLACK_MS = 40;
const LEGATO_CUT_MS = -40;
const LEGATO_BLUR_MS = 150;

/** Comienzo (en negras) de cada paso. */
export function stepStarts(combo: Combo): number[] {
  const out: number[] = [];
  let b = 0;
  for (const s of combo.steps) {
    out.push(b);
    b += s.beats;
  }
  return out;
}

export const comboBeats = (combo: Combo) => combo.steps.reduce((a, s) => a + s.beats, 0);

/** Análisis de una repetición completa: hits[paso][nota] (las notas en el orden del paso). */
export function analyzeTake(combo: Combo, hits: (NoteHit | undefined)[][]): TakeAnalysis {
  const starts = stepStarts(combo);
  // Regularidad: el intervalo entre pasos, dividido por lo que dura el paso, debería ser constante.
  const onsetOf = (i: number) => {
    const ons = hits[i]?.filter((h): h is NoteHit => !!h).map((h) => h.on) ?? [];
    return ons.length ? Math.min(...ons) : null;
  };
  const ratios: number[] = [];
  for (let i = 1; i < combo.steps.length; i++) {
    const a = onsetOf(i - 1);
    const b = onsetOf(i);
    if (a !== null && b !== null) ratios.push((b - a) / (starts[i] - starts[i - 1]));
  }
  const mean = avg(ratios);
  const sd = Math.sqrt(avg(ratios.map((r) => (r - mean) ** 2)));
  const evenness = ratios.length < 2 || mean <= 0 ? 1 : Math.max(0, 1 - sd / mean);

  // Fuerza por dedo.
  const byFinger = new Map<string, number[]>();
  combo.steps.forEach((s, i) =>
    s.notes.forEach((n, k) => {
      const h = hits[i]?.[k];
      if (!h) return;
      const key = `${n.hand}:${n.finger}`;
      byFinger.set(key, [...(byFinger.get(key) ?? []), h.velocity]);
    }),
  );
  const force = [...byFinger.entries()]
    .map(([k, v]) => ({ hand: Number(k[0]) as HandIx, finger: Number(k.slice(2)), avg: avg(v) }))
    .sort((a, b) => a.hand - b.hand || a.finger - b.finger);
  let weakest: TakeAnalysis['weakest'] = null;
  let lowest = 0.8;
  for (const hand of [0, 1] as HandIx[]) {
    const mine = force.filter((f) => f.hand === hand);
    if (mine.length < 3) continue;
    const m = avg(mine.map((f) => f.avg));
    for (const f of mine)
      if (f.avg / m < lowest) {
        lowest = f.avg / m;
        weakest = { hand, finger: f.finger };
      }
  }

  // Legato: en cada mano, de una nota sola a la siguiente (sin notas sostenidas por medio).
  const holdMidis = new Set((combo.holds ?? []).map((h) => `${h.hand}:${h.midi}`));
  let ok = 0,
    cut = 0,
    blurred = 0;
  for (const hand of [0, 1] as HandIx[]) {
    let prev: NoteHit | null = null;
    combo.steps.forEach((s, i) => {
      const mine = s.notes.map((n, k) => ({ n, h: hits[i]?.[k] })).filter((x) => x.n.hand === hand && !holdMidis.has(`${hand}:${x.n.midi}`));
      if (mine.length !== 1 || !mine[0].h) {
        if (mine.length) prev = null;
        return;
      }
      const cur = mine[0].h;
      if (prev?.off !== undefined) {
        const overlap = prev.off - cur.on;
        if (overlap < LEGATO_CUT_MS) cut++;
        else if (overlap > LEGATO_BLUR_MS) blurred++;
        else ok++;
      }
      prev = cur;
    });
  }
  const legato = ok + cut + blurred ? { ok, cut, blurred } : null;

  // Sincronía entre manos y acordes de una mano.
  const syncs: number[] = [];
  const spreads: number[] = [];
  combo.steps.forEach((s, i) => {
    // Las notas sostenidas no cuentan como acorde: entran a la vez, pero son otra voz.
    const held = (n: ComboNote) => (combo.holds ?? []).some((h) => h.from === i && h.midi === n.midi && h.hand === n.hand);
    const on = (hand: HandIx) =>
      s.notes.map((n, k) => (n.hand === hand && !held(n) ? hits[i]?.[k]?.on : undefined)).filter((x): x is number => x !== undefined);
    const r = on(0);
    const l = on(1);
    if (r.length && l.length) syncs.push(Math.abs(Math.min(...r) - Math.min(...l)));
    for (const xs of [r, l]) if (xs.length > 1) spreads.push(Math.max(...xs) - Math.min(...xs));
  });

  // Notas sostenidas: la tecla debe seguir abajo hasta que empieza el paso `to`.
  let holdsBroken = 0;
  for (const h of combo.holds ?? []) {
    const k = combo.steps[h.from].notes.findIndex((n) => n.midi === h.midi && n.hand === h.hand);
    const hit = hits[h.from]?.[k];
    const end = h.to < combo.steps.length ? onsetOf(h.to) : null;
    if (!hit || hit.off === undefined) continue;
    if (end !== null && hit.off < end - HOLD_SLACK_MS) holdsBroken++;
  }

  return {
    evenness,
    force,
    weakest,
    legato,
    sync: syncs.length ? avg(syncs) : null,
    spread: spreads.length ? avg(spreads) : null,
    holdsBroken,
  };
}

/** Pulsación registrada con metrónomo. */
export interface TakeEvent {
  midi: number;
  on: number;
  velocity: number;
  off?: number;
}

/**
 * Con metrónomo: empareja cada nota esperada con la pulsación de su misma tecla más cercana a su momento (dentro
 * del margen). Devuelve los hits (para analyzeTake), cuántas faltaron, cuántas sobraron (equivocadas) y cuántas
 * entraron a tiempo.
 */
export function matchTake(combo: Combo, events: TakeEvent[], startPerf: number, beatMs: number) {
  const w = windows(beatMs);
  const starts = stepStarts(combo);
  const used = new Set<number>();
  let missing = 0;
  let onTime = 0;
  let total = 0;
  const deltas: number[] = [];
  const hits = combo.steps.map((s, i) =>
    s.notes.map((n) => {
      total++;
      const t = startPerf + starts[i] * beatMs;
      let best = -1;
      events.forEach((e, j) => {
        if (used.has(j) || e.midi !== n.midi || Math.abs(e.on - t) > w.match) return;
        if (best < 0 || Math.abs(e.on - t) < Math.abs(events[best].on - t)) best = j;
      });
      if (best < 0) {
        missing++;
        return undefined;
      }
      used.add(best);
      const e = events[best];
      deltas.push(e.on - t);
      if (Math.abs(e.on - t) <= w.good) onTime++;
      return { on: e.on, velocity: e.velocity, off: e.off } as NoteHit;
    }),
  );
  return { hits, missing, extra: events.length - used.size, onTime, total, meanDelta: avg(deltas) };
}

/** Repetición limpia (para subir de nivel): todas las notas, ninguna de más, a tiempo y sin soltar las sostenidas. */
export function isClean(m: ReturnType<typeof matchTake>, a: TakeAnalysis): boolean {
  return m.missing === 0 && m.extra === 0 && m.onTime / m.total >= 0.85 && a.holdsBroken === 0;
}

/** Repeticiones limpias seguidas para subir de nivel («tres veces bien y subimos», como un profesor). */
export const LEVEL_UP = 3;
/** Cuánto sube el tempo en cada nivel. */
export const BPM_STEP = 8;

/** Consejo a partir del análisis: lo que peor salió, en palabras de profesor. */
export function techniqueTip(a: TakeAnalysis, hands: 'right' | 'left' | 'both'): string | null {
  const handName = (h: HandIx) => (h === 0 ? 'derecha' : 'izquierda');
  if (a.holdsBroken) return 'Soltaste una nota que había que sostener: deja ese dedo apoyado en el fondo de la tecla mientras los otros tocan.';
  if (a.evenness < 0.8) return 'Las notas no van parejas: piensa en el pulso y que cada dedo caiga justo a su tiempo, ni antes ni después.';
  if (a.weakest)
    return `El dedo ${a.weakest.finger} de la ${handName(a.weakest.hand)} suena más débil: apóyalo bien, con la punta firme y el peso del brazo.`;
  if (a.legato && a.legato.cut > a.legato.ok) return 'Hay huecos entre notas: suelta cada tecla justo cuando baja la siguiente (legato).';
  if (a.legato && a.legato.blurred > a.legato.ok) return 'Las notas se mezclan: suelta la anterior en cuanto baja la siguiente.';
  if (hands === 'both' && a.sync !== null && a.sync > 50) return 'Las manos no entran juntas: escucha que suene una sola nota, no dos.';
  if (a.spread !== null && a.spread > 50) return 'El acorde suena arpegiado: deja caer todos los dedos a la vez.';
  return null;
}
