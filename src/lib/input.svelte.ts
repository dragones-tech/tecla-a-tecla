// Entrada de notas: piano por MIDI (Web MIDI API), clic en el teclado en pantalla
// o el teclado del ordenador. Todo llega por el mismo canal de eventos.
import { SvelteSet } from 'svelte/reactivity';
import { playNote, releaseNote } from './audio.ts';

export type NoteSource = 'midi' | 'screen' | 'computer';

export interface NoteEvent {
  type: 'on' | 'off';
  midi: number;
  velocity: number;
  source: NoteSource;
  time: number;
}

type Listener = (e: NoteEvent) => void;

/** Pedal de resonancia: pisado (down) o levantado, con la hora del mensaje. */
export interface PedalEvent {
  down: boolean;
  time: number;
}
type PedalListener = (e: PedalEvent) => void;

export type MidiStatus = 'unsupported' | 'idle' | 'requesting' | 'denied' | 'ready';

class InputBus {
  midiStatus: MidiStatus = $state(
    typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator ? 'idle' : 'unsupported',
  );
  devices: string[] = $state([]);
  /** Salida MIDI hacia el piano (la del mismo aparato que la entrada), para que los ejemplos suenen en él. */
  outputName: string | null = $state(null);
  #output: MIDIOutput | null = null;
  /**
   * Filtro de ecos: si devuelve true, una nota que llega del piano se ignora
   * (por si el piano reenvía las notas que le manda la app al reproducir un ejemplo).
   */
  echo: ((midi: number, on: boolean, time: number) => boolean) | null = null;
  held = new SvelteSet<number>();
  sustain = $state(false);
  /** Octava base del teclado del ordenador (la tecla A = Do de esta octava). */
  computerOctave = $state(4);

  #listeners = new Set<Listener>();
  #pedalListeners = new Set<PedalListener>();

  subscribePedal(fn: PedalListener): () => void {
    this.#pedalListeners.add(fn);
    return () => this.#pedalListeners.delete(fn);
  }

  /** Cambia el pedal (del piano o de la barra espaciadora). Solo avisa cuando cambia de verdad. */
  setSustain(down: boolean, time = performance.now()) {
    if (down === this.sustain) return;
    this.sustain = down;
    for (const fn of this.#pedalListeners) fn({ down, time });
  }
  #access: MIDIAccess | null = null;

  subscribe(fn: Listener): () => void {
    this.#listeners.add(fn);
    return () => this.#listeners.delete(fn);
  }

  emit(e: NoteEvent) {
    // Las teclas de los extremos del piano mandan, no suenan como respuesta: la más aguda (Do8) es «Continuar»
    // y la más grave (La0) es «Intentar de nuevo». Ningún ejercicio las pide.
    if (e.source === 'midi' && (e.midi === NAV_NEXT || e.midi === NAV_RETRY)) {
      if (e.type === 'on') pianoNav(e.midi === NAV_NEXT ? 'next' : 'retry');
      return;
    }
    if (e.type === 'on') this.held.add(e.midi);
    else this.held.delete(e.midi);
    // El piano real ya suena solo; la app solo suena para las otras entradas.
    if (e.source !== 'midi') {
      if (e.type === 'on') playNote(e.midi, e.velocity);
      else releaseNote(e.midi);
    }
    for (const fn of this.#listeners) fn(e);
  }

  noteOn(midi: number, source: NoteSource, velocity = 90, time = performance.now()) {
    this.emit({ type: 'on', midi, velocity, source, time });
  }

  noteOff(midi: number, source: NoteSource, time = performance.now()) {
    this.emit({ type: 'off', midi, velocity: 0, source, time });
  }

  async connectMidi(): Promise<void> {
    if (this.midiStatus === 'unsupported' || this.midiStatus === 'requesting') return;
    this.midiStatus = 'requesting';
    try {
      this.#access = await navigator.requestMIDIAccess({ sysex: false });
      this.#access.onstatechange = () => this.#refreshInputs();
      this.#refreshInputs();
      this.midiStatus = 'ready';
    } catch {
      this.midiStatus = 'denied';
    }
  }

  #refreshInputs() {
    if (!this.#access) return;
    const names: string[] = [];
    for (const input of this.#access.inputs.values()) {
      if (input.state !== 'connected') continue;
      names.push(input.name ?? 'Dispositivo MIDI');
      input.onmidimessage = (msg) => this.#onMessage(msg);
    }
    this.devices = names;
    // Solo la salida del mismo aparato: así no se elige un sintetizador del sistema
    // (Microsoft GS Wavetable en Windows, Midi Through en Linux).
    this.#output = null;
    for (const out of this.#access.outputs.values()) {
      if (out.state === 'connected' && out.name && names.includes(out.name)) this.#output = out;
    }
    // Si los nombres no coinciden del todo: Windows los llama «MIDIIN2 (CASIO USB-MIDI)» y «MIDIOUT2 (CASIO USB-MIDI)»,
    // y otros sistemas añaden el puerto. Se compara el nombre del aparato, sin eso.
    const system = (n: string) => /through|microsoft|wavetable|synth/i.test(n);
    const core = (n: string) =>
      n
        .replace(/\bMIDI(IN|OUT)\d*\b/gi, '')
        .replace(/[()[\]]/g, ' ')
        .replace(/\b(port|puerto)\s*\d+\b/gi, '')
        .trim()
        .toLowerCase()
        .split(/\s+/)[0] ?? '';
    if (!this.#output) {
      for (const out of this.#access.outputs.values()) {
        const name = out.name ?? '';
        if (out.state !== 'connected' || system(name)) continue;
        if (names.some((n) => core(n) && core(n) === core(name))) this.#output = out;
      }
    }
    // Último recurso: si hay piano conectado y una sola salida que no es del sistema, es la suya.
    if (!this.#output && names.length) {
      const outs = [...this.#access.outputs.values()].filter((o) => o.state === 'connected' && !system(o.name ?? ''));
      if (outs.length === 1) this.#output = outs[0];
    }
    this.outputName = this.#output?.name ?? null;
  }

  /** Manda un mensaje al piano (a la hora `time` de performance.now, o ya). Devuelve false si no hay piano. */
  sendMidi(data: number[], time?: number): boolean {
    if (!this.#output) return false;
    try {
      this.#output.send(data, time);
      return true;
    } catch {
      return false;
    }
  }

  #onMessage(msg: MIDIMessageEvent) {
    const data = msg.data;
    if (!data || data.length < 2) return;
    const cmd = data[0] & 0xf0;
    const [, a, b = 0] = data;
    // timeStamp usa el mismo reloj que performance.now y marca cuándo llegó el mensaje al sistema.
    const time = msg.timeStamp || performance.now();
    const on = cmd === 0x90 && b > 0;
    const off = cmd === 0x80 || (cmd === 0x90 && b === 0);
    if ((on || off) && this.echo?.(a, on, time)) return;
    if (on) this.noteOn(a, 'midi', b, time);
    else if (off) this.noteOff(a, 'midi', time);
    else if (cmd === 0xb0 && a === 64) this.setSustain(b >= 64, time);
  }
}

export const input = new InputBus();

/** Do8 y La0: las teclas de los extremos de un piano de 88 teclas. */
export const NAV_NEXT = 108;
export const NAV_RETRY = 21;

/**
 * Navegar desde el piano. «next» hace lo mismo que Enter (cada pantalla ya lo atiende: Continuar, Siguiente…);
 * «retry» manda el evento `piano-retry`, que atiende la lección («Intentar de nuevo»).
 */
export function pianoNav(what: 'next' | 'retry') {
  if (typeof window === 'undefined') return;
  // Desde el body (sube hasta window): los que miran el destino (`closest`) necesitan un elemento.
  if (what === 'next') document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }));
  else window.dispatchEvent(new CustomEvent('piano-retry'));
}

// Teclado del ordenador: fila A S D F G H J K = Do Re Mi Fa Sol La Si Do, fila W E T Y U = negras.
// Z y X bajan o suben la octava.
const KEYMAP: Record<string, number> = {
  KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6,
  KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12, KeyO: 13, KeyL: 14,
};
const down = new Map<string, number>();

export function installComputerKeyboard(): () => void {
  const onDown = (e: KeyboardEvent) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if ((e.target as HTMLElement)?.closest('input, textarea, select')) return;
    if (e.code === 'KeyZ') return void (input.computerOctave = Math.max(1, input.computerOctave - 1));
    if (e.code === 'KeyX') return void (input.computerOctave = Math.min(7, input.computerOctave + 1));
    const offset = KEYMAP[e.code];
    if (offset === undefined) return;
    const midi = (input.computerOctave + 1) * 12 + offset;
    down.set(e.code, midi);
    input.noteOn(midi, 'computer');
  };
  const onUp = (e: KeyboardEvent) => {
    const midi = down.get(e.code);
    if (midi === undefined) return;
    down.delete(e.code);
    input.noteOff(midi, 'computer');
  };
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  return () => {
    window.removeEventListener('keydown', onDown);
    window.removeEventListener('keyup', onUp);
  };
}

// Pruebas de extremo a extremo (?e2e en la URL): el canal de notas, para tocar sin teclado MIDI.
if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('e2e')) {
  (globalThis as unknown as { __input: InputBus }).__input = input;
}
