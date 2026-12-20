// Melodías cortas generadas para practicar la lectura: pasos y saltos dentro de una posición
// de la mano, con ritmos sencillos, empezando y terminando en la tónica.
import { parsePattern } from './rhythm.ts';

export interface MelodyNote {
  midi: number;
  /** Figura para VexFlow: "q", "h", "w". */
  duration: string;
  dotted: boolean;
  beats: number;
}

export interface MelodyOptions {
  /** Teclas de la posición, de grave a agudo; la primera es la tónica. */
  position: number[];
  measures: number;
  skips: boolean;
  /** Pulsos por compás (por defecto 4). */
  meter?: 3 | 4;
  /** Corcheas por parejas en algunos compases. */
  eighths?: boolean;
  rng: () => number;
}

/** Ritmos de compás de 4/4: los centrales y el final (que acaba en nota larga). */
const BODY = ['q q q q', 'h q q', 'q q h', 'q h q', 'h h'];
const ENDING = ['q q h', 'h h', 'w', 'q q h'];
const BODY_8 = ['8 8 q q q', 'q q 8 8 q', 'q 8 8 h', '8 8 8 8 h'];
/** 3/4: el final, en blanca con puntillo o negra y blanca. */
const BODY_3 = ['q q q', 'h q', 'q h', 'hd'];
const ENDING_3 = ['hd', 'q h', 'hd'];
const BODY_3_8 = ['8 8 q q', 'q 8 8 q', '8 8 h'];

function pick<T>(items: T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)];
}

export function generateMelody({ position, measures, skips, meter = 4, eighths = false, rng }: MelodyOptions): MelodyNote[] {
  const body = meter === 3 ? BODY_3 : BODY;
  const body8 = meter === 3 ? BODY_3_8 : BODY_8;
  const ending = meter === 3 ? ENDING_3 : ENDING;
  const rhythms = Array.from({ length: measures }, (_, i) =>
    parsePattern(pick(i === measures - 1 ? ending : eighths && rng() < 0.45 ? body8 : body, rng)),
  );
  const count = rhythms.reduce((a, r) => a + r.length, 0);
  const top = position.length - 1;
  // La tónica también puede estar arriba (Do4–Do5): se termina en la más cercana.
  const tonics = position.map((m, i) => (m % 12 === position[0] % 12 ? i : -1)).filter((i) => i >= 0);

  const idx: number[] = [0];
  for (let n = 1; n < count; n++) {
    const prev = idx[n - 1];
    const remaining = count - 1 - n;
    // Las últimas notas se acercan a la tónica más próxima.
    const goal = tonics.reduce((a, b) => (Math.abs(b - prev) < Math.abs(a - prev) ? b : a));
    const dist = Math.abs(goal - prev);
    const maxStep = skips ? 2 : 1;
    let next: number;
    if (dist > 0 && (remaining === 0 || remaining <= dist)) {
      // Acercarse a la tónica sin saltos mayores que los permitidos.
      next = prev + Math.sign(goal - prev) * Math.min(maxStep, dist);
    } else if (remaining === 0) {
      next = goal;
    } else {
      const r = rng();
      const size = skips && r < 0.3 ? 2 : r < 0.92 ? 1 : 0; // salto de 3ª, paso o repetición
      let dir = rng() < 0.5 ? -1 : 1;
      if (prev + dir * size < 0 || prev + dir * size > top) dir = -dir;
      next = Math.min(top, Math.max(0, prev + dir * size));
    }
    idx.push(next);
  }

  let k = 0;
  return rhythms.flatMap((r) =>
    r.map((f) => ({ midi: position[idx[k++]], duration: f.duration, dotted: f.dotted, beats: f.beats })),
  );
}
