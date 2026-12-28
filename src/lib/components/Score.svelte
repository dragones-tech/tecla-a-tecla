<script module lang="ts">
  export interface ScoreNote {
    /** Claves de VexFlow ("c/4", "f#/4"). Para ritmo, ["b/4"]. */
    keys: string[];
    /** "w", "h", "q", "8". */
    duration: string;
    dotted?: boolean;
    rest?: boolean;
    color?: string;
    /** Texto encima (digitación). */
    above?: string;
    /** Texto debajo (conteo). */
    below?: string;
    /** Dinámica (pp, p, mp, mf, f, ff) que empieza en esta nota. */
    dynamic?: string;
    /** Empieza una horquilla: < crescendo, > diminuendo. */
    hairpinStart?: '<' | '>';
    /** Termina la horquilla abierta. */
    hairpinEnd?: boolean;
    /** Ligadura de prolongación con la nota siguiente del mismo pentagrama. */
    tie?: boolean;
    /** Silencio invisible (el hueco antes de una anacrusa): ocupa su tiempo, pero no se dibuja. */
    hidden?: boolean;
    /** Marcada con fondo fluorescente, como con un subrayador (la nota que suena en un ejemplo). */
    highlight?: boolean;
    /** Parte de un tresillo: cada tres seguidas llevan el 3 encima. */
    triplet?: boolean;
    /** Grupo irregular: n figuras en el tiempo de m; cada n seguidas llevan el número n encima. */
    tuplet?: [number, number];
    /** Bajo un signo de octava (8va): se escribe una octava más abajo de como suena. */
    ottava?: boolean;
    staccato?: boolean;
    accent?: boolean;
    tenuto?: boolean;
    sforzando?: boolean;
    /** Nota de adorno: se dibuja pequeña, pegada a la nota siguiente (slash = acciaccatura tachada). */
    grace?: 'slur' | 'slash';
    /** Calderón encima (o debajo, en el pentagrama de la izquierda). */
    fermata?: boolean;
    /** Cifrado del acorde que empieza aquí («C», «G7»), encima de todo; con su color si ya se tocó. */
    chord?: string;
    chordColor?: string;
    /** Sílaba de la letra, bajo la nota (pentagrama de la voz). */
    lyric?: string;
    /**
     * La nota que tocaste por error en vez de esta (clave de VexFlow, «d/5»): una cabeza roja semitransparente en su
     * línea o espacio, a la izquierda de la nota que tocaba. Así ves si te fuiste arriba o abajo, y cuánto.
     */
    ghost?: string;
  }
</script>

<script lang="ts">
  import { HIGHLIGHT } from '../colors.ts';
  import {
    Renderer,
    Stave,
    StaveNote,
    StaveHairpin,
    StaveTie,
    StaveConnector,
    Voice,
    Accidental,
    Formatter,
    Beam,
    Dot,
    Annotation,
    Articulation,
    GraceNote,
    GraceNoteGroup,
    AnnotationVerticalJustify,
    BarlineType,
    ModifierPosition,
    VoiceMode,
    PedalMarking,
    Tuplet,
    TextBracket,
    TextBracketPosition,
  } from 'vexflow/bravura';
  import type { Clef } from '../notes.ts';
  import { beatsOf, keyAccidentals } from '../score.ts';

  interface Props {
    measures: ScoreNote[][];
    /** Pentagrama de abajo (clave de Fa), para tocar con las dos manos. Mismos compases que measures. */
    lower?: ScoreNote[][];
    /** null = una sola línea, para ritmo. */
    clef: Clef | null;
    /** Pulsos de negra por compás. Si se da, se dibuja el compás (4/4...). */
    meter?: number;
    /** Cómo se escribe el compás, si no es "N/4" (por ejemplo "C", el compasillo). */
    time?: string;
    keySig?: string;
    /** Armadura de cada compás, si cambia a mitad de la pieza (la pieza entera, como clefs). */
    keys?: string[];
    /** Compás escrito de cada compás, si cambia ("2/4" en un compás suelto). */
    times?: string[];
    /** Compases que continúan el anterior, sin barra ni número (una cadencia larga partida en trozos). */
    continued?: boolean[];
    /** Número que se muestra de cada compás, si no es firstMeasure + índice. */
    numbers?: number[];
    /**
     * Como una hoja: los compases por línea según el ancho, siempre al mismo tamaño (un fragmento corto no se agranda),
     * y con rowsShown sistemas que no se mueven. Al empezar un sistema, el que ya tocaste se cambia por el que viene
     * (como pasar media página): siempre ves lo siguiente sin perder el sitio.
     */
    page?: boolean;
    /**
     * Una sola línea que avanza: el compás que se sigue (`follow`) empieza siempre a la izquierda, junto a la clave
     * y la armadura fijas, y a la derecha todo lo que viene. Al cambiar de compás, la línea se desliza.
     */
    line?: boolean;
    /**
     * En línea: el pulso de la pieza que suena ahora (con decimales), o null. Con reloj (metrónomo, ejemplo), la
     * partitura se desliza al tiempo bajo la línea fija; sin él, de nota en nota hasta la resaltada.
     */
    clock?: () => number | null;
    /** Término escrito encima del primer compás (sostenuto, Allegro...). */
    expression?: string;
    /** Compases por línea; por defecto, todos en una. */
    perLine?: number;
    /** Ancho máximo en pantalla, en px. */
    maxWidth?: number;
    /** Alto máximo, en % del alto de la ventana: en pantallas horizontales, que quepa con el teclado. */
    maxVh?: number;
    /**
     * Sistemas (líneas) visibles a la vez. Si la pieza tiene más, se muestra el sistema del compás `follow`
     * y el siguiente, y la partitura avanza de un sistema en uno: siempre se ve lo que viene.
     */
    rowsShown?: number;
    /** Compás que se está tocando (índice desde 0). */
    follow?: number;
    /** Número del primer compás, para numerar los sistemas (fragmentos de una pieza). */
    firstMeasure?: number;
    /** Clave de cada compás del pentagrama de arriba, si cambia (Hanon: la derecha empieza en clave de Fa). */
    clefs?: Clef[];
    /** Clave de cada compás del pentagrama de abajo, si la izquierda sube a clave de Sol. */
    lowClefs?: Clef[];
    /**
     * Pedal de resonancia bajo el pentagrama de abajo: «Ped.» con su corchete y una muesca en cada nota
     * donde se levanta y se vuelve a pisar (pedal sincopado).
     */
    pedal?: boolean;
    /** Canción para piano y voz: la línea de la voz, con su letra, en un pentagrama encima. Mismos compases. */
    vocal?: ScoreNote[][];
    /**
     * Números de conteo, como en los métodos: cada pulso con su número (1 2 3 4) aunque no empiece nota, y «y» en
     * la mitad del pulso donde empieza una. En 6/8 y 3/8 se cuentan las corcheas; en ¢, las blancas. Con dos manos,
     * una sola fila entre los pentagramas. Con `clock`, el pulso que suena se resalta.
     */
    counts?: boolean;
  }

  let {
    measures,
    lower,
    clef,
    meter,
    time,
    keySig,
    keys,
    times,
    continued,
    numbers,
    page = false,
    line = false,
    clock,
    expression,
    perLine,
    maxWidth = 900,
    maxVh = 52,
    rowsShown,
    follow = 0,
    firstMeasure = 1,
    clefs,
    lowClefs,
    pedal = false,
    vocal,
    counts = false,
  }: Props = $props();
  let host: HTMLDivElement;
  /** Ancho de la página en modo hoja, en unidades del dibujo (lo que cabe en una línea sin apretar las notas). */
  const PAGE_W = 1300;
  /** La nota equivocada: rojo de error, semitransparente (no es parte de la partitura). */
  const GHOST = 'rgba(214, 48, 49, 0.6)';
  /** Escala máxima de la hoja (px por unidad) y ancho mínimo de página: en una pantalla estrecha se encoge. */
  const MAX_SCALE = 0.9;
  const MIN_PAGE_W = 950;
  /** En línea, un solo sistema: puede ir más grande. */
  const LINE_MAX_SCALE = 1.35;
  /** En línea, el ancho mínimo visible (en unidades del dibujo). */
  const LINE_MIN_W = 950;
  /** Tamaño de la caja de la partitura (.score-box), para la hoja: cambia al girar la pantalla. */
  let box = $state<{ w: number; h: number } | null>(null);
  $effect(() => {
    if (!(page || line) || !host) return;
    const el = host.closest('.score-box') as HTMLElement | null;
    if (!el) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const ro = new ResizeObserver(([e]) => {
      clearTimeout(t);
      const { width, height } = e.contentRect;
      t = setTimeout(() => {
        if (!box || Math.abs(box.w - width) > 4 || Math.abs(box.h - height) > 4) box = { w: width, h: height };
      }, box ? 120 : 0);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      clearTimeout(t);
    };
  });

  const INK = '#1f2a44';
  const COUNT_INK = '#4a5878';
  /** Números de conteo dibujados: su pulso en la pieza, lo que dura y su fondo (se enciende con el reloj). */
  let countEls: { beat: number; len: number; bg: SVGRectElement }[] = [];
  const fontsReady = document.fonts.load('30px Bravura');

  // Glifos SMuFL de dinámica, como en las partituras impresas.
  const DYNAMIC_GLYPH: Record<string, string> = {
    pp: '',
    p: '',
    mp: '',
    mf: '',
    f: '',
    ff: '',
  };

  async function draw(ms: ScoreNote[][], low: ScoreNote[][] | undefined) {
    await fontsReady;
    if (!host) return;
    host.innerHTML = '';
    // Compases por sistema: los que pidan; si no, los que quepan sin encoger las notas (una línea de unos 1300 px
    // de ancho natural, con el mismo número de compases en todas).
    const natW = (x: ScoreNote) =>
      Math.max(34, Math.max((x.above ?? '').length, (x.below ?? '').length) * 8 + 10, x.lyric ? (x.lyric.length + 3) * 9 + 6 : 0);
    const natMeasure = (gi: number) =>
      40 +
      Math.max(
        (ms[gi] ?? []).reduce((a, x) => a + natW(x), 0),
        (low?.[gi] ?? []).reduce((a, x) => a + natW(x), 0),
        (vocal?.[gi] ?? []).reduce((a, x) => a + natW(x), 0),
      );
    const grand = !!low && clef !== null;
    const hasDynamics = ms.some((m) => m.some((x) => x.dynamic || x.hairpinStart));
    // Espacio para la digitación encima y para el conteo o la dinámica debajo.
    const top = clef ? 25 + (expression ? 12 : 0) : 0;
    // En el pentagrama doble, la dinámica va entre los dos pentagramas.
    const gap = 95 + (hasDynamics ? 25 : 0) + (counts && low && clef !== null ? 22 : 0);
    // Entre sistemas del pentagrama doble basta con el aire de un pentagrama.
    // Digitación bajo el pentagrama inferior: más aire hasta el sistema siguiente.
    const lowFingers = grand && low!.some((m) => m.some((n) => n.below));
    // Cifrado encima: una franja más, para que no choque con la dinámica de la línea de arriba.
    const hasChords = measures.some((m) => m.some((n) => n.chord));
    // La voz, encima del piano: su pentagrama y la letra debajo.
    const vgap = vocal ? 140 : 0;
    // Bajo un solo pentagrama, los números de conteo necesitan su franja.
    const countsBelow = counts && !grand;
    const textBelow = ms.some((m) => m.some((n) => n.below || n.lyric));
    const rowH =
      (countsBelow ? 26 : 0) +
      vgap +
      (pedal ? 30 : 0) +
      (hasChords ? 30 : 0) +
      (clef ? 135 + (hasDynamics ? 25 : 0) + (grand ? gap - 35 : 0) + (lowFingers ? 30 : 0) : 125);
    // Como hoja, el tamaño de las notas es fijo y lo que cabe depende de la caja: en horizontal, líneas largas y dos
    // sistemas; en vertical, líneas más cortas y más sistemas. Siempre al menos dos, para ver lo que viene.
    let scale = 1;
    let pageW = PAGE_W;
    let fitRows = rowsShown;
    if (line && box) {
      // Un solo sistema: notas más grandes, lo que permita el alto.
      // También por el ancho: que se vean unos cuantos compases por delante (en vertical, notas algo menores).
      scale = Math.min(LINE_MAX_SCALE, box.w / LINE_MIN_W, box.h / (top + 50 + rowH));
      pageW = box.w / scale;
    } else if (page && box) {
      scale = Math.min(MAX_SCALE, box.w / MIN_PAGE_W, box.h / (top + 40 + 2 * rowH));
      pageW = box.w / scale;
      fitRows = Math.max(2, Math.floor((box.h / scale - top - 40) / rowH));
    }
    const autoPer = () => {
      for (let p = ms.length; p > 1; p--) {
        let fits = true;
        for (let i = 0; i < ms.length && fits; i += p) {
          let w = 130 * (pageW / PAGE_W);
          for (let j = i; j < Math.min(i + p, ms.length); j++) w += natMeasure(j);
          if (w > pageW) fits = false;
        }
        // Repartidos por igual: 4 compases en dos líneas son 2 + 2, no 3 + 1.
        if (fits) return Math.ceil(ms.length / Math.ceil(ms.length / p));
      }
      return 1;
    };
    const per = perLine ?? autoPer();
    const allRows: ScoreNote[][][] = [];
    for (let i = 0; i < ms.length; i += per) allRows.push(ms.slice(i, i + per));
    // Ventana de sistemas visibles.
    const shown = fitRows && allRows.length > fitRows ? fitRows : allRows.length;
    const current = Math.floor(follow / per);
    // La ventana de sistemas: el actual arriba y los que siguen debajo (al final de la pieza se quedan los últimos).
    // Como hoja, al pasar al siguiente todo sube deslizándose (ver más abajo).
    const firstRow = Math.max(0, Math.min(current, allRows.length - shown));
    const rowOf = (slot: number): number => firstRow + slot;
    // En línea: del compás anterior (que se va deslizando bajo la clave) hasta llenar el ancho y uno más.
    // En línea: lo ya tocado a la izquierda de la línea fija (un tercio) y lo que viene a la derecha, con margen.
    const followAt = Math.max(0, Math.min(follow, ms.length - 1));
    let lineStart = followAt;
    for (let w = 0; lineStart > 0 && w < pageW * 0.4; ) w += natMeasure(--lineStart) * 1.1;
    let lineEnd = followAt;
    for (let w = 0; lineEnd < ms.length && w < pageW + natMeasure(followAt) * 1.1; lineEnd++) w += natMeasure(lineEnd) * 1.1;
    lineEnd = Math.min(ms.length, lineEnd + 1);
    const rows = line ? [ms.slice(lineStart, lineEnd)] : Array.from({ length: shown }, (_, k) => allRows[rowOf(k)]);
    /** Índice del compás en la pieza entera. */
    const globalIndex = (r: number, i: number) => (line ? lineStart + i : rowOf(r) * per + i);
    /** En línea: cada nota dibujada con su pulso, y el principio y el final de cada compás (para colocar la línea). */
    const linePoints: { beat: number; sn: StaveNote; hl: boolean }[] = [];
    const lineBars: { beat: number; x: number }[] = [];

    /** Clave del pentagrama de arriba en el compás gi, y si cambia respecto al anterior. */
    const clefAt = (gi: number): Clef | null => (clef ? (clefs?.[gi] ?? clef) : null);
    const lowClefAt = (gi: number): Clef => lowClefs?.[gi] ?? 'bass';
    const lowClefChange = (gi: number) => grand && gi > 0 && lowClefAt(gi) !== lowClefAt(gi - 1);
    const clefChange = (gi: number) => (gi > 0 && clefAt(gi) !== clefAt(gi - 1)) || lowClefChange(gi);
    // Armadura y compás de cada compás, y si cambian respecto al anterior.
    const keyAt = (gi: number): string | undefined => keys?.[gi] ?? keySig;
    /** Número del compás al principio de un sistema; ninguno si continúa el anterior. */
    const shownNumber = (gi: number): number | null => (continued?.[gi] && gi > 0 ? null : (numbers?.[gi] ?? firstMeasure + gi));
    /** El compás siguiente continúa este: sin barra al final. */
    const continues = (gi: number) => !!continued?.[gi + 1];
    const timeAt = (gi: number): string => times?.[gi] ?? time ?? `${meter}/4`;
    // Un compás sin medida (cadencia) dura lo que sumen sus notas.
    const notesBeats = (m: ScoreNote[] | undefined) =>
      (m ?? []).filter((x) => !x.grace).reduce((a, x) => a + ({ w: 4, h: 2, q: 1, '8': 0.5, '16': 0.25, '32': 0.125 }[x.duration] ?? 1) * (x.dotted ? 1.5 : 1) * (x.tuplet ? x.tuplet[1] / x.tuplet[0] : x.triplet ? 2 / 3 : 1), 0);
    const beatsAt = (gi: number): number =>
      times?.[gi] === 'free' ? notesBeats(ms[gi]) : times?.[gi] ? beatsOf(times[gi]) : (meter ?? 4);
    /** Pulso en que empieza cada compás. */
    const measureBeat: number[] = [];
    for (let gi = 0, b = 0; gi <= ms.length; gi++) {
      measureBeat.push(b);
      if (gi < ms.length) b += beatsAt(gi);
    }
    const keyChange = (gi: number) => !!clef && gi > 0 && (keyAt(gi) ?? 'C') !== (keyAt(gi - 1) ?? 'C');
    // Tras una cadencia (sin medida) el compás sigue sin volver a escribirse, como en la edición.
    const timeChange = (gi: number) => !!meter && gi > 0 && timeAt(gi) !== timeAt(gi - 1) && timeAt(gi) !== 'free' && timeAt(gi - 1) !== 'free';
    const showTime = (gi: number) => !!meter && timeAt(gi) !== 'free' && (gi === 0 || timeChange(gi));
    /** Ancho de una armadura: unos 10 px por alteración. */
    const keyW = (k: string | undefined) => (k ? Math.max(12 * 3, keyAccidentals(k) * 11 + 8) : 0);
    const lead = (r: number) => {
      const gi = globalIndex(r, 0);
      // En línea, la clave, la armadura y el compás están en la cabecera fija.
      if (line) return 20;
      return 20 + (clef ? 40 : 0) + (clef ? keyW(keyAt(gi)) : 0) + (showTime(gi) ? 30 : 0);
    };
    /** Lo que ocupa al principio del compás: clave, armadura y compás (al principio del sistema, o si cambian). */
    const head = (r: number, i: number) => {
      if (i === 0) return lead(r);
      const gi = globalIndex(r, i);
      return (clefChange(gi) ? 30 : 0) + (keyChange(gi) ? keyW(keyAt(gi - 1)) + keyW(keyAt(gi)) : 0) + (timeChange(gi) ? 30 : 0);
    };
    // Cada nota ocupa al menos lo que mida su texto más largo (nombres como "Do5 (C5)").
    // La letra, con su margen: unos 9 px por letra en Georgia de 16.
    // El cifrado, en negrita de 20: unos 13 px por letra, más el espacio hasta el siguiente.
    const noteW = (x: ScoreNote) =>
      Math.max(
        34,
        Math.max((x.above ?? '').length, (x.below ?? '').length) * 8 + 10,
        x.lyric ? (x.lyric.length + 3) * 9 + 6 : 0,
        x.chord ? x.chord.length * 15 + 36 : 0,
      );
    const sumW = (m: ScoreNote[] | undefined) => (m ?? []).reduce((a, x) => a + noteW(x), 0);
    const rowWidths = rows.map((row, r) =>
      row.map((m, i) => {
        const gi = globalIndex(r, i);
        return 40 + Math.max(sumW(m), grand ? sumW(low![gi]) : 0, sumW(vocal?.[gi])) + head(r, i);
      }),
    );
    // La llave del pentagrama doble se dibuja a la izquierda del pentagrama: necesita margen.
    const left = grand ? 22 : 5;
    // El cifrado del último compás puede salir del pentagrama por la derecha: margen.
    const naturalW = Math.max(...rowWidths.map((ws) => ws.reduce((a, b) => a + b, 0))) + left + 5 + (ms.some((m) => m.some((x) => x.chord)) ? 30 : 0);
    // Como hoja, con varias líneas: todas al ancho de la página, que no cambia al pasarla.
    const W = page && allRows.length > 1 ? Math.max(pageW, naturalW) : naturalW;
    const H = top + rowH * rows.length;
    let fullH = H;
    let y0 = 0;

    const renderer = new Renderer(host, Renderer.Backends.SVG);
    renderer.resize(W, H);
    const ctx = renderer.getContext();

    const drawn: { sn: StaveNote; src: ScoreNote; row: number; staff: number }[] = [];

    /**
     * Barras de corcheas y semicorcheas: notas seguidas dentro del mismo pulso (negra; en 6/8 y 3/8, negra con puntillo).
     * Un silencio o una nota larga cortan la barra.
     */
    function beamGroups(notes: StaveNote[], src: ScoreNote[]): Beam[] {
      const BEATS: Record<string, number> = { w: 4, h: 2, q: 1, '8': 0.5, '16': 0.25, '32': 0.125 };
      // El pulso que agrupa las barras: negra con puntillo en los compases de corcheas de tres en tres (6/8, 9/8,
      // 12/8, 3/8), blanca en alla breve.
      const unit = /^(3|6|9|12)\/8$/.test(time ?? '') ? 1.5 : time === 'C|' ? 2 : 1;
      // Clase de grupo: normal (''), tresillo ('t') o grupo irregular ('4/3'); no se mezclan bajo una barra.
      let groupKind = '';
      const out: Beam[] = [];
      let group: StaveNote[] = [];
      let groupBeat = -1;
      let t = 0;
      const flush = () => {
        if (group.length > 1) out.push(new Beam(group, !!clef));
        group = [];
      };
      src.forEach((n, i) => {
        const len = (BEATS[n.duration] ?? 1) * (n.dotted ? 1.5 : 1) * (n.tuplet ? n.tuplet[1] / n.tuplet[0] : n.triplet ? 2 / 3 : 1);
        const beat = Math.floor((t + 1e-6) / unit);
        const short = len < 1 && !n.rest;
        const kind = n.tuplet ? n.tuplet.join('/') : n.triplet ? 't' : '';
        // Un grupo irregular va entero bajo su barra, aunque cruce el pulso; los demás, por pulsos.
        const sameGroup = group.length > 0 && kind === groupKind && (beat === groupBeat || !!n.tuplet);
        if (!short || !sameGroup) flush();
        if (short) {
          group.push(notes[i]);
          groupBeat = beat;
          groupKind = kind;
        }
        t += len;
      });
      flush();
      return out;
    }

    /**
     * Las notas de adorno salen de la voz (no ocupan tiempo) y se cuelgan de la nota siguiente.
     * Si la nota de ahora es una de adorno, se resalta la nota que adorna.
     */
    function withoutGrace(measure: ScoreNote[]): { main: ScoreNote[]; graces: Map<number, ScoreNote[]> } {
      const main: ScoreNote[] = [];
      const graces = new Map<number, ScoreNote[]>();
      let pending: ScoreNote[] = [];
      for (let n of measure) {
        if (n.grace) {
          pending.push(n);
          continue;
        }
        if (pending.length) {
          graces.set(main.length, pending);
          if (pending.some((g) => g.highlight)) n = { ...n, highlight: true };
          pending = [];
        }
        main.push(n);
      }
      return { main, graces };
    }

    function attachGraces(sn: StaveNote, gs: ScoreNote[], noteClef: string) {
      const notes = gs.map((g) => {
        const gn = new GraceNote({
          keys: g.ottava ? g.keys.map((k) => k.replace(/\/(\d)$/, (_, o) => `/${Number(o) - 1}`)) : g.keys,
          duration: gs.length > 1 ? '16' : '8',
          slash: g.grace === 'slash',
          clef: noteClef,
        });
        const color = g.color ?? INK;
        gn.setStyle({ fillStyle: color, strokeStyle: color });
        return gn;
      });
      const group = new GraceNoteGroup(notes, true);
      if (notes.length > 1) group.beamNotes();
      sn.addModifier(group, 0);
    }

    function makeNotes(measure: ScoreNote[], noteClef: string, row: number, staff: number, graces = new Map<number, ScoreNote[]>()) {
      // Silencio de compás entero: en cualquier compás se escribe con el de redonda, centrado.
      const fullRest = measure.length === 1 && measure[0].rest && !!clef;
      return measure.map((src, k) => {
        const sn = new StaveNote({
          // 8va: la nota suena donde dice keys, pero se escribe una octava más abajo.
          keys: src.ottava ? src.keys.map((k) => k.replace(/\/(\d)$/, (_, o) => `/${Number(o) - 1}`)) : src.keys,
          duration: fullRest ? 'wr' : src.duration + (src.rest ? 'r' : ''),
          alignCenter: fullRest,
          clef: noteClef,
          autoStem: !!clef,
          // En una línea de ritmo, todas las plicas hacia abajo, con el conteo debajo a la misma altura.
          ...(clef ? {} : { stemDirection: -1 }),
        });
        if (src.dotted && !fullRest) Dot.buildAndAttach([sn], { all: true });
        // La digitación (un número del 1 al 5): legible, pero gris y recta, para no confundirla con el 3 de los tresillos.
        const annotation = (t: string) => {
          const a = new Annotation(t);
          if (/^[1-5]$/.test(t)) a.setFont('sans-serif', 16, 'bold').setStyle({ fillStyle: '#7a8194', strokeStyle: '#7a8194' });
          return a;
        };
        if (src.above) sn.addModifier(annotation(src.above).setVerticalJustification(AnnotationVerticalJustify.TOP), 0);
        if (src.below)
          sn.addModifier(annotation(src.below).setVerticalJustification(AnnotationVerticalJustify.BOTTOM), 0);
        // La letra: una anotación invisible, con margen, para que el espaciado le deje sitio; se escribe después,
        // toda a la misma altura.
        if (src.lyric)
          sn.addModifier(
            new Annotation(`\u00a0${src.lyric}\u00a0\u00a0`)
              .setFont('Georgia, serif', 16)
              .setStyle({ fillStyle: 'transparent', strokeStyle: 'transparent' })
              .setVerticalJustification(AnnotationVerticalJustify.BOTTOM),
            0,
          );
        // Articulaciones junto a la cabeza de la nota, del lado contrario a la plica (VexFlow lo decide).
        for (const [on, code] of [[src.staccato, 'a.'], [src.tenuto, 'a-'], [src.accent, 'a>']] as const)
          if (on) sn.addModifier(new Articulation(code).setPosition(ModifierPosition.ABOVE), 0);
        if (src.fermata) sn.addModifier(new Articulation(staff !== 1 ? 'a@a' : 'a@u').setPosition(staff !== 1 ? ModifierPosition.ABOVE : ModifierPosition.BELOW), 0);
        if (src.sforzando)
          sn.addModifier(new Annotation('\uE536').setFont('Bravura', 30).setVerticalJustification(AnnotationVerticalJustify.BOTTOM), 0);
        if (src.dynamic) {
          const dyn = new Annotation(DYNAMIC_GLYPH[src.dynamic] ?? src.dynamic)
            .setFont('Bravura', 30)
            .setVerticalJustification(AnnotationVerticalJustify.BOTTOM);
          sn.addModifier(dyn, 0);
        }
        const color = src.hidden ? 'transparent' : (src.color ?? INK);
        sn.setStyle({ fillStyle: color, strokeStyle: color });
        const gs = graces.get(k);
        if (gs) attachGraces(sn, gs, noteClef);
        drawn.push({ sn, src, row, staff });
        return sn;
      });
    }

    /** Números de conteo de un compás, en la x de cada pulso (interpolada si no empieza ninguna nota ahí). */
    const svgEl = host.querySelector('svg');
    countEls = [];
    function drawCounts(gi: number, vs: { stave: Stave; notes: StaveNote[]; src: ScoreNote[] }[], stave: Stave, staveLow: Stave | null) {
      if (!svgEl) return;
      const t = timeAt(gi);
      const beats = beatsAt(gi);
      // Unidad que se cuenta, en negras: corcheas en x/8, blancas en ¢ y x/2, negras en lo demás.
      const unit = /\/8$/.test(t) ? 0.5 : t === 'C|' || /\/2$/.test(t) ? 2 : 1;
      const r3 = (b: number) => Math.round(b * 1000) / 1000;
      // Dónde empieza cada nota (de cualquier mano), en negras desde el principio del compás.
      const onsets = new Map<number, number>();
      for (const v of vs) {
        let at = 0;
        v.src.forEach((n, k) => {
          if (!onsets.has(r3(at))) onsets.set(r3(at), v.notes[k].getAbsoluteX() + 6);
          at += notesBeats([n]);
        });
      }
      const pts = [...onsets.entries()].sort((a, b) => a[0] - b[0]);
      const end = stave.getX() + stave.getWidth() - 8;
      const xAt = (b: number): number => {
        const exact = onsets.get(r3(b));
        if (exact !== undefined) return exact;
        let prev: [number, number] | null = null;
        let next: [number, number] = [beats, end];
        for (const p of pts) {
          if (p[0] <= b) prev = p;
          else {
            next = p;
            break;
          }
        }
        if (!prev) return next[1];
        // Tras la última nota del compás (una nota larga), los pulsos se reparten al paso medio del compás, no
        // apretados contra la barra.
        if (next[0] === beats) {
          const first = pts[0];
          const pace = prev[0] > first[0] ? (prev[1] - first[1]) / (prev[0] - first[0]) : (end - first[1]) / beats;
          return Math.min(end - 4, prev[1] + (b - prev[0]) * Math.max(30, pace));
        }
        return prev[1] + ((b - prev[0]) / (next[0] - prev[0] || 1)) * (next[1] - prev[1]);
      };
      const y = staveLow
        ? staveLow.getYForLine(0) - 24
        : stave.getYForLine(4) + 34 + (textBelow ? 20 : 0) + (hasDynamics ? 25 : 0);
      const labels: { b: number; text: string; main: boolean }[] = [];
      for (let k = 0; k * unit < beats - 1e-6; k++) {
        labels.push({ b: k * unit, text: String(k + 1), main: true });
        // La «y»: solo con negras o blancas como pulso, y si ahí empieza una nota.
        const half = k * unit + unit / 2;
        if (unit >= 1 && onsets.has(r3(half))) labels.push({ b: half, text: 'y', main: false });
      }
      for (const l of labels) {
        const x = xAt(l.b);
        const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        bg.setAttribute('x', String(x - 11));
        bg.setAttribute('y', String(y - 16));
        bg.setAttribute('width', '22');
        bg.setAttribute('height', '22');
        bg.setAttribute('rx', '5');
        bg.setAttribute('fill', HIGHLIGHT);
        bg.setAttribute('visibility', 'hidden');
        svgEl.appendChild(bg);
        const el = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        el.setAttribute('x', String(x));
        el.setAttribute('y', String(y));
        el.setAttribute('text-anchor', 'middle');
        el.setAttribute('font-family', 'system-ui, sans-serif');
        el.setAttribute('font-size', l.main ? '17' : '15');
        el.setAttribute('font-weight', l.main ? '700' : '400');
        // Con estilo en línea: el dibujo de VexFlow deja un trazo heredado que engorda el texto.
        el.setAttribute('style', `fill: ${COUNT_INK}; stroke: none`);
        el.textContent = l.text;
        svgEl.appendChild(el);
        countEls.push({ beat: measureBeat[gi] + l.b, len: l.main ? (labels.some((o) => o.b === l.b + unit / 2) ? unit / 2 : unit) : unit / 2, bg });
      }
    }

    rows.forEach((row, r) => {
      // Con varias líneas, todas se estiran al mismo ancho, como en una partitura impresa.
      const natural = rowWidths[r].reduce((a, b) => a + b, 0);
      let stretch = rows.length > 1 || (page && allRows.length > 1) ? (W - left - 5) / natural : 1;
      // La última línea, si es corta, no se estira del todo (como en las ediciones).
      if (page && rowOf(r) === allRows.length - 1 && row.length < per) stretch = Math.min(stretch, 1.25);
      const widths = rowWidths[r].map((w) => w * stretch);
      let x = left;
      row.forEach((measure, i) => {
        const gi = globalIndex(r, i);
        const last = gi === ms.length - 1;
        const staveVoc = vocal ? new Stave(x, top + r * rowH, widths[i]) : null;
        const stave = new Stave(x, top + r * rowH + vgap, widths[i]);
        const staveLow = grand ? new Stave(x, top + r * rowH + vgap + gap, widths[i]) : null;

        if (staveVoc) {
          if (i === 0 && !line) {
            staveVoc.addClef('treble');
            if (keyAt(gi)) staveVoc.addKeySignature(keyAt(gi)!);
            if (showTime(gi)) staveVoc.addTimeSignature(timeAt(gi));
            if (shownNumber(gi) !== null && shownNumber(gi)! > 1) staveVoc.setMeasure(shownNumber(gi)!);
          }
          if (i > 0 && clefChange(gi)) staveVoc.addClef('treble', 'small');
          if (i > 0 && keyChange(gi)) staveVoc.addKeySignature(keyAt(gi) ?? 'C', keyAt(gi - 1));
          if (i > 0 && timeChange(gi)) staveVoc.addTimeSignature(timeAt(gi));
          if (last) staveVoc.setEndBarType(BarlineType.END);
          else if (continues(gi)) staveVoc.setEndBarType(BarlineType.NONE);
          if (continued?.[gi]) staveVoc.setBegBarType(BarlineType.NONE);
          staveVoc.setContext(ctx).draw();
        }
        if (!clef) stave.setConfigForLines([0, 1, 2, 3, 4].map((l) => ({ visible: l === 2 })));
        const upClef = clefAt(gi);
        for (const [st, c] of [
          [stave, upClef],
          [staveLow, lowClefAt(gi)],
        ] as const) {
          if (!st) continue;
          // Cambio de clave dentro del sistema: una clave pequeña al principio del compás.
          if (i > 0 && st === stave && c && gi > 0 && clefAt(gi) !== clefAt(gi - 1)) st.addClef(c, 'small');
          if (i > 0 && st === staveLow && lowClefChange(gi)) st.addClef(lowClefAt(gi), 'small');
          // Cambio de armadura (con becuadros para lo que se quita) o de compás dentro del sistema.
          if (i > 0 && keyChange(gi)) st.addKeySignature(keyAt(gi) ?? 'C', keyAt(gi - 1));
          if (i > 0 && timeChange(gi)) st.addTimeSignature(timeAt(gi));
          if (i === 0 && !line) {
            if (c) st.addClef(c);
            if (c && keyAt(gi)) st.addKeySignature(keyAt(gi)!);
            if (showTime(gi)) st.addTimeSignature(timeAt(gi));
            // Número de compás al principio de cada sistema, como en las partituras impresas.
            if (st === stave && clef && !vocal && shownNumber(gi) !== null && shownNumber(gi)! > 1) st.setMeasure(shownNumber(gi)!);
          }
          if (last) st.setEndBarType(BarlineType.END);
          // Una cadencia partida en trozos: sin barra entre ellos.
          else if (continues(gi)) st.setEndBarType(BarlineType.NONE);
          if (continued?.[gi]) st.setBegBarType(BarlineType.NONE);
          // En línea, cada compás lleva su número: no hay principio de sistema que lo diga.
          if (line && i > 0 && st === stave && clef && !vocal && shownNumber(gi) !== null) st.setMeasure(shownNumber(gi)!);
          st.setContext(ctx).draw();
          if (line && st === stave) {
            lineBars.push({ beat: measureBeat[gi], x: st.getNoteStartX() });
            lineBars.push({ beat: measureBeat[gi + 1], x: st.getX() + st.getWidth() });
          }
        }
        if (staveLow) {
          if (i === 0 && !line) {
            new StaveConnector(stave, staveLow).setType('brace').setContext(ctx).draw();
            new StaveConnector(stave, staveLow).setType('singleLeft').setContext(ctx).draw();
          }
          if (!continues(gi)) new StaveConnector(stave, staveLow).setType(last ? 'boldDoubleRight' : 'singleRight').setContext(ctx).draw();
        }
        x += widths[i];

        const voices: { voice: Voice; stave: Stave; notes: StaveNote[]; src: ScoreNote[]; clef: string }[] = [];
        const tuplets: Tuplet[] = [];
        const add = (all: ScoreNote[], st: Stave, c: string, staff: number) => {
          const { main: m, graces } = withoutGrace(all);
          const notes = makeNotes(m, c, r, staff, graces);
          // Tresillos (antes de la voz: cambian su duración). Un grupo se cierra al completar su tiempo: un pulso
          // si lleva corcheas (también negra + corchea), medio si solo semicorcheas, dos si solo negras.
          let run: StaveNote[] = [];
          let group: ScoreNote[] = [];
          let sum = 0;
          const BASE: Record<string, number> = { q: 2 / 3, '8': 1 / 3, '16': 1 / 6, '32': 1 / 12 };
          m.forEach((n, k) => {
            if (n.tuplet) {
              // Grupo irregular: cada n figuras seguidas, con el número n encima.
              run.push(notes[k]);
              group.push(n);
              if (run.length === n.tuplet[0]) {
                tuplets.push(new Tuplet(run, { bracketed: false, ratioed: false, numNotes: n.tuplet[0], notesOccupied: n.tuplet[1] }));
                run = [];
                group = [];
              }
              return;
            }
            if (!n.triplet) return void ((run = []), (group = []), (sum = 0));
            run.push(notes[k]);
            group.push(n);
            sum += (BASE[n.duration] ?? 1 / 3) * (n.dotted ? 1.5 : 1);
            const has = (d: string) => group.some((x) => x.duration === d);
            const target = group.every((x) => x.duration === 'q') ? 2 : has('q') || has('8') ? 1 : has('16') ? 0.5 : 0.25;
            if (Math.abs(sum - target) < 1e-6) {
              // Corchetes solo si no van unidas por una barra (silencios o figuras largas).
              const bracketed = group.some((x) => x.rest || (x.duration !== '8' && x.duration !== '16' && x.duration !== '32'));
              tuplets.push(new Tuplet(run, { bracketed, ratioed: false, numNotes: 3, notesOccupied: 2 }));
              run = [];
              group = [];
              sum = 0;
            }
          });
          const beats = beatsAt(gi);
          // 3/8: 1,5 negras = 3 corcheas (VexFlow pide enteros).
          const voice = new Voice(Number.isInteger(beats) ? { numBeats: beats, beatValue: 4 } : { numBeats: beats * 2, beatValue: 8 }).setMode(VoiceMode.SOFT).addTickables(notes);
          voices.push({ voice, stave: st, notes, src: m, clef: c });
          if (line && staff < 2) {
            let at = measureBeat[gi];
            m.forEach((n, k) => {
              linePoints.push({ beat: at, sn: notes[k], hl: !!n.highlight });
              at += notesBeats([n]);
            });
          }
        };
        add(measure, stave, upClef ?? 'treble', 0);
        if (staveLow) add(low![gi], staveLow, lowClefAt(gi), 1);
        if (staveVoc) add(vocal![gi], staveVoc, 'treble', 2);
        // Alteraciones (♯, ♭, ♮) que no da la armadura; cada compás empieza de cero.
        if (clef) for (const v of voices) Accidental.applyAccidentals([v.voice], keyAt(gi) ?? 'C');
        const formatter = new Formatter();
        for (const v of voices) formatter.joinVoices([v.voice]);
        formatter.format(
          voices.map((v) => v.voice),
          widths[i] - head(r, i) - 20,
        );
        // Fondo fluorescente detrás de las notas marcadas, antes de dibujarlas: la nota sigue en negro encima.
        for (const v of voices)
          v.notes.forEach((sn, k) => {
            if (!v.src[k].highlight) return;
            sn.setStave(v.stave);
            const x = sn.getAbsoluteX();
            const top = v.stave.getYForLine(0) - 16;
            const bottom = v.stave.getYForLine(4) + 16;
            ctx.save();
            ctx.setFillStyle(HIGHLIGHT);
            ctx.fillRect(x - 8, top, 30, bottom - top);
            ctx.restore();
          });
        for (const v of voices) {
          const beams = beamGroups(v.notes, v.src);
          v.voice.draw(ctx, v.stave);
          beams.forEach((b) => b.setContext(ctx).draw());
        }
        tuplets.forEach((t) => t.setContext(ctx).draw());
        if (counts && timeAt(gi) !== 'free') drawCounts(gi, voices.filter((v) => v.stave !== staveVoc), stave, staveLow);
        // La nota equivocada, en rojo, al lado de la que tocaba (con sus líneas adicionales si hacen falta).
        for (const v of voices)
          v.notes.forEach((sn, k) => {
            const g = v.src[k].ghost;
            if (!g) return;
            const probe = new StaveNote({ keys: [g], duration: 'q', clef: v.clef });
            probe.setStave(v.stave);
            const y = probe.getYs()[0];
            const x = sn.getAbsoluteX() - 22;
            const line = probe.getKeyProps()[0].line;
            ctx.save();
            ctx.setFillStyle(GHOST);
            ctx.setStrokeStyle(GHOST);
            ctx.setLineWidth(1.6);
            for (let l = line <= 0 ? 0 : 6; line <= 0 ? l >= line : l <= line; l += line <= 0 ? -1 : 1) {
              if (Number.isInteger(l) && (l <= 0 || l >= 6)) {
                const ly = v.stave.getYForNote(l);
                ctx.beginPath();
                ctx.moveTo(x - 11, ly);
                ctx.lineTo(x + 11, ly);
                ctx.stroke();
              }
            }
            // Cabeza de nota ovalada e inclinada, como las de verdad.
            const parent = host.querySelector('svg');
            if (parent) {
              const e = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
              e.setAttribute('cx', String(x));
              e.setAttribute('cy', String(y));
              e.setAttribute('rx', '7.5');
              e.setAttribute('ry', '5.2');
              e.setAttribute('transform', `rotate(-20 ${x} ${y})`);
              e.setAttribute('fill', GHOST);
              parent.appendChild(e);
              const acc = g.match(/^[a-g](#|b)/)?.[1];
              if (acc) {
                const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
                t.setAttribute('x', String(x - 20));
                t.setAttribute('y', String(y + 5));
                t.setAttribute('font-size', '15');
                t.setAttribute('fill', GHOST);
                t.textContent = acc === '#' ? '♯' : '♭';
                parent.appendChild(t);
              }
            }
            ctx.restore();
          });
      });
    });

    // Signos de octava: un corchete «8va» sobre cada tramo seguido de notas marcadas, sistema a sistema.
    for (const staff of [0, 1]) {
      let run: StaveNote[] = [];
      let runRow = -1;
      const close = () => {
        if (run.length)
          new TextBracket({ start: run[0], stop: run[run.length - 1], text: '8', superscript: 'va', position: TextBracketPosition.TOP })
            .setContext(ctx)
            .draw();
        run = [];
      };
      for (const d of drawn.filter((x) => x.staff === staff)) {
        if (!d.src.ottava || d.row !== runRow) close();
        if (d.src.ottava) {
          run.push(d.sn);
          runRow = d.row;
        }
      }
      close();
    }

    // Ligaduras de prolongación: con la nota siguiente del mismo pentagrama; si cambia de sistema, en dos mitades.
    for (const staff of [0, 1, 2]) {
      const list = drawn.filter((d) => d.staff === staff);
      list.forEach((d, k) => {
        if (!d.src.tie || d.src.rest) return;
        const next = list[k + 1];
        // Si la continuación es solo parte del acorde (un acorde que sigue en una de sus notas), se liga solo esa.
        const nextKeys = next?.src.keys ?? d.src.keys;
        const idx = d.src.keys.map((_, i) => i).filter((i) => nextKeys.includes(d.src.keys[i]));
        const lastIdx = idx.map((i) => nextKeys.indexOf(d.src.keys[i]));
        if (next && next.row === d.row)
          new StaveTie({ firstNote: d.sn, lastNote: next.sn, firstIndexes: idx, lastIndexes: lastIdx }).setContext(ctx).draw();
        else {
          new StaveTie({ firstNote: d.sn, firstIndexes: idx, lastIndexes: idx }).setContext(ctx).draw();
          if (next) new StaveTie({ lastNote: next.sn, firstIndexes: lastIdx, lastIndexes: lastIdx }).setContext(ctx).draw();
        }
      });
    }

    // Pedal sincopado, con corchete como en Faber y Alfred: └──∧──∧──┘. Cada nota (o acorde) levanta y vuelve
    // a pisar (la muesca); el corchete se cierra al final del último compás de cada sistema.
    if (pedal) {
      const staff = grand ? 1 : 0;
      for (let r = 0; r < rows.length; r++) {
        const ns = drawn.filter((d) => d.staff === staff && d.row === r && !d.src.rest).map((d) => d.sn);
        if (!ns.length) continue;
        const line = lowFingers ? 4 : 2;
        const y = Math.max(...ns.map((n) => n.checkStave().getYForBottomText(line + 3))) + 6;
        const last = ns[ns.length - 1];
        const st = last.checkStave();
        const end = st.getX() + st.getWidth() - 6;
        const marks: StaveNote[] = [ns[0]];
        for (const n of ns.slice(1)) marks.push(n, n);
        if (ns.length > 1) {
          const pm = new PedalMarking(marks).setType(PedalMarking.type.BRACKET);
          pm.setLayoutBaseline(y);
          pm.setContext(ctx).draw();
        }
        // Tramo final (VexFlow no cierra el corchete en la misma nota de la última muesca).
        const from = last.getAbsoluteX() + (ns.length > 1 ? 5 : 0);
        ctx.beginPath();
        ctx.moveTo(from, y);
        ctx.lineTo(end, y);
        ctx.lineTo(end, y - 10);
        ctx.stroke();
        if (ns.length === 1) {
          ctx.beginPath();
          ctx.moveTo(from, y - 10);
          ctx.lineTo(from, y);
          ctx.stroke();
        }
      }
    }

    // Horquillas, de la nota donde empiezan a la nota donde terminan (dentro de una misma línea).
    let open: { sn: StaveNote; src: ScoreNote; type: '<' | '>'; row: number } | null = null;
    for (const { sn, src, row } of drawn.filter((d) => d.staff !== 2)) {
      if (src.hairpinEnd && open) {
        if (open.row === row) {
          new StaveHairpin(
            { firstNote: open.sn, lastNote: sn },
            open.type === '<' ? StaveHairpin.type.CRESC : StaveHairpin.type.DECRESC,
          )
            .setPosition(ModifierPosition.BELOW)
            // Empieza después de la dinámica de su primera nota y acaba antes de la siguiente, a la misma altura.
            .setRenderOptions({ height: 12, yShift: 14, leftShiftPx: open.src.dynamic ? 22 : 0, rightShiftPx: src.dynamic ? -16 : 0 })
            .setContext(ctx)
            .draw();
        }
        open = null;
      }
      if (src.hairpinStart) open = { sn, src, type: src.hairpinStart, row };
    }

    // Cifrado: como en un cancionero, todas las letras de una línea a la misma altura, por encima de las notas
    // y de la digitación.
    for (const r of new Set(drawn.filter((d) => d.staff === 0 && d.src.chord).map((d) => d.row))) {
      const row = drawn.filter((d) => d.staff === 0 && d.row === r);
      const tops = row.filter((d) => !d.src.rest).map((d) => d.sn.getBoundingBox()?.getY() ?? Infinity);
      const base = Math.min(row[0].sn.getStave()!.getYForLine(0) - 8, ...tops);
      const y = base - (row.some((d) => d.src.above) ? 20 : 8);
      for (const { sn, src } of row) {
        if (!src.chord) continue;
        ctx.save();
        ctx.setFont('sans-serif', 20, 'bold');
        ctx.setFillStyle(src.chordColor ?? INK);
        ctx.fillText(src.chord, sn.getAbsoluteX() - 4, y);
        ctx.restore();
      }
    }

    // La letra, bajo el pentagrama de la voz: en cada línea, todas las sílabas a la misma altura, por debajo de la
    // nota más baja; centradas bajo su nota.
    for (const r of new Set(drawn.filter((d) => d.src.lyric).map((d) => d.row))) {
      const row = drawn.filter((d) => d.staff === 2 && d.row === r);
      const bottoms = row.filter((d) => !d.src.rest).map((d) => {
        const b = d.sn.getBoundingBox();
        return b ? b.getY() + b.getH() : 0;
      });
      const y = Math.max(row[0].sn.getStave()!.getYForLine(4) + 32, ...bottoms.map((b) => b + 20));
      ctx.save();
      ctx.setFont('Georgia, serif', 16);
      ctx.setFillStyle(INK);
      for (const { sn, src } of row) {
        if (!src.lyric) continue;
        const w = ctx.measureText(src.lyric).width;
        ctx.fillText(src.lyric, sn.getAbsoluteX() + sn.getGlyphWidth() / 2 - w / 2, y);
      }
      ctx.restore();
    }

    // Como hoja con varios sistemas: una raya en el margen marca el sistema en el que estás.
    if (page && allRows.length > 1 && clef) {
      const slot = rows.indexOf(allRows[current]);
      if (slot >= 0) {
        const y = top + slot * rowH + vgap;
        ctx.save();
        ctx.setFillStyle(HIGHLIGHT);
        ctx.fillRect(0, y, 5, (grand ? gap : 0) + 40);
        ctx.restore();
      }
    }

    const svg = host.querySelector('svg');
    if (svg) {
      if (expression && clef && !line) {
        const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t.setAttribute('x', '12');
        t.setAttribute('y', '20');
        t.setAttribute('font-family', 'Georgia, serif');
        t.setAttribute('font-style', 'italic');
        t.setAttribute('font-size', '15');
        t.setAttribute('fill', INK);
        t.textContent = expression;
        svg.appendChild(t);
      }
      // Lo que sobresale (digitación, líneas adicionales) amplía el dibujo en vez de cortarse.
      let y1 = H;
      try {
        const box = (svg as SVGSVGElement).getBBox();
        if (box.height) {
          y0 = Math.min(0, Math.floor(box.y) - 4);
          y1 = Math.max(H, Math.ceil(box.y + box.height) + 4);
        }
      } catch {
        // Sin geometría (p. ej., fuera del documento): se usa el tamaño calculado.
      }
      fullH = y1 - y0;
      svg.setAttribute('viewBox', `0 ${y0} ${W} ${fullH}`);
      svg.removeAttribute('width');
      svg.removeAttribute('height');
      svg.removeAttribute('style');
    }
    // VexFlow fija el tamaño del contenedor en px; lo sustituimos por uno que escala.
    host.style.height = '';
    host.style.overflow = '';
    host.style.position = '';
    // Dentro de un .score-box, además, el alto disponible (100cqh); fuera de uno, cqh es el alto de la ventana.
    const aspect = (W / fullH).toFixed(3);
    // Como hoja, a la escala elegida: un fragmento corto ocupa solo su parte.
    if (line && box && svg) {
      placeLine(svg as SVGSVGElement, W, fullH, y0, scale, measureBeat[followAt], linePoints, lineBars, (sc) => drawHead(followAt, sc, fullH, y0));
      return;
    }
    // Lo que sobresale (ligaduras, 8va, líneas adicionales) también tiene que caber de alto.
    if (page && box) {
      const px = Math.min(box.w, W * scale, ((box.h - 8) * W) / fullH);
      host.style.width = `${px.toFixed(1)}px`;
      host.style.overflow = 'hidden';
      // Al pasar al sistema siguiente, la música sube deslizándose desde donde estaba: el ojo la sigue.
      if (svg && prevFirstRow !== null && firstRow > prevFirstRow && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const dy = (firstRow - prevFirstRow) * rowH * (px / W);
        svg.animate([{ transform: `translateY(${dy.toFixed(1)}px)` }, { transform: 'translateY(0)' }], {
          duration: 450,
          easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
        });
      }
      prevFirstRow = firstRow;
    }
    else host.style.width = `min(100%, ${Math.min(maxWidth, W * 1.7)}px, calc(${maxVh}vh * ${aspect}), calc(100cqh * ${aspect}))`;
    host.style.aspectRatio = `${W} / ${fullH}`;
  }

  /** En línea: el dibujo actual (para el reloj) y dónde quedaba cada pulso en pantalla (para deslizar desde ahí). */
  let lineNow: { svg: SVGSVGElement; scale: number; xAt: (b: number) => number; cursor: number } | null = null;
  /** Como hoja: el primer sistema del dibujo anterior, para deslizar hacia arriba al pasar al siguiente. */
  let prevFirstRow: number | null = null;
  /** En línea: ancho en px de la cabecera fija (clave, armadura, compás). */
  let headPx = 0;

  /** x (en unidades del dibujo) de cada pulso, interpolando entre notas: la partitura no tiene el tiempo a escala. */
  function beatToX(pts: [number, number][]): (b: number) => number {
    return (b) => {
      if (!pts.length) return 0;
      if (b <= pts[0][0]) return pts[0][1];
      for (let k = 1; k < pts.length; k++)
        if (b <= pts[k][0]) {
          const [b0, x0] = pts[k - 1];
          const [b1, x1] = pts[k];
          return x0 + ((x1 - x0) * (b - b0)) / (b1 - b0 || 1);
        }
      return pts[pts.length - 1][1];
    };
  }

  /**
   * Coloca la línea: el pulso de ahora bajo la línea fija, a un tercio del ancho (lo que viene, a la derecha).
   * Con reloj, lo hace el bucle de cada fotograma; sin él, la nota resaltada, y si estaba en otro sitio se desliza.
   */
  function placeLine(
    svg: SVGSVGElement,
    W: number,
    fullH: number,
    y0: number,
    wanted: number,
    fallbackBeat: number,
    points: { beat: number; sn: StaveNote; hl: boolean }[],
    bars: { beat: number; x: number }[],
    head: (scale: number) => void,
  ) {
    // Lo que sobresale (líneas adicionales, digitación) también tiene que caber en la caja.
    const scale = Math.min(wanted, (box!.h - 8) / fullH);
    host.style.aspectRatio = '';
    host.style.width = `${box!.w.toFixed(1)}px`;
    host.style.height = `${(fullH * scale).toFixed(1)}px`;
    host.style.overflow = 'hidden';
    host.style.position = 'relative';
    svg.setAttribute('viewBox', `0 ${y0} ${W} ${fullH}`);
    svg.style.width = `${(W * scale).toFixed(1)}px`;
    svg.style.height = `${(fullH * scale).toFixed(1)}px`;
    svg.style.display = 'block';
    head(scale);
    const cursor = headPx + (box!.w - headPx) * 0.3;
    const mark = document.createElement('div');
    mark.className = 'playhead';
    mark.style.left = `${(cursor - 1.5).toFixed(1)}px`;
    mark.style.background = HIGHLIGHT;
    host.appendChild(mark);

    // Pulso → x: cada nota (en la cabeza), y el principio y el final de cada compás; a igual pulso, la nota.
    const raw: [number, number][] = [...bars.map((b) => [b.beat, b.x] as [number, number]), ...points.map((p) => [p.beat, p.sn.getAbsoluteX() + 6] as [number, number])];
    raw.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const pts: [number, number][] = [];
    for (const [b, x] of raw) {
      const last = pts[pts.length - 1];
      if (last && Math.abs(last[0] - b) < 1e-6) last[1] = Math.max(last[1], x);
      else if (!last || x >= last[1]) pts.push([b, x]);
    }
    const xAt = beatToX(pts);
    const prev = lineNow;
    lineNow = { svg, scale, xAt, cursor };

    // En la cuenta previa (pulsos negativos), la partitura espera al principio.
    const now = clock?.();
    const ticking = now == null ? now : Math.max(0, now);
    const target = ticking ?? Math.min(...points.filter((p) => p.hl).map((p) => p.beat), Infinity);
    const beat = Number.isFinite(target) ? target : fallbackBeat;
    const tx = cursor - xAt(beat) * scale;
    svg.style.transform = `translateX(${tx.toFixed(1)}px)`;
    if (ticking != null || !prev || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Donde estaba este pulso en el dibujo anterior: desde ahí se desliza hasta la línea.
    const prevTx = new DOMMatrixReadOnly(getComputedStyle(prev.svg).transform).m41;
    const before = prev.xAt(beat) * prev.scale + prevTx;
    if (Math.abs(before - cursor) > 2)
      svg.animate([{ transform: `translateX(${(tx + before - cursor).toFixed(1)}px)` }, { transform: `translateX(${tx.toFixed(1)}px)` }], {
        duration: 320,
        easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
      });
  }

  // Con reloj (metrónomo o ejemplo), la partitura se mueve en cada fotograma: el pulso de ahora, bajo la línea.
  $effect(() => {
    if (!line) return;
    let id = 0;
    const tick = () => {
      const raw = clock?.();
      const b = raw == null ? raw : Math.max(0, raw);
      if (b != null && lineNow?.svg.isConnected) lineNow.svg.style.transform = `translateX(${(lineNow.cursor - lineNow.xAt(b) * lineNow.scale).toFixed(1)}px)`;
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  });

  /** La cabecera fija de la línea: llave, clave, armadura y compás del compás actual, sobre la música que pasa. */
  function drawHead(at: number, scale: number, fullH: number, y0: number) {
    const div = document.createElement('div');
    div.className = 'line-head';
    host.appendChild(div);
    const grand = !!lower && clef !== null;
    const left = grand ? 22 : 5;
    const k = keys?.[at] ?? keySig;
    const t = times?.[at] ?? time ?? (meter ? `${meter}/4` : undefined);
    const upClef = clefs?.[at] ?? clef ?? 'treble';
    const lowClef = lowClefs?.[at] ?? 'bass';
    const w = left + 20 + 40 + (k ? Math.max(36, keyAccidentals(k) * 11 + 8) : 0) + (t && t !== 'free' ? 34 : 0);
    const r = new Renderer(div, Renderer.Backends.SVG);
    r.resize(w, fullH);
    const ctx = r.getContext();
    const hasDynamics = measures.some((m) => m.some((x) => x.dynamic || x.hairpinStart));
    const top = clef ? 25 + (expression ? 12 : 0) : 0;
    const vgap = vocal ? 140 : 0;
    const gap = 95 + (hasDynamics ? 25 : 0) + (counts && grand ? 22 : 0);
    const y = top + vgap;
    const mk = (yy: number, c: string) => {
      const st = new Stave(left, yy, w - left).addClef(c);
      if (k && clef) st.addKeySignature(k);
      if (t && t !== 'free') st.addTimeSignature(t);
      st.setEndBarType(BarlineType.NONE);
      st.setContext(ctx).draw();
      return st;
    };
    if (vocal) mk(top, 'treble');
    const up = mk(y, upClef);
    if (grand) {
      const lo = mk(y + gap, lowClef);
      new StaveConnector(up, lo).setType('brace').setContext(ctx).draw();
      new StaveConnector(up, lo).setType('singleLeft').setContext(ctx).draw();
    }
    const svg = div.querySelector('svg')!;
    svg.setAttribute('viewBox', `0 ${y0} ${w} ${fullH}`);
    svg.removeAttribute('style');
    svg.style.width = `${(w * scale).toFixed(1)}px`;
    svg.style.height = `${(fullH * scale).toFixed(1)}px`;
    svg.style.display = 'block';
    if (expression && clef) {
      const tx = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      tx.setAttribute('x', '12');
      tx.setAttribute('y', '20');
      tx.setAttribute('font-family', 'Georgia, serif');
      tx.setAttribute('font-style', 'italic');
      tx.setAttribute('font-size', '15');
      tx.setAttribute('fill', INK);
      tx.textContent = expression;
      svg.appendChild(tx);
      svg.style.overflow = 'visible';
    }
    headPx = w * scale;
  }

  $effect(() => {
    // draw es asíncrona: lo que lee después de su primer await no lo sigue el efecto. Se leen aquí todas las
    // entradas, para que cualquier cambio (también el compás que se sigue, `follow`) vuelva a dibujar.
    void [box, follow, page, line, rowsShown, perLine, vocal, keys, times, numbers, continued, clef, clefs, lowClefs, keySig, time, meter, expression, pedal, firstMeasure, counts];
    void draw(measures, lower);
  });

  // Con reloj (metrónomo o ejemplo), el número del pulso que suena se enciende: es el «cuándo entrar».
  $effect(() => {
    if (!counts || !clock) return;
    const read = clock;
    let lit: SVGRectElement | null = null;
    let raf = 0;
    const tick = () => {
      const b = read();
      const now = b === null ? null : (countEls.find((c) => b >= c.beat - 0.02 && b < c.beat + c.len - 0.02) ?? null);
      if ((now?.bg ?? null) !== lit) {
        lit?.setAttribute('visibility', 'hidden');
        lit = now?.bg ?? null;
        lit?.setAttribute('visibility', 'visible');
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      lit?.setAttribute('visibility', 'hidden');
    };
  });
</script>

<div class="score-wrap"><div class="score" bind:this={host}></div></div>

<style>
  /* La cabecera fija de la línea: tapa la música que pasa por debajo, con un degradado al borde. */
  /* La línea fija de la vista en línea: lo que suena ahora pasa por aquí. */
  .score :global(.playhead) {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 3px;
    pointer-events: none;
  }
  .score :global(.line-head) {
    position: absolute;
    left: 0;
    top: 0;
    z-index: 1;
    background: white;
    box-shadow: 8px 0 8px -4px white;
  }
  /* Fuera de una pieza, la partitura ocupa lo que mide. */
  .score-wrap {
    display: contents;
  }
  /* En las piezas (.score-box), la hoja blanca mide lo mismo que el teclado, con la música centrada. */
  :global(.score-box) > .score-wrap {
    display: flex;
    justify-content: center;
    width: 100%;
    background: white;
    border-radius: 12px;
  }
  .score {
    background: white;
    border-radius: 12px;
  }
  .score :global(svg) {
    width: 100%;
    height: 100%;
    display: block;
  }
</style>
