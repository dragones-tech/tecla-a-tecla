<script lang="ts">
  import {
    Renderer,
    Stave,
    StaveNote,
    Voice,
    Formatter,
    VoiceMode,
    Annotation,
    AnnotationVerticalJustify,
  } from 'vexflow/bravura';
  import { type Clef, vexKey, noteName } from '../notes.ts';
  import { drawGhost } from '../ghost.ts';

  interface Props {
    midi: number;
    clef: Clef;
    /** Color de la nota: normal, acierto o fallo. */
    state?: 'idle' | 'correct' | 'wrong';
    /** Nota guía para orientarse: se dibuja en gris, con su nombre, antes de la nota. */
    guide?: number;
    /** La nota que se tocó por error (clave de VexFlow): en rojo, junto a la que se pedía. */
    ghost?: string;
  }

  let { midi, clef, state = 'idle', guide, ghost }: Props = $props();
  let host: HTMLDivElement;

  // Tamaño natural del dibujo; el SVG se escala con CSS. Con nota guía, más ancho.
  const H = 128;
  const GUIDE = '#8a94a8';
  const COLORS = { idle: '#1f2a44', correct: '#2e9e5b', wrong: '#d0453a' };
  const fontsReady = document.fonts.load('30px Bravura');

  async function draw(m: number, c: Clef, s: keyof typeof COLORS, g: number | undefined, wrong: string | undefined) {
    const W = g === undefined ? 150 : 210;
    await fontsReady;
    if (!host) return;
    host.innerHTML = '';
    const renderer = new Renderer(host, Renderer.Backends.SVG);
    renderer.resize(W, H);
    const ctx = renderer.getContext();

    const stave = new Stave(8, 12, W - 16);
    stave.addClef(c).setContext(ctx).draw();

    const note = new StaveNote({ keys: [vexKey(m)], duration: 'w', clef: c });
    note.setStyle({ fillStyle: COLORS[s], strokeStyle: COLORS[s] });
    const notes = [note];
    if (g !== undefined) {
      const gn = new StaveNote({ keys: [vexKey(g)], duration: 'w', clef: c });
      gn.setStyle({ fillStyle: GUIDE, strokeStyle: GUIDE });
      gn.addModifier(new Annotation(noteName(g)).setVerticalJustification(AnnotationVerticalJustify.BOTTOM), 0);
      notes.unshift(gn);
    }
    const voice = new Voice({ numBeats: 4, beatValue: 4 }).setMode(VoiceMode.SOFT).addTickables(notes);
    new Formatter().joinVoices([voice]).format([voice], W - 80);
    voice.draw(ctx, stave);
    if (wrong) drawGhost(ctx, host.querySelector('svg'), stave, c, wrong, note.getAbsoluteX() + 40);

    const svg = host.querySelector('svg');
    // Que quepa todo (la nota roja puede quedar lejos, con sus líneas adicionales).
    let y0 = 0;
    let y1 = H;
    try {
      const box = svg?.getBBox();
      if (box) {
        y0 = Math.min(0, Math.floor(box.y) - 6);
        y1 = Math.max(H, Math.ceil(box.y + box.height) + 6);
      }
    } catch {
      // sin geometría: el tamaño de siempre
    }
    svg?.setAttribute('viewBox', `0 ${y0} ${W} ${y1 - y0}`);
    svg?.removeAttribute('width');
    svg?.removeAttribute('height');
    svg?.removeAttribute('style');
    // VexFlow también fija el tamaño del contenedor; lo dejamos en manos del CSS.
    host.style.removeProperty('width');
    host.style.removeProperty('height');
    svg?.setAttribute('role', 'img');
    svg?.setAttribute('aria-label', `Nota en clave de ${c === 'treble' ? 'Sol' : 'Fa'}`);
  }

  $effect(() => {
    void draw(midi, clef, state, guide, ghost);
  });
</script>

<div class="staff" class:wide={guide !== undefined} bind:this={host}></div>

<style>
  .staff {
    width: 270px;
    height: 230px;
    background: white;
    border-radius: 12px;
  }
  .staff.wide {
    width: 378px;
  }
  .staff :global(svg) {
    width: 100%;
    height: 100%;
  }
</style>
