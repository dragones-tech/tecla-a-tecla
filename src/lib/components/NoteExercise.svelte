<script lang="ts">
  // Leer y encontrar notas. Tras un fallo, la ayuda llega por pasos y siempre después de intentarlo:
  // 1) qué hiciste mal; 2) la estrategia (nota guía o referencia del teclado); 3) la respuesta.
  import { onMount } from 'svelte';
  import type { NoteLesson } from '../course.ts';
  import { checkKey, checkName, promptFor, type NoteQuestion, type Verdict } from '../exercise.ts';
  import { input, type NoteEvent } from '../input.svelte.ts';
  import { feedbackSound } from '../audio.ts';
  import { settings } from '../settings.svelte.ts';
  import { WHITE_PCS, pcName, pitchClass, vexSpelled, withNaming, type Naming } from '../notes.ts';
  import { diagnose, reveal, strategy, type ReadingError } from '../diagnose.ts';
  import Keyboard, { type Mark } from './Keyboard.svelte';
  import Staff from './Staff.svelte';

  interface Props {
    lesson: NoteLesson;
    question: NoteQuestion;
    retry: boolean;
    onanswer: (correct: boolean, ms?: number) => void;
    onnext: () => void;
    /** Tipo de error del primer intento fallido, para el resumen de errores frecuentes. */
    onmistake?: (kind: ReadingError) => void;
  }

  let { lesson, question: q, retry, onanswer, onnext, onmistake }: Props = $props();

  let phase: 'asking' | 'right' | 'wrong' = $state('asking');
  /** Intentos fallidos en esta nota. */
  let misses = $state(0);
  let diagnosis: string | null = $state(null);
  let played: number | null = $state(null);
  /** Nombres ya probados (respuestas con botones). */
  let tried: number[] = $state([]);
  // Las traducciones (Do = C) son vocabulario: se corrigen directamente.
  let translation: Verdict | null = $state(null);
  // svelte-ignore state_referenced_locally
  let showLabels = $state(lesson.labels);
  const shownAt = performance.now();
  let alive = true;

  const isTranslation = $derived(q.kind === 'to-letter' || q.kind === 'to-solfege');
  const exact = $derived(q.kind === 'read-play' || q.kind === 'find-exact');
  const clef = $derived(q.clef ?? null);
  const help = $derived(withNaming(lesson.naming, () => (misses >= 2 ? strategy(q.target, clef) : null)));
  const revealed = $derived(isTranslation ? misses >= 1 : misses >= 2 && settings.revealAnswer);

  /** Tecla de la respuesta: en find-pc, el ejemplo más cercano a lo tocado. */
  function targetKey(): number {
    if (q.kind === 'find-pc') {
      const ref = played !== null && played >= 0 ? played : 60;
      const base = ref - pitchClass(ref) + q.target;
      return [base - 12, base, base + 12].reduce((a, b) => (Math.abs(b - ref) < Math.abs(a - ref) ? b : a));
    }
    return q.target;
  }

  const marks = $derived.by((): Record<number, Mark> => {
    if (played === null || played < 0) return {};
    if (phase === 'right') return { [played]: 'correct' };
    if (phase !== 'wrong') return {};
    const m: Record<number, Mark> = { [played]: 'wrong' };
    if (revealed) m[targetKey()] = 'target';
    return m;
  });

  /** Nota con ese nombre más cercana a la buscada (para diagnosticar una respuesta con botones). */
  const nearestWithPc = (pc: number) => {
    const base = q.target - pitchClass(q.target) + pc;
    return [base - 12, base, base + 12].reduce((a, b) => (Math.abs(b - q.target) < Math.abs(a - q.target) ? b : a));
  };

  function respond(correct: boolean, midi: number, byButton: boolean) {
    played = byButton ? -1 : midi;
    if (phase === 'asking') onanswer(correct, performance.now() - shownAt);
    if (settings.sounds) feedbackSound(correct);
    if (correct) {
      phase = 'right';
      setTimeout(() => alive && onnext(), misses ? 900 : 650);
      return;
    }
    misses++;
    phase = 'wrong';
    if (isTranslation) return;
    const d = withNaming(lesson.naming, () =>
      diagnose(q.target, midi, {
        clef,
        mixedClefs: (lesson.clefs?.length ?? 0) > 1,
        exact,
        verb: byButton ? 'Elegiste' : 'Tocaste',
      }),
    );
    diagnosis = d.message;
    if (misses === 1) onmistake?.(d.kind);
  }

  function onNote(e: NoteEvent) {
    if (e.type !== 'on' || phase === 'right' || byName) return;
    respond(checkKey(q, e.midi).correct, e.midi, false);
  }

  /** Preguntas que se responden eligiendo un nombre. */
  const byName = $derived(q.kind === 'read-name' || isTranslation);

  /** Nomenclatura de los botones de respuesta. */
  const choiceNaming: Naming = $derived(
    q.kind === 'to-letter' ? 'letters' : q.kind === 'to-solfege' ? 'solfege' : (lesson.naming ?? settings.naming),
  );

  function chooseName(pc: number) {
    if (phase === 'right' || tried.includes(pc)) return;
    tried = [...tried, pc];
    const v = withNaming(lesson.naming, () => checkName(q, pc));
    if (isTranslation && !v.correct) translation = v;
    respond(v.correct, nearestWithPc(pc), true);
  }

  onMount(() => {
    const unsub = input.subscribe(onNote);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && phase === 'wrong') onnext();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      alive = false;
      unsub();
      window.removeEventListener('keydown', onKey);
    };
  });
</script>

<div class="ex-stage">
  <h2 class="ex-title">{withNaming(lesson.naming, () => promptFor(q))}</h2>
  {#if retry}<p class="ex-retry">Repaso de un fallo</p>{/if}

  {#if q.clef}
    <Staff
      midi={q.target}
      clef={q.clef}
      state={phase === 'right' ? 'correct' : 'idle'}
      guide={phase === 'wrong' && help?.guide !== undefined && help.guide !== q.target ? help.guide : undefined}
      ghost={phase === 'wrong' && played !== null && played >= 0 && played !== q.target && Math.abs(played - q.target) <= 14 ? vexSpelled(played) : undefined}
    />
  {/if}

  {#if byName}
    <div class="choices">
      {#each WHITE_PCS as pc (pc)}
        {@const name = pcName(pc, choiceNaming)}
        {@const answer = pc === pitchClass(q.target)}
        <button
          class="choice"
          class:good={answer && (phase === 'right' || revealed)}
          class:bad={tried.includes(pc) && !answer}
          disabled={tried.includes(pc) && !answer}
          onclick={() => chooseName(pc)}>{name}</button
        >
      {/each}
    </div>
  {/if}

  <div class="ex-feedback {phase}" aria-live="polite">
    {#if phase === 'right'}
      {misses ? '¡Eso es! Lo encontraste.' : '¡Bien!'}
    {:else if phase === 'wrong' && isTranslation && translation}
      <strong>{translation.message}</strong>
      <span class="ex-next">Elige la respuesta correcta para seguir, o pulsa Continuar (o la tecla más aguda del piano) y volverá al final de la lección.</span>
    {:else if phase === 'wrong'}
      <strong>{diagnosis}</strong>
      {#if revealed}
        <span class="step reveal">{withNaming(lesson.naming, () => reveal(q.target, clef, exact))}</span>
      {:else if help}
        <span class="step">💡 {help.message}</span>
      {/if}
      <span class="ex-next">
        {#if revealed}{byName ? 'Elígela' : 'Tócala'} para seguir{:else}Inténtalo otra vez{/if}, o pulsa Continuar (o la tecla más aguda del piano) y volverá al final de la lección.
      </span>
    {/if}
  </div>
</div>

<div class="ex-keyboard">
  <div class="ex-tools">
    <label><input type="checkbox" bind:checked={showLabels} /> Mostrar nombres</label>
  </div>
  <Keyboard range={lesson.range} labels={showLabels} {marks} naming={lesson.naming} />
</div>

<style>
  .step {
    color: var(--ink);
    font-weight: 600;
  }
  .step.reveal {
    color: var(--bad);
  }
</style>
