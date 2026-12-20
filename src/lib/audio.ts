// Sonido sintetizado con Web Audio: un timbre sencillo parecido a un piano eléctrico,
// sin descargar muestras, para que funcione sin conexión. También el clic del metrónomo
// y la conversión entre el reloj de audio y el de la página (performance.now).

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

export function audio(): { ctx: AudioContext; master: GainNode } {
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: 'interactive' });
    master = ctx.createGain();
    master.gain.value = 0.5;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return { ctx, master: master! };
}

/**
 * Momento (en el reloj de performance.now) en que se OYE algo programado para `ctxTime`.
 * Usa getOutputTimestamp, que ya incluye la latencia de salida del sistema.
 */
export function ctxToPerf(ctxTime: number): number {
  const { ctx } = audio();
  const ts = ctx.getOutputTimestamp?.();
  if (ts && ts.performanceTime && ts.contextTime !== undefined) {
    return ts.performanceTime + (ctxTime - ts.contextTime) * 1000;
  }
  const latency = (ctx.outputLatency || 0) + (ctx.baseLatency || 0);
  return performance.now() + (ctxTime - ctx.currentTime + latency) * 1000;
}

type Voice = { gain: GainNode; oscs: OscillatorNode[] };
const voices = new Map<number, Voice>();
/** Notas programadas (ejemplos, intervalos), para poder cortarlas. */
const scheduled = new Set<Voice>();

export function midiToFreq(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

function makeVoice(midi: number, velocity: number, at: number): Voice {
  const { ctx, master } = audio();
  const f = midiToFreq(midi);
  const peak = 0.12 + (velocity / 127) * 0.28;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(peak, at + 0.005);
  // Caída exponencial, más rápida en los agudos, como un piano.
  const decay = Math.max(0.6, 3.2 - (midi - 48) * 0.04);
  gain.gain.setTargetAtTime(0.0001, at + 0.01, decay / 3);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(12000, f * 8), at);
  filter.frequency.setTargetAtTime(f * 2.5, at, 0.3);
  filter.connect(gain).connect(master);

  const partials: [OscillatorType, number, number][] = [
    ['triangle', 1, 1],
    ['sine', 2, 0.35],
    ['sine', 3, 0.12],
  ];
  const oscs = partials.map(([type, mult, level]) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = f * mult;
    const g = ctx.createGain();
    g.gain.value = level;
    osc.connect(g).connect(filter);
    osc.start(at);
    return osc;
  });
  return { gain, oscs };
}

function stopVoice(v: Voice, at: number, release: number) {
  v.gain.gain.cancelScheduledValues(at);
  v.gain.gain.setTargetAtTime(0, at, release / 4);
  for (const o of v.oscs) o.stop(at + release + 0.05);
}

/** Nota tocada en vivo (teclado en pantalla u ordenador). */
export function playNote(midi: number, velocity = 90): void {
  const { ctx } = audio();
  releaseNote(midi, 0.02);
  voices.set(midi, makeVoice(midi, velocity, ctx.currentTime));
}

export function releaseNote(midi: number, release = 0.25): void {
  const v = voices.get(midi);
  if (!v || !ctx) return;
  voices.delete(midi);
  stopVoice(v, ctx.currentTime, release);
}

/** Programa una nota en el reloj de audio, con duración en segundos. */
export function scheduleNote(midi: number, at: number, duration: number, velocity = 85): void {
  const v = makeVoice(midi, velocity, at);
  scheduled.add(v);
  stopVoice(v, at + duration, 0.2);
  v.oscs[0].onended = () => scheduled.delete(v);
}

/** Clic de metrónomo; el primer pulso del compás, más agudo. */
export function scheduleClick(at: number, accent: boolean): () => void {
  const { ctx, master } = audio();
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'square';
  osc.frequency.value = accent ? 1760 : 1175;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(accent ? 0.22 : 0.14, at + 0.001);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
  osc.connect(g).connect(master);
  osc.start(at);
  osc.stop(at + 0.06);
  return () => {
    try {
      osc.stop();
    } catch {
      /* ya parado */
    }
    osc.disconnect();
  };
}

/** Corta todo lo programado (al salir de un ejercicio). */
export function stopScheduled(): void {
  if (!ctx) return;
  for (const v of scheduled) stopVoice(v, ctx.currentTime, 0.05);
  scheduled.clear();
}

/** Sonido breve de acierto o fallo. */
export function feedbackSound(correct: boolean): void {
  const { ctx, master } = audio();
  const now = ctx.currentTime;
  const notes = correct ? [880, 1318.5] : [220, 207.7];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = correct ? 'sine' : 'square';
    osc.frequency.value = freq;
    const t = now + i * 0.09;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(correct ? 0.12 : 0.05, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + 0.2);
  });
}
