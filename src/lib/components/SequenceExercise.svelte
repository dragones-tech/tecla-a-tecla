<script module lang="ts">
  export interface SeqNote {
    /** null = silencio. */
    midi: number | null;
    /** Clave de VexFlow, con alteración si la hay: "f#/4". */
    vex: string;
    duration: string;
    dotted: boolean;
    triplet?: boolean;
    tuplet?: [number, number];
    ottava?: boolean;
    fermata?: boolean;
    staccato?: boolean;
    accent?: boolean;
    tenuto?: boolean;
    sforzando?: boolean;
    grace?: 'slur' | 'slash';
    /** Duración en pulsos de negra. */
    beats: number;
    /** Texto encima (digitación). */
    above?: string;
    dynamic?: Dynamic;
    hairpinStart?: '<' | '>';
    hairpinEnd?: boolean;
    /** Ligadura con la nota siguiente. */
    tie?: boolean;
    /** Continuación de una ligadura: se dibuja como nota, pero no se toca (midi es null). */
    tied?: boolean;
    /** Silencio invisible (antes de una anacrusa). */
    hidden?: boolean;
  }
  const MEMORY_TIP =
    'Toca sin mirar la partitura: así compruebas que la sabes de verdad. Si te pierdes, sigue desde donde te acuerdes; al terminar verás la partitura con tus fallos.';
</script>

<script lang="ts">
  // Tocar una secuencia de notas leída en la partitura: escalas y melodías.
  // Dos modos: a tu ritmo (solo cuenta la nota) o con metrónomo (nota y momento).
  import { onMount } from 'svelte';
  import { input, type NoteEvent } from '../input.svelte.ts';
  import { feedbackSound, stopScheduled } from '../audio.ts';
  import { demo, demoEvents } from '../demo.svelte.ts';
  import DemoButtons from './DemoButtons.svelte';
  import { toHeader } from '../portal.ts';
  import { startClickTrack, type ClickTrack } from '../metronome.ts';
  import { settings } from '../settings.svelte.ts';
  import { evaluateTiming, evenness, instantHit, timingTip, windows, type Played, type TimingResult } from '../rhythm.ts';
  import { type Clef, noteName, vexName, vexSpelled } from '../notes.ts';
  import { readingHint, type Written } from '../diagnose.ts';
  import { evaluateDynamics, keyFlats, measureAt, onsets, type Dynamic } from '../score.ts';
  import KeyboardToggle from './KeyboardToggle.svelte';
  import CountsToggle from './CountsToggle.svelte';
  import PulseToggle from './PulseToggle.svelte';
  import { help } from '../help.svelte.ts';
  import ScoreViewToggle from './ScoreViewToggle.svelte';
  import FullscreenButton from './FullscreenButton.svelte';
  import Score, { type ScoreNote, type Timing } from './Score.svelte';
  import InstantToggle from './InstantToggle.svelte';
  import Keyboard, { type Mark } from './Keyboard.svelte';

  interface Props {
    /** De memoria: la partitura no se ve hasta el final. */
    memory?: boolean;
    title: string;
    subtitle: string;
    retry: boolean;
    notes: SeqNote[];
    clef: Clef;
    /** Clave de cada compás, si cambia (ver Score). */
    clefs?: Clef[];
    keySig?: string;
    /** Pulsos por compás, para agrupar las notas. */
    meter: number;
    /** Pulsos de cada compás, si el compás cambia a mitad de la pieza (manda sobre meter). */
    measureBeats?: number[];
    /** Armadura y compás escrito de cada compás, si cambian (ver Score). */
    keys?: string[];
    times?: string[];
    /** Dibujar el compás (4/4). */
    showMeter: boolean;
    /** Cómo se escribe el compás, si no es "N/4" ("C"). */
    time?: string;
    /** Término de expresión al principio de la partitura. */
    expression?: string;
    perLine?: number;
    /** La partitura como hoja (ver Score.page): las piezas. */
    page?: boolean;
    /** Notas equivocadas permitidas en el modo libre (piezas largas). */
    maxErrors?: number;
    /** Antes de tocar: lo que hay que mirar en la partitura. Se sigue tocando la primera nota. */
    prepare?: string[];
    /** Aviso encima de la partitura (por ejemplo, "Arreglando el compás 6"). */
    banner?: string;
    /** Pasar solo al siguiente intento tras un acierto (práctica de un fragmento). */
    autoNext?: boolean;
    /** Texto del botón de seguir tras un fallo. */
    retryLabel?: string;
    /** Si se da, al terminar se ofrece arreglar los compases con errores (índice desde 0). */
    /** Número del primer compás (fragmentos de una pieza). */
    measureBase?: number;
    /** Número que se muestra de cada compás y compases que continúan el anterior (ver Score). */
    numbers?: number[];
    continued?: boolean[];
    onfix?: (measure: number) => void;
    bpm: number | null;
    /** Marcar en el teclado la siguiente nota desde el principio (escalas). Si no, solo tras un fallo. */
    showTarget: boolean;
    /** Exigir regularidad en el modo libre (escalas: todas las notas iguales). */
    requireEvenness: boolean;
    /** Texto de ayuda tras un fallo en modo libre. */
    slipHint?: (index: number) => string;
    range: [number, number];
    /** Ofrecer «Escuchar» antes de tocar (piezas; no en lectura a primera vista ni de memoria). */
    demoFirst?: boolean;
    /** Se puede ver al instante si cada nota entra a tiempo (no en primera vista: ahí no se mira atrás). */
    instantAllowed?: boolean;
    /**
     * Con metrónomo: antes, una vuelta de práctica a tu ritmo, con ayuda y sin contar para la XP (como con un
     * profesor: primero despacio, luego «tócamelo» a tempo). No en primera vista ni de memoria.
     */
    practiceFirst?: boolean;
    /** Al empezar, suena la pieza (canciones por imitación: primero se escucha, luego se copia). */
    autoListen?: boolean;
    /** La digitación (above) es de la edición y se puede ocultar (piezas). En las escalas se ve siempre. */
    fingerToggle?: boolean;
    onanswer: (correct: boolean) => void;
    onnext: () => void;
  }

  let {
    clefs,
    title,
    subtitle,
    retry,
    notes,
    clef,
    keySig,
    meter,
    measureBeats,
    keys,
    times: timesAt,
    showMeter,
    fingerToggle = false,
    time,
    expression,
    perLine,
    page = false,
    maxErrors = 0,
    prepare,
    banner,
    autoNext = false,
    retryLabel,
    onfix,
    measureBase = 1,
    numbers,
    continued,
    bpm,
    showTarget,
    requireEvenness,
    slipHint,
    range,
    onanswer,
    onnext,
    memory = false,
    demoFirst = false,
    instantAllowed = true,
    practiceFirst = false,
    autoListen = false,
  }: Props = $props();
  // svelte-ignore state_referenced_locally
  const beatsOfMeasure = (m: number) => measureBeats?.[m] ?? meter;
  // Pulso en que empieza cada compás, si el compás cambia.
  // svelte-ignore state_referenced_locally
  const barStarts: number[] = [];
  // svelte-ignore state_referenced_locally
  (measureBeats ?? []).forEach((b, i) => barStarts.push(i ? barStarts[i - 1] + measureBeats![i - 1] : 0));


  const MIN_EVENNESS = 0.75;
  /** Pantalla baja: un solo sistema a la vez, más grande (la partitura avanza al tocar). */
  let innerHeight = $state(typeof window === 'undefined' ? 1000 : window.innerHeight);
  const short = $derived(innerHeight < 820);
  // La pregunta no cambia mientras existe el componente (se recrea con cada pregunta).
  const { starts, totalBeats, sounding, firstIndex, hasDynamics, measureOf } = (() => {
    // Las notas de adorno se adelantan a la nota que adornan (no ocupan tiempo del compás).
    const starts = onsets(notes);
    const t = notes.reduce((a, n) => a + n.beats, 0);
    // Compás de cada nota, con el mismo agrupamiento que la partitura.
    const measureOf: number[] = [];
    let m = 0;
    let filled = 0;
    for (const n of notes) {
      if (filled >= beatsOfMeasure(m) - 1e-9) {
        m++;
        filled = 0;
      }
      measureOf.push(m);
      filled += n.beats;
    }
    const sounding = notes.map((n, i) => i).filter((i) => notes[i].midi !== null);
    return {
      starts,
      totalBeats: t,
      sounding,
      firstIndex: sounding[0] ?? 0,
      hasDynamics: notes.some((n) => n.dynamic || n.hairpinStart),
      measureOf,
    };
  })();
  // svelte-ignore state_referenced_locally
  const first = notes[firstIndex].midi!;
  /** Vuelta de práctica, a tu ritmo, antes de la de metrónomo (la que cuenta). */
  // svelte-ignore state_referenced_locally
  let practicing = $state(practiceFirst && bpm !== null && !memory && settings.practiceFirst);
  let practiced = $state(false);
  const tempo = $derived(bpm !== null && !practicing);
  /** Al fallar, la nota de ahora parpadea en rojo: el aviso llega a donde se mira, la partitura. */
  let flash = $state(-1);
  let flashTimer = 0;
  /** Con metrónomo, al terminar: el nombre de cada nota que se tocó mal (debajo de ella). */
  let resultNames: (string | undefined)[] = $state([]);

  type NoteState = 'todo' | 'ok' | 'slip' | 'off' | 'bad';
  // svelte-ignore state_referenced_locally
  let states: NoteState[] = $state(notes.map(() => 'todo'));
  // svelte-ignore state_referenced_locally
  let index = $state(firstIndex);
  let wrongKey: number | null = $state(null);
  /** Con metrónomo, al terminar: lo que se tocó mal (o de más), en rojo junto a cada nota. */
  let resultGhosts: (string | undefined)[] = $state([]);
  /** Fallos seguidos en la nota de ahora: sin teclado, el nombre solo a partir del segundo. */
  let misses = $state(0);
  /** Teclado escondido (solo en las piezas, que tienen el botón). */
  const hidden = $derived(page && settings.hideKeyboard);
  let errors = $state(0);
  // svelte-ignore state_referenced_locally
  let phase: 'prepare' | 'ready' | 'counting' | 'playing' | 'result' = $state(
    prepare ? 'prepare' : tempo ? 'ready' : 'playing',
  );
  let velocities: (number | undefined)[] = [];
  let sources = new Set<string>();
  let beat: number | null = $state(null);
  let summary: { correct: boolean; lines: string[] } | null = $state(null);
  let times: number[] = [];
  let played: Played[] = [];
  let track: ClickTrack | null = null;
  /** Números de conteo: los de la lección (figura nueva) o los que pida el alumno (y entonces cuentan como ayuda). */
  const showCounts = $derived(showMeter && !(memory && !summary) && settings.counts);
  $effect(() => {
    // En la práctica, las ayudas son gratis: es para aprender.
    if (showCounts && !help.lessonCounts && !summary && !practicing) help.usedCounts = true;
  });

  /** Al instante (con metrónomo): cuándo entró cada nota, mientras se toca. Se borra un compás después. */
  const showInstant = $derived(tempo && instantAllowed && !memory && settings.instant);
  let instant = $state(new Map<number, { dx: number; tone: Timing['tone']; key: string | null }>());
  let instantTaken = new Set<number>();
  let instantExpected: { time: number; midi: number }[] = [];
  $effect(() => {
    if (showInstant && (phase === 'counting' || phase === 'playing')) help.usedInstant = true;
  });
  function instantNote(p: Played) {
    if (!showInstant || !track) return;
    const h = instantHit(instantExpected, instantTaken, p, track.beatMs);
    if (!h) return;
    instantTaken.add(h.k);
    const i = sounding[h.k];
    const key = h.tone === 'bad' ? vexSpelled(notes[i].ottava ? p.midi - 12 : p.midi, keyFlats(keySig ?? 'C')) : null;
    instant = new Map(instant).set(i, { dx: h.delta / track.beatMs, tone: h.tone, key });
  }

  /** El pulso de la pieza que suena ahora (negativo en la cuenta previa): el metrónomo a tempo, o el ejemplo. */
  function scoreClock(): number | null {
    if (tempo && track && (phase === 'counting' || phase === 'playing')) return (performance.now() - track.startPerf) / track.beatMs;
    return demo.beatNow();
  }
  let timer = 0;

  const COLORS: Record<NoteState, string | undefined> = {
    todo: undefined,
    ok: '#2e9e5b',
    slip: '#d9902b',
    off: '#d9902b',
    bad: '#d0453a',
  };

  const measures = $derived.by((): ScoreNote[][] => {
    const out: ScoreNote[][] = [[]];
    let filled = 0;
    notes.forEach((n, i) => {
      if (filled >= beatsOfMeasure(out.length - 1) - 1e-9) {
        out.push([]);
        filled = 0;
      }
      out[out.length - 1].push({
        keys: [n.vex],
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
        rest: n.midi === null && !n.tied,
        hidden: n.hidden,
        tie: n.tie,
        above: fingerToggle && !settings.fingering ? undefined : n.above,
        dynamic: n.dynamic,
        hairpinStart: n.hairpinStart,
        hairpinEnd: n.hairpinEnd,
        // La nota de ahora, tuya o del ejemplo, lleva el mismo fondo fosforito.
        highlight: demo.tags.has(`0:${n.tied ? i - 1 : i}`) || (i === index && phase === 'playing' && !tempo),
        color: flash === i ? COLORS.bad : n.tied ? COLORS[states[i - 1]] : COLORS[states[i]],
        // La respuesta, en la partitura: al segundo fallo, el nombre debajo de la nota (y al terminar con metrónomo,
        // el de cada nota equivocada).
        below:
          !tempo && phase === 'playing' && i === index && wrongKey !== null && misses >= 2 && settings.revealAnswer
            ? vexName(n.vex)
            : resultNames[i],
        timing: (() => {
          const t = instant.get(i);
          // Visible hasta un compás después de su momento.
          if (!t || beat === null || starts[i] <= beat - beatsOfMeasure(measureOf[i] ?? 0)) return undefined;
          return { key: t.key ?? n.vex, dx: t.dx, tone: t.tone };
        })(),
        // La nota equivocada, en rojo junto a la que tocaba.
        ghost:
          i === index && phase === 'playing' && !tempo && wrongKey !== null
            ? vexSpelled(n.ottava ? wrongKey - 12 : wrongKey, keyFlats(keySig ?? 'C'))
            : resultGhosts[i],
      });
      filled += n.beats;
    });
    return out;
  });

  /** Mientras suena el ejemplo: el dedo de la tecla que suena, si la partitura lo trae. */
  const demoFingers = $derived.by((): Record<number, number> => {
    const f: Record<number, number> = {};
    // Al escuchar se ve siempre: solo se mira, no se lee.
    for (const tag of demo.tags) {
      const n = notes[Number(tag.split(':')[1])];
      if (n?.above && n.midi !== null && /^[1-5]$/.test(n.above)) f[n.midi] = Number(n.above);
    }
    return f;
  });

  const marks = $derived.by((): Record<number, Mark> => {
    const m: Record<number, Mark> = {};
    // La respuesta se marca al segundo fallo (como en todos los ejercicios); las escalas, siempre: se practica la digitación.
    const hint = showTarget || (wrongKey !== null && misses >= 2 && settings.revealAnswer);
    if (!tempo && phase === 'playing' && index < notes.length && hint) m[notes[index].midi!] = 'target';
    if ((phase === 'prepare' || phase === 'ready') && wrongKey !== null) m[first] = 'target';
    if (wrongKey !== null) m[wrongKey] = 'wrong';
    return m;
  });

  // --- A tu ritmo ---

  /** La nota tal como está escrita (bajo 8va, una octava más abajo de lo que suena). */
  const written = (i: number): Written => ({ midi: notes[i].ottava ? notes[i].midi! - 12 : notes[i].midi!, vex: notes[i].vex });
  /**
   * Tras un fallo, leer por distancias: desde la nota anterior (la que acabas de tocar bien) o desde una nota guía.
   * De memoria no: ahí no se lee.
   */
  const distanceHint = $derived.by(() => {
    if (wrongKey === null || memory || index >= notes.length || notes[index].midi === null) return null;
    const clefNow = clefs?.[measureOf[index] ?? 0] ?? clef;
    let prev = index - 1;
    while (prev >= 0 && notes[prev].midi === null) prev--;
    const samePlace = prev >= 0 && (clefs?.[measureOf[prev] ?? 0] ?? clef) === clefNow;
    return readingHint(written(index), notes[index].ottava ? wrongKey - 12 : wrongKey, clefNow, samePlace && prev >= firstIndex ? written(prev) : null);
  });

  /** Avanza hasta la siguiente nota que suena (los silencios se saltan en el modo libre). */
  function advance() {
    index++;
    while (index < notes.length && notes[index].midi === null) index++;
  }

  function freeNote(midi: number, time: number, velocity: number) {
    if (index >= notes.length) return;
    if (midi === notes[index].midi) {
      if (states[index] === 'todo') states[index] = 'ok';
      times.push(time);
      velocities[index] = velocity;
      wrongKey = null;
      misses = 0;
      advance();
      if (index >= notes.length) {
        if (practicing) endPractice(true);
        else finishFree();
      }
    } else {
      errors++;
      states[index] = 'slip';
      wrongKey = midi;
      misses++;
      flash = index;
      clearTimeout(flashTimer);
      flashTimer = window.setTimeout(() => (flash = -1), 450);
    }
  }

  function finishFree() {
    const lines = [
      errors === 0 ? 'Sin notas equivocadas.' : `${errors} nota${errors > 1 ? 's' : ''} equivocada${errors > 1 ? 's' : ''}.`,
    ];
    let correct = errors <= maxErrors;
    if (errors > 0 && errors <= maxErrors) lines.push('En una pieza larga se permite algún tropiezo, siempre que sigas adelante.');
    if (requireEvenness) {
      const even = evenness(times);
      correct &&= even >= MIN_EVENNESS;
      lines.push(`Regularidad: ${Math.round(even * 100)}% (objetivo: ${MIN_EVENNESS * 100}% o más).`);
      if (even < MIN_EVENNESS) lines.push('Intenta que todas las notas duren lo mismo, sobre todo en el paso del pulgar.');
    }
    end(correct, lines);
  }

  /** Fin de la práctica (o se salta): ahora, con metrónomo; la primera nota arranca la cuenta. */
  function endPractice(done: boolean) {
    if (!practicing) return;
    demo.stop();
    restartFree();
    practicing = false;
    practiced = done;
    phase = 'ready';
    if (done && settings.sounds) feedbackSound(true);
  }

  function practiceAgain() {
    demo.stop();
    restartFree();
    practicing = true;
    practiced = false;
    phase = 'playing';
  }

  function restartFree() {
    states = notes.map(() => 'todo');
    index = firstIndex;
    errors = 0;
    times = [];
    velocities = [];
    wrongKey = null;
    misses = 0;
  }

  // --- Dinámica: solo se puede medir con un piano conectado y con sensibilidad al tacto ---

  function dynamicsLines(): { ok: boolean; lines: string[] } {
    if (!hasDynamics) return { ok: true, lines: [] };
    if (!sources.has('midi'))
      return { ok: true, lines: ['La dinámica solo se evalúa con el piano conectado (el teclado del ordenador no mide la fuerza).'] };
    const vs = velocities.filter((v): v is number => v !== undefined);
    if (vs.length > 1 && Math.max(...vs) === Math.min(...vs))
      return {
        ok: true,
        lines: [
          'Todas las notas llegaron con la misma fuerza: revisa que la sensibilidad al tacto (Touch Response) del piano esté activada.',
        ],
      };
    const checks = evaluateDynamics(notes, velocities);
    const ok = checks.every((c) => c.ok);
    const lines = checks.map((c) => `${c.ok ? '✓' : '✗'} ${c.label}: ${c.detail}.`);
    if (!ok) lines.push('Para tocar más fuerte, deja caer más peso del brazo; para tocar suave, acaricia la tecla.');
    return { ok, lines };
  }

  // --- Con metrónomo ---

  function start() {
    if (phase !== 'ready' || bpm === null) return;
    demo.stop();
    phase = 'counting';
    played = [];
    instant = new Map();
    instantTaken = new Set();
    track = startClickTrack({
      bpm,
      beatsPerMeasure: meter,
      countIn: meter,
      downbeats: measureBeats ? barStarts : undefined,
      beats: totalBeats,
      onBeat: (b) => {
        beat = b;
        if (b >= 0) phase = 'playing';
      },
    });
    const t0 = track.startPerf;
    const bms = track.beatMs;
    instantExpected = sounding.map((i) => ({ time: t0 + starts[i] * bms, midi: notes[i].midi! }));
    timer = window.setTimeout(finishTempo, track.endPerf - performance.now() + windows(track.beatMs).match);
  }

  function finishTempo() {
    if (!track) return;
    const t = track;
    const expected = sounding.map((i) => t.startPerf + starts[i] * t.beatMs);
    const early = t.startPerf - windows(t.beatMs).match;
    const r: TimingResult = evaluateTiming(
      expected,
      played.filter((p) => p.time >= early),
      { beatMs: t.beatMs, pitches: sounding.map((i) => notes[i].midi!) },
    );
    const next: NoteState[] = notes.map(() => 'todo');
    velocities = [];
    r.hits.forEach((h, k) => {
      const i = sounding[k];
      next[i] = h.status === 'perfect' || h.status === 'good' ? 'ok' : h.status === 'off' ? 'off' : 'bad';
      if (h.status !== 'miss' && h.status !== 'wrong') velocities[i] = h.velocity;
    });
    states = next;
    // En la partitura: la nota equivocada en su altura y las de más junto a la nota más cercana en el tiempo.
    const flats = keyFlats(keySig ?? 'C');
    const ghosts: (string | undefined)[] = [];
    const put = (i: number, midi: number) => {
      if (ghosts[i] === undefined) ghosts[i] = vexSpelled(notes[i].ottava ? midi - 12 : midi, flats);
    };
    r.hits.forEach((h, k) => h.status === 'wrong' && h.played !== undefined && put(sounding[k], h.played));
    resultNames = [];
    r.hits.forEach((h, k) => {
      if (h.status === 'wrong') resultNames[sounding[k]] = vexName(notes[sounding[k]].vex);
    });
    for (const p of r.extras) {
      let best = -1;
      expected.forEach((x, k) => {
        if (best < 0 || Math.abs(x - p.time) < Math.abs(expected[best] - p.time)) best = k;
      });
      if (best >= 0 && Math.abs(expected[best] - p.time) < t.beatMs) put(sounding[best], p.midi);
    }
    resultGhosts = ghosts;
    instant = new Map();
    const wrong = r.hits.filter((h) => h.status === 'wrong').length;
    const missed = r.hits.filter((h) => h.status === 'miss').length;
    const correct = wrong === 0 && missed === 0 && r.score >= 0.8 && r.extras.length <= 1;
    const onTime = r.hits.filter((h) => h.status === 'perfect' || h.status === 'good').length;
    const lines = [`${onTime}/${sounding.length} notas a tiempo.`];
    if (wrong) lines.push(`${wrong} nota${wrong > 1 ? 's' : ''} equivocada${wrong > 1 ? 's' : ''} (en rojo, lo que tocaste).`);
    if (r.extras.length) lines.push(`${r.extras.length} nota${r.extras.length > 1 ? 's' : ''} de más.`);
    const tip = timingTip(r);
    if (tip) lines.push(tip);
    beat = null;
    end(correct, lines);
  }

  /** Compases con algún error, para ofrecer arreglarlos. */
  let badMeasures: number[] = $state([]);

  function end(correct: boolean, lines: string[]) {
    const dyn = dynamicsLines();
    correct &&= dyn.ok;
    lines = [...lines, ...dyn.lines];
    summary = { correct, lines };
    badMeasures = [...new Set(states.flatMap((st, i) => (st === 'slip' || st === 'off' || st === 'bad' ? [measureOf[i]] : [])))];
    phase = 'result';
    onanswer(correct);
    if (settings.sounds) feedbackSound(correct);
    if (autoNext && correct) timer = window.setTimeout(onnext, 900);
  }

  // svelte-ignore state_referenced_locally
  const demoList = demoEvents([
    notes.map((n) => ({ midis: n.midi === null ? [] : [n.midi], beats: n.beats, tie: n.tie, tied: n.tied, dynamic: n.dynamic, grace: n.grace })),
  ]);
  /** Antes de tocar se puede escuchar (piezas); al terminar, siempre, para comparar con lo tocado. */
  const canListen = $derived(
    summary !== null ||
      (demoFirst && !memory && (phase === 'prepare' || phase === 'ready' || (phase === 'playing' && !tempo && index === firstIndex))),
  );
  /** Escuchar cómo suena, iluminando cada nota en la partitura y en el teclado. */
  function listen(slow = false) {
    demo.play(demoList, (bpm ?? 72) * (slow ? 0.7 : 1));
  }
  const demoMeasure = $derived.by(() => {
    if (!demo.playing || !demo.last) return null;
    const [h, i] = demo.last.split(':').map(Number);
    return h === 0 ? (measureOf[i] ?? null) : null;
  });

  /** Preparación: se termina tocando la primera nota, para tener la mano ya en su sitio. */
  function prepared(midi: number) {
    if (midi !== first) {
      wrongKey = midi;
      return;
    }
    wrongKey = null;
    // Con metrónomo, la mano ya está en su sitio: arranca la cuenta (sin ir a la tableta).
    if (tempo) {
      phase = 'ready';
      start();
    } else phase = 'playing';
  }

  function onNote(e: NoteEvent) {
    if (e.type !== 'on') return;
    // Antes de empezar, la primera nota coloca la mano (y con metrónomo, arranca la cuenta).
    if (phase === 'prepare' || phase === 'ready') return prepared(e.midi);
    sources.add(e.source);
    if (!tempo && phase === 'playing') freeNote(e.midi, e.time, e.velocity);
    else if (tempo && (phase === 'counting' || phase === 'playing')) {
      const p = { time: e.time - settings.latencyMs, midi: e.midi, velocity: e.velocity };
      played.push(p);
      instantNote(p);
    }
  }

  onMount(() => {
    const unsub = input.subscribe(onNote);
    const auto = autoListen ? window.setTimeout(() => listen(), 500) : undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && practicing && !e.repeat) {
        // Saltar la práctica (también con Do8 desde el piano).
        e.preventDefault();
        endPractice(false);
      } else if (e.code === 'Space' || e.key === 'Enter') {
        if (phase === 'ready') {
          e.preventDefault();
          start();
        } else if (phase === 'result') {
          e.preventDefault();
          onnext();
        }
      } else if ((e.key === 'r' || e.key === 'R') && canListen) {
        if (demo.playing) demo.stop();
        else listen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      unsub();
      window.removeEventListener('keydown', onKey);
      clearTimeout(timer);
      clearTimeout(flashTimer);
      clearTimeout(auto);
      track?.stop();
      stopScheduled();
      demo.stop();
    };
  });
</script>

<svelte:window bind:innerHeight />

<div class="ex-stage">
  {#if banner}<p class="ex-banner">{banner}</p>{/if}
  {#if page}
    <!-- Compacto: título e instrucción en una línea; el alto es para la partitura y el teclado. -->
    <p class="ex-head"><strong>{title}</strong><span>{subtitle}</span></p>
  {:else}
    <h2 class="ex-title">{title}</h2>
  {/if}
  <!-- Botones de acción, en la cabecera de la lección (junto a la barra de progreso). -->
  <div class="header-actions" use:toHeader>
    {#if phase === 'ready'}<button class="primary" onclick={start}>Empezar</button>{/if}
    {#if practicing}
      <button class="secondary" onclick={() => endPractice(false)} title="También con la tecla más aguda del piano (Do8) o Enter">Saltar práctica</button>
    {/if}
    {#if canListen}<DemoButtons onlisten={listen} fingers={fingerToggle} />{/if}
    {#if !tempo && !summary}<PulseToggle bpm={60} {meter} />{/if}
    {#if showMeter && !(memory && !summary)}<CountsToggle />{/if}
    {#if tempo && instantAllowed && !memory && !summary}<InstantToggle />{/if}
    {#if page}<ScoreViewToggle /><KeyboardToggle /><FullscreenButton />{/if}
    {#if summary && !(autoNext && summary.correct)}
      <button class="primary" onclick={onnext} title="También con la tecla más aguda del piano (Do8) o Enter">{summary.correct ? 'Continuar' : (retryLabel ?? 'Continuar')}</button>
    {/if}
  </div>
  {#if retry}<p class="ex-retry">Repaso de un fallo</p>{/if}
  {#if !page}<p class="sub">{subtitle}</p>{/if}

  {#if memory && !summary}
    <div class="memory" aria-live="polite">
      <strong>De memoria</strong>
      <span>{MEMORY_TIP}</span>
    </div>
  {:else}
  <div class="score-box">
    <Score
      {measures}
      {clef}
      {clefs}
      {keySig}
      {keys}
      times={timesAt}
      {time}
      {expression}
      {perLine}
      page={page && settings.scoreView === 'page'}
      line={page && settings.scoreView === 'line'}
      clock={scoreClock}
      counts={showCounts}
      meter={showMeter ? meter : undefined}
      rowsShown={short ? 1 : measures.length > 8 ? 2 : undefined}
      follow={demoMeasure !== null ? demoMeasure : phase === 'result' && badMeasures.length ? badMeasures[0] : tempo ? (measureBeats ? measureAt(barStarts, Math.max(0, beat ?? 0)) : Math.max(0, Math.floor((beat ?? 0) / meter))) : (measureOf[Math.min(index, notes.length - 1)] ?? 0)}
      firstMeasure={measureBase}
      {numbers}
      {continued}
      maxWidth={1600}
      maxVh={60}
    />
  </div>
  {/if}

  {#if tempo}
    <div class="beats" aria-hidden="true">
      {#each Array(meter) as _, i (i)}
        <span class:active={beat !== null && ((beat % meter) + meter) % meter === i} class:count={beat !== null && beat < 0}
          >{i + 1}</span
        >
      {/each}
    </div>
  {/if}

  <div class="ex-feedback {summary ? (summary.correct ? 'right' : 'wrong') : ''}" aria-live="polite">
    {#if phase === 'prepare' && prepare}
      <strong>Antes de tocar, mira:</strong>
      <ul class="prepare">
        {#each prepare as line, i (i)}<li>{line}</li>{/each}
      </ul>
      {#if wrongKey !== null}
        <span>Tocaste {noteName(wrongKey)}. La primera nota es {vexName(notes[firstIndex].vex)}{hidden ? '' : ' (marcada en el teclado)'}.</span>
      {:else}
        <span class="ex-next">Cuando lo tengas, toca la primera nota ({vexName(notes[firstIndex].vex)}) para empezar{tempo ? ': primero suena un compás de cuenta' : ''}.</span>
      {/if}
    {:else if phase === 'ready'}
      {#if practiced}<strong>¡Práctica hecha! Ahora, con metrónomo: esta vuelta es la que cuenta.</strong>{/if}
      {#if wrongKey !== null}
        <span>Tocaste {noteName(wrongKey)}. La primera nota es {vexName(notes[firstIndex].vex)}{hidden ? '' : ' (marcada en el teclado)'}.</span>
      {:else}
        <span class="ex-next">Toca la primera nota ({vexName(notes[firstIndex].vex)}) y empieza un compás de cuenta.</span>
      {/if}
      {#if practiceFirst && !memory}<button class="link" onclick={practiceAgain}>Practicar otra vez</button>{/if}
    {:else if phase === 'counting'}
      <span class="big">Prepárate…</span>
    {:else if phase === 'playing' && tempo}
      <span class="big">¡Ahora!</span>
    {:else if phase === 'playing'}
      {#if wrongKey !== null && !showTarget && (misses < 2 || !settings.revealAnswer)}
        {#if distanceHint}<strong class="hint-title">{distanceHint.title}</strong><span class="hint-detail">{distanceHint.detail}</span>{:else}<strong>Esa no: la roja es la que tocaste. Compárala con la nota resaltada y vuelve a leer.</strong>{/if}
      {:else if wrongKey !== null}
        <strong>
          Tocaste {noteName(wrongKey)}. {slipHint ? slipHint(index) : `La nota resaltada es ${noteName(notes[index].midi!)}.`}
        </strong>
      {:else}
        <span class="ex-next"
          >{index === firstIndex
            ? practicing
              ? 'Práctica (no cuenta): a tu ritmo, sin metrónomo, solo cuentan las notas. Después la tocarás con metrónomo.'
              : 'Solo cuentan las notas, no el tiempo: tómate el que necesites en cada una.'
            : `${practicing ? 'Práctica: ' : ''}${sounding.filter((i) => i < index).length}/${sounding.length}`}</span
        >
      {/if}
      {#if index > firstIndex}<button class="link" onclick={restartFree}>Empezar de nuevo</button>{/if}
    {:else if summary}
      <strong>{summary.correct ? '¡Superado!' : autoNext ? 'Todavía no.' : 'Casi. Volverá al final de la lección.'}</strong>
      {#each summary.lines as line, i (i)}<span>{line}</span>{/each}
      {#if onfix && badMeasures.length}
        <div class="ex-fix">
          <span>Como haría un profesor: aísla el compás, tócalo lento hasta que salga bien tres veces seguidas y vuelve a unirlo.</span>
          <div class="actions">
            {#each badMeasures.slice(0, 3) as m (m)}
              <button class="secondary" onclick={() => onfix(m)}>🔧 Arreglar compás {numbers?.[m] ?? m + measureBase}</button>
            {/each}
          </div>
        </div>
      {/if}
    {/if}
  </div>
</div>

{#if !hidden}
  <div class="ex-keyboard">
    <Keyboard {range} {marks} fingers={demoFingers} />
  </div>
{/if}

<style>
  .memory {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    align-items: center;
    max-width: 40rem;
    margin: 1.5rem auto;
    padding: 2rem 2.5rem;
    border: 2px dashed var(--line, #d8d2c4);
    border-radius: 16px;
    text-align: center;
    color: var(--muted, #666);
  }
  .memory strong {
    font-size: 1.4rem;
    color: var(--ink, #1f2a44);
  }

  .prepare {
    columns: 2 20rem;
    column-gap: 2rem;
    margin: 0;
    padding-left: 1.2rem;
    text-align: left;
    line-height: 1.6;
  }
  .sub {
    margin: -0.5rem 0 0;
    color: var(--muted);
    text-align: center;
    max-width: 40rem;
  }
</style>
