<script lang="ts">
  // Lectura rápida (gimnasio): aparece una nota (o tres, en «paso o salto»; o una nota guía y otra, en «desde la
  // nota guía») y se toca en el piano. 60 segundos.
  // Primero exactitud, luego velocidad: puntos = aciertos − fallos. Las notas falladas y las menos dominadas
  // vuelven más a menudo; cada respuesta actualiza el dominio de la nota, el mismo que usan las lecciones.
  import { onMount } from 'svelte';
  import { input, type NoteEvent } from '../input.svelte.ts';
  import { feedbackSound } from '../audio.ts';
  import { settings } from '../settings.svelte.ts';
  import { toHeader } from '../portal.ts';
  import { isBlack, noteName, vexKey, vexSpelled } from '../notes.ts';
  import { C_POSITION, clefOf, fingerKeyOf, fingerOf, guideGroup, gymScore, masteryKeyOf, pickNote, stepGroup, type ReadingDrill } from '../gym.ts';
  import { readingHint, type Hint } from '../diagnose.ts';
  import HandDiagram from './HandDiagram.svelte';
  import type { LessonResult } from '../progress.ts';
  import Staff from './Staff.svelte';
  import Score, { type ScoreNote } from './Score.svelte';
  import Keyboard, { type Mark } from './Keyboard.svelte';
  import GymShell from './GymShell.svelte';

  interface Props {
    drill: ReadingDrill;
    mastery: Record<string, number>;
    /** Se guarda el récord con este id (no en los calentamientos de una lección). */
    recordId?: string;
    onresult: (r: LessonResult) => void;
    onexit: () => void;
  }

  let { drill, mastery, recordId, onresult, onexit }: Props = $props();

  const SECONDS = 60;
  let phase: 'ready' | 'playing' | 'done' = $state('ready');
  let left = $state(SECONDS);
  let group: number[] = $state([]);
  let idx = $state(0);
  let misses = $state(0);
  let wrongKey: number | null = $state(null);
  let flashOk = $state(false);
  let correct = $state(0);
  let wrong = $state(0);
  let newBest = $state(false);
  let answers: LessonResult['answers'] = [];
  const boost = new Map<number, number>();
  let prev: number | null = null;
  let shownAt = 0;
  let startAt = 0;
  let tick = 0;
  let okTimer = 0;
  let endedAt = 0;

  const clef = $derived(group.length ? clefOf(drill.clef, group[0]) : drill.clef === 'bass' ? 'bass' : 'treble');
  const range = $derived.by((): [number, number] => {
    let lo = Math.min(...drill.pool) - 3;
    let hi = Math.max(...drill.pool) + 3;
    if (isBlack(lo)) lo--;
    if (isBlack(hi)) hi++;
    return [lo, hi];
  });
  const revealed = $derived(misses >= 2 && settings.revealAnswer);
  const target = $derived(group[idx]);

  function nextGroup() {
    const first = pickNote(drill.pool, drill.clef, mastery, boost, prev, Math.random, drill.mode === 'finger' ? fingerKeyOf : undefined);
    group = drill.mode === 'step' ? stepGroup(first, drill.pool, Math.random) : drill.mode === 'guide' ? guideGroup(first, clefOf(drill.clef, first)) : [first];
    prev = first;
    // La nota guía ya está dada (con su nombre): se toca la segunda.
    idx = drill.mode === 'guide' ? 1 : 0;
    misses = 0;
    wrongKey = null;
    shownAt = performance.now();
  }

  function start() {
    if (phase === 'playing') return;
    correct = 0;
    wrong = 0;
    answers = [];
    newBest = false;
    boost.clear();
    left = SECONDS;
    phase = 'playing';
    startAt = performance.now();
    nextGroup();
    clearInterval(tick);
    tick = window.setInterval(() => {
      left = Math.max(0, SECONDS - (performance.now() - startAt) / 1000);
      if (left <= 0) finish();
    }, 100);
  }

  function finish() {
    clearInterval(tick);
    phase = 'done';
    endedAt = performance.now();
    const score = gymScore(correct, wrong);
    if (recordId) newBest = settings.record(recordId, score);
    if (answers.length)
      onresult({ lessonId: `gym:${drill.id}`, total: answers.length, firstTryCorrect: answers.filter((a) => a.correct).length, answers });
  }

  function onNote(e: NoteEvent) {
    if (e.type !== 'on') return;
    // Para empezar (u otra vez), cualquier tecla; al acabar, un momento de pausa para no relanzar sin querer.
    if (phase !== 'playing') {
      if (performance.now() - endedAt > 1500) start();
      return;
    }
    if (target === undefined) return;
    const key = drill.mode === 'finger' ? fingerKeyOf(target) : masteryKeyOf(clefOf(drill.clef, target), target);
    if (e.midi === target) {
      // Primer intento de esta nota: cuenta para el dominio (con su tiempo).
      if (misses === 0) answers.push({ masteryKey: key, correct: true, ms: performance.now() - shownAt });
      boost.set(target, Math.max(0, (boost.get(target) ?? 0) - 0.5));
      correct++;
      wrongKey = null;
      misses = 0;
      shownAt = performance.now();
      if (idx < group.length - 1) idx++;
      else {
        flashOk = true;
        clearTimeout(okTimer);
        okTimer = window.setTimeout(() => {
          flashOk = false;
          if (phase === 'playing') nextGroup();
        }, 120);
      }
    } else {
      if (misses === 0) answers.push({ masteryKey: key, correct: false, ms: performance.now() - shownAt });
      boost.set(target, (boost.get(target) ?? 0) + 1);
      wrong++;
      misses++;
      wrongKey = e.midi;
      if (settings.sounds) feedbackSound(false);
    }
  }

  const ghost = $derived(wrongKey !== null && target !== undefined && Math.abs(wrongKey - target) <= 14 ? vexSpelled(wrongKey) : undefined);

  const given = (i: number) => drill.mode === 'guide' && i === 0;
  const measures = $derived.by((): ScoreNote[][] => [
    group.map((m, i) => ({
      keys: [vexKey(m)],
      duration: 'q',
      color: given(i) ? '#6b7280' : i < idx || flashOk ? '#2e9e5b' : undefined,
      highlight: i === idx && !flashOk,
      ghost: i === idx ? ghost : undefined,
      below: given(i) || (i === idx && revealed) ? noteName(m) : undefined,
    })),
  ]);
  /** Tras un fallo, leer por distancias: desde la nota anterior (o la nota guía) o desde la guía más cercana. */
  const hint = $derived.by(() => {
    if (wrongKey === null || target === undefined || drill.mode === 'finger') return null;
    const c = clefOf(drill.clef, target);
    const from = idx > 0 && clefOf(drill.clef, group[idx - 1]) === c ? { midi: group[idx - 1] } : null;
    return readingHint({ midi: target }, wrongKey, c, from);
  });

  const marks = $derived.by((): Record<number, Mark> => {
    const m: Record<number, Mark> = {};
    // Controles: antes de empezar, dónde va cada mano (posición de Do).
    if (drill.mode === 'finger' && phase === 'ready') for (const k of drill.pool) m[k] = 'start';
    if (revealed && target !== undefined) m[target] = 'target';
    if (wrongKey !== null) m[wrongKey] = 'wrong';
    return m;
  });

  const best = $derived(recordId ? (settings.gymBest[recordId] ?? 0) : 0);
  const avg = $derived.by(() => {
    const ok = answers.filter((a) => a.correct);
    return ok.length ? ok.reduce((a, x) => a + x.ms, 0) / ok.length / 1000 : null;
  });

  onMount(() => {
    const unsub = input.subscribe(onNote);
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === 'Enter' || e.code === 'Space') && !e.repeat && phase !== 'playing') {
        e.preventDefault();
        start();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      unsub();
      window.removeEventListener('keydown', onKey);
      clearInterval(tick);
      clearTimeout(okTimer);
    };
  });
</script>

<GymShell title={drill.title} progress={phase === 'playing' ? left / SECONDS : phase === 'done' ? 0 : 1} count={`${Math.ceil(left)} s`} {onexit}>
  <div class="ex-stage">
    <div class="header-actions" use:toHeader>
      {#if phase !== 'playing'}<button class="primary" onclick={start} title="También con cualquier tecla del piano">{phase === 'done' ? 'Otra vez' : 'Empezar'}</button>{/if}
    </div>
    {#if phase === 'ready'}
      <h2 class="ex-title">{drill.mode === 'step' ? 'Paso o salto' : drill.mode === 'finger' ? 'Controles' : drill.mode === 'guide' ? 'Desde la nota guía' : 'Nota rápida'}</h2>
      <p class="sub">
        {drill.mode === 'step'
          ? 'Aparecen tres notas: tócalas seguidas. Lee la distancia: paso (a la nota de al lado) o salto (deja una en medio).'
          : drill.mode === 'guide'
            ? 'Aparece una nota guía, en gris y con su nombre, y otra cerca. Toca la segunda: lee la distancia desde la guía (paso, salto, 4.ª, 5.ª) sin contar líneas desde abajo.'
          : drill.mode === 'finger'
            ? 'Pon las manos en la posición de Do (marcada en el teclado): un dedo en cada tecla. Sale un dedo: tócalo sin mirar las manos.'
            : 'Aparece una nota: tócala en el piano lo antes que puedas.'}
        Tienes {SECONDS} segundos. Primero que sea correcta, luego rápida: cada fallo resta un punto.
      </p>
      {#if recordId && best}<p class="best">Tu récord: {best} puntos</p>{/if}
      <p class="ex-next">Toca cualquier tecla del piano para empezar.</p>
    {:else if phase === 'playing'}
      <div class="score">
        {#if drill.mode === 'finger' && target !== undefined}
          {@const f = fingerOf(target)}
          <p class="finger-call">{f.hand === 0 ? 'Derecha' : 'Izquierda'} <strong>{f.finger}</strong></p>
          <HandDiagram hand={f.hand} finger={f.finger} show={drill.clef === 'grand' ? 'both' : f.hand === 0 ? 'right' : 'left'} wrong={wrongKey !== null} />
        {:else if drill.mode === 'note'}
          <Staff midi={target ?? 60} {clef} state={flashOk ? 'correct' : 'idle'} {ghost} />
        {:else}
          <Score {measures} {clef} maxWidth={420} maxVh={30} />
        {/if}
      </div>
      <div class="ex-feedback {wrongKey !== null ? 'wrong' : ''}" aria-live="polite">
        {#if wrongKey !== null && drill.mode === 'finger' && (C_POSITION[0].includes(wrongKey) || C_POSITION[1].includes(wrongKey))}
          {@const w = fingerOf(wrongKey)}
          <strong>Ese es el dedo {w.finger} de la {w.hand === 0 ? 'derecha' : 'izquierda'}.</strong>
        {:else if wrongKey !== null && drill.mode === 'finger'}
          <strong>Esa tecla está fuera de la posición de Do: vuelve a poner las manos.</strong>
        {:else if wrongKey !== null && revealed && target !== undefined}
          <strong>Tocaste {noteName(wrongKey)}. Es {noteName(target)}.</strong>
        {:else if wrongKey !== null}
          {#if hint}<strong class="hint-title">{hint.title}</strong><span class="hint-detail">{hint.detail}</span>{:else}<strong>Esa no: la roja es la que tocaste. Vuelve a leer.</strong>{/if}
        {:else}
          <span class="points">{gymScore(correct, wrong)} puntos</span>
        {/if}
      </div>
    {:else}
      <h2 class="ex-title">{newBest ? '¡Récord nuevo!' : '¡Tiempo!'}</h2>
      <div class="result">
        <span><strong>{gymScore(correct, wrong)}</strong> puntos</span>
        <span>{correct} aciertos · {wrong} fallos</span>
        {#if avg !== null}<span>{avg.toFixed(1)} s por nota, de media</span>{/if}
        {#if recordId}<span>Récord: {best}</span>{/if}
      </div>
      <p class="ex-next">Toca cualquier tecla del piano para jugar otra vez.</p>
    {/if}
  </div>
  <div class="ex-keyboard">
    <Keyboard {range} {marks} />
  </div>
</GymShell>

<style>
  .sub {
    max-width: 36rem;
    text-align: center;
    color: var(--muted);
  }
  .best,
  .points {
    font-weight: 700;
    font-size: 1.2rem;
  }
  .score {
    width: min(100%, 420px);
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .finger-call {
    margin: 0;
    font-size: 1.6rem;
  }
  .finger-call strong {
    font-size: 3rem;
    margin-left: 0.3rem;
  }
  .result {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.3rem;
    font-size: 1.1rem;
  }
  .result strong {
    font-size: 2.2rem;
  }
</style>
