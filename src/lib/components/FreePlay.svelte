<script lang="ts">
  // Tocar libre: lo que tocas se escribe en el pentagrama doble, nota a nota (y los acordes juntos), en orden y sin
  // ritmo. Para ver cómo se escribe lo que suena: desde el Do central hacia arriba, en clave de Sol; por debajo, en
  // clave de Fa (como en el piano a dos manos). No se evalúa nada.
  import { onMount } from 'svelte';
  import { input, type NoteEvent } from '../input.svelte.ts';
  import { settings } from '../settings.svelte.ts';
  import { toHeader } from '../portal.ts';
  import { MIDDLE_C, isBlack, vexName, vexSpelled } from '../notes.ts';
  import Score, { type ScoreNote } from './Score.svelte';
  import Keyboard from './Keyboard.svelte';
  import GymShell from './GymShell.svelte';

  interface Props {
    onexit: () => void;
  }
  let { onexit }: Props = $props();

  /** Notas que llegan casi a la vez forman un acorde (las de un acorde no bajan exactamente juntas). */
  const CHORD_MS = 80;
  /** Momentos por grupo (sin compás: solo para repartir las notas en líneas). */
  const PER_GROUP = 8;
  /** Momentos que se ven: los más recientes. */
  const SHOWN = PER_GROUP * 2;

  let played: number[][] = $state([]);
  let lastAt = -Infinity;
  let flats = $state(false);
  let names = $state(true);

  function onNote(e: NoteEvent) {
    if (e.type !== 'on') return;
    const last = played.at(-1);
    if (last && e.time - lastAt < CHORD_MS && !last.includes(e.midi)) {
      played[played.length - 1] = [...last, e.midi].sort((a, b) => a - b);
      return;
    }
    lastAt = e.time;
    played = [...played.slice(-(SHOWN * 4 - 1)), [e.midi]];
  }

  /** Líneas enteras, como una hoja: las notas no se mueven al tocar; al llenarse la última, sube. */
  const shown = $derived(played.slice(Math.max(0, Math.floor((played.length - 1) / PER_GROUP) * PER_GROUP - (SHOWN - PER_GROUP))));

  /** Un momento en un pentagrama: las notas de esa mano, o un silencio invisible si no hay. */
  function part(midis: number[], last: boolean): ScoreNote {
    if (!midis.length) return { keys: ['b/4'], duration: 'q', rest: true, hidden: true };
    return {
      keys: midis.map((m) => vexSpelled(m, flats)),
      duration: 'q',
      highlight: last,
      below: names ? midis.map((m) => vexName(vexSpelled(m, flats))).join(' ') : undefined,
    };
  }
  const groups = $derived.by(() => {
    const out: { upper: ScoreNote[]; lower: ScoreNote[] }[] = [];
    shown.forEach((midis, i) => {
      if (i % PER_GROUP === 0) out.push({ upper: [], lower: [] });
      const g = out[out.length - 1];
      const last = i === shown.length - 1;
      g.upper.push(part(midis.filter((m) => m >= MIDDLE_C), last));
      g.lower.push(part(midis.filter((m) => m < MIDDLE_C), last));
    });
    return out;
  });

  /** El teclado: del Do2 al Do7, o más si tocas fuera. */
  const range = $derived.by((): [number, number] => {
    const all = played.flat();
    let lo = Math.min(36, ...all);
    let hi = Math.max(96, ...all);
    if (isBlack(lo)) lo--;
    if (isBlack(hi)) hi++;
    return [lo, hi];
  });

  onMount(() => input.subscribe(onNote));
</script>

<GymShell title="Tocar libre" {onexit}>
  <div class="ex-stage">
    <div class="header-actions" use:toHeader>
      <button class="secondary" onclick={() => (names = !names)} aria-pressed={names}>{names ? 'Ocultar nombres' : 'Ver nombres'}</button>
      <button class="secondary" onclick={() => (flats = !flats)} title="Cómo se escriben las teclas negras">{flats ? '♭ bemoles' : '♯ sostenidos'}</button>
      <button class="secondary" onclick={() => (played = [])} disabled={!played.length}>Borrar</button>
    </div>
    <h2 class="ex-title">Tocar libre</h2>
    <p class="sub">
      Toca lo que quieras: cada nota se escribe en el pentagrama (los acordes, juntos). Del Do central hacia arriba, en
      clave de Sol; por debajo, en clave de Fa. Sin ritmo: solo qué notas son.
    </p>
    <div class="score-box">
      {#if groups.length}
        <Score
          measures={groups.map((g) => g.upper)}
          lower={groups.map((g) => g.lower)}
          clef="treble"
          continued={groups.map((_, i) => i > 0)}
          numbers={groups.map(() => 0)}
          perLine={1}
          maxWidth={900}
          maxVh={52}
        />
      {:else}
        <p class="empty">Toca cualquier tecla del piano.</p>
      {/if}
    </div>
  </div>
  {#if !settings.hideKeyboard}
    <div class="ex-keyboard">
      <Keyboard {range} />
    </div>
  {/if}
</GymShell>

<style>
  .sub {
    max-width: 40rem;
    text-align: center;
    color: var(--muted);
    margin: 0;
  }
  .score-box {
    width: min(100%, 900px);
    min-height: 14rem;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .empty {
    color: var(--muted);
    font-size: 1.2rem;
  }
</style>
