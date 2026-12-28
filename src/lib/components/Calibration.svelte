<script lang="ts">
  import { onMount } from 'svelte';
  import { input, type NoteEvent } from '../input.svelte.ts';
  import { startClickTrack, type ClickTrack } from '../metronome.ts';
  import { settings } from '../settings.svelte.ts';

  interface Props {
    onclose: () => void;
  }

  let { onclose }: Props = $props();

  const BEATS = 8;
  const BPM = 80;
  let phase: 'intro' | 'running' | 'done' | 'failed' = $state('intro');
  let beat: number | null = $state(null);
  let measured: number | null = $state(null);
  let track: ClickTrack | null = null;
  let taps: number[] = [];
  let timer = 0;

  function median(xs: number[]): number {
    const s = [...xs].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  function run() {
    phase = 'running';
    taps = [];
    track = startClickTrack({ bpm: BPM, beatsPerMeasure: 4, countIn: 4, beats: BEATS, onBeat: (b) => (beat = b) });
    timer = window.setTimeout(finish, track.endPerf - performance.now() + 400);
  }

  function finish() {
    const t = track!;
    // Diferencia de cada toque con el pulso más cercano, sin la corrección actual.
    const deltas = taps
      .map((time) => {
        const i = Math.round((time - t.startPerf) / t.beatMs);
        return i >= 0 && i < BEATS ? time - (t.startPerf + i * t.beatMs) : null;
      })
      .filter((d): d is number => d !== null && Math.abs(d) < 250);
    beat = null;
    if (deltas.length < 5) {
      phase = 'failed';
      return;
    }
    measured = median(deltas);
    phase = 'done';
  }

  function onNote(e: NoteEvent) {
    if (e.type === 'on' && phase === 'running') taps.push(e.time);
    // Desde el piano, cualquier tecla empieza (esa no cuenta: aún no ha sonado ningún clic).
    else if (e.type === 'on' && phase === 'intro') run();
  }

  onMount(() => {
    const unsub = input.subscribe(onNote);
    return () => {
      unsub();
      clearTimeout(timer);
      track?.stop();
    };
  });
</script>

<div class="backdrop" role="presentation" onclick={(e) => e.target === e.currentTarget && onclose()}>
  <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="cal-title">
    <h2 id="cal-title">Calibrar la latencia</h2>
    {#if phase === 'intro'}
      <p>
        Entre que tocas una tecla y la app la recibe, y entre que la app emite el clic y tú lo oyes, pasan unos
        milisegundos. Esta prueba los mide para que los ejercicios de ritmo sean justos.
      </p>
      <p>Sonarán 4 clics de cuenta y luego 8 más. <strong>Toca una tecla del piano justo con cada uno de los 8.</strong></p>
      <p class="muted">Para empezar, toca cualquier tecla del piano (o el botón).</p>
      <p class="muted">Corrección actual: {settings.latencyMs} ms.</p>
      <div class="actions">
        <button class="secondary" onclick={onclose}>Cancelar</button>
        <button class="primary" onclick={run}>Empezar</button>
      </div>
    {:else if phase === 'running'}
      <div class="beats big-beats" aria-hidden="true">
        {#each Array(4) as _, i (i)}
          <span class:active={beat !== null && ((beat % 4) + 4) % 4 === i} class:count={beat !== null && beat < 0}
            >{i + 1}</span
          >
        {/each}
      </div>
      <p class="big">{beat !== null && beat < 0 ? 'Escucha…' : '¡Toca con cada clic!'}</p>
    {:else if phase === 'done' && measured !== null}
      <p class="big">{Math.round(measured)} ms</p>
      <p>
        {Math.abs(measured) < 15
          ? 'Prácticamente sin retraso.'
          : measured > 0
            ? 'Tus notas llegan algo después del clic que oyes. La app lo compensará.'
            : 'Tus notas llegan algo antes del clic que oyes. La app lo compensará.'}
      </p>
      <div class="actions">
        <button class="secondary" onclick={run}>Repetir</button>
        <button
          class="primary"
          onclick={() => {
            settings.setLatency(measured!);
            onclose();
          }}>Guardar</button
        >
      </div>
    {:else}
      <p>No se registraron suficientes toques cerca de los clics. Inténtalo otra vez, con el piano conectado.</p>
      <div class="actions">
        <button class="secondary" onclick={onclose}>Cerrar</button>
        <button class="primary" onclick={run}>Repetir</button>
      </div>
    {/if}
  </div>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: rgba(15, 22, 40, 0.45);
    display: grid;
    place-items: center;
    z-index: 10;
  }
  .dialog {
    background: var(--bg);
    border-radius: 18px;
    padding: 1.5rem;
    max-width: 30rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 0.5rem;
  }
  h2 {
    margin: 0;
  }
  p {
    margin: 0.2rem 0;
  }
  .muted {
    color: var(--muted);
    font-size: 0.9rem;
  }
  .big-beats {
    margin: 1rem 0;
  }
</style>
