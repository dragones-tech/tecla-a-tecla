<script lang="ts">
  // Análisis armónico: leer los acordes escritos y decir el grado, la cadencia o adónde modula.
  // Sin sonido antes de contestar: es lectura. Después se escribe el grado debajo de cada acorde.
  import { onMount } from 'svelte';
  import type { AnalysisQuestion } from '../exercise.ts';
  import { settings } from '../settings.svelte.ts';
  import { feedbackSound } from '../audio.ts';
  import Score, { type ScoreNote } from './Score.svelte';

  interface Props {
    question: AnalysisQuestion;
    retry: boolean;
    onanswer: (correct: boolean, ms: number) => void;
    onnext: () => void;
  }

  let { question: q, retry, onanswer, onnext }: Props = $props();

  let chosen: string | null = $state(null);
  let firstWrong = $state(false);
  /** Fallos: al segundo se explica la respuesta (como en todos los ejercicios). */
  let misses = $state(0);
  let alive = true;
  let done = $state(false);
  const t0 = performance.now();

  const prompt = $derived(
    q.mode === 'numeral' ? '¿Qué grado es este acorde?' : q.mode === 'cadence' ? '¿Qué cadencia cierra la frase?' : '¿En qué tonalidad termina?',
  );

  // Un acorde por compás (numeral) o dos por compás, en blancas.
  const duration = $derived(q.mode === 'numeral' ? 'w' : 'h');
  const perMeasure = $derived(q.mode === 'numeral' ? 1 : 2);
  function measuresOf(notes: ScoreNote[]): ScoreNote[][] {
    const out: ScoreNote[][] = [];
    for (let i = 0; i < notes.length; i += perMeasure) out.push(notes.slice(i, i + perMeasure));
    return out;
  }
  const upper = $derived(measuresOf(q.chords.map((c) => ({ keys: c.upper.map((n) => n.vex), duration }))));
  const lower = $derived(
    measuresOf(q.chords.map((c, i) => ({ keys: [c.bass.vex], duration, below: done || firstWrong ? q.labels[i] : undefined }))),
  );

  function choose(value: string) {
    if (done) return;
    const right = value === q.answer;
    if (chosen === null) onanswer(right, performance.now() - t0);
    if (!right) {
      firstWrong = true;
      misses++;
    }
    chosen = value;
    done = right;
    if (settings.sounds) feedbackSound(right);
    // Acertada, sigue sola, como las demás preguntas cortas.
    if (right) setTimeout(() => alive && onnext(), misses ? 1600 : 900);
  }

  onMount(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= q.options.length) choose(q.options[n - 1].value);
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
  <h2 class="ex-title">{prompt}</h2>
  {#if retry}<p class="ex-retry">Repaso de un fallo</p>{/if}

  <div class="sheet" class:wide={q.mode !== 'numeral'}>
    <Score measures={upper} {lower} clef="treble" meter={4} keySig={q.key} maxWidth={q.mode === 'numeral' ? 260 : 820} maxVh={40} />
  </div>

  <div class="choices column">
    {#each q.options as opt, i (opt.value)}
      <button
        class="choice"
        class:good={done && opt.value === q.answer}
        class:bad={chosen === opt.value && opt.value !== q.answer}
        onclick={() => choose(opt.value)}
      >
        <small>{i + 1}</small>
        {opt.label}
      </button>
    {/each}
  </div>

  <div class="ex-feedback {done ? (firstWrong ? 'wrong' : 'right') : firstWrong ? 'wrong' : ''}" aria-live="polite">
    {#if done || misses >= 2}
      <strong>{q.explain}.</strong>
    {/if}
    {#if !done && firstWrong}
      <span class="ex-next">{misses >= 2 ? 'Elige la respuesta correcta para seguir' : 'Inténtalo otra vez'}, o pulsa Continuar (o la tecla más aguda del piano) y volverá al final de la lección.</span>
    {/if}
  </div>
</div>

<style>
  .sheet {
    background: white;
    border-radius: 12px;
    padding: 0.5rem 1rem;
    width: min(20rem, 100%);
  }
  .sheet.wide {
    width: min(52rem, 100%);
  }
  small {
    opacity: 0.5;
    margin-right: 0.2rem;
  }
</style>
