<script lang="ts">
  // Lectura a primera vista (niveles 2 y 3): una pieza generada, con la preparación de Paul Harris y sin «Escuchar».
  import type { SightQuestion } from '../exercise.ts';
  import PiecePlayer from './PiecePlayer.svelte';

  interface Props {
    question: SightQuestion;
    retry: boolean;
    onanswer: (correct: boolean) => void;
    onnext: () => void;
  }

  let { question: q, retry, onanswer, onnext }: Props = $props();
</script>

<PiecePlayer piece={q.piece} bpm={q.bpm} prepare={true} {retry} sightReading {onanswer} {onnext} />
