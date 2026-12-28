<script lang="ts">
  // Marco de una actividad del gimnasio: la misma cabecera que una lección (salir, avance y los botones que ponen
  // los ejercicios con toHeader), y la pantalla justa para la partitura y el teclado.
  import type { Snippet } from 'svelte';
  import { HEADER_ACTIONS_ID } from '../portal.ts';

  interface Props {
    title: string;
    /** Avance de 0 a 1 (frases de una canción, tiempo de una partida). */
    progress?: number;
    /** Texto junto a la barra («Frase 2/4», «0:42»). */
    count?: string;
    onexit: () => void;
    children: Snippet;
  }

  let { title, progress, count, onexit, children }: Props = $props();
</script>

<section class="lesson">
  <header>
    <button class="ghost close" onclick={onexit} aria-label="Volver al gimnasio">✕</button>
    {#if progress !== undefined}
      <div class="bar" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemax={100}>
        <div class="fill" style:width="{progress * 100}%"></div>
      </div>
    {/if}
    {#if count}<span class="count">{count}</span>{/if}
    {#if title}<span class="title">{title}</span>{/if}
    <div class="actions" id={HEADER_ACTIONS_ID}></div>
  </header>
  {@render children()}
</section>

<style>
  .lesson {
    display: flex;
    flex-direction: column;
    height: calc(100dvh - 2rem);
    gap: 0.75rem;
  }
  header {
    display: flex;
    align-items: center;
    gap: 0.5rem 1rem;
    flex-wrap: wrap;
  }
  .close {
    font-size: 1.3rem;
  }
  .bar {
    flex: 1 1 8rem;
    max-width: 22rem;
    height: 14px;
    border-radius: 7px;
    background: var(--line);
    overflow: hidden;
  }
  .fill {
    height: 100%;
    background: var(--good);
    border-radius: 7px;
    transition: width 300ms ease;
  }
  .count {
    font-variant-numeric: tabular-nums;
    color: var(--muted);
  }
  .title {
    color: var(--muted);
    font-weight: 600;
  }
  .actions {
    margin-left: auto;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 0.6rem;
  }
  .actions :global(button.primary),
  .actions :global(button.secondary) {
    padding: 0.45rem 1rem;
  }
</style>
