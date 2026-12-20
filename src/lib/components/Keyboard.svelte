<script module lang="ts">
  /** target: la respuesta; start: punto de partida; chosen: elegida, aún sin corregir. */
  export type Mark = 'target' | 'correct' | 'wrong' | 'start' | 'chosen';
</script>

<script lang="ts">
  import { input } from '../input.svelte.ts';
  import { demo } from '../demo.svelte.ts';
  import { getNaming, isBlack, noteName, pcName, pitchClass, MIDDLE_C, type Naming } from '../notes.ts';

  interface Props {
    range?: [number, number];
    /** Mostrar el nombre de todas las teclas blancas (si no, solo los Do). */
    labels?: boolean;
    marks?: Record<number, Mark>;
    /** Nomenclatura propia (si no, la de los ajustes). */
    naming?: Naming;
    /** Dedo con que se toca cada tecla (mientras suena el ejemplo). */
    fingers?: Record<number, number>;
  }

  let { range = [21, 108], labels = false, marks = {}, naming: forced, fingers = {} }: Props = $props();

  const keys = $derived.by(() => {
    const [low, high] = range;
    const whites: number[] = [];
    const blacks: { midi: number; left: number }[] = [];
    for (let m = low; m <= high; m++) {
      if (isBlack(m)) blacks.push({ midi: m, left: whites.length });
      else whites.push(m);
    }
    return { whites, blacks };
  });

  const whiteW = $derived(100 / keys.whites.length);

  /** Líneas de texto de la tecla: con "ambas", el solfeo encima y la letra debajo. */
  function label(m: number): string[] {
    if (!labels && pitchClass(m) !== 0) return [];
    const one = (n: Naming) => (pitchClass(m) === 0 ? noteName(m, n) : pcName(m, n));
    const naming = forced ?? getNaming();
    return naming === 'both' ? [one('solfege'), one('letters')] : [one(naming)];
  }

  function down(e: PointerEvent, m: number) {
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
    input.noteOn(m, 'screen');
  }
  function up(m: number) {
    if (input.held.has(m)) input.noteOff(m, 'screen');
  }
</script>

<div class="keyboard" role="group" aria-label="Teclado de piano">
  {#each keys.whites as m (m)}
    <button
      class="white {marks[m] ?? ''}"
      class:held={input.held.has(m)}
      class:demo={demo.keys.has(m)}
      class:middle={m === MIDDLE_C}
      style:width="{whiteW}%"
      aria-label={noteName(m)}
      onpointerdown={(e) => down(e, m)}
      onpointerup={() => up(m)}
      onpointerleave={() => up(m)}
    >
      {#if fingers[m]}<b class="finger">{fingers[m]}</b>{/if}
      {#each label(m) as line, i (i)}<span class:small={keys.whites.length > 30} class:alt={i === 1}>{line}</span>{/each}
    </button>
  {/each}
  {#each keys.blacks as b (b.midi)}
    <button
      class="black {marks[b.midi] ?? ''}"
      class:held={input.held.has(b.midi)}
      class:demo={demo.keys.has(b.midi)}
      style:left="{b.left * whiteW - whiteW * 0.3}%"
      style:width="{whiteW * 0.6}%"
      aria-label={noteName(b.midi)}
      onpointerdown={(e) => down(e, b.midi)}
      onpointerup={() => up(b.midi)}
      onpointerleave={() => up(b.midi)}
    >{#if fingers[b.midi]}<b class="finger">{fingers[b.midi]}</b>{/if}</button>
  {/each}
</div>

<style>
  .keyboard {
    position: relative;
    display: flex;
    height: var(--kb-height, 150px);
    width: 100%;
    user-select: none;
    touch-action: none;
    background: #111;
    padding: 4px 2px 2px;
    border-radius: 6px;
    box-sizing: border-box;
  }
  button {
    border: none;
    padding: 0;
    cursor: pointer;
    font: inherit;
    transition: background 80ms;
  }
  .white {
    position: relative;
    height: 100%;
    background: linear-gradient(#fdfdfb, #ecebe6);
    border-right: 1px solid #bbb;
    border-radius: 0 0 4px 4px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    padding-bottom: 6px;
    line-height: 1.15;
    color: #667;
    font-size: 0.75rem;
  }
  .white span.small {
    font-size: 0.55rem;
  }
  .white span.alt {
    color: var(--accent-dark);
    font-weight: 600;
  }
  /* El dedo, en un círculo: en las blancas, justo debajo de las negras; en las negras, abajo. */
  .finger {
    position: absolute;
    top: 64%;
    left: 50%;
    transform: translateX(-50%);
    width: 1.5rem;
    height: 1.5rem;
    border-radius: 50%;
    background: var(--ink);
    color: white;
    font-size: 0.9rem;
    line-height: 1.5rem;
    text-align: center;
  }
  .black .finger {
    top: auto;
    bottom: 8px;
  }
  .white.middle {
    box-shadow: inset 0 -4px 0 var(--accent);
  }
  .black {
    position: absolute;
    top: 4px;
    height: 62%;
    background: linear-gradient(#333, #111);
    border-radius: 0 0 3px 3px;
    z-index: 2;
  }
  .white.held {
    background: #cfe0ff;
  }
  .black.held {
    background: #4a6fb5;
  }
  .start {
    background: var(--accent) !important;
  }
  .black.start {
    background: var(--accent-dark) !important;
  }
  .white.chosen {
    background: #cfe0ff !important;
  }
  .black.chosen {
    background: #4a6fb5 !important;
  }
  /* La tecla que hay que tocar ahora: el mismo verde fosforito que la nota en la partitura. */
  .white.target {
    background: #c6ff3d !important;
  }
  .black.target {
    background: #8fd400 !important;
  }
  .correct {
    background: var(--good) !important;
    color: white;
  }
  .wrong {
    background: var(--bad) !important;
    color: white;
  }
  /* Lo que suena en un ejemplo («Escuchar»): verde fosforito, como en la partitura. */
  .white.demo {
    background: #c6ff3d !important;
    transition: none;
  }
  .black.demo {
    background: #8fd400 !important;
    transition: none;
  }
</style>
