<script lang="ts">
  import { onMount } from 'svelte';
  import type { EarLesson } from '../course.ts';
  import type { EarQuestion } from '../exercise.ts';
  import { input, type NoteEvent } from '../input.svelte.ts';
  import { audio, feedbackSound, stopScheduled } from '../audio.ts';
  import { settings } from '../settings.svelte.ts';
  import { INTERVALS, triad, type ChordQuality } from '../theory.ts';
  import { noteName } from '../notes.ts';
  import Keyboard, { type Mark } from './Keyboard.svelte';
  import Score, { type ScoreNote } from './Score.svelte';
  import { parsePattern } from '../rhythm.ts';
  import { demo } from '../demo.svelte.ts';
  import { CADENCE_NAMES, keyTitle, midisOf, parseKey, progressionLabel, voiceAll } from '../analysis.ts';

  interface Props {
    lesson: EarLesson;
    question: EarQuestion;
    retry: boolean;
    onanswer: (correct: boolean) => void;
    onnext: () => void;
  }

  let { lesson, question: q, retry, onanswer, onnext }: Props = $props();

  let phase: 'asking' | 'right' | 'wrong' = $state('asking');
  let chosen: string | null = $state(null);
  let played: number | null = $state(null);
  /** playback: las notas ya repetidas bien. */
  let echoed: number[] = $state([]);
  let alive = true;
  /** Fallos en esta pregunta y respuestas ya probadas: se puede seguir intentando, como en las demás. */
  let misses = $state(0);
  let tried: string[] = $state([]);
  /** Al segundo fallo se dice la respuesta (como en todos los ejercicios). */
  const revealed = $derived(misses >= 2 && settings.revealAnswer);

  const QUALITY_NAMES: Record<ChordQuality, string> = { major: 'Mayor', minor: 'Menor' };
  const REFERENCE = 60;

  /** Respuesta correcta como texto, para comparar con los botones. */
  const answer = $derived(
    q.mode === 'quality'
      ? q.quality!
      : q.mode === 'interval'
        ? String(q.interval)
        : q.mode === 'function'
          ? q.fn!
          : q.mode === 'rhythm'
            ? q.pattern!
            : q.mode === 'cadence'
              ? q.cadence!
              : q.mode === 'progression'
                ? q.progression!
                : q.mode === 'playback'
                  ? q.melody!.join(' ')
                  : String(q.root),
  );

  const prompt = $derived(
    q.mode === 'quality'
      ? '¿Mayor o menor?'
      : q.mode === 'interval'
        ? '¿Qué intervalo es?'
        : q.mode === 'function'
          ? '¿Qué acorde suena después de la tónica?'
          : q.mode === 'rhythm'
            ? '¿Qué ritmo suena?'
            : q.mode === 'cadence'
              ? '¿Cómo termina la frase?'
              : q.mode === 'progression'
                ? '¿Qué progresión suena?'
                : q.mode === 'playback'
                  ? 'Repite la melodía en el piano'
                  : 'Toca la segunda nota',
  );

  /** Grado → semitonos sobre la tónica de la fundamental. */
  const FN_ROOT = { I: 0, IV: 5, V: 7 } as const;
  const FN_LABEL = { I: 'I · tónica', IV: 'IV · subdominante', V: 'V · dominante' } as const;
  /** Acorde de un grado: el bajo una octava abajo y la tríada mayor encima. */
  const fnChord = (fn: 'I' | 'IV' | 'V') => {
    const r = q.root + FN_ROOT[fn];
    return [r - 12, ...triad(r, 'major')];
  };

  /** Un compás de ritmo, como en las lecciones de ritmo. */
  function rhythmLine(pattern: string, color?: string): ScoreNote[][] {
    return [parsePattern(pattern).map((f) => ({ keys: ['b/4'], duration: f.duration, dotted: f.dotted, rest: f.rest, color }))];
  }

  function play() {
    stopScheduled();
    demo.stop();
    const { ctx } = audio();
    const t = ctx.currentTime + 0.05;
    if (q.mode === 'quality') {
      const notes = triad(q.root, q.quality!);
      notes.forEach((n, i) => demo.tone(n, t + i * 0.35, 0.5));
      notes.forEach((n) => demo.tone(n, t + 1.2, 1.4, 75));
    } else if (q.mode === 'interval') {
      demo.tone(q.root, t, 0.7);
      demo.tone(q.root + q.interval!, t + 0.8, 0.9);
    } else if (q.mode === 'function') {
      // Primero la tónica, para saber dónde estamos; luego el acorde que hay que reconocer.
      for (const n of fnChord('I')) demo.tone(n, t, 1.0, 70);
      for (const n of fnChord(q.fn!)) demo.tone(n, t + 1.5, 1.4, 80);
    } else if (q.mode === 'rhythm') {
      // Un compás de clics de cuenta y el ritmo en una sola nota, con el clic de cada pulso.
      const meter = lesson.meter ?? 4;
      let b = meter;
      const events = parsePattern(q.pattern!).flatMap((f, i) => {
        const beat = b;
        b += f.beats;
        return f.rest ? [] : [{ midis: [72], beat, beats: f.beats, velocity: 80, tag: `d:${i}` }];
      });
      demo.play(events, 72, { clicks: { every: 1, perMeasure: meter } });
    } else if (q.mode === 'cadence' || q.mode === 'progression') {
      // Un acorde cada segundo; el último, más largo.
      q.chords!.forEach((c, i) => {
        const last = i === q.chords!.length - 1;
        for (const n of c) demo.tone(n, t + i * 1.1, last ? 1.8 : 1.0, 75);
      });
    } else if (q.mode === 'playback') {
      // Primero el acorde de la tonalidad, para situarse; después la melodía, a 80 por minuto.
      const k = parseKey(q.key!);
      for (const n of midisOf(voiceAll([{ key: k, numeral: k.minor ? 'i' : 'I' }])[0])) demo.tone(n, t, 1.2, 65);
      q.melody!.forEach((n, i) => demo.tone(n, t + 1.8 + i * 0.75, 0.7, 85));
    } else {
      demo.tone(REFERENCE, t, 0.7);
      demo.tone(q.root, t + 0.9, 0.9);
    }
  }

  function respond(value: string, key: number | null = null) {
    if (phase === 'right' || (value && tried.includes(value) && value !== answer)) return;
    chosen = value;
    played = key;
    const correct = value === answer;
    // Cuenta el primer intento; después se puede seguir probando hasta acertar.
    if (misses === 0) onanswer(correct);
    if (settings.sounds) feedbackSound(correct);
    if (correct) {
      phase = 'right';
      setTimeout(() => alive && onnext(), 900);
      return;
    }
    misses++;
    if (value) tried = [...tried, value];
    phase = 'wrong';
  }

  function onNote(e: NoteEvent) {
    if (e.type !== 'on') return;
    if (q.mode === 'playback') {
      if (phase === 'right') return;
      // Tras un fallo, se vuelve a empezar la melodía desde la primera nota.
      if (phase === 'wrong') {
        phase = 'asking';
        echoed = [];
      }
      const want = q.melody![echoed.length];
      if (e.midi === want) {
        echoed = [...echoed, e.midi];
        if (echoed.length === q.melody!.length) respond(answer);
      } else {
        echoed = [];
        respond('', e.midi);
      }
      return;
    }
    if (q.mode !== 'echo') return;
    if (phase !== 'right') respond(String(e.midi), e.midi);
  }

  const options = $derived.by((): { value: string; label: string }[] => {
    if (q.mode === 'quality') return (['major', 'minor'] as const).map((v) => ({ value: v, label: QUALITY_NAMES[v] }));
    if (q.mode === 'interval')
      return lesson.intervals!.map((n) => ({ value: String(n), label: `${INTERVALS[n].short} · ${INTERVALS[n].name}` }));
    if (q.mode === 'function') return lesson.functions!.map((f) => ({ value: f, label: FN_LABEL[f] }));
    if (q.mode === 'cadence') return lesson.cadences!.map((c) => ({ value: c, label: CADENCE_NAMES[c] }));
    if (q.mode === 'progression') return lesson.progressions!.map((p) => ({ value: p, label: progressionLabel(p) }));
    return [];
  });

  const correctLabel = $derived(
    q.mode === 'quality'
      ? `Era un acorde ${QUALITY_NAMES[q.quality!].toLowerCase()}`
      : q.mode === 'interval'
        ? `Era una ${INTERVALS[q.interval!].name.toLowerCase()}: ${noteName(q.root)} → ${noteName(q.root + q.interval!)}`
        : q.mode === 'function'
          ? `Era el ${FN_LABEL[q.fn!].replace(' · ', ', la ')}`
          : q.mode === 'rhythm'
            ? 'Era el ritmo marcado en verde'
            : q.mode === 'cadence'
              ? `Era una cadencia ${CADENCE_NAMES[q.cadence!].split(' ')[0].toLowerCase()}`
              : q.mode === 'progression'
                ? `Era ${progressionLabel(q.progression!)}`
                : q.mode === 'playback'
                  ? `La melodía era ${q.melody!.map((n) => noteName(n)).join(', ')}`
                  : `Era ${noteName(q.root)}`,
  );

  const marks = $derived.by((): Record<number, Mark> => {
    if (q.mode === 'playback') {
      const m: Record<number, Mark> = {};
      for (const n of echoed) m[n] = 'correct';
      if (phase === 'wrong' && played !== null) m[played] = 'wrong';
      return m;
    }
    if (q.mode !== 'echo' || phase === 'asking') return {};
    const m: Record<number, Mark> = {};
    if (phase === 'right') m[q.root] = 'correct';
    else if (revealed) m[q.root] = 'target';
    if (phase === 'wrong' && played !== null) m[played] = 'wrong';
    return m;
  });

  onMount(() => {
    const unsub = input.subscribe(onNote);
    const first = setTimeout(play, 250);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'r' || e.key === 'R') play();
      else if (e.key === 'Enter' && phase === 'wrong') onnext();
      else if (phase !== 'right' && /^[1-9]$/.test(e.key)) {
        const opt = q.mode === 'rhythm' ? q.options![Number(e.key) - 1] : options[Number(e.key) - 1]?.value;
        if (opt) respond(opt);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      alive = false;
      clearTimeout(first);
      unsub();
      window.removeEventListener('keydown', onKey);
      stopScheduled();
      demo.stop();
    };
  });
</script>

<div class="ex-stage">
  <h2 class="ex-title">{prompt}</h2>
  {#if retry}<p class="ex-retry">Repaso de un fallo</p>{/if}
  {#if q.mode === 'echo'}
    <p class="sub">Primero suena el Do central (Do4), como referencia.</p>
  {:else if q.mode === 'playback'}
    <p class="sub">
      Primero suena el acorde de {keyTitle(parseKey(q.key!))}. La melodía tiene {q.melody!.length} notas y empieza en {noteName(q.melody![0])}.
      {#if phase === 'asking' && echoed.length}Llevas {echoed.length}.{/if}
    </p>
  {/if}

  <button class="listen" onclick={play} aria-label="Escuchar otra vez">🔊 <span>Escuchar</span></button>

  {#if q.mode === 'rhythm'}
    <div class="rhythms">
      {#each q.options! as pattern, i (pattern)}
        <button
          class="choice rhythm"
          class:good={(phase === 'right' || revealed) && pattern === answer}
          class:bad={tried.includes(pattern)}
          onclick={() => respond(pattern)}
        >
          <small>{i + 1}</small>
          <Score measures={rhythmLine(pattern)} clef={null} meter={lesson.meter} maxWidth={360} maxVh={30} />
        </button>
      {/each}
    </div>
  {/if}

  {#if options.length}
    <div class="choices">
      {#each options as opt, i (opt.value)}
        <button
          class="choice"
          class:good={(phase === 'right' || revealed) && opt.value === answer}
          class:bad={tried.includes(opt.value)}
          onclick={() => respond(opt.value)}><small>{i + 1}</small> {opt.label}</button
        >
      {/each}
    </div>
  {/if}

  <div class="ex-feedback {phase}" aria-live="polite">
    {#if phase === 'right'}
      ¡Bien!
    {:else if phase === 'wrong' && revealed}
      <strong>{correctLabel}.</strong>
      <span class="ex-next">
        Escúchalo otra vez para comparar y {q.mode === 'echo' || q.mode === 'playback' ? 'tócala' : 'elígela'} para seguir, o pulsa Continuar (o la tecla más aguda del piano) y volverá al final de la lección.
      </span>
    {:else if phase === 'wrong'}
      <strong>{q.mode === 'playback' ? 'Esa nota no era: vuelve a empezar la melodía.' : 'No es esa.'}</strong>
      <span class="ex-next">Escúchalo otra vez (🔊) e inténtalo de nuevo, o pulsa Continuar (o la tecla más aguda del piano) y volverá al final de la lección.</span>
    {/if}
  </div>
</div>

{#if q.mode === 'echo' || q.mode === 'playback'}
  <div class="ex-keyboard">
    <Keyboard range={[48, 84]} {marks} />
  </div>
{/if}

<style>
  .sub {
    margin: -0.5rem 0 0;
    color: var(--muted);
  }
  .listen {
    border: none;
    background: var(--ink);
    color: white;
    border-radius: 50px;
    padding: 0.9rem 1.6rem;
    font-size: 1.3rem;
    cursor: pointer;
    box-shadow: 0 5px 0 #0f1628;
  }
  .listen span {
    font-size: 1rem;
  }
  .listen:active {
    transform: translateY(3px);
    box-shadow: 0 2px 0 #0f1628;
  }
  small {
    opacity: 0.5;
    margin-right: 0.2rem;
  }
  /* Los tres ritmos uno al lado del otro: caben en la pantalla horizontal sin desplazarse. */
  .rhythms {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.6rem;
    width: min(66rem, 100%);
  }
  .choice.rhythm {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.2rem 0.6rem;
  }
  .choice.rhythm :global(.score) {
    flex: 1;
  }
</style>
