<script lang="ts">
  // Tocar con las dos manos leyendo el pentagrama doble.
  // A tu ritmo: cada momento espera a que estén pulsadas todas sus notas (en cualquier orden).
  // Con metrónomo: cada nota de cada mano se evalúa en su momento.
  import { onMount } from 'svelte';
  import { input, type NoteEvent } from '../input.svelte.ts';
  import { feedbackSound, stopScheduled } from '../audio.ts';
  import { demo, demoEvents } from '../demo.svelte.ts';
  import DemoButtons from './DemoButtons.svelte';
  import { toHeader } from '../portal.ts';
  import { startClickTrack, type ClickTrack } from '../metronome.ts';
  import { settings } from '../settings.svelte.ts';
  import { evaluateTiming, instantHit, timingTip, windows, type Played } from '../rhythm.ts';
  import { isBlack, noteName, vexName, vexSpelled } from '../notes.ts';
  import { readingHint, type Hint } from '../diagnose.ts';
  import { evaluateDynamics, keyFlats, measureAt, measureStarts, onsets, toEvents, type ChordEvent, type PieceNote } from '../score.ts';
  import KeyboardToggle from './KeyboardToggle.svelte';
  import CountsToggle from './CountsToggle.svelte';
  import PulseToggle from './PulseToggle.svelte';
  import { help } from '../help.svelte.ts';
  import ScoreViewToggle from './ScoreViewToggle.svelte';
  import FullscreenButton from './FullscreenButton.svelte';
  import { chordHand, chordText, MANY_KEYS, roleAccepts, roleCovered, roleLabel, transposeSymbol, type ChordRole } from '../song.ts';
  import { barNumber, type Piece } from '../pieces.ts';
  import Score, { type ScoreNote, type Timing } from './Score.svelte';
  import InstantToggle from './InstantToggle.svelte';
  import Keyboard, { type Mark } from './Keyboard.svelte';

  interface Props {
    /** De memoria: la partitura no se ve hasta el final. */
    memory?: boolean;
    piece: Piece;
    subtitle: string;
    retry: boolean;
    bpm: number | null;
    prepare?: string[];
    /** Momentos con algún error permitidos en el modo libre. */
    maxErrors: number;
    banner?: string;
    autoNext?: boolean;
    retryLabel?: string;
    onfix?: (measure: number) => void;
    /** Ofrecer «Escuchar» antes de tocar (piezas; no de memoria). */
    demoFirst?: boolean;
    /** Se puede ver al instante si cada nota entra a tiempo (no en primera vista: ahí no se mira atrás). */
    instantAllowed?: boolean;
    /** Con metrónomo: antes, una vuelta de práctica a tu ritmo, con ayuda y sin contar (ver SequenceExercise). */
    practiceFirst?: boolean;
    /** Al empezar, suena la pieza (canciones por imitación: primero se escucha, luego se copia). */
    autoListen?: boolean;
    /** Por imitación: el teclado marca siempre lo siguiente (aquí no se lee: se copia lo que se oyó). */
    rote?: boolean;
    onanswer: (correct: boolean) => void;
    onnext: () => void;
  }

  let {
    piece,
    subtitle,
    retry,
    memory = false,
    bpm,
    prepare,
    maxErrors,
    banner,
    autoNext = false,
    retryLabel,
    onfix,
    demoFirst = false,
    instantAllowed = true,
    practiceFirst = false,
    autoListen = false,
    rote = false,
    onanswer,
    onnext,
  }: Props = $props();

  // La pregunta no cambia mientras existe el componente (se recrea con cada pregunta).
  // svelte-ignore state_referenced_locally
  /** Notas por compás de la melodía, en negras. */
  // svelte-ignore state_referenced_locally
  const lengths = piece.measures.map((m) => m.reduce((a, n) => a + n.beats, 0));
  // Canción con cifrado: la izquierda no está escrita; toca los acordes en la posición que quiera.
  // svelte-ignore state_referenced_locally
  // Transportar: se lee la partitura como está, pero se espera (y suena) en la otra tonalidad.
  // svelte-ignore state_referenced_locally
  const shift = piece.transpose;
  // svelte-ignore state_referenced_locally
  const playedChords = piece.chords && shift ? piece.chords.map((ms) => ms.map((m) => ({ ...m, symbol: transposeSymbol(m.symbol, shift) }))) : piece.chords;
  // svelte-ignore state_referenced_locally
  const chordPart = !piece.left && playedChords ? chordHand(playedChords, lengths, piece.accompaniment) : null;
  const up = (n: PieceNote): PieceNote =>
    shift ? { ...n, midi: n.midi === null ? null : n.midi + shift.semitones, midis: n.midis.map((m) => m + shift.semitones) } : n;
  // svelte-ignore state_referenced_locally
  const hands: PieceNote[][] = [piece.measures.flat().map(up), chordPart ? chordPart.notes : (piece.left ?? []).flat().map(up)];
  // Acompañar a quien canta: la melodía la toca la app; solo cuentan los momentos con acorde.
  // svelte-ignore state_referenced_locally
  const sing = !!piece.sing && chordPart !== null;
  /** Canción para piano y voz: tú tocas el piano y la app canta la línea de la voz. */
  // svelte-ignore state_referenced_locally
  const vocalNotes: PieceNote[] = piece.vocal?.flat() ?? [];
  const events = toEvents(hands).filter(
    (e) => !sing || e.refs.some((r) => r.hand === 1 && chordPart!.symbols[r.index] !== null),
  );
  /** El acorde de cifrado que se pide en un momento (solo en las canciones con cifrado). */
  const symbolOf = (e: ChordEvent): string | null => {
    const r = chordPart ? e.refs.find((x) => x.hand === 1) : undefined;
    return r ? chordPart!.symbols[r.index] : null;
  };
  /** Qué se pide de ese acorde: entero (plaqué), su fundamental o una nota suya (quebrado). */
  const roleOf = (e: ChordEvent): ChordRole => {
    const r = e.refs.find((x) => x.hand === 1);
    return r && chordPart ? chordPart.roles[r.index] : 'chord';
  };
  /** Las teclas exactas de un momento: todas, o solo la melodía si el acorde es de cifrado. */
  const exactOf = (e: ChordEvent): number[] =>
    chordPart ? (sing ? [] : e.refs.filter((r) => r.hand === 0).flatMap((r) => hands[0][r.index].midis)) : e.midis;
  /** ¿Esta tecla es del momento? La melodía exacta; del acorde, cualquier tecla con sus notas. */
  function accepts(e: ChordEvent, midi: number): boolean {
    const sym = symbolOf(e);
    // En la letra de un acorde quebrado, solo la fundamental; en el shuffle, también la sexta.
    return exactOf(e).includes(midi) || (sym !== null && roleAccepts(sym, roleOf(e), midi));
  }
  /** ¿Ya está completo el momento? */
  function complete(e: ChordEvent, keys: number[]): boolean {
    const exact = exactOf(e);
    const sym = symbolOf(e);
    return exact.every((n) => keys.includes(n)) && (sym === null || roleCovered(sym, roleOf(e), keys.filter((k) => !exact.includes(k))));
  }
  /** Qué hay que tocar ahora en una canción con cifrado. */
  function chordPrompt(e: ChordEvent): string {
    const sym = symbolOf(e)!;
    const role = roleOf(e);
    // Al transportar no se dice el acorde de llegada: pensarlo es el ejercicio (la ayuda llega tras un fallo).
    if (shift) return exactOf(e).length ? `A la vez: la melodía y el acorde de la letra, los dos en ${shift.name}.` : `Ahora, con la izquierda: el acorde de la letra, en ${shift.name}.`;
    // Los voicings se piden por su nombre: qué notas lleva es el ejercicio (se dicen tras un fallo).
    const what =
      role === 'chord' || role === 'upper'
        ? `el acorde ${chordText(sym)}, en la posición que quieras`
        : role === 'rootless'
          ? `${chordText(sym)} sin la fundamental (tercera, séptima y tensión)`
          : role === 'shell'
            ? `el shell de ${chordText(sym)} (la fundamental abajo y una voz guía)`
            : roleLabel(sym, role);
    if (role === 'full' || role === 'full5') return `Ahora: ${what}.`;
    // En los estilos a dos manos, el acorde solo (sin el bajo) va con la derecha.
    const right = role === 'upper' && ['ballad', 'bolero', 'bossa', 'bossa-sync'].includes(piece.accompaniment ?? '');
    return exactOf(e).length ? `A la vez: la nota de la melodía y ${what}.` : `Ahora, con la ${right ? 'derecha' : 'izquierda'}: ${what}.`;
  }
  /** Cómo se nombra lo que va en un momento: notas escritas o el acorde del cifrado. */
  const refName = (r: { hand: number; index: number }) =>
    chordPart && r.hand === 1
      ? roleLabel(chordPart.symbols[r.index]!, chordPart.roles[r.index])
      : shift
        ? hands[r.hand][r.index].midis.map((m) => noteName(m)).join(' + ')
        : hands[r.hand][r.index].vexes.map((v) => vexName(v)).join(' + ');
  /** Dónde va cada cifrado: la nota de la melodía que empieza con él (o la que suena en ese momento). */
  // svelte-ignore state_referenced_locally
  const chordAtNote = ((): Map<number, { symbol: string; ref: number | null }> => {
    const out = new Map<number, { symbol: string; ref: number | null }>();
    if (!piece.chords) return out;
    const starts = onsets(hands[0]);
    const chordStarts = chordPart ? onsets(chordPart.notes) : [];
    let base = 0;
    piece.chords.forEach((marks, i) => {
      for (const m of marks) {
        const beat = base + m.offset;
        let at = -1;
        starts.forEach((b, j) => {
          if (!hands[0][j].grace && b <= beat + 1e-6) at = j;
        });
        const ref = chordPart ? chordPart.notes.findIndex((_, k) => chordPart.symbols[k] !== null && Math.abs(chordStarts[k] - beat) < 1e-6) : -1;
        if (at >= 0) out.set(at, { symbol: chordText(m.symbol), ref: ref >= 0 ? ref : null });
      }
      base += lengths[i];
    });
    return out;
  })();
  // Teclado en pantalla: de Do2 a Do6, ampliado si la pieza se sale (y siempre acabando en tecla blanca).
  const keyRange = ((): [number, number] => {
    const all = events.flatMap((e) => e.midis);
    let lo = Math.min(36, ...all);
    let hi = Math.max(84, ...all);
    if (isBlack(lo)) lo--;
    if (isBlack(hi)) hi++;
    return [lo, hi];
  })();
  /** Vuelta de práctica, a tu ritmo, antes de la de metrónomo (la que cuenta). */
  // svelte-ignore state_referenced_locally
  let practicing = $state(practiceFirst && bpm !== null && !memory && settings.practiceFirst);
  let practiced = $state(false);
  const tempo = $derived(bpm !== null && !practicing);
  /** Al fallar, las notas de ahora parpadean en rojo: el aviso llega a donde se mira, la partitura. */
  let flash = $state(false);
  let flashTimer = 0;
  /** Con metrónomo, al terminar: el nombre de cada nota que se tocó mal («mano:índice»). */
  let resultNames = $state(new Map<string, string>());
  // svelte-ignore state_referenced_locally
  const meter = piece.meter;
  const totalBeats = hands[0].reduce((a, n) => a + n.beats, 0);
  // Pulso en que empieza cada compás (el compás puede cambiar a mitad de la pieza).
  // svelte-ignore state_referenced_locally
  const barStarts = measureStarts(piece.measures);
  const barAt = (b: number) => measureAt(barStarts, b);
  // Dónde empieza cada compás dentro de cada mano, para volver a agrupar las notas.
  // svelte-ignore state_referenced_locally
  const measureSizes = [piece.measures.map((m) => m.length), chordPart ? chordPart.sizes : (piece.left ?? []).map((m) => m.length)];
  const hasDynamics = hands[0].some((n) => n.dynamic || n.hairpinStart);

  type NoteState = 'todo' | 'ok' | 'slip' | 'off' | 'bad';
  let states: NoteState[][] = $state(hands.map((h) => h.map(() => 'todo')));
  let ev = $state(0);
  /** Notas del momento actual que ya están pulsadas (modo libre). */
  let pressed: number[] = $state([]);
  let wrongKey: number | null = $state(null);
  /** La nota equivocada, en la partitura junto a la que tocaba (la de la mano más cercana a lo que sonó). */
  let ghost = $state<{ hand: number; index: number; key: string } | null>(null);
  let distanceHint: Hint | null = $state(null);
  /** Con metrónomo, al terminar: lo que se tocó mal (o de más), en rojo junto a la nota («mano:índice» → tecla). */
  let resultGhosts = $state(new Map<string, string>());
  /** Fallos seguidos en el momento de ahora: sin teclado, los nombres solo a partir del segundo. */
  let misses = $state(0);
  let errors = $state(0);
  // svelte-ignore state_referenced_locally
  let phase: 'prepare' | 'ready' | 'counting' | 'playing' | 'result' = $state(
    prepare ? 'prepare' : tempo ? 'ready' : 'playing',
  );
  let beat: number | null = $state(null);
  /** Pulso dentro del compás (en la cuenta previa, contando desde el final). */
  const inBar = $derived(beat === null ? null : beat < 0 ? ((beat % meter) + meter) % meter : beat - barStarts[barAt(beat)]);
  let summary: { correct: boolean; lines: string[] } | null = $state(null);
  let slipped = new Set<number>();
  let velocities: (number | undefined)[] = [];
  let sources = new Set<string>();
  let played: Played[] = [];
  let track: ClickTrack | null = null;
  /** Números de conteo: los de la lección (figura nueva) o los que pida el alumno (y entonces cuentan como ayuda). */
  const showCounts = $derived(!(memory && !summary) && settings.counts);
  $effect(() => {
    // En la práctica, las ayudas son gratis: es para aprender.
    if (showCounts && !help.lessonCounts && !summary && !practicing) help.usedCounts = true;
  });

  /** Al instante (con metrónomo): cuándo entró cada nota, mientras se toca. Se borra un compás después. */
  const showInstant = $derived(tempo && instantAllowed && !memory && settings.instant);
  let instant = $state(new Map<string, { dx: number; tone: Timing['tone']; key: string; beat: number }>());
  let instantTaken = new Set<number>();
  let instantExpected: { time: number; midi: number; accepts?: (m: number) => boolean; hand: number; index: number; beat: number }[] = [];
  $effect(() => {
    if (showInstant && (phase === 'counting' || phase === 'playing')) help.usedInstant = true;
  });
  function prepareInstant(t: ClickTrack) {
    instant = new Map();
    instantTaken = new Set();
    instantExpected = [];
    for (const e of events) {
      const time = t.startPerf + e.beat * t.beatMs;
      for (const midi of exactOf(e)) {
        const r = e.refs.find((r) => hands[r.hand][r.index].midis.includes(midi));
        if (r) instantExpected.push({ time, midi, hand: r.hand, index: r.index, beat: e.beat });
      }
      const sym = symbolOf(e);
      if (sym === null) continue;
      // Acorde de cifrado: vale cualquier posición; una nota esperada por cada tecla del acorde escrito.
      const r = e.refs.find((r) => r.hand === 1)!;
      const role = roleOf(e);
      for (const midi of hands[1][r.index].midis)
        instantExpected.push({ time, midi, accepts: (m) => roleAccepts(sym, role, m), hand: 1, index: r.index, beat: e.beat });
    }
  }
  function instantNote(p: Played) {
    if (!showInstant || !track) return;
    const h = instantHit(instantExpected, instantTaken, p, track.beatMs);
    if (!h) return;
    instantTaken.add(h.k);
    const x = instantExpected[h.k];
    const n = hands[x.hand][x.index];
    const key = vexSpelled(n.ottava ? p.midi - 12 : p.midi, keyFlats(piece.key ?? 'C'));
    const id = `${x.hand}:${x.index}`;
    const prev = instant.get(id);
    // En un acorde, la peor de sus teclas.
    const rank = { ok: 0, off: 1, bad: 2 };
    if (prev && rank[prev.tone] >= rank[h.tone]) return;
    instant = new Map(instant).set(id, { dx: h.delta / track.beatMs, tone: h.tone, key, beat: x.beat });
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

  function scoreFor(hand: number): ScoreNote[][] {
    const notes = hands[hand];
    const current = new Set(
      !tempo && phase === 'playing' && ev < events.length
        ? events[ev].refs.filter((r) => r.hand === hand).map((r) => r.index)
        : [],
    );
    const out: ScoreNote[][] = [];
    let k = 0;
    for (const size of measureSizes[hand]) {
      out.push(
        notes.slice(k, k + size).map((n, j) => ({
          keys: n.vexes.length ? n.vexes : [n.vex],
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
          rest: n.midi === null,
          hidden: n.hidden,
          // Si la melodía la canta la app, su digitación sobra.
          above: hand === 0 && n.finger && !sing && showFingers ? String(n.finger) : undefined,
          below: (() => {
            const finger = hand === 1 && n.finger && showFingers ? String(n.finger) : undefined;
            // La respuesta, en la partitura: al segundo fallo, el nombre de cada nota de ahora (no en los acordes
            // de cifrado, que ya llevan su letra); al terminar con metrónomo, el de las notas equivocadas.
            const reveal = current.has(k + j) && wrongKey !== null && misses >= 2 && settings.revealAnswer && !(chordPart && hand === 1) && !(sing && hand === 0);
            const name = reveal ? refName({ hand, index: k + j }) : resultNames.get(`${hand}:${k + j}`);
            return name ? (finger ? `${finger} · ${name}` : name) : finger;
          })(),
          dynamic: n.dynamic,
          hairpinStart: n.hairpinStart,
          hairpinEnd: n.hairpinEnd,
          tie: n.tie,
          // La continuación de una ligadura no se toca: lleva el color de su nota.
          // La nota de ahora, tuya o del ejemplo, lleva el mismo fondo fosforito.
          highlight: demo.tags.has(`${hand}:${n.tied ? k + j - 1 : k + j}`) || (!n.tied && current.has(k + j)),
          ghost: ghost && ghost.hand === hand && ghost.index === k + j ? ghost.key : resultGhosts.get(`${hand}:${k + j}`),
          timing: (() => {
            const t = instant.get(`${hand}:${k + j}`);
            // Visible hasta un compás después de su momento.
            if (!t || beat === null || t.beat <= beat - meter) return undefined;
            return { key: t.key, dx: t.dx, tone: t.tone };
          })(),
          color: (() => {
            if (current.has(k + j)) {
              if (flash) return COLORS.bad;
              // En un acorde, cada nota se pinta de verde en cuanto sus teclas están pulsadas: se ve cuál falta.
              if (n.midis.length && n.midis.every((m) => pressed.includes(m))) return COLORS.ok;
            }
            return n.tied ? COLORS[states[hand][k + j - 1]] : COLORS[states[hand][k + j]];
          })(),
          chord: hand === 0 ? chordAtNote.get(k + j)?.symbol : undefined,
          chordColor: hand === 0 ? chordColor(k + j) : undefined,
        })),
      );
      k += size;
    }
    return out;
  }

  /** El cifrado se pinta como su acorde: verde si salió, rojo o naranja si no. */
  function chordColor(note: number): string | undefined {
    const ref = chordAtNote.get(note)?.ref;
    return ref === null || ref === undefined ? undefined : COLORS[states[1][ref]];
  }

  const long = $derived(piece.measures.length > 8);
  /** Pantalla baja: un solo sistema a la vez, más grande (la partitura avanza al tocar). */
  let innerHeight = $state(typeof window === 'undefined' ? 1000 : window.innerHeight);
  const short = $derived(innerHeight < 820);

  const upper = $derived.by(() => scoreFor(0));
  /** La voz, con su letra: no se toca; se ilumina cuando la canta la app. */
  const vocalScore = $derived.by((): ScoreNote[][] | undefined => {
    if (!piece.vocal) return undefined;
    let k = 0;
    return piece.vocal.map((m) =>
      m.map((n) => {
        const i = k++;
        return {
          keys: n.vexes.length ? n.vexes : [n.vex],
          duration: n.duration,
          dotted: n.dotted,
          triplet: n.triplet,
          tuplet: n.tuplet,
          fermata: n.fermata,
          grace: n.grace,
          rest: n.midi === null,
          hidden: n.hidden,
          tie: n.tie,
          lyric: n.lyric,
          highlight: demo.tags.has(`2:${n.tied ? i - 1 : i}`),
        };
      }),
    );
  });
  const lower = $derived.by(() => (piece.left ? scoreFor(1) : undefined));

  // Si la app canta, las teclas de ayuda son solo las del acorde.
  const keysOf = (e: ChordEvent) => (sing ? e.refs.filter((r) => r.hand === 1).flatMap((r) => hands[1][r.index].midis) : e.midis);
  const firstNotes = events[0] ? keysOf(events[0]) : [];
  /** "derecha Mi4 · izquierda Do3 + Mi3 + Sol3" */
  /** Lo que tocas tú en un momento: si la app canta la melodía, solo el acorde. */
  const yours = (e: ChordEvent) => e.refs.filter((r) => !sing || r.hand === 1);
  const firstByHand = (events[0] ? yours(events[0]) : [])
    .map((r) => {
      const names = refName(r);
      // Una mano sola (un fragmento con acordes): sin decir cuál.
      return piece.left ? `${r.hand === 0 ? 'derecha' : 'izquierda'} ${names}` : names;
    })
    .join(' · ');

  /**
   * La digitación de una edición (Mutopia) se muestra a petición («Ver dedos»): se estudia antes de tocar.
   * En las piezas de las primeras etapas los dedos son parte de la lección y se ven siempre.
   */
  // svelte-ignore state_referenced_locally
  const edition = /Mutopia/.test(piece.source);
  const hasFingers = edition && hands.some((h) => h.some((n) => n.finger));
  const showFingers = $derived(!edition || settings.fingering);
  /** Mientras suena el ejemplo: el dedo de cada tecla que suena. */
  const demoFingers = $derived.by((): Record<number, number> => {
    const f: Record<number, number> = {};
    // Al escuchar se ve siempre: solo se mira, no se lee.
    for (const tag of demo.tags) {
      const [h, i] = tag.split(':').map(Number);
      const n = hands[h]?.[i];
      if (n?.finger && n.midi !== null && !(h === 0 && sing)) f[n.midi] = n.finger;
    }
    return f;
  });

  const marks = $derived.by((): Record<number, Mark> => {
    const m: Record<number, Mark> = {};
    if (rote && !tempo && phase === 'playing' && ev < events.length)
      for (const n of keysOf(events[ev])) if (!pressed.includes(n)) m[n] = 'target';
    // Ayuda solo tras un fallo: se marcan las notas que faltan del momento actual.
    if (wrongKey !== null) {
      // Al colocar las manos, se marcan enseguida; tocando, al segundo fallo (como en todos los ejercicios).
      const reveal = misses >= 2 && settings.revealAnswer;
      const target = phase === 'prepare' || phase === 'ready' ? firstNotes : !tempo && ev < events.length && reveal ? keysOf(events[ev]) : [];
      for (const n of target) if (!pressed.includes(n)) m[n] = 'target';
      m[wrongKey] = 'wrong';
    }
    for (const n of pressed) m[n] = 'correct';
    return m;
  });

  // --- Preparación: colocar las manos tocando las primeras notas ---

  function prepareNote(midi: number) {
    if (!events[0] || !accepts(events[0], midi)) {
      wrongKey = midi;
      return;
    }
    if (!pressed.includes(midi)) pressed = [...pressed, midi];
    if (complete(events[0], pressed)) {
      pressed = [];
      wrongKey = null;
      // Con metrónomo, las manos ya están en su sitio: arranca la cuenta (sin ir a la tableta).
      if (tempo) {
        phase = 'ready';
        start();
      } else {
        phase = 'playing';
        singPickup();
      }
    }
  }

  // --- A tu ritmo ---

  /** El último momento completado y cuándo: las notas de un acorde no llegan a la vez del todo. */
  let lastDone: { e: ChordEvent; at: number } | null = null;
  /** Margen para el resto de un acorde que ya se dio por completo (con dos notas, en el vals o el bolero). */
  const CHORD_SPREAD_MS = 120;

  function freeNote(midi: number, velocity: number) {
    if (ev >= events.length) return;
    const e = events[ev];
    // La tercera nota de un acorde que ya se completó con dos es de ese acorde, no del momento siguiente.
    if (lastDone && performance.now() - lastDone.at < CHORD_SPREAD_MS && accepts(lastDone.e, midi)) return;
    if (accepts(e, midi)) {
      if (!pressed.includes(midi)) pressed = [...pressed, midi];
      for (const r of e.refs) if (r.hand === 0 && hands[0][r.index].midis[0] === midi) velocities[r.index] = velocity;
      if (complete(e, pressed)) {
        for (const r of e.refs) states[r.hand][r.index] = slipped.has(ev) ? 'slip' : 'ok';
        pressed = [];
        wrongKey = null;
        ghost = null;
        misses = 0;
        lastDone = { e, at: performance.now() };
        ev++;
        if (singing) singFrom(e.beat, events[ev]?.beat ?? totalBeats);
        if (ev >= events.length) {
          if (practicing) endPractice(true);
          else finishFree();
        }
      }
    } else {
      if (!slipped.has(ev)) errors++;
      slipped.add(ev);
      for (const r of e.refs) states[r.hand][r.index] = 'slip';
      wrongKey = midi;
      misses++;
      flash = true;
      clearTimeout(flashTimer);
      flashTimer = window.setTimeout(() => (flash = false), 450);
      // La nota que tocaba más cerca de la que sonó: ahí va la roja (con la octava escrita si va bajo 8va).
      let best: { hand: number; index: number; d: number } | null = null;
      for (const r of e.refs) {
        if (sing && r.hand === 0) continue;
        const n = hands[r.hand][r.index];
        for (const m of n.midis) {
          const d = Math.abs(m - midi);
          if (!best || d < best.d) best = { hand: r.hand, index: r.index, d };
        }
      }
      distanceHint = null;
      if (best) {
        const n = hands[best.hand][best.index];
        const written = n.ottava ? midi - 12 : midi;
        ghost = { hand: best.hand, index: best.index, key: vexSpelled(written, keyFlats(piece.key ?? "C")) };
        distanceHint = hintFor(best.hand, best.index, midi);
      }
    }
  }

  /** Compás de cada nota de cada mano (para la clave, si cambia). */
  // svelte-ignore state_referenced_locally
  const measureOfNote = [piece.measures, piece.left ?? []].map((ms) => ms.flatMap((m, i) => m.map(() => i)));
  /**
   * Tras un fallo, leer por distancias desde la nota anterior de esa mano (si es una sola nota) o desde una nota
   * guía. No al transportar (se lee una cosa y se toca otra), ni de memoria, ni por imitación, ni en el cifrado.
   */
  function hintFor(hand: number, index: number, played: number): Hint | null {
    if (shift || memory || rote || (hand === 1 && chordPart)) return null;
    const n = hands[hand][index];
    // La nota del acorde más cercana a la tocada.
    const k = n.midis.reduce((a, m, j) => (Math.abs(m - played) < Math.abs(n.midis[a] - played) ? j : a), 0);
    const oct = (x: PieceNote) => (x.ottava ? 12 : 0);
    const clefNow = (hand === 0 ? piece.rightClefs : piece.leftClefs)?.[measureOfNote[hand][index]] ?? (hand === 0 ? piece.clef : 'bass');
    let p = index - 1;
    while (p >= 0 && (hands[hand][p].midi === null || hands[hand][p].tied)) p--;
    const prev = p >= 0 ? hands[hand][p] : null;
    const prevClef = p >= 0 ? ((hand === 0 ? piece.rightClefs : piece.leftClefs)?.[measureOfNote[hand][p]] ?? (hand === 0 ? piece.clef : 'bass')) : null;
    const from = prev && prev.midis.length === 1 && n.midis.length === 1 && prevClef === clefNow ? { midi: prev.midis[0] - oct(prev), vex: prev.vexes[0] } : null;
    return readingHint({ midi: n.midis[k] - oct(n), vex: n.vexes[k] }, played - oct(n), clefNow, from);
  }

  function finishFree() {
    const lines = [
      errors === 0 ? 'Sin notas equivocadas.' : `${errors} momento${errors > 1 ? 's' : ''} con alguna nota equivocada.`,
    ];
    if (errors > 0 && errors <= maxErrors) lines.push('Se permite algún tropiezo, siempre que sigas adelante.');
    end(errors <= maxErrors, lines);
  }

  /** Fin de la práctica (o se salta): ahora, con metrónomo; las primeras notas arrancan la cuenta. */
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
    singPickup();
  }

  function restartFree() {
    lastDone = null;
    states = hands.map((h) => h.map(() => 'todo'));
    ev = 0;
    errors = 0;
    pressed = [];
    slipped = new Set();
    velocities = [];
    wrongKey = null;
    ghost = null;
    misses = 0;
  }

  // --- Con metrónomo ---

  function start() {
    if (phase !== 'ready' || bpm === null) return;
    demo.stop();
    phase = 'counting';
    played = [];
    track = startClickTrack({
      bpm,
      beatsPerMeasure: meter,
      countIn: meter,
      downbeats: piece.times ? barStarts : undefined,
      beats: totalBeats,
      onBeat: (b) => {
        beat = b;
        if (b >= 0) phase = 'playing';
      },
    });
    prepareInstant(track);
    timer = window.setTimeout(finishTempo, track.endPerf - performance.now() + windows(track.beatMs).match);
    // La voz canta a tempo con el metrónomo, aunque toques.
    if (singing) demo.play(voice, bpm, { startAt: track.startPerf, keep: true });
  }

  function finishTempo() {
    if (!track) return;
    const t = track;
    // Una nota esperada por cada tecla de cada momento.
    type Ref = { hand: number; index: number };
    const expected: { time: number; midi: number; refs: Ref[] }[] = [];
    const early = t.startPerf - windows(t.beatMs).match;
    const used = new Set<number>();
    events.forEach((e) => {
      const time = t.startPerf + e.beat * t.beatMs;
      const sym = symbolOf(e);
      const exact = exactOf(e);
      for (const midi of exact)
        expected.push({ time, midi, refs: e.refs.filter((r) => hands[r.hand][r.index].midis.includes(midi)) });
      if (sym === null) return;
      // Acorde de cifrado: vale la posición que se tocó. Se toman las teclas del acorde que sonaron cerca de su
      // momento; si falta alguna nota, se espera la de la posición de Do (y saldrá como no tocada).
      const ref = e.refs.find((r) => r.hand === 1)!;
      const near = played
        .map((p, k) => ({ p, k }))
        .filter(({ p, k }) => !used.has(k) && Math.abs(p.time - time) <= windows(t.beatMs).match && !exact.includes(p.midi) && roleAccepts(sym, roleOf(e), p.midi));
      const role = roleOf(e);
      // Quebrado: una sola nota, la más cercana a su tiempo que cumpla (la fundamental, al empezar el acorde).
      const many = MANY_KEYS.includes(role);
      const fits = many ? near : near.filter(({ p }) => roleCovered(sym, role, [p.midi]));
      const pick = many ? fits : fits.sort((a, b) => Math.abs(a.p.time - time) - Math.abs(b.p.time - time)).slice(0, 1);
      const chosen = pick.map(({ p, k }) => {
        used.add(k);
        return p.midi;
      });
      const voicing = roleCovered(sym, role, chosen) ? (many ? [...new Set(chosen)] : chosen) : hands[1][ref.index].midis;
      for (const midi of voicing) expected.push({ time, midi, refs: [ref] });
    });
    expected.sort((a, b) => a.time - b.time);
    const r = evaluateTiming(
      expected.map((x) => x.time),
      played.filter((p) => p.time >= early),
      { beatMs: t.beatMs, pitches: expected.map((x) => x.midi) },
    );
    const rank: Record<NoteState, number> = { todo: 0, ok: 1, off: 2, slip: 2, bad: 3 };
    const next: NoteState[][] = hands.map((h) => h.map(() => 'todo'));
    velocities = [];
    r.hits.forEach((h, k) => {
      const x = expected[k];
      const st: NoteState = h.status === 'perfect' || h.status === 'good' ? 'ok' : h.status === 'off' ? 'off' : 'bad';
      for (const ref of x.refs) {
        if (rank[st] > rank[next[ref.hand][ref.index]]) next[ref.hand][ref.index] = st;
        if (ref.hand === 0 && h.status !== 'miss' && h.status !== 'wrong') velocities[ref.index] = h.velocity;
      }
    });
    states = next;
    // En la partitura: la nota equivocada en su altura y las de más junto a la nota más cercana en el tiempo.
    const flats = keyFlats(piece.key ?? 'C');
    const ghosts = new Map<string, string>();
    const put = (ref: Ref | undefined, midi: number) => {
      if (!ref || ghosts.has(`${ref.hand}:${ref.index}`)) return;
      const n = hands[ref.hand][ref.index];
      ghosts.set(`${ref.hand}:${ref.index}`, vexSpelled(n.ottava ? midi - 12 : midi, flats));
    };
    r.hits.forEach((h, k) => h.status === 'wrong' && h.played !== undefined && put(expected[k].refs[0], h.played));
    const names = new Map<string, string>();
    r.hits.forEach((h, k) => {
      const ref = expected[k].refs[0];
      if (h.status === 'wrong' && ref && !(chordPart && ref.hand === 1)) names.set(`${ref.hand}:${ref.index}`, refName(ref));
    });
    resultNames = names;
    for (const p of r.extras) {
      const near = expected.reduce((a, b) => (Math.abs(b.time - p.time) < Math.abs(a.time - p.time) ? b : a), expected[0]);
      if (near && Math.abs(near.time - p.time) < t.beatMs) put(near.refs[0], p.midi);
    }
    resultGhosts = ghosts;
    instant = new Map();
    const wrong = r.hits.filter((h) => h.status === 'wrong').length;
    const missed = r.hits.filter((h) => h.status === 'miss').length;
    const onTime = r.hits.filter((h) => h.status === 'perfect' || h.status === 'good').length;
    const correct = wrong === 0 && missed === 0 && r.score >= 0.8 && r.extras.length <= 1;
    const lines = [`${onTime}/${expected.length} notas a tiempo.`];
    if (wrong) lines.push(`${wrong} nota${wrong > 1 ? 's' : ''} equivocada${wrong > 1 ? 's' : ''} (en rojo, lo que tocaste).`);
    if (r.extras.length) lines.push(`${r.extras.length} nota${r.extras.length > 1 ? 's' : ''} de más.`);
    const tip = timingTip(r);
    if (tip) lines.push(tip);
    if (missed) lines.push('Si se te escapa una mano, practica cada mano sola a tu ritmo y vuelve a juntarlas.');
    beat = null;
    end(correct, lines);
  }

  // --- Dinámica (mano derecha, donde están escritas las marcas) ---

  function dynamicsLines(): { ok: boolean; lines: string[] } {
    if (!hasDynamics) return { ok: true, lines: [] };
    if (!sources.has('midi'))
      return { ok: true, lines: ['La dinámica solo se evalúa con el piano conectado (el teclado del ordenador no mide la fuerza).'] };
    const vs = velocities.filter((v): v is number => v !== undefined);
    if (vs.length > 1 && Math.max(...vs) === Math.min(...vs))
      return {
        ok: true,
        lines: ['Todas las notas llegaron con la misma fuerza: revisa que la sensibilidad al tacto (Touch Response) esté activada.'],
      };
    const checks = evaluateDynamics(hands[0], velocities);
    const ok = checks.every((c) => c.ok);
    return { ok, lines: checks.map((c) => `${c.ok ? '✓' : '✗'} ${c.label}: ${c.detail}.`) };
  }

  /** Compases con algún error, para ofrecer arreglarlos. */
  let badMeasures: number[] = $state([]);
  /** Compás que se toca ahora, para que la partitura avance sola en las piezas largas. */
  /** Escuchar cómo suena, con las dos manos, iluminando cada nota en la partitura y en el teclado. */
  // svelte-ignore state_referenced_locally
  const demoList = demoEvents(piece.vocal ? [...hands, vocalNotes] : hands);
  /** La voz que canta la app (la melodía, o la línea de la voz), y a qué velocidad la canta cuando vas a tu ritmo. */
  // svelte-ignore state_referenced_locally
  const voice = demoList.filter((e) => e.tag.startsWith(piece.vocal ? '2:' : '0:'));
  /** ¿Canta la app mientras tocas? Al acompañar desde el cifrado o en una canción para piano y voz. */
  // svelte-ignore state_referenced_locally
  const singing = sing || !!piece.vocal;
  // svelte-ignore state_referenced_locally
  const singBpm = bpm ?? (meter === 3 ? 96 : 84);
  /** A tu ritmo: canta desde un pulso hasta el siguiente acorde que te toca. */
  function singFrom(from: number, to: number) {
    const part = voice.filter((e) => e.beat >= from - 1e-6 && e.beat < to - 1e-6).map((e) => ({ ...e, beat: e.beat - from }));
    if (part.length) demo.play(part, singBpm, { from });
  }
  /** La anacrusa: lo que canta la voz antes del primer acorde. */
  function singPickup() {
    if (singing && !tempo && events[0] && events[0].beat > 0) singFrom(0, events[0].beat);
  }
  const demoBeat = $derived(demo.playing && demo.last ? (demoList.find((e) => e.tag === demo.last)?.beat ?? null) : null);
  const follow = $derived(
    demoBeat !== null
      ? barAt(demoBeat)
      : // Al terminar, la partitura vuelve al primer compás con errores.
        summary && badMeasures.length
      ? badMeasures[0]
      : tempo
      ? barAt(Math.max(0, beat ?? 0))
      : barAt(events[Math.min(ev, events.length - 1)]?.beat ?? 0),
  );

  function end(correct: boolean, lines: string[]) {
    const dyn = dynamicsLines();
    summary = { correct: correct && dyn.ok, lines: [...lines, ...dyn.lines] };
    const bad = new Set<number>();
    states.forEach((hand, h) => {
      let k = 0;
      measureSizes[h].forEach((size, m) => {
        for (let j = k; j < k + size; j++) if (hand[j] === 'slip' || hand[j] === 'off' || hand[j] === 'bad') bad.add(m);
        k += size;
      });
    });
    badMeasures = [...bad].sort((x, y) => x - y);
    phase = 'result';
    onanswer(summary.correct);
    if (settings.sounds) feedbackSound(summary.correct);
    if (autoNext && summary.correct) timer = window.setTimeout(onnext, 900);
  }

  const canListen = $derived(
    summary !== null ||
      (demoFirst && !memory && (phase === 'prepare' || phase === 'ready' || (phase === 'playing' && !tempo && ev === 0))),
  );
  function listen(slow = false) {
    demo.play(demoList, (bpm ?? 72) * (slow ? 0.7 : 1));
  }

  function onNote(e: NoteEvent) {
    if (e.type !== 'on') return;
    // Antes de empezar, el primer acorde completo coloca las manos (y con metrónomo, arranca la cuenta).
    if (phase === 'prepare' || phase === 'ready') return prepareNote(e.midi);
    sources.add(e.source);
    if (!tempo && phase === 'playing') freeNote(e.midi, e.velocity);
    else if (tempo && (phase === 'counting' || phase === 'playing')) {
      const p = { time: e.time - settings.latencyMs, midi: e.midi, velocity: e.velocity };
      played.push(p);
      instantNote(p);
    }
  }

  onMount(() => {
    const unsub = input.subscribe(onNote);
    // Sin preparación, se empieza tocando: si la voz entra antes que el piano (anacrusa), la canta primero,
    // como quien canta antes de que entre el piano.
    const pickup = phase === 'playing' ? window.setTimeout(singPickup, 700) : undefined;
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
      clearTimeout(pickup);
      clearTimeout(auto);
      clearTimeout(flashTimer);
      track?.stop();
      stopScheduled();
      demo.stop();
    };
  });
  const MEMORY_TIP =
    'Toca sin mirar la partitura: así compruebas que la sabes de verdad. Si te pierdes, sigue desde donde te acuerdes; al terminar verás la partitura con tus fallos.';
</script>

<svelte:window bind:innerHeight />

<div class="ex-stage">
  {#if banner}<p class="ex-banner">{banner}</p>{/if}
  <!-- Compacto: título e instrucción en una línea; el alto es para la partitura y el teclado. -->
  <p class="ex-head"><strong>{piece.title}</strong><span>{subtitle}</span></p>
  <!-- Botones de acción, en la cabecera de la lección (junto a la barra de progreso). -->
  <div class="header-actions" use:toHeader>
    {#if phase === 'ready'}<button class="primary" onclick={start}>Empezar</button>{/if}
    {#if practicing}
      <button class="secondary" onclick={() => endPractice(false)} title="También con la tecla más aguda del piano (Do8) o Enter">Saltar práctica</button>
    {/if}
    {#if canListen}<DemoButtons onlisten={listen} fingers={hasFingers} />{/if}
    {#if !tempo && !summary}<PulseToggle bpm={60} {meter} />{/if}
    {#if !(memory && !summary)}<CountsToggle />{/if}
    {#if tempo && instantAllowed && !memory && !summary}<InstantToggle />{/if}
    <ScoreViewToggle />
    <KeyboardToggle />
    <FullscreenButton />
    {#if summary && !(autoNext && summary.correct)}
      <button class="primary" onclick={onnext} title="También con la tecla más aguda del piano (Do8) o Enter">{summary.correct ? 'Continuar' : (retryLabel ?? 'Continuar')}</button>
    {/if}
  </div>
  {#if retry}<p class="ex-retry">Repaso de un fallo</p>{/if}

  {#if memory && !summary}
    <div class="memory" aria-live="polite">
      <strong>De memoria</strong>
      <span>{MEMORY_TIP}</span>
    </div>
  {:else}
  <div class="score-box">
    <Score
      measures={upper}
      {lower}
      vocal={vocalScore}
      clef={piece.left ? 'treble' : piece.clef}
      clefs={piece.rightClefs}
      lowClefs={piece.leftClefs}
      {meter}
      time={piece.time}
      keySig={piece.key}
      keys={piece.keys}
      times={piece.times}
      expression={piece.expression}
      page={settings.scoreView === 'page'}
      line={settings.scoreView === 'line'}
      clock={scoreClock}
      counts={showCounts}
      {follow}
      firstMeasure={piece.firstMeasure ?? 1}
      numbers={piece.numbers}
      continued={piece.continued}
      maxWidth={1600}
      maxVh={60}
    />
  </div>
  {/if}

  {#if tempo}
    <div class="beats" aria-hidden="true">
      {#each Array(meter) as _, i (i)}
        <span class:active={inBar === i} class:count={beat !== null && beat < 0}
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
        <span>Tocaste {noteName(wrongKey)}. {settings.hideKeyboard ? `Las primeras notas: ${firstByHand}.` : 'Las primeras notas están marcadas en el teclado.'}</span>
      {:else}
        <span class="ex-next">Coloca las manos tocando las primeras notas: {firstByHand}.{tempo ? ' Al tocarlas, empieza un compás de cuenta.' : ''}</span>
      {/if}
    {:else if phase === 'ready'}
      {#if practiced}<strong>¡Práctica hecha! Ahora, con metrónomo: esta vuelta es la que cuenta.</strong>{/if}
      {#if wrongKey !== null}
        <span>Tocaste {noteName(wrongKey)}. Las primeras notas: {firstByHand}.</span>
      {:else}
        <span class="ex-next">Toca las primeras notas ({firstByHand}) y empieza un compás de cuenta.</span>
      {/if}
      {#if practiceFirst && !memory}<button class="link" onclick={practiceAgain}>Practicar otra vez</button>{/if}
    {:else if phase === 'counting'}
      <span class="big">Prepárate…</span>
    {:else if phase === 'playing' && tempo}
      <span class="big">¡Ahora!</span>
    {:else if phase === 'playing'}
      {#if wrongKey !== null && (misses < 2 || !settings.revealAnswer)}
        {#if distanceHint}<strong class="hint-title">{distanceHint.title}</strong><span class="hint-detail">{distanceHint.detail}</span>{:else}<strong>Esa no: la roja es la que tocaste. Compárala con la nota resaltada y vuelve a leer.</strong>{/if}
      {:else if wrongKey !== null}
        <strong>
          Tocaste {noteName(wrongKey)}. {sing ? 'Aquí va:' : 'Aquí van'} {yours(events[ev]).map(refName).join(' y ')}.
        </strong>
      {:else if practicing && ev === 0}
        <span class="ex-next">Práctica (no cuenta): a tu ritmo, sin metrónomo, solo cuentan las notas. Después la tocarás con metrónomo.</span>
      {:else if ev < events.length && symbolOf(events[ev])}
        <span class="ex-next">{chordPrompt(events[ev])}</span>
      {:else if ev < events.length && events[ev].midis.length > 1}
        <span class="ex-next">Toca a la vez: {events[ev].midis.length} notas{memory ? "" : ", las resaltadas"}.</span>
      {:else}
        <span class="ex-next"
          >{ev === 0
            ? practicing
              ? 'Práctica (no cuenta): a tu ritmo, sin metrónomo, solo cuentan las notas. Después la tocarás con metrónomo.'
              : 'Solo cuentan las notas, no el tiempo: tómate el que necesites en cada una.'
            : `${practicing ? 'Práctica: ' : ''}${ev}/${events.length}`}</span
        >
      {/if}
      {#if ev > 0}<button class="link" onclick={restartFree}>Empezar de nuevo</button>{/if}
    {:else if summary}
      <strong>{summary.correct ? '¡Superado!' : autoNext ? 'Todavía no.' : 'Casi. Volverá al final de la lección.'}</strong>
      {#each summary.lines as line, i (i)}<span>{line}</span>{/each}
      {#if onfix && badMeasures.length}
        <div class="ex-fix">
          <span>Como haría un profesor: aísla el compás, tócalo lento hasta que salga bien tres veces seguidas y vuelve a unirlo.</span>
          <div class="actions">
            {#each badMeasures.slice(0, 3) as m (m)}
              <button class="secondary" onclick={() => onfix(m)}>🔧 Arreglar compás {barNumber(piece, m)}</button>
            {/each}
          </div>
        </div>
      {/if}
    {/if}
  </div>
</div>

{#if !settings.hideKeyboard}
  <div class="ex-keyboard">
    <Keyboard range={keyRange} {marks} fingers={demoFingers} />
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
  /* Cada punto entero en su columna. */
  .prepare li {
    break-inside: avoid;
  }
</style>
