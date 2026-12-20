<script lang="ts">
  // Pantalla completa para leer la partitura: sin barras del navegador ni del sistema, más sitio para la música.
  // Se sale con el mismo botón o con Esc.
  let full = $state(typeof document !== 'undefined' && !!document.fullscreenElement);
  const can = typeof document !== 'undefined' && document.fullscreenEnabled;

  $effect(() => {
    const sync = () => (full = !!document.fullscreenElement);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  });

  function toggle() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen().catch(() => {});
  }
</script>

{#if can}
  <button class="secondary fs" onclick={toggle} aria-pressed={full} title={full ? 'Salir de pantalla completa (Esc)' : 'Pantalla completa'}
    ><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      {#if full}
        <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
      {:else}
        <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
      {/if}
    </svg></button
  >
{/if}

<style>
  .fs {
    padding: 0.45rem 0.75rem;
    display: inline-flex;
    align-items: center;
  }
</style>
