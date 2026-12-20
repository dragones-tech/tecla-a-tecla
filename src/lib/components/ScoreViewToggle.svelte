<script lang="ts">
  // Cómo se ve la partitura de las piezas: una línea que avanza o una hoja (se recuerda en el perfil).
  import { settings } from '../settings.svelte.ts';
  const isLine = $derived(settings.scoreView === 'line');
</script>

<button
  class="secondary view"
  onclick={() => (settings.scoreView = isLine ? 'page' : 'line')}
  title={isLine ? 'Ver como hoja (varios sistemas)' : 'Ver en una línea que avanza'}
  aria-label={isLine ? 'Ver como hoja' : 'Ver en una línea'}
  ><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
    {#if isLine}
      <!-- Ahora en línea: el icono propone la hoja. -->
      <path d="M4 6h16M4 10h16M4 15h16M4 19h16" />
    {:else}
      <path d="M3 10h14M3 14h14M17 8l4 4-4 4" />
    {/if}
  </svg></button
>

<style>
  .view {
    padding: 0.45rem 0.75rem;
    display: inline-flex;
    align-items: center;
  }
</style>
