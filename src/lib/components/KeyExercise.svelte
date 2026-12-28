<script lang="ts">
  // Teoría en el teclado: tonos y semitonos, sostenidos y bemoles, acordes mayores e inversiones.
  // Misma escalera de ayuda que la lectura: 1) qué hiciste mal; 2) la estrategia; 3) la respuesta.
  import { onMount } from 'svelte';
  import type { KeyLesson } from '../course.ts';
  import type { KeyQuestion } from '../exercise.ts';
  import { input, type NoteEvent } from '../input.svelte.ts';
  import { feedbackSound, audio } from '../audio.ts';
  import { demo } from '../demo.svelte.ts';
  import { settings } from '../settings.svelte.ts';
  import { noteName, pitchClass, vexKey, vexSpelled } from '../notes.ts';
  import {
    isSeventh,
    symbolPcs,
    checkIntervalName,
    checkIntervalUp,
    checkKeySig,
    INTERVAL_NUMBER_NAMES,
    intervalHint,
    KEY_SIGS,
    keySigHint,
    keyTitle,
    whiteAbove,
    accidentalHint,
    checkAccidental,
    checkChord,
    checkChord7,
    chordHint7,
    dominantChord,
    voicing7,
    checkStep,
    chordHint,
    INVERSION_NAMES,
    majorChord,
    spelledName,
    spellingPc,
    stepHint,
    stepPrompt,
    voicing,
    checkSymbol,
    degreeChord,
    degreeHint,
    DEGREE_NAMES,
    parseSymbol,
    symbolComplete,
    symbolHint,
    symbolSpellings,
    symbolText,
    symbolTitle,
    symbolVoicing,
    type Diagnosis,
  } from '../harmony.ts';
  import { tonicName } from '../theory.ts';
  import Keyboard, { type Mark } from './Keyboard.svelte';
  import Score, { type ScoreNote } from './Score.svelte';

  interface Props {
    lesson: KeyLesson;
    question: KeyQuestion;
    retry: boolean;
    onanswer: (correct: boolean, ms?: number) => void;
    onnext: () => void;
  }

  let { lesson, question: q, retry, onanswer, onnext }: Props = $props();

  let phase: 'asking' | 'right' | 'wrong' = $state('asking');
  let misses = $state(0);
  let diagnosis: string | null = $state(null);
  /** Teclas del intento actual (en los acordes, se van juntando hasta tres). */
  let chosen: number[] = $state([]);
  /** Teclas del último intento corregido. */
  let last: number[] = $state([]);
  let showLabels = $state(false);
  const shownAt = performance.now();
  let alive = true;

  const chord = $derived(q.mode === 'chord' ? (q.seventh ? dominantChord(q.tonic!) : majorChord(q.tonic!)) : null);
  /** Cifrado o grado: el acorde pedido. */
  const sym = $derived(q.mode === 'symbol' ? parseSymbol(q.symbol!) : q.mode === 'degree' ? degreeChord(q.tonic!, q.degree!) : null);
  /** Se toca un acorde (varias teclas que se van juntando). */
  const isChord = $derived(q.mode === 'chord' || sym !== null);
  // Huecos: tantos como notas puede tener el acorde tocado (con tensiones, sin contar la quinta opcional).
  const slotCount = $derived(sym ? Math.max(symbolPcs(sym).required.length, Math.min(symbolPcs(sym).all.length, 4), chosen.length) : q.seventh ? 4 : 3);

  const isKey = $derived(q.mode === 'keysig' || q.mode === 'relative');
  const title = $derived.by(() => {
    if (q.mode === 'keysig') return '¿De qué tonalidad mayor es esta armadura?';
    if (q.mode === 'relative') return '¿Cuál es su relativa menor?';
    if (q.mode === 'interval') return `Toca una ${INTERVAL_NUMBER_NAMES[q.size!]} por encima de ${noteName(q.start!)}`;
    if (q.mode === 'intervalName') return '¿Qué intervalo es?';
    if (q.mode === 'step') return `Toca ${stepPrompt(q.step!)} de ${noteName(q.start!)}`;
    if (q.mode === 'accidental') return `Toca un ${spelledName(q.spelling!)}`;
    if (q.mode === 'symbol') return `Toca el acorde ${symbolText(sym!)}`;
    if (q.mode === 'degree') return `En ${tonicName(q.tonic!)} mayor, toca el acorde de ${q.degree}`;
    if (q.seventh) return `V7 de ${tonicName(q.tonic!)} mayor: ${chord!.title}, ${INVERSION_NAMES[q.inversion!]}`;
    return q.inversion === 0 ? `Toca el acorde de ${chord!.title}` : `${chord!.title}, ${INVERSION_NAMES[q.inversion!]}`;
  });

  const subtitle = $derived.by(() => {
    if (q.mode === 'keysig') return 'Toca su tónica, en cualquier octava.';
    if (q.mode === 'relative') return 'La menor que comparte esta armadura: toca su tónica, en cualquier octava.';
    if (q.mode === 'interval') return 'Parte de la tecla marcada y cuenta letras hacia la derecha.';
    if (q.mode === 'intervalName')
      return `${q.harmonic ? 'Las dos notas a la vez' : 'Una nota y después la otra'}. Elige el número (o pulsa 2–8).`;
    if (q.mode === 'step') return 'Parte de la tecla marcada.';
    if (q.mode === 'accidental') return 'En cualquier octava.';
    if (q.mode === 'symbol')
      return symbolPcs(sym!).all.length > 4
        ? 'Las notas a la vez, en cualquier inversión; pueden ir abiertas o con las dos manos. La quinta se puede omitir.'
        : isSeventh(sym!)
          ? 'Las notas a la vez, en cualquier inversión y octava. Valen las cuatro o la forma de tres (sin la quinta).'
          : symbolPcs(sym!).all.length === 4
            ? 'Las cuatro notas a la vez, en cualquier inversión y octava.'
            : 'Las tres notas a la vez, en cualquier inversión y octava.';
    if (q.mode === 'degree')
      return `El ${q.degree}: la ${DEGREE_NAMES[q.degree!]}. Las notas a la vez, en cualquier inversión y octava.`;
    const bass = chord!.names[q.inversion!];
    if (q.seventh) return `Las cuatro notas a la vez, en cualquier octava, con ${bass} abajo.`;
    return q.inversion === 0
      ? 'Las tres notas a la vez, en cualquier octava, con la tónica abajo.'
      : `Las tres notas a la vez, en cualquier octava, con ${bass} abajo.`;
  });

  const help = $derived.by(() => {
    if (misses < 2) return null;
    if (isKey) return keySigHint(q.key!, q.mode === 'relative');
    if (q.mode === 'interval' || q.mode === 'intervalName') return intervalHint();
    if (q.mode === 'step') return stepHint(q.step!);
    if (q.mode === 'accidental') return accidentalHint(q.spelling!);
    if (q.mode === 'symbol') return symbolHint(sym!);
    if (q.mode === 'degree') return degreeHint(q.tonic!, q.degree!);
    return q.seventh ? chordHint7(q.tonic!, q.inversion!) : chordHint(q.tonic!, q.inversion!);
  });

  const revealed = $derived(misses >= 2 && settings.revealAnswer);

  /** La respuesta en el teclado, cerca de lo que se tocó. */
  const answerKeys = $derived.by((): number[] => {
    if (q.mode === 'step') return [q.start! + q.step!];
    if (q.mode === 'interval') return [whiteAbove(q.start!, q.size!)];
    if (q.mode === 'intervalName') return [q.low!, whiteAbove(q.low!, q.size!)];
    const ref = last.length ? Math.min(...last) : 60;
    if (isKey) {
      const info = KEY_SIGS[q.key!];
      const pc = spellingPc(q.mode === 'relative' ? info.minor : info.tonic);
      const base = ref - pitchClass(ref) + pc;
      return [[base - 12, base, base + 12].reduce((a, b) => (Math.abs(b - ref) < Math.abs(a - ref) ? b : a))];
    }
    if (q.mode === 'accidental') {
      const base = ref - pitchClass(ref) + spellingPc(q.spelling!);
      return [[base - 12, base, base + 12].reduce((a, b) => (Math.abs(b - ref) < Math.abs(a - ref) ? b : a))];
    }
    if (sym) return symbolVoicing(sym, ref);
    return q.seventh ? voicing7(q.tonic!, q.inversion!, ref) : voicing(q.tonic!, q.inversion!, ref);
  });

  const marks = $derived.by((): Record<number, Mark> => {
    const m: Record<number, Mark> = {};
    if ((q.mode === 'step' || q.mode === 'interval') && phase !== 'right') m[q.start!] = 'start';
    if (q.mode === 'intervalName') {
      if (phase === 'right' || (phase === 'wrong' && revealed)) for (const k of answerKeys) m[k] = 'target';
      return m;
    }
    if (phase === 'wrong' && revealed && !chosen.length) for (const k of answerKeys) m[k] = 'target';
    if (phase === 'right') for (const k of last) m[k] = 'correct';
    else if (phase === 'wrong' && !chosen.length) for (const k of last) m[k] = 'wrong';
    for (const k of chosen) m[k] = 'chosen';
    return m;
  });

  function judge(keys: number[]): Diagnosis {
    if (isKey) return checkKeySig(q.key!, keys[0], q.mode === 'relative');
    if (q.mode === 'interval') return checkIntervalUp(q.start!, q.size!, keys[0]);
    if (q.mode === 'intervalName') return checkIntervalName(q.size!, keys[0]);
    if (q.mode === 'step') return checkStep(q.start!, q.step!, keys[0]);
    if (q.mode === 'accidental') return checkAccidental(q.spelling!, keys[0]);
    if (sym) return checkSymbol(sym, keys);
    return q.seventh ? checkChord7(q.tonic!, q.inversion!, keys) : checkChord(q.tonic!, q.inversion!, keys);
  }

  function attempt(keys: number[]) {
    last = keys;
    chosen = [];
    const d = judge(keys);
    if (phase === 'asking') onanswer(d.ok, performance.now() - shownAt);
    if (settings.sounds) feedbackSound(d.ok);
    if (d.ok) {
      phase = 'right';
      setTimeout(() => alive && onnext(), misses ? 1000 : 700);
      return;
    }
    misses++;
    phase = 'wrong';
    diagnosis = d.message;
  }

  function onNote(e: NoteEvent) {
    if (e.type !== 'on' || phase === 'right' || q.mode === 'intervalName') return;
    if (!isChord) return attempt([e.midi]);
    if (chosen.includes(e.midi)) return;
    chosen = [...chosen, e.midi];
    if (sym ? symbolComplete(sym, chosen) : chosen.length === slotCount) attempt(chosen);
  }

  /** Respuesta con botón (intervalName): el número elegido. */
  let picked: number | null = $state(null);
  function choose(n: number) {
    picked = n;
    attempt([n]);
  }

  /** Lo que se ve en el pentagrama: la armadura sola, o las dos notas del intervalo. */
  const INVISIBLE = 'rgba(0,0,0,0)';
  const shown = $derived.by((): ScoreNote[][] | null => {
    if (isKey) return [[{ keys: [q.clef === 'bass' ? 'd/3' : 'b/4'], duration: 'w', rest: true, color: INVISIBLE }]];
    if (q.mode === 'interval') {
      const start = { keys: [vexKey(q.start!)], duration: 'h' };
      const end =
        phase === 'right'
          ? { keys: [vexKey(whiteAbove(q.start!, q.size!))], duration: 'h', color: '#2e9e5b' }
          : {
              keys: ['b/4'],
              duration: 'h',
              rest: true,
              color: INVISIBLE,
              // Lo que se tocó, en rojo donde iría la segunda nota.
              ghost: phase === 'wrong' && last.length === 1 && Math.abs(last[0] - q.start!) <= 24 ? vexSpelled(last[0]) : undefined,
            };
      return [[start, end]];
    }
    if (q.mode !== 'intervalName') return null;
    const hi = whiteAbove(q.low!, q.size!);
    const color = phase === 'right' ? '#2e9e5b' : undefined;
    return q.harmonic
      ? [[{ keys: [vexKey(q.low!), vexKey(hi)], duration: 'w', color }]]
      : [[{ keys: [vexKey(q.low!)], duration: 'h', color }, { keys: [vexKey(hi)], duration: 'h', color }]];
  });

  /** Escuchar el acorde pedido (solo tras resolverlo o al ver la respuesta). */
  function listen() {
    const { ctx } = audio();
    const t = ctx.currentTime + 0.05;
    for (const k of answerKeys) demo.tone(k, t, 1.2, 80);
  }

  onMount(() => {
    const unsub = input.subscribe(onNote);
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (q.mode === 'intervalName' && n >= 2 && n <= 8 && phase !== 'right') choose(n);
      else if (e.key === 'Enter' && phase === 'wrong') onnext();
      else if (e.key === 'Backspace' && chosen.length) chosen = [];
    };
    window.addEventListener('keydown', onKey);
    return () => {
      alive = false;
      demo.stop();
      unsub();
      window.removeEventListener('keydown', onKey);
    };
  });
</script>

<div class="ex-stage">
  <h2 class="ex-title">{title}</h2>
  {#if retry}<p class="ex-retry">Repaso de un fallo</p>{/if}
  <p class="sub">{subtitle}</p>

  {#if shown}
    <Score
      measures={shown}
      clef={isKey ? q.clef! : 'treble'}
      keySig={isKey ? q.key : undefined}
      maxWidth={isKey ? 300 : 340}
      maxVh={26}
    />
  {/if}

  {#if q.mode === 'intervalName'}
    <div class="numbers" role="group" aria-label="Intervalo">
      {#each [2, 3, 4, 5, 6, 7, 8] as n (n)}
        <button
          class="secondary"
          class:picked={picked === n}
          class:good={phase === 'right' && picked === n}
          disabled={phase === 'right'}
          onclick={() => choose(n)}>{n === 8 ? '8.ª' : `${n}.ª`}</button
        >
      {/each}
    </div>
  {/if}

  {#if isChord}
    <div class="slots" aria-label="Notas elegidas">
      {#each Array(slotCount) as _, i (i)}
        <span class="slot" class:filled={chosen[i] !== undefined}>{chosen[i] !== undefined ? noteName(chosen[i]) : '·'}</span>
      {/each}
      {#if chosen.length}
        <button class="link" onclick={() => (chosen = [])}>Empezar de nuevo</button>
      {/if}
    </div>
  {/if}

  <div class="ex-feedback {phase}" aria-live="polite">
    {#if phase === 'right'}
      {misses ? '¡Eso es!' : '¡Bien!'}
      {#if q.mode === 'chord'}<span class="step">{chord!.names.join(' – ')}</span>{/if}
      {#if sym}<span class="step">{symbolText(sym)} = {symbolTitle(sym)}: {symbolSpellings(sym).map(spelledName).join(' – ')}</span>{/if}
      {#if isKey}<span class="step">{keyTitle(q.key!, q.mode === 'relative')}</span>{/if}
      {#if q.mode === 'intervalName'}<span class="step">{noteName(answerKeys[0])} – {noteName(answerKeys[1])}: una {INTERVAL_NUMBER_NAMES[q.size!]}</span>{/if}
    {:else if phase === 'wrong'}
      <strong>{diagnosis}</strong>
      {#if revealed}
        <span class="step reveal">
          {#if q.mode === 'intervalName'}
            Es una {INTERVAL_NUMBER_NAMES[q.size!]}: {noteName(answerKeys[0])} – {noteName(answerKeys[1])}.
          {:else if isKey}
            Es {keyTitle(q.key!, q.mode === 'relative')}.
          {:else}
            Es {answerKeys.map((k) => noteName(k)).join(' – ')}.
          {/if}
          {#if isChord}<button class="link" onclick={listen}>Escuchar</button>{/if}
        </span>
      {:else if help}
        <span class="step">💡 {help}</span>
      {/if}
      <span class="ex-next">
        {revealed ? (q.mode === 'intervalName' ? 'Elígelo para seguir' : 'Tócalo para seguir') : 'Inténtalo otra vez'}, o pulsa Continuar (o la tecla más aguda del piano) y volverá al final de la lección.
      </span>
    {/if}
  </div>
</div>

<div class="ex-keyboard">
  <div class="ex-tools">
    <label><input type="checkbox" bind:checked={showLabels} /> Mostrar nombres</label>
  </div>
  <Keyboard range={lesson.range} labels={showLabels} {marks} />
</div>

<style>
  .sub {
    margin: 0;
    color: var(--muted);
  }
  .slots {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }
  .slot {
    min-width: 5.5rem;
    padding: 0.6rem 0.8rem;
    border-radius: 12px;
    border: 2px dashed var(--line);
    text-align: center;
    font-weight: 700;
    color: var(--muted);
  }
  .slot.filled {
    border-style: solid;
    border-color: #4a6fb5;
    color: var(--ink);
    background: white;
  }
  .step {
    color: var(--ink);
    font-weight: 600;
  }
  .step.reveal {
    color: var(--bad);
  }
  .numbers {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.6rem;
  }
  .numbers button {
    min-width: 4.5rem;
    font-size: 1.2rem;
  }
  .numbers button.picked {
    border-color: #4a6fb5;
  }
  .numbers button.good {
    border-color: var(--good);
    color: var(--good);
  }
</style>
