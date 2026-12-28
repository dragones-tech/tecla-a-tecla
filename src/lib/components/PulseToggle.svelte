<script lang="ts">
  // Metrónomo de apoyo en los ejercicios a tu ritmo: suena el pulso, pero no se evalúa el tiempo.
  import { onDestroy } from 'svelte';
  import { startPulse } from '../metronome.ts';

  interface Props {
    bpm: number;
    /** Pulsos por compás: el primero suena más fuerte. */
    meter: number;
  }
  let { bpm, meter }: Props = $props();

  let stop: (() => void) | null = $state(null);
  function toggle() {
    if (stop) {
      stop();
      stop = null;
    } else stop = startPulse(bpm, meter);
  }
  onDestroy(() => stop?.());
</script>

<button
  class="secondary pulse-toggle"
  class:off={!stop}
  aria-pressed={!!stop}
  title={stop ? 'Parar el pulso' : `Pulso de apoyo a ${bpm} bpm: solo para llevar el tiempo, no se evalúa`}
  onclick={toggle}>Pulso</button
>

<style>
  .pulse-toggle {
    padding: 0.45rem 0.6rem;
  }
  .off {
    opacity: 0.55;
  }
</style>
