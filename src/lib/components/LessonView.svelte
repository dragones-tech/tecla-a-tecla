<script lang="ts">
  import { HEADER_ACTIONS_ID } from '../portal.ts';
  import { onMount } from 'svelte';
  import { help } from '../help.svelte.ts';
  import type { Lesson } from '../course.ts';
  import { buildQuestions, type Question } from '../exercise.ts';
  import type { LessonResult } from '../progress.ts';
  import NoteExercise from './NoteExercise.svelte';
  import RhythmExercise from './RhythmExercise.svelte';
  import ScaleExercise from './ScaleExercise.svelte';
  import EarExercise from './EarExercise.svelte';
  import PairExercise from './PairExercise.svelte';
  import MelodyExercise from './MelodyExercise.svelte';
  import SightExercise from './SightExercise.svelte';
  import TermExercise from './TermExercise.svelte';
  import AnalysisExercise from './AnalysisExercise.svelte';
  import PieceExercise from './PieceExercise.svelte';
  import PedalExercise from './PedalExercise.svelte';
  import KeyExercise from './KeyExercise.svelte';
  import LessonIntro from './LessonIntro.svelte';
  import TechniqueGame from './TechniqueGame.svelte';
  import { getCombo } from '../combos.ts';

  interface Props {
    lesson: Lesson;
    mastery: Record<string, number>;
    /** Primera vez en esta lección: se empieza por la explicación. */
    firstTime?: boolean;
    onfinish: (result: LessonResult) => void;
    onexit: () => void;
  }

  let { lesson, mastery, firstTime = false, onfinish, onexit }: Props = $props();

  // svelte-ignore state_referenced_locally
  let showIntro = $state(!!lesson.intro && firstTime);
  /** Teclado de la explicación: el de la lección si lo tiene, si no de Do3 a Do6. */
  const introRange = $derived<[number, number]>('range' in lesson && lesson.range ? lesson.range : [48, 84]);

  type Item = Question & { uid: number; retry: boolean };

  // Se fija una sola vez al abrir la lección.
  // svelte-ignore state_referenced_locally
  const questions: Item[] = buildQuestions(lesson, mastery).map((q, i) => ({ ...q, uid: i, retry: false }));
  const total = questions.length;

  let queue: Item[] = $state([...questions]);
  let done = $state(0);
  let nextUid = total;
  const answers: LessonResult['answers'] = [];
  /** Tipos de error diagnosticados (para "tus errores frecuentes"). */
  const mistakes: string[] = [];
  const mistake = (kind: string) => mistakes.push(kind);
  let firstTryCorrect = 0;
  /** Aciertos al primer intento con los números de conteo encendidos. */
  let assisted = 0;
  /** Preguntas de la primera pasada ya terminadas (para «3/6»; los repasos se cuentan aparte). */
  let passed = $state(0);
  // La lección presenta una figura rítmica nueva: los números de conteo no cuestan.
  // svelte-ignore state_referenced_locally
  help.lessonCounts = !!lesson.intro?.some((s) => s.rhythm);
  help.usedCounts = false;
  help.usedInstant = false;
  /** Resultado de la pregunta actual (undefined = aún sin responder). */
  const current = $derived(queue[0]);
  let currentCorrect: boolean | undefined = $state();
  /** Intentos de la pregunta actual: «Intentar de nuevo» la vuelve a montar desde cero (cuenta solo el primero). */
  let attempt = $state(0);
  /** Preguntas cortas (se responden y avanzan solas); las largas (ritmo, piezas, pedal) muestran un resultado. */
  const QUICK = new Set(['notes', 'keys', 'ear', 'pair', 'term', 'analysis']);
  const quick = $derived(!!current && QUICK.has(current.type));
  /** Tras fallar una pregunta corta: «Continuar» la deja para el final. */
  const canSkip = $derived(quick && currentCorrect === false);
  /** Tras terminar un ejercicio largo: repetirlo (para practicar; el resultado ya contó). */
  const canRetry = $derived(!quick && currentCorrect !== undefined);
  function retryCurrent() {
    if (!current || quick) return;
    attempt++;
  }


  /** Lo llama cada ejercicio una vez, al evaluar la respuesta. */
  function answer(correct: boolean, ms = 0) {
    const q = queue[0];
    if (!q || currentCorrect !== undefined) return;
    currentCorrect = correct;
    if (!q.retry) {
      for (const key of q.masteryKeys) answers.push({ masteryKey: key, correct, ms });
      if (correct) firstTryCorrect++;
      if (correct && ((help.usedCounts && !help.lessonCounts) || help.usedInstant)) assisted++;
    }
    // Lo fallado vuelve al final de la lección.
    if (!correct) queue.push({ ...q, uid: nextUid++, retry: true });
  }

  /** Lo llama cada ejercicio cuando el alumno pasa a la siguiente pregunta. */
  function next() {
    if (!queue[0] || currentCorrect === undefined) return;
    if (currentCorrect) done++;
    if (!queue[0].retry) passed++;
    currentCorrect = undefined;
    attempt = 0;
    help.usedCounts = false;
    help.usedInstant = false;
    queue.shift();
    if (queue.length === 0) onfinish({ lessonId: lesson.id, total, firstTryCorrect, answers, mistakes, assisted });
  }

  onMount(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showIntro && !firstTime) showIntro = false;
      else onexit();
    };
    // La0 en el piano: empezar de nuevo el ejercicio largo (a mitad o al terminar).
    const onRetry = () => !showIntro && retryCurrent();
    window.addEventListener('keydown', onKey);
    window.addEventListener('piano-retry', onRetry);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('piano-retry', onRetry);
    };
  });
</script>

<section class="lesson">
  <header>
    <button class="ghost close" onclick={onexit} aria-label="Salir de la lección">✕</button>
    <div class="bar" role="progressbar" aria-valuenow={done} aria-valuemax={total}>
      <div class="fill" style:width="{(done / total) * 100}%"></div>
    </div>
    <!-- El ejercicio que estás haciendo (no los terminados); al final, los repasos de lo fallado. -->
    <span class="count">{current?.retry ? `Repaso ${queue.filter((x) => x.retry).length > 1 ? `(quedan ${queue.filter((x) => x.retry).length})` : '(último)'}` : `${Math.min(passed + 1, total)}/${total}`}</span>
    <!-- Aquí ponen sus botones los ejercicios (Empezar, Escuchar): ver portal.ts. -->
    <div class="lesson-actions">
      {#if !showIntro && canRetry}
        <button class="secondary" onclick={retryCurrent} title="También con la tecla más grave del piano (La0)">Intentar de nuevo</button>
      {/if}
      <div class="actions" id={HEADER_ACTIONS_ID}></div>
      {#if !showIntro && canSkip}
        <button class="primary" onclick={next} title="También con la tecla más aguda del piano (Do8) o Enter">Continuar</button>
      {/if}
    </div>
    {#if lesson.intro && !showIntro}
      <button class="ghost explain" onclick={() => (showIntro = true)} title="Volver a ver la explicación">📖 Explicación</button>
    {/if}
  </header>

  {#if showIntro && lesson.intro}
    <LessonIntro
      steps={lesson.intro}
      range={introRange}
      startLabel={done || !firstTime ? 'Volver a la práctica' : 'Empezar a practicar'}
      onstart={() => (showIntro = false)}
    />
  {:else if current}
    {#key `${current.uid}:${attempt}`}
      {#if current.type === 'notes' && lesson.type === 'notes'}
        <NoteExercise
          {lesson}
          question={current}
          retry={current.retry}
          onanswer={answer}
          onnext={next}
          onmistake={mistake}
        />
      {:else if current.type === 'keys' && lesson.type === 'keys'}
        <KeyExercise {lesson} question={current} retry={current.retry} onanswer={answer} onnext={next} />
      {:else if current.type === 'rhythm'}
        <RhythmExercise question={current} retry={current.retry} onanswer={answer} onnext={next} />
      {:else if current.type === 'scale'}
        <ScaleExercise question={current} retry={current.retry} onanswer={answer} onnext={next} />
      {:else if current.type === 'ear' && lesson.type === 'ear'}
        <EarExercise {lesson} question={current} retry={current.retry} onanswer={answer} onnext={next} />
      {:else if current.type === 'pair' && lesson.type === 'pair'}
        <PairExercise {lesson} question={current} retry={current.retry} onanswer={answer} onnext={next} onmistake={mistake} />
      {:else if current.type === 'melody'}
        <MelodyExercise question={current} retry={current.retry} onanswer={answer} onnext={next} />
      {:else if current.type === 'term'}
        <TermExercise question={current} retry={current.retry} onanswer={answer} onnext={next} />
      {:else if current.type === 'piece'}
        <PieceExercise question={current} retry={current.retry} onanswer={answer} onnext={next} />
      {:else if current.type === 'sight'}
        <SightExercise question={current} retry={current.retry} onanswer={answer} onnext={next} />
      {:else if current.type === 'analysis'}
        <AnalysisExercise question={current} retry={current.retry} onanswer={answer} onnext={next} />
      {:else if current.type === 'technique'}
        <TechniqueGame
          combo={getCombo(current.combo)!}
          check
          mastered={(mastery[`combo:${current.combo}`] ?? 0) >= 0.8}
          onanswer={answer}
          onnext={next}
        />
      {:else if current.type === 'pedal'}
        <PedalExercise question={current} retry={current.retry} onanswer={answer} onnext={next} />
      {/if}
    {/key}
  {/if}
</section>

<style>
  /* La lección ocupa justo la pantalla (en la Surface, sobre el piano): nada queda debajo del teclado.
     Lo que crece es la partitura, que se encoge para que quepa todo. */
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
    /* Base pequeña: con flex-wrap, la barra se encoge antes de que los botones bajen a otra línea. */
    flex: 1 1 8rem;
    max-width: 26rem;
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
  .explain {
    font-size: 0.95rem;
    color: var(--muted);
  }
  .lesson-actions {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
    justify-content: flex-end;
  }
  .lesson-actions > button {
    padding: 0.45rem 1rem;
  }
  .actions {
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
  .count {
    font-variant-numeric: tabular-nums;
    color: var(--muted);
  }
</style>
