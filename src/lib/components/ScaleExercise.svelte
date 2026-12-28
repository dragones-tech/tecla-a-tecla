<script lang="ts">
  import type { ScaleQuestion } from '../exercise.ts';
  import { arpeggioExercise, chromaticExercise, keySigOf, scaleExercise, scaleTitle, tonicName, type ScaleMode } from '../theory.ts';
  import { isBlack, vexName } from '../notes.ts';
  import { scalePiece } from '../pieces.ts';
  import SequenceExercise, { type SeqNote } from './SequenceExercise.svelte';
  import HandsExercise from './HandsExercise.svelte';

  interface Props {
    question: ScaleQuestion;
    retry: boolean;
    onanswer: (correct: boolean) => void;
    onnext: () => void;
  }

  let { question: q, retry, onanswer, onnext }: Props = $props();

  // La pregunta no cambia mientras existe el componente (se recrea con cada pregunta).
  // svelte-ignore state_referenced_locally
  const { tonic, hand, octaves, bpm, minor = false, arpeggio = false, chromatic = false } = q;
  const mode: ScaleMode = minor === 'harmonic' ? 'harmonic' : minor === 'melodic' ? 'melodic' : minor ? 'natural' : 'major';
  const name = arpeggio
    ? `Arpegio de ${scaleTitle(tonic, mode === 'major' ? 'major' : 'natural').replace(' natural', '')}`
    : chromatic
      ? `Escala cromática desde ${tonicName(tonic)}`
      : scaleTitle(tonic, mode);
  const span = octaves === 1 ? 'una octava' : 'dos octavas';
  const pace = bpm ? `Una nota por pulso, a ${bpm} bpm.` : 'A tu ritmo, pero regular.';
  const what = arpeggio ? `Tónica, tercera y quinta, subiendo y bajando ${span}` : `Sube y baja ${span}`;
  const extra = chromatic
    ? ' Todas las teclas, blancas y negras: sube con sostenidos y baja con bemoles. El 3 en las negras.'
    : mode === 'harmonic' && !arpeggio
      ? ' La 7.ª nota lleva una alteración que no está en la armadura: la sensible.'
      : mode === 'melodic'
        ? ' Al subir, la 6.ª y la 7.ª suben un semitono; al bajar, vuelven a la armadura.'
        : '';

  const single = (() => {
    if (hand === 'both') return null;
    const { notes, fingers } = arpeggio
      ? arpeggioExercise(tonic, hand, mode !== 'major')
      : chromatic
        ? chromaticExercise(tonic, hand, octaves)
        : scaleExercise(tonic, hand, octaves, mode);
    const seq: SeqNote[] = notes.map((n, i) => ({
      midi: n.midi,
      vex: n.vex,
      duration: 'q',
      dotted: false,
      beats: 1,
      above: String(fingers[i]),
    }));
    const midis = notes.map((n) => n.midi);
    let lo = Math.min(48, ...midis);
    let hi = Math.max(84, ...midis);
    if (isBlack(lo)) lo--;
    if (isBlack(hi)) hi++;
    return { notes, fingers, seq, range: [lo, hi] as [number, number] };
  })();
</script>

<!-- Escalas y arpegios: se pueden escuchar antes, como cuando el profesor los demuestra (no son lectura). -->
{#if single}
  <SequenceExercise
    title="{name}, {hand === 'right' ? 'mano derecha' : 'mano izquierda'}"
    subtitle="{what}. El número encima de cada nota es el dedo (1 = pulgar). {pace}{extra}"
    {retry}
    notes={single.seq}
    clef={hand === 'right' ? 'treble' : 'bass'}
    keySig={chromatic ? 'C' : keySigOf(tonic, mode)}
    meter={arpeggio ? 3 : 4}
    showMeter={false}
    perLine={octaves === 2 ? (arpeggio ? 3 : 4) : undefined}
    {bpm}
    showTarget={true}
    requireEvenness={true}
    demoFirst={true}
    practiceFirst={true}
    slipHint={(i) => `La siguiente es ${vexName(single.notes[i].vex)} (dedo ${single.fingers[i]}).`}
    range={single.range}
    {onanswer}
    {onnext}
  />
{:else}
  <HandsExercise
    piece={scalePiece(tonic, octaves, mode, arpeggio, chromatic)}
    subtitle="Las dos manos a la vez. {what}: mismas notas, distinto dedo. Digitación: derecha encima, izquierda debajo. {pace}{extra}"
    {retry}
    {bpm}
    maxErrors={0}
    demoFirst={true}
    practiceFirst={true}
    {onanswer}
    {onnext}
  />
{/if}
