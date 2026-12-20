<script lang="ts">
  // Esconder o mostrar el teclado de la pantalla al leer partitura (se recuerda en el perfil).
  // Sin él, la partitura ocupa más y los errores se ven en ella: como en el piano de verdad.
  import { settings } from '../settings.svelte.ts';
</script>

<button
  class="secondary kb-toggle"
  class:off={settings.hideKeyboard}
  aria-pressed={!settings.hideKeyboard}
  title={settings.hideKeyboard ? 'Mostrar el teclado en pantalla' : 'Esconder el teclado en pantalla: los errores se ven en la partitura'}
  onclick={() => (settings.hideKeyboard = !settings.hideKeyboard)}>🎹</button
>

<style>
  .kb-toggle {
    padding: 0.45rem 0.75rem;
  }
  .off {
    opacity: 0.55;
    text-decoration: line-through;
  }
</style>
