<script lang="ts">
  // Un combo de dedos (técnica): 1) suena en el piano y se copia a tu ritmo, con el teclado de guía, hasta que sale
  // bien; 2) con metrónomo, repetición tras repetición: tres limpias seguidas y sube el tempo (como un profesor:
  // «tres veces bien y subimos»); 3) el informe: tempo alcanzado, regularidad, fuerza de cada dedo, legato.
  import { onMount } from 'svelte';
  import { input, type NoteEvent } from '../input.svelte.ts';
  import { feedbackSound } from '../audio.ts';
  import { demo } from '../demo.svelte.ts';
  import type { DemoEvent } from '../demoEvents.ts';
  import { startClickTrack, type ClickTrack } from '../metronome.ts';
  import { settings } from '../settings.svelte.ts';
  import { toHeader } from '../portal.ts';
  import { isBlack, vexKey } from '../notes.ts';
  import { windows } from '../rhythm.ts';
  import {
    BPM_STEP,
    LEVEL_UP,
    analyzeTake,
    comboBeats,
    isClean,
    matchTake,
    stepStarts,
    techniqueTip,
    type Combo,
    type NoteHit,
    type TakeAnalysis,
    type TakeEvent,
  } from '../technique.ts';
  import type { LessonResult } from '../progress.ts';
  import Score, { type ScoreNote } from './Score.svelte';
  import Keyboard, { type Mark } from './Keyboard.svelte';

  interface Props {
    combo: Combo;
    /** Ya dominado (por ejemplo, en el gimnasio): se salta la parte de copiar y se comprueba con metrónomo. */
    mastered?: boolean;
    /** En una lección: una sola repetición limpia con metrónomo basta (y avisa con onanswer). */
    check?: boolean;
    onresult?: (r: LessonResult) => void;
    onanswer?: (correct: boolean) => void;
    onnext?: () => void;
  }

  let { combo, mastered = false, check = false, onresult, onanswer, onnext }: Props = $props();

  // La pregunta no cambia mientras existe el componente (se recrea con cada combo).
  // svelte-ignore state_referenced_locally
  const LEARN_REPS = check ? 1 : 3;
  // svelte-ignore state_referenced_locally
  let phase: 'learn' | 'ready' | 'counting' | 'playing' | 'done' = $state(mastered ? 'ready' : 'learn');
  // svelte-ignore state_referenced_locally
  let bpm = $state(Math.max(combo.bpm[0], Math.min(combo.bpm[1], settings.gymBest[`combo:${combo.id}`] ? settings.gymBest[`combo:${combo.id}`] - BPM_STEP : combo.bpm[0])));
  let step = $state(0);
  let held: number[] = $state([]);
  let wrongKey: number | null = $state(null);
  let repWrong = 0;
  let learnClean = $state(0);
  let streak = $state(0);
  let best = $state(0);
  let reps = 0;
  let cleanReps = 0;
  let last = $state<{ a: TakeAnalysis; clean: boolean; onTime?: string } | null>(null);
  let levelUp = $state(false);
  let hits: (NoteHit | undefined)[][] = [];
  let lastHit = new Map<number, NoteHit>();
  let events: TakeEvent[] = [];
  /** Cuándo se tocó la primera nota que arrancó la cuenta (las otras de ese acorde no cuentan como tocadas). */
  let triggerAt = -Infinity;
  /** Margen para el resto del acorde de arranque (las notas de un acorde no llegan a la vez del todo). */
  const TRIGGER_CHORD_MS = 250;
  let track: ClickTrack | null = null;
  let beat: number | null = $state(null);
  let timer = 0;
  let answered = false;

  // La pregunta no cambia mientras existe el componente (se recrea con cada combo).
  // svelte-ignore state_referenced_locally
  const starts = stepStarts(combo);
  // La pregunta no cambia mientras existe el componente (se recrea con cada combo).
  // svelte-ignore state_referenced_locally
  const total = comboBeats(combo);
  // svelte-ignore state_referenced_locally
  const meter = combo.meter;
  // La pregunta no cambia mientras existe el componente (se recrea con cada combo).
  // svelte-ignore state_referenced_locally
  const all = combo.steps.flatMap((s) => s.notes.map((n) => n.midi));
  const range = ((): [number, number] => {
    let lo = Math.min(...all) - 5;
    let hi = Math.max(...all) + 5;
    if (isBlack(lo)) lo--;
    if (isBlack(hi)) hi++;
    return [lo, hi];
  })();

  /** Lo que suena en «Escuchar» (las notas sostenidas, hasta su final). */
  // La pregunta no cambia mientras existe el componente (se recrea con cada combo).
  // svelte-ignore state_referenced_locally
  const demoList: DemoEvent[] = combo.steps.flatMap((s, i) =>
    s.notes.map((n) => {
      const hold = combo.holds?.find((h) => h.from === i && h.midi === n.midi && h.hand === n.hand);
      const end = hold ? (hold.to < starts.length ? starts[hold.to] : total) : starts[i] + s.beats;
      return { midis: [n.midi], beat: starts[i], beats: end - starts[i], velocity: 70, tag: `${n.hand}:${i}` };
    }),
  );
  /** La parte del maestro, si la hay: suena con lo del alumno (un poco más suave, como acompañamiento). */
  // svelte-ignore state_referenced_locally
  const teacherList: DemoEvent[] = (combo.teacher ?? []).map((t, i) => ({ midis: t.midis, beat: t.beat, beats: t.beats, velocity: 56, tag: `t:${i}` }));
  function listen(at = 66) {
    demo.play([...demoList, ...teacherList].sort((a, b) => a.beat - b.beat), at);
  }

  // --- La partitura del combo: cada mano en su pentagrama, con el número de dedo ---
  const DUR: Record<number, { duration: string; dotted?: boolean }> = {
    0.25: { duration: '16' },
    0.5: { duration: '8' },
    1: { duration: 'q' },
    1.5: { duration: 'q', dotted: true },
    2: { duration: 'h' },
    3: { duration: 'h', dotted: true },
    4: { duration: 'w' },
  };
  function staff(hand: 0 | 1): ScoreNote[][] {
    const out: ScoreNote[][] = [[]];
    let filled = 0;
    combo.steps.forEach((s, i) => {
      if (filled >= meter - 1e-9) {
        out.push([]);
        filled = 0;
      }
      const mine = s.notes.filter((n) => n.hand === hand);
      const d = DUR[s.beats] ?? DUR[1];
      const current = (phase === 'learn' && i === step) || demo.tags.has(`${hand}:${i}`);
      out[out.length - 1].push({
        keys: mine.length ? mine.map((n) => vexKey(n.midi)) : [hand === 0 ? 'b/4' : 'd/3'],
        duration: d.duration,
        dotted: d.dotted,
        rest: !mine.length,
        above: hand === 0 && mine.length ? mine.map((n) => n.finger).join(' ') : undefined,
        below: hand === 1 && mine.length ? mine.map((n) => n.finger).join(' ') : undefined,
        highlight: current,
        color: phase === 'learn' && i < step ? '#2e9e5b' : undefined,
      });
      filled += s.beats;
    });
    return out;
  }
  const upper = $derived.by(() => (combo.hands === 'left' ? staff(1) : staff(0)));
  const lower = $derived.by(() => (combo.hands === 'both' ? staff(1) : undefined));
  /** Como en Beyer: si la izquierda no baja del Sol3, en clave de Sol (sin líneas adicionales). */
  // svelte-ignore state_referenced_locally
  const lowerTreble = combo.steps.every((s) => s.notes.every((n) => n.hand === 0 || n.midi >= 55));

  const marks = $derived.by((): Record<number, Mark> => {
    const m: Record<number, Mark> = {};
    if (phase === 'learn' && step < combo.steps.length) for (const n of combo.steps[step].notes) if (!held.includes(n.midi)) m[n.midi] = 'target';
    if (wrongKey !== null) m[wrongKey] = 'wrong';
    return m;
  });

  // --- 1) A tu ritmo: paso a paso ---
  function resetRep() {
    step = 0;
    held = [];
    repWrong = 0;
    hits = combo.steps.map((s) => s.notes.map(() => undefined));
    lastHit = new Map();
  }
  resetRep();

  function learnNote(e: NoteEvent) {
    const s = combo.steps[step];
    const k = s.notes.findIndex((n) => n.midi === e.midi);
    if (k < 0 || held.includes(e.midi)) {
      wrongKey = e.midi;
      repWrong++;
      if (settings.sounds) feedbackSound(false);
      return;
    }
    wrongKey = null;
    const h: NoteHit = { on: e.time, velocity: e.velocity };
    hits[step][k] = h;
    lastHit.set(e.midi, h);
    held = [...held, e.midi];
    if (held.length < s.notes.length) return;
    held = [];
    step++;
    if (step < combo.steps.length) return;
    // Fin de una repetición: lo que se puede medir sin metrónomo (fuerza, legato, notas sostenidas).
    window.setTimeout(() => {
      // A tu ritmo no se juzga la regularidad (no hay pulso): solo fuerza, legato, acordes y notas sostenidas.
      const a = { ...analyzeTake(combo, hits), evenness: 1 };
      const clean = repWrong === 0 && a.holdsBroken === 0;
      last = { a, clean };
      learnClean = clean ? learnClean + 1 : 0;
      if (learnClean >= LEARN_REPS) phase = 'ready';
      resetRep();
    }, 250);
  }

  // --- 2) Con metrónomo: repeticiones, y subir de nivel ---
  function startRep() {
    if (phase !== 'ready') return;
    demo.stop();
    levelUp = false;
    events = [];
    phase = 'counting';
    track = startClickTrack({
      bpm,
      beatsPerMeasure: meter,
      countIn: meter,
      beats: total,
      onBeat: (b) => {
        beat = b;
        if (b >= 0) phase = 'playing';
      },
    });
    // El maestro toca a la vez, desde el primer pulso (y no se calla cuando tocas: es tu acompañamiento).
    if (teacherList.length) demo.play(teacherList, bpm, { startAt: track.startPerf, keep: true });
    timer = window.setTimeout(endRep, track.endPerf - performance.now() + windows(track.beatMs).match);
  }

  function endRep() {
    if (!track) return;
    const m = matchTake(combo, events, track.startPerf, track.beatMs);
    const a = analyzeTake(combo, m.hits);
    const clean = isClean(m, a);
    reps++;
    if (clean) cleanReps++;
    last = { a, clean, onTime: `${m.onTime}/${m.total} a tiempo${m.extra ? `, ${m.extra} de más` : ''}` };
    beat = null;
    if (settings.sounds) feedbackSound(clean);
    if (clean) {
      best = Math.max(best, bpm);
      streak++;
    } else streak = 0;
    if (check) {
      // En una lección: basta una limpia; si no, se vuelve a intentar.
      if (clean) return finish();
      phase = 'ready';
      return;
    }
    if (streak >= LEVEL_UP && bpm < combo.bpm[1]) {
      bpm = Math.min(combo.bpm[1], bpm + BPM_STEP);
      streak = 0;
      levelUp = true;
    }
    phase = 'ready';
    // La siguiente repetición arranca sola, como en un juego (se para con «Terminar»).
    timer = window.setTimeout(startRep, 1400);
  }

  function finish() {
    clearTimeout(timer);
    track?.stop();
    demo.stop();
    phase = 'done';
    if (best) settings.record(`combo:${combo.id}`, best);
    if (!answered) {
      answered = true;
      onanswer?.(cleanReps > 0);
      if (reps)
        onresult?.({
          lessonId: `gym:combo:${combo.id}`,
          total: reps,
          firstTryCorrect: cleanReps,
          answers: [{ masteryKey: `combo:${combo.id}`, correct: cleanReps > 0, ms: 0 }],
        });
    }
  }

  function onNote(e: NoteEvent) {
    if (e.type === 'off') {
      const h = lastHit.get(e.midi);
      if (h && h.off === undefined) h.off = e.time;
      const ev = [...events].reverse().find((x) => x.midi === e.midi && x.off === undefined);
      if (ev) ev.off = e.time - settings.latencyMs;
      held = held.filter((m) => m !== e.midi || phase === 'learn');
      return;
    }
    if (phase === 'learn') return learnNote(e);
    // Con metrónomo, la primera nota del combo arranca la cuenta (sin ir a la tableta).
    if (phase === 'ready') {
      if (combo.steps[0].notes.some((n) => n.midi === e.midi)) {
        clearTimeout(timer);
        triggerAt = e.time;
        startRep();
      }
      return;
    }
    // El resto del acorde de arranque (las dos manos, o un acorde): coloca las manos, no es parte de la vuelta.
    if (phase === 'counting' && e.time - triggerAt < TRIGGER_CHORD_MS && combo.steps[0].notes.some((n) => n.midi === e.midi)) return;
    if (phase === 'counting' || phase === 'playing') events.push({ midi: e.midi, on: e.time - settings.latencyMs, velocity: e.velocity });
  }

  const tip = $derived(last ? techniqueTip(last.a, combo.hands) : null);
  const metrics = $derived.by(() => {
    if (!last) return '';
    const a = last.a;
    const out: string[] = [];
    if (last.onTime) out.push(`Regularidad ${Math.round(a.evenness * 100)} %`);
    if (a.legato) out.push(`Legato ${a.legato.ok}/${a.legato.ok + a.legato.cut + a.legato.blurred}`);
    if (a.sync !== null) out.push(`Manos ${Math.round(a.sync)} ms`);
    if (a.spread !== null) out.push(`Acordes ${Math.round(a.spread)} ms`);
    return out.join(' · ');
  });
  const maxForce = $derived(last ? Math.max(1, ...last.a.force.map((f) => f.avg)) : 1);

  onMount(() => {
    const unsub = input.subscribe(onNote);
    // Primero se escucha (en el piano): luego se copia.
    const auto = phase === 'learn' ? window.setTimeout(() => listen(), 500) : undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat) return;
      e.preventDefault();
      // Enter (o Do8 en el piano): saltar a metrónomo, o terminar, o seguir.
      if (phase === 'learn') phase = 'ready';
      else if (phase === 'done') onnext?.();
      else if (!check) finish();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      unsub();
      window.removeEventListener('keydown', onKey);
      clearTimeout(timer);
      clearTimeout(auto);
      track?.stop();
      demo.stop();
    };
  });
</script>

<div class="ex-stage">
  <div class="header-actions" use:toHeader>
    {#if phase !== 'done'}<button class="secondary" onclick={() => (demo.playing ? demo.stop() : listen())}>{demo.playing ? '■ Parar' : '▶ Escuchar'}</button>{/if}
    {#if phase === 'learn'}<button class="secondary" onclick={() => (phase = 'ready')} title="También con la tecla más aguda del piano (Do8) o Enter">Al metrónomo</button>{/if}
    {#if phase === 'ready'}<button class="primary" onclick={startRep}>Empezar</button>{/if}
    {#if phase !== 'learn' && phase !== 'done' && !check}<button class="primary" onclick={finish} title="También con Do8 o Enter">Terminar</button>{/if}
    {#if phase === 'done' && onnext}<button class="primary" onclick={onnext}>Continuar</button>{/if}
  </div>
  <h2 class="ex-title">{combo.title}</h2>
  <p class="sub">
    {#if phase === 'learn'}
      Escucha y cópialo a tu ritmo, con los dedos que indica cada nota. Cuando salga bien {LEARN_REPS} {LEARN_REPS === 1 ? 'vez' : 'veces seguidas'}, pasas al metrónomo.
    {:else if phase === 'done'}
      {best ? `Llegaste a ${best} bpm sin fallos.` : 'Sigue practicándolo: primero lento y parejo.'}
    {:else}
      Nivel {Math.round((bpm - combo.bpm[0]) / BPM_STEP) + 1} · {bpm} bpm · racha {'●'.repeat(streak)}{'○'.repeat(Math.max(0, LEVEL_UP - streak))}
    {/if}
  </p>
  {#if combo.hint}<p class="hint">{combo.hint}</p>{/if}
  {#if mastered && check && phase !== 'done'}<p class="hint">Este ya lo tienes: una vez limpio con metrónomo y seguimos.</p>{/if}

  <div class="score-box">
    <Score measures={upper} {lower} lowClefs={lowerTreble ? lower?.map(() => 'treble' as const) : undefined} clef={Math.max(...all) < 60 ? 'bass' : 'treble'} {meter} maxWidth={900} maxVh={40} />
  </div>

  {#if phase === 'counting' || phase === 'playing'}
    <div class="beats" aria-hidden="true">
      {#each Array(meter) as _, i (i)}
        <span class:active={beat !== null && ((beat % meter) + meter) % meter === i} class:count={beat !== null && beat < 0}>{i + 1}</span>
      {/each}
    </div>
  {/if}

  <div class="ex-feedback {last ? (last.clean ? 'right' : 'wrong') : ''}" aria-live="polite">
    {#if levelUp}<strong>¡Subes de nivel! Ahora a {bpm} bpm.</strong>{/if}
    {#if phase === 'learn' && wrongKey !== null}
      <strong>Esa no: mira la tecla marcada y el número de dedo.</strong>
    {:else if phase === 'learn'}
      <span class="ex-next">Bien seguidas: {learnClean}/{LEARN_REPS} · los números naranjas son los dedos</span>
    {:else if phase === 'ready' && (!last || check)}
      <span class="ex-next">Con metrónomo: toca la primera nota (o «Empezar») y suena un compás de cuenta, {Array.from({ length: meter }, (_, i) => i + 1).join(' ')}. Después, la primera nota otra vez, en el 1. Los números naranjas son los dedos, no los tiempos.</span>
    {:else if phase === 'counting'}
      <span class="big">Prepárate: entras en el 1</span>
    {/if}
    {#if last && phase !== 'counting' && phase !== 'playing'}
      <strong>{last.clean ? '✓ Limpia' : '✗ Todavía no'}{last.onTime ? ` · ${last.onTime}` : ''}</strong>
      <span>{metrics}</span>
      {#if last.a.force.length}
        <div class="force" title="Fuerza media de cada dedo">
          {#each [0, 1] as h (h)}
            {@const mine = last.a.force.filter((f) => f.hand === h)}
            {#if mine.length}
              <div class="hand">
                <div class="bars">
                  {#each mine as f (f.finger)}
                    <div class="bar" class:weak={last.a.weakest?.hand === f.hand && last.a.weakest?.finger === f.finger}>
                      <i style:height="{(f.avg / maxForce) * 100}%"></i>
                      <small>{f.finger}</small>
                    </div>
                  {/each}
                </div>
                {#if combo.hands === 'both'}<small class="who">{h === 0 ? 'Derecha' : 'Izquierda'}</small>{/if}
              </div>
            {/if}
          {/each}
        </div>
      {/if}
      {#if tip}<span>{tip}</span>{/if}
    {/if}
  </div>
</div>

<div class="ex-keyboard">
  <Keyboard {range} {marks} />
</div>

<style>
  .sub,
  .hint {
    margin: -0.5rem 0 0;
    color: var(--muted);
    text-align: center;
    max-width: 44rem;
  }
  .hint {
    font-weight: 600;
    color: var(--ink, #1f2a44);
  }
  .force {
    align-self: center;
    display: flex;
    gap: 1.6rem;
    margin: 0.3rem 0;
  }
  .hand {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .bars {
    display: flex;
    gap: 0.4rem;
    align-items: flex-end;
    height: 4.2rem;
  }
  .who {
    font-size: 0.75rem;
  }
  .bar {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    height: 100%;
    width: 1.6rem;
  }
  .bar i {
    display: block;
    width: 100%;
    background: var(--good, #2e9e5b);
    border-radius: 4px 4px 0 0;
  }
  .bar.weak i {
    background: #d9902b;
  }
  .bar small {
    font-size: 0.75rem;
    white-space: nowrap;
  }
</style>
