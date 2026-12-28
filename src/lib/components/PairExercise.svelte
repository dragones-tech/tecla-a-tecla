<script lang="ts">
  import { onMount } from 'svelte';
  import type { PairLesson } from '../course.ts';
  import { checkKey, stepName, type PairQuestion } from '../exercise.ts';
  import { input, type NoteEvent } from '../input.svelte.ts';
  import { feedbackSound } from '../audio.ts';
  import { settings } from '../settings.svelte.ts';
  import { diatonicIndex, isBlack, noteName, staffWhere, vexKey, vexSpelled } from '../notes.ts';
  import type { ReadingError } from '../diagnose.ts';
  import Score, { type ScoreNote } from './Score.svelte';
  import Keyboard, { type Mark } from './Keyboard.svelte';

  interface Props {
    lesson: PairLesson;
    question: PairQuestion;
    retry: boolean;
    onanswer: (correct: boolean, ms?: number) => void;
    onnext: () => void;
    onmistake?: (kind: ReadingError) => void;
  }

  let { lesson, question: q, retry, onanswer, onnext, onmistake }: Props = $props();

  let phase: 'asking' | 'right' | 'wrong' = $state('asking');
  let chosen: number | null = $state(null);
  let played: number | null = $state(null);
  /** Intentos fallidos y respuestas ya probadas. */
  let misses = $state(0);
  let tried: number[] = $state([]);
  let diagnosis = $state('');
  const revealed = $derived(misses >= 2 && settings.revealAnswer);
  const shownAt = performance.now();
  let alive = true;

  const naming = $derived(q.kind === 'interval-name');
  const COLORS = { asking: undefined, right: '#2e9e5b', wrong: '#d0453a' };

  /** Opciones de respuesta, de bajar mucho a subir mucho. */
  const options = (() =>
    lesson.steps
      .flatMap((n) => (n === 0 ? [0] : [-n, n]))
      .sort((a, b) => a - b))();

  function shortLabel(st: number): string {
    if (st === 0) return '= Repite';
    const n = Math.abs(st) + 1;
    return `${st > 0 ? '↑' : '↓'} ${n}ª${n === 2 ? ' (paso)' : n === 3 ? ' (salto)' : ''}`;
  }

  /** Cómo reconocer el intervalo en el pentagrama. */
  function howToSee(st: number): string {
    switch (Math.abs(st)) {
      case 0:
        return 'Las dos notas están en la misma línea o espacio.';
      case 1:
        return 'Una está en una línea y la otra en el espacio de al lado.';
      case 2:
        return 'Las dos están en líneas seguidas, o en espacios seguidos.';
      case 3:
        return 'De línea a espacio (o al revés), dejando una línea en medio.';
      default:
        return 'De línea a línea, o de espacio a espacio, dejando una en medio.';
    }
  }

  const measures = $derived.by((): ScoreNote[][] => {
    const color = COLORS[phase];
    return [
      [
        { keys: [vexKey(q.first)], duration: 'w', below: naming ? undefined : noteName(q.first), color: naming ? color : undefined },
        {
          keys: [vexKey(q.second)],
          duration: 'w',
          below: !naming && (phase === 'right' || revealed) ? noteName(q.second) : undefined,
          color: phase === 'right' || revealed ? color : undefined,
          // Lo que se tocó, en rojo junto a la nota: para comparar dónde se escribe.
          ghost:
            !naming && phase === 'wrong' && played !== null && played !== q.second && Math.abs(played - q.second) <= 24
              ? vexSpelled(played)
              : undefined,
        },
      ],
    ];
  });

  const marks = $derived.by((): Record<number, Mark> => {
    if (naming || phase === 'asking') return {};
    const m: Record<number, Mark> = {};
    if (phase === 'right') m[q.second] = 'correct';
    else if (revealed) m[q.second] = 'target';
    if (phase === 'wrong' && played !== null && played !== q.second) m[played] = 'wrong';
    return m;
  });

  const dir = (st: number) => (st > 0 ? 'arriba' : 'abajo');

  // Tras un fallo: 1) qué hiciste; 2) dónde está cada nota; 3) la respuesta.
  function respond(correct: boolean, message = '', kind: ReadingError = 'count') {
    if (phase === 'asking') onanswer(correct, performance.now() - shownAt);
    if (settings.sounds) feedbackSound(correct);
    if (correct) {
      phase = 'right';
      setTimeout(() => alive && onnext(), misses ? 900 : 750);
      return;
    }
    misses++;
    phase = 'wrong';
    diagnosis = message;
    if (misses === 1) onmistake?.(kind);
  }

  function choose(st: number) {
    if (phase === 'right' || tried.includes(st)) return;
    tried = [...tried, st];
    chosen = st;
    if (st === q.steps) return respond(true);
    const message =
      Math.sign(st) !== Math.sign(q.steps) && st !== 0 && q.steps !== 0
        ? `Elegiste que ${dir(st) === 'arriba' ? 'sube' : 'baja'}: mira si la segunda nota está más arriba o más abajo que la primera.`
        : `Elegiste ${st === 0 ? 'que se repite' : shortLabel(st).replace(/^[↑↓] /, '')}. ${howToSee(st)} ¿Es así aquí?`;
    respond(false, message, Math.abs(st - q.steps) === 1 ? 'line-space' : 'count');
  }

  function onNote(e: NoteEvent) {
    if (e.type !== 'on' || naming || phase === 'right') return;
    played = e.midi;
    if (checkKey({ kind: 'read-play', target: q.second }, e.midi).correct) return respond(true);
    if (isBlack(e.midi)) return respond(false, `Tocaste ${noteName(e.midi)}, una tecla negra. La nota es una tecla blanca.`, 'semitone');
    const counted = diatonicIndex(e.midi) - diatonicIndex(q.first);
    if (counted !== 0 && Math.sign(counted) !== Math.sign(q.steps))
      return respond(false, `Tocaste ${noteName(e.midi)}, hacia ${dir(counted)} de la guía. La segunda nota está más ${dir(q.steps)}.`, 'count');
    const n = Math.abs(counted);
    respond(
      false,
      `Tocaste ${noteName(e.midi)}: desde ${noteName(q.first)} ${counted === 0 ? 'no te moviste' : `contaste ${n} paso${n > 1 ? 's' : ''} hacia ${dir(counted)}`}. Vuelve a contar: línea, espacio, línea…`,
      Math.abs(Math.abs(counted) - Math.abs(q.steps)) === 1 ? 'line-space' : 'count',
    );
  }

  onMount(() => {
    const unsub = input.subscribe(onNote);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && phase === 'wrong') onnext();
      else if (naming && /^[1-9]$/.test(e.key)) {
        const st = options[Number(e.key) - 1];
        if (st !== undefined) choose(st);
      }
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
  <h2 class="ex-title">{naming ? '¿Cómo se mueve la segunda nota?' : 'Toca la segunda nota'}</h2>
  {#if retry}<p class="ex-retry">Repaso de un fallo</p>{/if}
  {#if !naming}
    <p class="sub">La primera es una nota guía. Cuenta los pasos desde ella.</p>
  {/if}

  <Score {measures} clef={q.clef} maxWidth={360} />

  {#if naming}
    <div class="choices">
      {#each options as st, i (st)}
        <button
          class="choice"
          class:good={st === q.steps && (phase === 'right' || revealed)}
          class:bad={tried.includes(st) && st !== q.steps}
          disabled={tried.includes(st) && st !== q.steps}
          onclick={() => choose(st)}><small>{i + 1}</small> {shortLabel(st)}</button
        >
      {/each}
    </div>
  {/if}

  <div class="ex-feedback {phase}" aria-live="polite">
    {#if phase === 'right'}
      ¡Bien!
    {:else if phase === 'wrong'}
      <strong>{diagnosis}</strong>
      {#if revealed}
        {#if naming}
          <span class="step reveal">{stepName(q.steps)}. {howToSee(q.steps)}</span>
        {:else}
          <span class="step reveal">Es {noteName(q.second)}: desde {noteName(q.first)}, {stepName(q.steps).toLowerCase()}.</span>
        {/if}
      {:else if misses >= 2}
        <span class="step">
          💡 La {naming ? 'primera' : 'guía'} está en {staffWhere(q.first, q.clef)}; la otra, en {staffWhere(q.second, q.clef)}.
        </span>
      {/if}
      <span class="ex-next">
        {#if revealed}{naming ? 'Elígela' : 'Tócala'} para seguir{:else}Inténtalo otra vez{/if}, o pulsa Continuar (o la tecla más aguda del piano) y volverá al final de la lección.
      </span>
    {/if}
  </div>
</div>

{#if !naming}
  <div class="ex-keyboard">
    <Keyboard range={lesson.range} {marks} />
  </div>
{/if}

<style>
  .sub {
    margin: -0.5rem 0 0;
    color: var(--muted);
  }
  .step {
    color: var(--ink);
    font-weight: 600;
  }
  .step.reveal {
    color: var(--bad);
  }
  small {
    opacity: 0.5;
    margin-right: 0.2rem;
  }
</style>
