<script lang="ts">
  // Números de conteo («1 2 3 4», «1 y 2 y») bajo la partitura. Se recuerda en el perfil.
  import { help } from '../help.svelte.ts';
  import { settings } from '../settings.svelte.ts';
</script>

<button
  class="secondary counts-toggle"
  class:off={!settings.counts}
  aria-pressed={settings.counts}
  title={settings.counts
    ? 'Quitar los números de conteo'
    : help.lessonCounts
      ? 'Escribir los números de conteo bajo las notas (en esta lección, figura nueva: sin coste)'
      : 'Escribir los números de conteo bajo las notas (el acierto da la mitad de XP)'}
  onclick={() => (settings.counts = !settings.counts)}>1 2 3</button
>

<style>
  .counts-toggle {
    padding: 0.45rem 0.6rem;
    font-weight: 600;
    letter-spacing: 0.05em;
  }
  .off {
    opacity: 0.55;
    text-decoration: line-through;
  }
</style>
