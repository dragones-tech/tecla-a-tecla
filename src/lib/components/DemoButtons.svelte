<script lang="ts">
  // «▶ Escuchar» y «Más despacio»: el ejemplo, como cuando el profesor toca el pasaje antes que tú.
  import { demo } from '../demo.svelte.ts';
  import { settings } from '../settings.svelte.ts';

  interface Props {
    onlisten: (slow: boolean) => void;
    /** Sin velocidad lenta (explicaciones cortas). */
    simple?: boolean;
    /** Explicar en una línea para qué sirve y dónde suena. */
    hint?: boolean;
    /** La pieza trae digitación: botón para mostrarla u ocultarla. */
    fingers?: boolean;
  }
  let { onlisten, simple = false, hint = false, fingers = false }: Props = $props();

  function listen(slow: boolean) {
    (document.activeElement as HTMLElement | null)?.blur?.();
    onlisten(slow);
  }
</script>

<div class="demo">
  {#if demo.playing}
    <button class="secondary" onclick={() => demo.stop()}>■ Parar (R)</button>
  {:else}
    <button class="secondary" onclick={() => listen(false)}>▶ Escuchar (R)</button>
    {#if !simple}<button class="link" onclick={() => listen(true)}>Más despacio</button>{/if}
  {/if}
  {#if fingers}
    <button
      class="link"
      aria-pressed={settings.fingering}
      title="La digitación de la edición: el número de dedo encima de las notas"
      onclick={() => (settings.fingering = !settings.fingering)}>{settings.fingering ? 'Ocultar dedos' : 'Ver dedos'}</button
    >
  {/if}
</div>
{#if hint}
  <span class="hint">
    {demo.playing
      ? 'Sigue con la vista la nota marcada en verde.'
      : `Escucha primero cómo suena${demo.onPiano ? ' (suena en tu piano)' : ''}; luego tócalo tú.`}
  </span>
{/if}

<style>
  .demo {
    display: flex;
    gap: 0.6rem;
    align-items: center;
    justify-content: center;
  }
  .hint {
    color: var(--muted);
    font-size: 0.85rem;
  }
</style>
