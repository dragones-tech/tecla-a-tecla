<script lang="ts">
  import { input } from '../input.svelte.ts';
  import { noteName, pcName } from '../notes.ts';
  import { settings } from '../settings.svelte.ts';
  import Keyboard from './Keyboard.svelte';
  import Calibration from './Calibration.svelte';

  let calibrating = $state(false);

  const heldNames = $derived([...input.held].sort((a, b) => a - b).map((m) => noteName(m)).join(' · '));
</script>

<section class="panel">
  <div class="row">
    <div>
      <h3>Tu piano</h3>
      {#if input.midiStatus === 'unsupported'}
        <p class="warn">Este navegador no admite MIDI. Usa Chrome o Chromium.</p>
      {:else if input.midiStatus === 'denied'}
        <p class="warn">No se dio permiso para usar MIDI. Actívalo en la configuración del sitio y recarga.</p>
      {:else if input.midiStatus === 'ready' && input.devices.length}
        <p class="ok">Conectado: {input.devices.join(', ')}</p>
      {:else if input.midiStatus === 'ready'}
        <p class="muted">Sin piano detectado. Conecta el cable USB y enciéndelo; aparecerá aquí solo.</p>
      {:else}
        <p class="muted">Conecta tu piano por USB para que la app escuche lo que tocas.</p>
      {/if}
    </div>
    {#if input.midiStatus === 'idle' || input.midiStatus === 'requesting'}
      <button class="primary" onclick={() => input.connectMidi()} disabled={input.midiStatus === 'requesting'}>
        Conectar piano
      </button>
    {/if}
  </div>

  <Keyboard />
  <p class="latency">
    Latencia para los ejercicios de ritmo: {settings.calibrated ? `${settings.latencyMs} ms` : 'sin calibrar'} ·
    <button class="link" onclick={() => (calibrating = true)}>Calibrar</button>
  </p>
  <p class="held">
    {#if heldNames}Tocando: <strong>{heldNames}</strong>{#if input.sustain}&nbsp;(pedal){/if}
    {:else}Sin piano también puedes practicar: haz clic en las teclas o usa el teclado del ordenador
      (A S D F G H J K = {pcName(0)} a {pcName(0)}, W E T Y U = negras, Z/X = cambiar de octava; ahora:
      {noteName((input.computerOctave + 1) * 12)}).{/if}
  </p>
</section>

{#if calibrating}<Calibration onclose={() => (calibrating = false)} />{/if}

<style>
  .panel {
    background: white;
    border-radius: 16px;
    padding: 1rem 1.25rem;
    border: 1px solid var(--line);
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    --kb-height: 90px;
  }
  .row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
  }
  h3 {
    margin: 0;
  }
  p {
    margin: 0.2rem 0 0;
  }
  .ok {
    color: var(--good);
    font-weight: 600;
  }
  .warn {
    color: var(--bad);
  }
  .muted,
  .held,
  .latency {
    color: var(--muted);
    font-size: 0.9rem;
  }
</style>
