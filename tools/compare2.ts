// Compara una pieza con el MIDI de Mutopia. skip: compases del MIDI que no se tocan (1.ª casilla...), "16" o "16-17".
import { readFileSync } from 'node:fs';
import { PIECES } from '../src/lib/pieces.ts';
const [id, file, skipArg] = process.argv.slice(2);
const buf = readFileSync(file);
let p = 8; const u16 = () => (buf[p++] << 8) | buf[p++]; const u32 = () => (buf[p++] << 24) | (buf[p++] << 16) | (buf[p++] << 8) | buf[p++];
const vlq = () => { let v = 0, b; do { b = buf[p++]; v = (v << 7) | (b & 0x7f); } while (b & 0x80); return v; };
u16(); const ntr = u16(), ppq = u16(); const all: { midi: number; beat: number }[] = [];
for (let t = 0; t < ntr; t++) {
  p += 4; const len = u32(); const stop = p + len; let tick = 0, st = 0;
  while (p < stop) {
    tick += vlq(); if (buf[p] & 0x80) st = buf[p++]; const ty = st & 0xf0;
    if (st === 0xff) { p++; const l = vlq(); p += l; continue; }
    if (st === 0xf0 || st === 0xf7) { const l = vlq(); p += l; continue; }
    const d1 = buf[p++]; const d2 = ty === 0xc0 || ty === 0xd0 ? 0 : buf[p++];
    if (ty === 0x90 && d2 > 0) all.push({ midi: d1, beat: tick / ppq });
  }
  p = stop;
}
const piece = PIECES[id];
const M = piece.meter;
let ref = all;
if (skipArg) {
  // Varias casillas: "10,27". Se quitan de la última a la primera para no mover las demás.
  const ranges = skipArg.split(',').map((r) => r.split('-').map(Number)).sort((x, y) => y[0] - x[0]);
  for (const [a, b = a] of ranges) {
    const from = (a - 1) * M, to = b * M;
    ref = ref.filter((e) => e.beat < from - 1e-6 || e.beat >= to - 1e-6).map((e) => (e.beat >= to - 1e-6 ? { ...e, beat: e.beat - (to - from) } : e));
  }
}
// Notas de adorno: se comprueban aparte (en el MIDI suenan un poco antes del pulso, a la distancia que sea).
const graces: { midi: number; beat: number }[] = [];
const flat = (hand: typeof piece.measures) => { let b = 0; const out: { midi: number; beat: number }[] = [];
  for (const m of hand) for (const n of m) { if (!n.tied) for (const x of n.midis) (n.grace ? graces : out).push({ midi: x, beat: b }); b += n.beats; } return out; };
// Anacrusa: el hueco invisible del primer compás no está en el MIDI.
const lead = piece.measures[0].filter((n) => n.hidden).reduce((t, n) => t + n.beats, 0);
const mine = [...flat(piece.measures), ...flat(piece.left ?? [])].map((e) => ({ ...e, beat: e.beat - lead }));
for (const e of ref) e.beat += 0;
// Cada nota de adorno se busca en el MIDI con su altura, en el pulso anterior a la nota que adorna; la que aparece se quita.
let graceMissing = 0;
for (const g of graces) {
  const lead0 = g.beat - lead;
  const i = ref.findIndex((e) => e.midi === g.midi && e.beat < lead0 - 1e-6 && e.beat > lead0 - 0.5);
  if (i >= 0) ref = ref.filter((_, j) => j !== i); else graceMissing++;
}
if (graces.length) console.log(`notas de adorno: ${graces.length - graceMissing}/${graces.length} encontradas en el MIDI`);
const key = (e: { midi: number; beat: number }) => `${e.beat.toFixed(2)}:${e.midi}`;
const a = new Map<string, number>(), b = new Map<string, number>();
for (const e of mine) a.set(key(e), (a.get(key(e)) ?? 0) + 1);
for (const e of ref) b.set(key(e), (b.get(key(e)) ?? 0) + 1);
const bar = (k: string) => `c.${Math.floor((Number(k.split(':')[0]) + lead) / M) + 1}@${((Number(k.split(':')[0]) + lead) % M).toFixed(2)}:${k.split(':')[1]}`;
const missing = [...b.keys()].filter((k) => !a.has(k)), extra = [...a.keys()].filter((k) => !b.has(k));
console.log(`${id}: ${mine.length} notas mías, ${ref.length} del MIDI · faltan [${missing.map(bar).join(', ')}] · sobran [${extra.map(bar).join(', ')}]`);
