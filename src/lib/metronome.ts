// Metrónomo con cuenta previa. Programa todos los clics de una vez en el reloj de audio
// (los ejercicios son cortos) y devuelve en qué momento de performance.now se oye cada pulso.
import { audio, ctxToPerf, scheduleClick, scheduleNote } from './audio.ts';

export interface ClickTrackOptions {
  bpm: number;
  beatsPerMeasure: number;
  /** Pulsos de cuenta previa antes del ejercicio. */
  countIn: number;
  /** Negras por clic (2 en alla breve: el clic marca las blancas). Por defecto, 1. */
  pulse?: number;
  /** Pulsos del ejercicio, después de la cuenta. */
  beats: number;
  /** Pulsos en que empieza cada compás, si el compás cambia: el clic fuerte va ahí. */
  downbeats?: number[];
  /** Si es falso, solo suena la cuenta previa. */
  clickDuringExercise?: boolean;
  /** Notas a tocar como ejemplo: [pulso, midi, duración en pulsos]. */
  notes?: [number, number, number][];
  /** Cómo suena cada nota de ejemplo (por defecto, en los altavoces): para mandarlas al piano. */
  tone?: (midi: number, at: number, dur: number) => void;
  /** Se llama en cada pulso (cuenta incluida: índices negativos), cuando se oye. */
  onBeat?: (beat: number) => void;
}

export interface ClickTrack {
  /** Momento (performance.now) en que se oye el primer pulso del ejercicio. */
  startPerf: number;
  beatMs: number;
  /** Momento (performance.now) en que termina el último pulso. */
  endPerf: number;
  stop: () => void;
}

export function startClickTrack(o: ClickTrackOptions): ClickTrack {
  const { ctx } = audio();
  const beatSec = 60 / o.bpm;
  const t0 = ctx.currentTime + 0.15; // margen para programar
  const exerciseStart = t0 + o.countIn * beatSec;
  const stops: (() => void)[] = [];
  const timers: number[] = [];

  const totalClicks = o.countIn + (o.clickDuringExercise === false ? 0 : o.beats);
  const pulse = o.pulse ?? 1;
  for (let i = 0; i < totalClicks; i++) {
    if (i % pulse) continue;
    const at = t0 + i * beatSec;
    const beat = i - o.countIn;
    const posInMeasure = (((beat % o.beatsPerMeasure) + o.beatsPerMeasure) % o.beatsPerMeasure);
    const strong = o.downbeats && beat >= 0 ? o.downbeats.some((d) => Math.abs(d - beat) < 1e-6) : posInMeasure === 0;
    stops.push(scheduleClick(at, strong));
  }
  for (const [beat, midi, dur] of o.notes ?? []) {
    (o.tone ?? scheduleNote)(midi, exerciseStart + beat * beatSec, dur * beatSec * 0.9);
  }
  if (o.onBeat) {
    for (let i = 0; i < o.countIn + o.beats; i++) {
      const when = ctxToPerf(t0 + i * beatSec) - performance.now();
      timers.push(window.setTimeout(() => o.onBeat!(i - o.countIn), Math.max(0, when)));
    }
  }
  return {
    startPerf: ctxToPerf(exerciseStart),
    beatMs: beatSec * 1000,
    endPerf: ctxToPerf(exerciseStart + o.beats * beatSec),
    stop: () => {
      stops.forEach((s) => s());
      timers.forEach((t) => clearTimeout(t));
    },
  };
}

/**
 * Pulso continuo de apoyo (sin cuenta ni final): se programa poco a poco, unos 300 ms por delante.
 * Devuelve la función que lo para.
 */
export function startPulse(bpm: number, beatsPerMeasure: number): () => void {
  const { ctx } = audio();
  const beatSec = 60 / bpm;
  let next = ctx.currentTime + 0.1;
  let i = 0;
  const stops: (() => void)[] = [];
  const fill = () => {
    while (next < ctx.currentTime + 0.3) {
      stops.push(scheduleClick(next, i % beatsPerMeasure === 0));
      next += beatSec;
      i++;
    }
    if (stops.length > 16) stops.splice(0, stops.length - 16);
  };
  fill();
  const timer = window.setInterval(fill, 100);
  return () => {
    clearInterval(timer);
    stops.forEach((s) => s());
  };
}
