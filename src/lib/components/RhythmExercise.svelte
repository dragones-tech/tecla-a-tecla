<script lang="ts">
  import { toHeader } from '../portal.ts';
  import { onMount } from 'svelte';
  import type { RhythmQuestion } from '../exercise.ts';
  import { input, type NoteEvent } from '../input.svelte.ts';
  import { feedbackSound, stopScheduled } from '../audio.ts';
  import { demo } from '../demo.svelte.ts';
  import { startClickTrack, type ClickTrack } from '../metronome.ts';
  import { settings } from '../settings.svelte.ts';
  import {
    countLabel,
    attackBeats,
    evaluateTiming,
    instantHit,
    parsePattern,
    positions,
    timingTip,
    windows,
    type HitStatus,
    type Played,
    type TimingResult,
  } from '../rhythm.ts';
  import Score, { type ScoreNote, type Timing } from './Score.svelte';
  import InstantToggle from './InstantToggle.svelte';
  import { help } from '../help.svelte.ts';

  interface Props {
    question: RhythmQuestion;
    retry: boolean;
    onanswer: (correct: boolean) => void;
    onnext: () => void;
  }

  let { question: q, retry, onanswer, onnext }: Props = $props();
  // svelte-ignore state_referenced_locally
  const pulse = q.pulse ?? 1;

  // La pregunta no cambia mientras existe el componente (se recrea con cada pregunta).
  const { figures, starts, totalBeats, expectedBeats, expectedIds } = (() => {
    const figures = q.measures.map(parsePattern);
    /** Pulso (desde el inicio) de cada figura, compás a compás. */
    const starts = figures.map((fs, m) => positions(fs).map((p) => p + m * q.meter));
    const expectedBeats = figures.flatMap((fs, m) => attackBeats(fs, m * q.meter));
    // La figura («compás:índice») de cada nota esperada, en el mismo orden.
    const expectedIds = figures.flatMap((fs, m) => fs.flatMap((f, i) => (f.rest || f.tied ? [] : [`${m}:${i}`])));
    return { figures, starts, totalBeats: q.meter * q.measures.length, expectedBeats, expectedIds };
  })();

  /** Al instante: cuándo entró cada nota, mientras se toca (cualquier tecla vale). Se borra un compás después. */
  let instant = $state(new Map<string, { dx: number; tone: Timing['tone']; beat: number }>());
  let instantTaken = new Set<number>();
  $effect(() => {
    if (settings.instant && (phase === 'counting' || phase === 'playing')) help.usedInstant = true;
  });

  let phase: 'ready' | 'listening' | 'counting' | 'playing' | 'result' = $state('ready');
  let beat: number | null = $state(null);
  let result: TimingResult | null = $state(null);
  let track: ClickTrack | null = null;
  let played: Played[] = [];
  let timer = 0;

  const COLORS: Record<HitStatus, string> = {
    perfect: '#2e9e5b',
    good: '#58b57f',
    off: '#d9902b',
    miss: '#d0453a',
    wrong: '#d0453a',
  };

  const measures = $derived.by((): ScoreNote[][] => {
    let k = 0;
    return figures.map((fs, m) =>
      fs.map((f, i) => {
        const hit = !f.rest && !f.tied && result ? result.hits[k++] : null;
        // En alla breve se cuenta en blancas: «1 y 2 y».
        const label = countLabel(starts[m][i] / pulse, q.meter / pulse, f.triplet);
        return {
          keys: ['b/4'],
          duration: f.duration,
          dotted: f.dotted,
          rest: f.rest,
          triplet: f.triplet,
          tie: f.tie,
          // La continuación de una ligadura no se toca: su cuenta va entre paréntesis.
          below: f.tied ? `(${label})` : label,
          color: hit ? COLORS[hit.status] : undefined,
          timing: (() => {
            const t = instant.get(`${m}:${i}`);
            if (!t || beat === null || t.beat <= beat - q.meter) return undefined;
            return { key: 'b/4', dx: t.dx, tone: t.tone };
          })(),
        };
      }),
    );
  });

  function listen() {
    if (phase !== 'ready') return;
    phase = 'listening';
    track = startClickTrack({
      bpm: q.bpm,
      beatsPerMeasure: q.meter,
      countIn: q.meter,
      pulse,
      beats: totalBeats,
      notes: figures.flatMap((fs, m) =>
        fs.flatMap((f, i) => {
          if (f.rest || f.tied) return [];
          // Una nota ligada suena hasta el final de su continuación.
          let len = f.beats;
          for (let j = i; fs[j]?.tie && fs[j + 1]; j++) len += fs[j + 1].beats;
          return [[starts[m][i], 72, len] as [number, number, number]];
        }),
      ),
      tone: (m, at, dur) => demo.tone(m, at, dur),
      onBeat: (b) => (beat = b),
    });
    timer = window.setTimeout(() => {
      phase = 'ready';
      beat = null;
    }, track.endPerf - performance.now() + 200);
  }

  function start() {
    if (phase !== 'ready') return;
    phase = 'counting';
    played = [];
    instant = new Map();
    instantTaken = new Set();
    track = startClickTrack({
      bpm: q.bpm,
      beatsPerMeasure: q.meter,
      countIn: q.meter,
      pulse,
      beats: totalBeats,
      onBeat: (b) => {
        beat = b;
        if (b >= 0) phase = 'playing';
      },
    });
    const margin = windows(track.beatMs).match;
    timer = window.setTimeout(finish, track.endPerf - performance.now() + margin);
  }

  function finish() {
    if (!track) return;
    const t = track;
    const expected = expectedBeats.map((b) => t.startPerf + b * t.beatMs);
    // Lo tocado durante la cuenta previa no cuenta.
    const early = t.startPerf - windows(t.beatMs).match;
    result = evaluateTiming(
      expected,
      played.filter((p) => p.time >= early),
      { beatMs: t.beatMs },
    );
    const correct = result.score === 1 && result.extras.length === 0;
    onanswer(correct);
    if (settings.sounds) feedbackSound(correct);
    phase = 'result';
    beat = null;
    instant = new Map();
  }

  function onNote(e: NoteEvent) {
    if (e.type !== 'on') return;
    if (phase === 'counting' || phase === 'playing') {
      const p = { time: e.time - settings.latencyMs, midi: e.midi };
      played.push(p);
      if (settings.instant && track) {
        const t = track;
        const exp = expectedBeats.map((b) => ({ time: t.startPerf + b * t.beatMs, midi: 0, accepts: () => true }));
        const h = instantHit(exp, instantTaken, p, t.beatMs);
        if (h) {
          instantTaken.add(h.k);
          instant = new Map(instant).set(expectedIds[h.k], { dx: h.delta / t.beatMs, tone: h.tone, beat: expectedBeats[h.k] });
        }
      }
    } else if (phase === 'ready' && e.source === 'midi') {
      // Desde el piano, cualquier tecla empieza.
      start();
    }
  }

  onMount(() => {
    const unsub = input.subscribe(onNote);
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        if (phase === 'ready') start();
        else if (phase === 'result') onnext();
      } else if (e.key === 'r' || e.key === 'R') listen();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      unsub();
      window.removeEventListener('keydown', onKey);
      clearTimeout(timer);
      track?.stop();
      stopScheduled();
      demo.stop();
    };
  });

  const onTime = $derived.by(() =>
    result ? result.hits.filter((h) => h.status === 'perfect' || h.status === 'good').length : 0,
  );
  const tip = $derived.by(() => (result ? timingTip(result) : null));
  const passed = $derived.by(() => !!result && onTime === expectedBeats.length && result.extras.length === 0);
</script>

<div class="ex-stage">
  <h2 class="ex-title">Toca este ritmo</h2>
  <!-- Botones de acción, en la cabecera de la lección (ver portal.ts). -->
  <div class="header-actions" use:toHeader>
    {#if phase === 'ready'}
      <button class="secondary" onclick={listen}>▶ Escuchar</button>
      <InstantToggle />
      <button class="primary" onclick={start}>Empezar</button>
    {:else if phase === 'result'}
      <button class="primary" onclick={onnext} title="También con la tecla más aguda del piano (Do8) o Enter">Continuar</button>
    {/if}
  </div>
  {#if retry}<p class="ex-retry">Repaso de un fallo</p>{/if}
  <p class="sub">
    {q.time === 'C|' ? '¢ (alla breve), dos pulsos de blanca' : `${q.meter}/4`} · {q.bpm / pulse} bpm{pulse > 1 ? ' (blancas)' : ''} · cualquier tecla vale
  </p>

  <Score measures={measures} clef={null} meter={q.meter} time={q.time} maxWidth={760} />

  <div class="beats" aria-hidden="true">
    {#each Array(q.meter / pulse) as _, i (i)}
      {@const active = beat !== null && Math.floor((((beat % q.meter) + q.meter) % q.meter) / pulse) === i}
      <span class:active class:count={beat !== null && beat < 0}>{i + 1}</span>
    {/each}
  </div>

  <div class="ex-feedback {phase === 'result' ? (passed ? 'right' : 'wrong') : ''}" aria-live="polite">
    {#if phase === 'ready'}
      <span class="ex-next">Toca cualquier tecla del piano para empezar: primero suena un compás de cuenta.</span>
      {#if !settings.calibrated && input.devices.length}
        <span class="ex-next">Consejo: calibra la latencia desde la pantalla principal para que la medida sea exacta.</span>
      {/if}
    {:else if phase === 'listening'}
      <span class="ex-next">Escuchando el ejemplo…</span>
    {:else if phase === 'counting'}
      <span class="big">Prepárate…</span>
    {:else if phase === 'playing'}
      <span class="big">¡Ahora!</span>
    {:else if result}
      <strong>{onTime}/{expectedBeats.length} notas a tiempo</strong>
      {#if result.extras.length}<span>{result.extras.length} nota{result.extras.length > 1 ? 's' : ''} de más.</span>{/if}
      {#if result.meanAbsDelta}<span>Desviación media: {Math.round(result.meanAbsDelta)} ms.</span>{/if}
      {#if tip}<span>{tip}</span>{/if}
      <span class="legend">
        <i style:background={COLORS.perfect}></i> justo · <i style:background={COLORS.off}></i> desfasada ·
        <i style:background={COLORS.miss}></i> no tocada
      </span>
    {/if}
  </div>
</div>

<style>
  .sub {
    margin: -0.5rem 0 0;
    color: var(--muted);
  }
  .legend {
    font-size: 0.85rem;
    color: var(--muted);
  }
  .legend i {
    display: inline-block;
    width: 0.7rem;
    height: 0.7rem;
    border-radius: 50%;
    vertical-align: middle;
  }
</style>
