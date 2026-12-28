// Ejemplos para escuchar antes de tocar («▶ Escuchar»): como el profesor que toca el pasaje primero.
// Suenan en el piano conectado por USB (si lo hay y está activado) o en los altavoces, y mientras suenan
// se iluminan las teclas en pantalla y la nota en la partitura.
import { SvelteSet } from 'svelte/reactivity';
import { audio, ctxToPerf, scheduleClick, scheduleNote, stopScheduled } from './audio.ts';
import { input } from './input.svelte.ts';
import { settings } from './settings.svelte.ts';

export { demoEvents, type DemoEvent, type DemoNote } from './demoEvents.ts';
import type { DemoEvent } from './demoEvents.ts';

interface PlayOptions {
  /**
   * Clic de metrónomo en cada pulso (ritmos), con el primero de cada compás más agudo.
   * every: duración del pulso en negras (1; en 6/8, 1.5); perMeasure: pulsos por compás.
   */
  clicks?: { every: number; perMeasure: number };
  onend?: () => void;
  /** Hora (performance.now) en que cae el pulso 0; por defecto, enseguida. Para sonar junto al metrónomo. */
  startAt?: number;
  /** El pulso 0 de estos eventos es este pulso de la pieza (un trozo que empieza a mitad): para `beatNow`. */
  from?: number;
  /** Seguir sonando aunque la persona toque: es la voz a la que acompaña. */
  keep?: boolean;
}

class Demo {
  playing = $state(false);
  /** Notas de la partitura que suenan ahora ("mano:índice"). */
  tags = new SvelteSet<string>();
  /** La última nota que empezó a sonar, para que la partitura la siga. */
  last: string | null = $state(null);
  /** Teclas que suenan ahora, para iluminarlas en pantalla. */
  keys = new SvelteSet<number>();

  #timers: number[] = [];
  #stops: (() => void)[] = [];
  /** Notas mandadas al piano que pueden estar sonando, para apagarlas al parar. */
  #sent = new Set<number>();
  /** Cuándo se mandó cada nota al piano (encendido y apagado), para reconocer su eco. */
  #echoes: { midi: number; on: boolean; time: number }[] = [];
  #run = 0;
  #keep = false;
  /** Reloj del ejemplo que suena: cuándo cae su pulso 0, cuánto dura un pulso y qué pulso de la pieza es. */
  #clock: { t0: number; beatMs: number; from: number } | null = null;

  /** El pulso de la pieza que suena ahora (con decimales), o null si no suena nada: para que la partitura lo siga. */
  beatNow(): number | null {
    if (!this.playing || !this.#clock) return null;
    return Math.max(0, (performance.now() - this.#clock.t0) / this.#clock.beatMs) + this.#clock.from;
  }

  constructor() {
    input.echo = (midi, on, time) => {
      const i = this.#echoes.findIndex((e) => e.midi === midi && e.on === on && Math.abs(e.time - time) < 250);
      if (i < 0) return false;
      this.#echoes.splice(i, 1);
      return true;
    };
    // Si la persona toca mientras suena el ejemplo, el ejemplo se calla: ya está practicando.
    input.subscribe((e) => {
      if (e.type === 'on' && this.playing && !this.#keep) this.stop();
    });
  }

  /**
   * Una nota suelta (ejercicios de oído, el acorde de la respuesta, el ritmo de ejemplo): en el piano si está
   * conectado y activado, como los ejemplos; si no, en los altavoces. `at` en segundos del reloj de audio.
   */
  tone(midi: number, at: number, dur: number, velocity = 80) {
    if (!this.onPiano) return void scheduleNote(midi, at, dur, velocity);
    const on = ctxToPerf(at);
    const off = on + dur * 1000;
    input.sendMidi([0x90, midi, velocity], on);
    input.sendMidi([0x80, midi, 0], off);
    this.#sent.add(midi);
    this.#echoes.push({ midi, on: true, time: on }, { midi, on: false, time: off });
  }

  /** Si los ejemplos sonarán en el piano (hay uno conectado y está activado en los ajustes). */
  get onPiano(): boolean {
    return settings.pianoOut && input.outputName !== null;
  }

  play(events: DemoEvent[], bpm: number, opts: PlayOptions = {}) {
    this.stop();
    if (!events.length) return;
    const run = ++this.#run;
    const piano = this.onPiano;
    const beatMs = 60000 / bpm;
    const t0 = opts.startAt ?? performance.now() + 200;
    this.#keep = !!opts.keep;
    this.#clock = { t0, beatMs, from: opts.from ?? 0 };
    const ahead = 80;
    this.playing = true;

    const at = (time: number, fn: () => void) => {
      this.#timers.push(window.setTimeout(fn, Math.max(0, time - performance.now())));
    };
    const ctxTime = (time: number) => {
      const { ctx } = audio();
      return ctx.currentTime + (time - performance.now()) / 1000;
    };

    let end = t0;
    for (const e of events) {
      const on = t0 + e.beat * beatMs;
      const off = on + e.beats * beatMs * 0.92;
      end = Math.max(end, off);
      // El sonido se programa un poco antes, con la hora exacta: así no depende de lo puntual que sea el temporizador.
      at(on - ahead, () => {
        if (run !== this.#run) return;
        for (const m of e.midis) {
          if (piano) {
            input.sendMidi([0x90, m, e.velocity], on);
            input.sendMidi([0x80, m, 0], off);
            this.#sent.add(m);
            this.#echoes.push({ midi: m, on: true, time: on }, { midi: m, on: false, time: off });
          } else {
            scheduleNote(m, ctxTime(on), (off - on) / 1000, e.velocity);
          }
        }
      });
      at(on, () => {
        if (run !== this.#run) return;
        this.tags.add(e.tag);
        this.last = e.tag;
        for (const m of e.midis) this.keys.add(m);
      });
      at(off, () => {
        if (run !== this.#run) return;
        this.tags.delete(e.tag);
        for (const m of e.midis) this.keys.delete(m);
      });
    }
    if (opts.clicks) {
      const { every, perMeasure } = opts.clicks;
      const total = Math.max(...events.map((e) => e.beat + e.beats));
      for (let b = 0; b * every < total - 1e-6; b++) {
        const time = t0 + b * every * beatMs;
        at(time - ahead, () => {
          if (run === this.#run) this.#stops.push(scheduleClick(ctxTime(time), b % perMeasure === 0));
        });
      }
    }
    at(end + 150, () => {
      if (run !== this.#run) return;
      this.#clear();
      opts.onend?.();
    });
  }

  stop() {
    if (!this.playing) return;
    this.#run++;
    for (const m of this.#sent) {
      // Un poco después, por si alguna nota ya mandada aún no había empezado.
      input.sendMidi([0x80, m, 0]);
      input.sendMidi([0x80, m, 0], performance.now() + 120);
    }
    stopScheduled();
    for (const s of this.#stops) s();
    this.#clear();
  }

  #clear() {
    for (const t of this.#timers) clearTimeout(t);
    this.#timers = [];
    this.#stops = [];
    this.#sent.clear();
    // Los ecos que aún puedan llegar se siguen reconociendo un momento.
    const now = performance.now();
    this.#echoes = this.#echoes.filter((e) => e.time > now - 300);
    this.tags.clear();
    this.keys.clear();
    this.last = null;
    this.playing = false;
    this.#clock = null;
  }
}

export const demo = new Demo();
