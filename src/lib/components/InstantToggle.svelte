<script lang="ts">
  // «Al instante»: con metrónomo, cada nota que tocas deja una cabeza translúcida en la partitura, a la izquierda si
  // entraste antes, a la derecha si tarde (verde, a tiempo). Es una ayuda: se usa para aprender y luego se retira
  // (la ayuda continua mejora el momento pero no lo aprendido), así que el acierto da la mitad de XP.
  import { settings } from '../settings.svelte.ts';
</script>

<button
  class="secondary instant-toggle"
  class:off={!settings.instant}
  aria-pressed={settings.instant}
  title={settings.instant
    ? 'Dejar de ver al instante si cada nota entra a tiempo'
    : 'Ver al instante si cada nota entra antes, a tiempo o tarde (el acierto da la mitad de XP)'}
  onclick={() => (settings.instant = !settings.instant)}>Al instante</button
>

<style>
  .instant-toggle {
    padding: 0.45rem 0.6rem;
    font-weight: 600;
  }
  .off {
    opacity: 0.55;
    text-decoration: line-through;
  }
</style>
