// La nota equivocada en la partitura: una cabeza roja translúcida en la altura que se tocó, junto a la que tocaba
// (con sus líneas adicionales y su alteración). La usan la partitura, el pentagrama de una nota y la explicación.
import { StaveNote, type RenderContext, type Stave } from 'vexflow/bravura';

export const GHOST = 'rgba(214, 48, 49, 0.6)';

/** Dibuja la nota `key` (clave de VexFlow, «f#/4») en el pentagrama `stave`, con el centro en `x`. */
export function drawGhost(ctx: RenderContext, svg: SVGSVGElement | null, stave: Stave, clef: string, key: string, x: number) {
  const probe = new StaveNote({ keys: [key], duration: 'q', clef });
  probe.setStave(stave);
  const y = probe.getYs()[0];
  const line = probe.getKeyProps()[0].line;
  ctx.save();
  ctx.setFillStyle(GHOST);
  ctx.setStrokeStyle(GHOST);
  ctx.setLineWidth(1.6);
  for (let l = line <= 0 ? 0 : 6; line <= 0 ? l >= line : l <= line; l += line <= 0 ? -1 : 1) {
    if (Number.isInteger(l) && (l <= 0 || l >= 6)) {
      const ly = stave.getYForNote(l);
      ctx.beginPath();
      ctx.moveTo(x - 11, ly);
      ctx.lineTo(x + 11, ly);
      ctx.stroke();
    }
  }
  ctx.restore();
  if (!svg) return;
  // Cabeza de nota ovalada e inclinada, como las de verdad.
  const e = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
  e.setAttribute('cx', String(x));
  e.setAttribute('cy', String(y));
  e.setAttribute('rx', '7.5');
  e.setAttribute('ry', '5.2');
  e.setAttribute('transform', `rotate(-20 ${x} ${y})`);
  e.setAttribute('fill', GHOST);
  svg.appendChild(e);
  const acc = key.match(/^[a-g](#|b)/)?.[1];
  if (acc) {
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    t.setAttribute('x', String(x - 20));
    t.setAttribute('y', String(y + 5));
    t.setAttribute('font-size', '15');
    t.setAttribute('fill', GHOST);
    t.textContent = acc === '#' ? '♯' : '♭';
    svg.appendChild(t);
  }
}
