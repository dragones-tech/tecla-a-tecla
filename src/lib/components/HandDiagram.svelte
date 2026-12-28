<script lang="ts">
  // Las dos manos vistas desde arriba, con el número de cada dedo (1 = pulgar). Se resalta el dedo que toca.
  import { HIGHLIGHT } from '../colors.ts';

  interface Props {
    /** Mano (0 = derecha, 1 = izquierda) y dedo resaltados. */
    hand?: 0 | 1;
    finger?: number;
    /** Qué manos se dibujan. */
    show?: 'right' | 'left' | 'both';
    wrong?: boolean;
  }

  let { hand, finger, show = 'both', wrong = false }: Props = $props();
  // Altura de cada dedo (el corazón, el más largo) y su posición, de izquierda a derecha en la mano derecha.
  const LEN = [34, 52, 58, 52, 40];
  const X = [8, 34, 58, 82, 104];
  const hands = $derived(show === 'both' ? ([1, 0] as const) : show === 'left' ? ([1] as const) : ([0] as const));
</script>

<svg viewBox="0 0 {hands.length * 150} 162" class="hands" aria-label={finger ? `Mano ${hand === 0 ? 'derecha' : 'izquierda'}, dedo ${finger}` : 'Manos'}>
  {#each hands as h, i (h)}
    <g transform="translate({i * 150 + 15} 10)">
      <rect x="0" y="70" width="120" height="60" rx="26" fill="#efe6d6" stroke="#1f2a44" stroke-width="2" />
      {#each [1, 2, 3, 4, 5] as f (f)}
        <!-- En la izquierda, el pulgar queda a la derecha (de cara al teclado). -->
        {@const k = h === 0 ? f - 1 : 5 - f}
        {@const on = hand === h && finger === f}
        {@const x = h === 0 ? X[k] : 120 - X[4 - k] - 16}
        <rect
          {x}
          y={80 - LEN[f - 1] - (f === 1 ? -26 : 0)}
          width="16"
          height={LEN[f - 1] + 6}
          rx="8"
          fill={on ? (wrong ? '#f3b4ad' : HIGHLIGHT) : '#efe6d6'}
          stroke="#1f2a44"
          stroke-width="2"
        />
        <text x={x + 8} y={80 - LEN[f - 1] - (f === 1 ? -26 : 0) + 16} text-anchor="middle" font-size="13" font-weight="700" fill="#1f2a44">{f}</text>
      {/each}
      <text x="60" y="146" text-anchor="middle" font-size="13" fill="#4a5878">{h === 0 ? 'Derecha' : 'Izquierda'}</text>
    </g>
  {/each}
</svg>

<style>
  .hands {
    width: min(100%, 420px);
  }
</style>
