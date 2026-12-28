<script lang="ts">
  // Signos y términos: ver el símbolo como aparece en la partitura y elegir qué significa.
  import { onMount } from 'svelte';
  import type { TermQuestion } from '../exercise.ts';
  import { TERMS } from '../terms.ts';
  import { settings } from '../settings.svelte.ts';
  import { feedbackSound } from '../audio.ts';

  interface Props {
    question: TermQuestion;
    retry: boolean;
    onanswer: (correct: boolean, ms: number) => void;
    onnext: () => void;
  }

  let { question: q, retry, onanswer, onnext }: Props = $props();

  const GLYPH: Record<string, string> = {
    pp: '',
    p: '',
    mp: '',
    mf: '',
    f: '',
    ff: '',
    C: '',
  };

  const term = $derived(TERMS[q.term]);
  let chosen: string | null = $state(null);
  let firstWrong = $state(false);
  /** Fallos: al segundo se explica la respuesta (como en todos los ejercicios). */
  let misses = $state(0);
  let alive = true;
  let done = $state(false);
  const t0 = performance.now();

  function choose(id: string) {
    if (done) return;
    const right = id === q.term;
    // Cuenta el primer intento; después se puede seguir eligiendo hasta acertar.
    if (chosen === null) onanswer(right, performance.now() - t0);
    if (!right) {
      firstWrong = true;
      misses++;
    }
    chosen = id;
    done = right;
    if (settings.sounds) feedbackSound(right);
    // Acertada, sigue sola, como las demás preguntas cortas.
    if (right) setTimeout(() => alive && onnext(), misses ? 1600 : 900);
  }

  onMount(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= q.options.length) choose(q.options[n - 1]);
      else if (e.key === 'Enter' && firstWrong && !done) onnext();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      alive = false;
      window.removeEventListener('keydown', onKey);
    };
  });
</script>

<div class="ex-stage">
  <h2 class="ex-title">¿Qué significa?</h2>
  <!-- Botones de acción, en la cabecera de la lección (ver portal.ts). -->
  {#if retry}<p class="ex-retry">Repaso de un fallo</p>{/if}

  <div class="symbol" aria-label={term.name}>
    {#if term.display === 'dynamic' || term.display === 'time'}
      <span class="glyph" class:time={term.display === 'time'}>{GLYPH[term.id]}</span>
    {:else if term.display === 'hairpin-cresc' || term.display === 'hairpin-dim'}
      <svg viewBox="0 0 160 40" width="200" height="50" aria-hidden="true">
        {#if term.display === 'hairpin-cresc'}
          <polyline points="150,4 10,20 150,36" fill="none" stroke="currentColor" stroke-width="2.5" />
        {:else}
          <polyline points="10,4 150,20 10,36" fill="none" stroke="currentColor" stroke-width="2.5" />
        {/if}
      </svg>
    {:else}
      <span class="word">{term.symbol}</span>
    {/if}
  </div>

  <div class="choices column">
    {#each q.options as id, i (id)}
      <button
        class="choice"
        class:good={chosen !== null && id === q.term && done}
        class:bad={chosen === id && id !== q.term}
        onclick={() => choose(id)}
      >
        <small>{i + 1}</small>
        {TERMS[id].meaning}
      </button>
    {/each}
  </div>

  <div class="ex-feedback {done ? (firstWrong ? 'wrong' : 'right') : firstWrong ? 'wrong' : ''}" aria-live="polite">
    {#if done || misses >= 2}
      <strong><em>{term.symbol}</em> = {term.name}: {term.meaning.toLowerCase()}.</strong>
    {/if}
    {#if !done && firstWrong}
      <span class="ex-next">{misses >= 2 ? 'Elige la respuesta correcta para seguir' : 'Inténtalo otra vez'}, o pulsa Continuar (o la tecla más aguda del piano) y volverá al final de la lección.</span>
    {/if}
  </div>
</div>

<style>
  .symbol {
    background: white;
    border-radius: 12px;
    min-width: 260px;
    min-height: 140px;
    display: grid;
    place-items: center;
    color: var(--ink);
    padding: 1rem 2rem;
  }
  .glyph {
    font-family: Bravura;
    font-size: 72px;
    line-height: 1;
  }
  .glyph.time {
    font-size: 96px;
  }
  .word {
    font-family: Georgia, serif;
    font-style: italic;
    font-size: 2.4rem;
  }
  .choices.column {
    display: grid;
    gap: 0.5rem;
    width: min(26rem, 100%);
  }
  .choices.column .choice {
    text-align: left;
    display: flex;
    gap: 0.75rem;
    align-items: baseline;
  }
  small {
    color: var(--muted);
  }
</style>
