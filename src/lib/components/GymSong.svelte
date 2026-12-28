<script lang="ts">
  // Canción por imitación (gimnasio): frase a frase, primero suena y luego se copia con el teclado como guía;
  // al final, la canción entera. Sin fallos que cuenten: solo «otra vez» o «siguiente frase».
  import { toHeader } from '../portal.ts';
  import { getPiece } from '../pieces.ts';
  import type { GymSong } from '../gym.ts';
  import type { LessonResult } from '../progress.ts';
  import PiecePlayer from './PiecePlayer.svelte';
  import GymShell from './GymShell.svelte';

  interface Props {
    song: GymSong;
    onresult: (r: LessonResult) => void;
    onexit: () => void;
  }

  let { song, onresult, onexit }: Props = $props();

  /** Paso: cada frase y, al final, la canción entera (índice = número de frases). */
  let step = $state(0);
  let attempt = $state(0);
  let done = $state(false);
  const steps = $derived(song.phrases.length + 1);
  const ref = $derived(step < song.phrases.length ? `${song.piece}@${song.phrases[step][0]}-${song.phrases[step][1]}` : song.piece);

  function next() {
    if (step < song.phrases.length) {
      step++;
      return;
    }
    done = true;
    onresult({ lessonId: `gym:song:${song.piece}`, total: 0, firstTryCorrect: 0, answers: [] });
  }

  function again() {
    step = 0;
    attempt++;
    done = false;
  }
</script>

<GymShell
  title={done ? song.title : ''}
  progress={done ? 1 : step / steps}
  count={done ? '' : step < song.phrases.length ? `Frase ${step + 1}/${song.phrases.length}` : 'Toda la canción'}
  {onexit}
>
  {#if done}
    <div class="ex-stage">
      <div class="header-actions" use:toHeader>
        <button class="secondary" onclick={again}>Otra vez</button>
        <button class="primary" onclick={onexit}>Volver al gimnasio</button>
      </div>
      <h2 class="ex-title">¡Canción completa! 🎉</h2>
      <p class="ex-next">Ahora que la sabes de oído, intenta leerla en la partitura la próxima vez.</p>
    </div>
  {:else}
    <!-- display: contents: el ejercicio sigue ocupando la pantalla como en una lección. -->
    <div class="contents">
      <div class="header-actions" use:toHeader>
        <button class="secondary" onclick={() => attempt++}>Repetir {step < song.phrases.length ? 'la frase' : 'la canción'}</button>
      </div>
      {#key `${step}:${attempt}`}
        <PiecePlayer piece={getPiece(ref)} bpm={null} prepare={false} retry={false} rote onanswer={() => {}} onnext={next} />
      {/key}
    </div>
  {/if}
</GymShell>

<style>
  .contents {
    display: contents;
  }
</style>
