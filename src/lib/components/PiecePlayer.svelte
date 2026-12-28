<script lang="ts">
  // Toca una pieza (o un fragmento). Antes de tocar, se revisa la partitura ("mira antes de tocar").
  import type { Piece } from '../pieces.ts';
  import { TERMS } from '../terms.ts';
  import { isBlack, noteName, vexName } from '../notes.ts';
  import SequenceExercise, { type SeqNote } from './SequenceExercise.svelte';
  import HandsExercise from './HandsExercise.svelte';
  import { chordText } from '../song.ts';
  import { toHeader } from '../portal.ts';

  interface Props {
    piece: Piece;
    bpm: number | null;
    /** Mostrar la lista "antes de tocar, mira". */
    prepare: boolean;
    retry: boolean;
    /** De memoria: la partitura se oculta mientras se toca. */
    memory?: boolean;
    /** Lectura a primera vista: sin «Escuchar» (oírla antes daría la respuesta) y sin parar. */
    sightReading?: boolean;
    /** Exigir cero errores (práctica de un fragmento). */
    strict?: boolean;
    banner?: string;
    autoNext?: boolean;
    retryLabel?: string;
    onfix?: (measure: number) => void;
    /** Por imitación (gimnasio): suena primero, el teclado guía y no hay fallo que cuente. */
    rote?: boolean;
    onanswer: (correct: boolean) => void;
    onnext: () => void;
  }

  let {
    piece: source,
    bpm,
    prepare: wantPrepare,
    retry,
    memory = false,
    sightReading = false,
    strict = false,
    banner,
    autoNext,
    retryLabel,
    onfix,
    rote = false,
    onanswer,
    onnext,
  }: Props = $props();
  const q = $derived({ bpm, prepare: wantPrepare });

  // La pieza no cambia mientras existe el componente (se recrea con cada intento).
  const { piece, seq, prepare, maxErrors, range } = (() => {
    // svelte-ignore state_referenced_locally
    const piece = source;
    const seq: SeqNote[] = piece.measures.flat().map((n) => ({
      // La continuación de una ligadura no se vuelve a tocar.
      midi: n.tied ? null : n.midi,
      tie: n.tie,
      tied: n.tied,
      hidden: n.hidden,
      vex: n.vex,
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
      beats: n.beats,
      above: n.finger ? String(n.finger) : undefined,
      dynamic: n.dynamic,
      hairpinStart: n.hairpinStart,
      hairpinEnd: n.hairpinEnd,
    }));
    const pitched = seq.filter((n) => n.midi !== null).map((n) => n.midi!);
    const leftNotes = (piece.left ?? []).flat();
    const leftPitched = leftNotes.flatMap((n) => n.midis);
    const all = [...pitched, ...leftPitched];
    const low = Math.min(...all);
    const high = Math.max(...all);
    // Los nombres, como están escritos (Si♭, no La♯).
    const written = new Map<number, string>();
    for (const n of [...piece.measures.flat(), ...leftNotes]) n.midis.forEach((m, i) => written.set(m, n.vexes[i] ?? n.vex));
    const nameOf = (m: number) => (written.has(m) ? vexName(written.get(m)!) : noteName(m));
    // El teclado en pantalla empieza y acaba en tecla blanca.
    const white = (m: number, dir: number) => (isBlack(m) ? m + dir : m);

    const prepare: string[] = [];
    prepare.push(
      piece.time === 'C'
        ? 'Compás: C (compasillo) = 4/4, cuatro negras por compás.'
        : piece.time === 'C|'
          ? 'Compás: ¢ (alla breve) = 2/2, dos blancas por compás. En un tempo lento, cuenta negras: «1 y 2 y 3 y 4 y».'
        : piece.time === '6/8'
          ? 'Compás: 6/8, seis corcheas por compás en dos grupos de tres. Cuenta dos pulsos: 1-2-3, 4-5-6.'
        : piece.time === '3/8'
          ? 'Compás: 3/8, tres corcheas por compás. Cuenta «1-2-3»; si es rápido, siente un pulso por compás.'
          : `Compás: ${piece.time}, ${piece.meter} negras por compás.`,
    );
    // Paul Harris: «¿en qué tonalidad está?». Las alteraciones de la armadura valen para toda la pieza.
    const KEY_LABEL: Record<string, string> = {
      G: 'Sol mayor: Fa♯ en toda la pieza',
      D: 'Re mayor: Fa♯ y Do♯ en toda la pieza',
      A: 'La mayor: Fa♯, Do♯ y Sol♯ en toda la pieza',
      F: 'Fa mayor: Si♭ en toda la pieza',
      Bb: 'Si♭ mayor: Si♭ y Mi♭ en toda la pieza',
      Am: 'La menor, sin alteraciones en la armadura (relativa de Do mayor)',
      Em: 'Mi menor: Fa♯ en toda la pieza (relativa de Sol mayor)',
      Dm: 'Re menor: Si♭ en toda la pieza (relativa de Fa mayor)',
      Gm: 'Sol menor: Si♭ y Mi♭ en toda la pieza (relativa de Si♭ mayor)',
    };
    if (piece.key && KEY_LABEL[piece.key]) prepare.push(`Tonalidad: ${KEY_LABEL[piece.key]}.`);
    if (piece.expression) {
      const t = Object.values(TERMS).find((x) => x.symbol === piece.expression);
      prepare.push(`Expresión: ${piece.expression}${t ? ` (${t.meaning.toLowerCase()})` : ''}.`);
    }
    const dyns = seq.filter((n) => n.dynamic).map((n) => n.dynamic);
    const pins = seq.filter((n) => n.hairpinStart).map((n) => (n.hairpinStart === '<' ? 'crescendo' : 'diminuendo'));
    if (dyns.length) prepare.push(`Dinámica: ${dyns.join(' → ')}${pins.length ? `, con ${[...new Set(pins)].join(' y ')}` : ''}.`);
    if (!piece.left && piece.chords) {
      const symbols = [...new Set(piece.chords.flat().map((c) => chordText(c.symbol)))];
      prepare.push(
        `Cifrado: encima de la melodía, los acordes ${piece.accompaniment === 'twohand' ? 'que acompañas' : 'de la izquierda'} (${symbols.join(', ')}). ${
          piece.accompaniment === 'twohand'
            ? 'A dos manos: en cada letra, la izquierda toca el bajo (la fundamental o, si hay barra, la nota que va tras ella) y la derecha el acorde, en la posición más cercana al anterior.'
            : piece.accompaniment === 'broken'
            ? 'En acordes quebrados: en la letra, la fundamental; después, una nota del acorde en cada tiempo.'
            : piece.accompaniment === 'waltz'
              ? 'En vals: en el primer tiempo, la fundamental, grave; en el segundo y el tercero, el acorde.'
              : piece.accompaniment === 'alberti'
                ? 'Bajo de Alberti: corcheas grave–agudo–medio–agudo, empezando por la fundamental en cada letra.'
            : 'Tócalos donde aparece la letra, en la posición que quieras: la más cercana al acorde anterior, para que la mano casi no se mueva.'
        }`,
      );
      prepare.push('Mira dónde cambia el acorde y prepara la mano antes de llegar.');
      if (piece.sing)
        prepare.push(
          q.bpm
            ? 'La melodía la canta la app, a tempo con el metrónomo: tú solo acompañas. Como con quien canta de verdad, no te detengas si fallas.'
            : 'La melodía la canta la app: cada vez que tocas un acorde, canta la frase hasta el siguiente. Sigue la partitura con la voz.',
        );
      if (piece.transpose)
        prepare.push(
          `Transporta a ${piece.transpose.name}: lee como está escrito y toca todo en la tonalidad nueva. Piensa por grados: la letra del I pasa a ser el I de ${piece.transpose.name}, y lo mismo el IV y el V7.`,
        );
    }
    if (piece.left) {
      prepare.push('Pentagrama doble: arriba la mano derecha (clave de Sol), abajo la izquierda (clave de Fa).');
      if (leftNotes.some((n) => n.midis.length >= 3))
        prepare.push('La izquierda toca acordes: mira dónde cambian y prepara la mano antes.');
      else if (leftNotes.some((n) => n.midis.length === 2)) prepare.push('La izquierda toca dos notas a la vez y las sostiene.');
    } else {
      prepare.push(`Notas: de ${nameOf(low)} a ${nameOf(high)}.${low < 60 || high > 81 ? ' Hay notas con líneas adicionales.' : ''}`);
    }
    if (seq[0]?.hidden)
      prepare.push(
        q.bpm
          ? 'Empieza con anacrusa: la primera nota llega antes del primer tiempo fuerte. Cuenta el compás entero y entra en su parte final.'
          : 'Empieza con anacrusa: la primera nota llega antes del primer tiempo fuerte (el compás 1 está incompleto).',
      );
    if (!piece.left && seq.some((n) => n.midi === null && !n.tied && !n.hidden))
      prepare.push(q.bpm ? 'Hay silencios: cuéntalos sin tocar.' : 'Hay silencios: a tu ritmo se saltan; con metrónomo se cuentan.');
    if ([...piece.measures.flat(), ...leftNotes].some((n) => n.tie))
      prepare.push('Hay ligaduras (⌒ entre dos notas iguales): la segunda no se toca, se sostiene.');
    prepare.push('Busca patrones: escalas (pasos), notas repetidas y saltos.');
    if (sightReading) prepare.push('Cuando empieces, no pares: si fallas una nota, sigue con el pulso.');

    return {
      piece,
      seq,
      prepare,
      // En una pieza larga se tolera algún tropiezo (cada 12 notas, uno).
      // svelte-ignore state_referenced_locally
      maxErrors: strict
        ? 0
        : Math.floor(((piece.sing ? 0 : pitched.length) + (piece.left ? leftNotes.length : (piece.chords?.flat().length ?? 0))) / (piece.sing ? 6 : 12)),
      range: (piece.clef === 'treble' ? [white(Math.min(48, low - 5), -1), white(Math.max(84, high + 5), 1)] : [36, 72]) as [number, number],
    };
  })();
  let showSource = $state(false);
</script>

<!-- Con acordes (también una mano sola) hace falta el ejercicio que espera varias notas a la vez. -->
{#if piece.left || piece.chords || piece.measures.some((m) => m.some((n) => n.midis.length > 1))}
  <HandsExercise
    {piece}
    subtitle={rote
      ? 'Escucha y copia: sigue las teclas marcadas. Mira la partitura de reojo: así se escribe lo que tocas.'
      : q.bpm
      ? `Con metrónomo, a ${q.bpm} bpm. Sigue adelante aunque falles una nota.`
      : memory
        ? 'De memoria, a tu ritmo. La partitura aparece al terminar.'
        : piece.chords && !piece.left && piece.sing
          ? 'A tu ritmo: la app canta la melodía y tú la acompañas con los acordes.'
          : piece.chords && !piece.left && piece.measures.every((m) => m.every((n) => n.midi === null))
            ? 'A tu ritmo: una tabla de acordes, sin melodía. Toca cada acorde cuando le toque.'
          : piece.chords && !piece.left
          ? 'A tu ritmo: la melodía con la derecha y, donde haya una letra, su acorde con la izquierda.'
          : 'A tu ritmo: cada momento espera a que toques todas sus notas. Lee la partitura, no el teclado.'}
    {retry}
    {memory}
    bpm={q.bpm}
    prepare={q.prepare ? prepare : undefined}
    maxErrors={rote ? 9999 : maxErrors}
    {rote}
    {banner}
    {autoNext}
    {retryLabel}
    {onfix}
    demoFirst={rote || (!memory && !sightReading)}
    instantAllowed={!sightReading}
    practiceFirst={!rote && !sightReading && !memory && !autoNext}
    autoListen={rote}
    {onanswer}
    {onnext}
  />
{:else}
<SequenceExercise
  title={piece.title}
  subtitle={rote
    ? 'Escucha y copia: sigue las teclas marcadas. Mira la partitura de reojo: así se escribe lo que tocas.'
    : q.bpm
    ? `Con metrónomo, a ${q.bpm} bpm. Sigue adelante aunque falles una nota.`
    : memory
      ? 'De memoria, a tu ritmo. La partitura aparece al terminar.'
      : 'A tu ritmo. Lee la partitura, no el teclado.'}
  {retry}
  {memory}
  notes={seq}
  clef={piece.clef}
  clefs={piece.rightClefs}
  meter={piece.meter}
  measureBeats={piece.times ? piece.measures.map((m) => m.reduce((a, n) => a + n.beats, 0)) : undefined}
  keys={piece.keys}
  times={piece.times}
  showMeter={true}
  time={piece.time}
  keySig={piece.key}
  measureBase={piece.firstMeasure ?? 1}
  numbers={piece.numbers}
  continued={piece.continued}
  expression={piece.expression}
  page
  maxErrors={rote ? 9999 : maxErrors}
  prepare={q.prepare ? prepare : undefined}
  bpm={q.bpm}
  showTarget={rote}
  requireEvenness={false}
  {range}
  {banner}
  {autoNext}
  {retryLabel}
  {onfix}
  demoFirst={rote || (!memory && !sightReading)}
    instantAllowed={!sightReading}
    practiceFirst={!rote && !sightReading && !memory && !autoNext}
    autoListen={rote}
  fingerToggle={/Mutopia/.test(piece.source) && seq.some((n) => n.above)}
  {onanswer}
  {onnext}
/>
{/if}

<!-- La fuente, detrás de ⓘ en la cabecera: el alto de la pantalla es para la partitura y el teclado. -->
<div class="source-host">
  <span hidden></span>
  <div class="header-actions" use:toHeader>
    <button class="secondary info" onclick={() => (showSource = !showSource)} aria-expanded={showSource} title="De dónde viene esta partitura">ⓘ</button>
  </div>
  {#if showSource}
    <button class="source-pop" onclick={() => (showSource = false)}>{piece.source}</button>
  {/if}
</div>

<style>
  .source-host {
    display: contents;
  }
  .info {
    padding: 0.45rem 0.8rem;
  }
  .source-pop {
    all: unset;
    position: fixed;
    top: 4.5rem;
    right: 1rem;
    max-width: min(34rem, 90vw);
    z-index: 20;
    padding: 0.9rem 1.1rem;
    border-radius: 12px;
    background: white;
    color: var(--ink);
    font-size: 0.85rem;
    line-height: 1.4;
    box-shadow: 0 8px 30px rgb(0 0 0 / 0.18);
    cursor: pointer;
  }
</style>
