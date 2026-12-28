<script lang="ts">
  // Explicación antes de practicar: un concepto por paso, con el dibujo en el pentagrama y la tecla en el piano.
  // Si el paso lo pide, se tocan las notas (en orden) para seguir: se aprende tocando, no solo leyendo.
  import { onMount } from 'svelte';
  import type { IntroStep } from '../course.ts';
  import { input, type NoteEvent } from '../input.svelte.ts';
  import { isBlack, noteName } from '../notes.ts';
  import { settings } from '../settings.svelte.ts';
  import { feedbackSound } from '../audio.ts';
  import IntroStaff from './IntroStaff.svelte';
  import Score, { type ScoreNote } from './Score.svelte';
  import { parsePattern } from '../rhythm.ts';
  import Keyboard, { type Mark } from './Keyboard.svelte';
  import DemoButtons from './DemoButtons.svelte';
  import { toHeader } from '../portal.ts';
  import { demo, type DemoEvent } from '../demo.svelte.ts';

  interface Props {
    steps: IntroStep[];
    range: [number, number];
    /** Texto del botón final. */
    startLabel?: string;
    onstart: () => void;
  }

  let { steps, range, startLabel = 'Empezar a practicar', onstart }: Props = $props();

  let index = $state(0);
  /** Notas del paso ya tocadas. */
  let played = $state(0);
  /** En un acorde, las teclas ya pulsadas (hay que tocarlas todas). */
  let held: number[] = $state([]);
  let miss: number | null = $state(null);
  /**
   * La tecla de la nota que hay que tocar se ilumina solo después de un fallo: primero se lee en el pentagrama
   * y se busca en el piano (leer, no mirar el teclado); la ayuda llega si hace falta.
   */
  let reveal = $state(false);
  /** Fallos en la nota de ahora: al segundo se marca la tecla (como en todos los ejercicios). */
  let misses = 0;

  const step = $derived(steps[index]);
  /** El teclado de la lección, ampliado si alguna nota de la explicación se sale (acabando en tecla blanca). */
  const keyRange = $derived.by((): [number, number] => {
    const all = steps.flatMap((s) => (s.notes ?? []).flatMap((n) => n.midis));
    let lo = Math.min(range[0], ...all);
    let hi = Math.max(range[1], ...all);
    if (isBlack(lo)) lo--;
    if (isBlack(hi)) hi++;
    return [lo, hi];
  });
  const notes = $derived(
    (step.notes ?? []).map((n) => ({
      midis: n.midis,
      label: n.label ?? n.midis.map((m) => noteName(m)).join(' + '),
    })),
  );
  const needsPlay = $derived(!!step.play && notes.length > 0);
  /**
   * El conteo, como en los métodos: un número por pulso (aunque no empiece nota) y «y» en la mitad. Con tresillos
   * o semicorcheas se escribe el de la lección (sus sílabas: «tre-si-llo»), debajo de cada figura.
   */
  const perBeat = $derived(!!step.rhythm && !parsePattern(step.rhythm.pattern).some((f) => f.triplet || f.duration === '16' || f.duration === '32'));
  /** Ritmo del paso, como una línea de ritmo con el conteo debajo. */
  const rhythm = $derived.by((): ScoreNote[][] | null => {
    if (!step.rhythm) return null;
    const { pattern, meter, counts } = step.rhythm;
    const figs = parsePattern(pattern);
    const measures: ScoreNote[][] = [[]];
    let beats = 0;
    figs.forEach((f, i) => {
      if (beats >= meter - 1e-9) {
        measures.push([]);
        beats = 0;
      }
      measures[measures.length - 1].push({
        keys: ['b/4'],
        duration: f.duration,
        dotted: f.dotted,
        triplet: f.triplet,
        tie: f.tie,
        rest: f.rest,
        below: perBeat ? undefined : counts[i],
        highlight: demo.tags.has(`r:${i}`),
      });
      beats += f.beats;
    });
    return measures;
  });
  /** El ejemplo del paso: el ritmo (en un Do, con el clic de cada pulso) o sus notas, una tras otra. */
  const demoList = $derived.by((): DemoEvent[] => {
    if (step.rhythm) {
      let t = 0;
      const figs = parsePattern(step.rhythm.pattern);
      return figs.flatMap((f, i) => {
        const beat = t;
        t += f.beats;
        if (f.rest || f.tied) return [];
        // Una nota ligada suena hasta el final de su continuación.
        let beats = f.beats;
        for (let j = i; figs[j]?.tie && figs[j + 1]; j++) beats += figs[j + 1].beats;
        return [{ midis: [72], beat, beats, velocity: 75, tag: `r:${i}` }];
      });
    }
    return (step.notes ?? []).map((n, i) => ({ midis: n.midis, beat: i, beats: 1, velocity: 72, tag: `n:${i}` }));
  });
  function listen() {
    // En 6/8 el pulso es la negra con puntillo: dos por compás.
    if (step.rhythm?.time === '6/8') demo.play(demoList, 90, { clicks: { every: 1.5, perMeasure: 2 } });
    else if (step.rhythm) demo.play(demoList, 72, { clicks: step.rhythm.time === '3/8' ? { every: 0.5, perMeasure: 3 } : { every: 1, perMeasure: step.rhythm.meter } });
    else demo.play(demoList, 66);
  }
  /** Nota del dibujo que suena ahora en el ejemplo. */
  const demoNote = $derived(demo.last?.startsWith('n:') ? Number(demo.last.slice(2)) : -1);

  const complete = $derived(!needsPlay || played >= notes.length);
  const last = $derived(index === steps.length - 1);

  const marks = $derived.by((): Record<number, Mark> => {
    const m: Record<number, Mark> = {};
    if (!step.notes) return m;
    step.notes.forEach((n, i) => {
      for (const k of n.midis) {
        if (needsPlay && i < played) m[k] = 'correct';
        else if (needsPlay && i === played && held.includes(k)) m[k] = 'chosen';
        else if (!needsPlay) m[k] = 'start';
        else if (i === played && reveal) m[k] = 'target';
      }
    });
    if (miss !== null && !(miss in m)) m[miss] = 'wrong';
    return m;
  });

  function go(to: number) {
    (document.activeElement as HTMLElement | null)?.blur?.();
    demo.stop();
    index = to;
    played = 0;
    held = [];
    miss = null;
    reveal = false;
    misses = 0;
  }

  function next() {
    (document.activeElement as HTMLElement | null)?.blur?.();
    demo.stop();
    if (last) onstart();
    else go(index + 1);
  }

  function onNote(e: NoteEvent) {
    if (e.type !== 'on' || !needsPlay || complete) return;
    const want = step.notes![played].midis;
    if (want.includes(e.midi)) {
      miss = null;
      if (!held.includes(e.midi)) held = [...held, e.midi];
      if (!want.every((m) => held.includes(m))) return;
      held = [];
      played++;
      reveal = false;
      misses = 0;
      if (played >= notes.length && settings.sounds) feedbackSound(true);
    } else {
      miss = e.midi;
      misses++;
      reveal = misses >= 2 && settings.revealAnswer;
    }
  }

  onMount(() => {
    const unsub = input.subscribe(onNote);
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === 'r' || e.key === 'R') && !e.repeat && demoList.length) {
        if (demo.playing) demo.stop();
        else listen();
        return;
      }
      if (e.key !== 'Enter' || e.repeat) return;
      // Enter siempre es «Siguiente»: que no pulse además el botón que tenga el foco (p. ej. «Atrás»).
      e.preventDefault();
      if (complete) next();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      unsub();
      window.removeEventListener('keydown', onKey);
      demo.stop();
    };
  });
</script>

<div class="ex-stage intro">
  <p class="kicker">Antes de practicar · {index + 1} de {steps.length}</p>
  <h2 class="ex-title">{step.title}</h2>
  {#each step.text as line, i (i)}
    <p class="text">{line}</p>
  {/each}

  {#if step.notes && step.clef}
    <IntroStaff
      clef={step.clef}
      {notes}
      current={demoNote >= 0 ? demoNote : needsPlay && !complete ? played : -1}
      done={needsPlay ? played : 0}
      ghost={needsPlay && !complete && miss !== null && Math.abs(miss - (step.notes?.[played]?.midis[0] ?? miss)) <= 24 ? miss : undefined}
    />
  {/if}
  {#if rhythm && step.rhythm}
    <Score measures={rhythm} clef={null} meter={step.rhythm.meter} time={step.rhythm.time} maxWidth={760} maxVh={22} counts={perBeat} clock={() => demo.beatNow()} />
  {/if}

  <!-- Botones de acción, en la cabecera de la lección (ver portal.ts). -->
  <div class="header-actions" use:toHeader>
    {#if demoList.length}<DemoButtons onlisten={listen} simple />{/if}
    {#if index > 0}<button class="secondary" onclick={() => go(index - 1)}>Atrás</button>{/if}
    {#if needsPlay && !complete}
      <button class="link skip" onclick={next}>Seguir sin tocar</button>
    {/if}
    <button class="primary" disabled={!complete} onclick={next}>{last ? startLabel : 'Siguiente'}</button>
  </div>

  <div class="ex-feedback {complete && needsPlay ? 'right' : ''}" aria-live="polite">
    {#if needsPlay && !complete}
      {#if miss !== null}
        <strong>Esa es {noteName(miss)}. Busca la tecla marcada.</strong>
      {/if}
      <span class="ex-next">
        {step.notes![played].midis.length > 1 ? 'Tócalas a la vez' : 'Tócala en el piano'}: {notes[played].label}{notes.length > 1
          ? ` (${played + 1} de ${notes.length})`
          : ''}.
      </span>
    {:else if needsPlay}
      ¡Eso es!
    {/if}
  </div>
</div>

<div class="ex-keyboard">
  <Keyboard range={keyRange} labels={false} {marks} />
</div>

<style>
  .intro {
    max-width: 46rem;
    margin: 0 auto;
  }
  .kicker {
    margin: 0;
    color: var(--muted);
    font-size: 0.95rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  .intro {
    gap: 0.6rem;
  }
  .text {
    margin: 0;
    font-size: 1.15rem;
    line-height: 1.5;
    color: var(--ink);
    text-align: center;
  }
  .skip {
    color: var(--muted);
  }
</style>
