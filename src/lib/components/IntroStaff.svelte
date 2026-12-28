<script lang="ts">
  // Pentagrama de las explicaciones: notas redondas sin compás, cada una con su etiqueta debajo.
  import {
    Renderer,
    Stave,
    StaveNote,
    Voice,
    Formatter,
    VoiceMode,
    Annotation,
    AnnotationVerticalJustify,
    GhostNote,
    StaveConnector,
  } from 'vexflow/bravura';
  import { type Clef, vexKey, vexSpelled } from '../notes.ts';
  import { drawGhost } from '../ghost.ts';
  import { HIGHLIGHT } from '../colors.ts';

  interface Props {
    /** 'grand' = pentagrama doble: cada nota va al de arriba (desde Do4) o al de abajo. */
    clef: Clef | 'grand';
    /** Notas (MIDI, teclas blancas) y su etiqueta. Varias notas en un elemento = suenan juntas. */
    notes: { midis: number[]; label?: string }[];
    /** Índice de la nota resaltada (la que hay que tocar ahora). */
    current?: number;
    /** Notas ya tocadas. */
    done?: number;
    /** La tecla que se tocó por error: en rojo, junto a la nota de ahora. */
    ghost?: number;
  }

  let { clef, notes, current = -1, done = 0, ghost }: Props = $props();
  let host: HTMLDivElement;

  const INK = '#1f2a44';
  const DONE = '#2e9e5b';
  const GRAND_GAP = 100;
  const fontsReady = document.fonts.load('30px Bravura');

  async function draw(list: typeof notes, cur: number, dn: number, wrong: number | undefined) {
    // Cada nota tiene su propio tramo de pentagrama, del ancho de su etiqueta: así nunca se pisan.
    const slot = Math.max(80, ...list.map((n) => (n.label ?? '').length * 8.5 + 34));
    const grand = clef === 'grand';
    const x0 = grand ? 22 : 8;
    const lead = 58; // la clave
    const W = x0 + lead + list.length * slot + 24;
    const H = grand ? 150 + GRAND_GAP : 150;
    await fontsReady;
    if (!host) return;
    host.innerHTML = '';
    const renderer = new Renderer(host, Renderer.Backends.SVG);
    renderer.resize(W, H);
    const ctx = renderer.getContext();

    // Un pentagrama visible de lado a lado; cada nota se coloca con un tramo invisible, centrada en su hueco.
    const full = (y: number, c: Clef) => {
      const st = new Stave(x0, y, W - x0 - 8).addClef(c);
      st.setContext(ctx).draw();
      return st;
    };
    const segment = (y: number, i: number) => {
      const st = new Stave(x0 + lead + i * slot, y, slot);
      st.setContext(ctx);
      st.setNoteStartX(x0 + lead + i * slot + slot / 2 - 12);
      return st;
    };

    const note = (n: (typeof list)[number], i: number, staff: Clef) => {
      // En el pentagrama doble, cada nota de un acorde va a su pentagrama (desde Do4, arriba).
      const mine = !grand ? n.midis : n.midis.filter((m) => (staff === 'treble' ? m >= 60 : m < 60));
      if (!mine.length) return new GhostNote({ duration: 'w' });
      const sn = new StaveNote({ keys: mine.map((m) => vexKey(m)), duration: 'w', clef: staff });
      const color = i < dn && i !== cur ? DONE : INK;
      sn.setStyle({ fillStyle: color, strokeStyle: color });
      // En el pentagrama doble, la etiqueta va una sola vez: bajo el de abajo, o bajo el de arriba si no hay nota abajo.
      const labelHere = !grand || staff === 'bass' || n.midis.every((m) => m >= 60);
      if (n.label && labelHere) {
        const a = new Annotation(n.label).setVerticalJustification(AnnotationVerticalJustify.BOTTOM);
        a.setFont('Inter, sans-serif', 13, i === cur ? 'bold' : 'normal');
        sn.addModifier(a, 0);
      }
      return sn;
    };

    const topStave = full(22, grand ? 'treble' : (clef as Clef));
    const lowStave = grand ? full(22 + GRAND_GAP, 'bass') : null;
    list.forEach((n, i) => {
      const top = segment(22, i);
      const low = grand ? segment(22 + GRAND_GAP, i) : null;
      const voices = [new Voice({ numBeats: 4, beatValue: 4 }).setMode(VoiceMode.SOFT).addTickables([note(n, i, grand ? 'treble' : (clef as Clef))])];
      if (low) voices.push(new Voice({ numBeats: 4, beatValue: 4 }).setMode(VoiceMode.SOFT).addTickables([note(n, i, 'bass')]));
      const f = new Formatter();
      voices.forEach((v) => f.joinVoices([v]));
      f.format(voices, 0);
      // La nota de ahora (la que hay que tocar o la que suena): fondo fosforito detrás, como en la partitura.
      if (i === cur) {
        const sn = voices[0].getTickables()[0] as StaveNote;
        sn.setStave(top);
        const x = sn.getAbsoluteX();
        const bottomStave = low ?? top;
        ctx.save();
        ctx.setFillStyle(HIGHLIGHT);
        ctx.fillRect(x - 10, top.getYForLine(0) - 18, 34, bottomStave.getYForLine(4) + 18 - (top.getYForLine(0) - 18));
        ctx.restore();
      }
      voices[0].draw(ctx, top);
      if (low) voices[1].draw(ctx, low);
      if (i === cur && wrong !== undefined) {
        const sn = voices[0].getTickables()[0];
        const upper = !grand || wrong >= 60;
        const st = upper ? top : low!;
        const c = grand ? (upper ? 'treble' : 'bass') : (clef as Clef);
        drawGhost(ctx, host.querySelector('svg'), st, c, vexSpelled(wrong), sn.getAbsoluteX() - 22);
      }
    });
    if (lowStave) {
      new StaveConnector(topStave, lowStave).setType('brace').setContext(ctx).draw();
      new StaveConnector(topStave, lowStave).setType('singleLeft').setContext(ctx).draw();
    }

    const svg = host.querySelector('svg');
    if (svg) {
      let y0 = 0;
      let y1 = H;
      try {
        const box = svg.getBBox();
        y0 = Math.min(0, Math.floor(box.y) - 4);
        y1 = Math.max(H, Math.ceil(box.y + box.height) + 4);
      } catch {
        // sin geometría: tamaño calculado
      }
      svg.setAttribute('viewBox', `0 ${y0} ${W} ${y1 - y0}`);
      svg.removeAttribute('width');
      svg.removeAttribute('height');
      svg.removeAttribute('style');
      host.style.width = `min(100%, ${Math.round(W * 1.9)}px)`;
      host.style.aspectRatio = `${W} / ${y1 - y0}`;
    }
  }

  $effect(() => {
    void draw(notes, current, done, ghost);
  });
</script>

<div class="intro-staff" bind:this={host}></div>

<style>
  .intro-staff {
    max-height: 28vh;
    margin: 0 auto;
  }
  .intro-staff :global(svg) {
    width: 100%;
    height: 100%;
  }
</style>
