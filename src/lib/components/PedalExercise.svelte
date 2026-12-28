<script lang="ts">
  import { toHeader } from '../portal.ts';
  // Pedal sincopado: se toca cada acorde y, con el acorde sujeto, se levanta el pedal y se vuelve a pisar.
  import { onMount } from 'svelte';
  import { input, type NoteEvent, type PedalEvent } from '../input.svelte.ts';
  import { feedbackSound } from '../audio.ts';
  import { settings } from '../settings.svelte.ts';
  import { isBlack } from '../notes.ts';
  import { toEvents } from '../score.ts';
  import { getPiece } from '../pieces.ts';
  import { pedalStep, startPedal, type PedalState } from '../pedal.ts';
  import type { PedalQuestion } from '../exercise.ts';
  import Score, { type ScoreNote } from './Score.svelte';
  import Keyboard, { type Mark } from './Keyboard.svelte';

  interface Props {
    question: PedalQuestion;
    retry: boolean;
    onanswer: (correct: boolean) => void;
    onnext: () => void;
  }

  let { question: q, retry, onanswer, onnext }: Props = $props();

  // svelte-ignore state_referenced_locally
  const piece = getPiece(q.piece);
  const hands = piece.left ? [piece.measures.flat(), piece.left.flat()] : [piece.measures.flat()];
  const events = toEvents(hands);
  const chords = events.map((e) => e.midis);

  let st: PedalState = $state(startPedal());
  let error: string | null = $state(null);
  let pedalDown = $state(input.sustain);
  let answered = false;
  const held = new Set<number>();

  const done = $derived(st.phase === 'done');

  const INK = '#1f2a44';
  const DONE = '#2e9e5b';

  /** Índice de evento de cada nota de cada mano, para colorear. */
  const eventOf = hands.map((notes, hand) => {
    const map = new Map<number, number>();
    events.forEach((e, i) => e.refs.filter((r) => r.hand === hand).forEach((r) => map.set(r.index, i)));
    return notes.map((_, k) => map.get(k) ?? -1);
  });

  function scoreFor(hand: number): ScoreNote[][] {
    const src = hand === 0 ? piece.measures : piece.left!;
    let k = 0;
    return src.map((m) =>
      m.map((n) => {
        const e = eventOf[hand][k++];
        const color = e < st.index ? DONE : INK;
        return {
          keys: n.vexes.length ? n.vexes : [n.vex],
          duration: n.duration,
          dotted: n.dotted,
          triplet: n.triplet,
          tuplet: n.tuplet,
          ottava: n.ottava,
          fermata: n.fermata,
          staccato: n.staccato,
          accent: n.accent,
          tenuto: n.tenuto,
          sforzando: n.sforzando,
          grace: n.grace,
          rest: n.midi === null,
          above: hand === 0 && n.finger && settings.fingering ? String(n.finger) : undefined,
          below: hand === 1 && n.finger && settings.fingering ? String(n.finger) : undefined,
          color,
          highlight: e === st.index && !done,
        };
      }),
    );
  }
  const upper = $derived.by(() => scoreFor(0));
  const lower = $derived.by(() => (piece.left ? scoreFor(1) : undefined));

  const instruction = $derived.by(() => {
    if (done) return '';
    const first = st.index === 0;
    switch (st.phase) {
      case 'chord':
        return first
          ? 'Toca lo marcado, con el pedal arriba.'
          : st.retry
            ? 'Vuelve a tocar lo marcado.'
            : 'Toca lo siguiente marcado, sin levantar todavía el pedal.';
      case 'up':
        return 'Ahora levanta el pedal… (sin soltar las teclas)';
      case 'down':
        return first ? 'Pisa el pedal, sin soltar las teclas.' : '…y vuelve a pisarlo.';
    }
    return '';
  });

  const keyRange = $derived.by((): [number, number] => {
    const all = chords.flat();
    let lo = Math.min(48, ...all);
    let hi = Math.max(72, ...all);
    if (isBlack(lo)) lo--;
    if (isBlack(hi)) hi++;
    return [lo, hi];
  });

  const marks = $derived.by(() => {
    const out: Record<number, Mark> = {};
    if (!done) for (const m of chords[st.index]) out[m] = st.phase === 'chord' ? 'target' : 'chosen';
    return out;
  });

  function apply(kind: 'note-on' | 'note-off' | 'pedal', midi?: number) {
    if (done) return;
    const r = pedalStep(st, chords, { kind, midi }, held, pedalDown);
    st = r.state;
    if (r.error) {
      error = r.error;
      if (settings.sounds) feedbackSound(false);
    } else if (r.linked) {
      error = null;
    }
    if (st.phase === 'done' && !answered) {
      answered = true;
      if (settings.sounds) feedbackSound(st.mistakes === 0);
      onanswer(st.mistakes === 0);
    }
  }

  function onNote(e: NoteEvent) {
    if (e.type === 'on') held.add(e.midi);
    else held.delete(e.midi);
    apply(e.type === 'on' ? 'note-on' : 'note-off', e.midi);
  }

  function onPedal(e: PedalEvent) {
    pedalDown = e.down;
    apply('pedal');
  }

  onMount(() => {
    const offNote = input.subscribe(onNote);
    const offPedal = input.subscribePedal(onPedal);
    // Sin piano: la barra espaciadora hace de pedal.
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) input.setSustain(true);
      } else if (e.key === 'Enter' && done) onnext();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') input.setSustain(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      offNote();
      offPedal();
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  });
</script>

<div class="ex-stage">
  <h2 class="ex-title">{piece.title}</h2>
  <!-- Botones de acción, en la cabecera de la lección (ver portal.ts). -->
  <div class="header-actions" use:toHeader>
    {#if done}<button class="primary" onclick={onnext} title="También con la tecla más aguda del piano (Do8) o Enter">Continuar</button>{/if}
  </div>
  <p class="sub">
    Pedal sincopado: toca, y después levanta y vuelve a pisar el pedal sin soltar las teclas. La muesca bajo el
    pentagrama marca dónde cambia el pedal. Sin pedal, usa la barra espaciadora.
  </p>
  {#if retry}<p class="ex-retry">Repaso de un fallo</p>{/if}

  <div class="score-box">
    <Score
      measures={upper}
      {lower}
      clef={piece.clef}
      meter={piece.meter}
      time={piece.time}
      keySig={piece.key}
      pedal={true}
      maxWidth={820}
      maxVh={36}
    />
  </div>

  <div class="pedal-state" aria-live="polite">
    <span class="foot" class:down={pedalDown} aria-label={pedalDown ? 'Pedal pisado' : 'Pedal arriba'}>
      <span class="plate"></span>
    </span>
    <span>{pedalDown ? 'Pedal pisado' : 'Pedal arriba'}</span>
  </div>

  <div class="ex-feedback {done ? (st.mistakes ? 'wrong' : 'right') : error ? 'wrong' : ''}" aria-live="polite">
    {#if done}
      <strong>{st.mistakes ? `Terminado, con ${st.mistakes} ${st.mistakes === 1 ? 'fallo' : 'fallos'} de pedal.` : '¡Todo enlazado, sin cortes ni mezclas!'}</strong>
    {:else}
      {#if error}<strong>{error}</strong>{/if}
      <span class="ex-next">{instruction} ({st.index + 1} de {chords.length})</span>
    {/if}
  </div>

  <Keyboard range={keyRange} {marks} />
</div>

<style>
  .sub {
    margin: -0.5rem 0 0;
    color: var(--muted);
    text-align: center;
    max-width: 40rem;
  }
  .pedal-state {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    color: var(--ink-soft, #555);
    font-size: 0.95rem;
  }
  .foot {
    width: 44px;
    height: 26px;
    position: relative;
  }
  .plate {
    position: absolute;
    left: 4px;
    right: 4px;
    top: 4px;
    height: 10px;
    border-radius: 4px;
    background: #b9b2a3;
    transform-origin: 10% 50%;
    transform: rotate(-12deg);
    transition: transform 0.08s;
  }
  .foot.down .plate {
    background: #4a6fb5;
    transform: rotate(0deg) translateY(8px);
  }
</style>
