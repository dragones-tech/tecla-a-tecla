<script lang="ts">
  // Una pieza de la lección, con la opción de arreglar los compases que fallan, como un profesor:
  // aislar el compás, tocarlo más lento hasta que salga bien tres veces seguidas (separando las manos
  // si hace falta), unirlo con el compás de al lado y volver a la pieza entera.
  // Solo el primer intento de la pieza cuenta para los puntos; la práctica de compases no.
  import type { PieceQuestion } from '../exercise.ts';
  import { barNumber, getPiece, slicePiece } from '../pieces.ts';
  import PiecePlayer from './PiecePlayer.svelte';

  interface Props {
    question: PieceQuestion;
    retry: boolean;
    onanswer: (correct: boolean) => void;
    onnext: () => void;
  }

  let { question: q, retry, onanswer, onnext }: Props = $props();

  // svelte-ignore state_referenced_locally
  const piece = getPiece(q.piece);
  const base = piece.firstMeasure ?? 1;
  const SLOWER = 8;
  const IN_A_ROW = 3;

  type Hand = 'both' | 'right' | 'left';
  interface Fix {
    measure: number;
    stage: 'isolate' | 'join';
    hand: Hand;
    /** Aciertos seguidos. */
    streak: number;
    /** Fallos seguidos (para proponer separar las manos). */
    fails: number;
  }

  let fix = $state<Fix | null>(null);
  /** Cambia en cada intento, para empezar de cero. */
  let attempt = $state(0);
  /** Mensaje al volver a la pieza entera. */
  let note = $state<string | null>(null);
  let answered = false;

  const needed = (f: Fix) => (f.stage === 'join' ? 1 : f.hand === 'both' ? IN_A_ROW : 2);

  /** Compases de práctica: el aislado, o él con su vecino para unirlo. */
  function range(f: Fix): [number, number] {
    if (f.stage === 'isolate') return [f.measure, f.measure];
    return f.measure > 0 ? [f.measure - 1, f.measure] : [f.measure, Math.min(f.measure + 1, piece.measures.length - 1)];
  }

  const fixBpm = $derived(fix && q.bpm ? (fix.stage === 'isolate' ? Math.max(48, q.bpm - SLOWER) : q.bpm) : null);

  const banner = $derived.by(() => {
    if (!fix) return note ?? undefined;
    const [a, b] = range(fix);
    const n = (i: number) => barNumber(piece, i);
    const what = fix.stage === 'isolate' ? `Arreglando el compás ${n(fix.measure)}` : `Ahora únelo: compases ${n(a)}–${n(b)}`;
    const speed = fixBpm ? ` · ${fixBpm} bpm` : '';
    const hand = fix.hand === 'right' ? ' · solo la derecha' : fix.hand === 'left' ? ' · solo la izquierda' : '';
    return `🔧 ${what}${hand}${speed} · ${fix.streak}/${needed(fix)} bien seguidas · no cuenta para los puntos`;
  });

  function first(correct: boolean) {
    // Solo el primer intento de la pieza entera cuenta para la lección.
    if (answered) return;
    answered = true;
    onanswer(correct);
  }

  function startFix(measure: number) {
    note = null;
    fix = { measure, stage: 'isolate', hand: 'both', streak: 0, fails: 0 };
    attempt++;
  }

  function practiceHand(hand: Hand) {
    if (!fix) return;
    fix = { ...fix, stage: 'isolate', hand, streak: 0, fails: 0 };
    attempt++;
  }

  function backToPiece(message: string | null) {
    fix = null;
    note = message;
    attempt++;
  }

  /** Resultado de un intento de práctica. */
  function drillResult(correct: boolean) {
    if (!fix) return;
    if (!correct) {
      fix = { ...fix, streak: 0, fails: fix.fails + 1 };
      return;
    }
    const streak = fix.streak + 1;
    if (streak < needed(fix)) {
      fix = { ...fix, streak, fails: 0 };
      return;
    }
    // Paso conseguido: de una mano a las dos, de aislado a unido, de unido a la pieza.
    if (fix.hand !== 'both') fix = { ...fix, hand: 'both', streak: 0, fails: 0 };
    else if (fix.stage === 'isolate' && piece.measures.length > 1) fix = { ...fix, stage: 'join', streak: 0, fails: 0 };
    else {
      const m = barNumber(piece, fix.measure);
      fix = { ...fix, streak };
      pendingBack = `✓ Compás ${m} arreglado. Ahora la pieza entera, sin parar.`;
    }
  }

  let pendingBack: string | null = null;

  /** Siguiente intento (tras un acierto, automático; tras un fallo, con el botón "Otra vez"). */
  function drillNext() {
    if (pendingBack) {
      const msg = pendingBack;
      pendingBack = null;
      backToPiece(msg);
    } else attempt++;
  }

  const drillPiece = $derived(fix ? slicePiece(piece, ...range(fix), fix.hand) : null);
</script>

{#key attempt}
  {#if fix && drillPiece}
    <PiecePlayer
      piece={drillPiece}
      bpm={fixBpm}
      prepare={false}
      {retry}
      strict
      {banner}
      autoNext
      retryLabel="Otra vez"
      onanswer={drillResult}
      onnext={drillNext}
    />
    <div class="drill-tools">
      {#if piece.left && fix.hand === 'both' && fix.fails >= 2}
        <span>¿Se te cruzan las manos? Practica cada una sola y luego júntalas:</span>
        <button class="secondary" onclick={() => practiceHand('right')}>Solo derecha</button>
        <button class="secondary" onclick={() => practiceHand('left')}>Solo izquierda</button>
      {:else if piece.left && fix.hand === 'both' && fix.stage === 'isolate'}
        <button class="link" onclick={() => practiceHand('right')}>Practicar solo la derecha</button>
        <button class="link" onclick={() => practiceHand('left')}>Practicar solo la izquierda</button>
      {/if}
      <button class="link" onclick={() => backToPiece(null)}>Volver a la pieza</button>
    </div>
  {:else}
    <PiecePlayer
      {piece}
      bpm={q.bpm}
      prepare={q.prepare && attempt === 0}
      memory={q.memory}
      {retry}
      banner={note ?? undefined}
      onfix={startFix}
      onanswer={first}
      {onnext}
    />
  {/if}
{/key}

<style>
  .drill-tools {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1rem;
    align-items: center;
    justify-content: center;
    color: var(--muted);
  }
</style>
