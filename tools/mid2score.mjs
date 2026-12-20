// MIDI (formato 1) → compases en el formato de la app ("c4:q", acordes "c3+e3:h", silencios "r:q").
import { readFileSync } from 'node:fs';
const [file, beatsArg] = process.argv.slice(2);
const buf = readFileSync(file);
let p = 0;
const u32 = () => (buf[p++] << 24) | (buf[p++] << 16) | (buf[p++] << 8) | buf[p++];
const u16 = () => (buf[p++] << 8) | buf[p++];
const vlq = () => { let v = 0, b; do { b = buf[p++]; v = (v << 7) | (b & 0x7f); } while (b & 0x80); return v; };
if (buf.toString('latin1', 0, 4) !== 'MThd') throw new Error('no MIDI');
p = 8; const fmt = u16(), ntr = u16(), ppq = u16();
const tracks = [];
for (let t = 0; t < ntr; t++) {
  if (buf.toString('latin1', p, p + 4) !== 'MTrk') throw new Error('pista');
  p += 4; const len = u32(), end = p + len; let tick = 0, status = 0; const on = new Map(), notes = [];
  while (p < end) {
    tick += vlq();
    let b = buf[p];
    if (b & 0x80) { status = b; p++; }
    const type = status & 0xf0;
    if (status === 0xff) { p++; const l = vlq(); p += l; continue; }
    if (status === 0xf0 || status === 0xf7) { const l = vlq(); p += l; continue; }
    const d1 = buf[p++]; const d2 = (type === 0xc0 || type === 0xd0) ? 0 : buf[p++];
    if (type === 0x90 && d2 > 0) on.set(d1, tick);
    else if (type === 0x80 || (type === 0x90 && d2 === 0)) { if (on.has(d1)) { notes.push({ midi: d1, start: on.get(d1), end: tick }); on.delete(d1); } }
  }
  p = end; if (notes.length) tracks.push(notes);
}
const beats = Number(beatsArg ?? 3), bar = beats * ppq;
const NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
const name = (m) => NAMES[m % 12] + (Math.floor(m / 12) - 1);
const DUR = { 4: 'w', 3: 'hd', 2: 'h', 1.5: 'qd', 1: 'q', 0.5: '8', 0.25: '16' };
const dur = (ticks) => DUR[Math.round((ticks / ppq) * 4) / 4] ?? `?${(ticks / ppq).toFixed(3)}`;
for (const [i, notes] of tracks.entries()) {
  console.log(`== pista ${i + 1} (${notes.length} notas)`);
  const byStart = new Map();
  for (const n of notes) { if (!byStart.has(n.start)) byStart.set(n.start, []); byStart.get(n.start).push(n); }
  const starts = [...byStart.keys()].sort((a, b) => a - b);
  const last = Math.max(...notes.map((n) => n.end));
  const bars = [];
  for (let k = 0; k < starts.length; k++) {
    const s = starts[k], group = byStart.get(s).sort((a, b) => a.midi - b.midi);
    const next = k + 1 < starts.length ? starts[k + 1] : Math.ceil(last / bar) * bar;
    const m = Math.floor(s / bar);
    (bars[m] ??= []);
    const prevEnd = bars[m].end ?? m * bar;
    if (s > prevEnd) bars[m].push(`r:${dur(s - prevEnd)}`);
    // Duración hasta el siguiente ataque (o hasta el final de la nota, si hay silencio entre medias).
    const lens = new Set(group.map((n) => n.end - n.start));
    const len = Math.min(next - s, Math.max(...group.map((n) => n.end - n.start)));
    bars[m].push(`${group.map((n) => name(n.midi)).join('+')}:${dur(len)}${lens.size > 1 ? '·' : ''}`);
    bars[m].end = s + len;
  }
  bars.forEach((b, m) => console.log(String(m + 1).padStart(2), '|', (b ?? []).join(' ')));
}
