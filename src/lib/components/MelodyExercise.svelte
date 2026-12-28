<script lang="ts">
  import type { MelodyQuestion } from '../exercise.ts';
  import { isBlack, vexKey } from '../notes.ts';
  import { KEY_SIGS, keyTitle, spelledName, type KeyName } from '../harmony.ts';
  import SequenceExercise, { type SeqNote } from './SequenceExercise.svelte';

  interface Props {
    question: MelodyQuestion;
    retry: boolean;
    onanswer: (correct: boolean) => void;
    onnext: () => void;
  }

  let { question: q, retry, onanswer, onnext }: Props = $props();

  // La pregunta no cambia mientras existe el componente (se recrea con cada pregunta).
  // svelte-ignore state_referenced_locally
  const { notes, key, meter = 4, prepare: wantPrepare, bpm, clef } = q;
  const info = key ? KEY_SIGS[key as KeyName] : undefined;
  const flats = info?.accidentals[0]?.alt === -1;
  /** Las teclas negras, escritas como en la armadura: Fa♯ en Sol mayor, Si♭ en Fa mayor. */
  const spell = (m: number) =>
    !isBlack(m) ? vexKey(m) : flats ? vexKey(m + 1).replace('/', 'b/') : vexKey(m - 1).replace('/', '#/');
  const seq: SeqNote[] = notes.map((n) => ({ ...n, vex: spell(n.midi) }));
  const measures = Math.round(notes.reduce((a, n) => a + n.beats, 0) / meter);

  /** Las preguntas de Paul Harris antes de leer a primera vista. */
  const prepare = (() => {
    if (!wantPrepare) return undefined;
    const lines = [
      meter === 3
        ? 'Compás: 3/4, tres negras por compás. Cuenta «1-2-3» antes de empezar.'
        : 'Compás: 4/4, cuatro negras por compás. Cuenta «1-2-3-4» antes de empezar.',
    ];
    if (info && info.accidentals.length)
      lines.push(`Tonalidad: ${keyTitle(key as KeyName)}. ${info.accidentals.map((a) => spelledName(a)).join(', ')} en toda la pieza.`);
    if (notes.some((n) => n.duration === '8')) lines.push('Hay corcheas: dos por pulso. Cuenta «1 y 2 y».');
    if (notes.some((n) => n.dotted)) lines.push('La blanca con puntillo dura tres pulsos.');
    lines.push('Busca patrones: pasos (nota vecina), saltos y notas repetidas.');
    lines.push('Cuando empieces, no pares: si fallas una nota, sigue con el pulso.');
    return lines;
  })();
</script>

<SequenceExercise
  title="Lee y toca"
  subtitle={bpm
    ? `Con metrónomo, a ${bpm} bpm. Las notas largas se mantienen: no toques de más.`
    : 'A tu ritmo: lo que cuenta es tocar la nota correcta. Guíate por la partitura, no por el teclado.'}
  {retry}
  notes={seq}
  {clef}
  keySig={key}
  {meter}
  time={meter === 3 ? '3/4' : undefined}
  showMeter={true}
  perLine={measures > 4 ? 4 : undefined}
  {bpm}
  {prepare}
  showTarget={false}
  requireEvenness={false}
  practiceFirst={true}
  range={clef === 'treble' ? [48, 84] : [36, 72]}
  {onanswer}
  {onnext}
/>
