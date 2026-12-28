<script lang="ts">
  import { onMount } from 'svelte';
  import { xpFor, type LessonResult } from '../progress.ts';

  interface Props {
    result: LessonResult;
    streak: number;
    goalReached: boolean;
    oncontinue: () => void;
    onrepeat: () => void;
    /** Si hubo fallos y la lección es de leer notas: un minuto de lectura rápida con sus notas. */
    onwarmup?: () => void;
  }

  let { result, streak, goalReached, oncontinue, onrepeat, onwarmup }: Props = $props();

  const accuracy = $derived(Math.round((result.firstTryCorrect / result.total) * 100));
  // Solo las preguntas de notas miden el tiempo de respuesta.
  const timed = $derived(result.answers.filter((a) => a.ms > 0));
  const avgSeconds = $derived(timed.length ? timed.reduce((a, b) => a + b.ms, 0) / timed.length / 1000 : 0);
  const title = $derived(accuracy === 100 ? '¡Lección perfecta!' : accuracy >= 80 ? '¡Muy bien!' : 'Lección completada');

  onMount(() => {
    // Enter (o Do8 en el piano) continúa; mantenerlo pulsado desde el último ejercicio no salta el resumen.
    const onKey = (e: KeyboardEvent) => e.key === 'Enter' && !e.repeat && oncontinue();
    // La0 en el piano: repetir la lección.
    const onRetry = () => onrepeat();
    window.addEventListener('keydown', onKey);
    window.addEventListener('piano-retry', onRetry);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('piano-retry', onRetry);
    };
  });
</script>

<section class="summary">
  <h2>{title}</h2>
  <div class="stats">
    <div><span>+{xpFor(result)}</span><small>XP</small></div>
    <div><span>{accuracy}%</span><small>aciertos al primer intento</small></div>
    {#if timed.length}<div><span>{avgSeconds.toFixed(1)} s</span><small>por respuesta</small></div>{/if}
    <div><span>{streak}</span><small>{streak === 1 ? 'día de racha' : 'días de racha'}</small></div>
  </div>
  {#if goalReached}<p class="goal">Meta diaria cumplida.</p>{/if}
  {#if timed.length && avgSeconds > 3}<p class="tip">Objetivo: responder en menos de 3 segundos. Repite la lección para ganar soltura.</p>{/if}
  <div class="actions">
    {#if onwarmup && result.firstTryCorrect < result.total}
      <button class="secondary" onclick={onwarmup} title="Un minuto de lectura rápida con las notas de esta lección">🏋 Calentar la lectura</button>
    {/if}
    <button class="secondary" onclick={onrepeat} title="También con la tecla más grave del piano (La0)">Repetir</button>
    <button class="primary" onclick={oncontinue} title="También con la tecla más aguda del piano (Do8) o Enter">Continuar</button>
  </div>
</section>

<style>
  .summary {
    min-height: 70vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1.25rem;
    text-align: center;
  }
  h2 {
    font-size: 2.2rem;
    margin: 0;
  }
  .stats {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(7rem, 1fr);
    gap: 0.75rem;
  }
  .stats div {
    background: white;
    border: 1px solid var(--line);
    border-radius: 14px;
    padding: 0.8rem;
    display: flex;
    flex-direction: column;
  }
  .stats span {
    font-size: 1.6rem;
    font-weight: 700;
  }
  .stats small {
    color: var(--muted);
  }
  .goal {
    color: var(--good);
    font-weight: 700;
  }
  .tip {
    color: var(--muted);
    max-width: 28rem;
  }
  .actions {
    display: flex;
    gap: 0.75rem;
  }
</style>
