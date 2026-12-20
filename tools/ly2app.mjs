// LilyPond (el subconjunto que usan los archivos de Mutopia) → compases en el formato de la app.
// Uso: node ly2app.mjs archivo.ly VozDerecha VozIzquierda [beatsPorCompás]
// Entiende: \relative, acordes <>, duraciones y puntillos, ~, \times 2/3, R/r/s, digitación -N, articulaciones,
// dinámicas, reguladores, \ottava, \fermata, \repeat volta (sin repetir), \alternative (se toma la última),
// \partial, cambios de clave (\clef, \Treble, \Bass). Avisa de lo que no entiende (\grace, voces << \\ >>).
import { readFileSync } from 'node:fs';
const [file, rightName, leftName, beatsArg] = process.argv.slice(2);
let src = readFileSync(file, 'utf8');
src = src.replace(/%\{[\s\S]*?%\}/g, '').replace(/%.*$/gm, '');

function body(name) {
  const at = src.search(new RegExp(`^${name}\\s*=`, 'm'));
  if (at < 0) throw new Error(`No hay ${name}`);
  let i = src.indexOf('{', at), depth = 0, j = i;
  // \relative c'' { ... }: la referencia va antes de la llave
  const head = src.slice(at, i);
  for (; j < src.length; j++) { if (src[j] === '{') depth++; else if (src[j] === '}' && --depth === 0) break; }
  return { head, text: src.slice(i + 1, j) };
}

// Quita \markup{...} (con llaves anidadas), cadenas, \override/\set.
function clean(t) {
  let out = '';
  for (let i = 0; i < t.length; ) {
    if (t.startsWith('\\markup', i)) {
      i += 7; while (/\s/.test(t[i])) i++;
      if (t[i] === '{') { let d = 0; for (; i < t.length; i++) { if (t[i] === '{') d++; else if (t[i] === '}' && --d === 0) { i++; break; } } }
      else if (t[i] === '\\') { while (i < t.length && !/\s/.test(t[i])) i++; while (/\s/.test(t[i])) i++; if (t[i] === '{') { let d = 0; for (; i < t.length; i++) { if (t[i] === '{') d++; else if (t[i] === '}' && --d === 0) { i++; break; } } } else if (t[i] === '"') { i = t.indexOf('"', i + 1) + 1; } }
      else if (t[i] === '"') i = t.indexOf('"', i + 1) + 1;
      // quita el ^ _ - que lo precedía
      out = out.replace(/[\^_-]\s*$/, '');
      continue;
    }
    if (t[i] === '"') { i = t.indexOf('"', i + 1) + 1; out = out.replace(/\\bar\s*$/, ''); continue; }
    out += t[i++];
  }
  return out
    .replace(/\\(override|set|revert)\s[^\n]*?(=\s*(#'?\([^)]*\)|##?[a-z0-9'.-]+|#\d+)|#'[a-z-]+)/gi, ' ')
    .replace(/\\(override|set|revert)[^\n]*/g, ' ');
}

const STEP = { c: 0, d: 1, e: 2, f: 3, g: 4, a: 5, b: 6 };
const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const ACC = { isis: '##', eses: 'bb', is: '#', es: 'b', s: 'b', '': '' };
const warnings = new Set();

function parseRef(head) {
  const m = /\\relative\s+([a-g])((?:is|es|s)*)([',]*)/.exec(head);
  if (!m) return null;
  const oct = 3 + (m[3].match(/'/g) ?? []).length - (m[3].match(/,/g) ?? []).length;
  return { step: STEP[m[1]], oct };
}

function run(name) {
  const { head, text } = body(name);
  let ref = parseRef(head);
  const toks = clean(text).match(/\\[a-zA-Z]+|<<|>>|\\\\|\\[<>!]|[<>{}]|[a-gsrR](?:isis|eses|is|es|s)?[',]*(?:!|\?)?(?:\d+\.*)?(?:\*\d+(?:\/\d+)?)?|\d+\.*|~|-[.>^|\-_+!]|-\d|[_^]\s*[.>^|\-_+!]|[_^-]?\\(?:ppp|pp|p|mp|mf|ff|fff|f|sf|sfz|fp)\b|[()[\]|]|#\d+|[_^]/g) ?? [];
  const notes = []; // {pitches:[{letter,acc,oct}], dur, dots, triplet, marks:Set, rest, hidden, full}
  let dur = 4, dots = 0, triplet = false, ottava = false, clef = null, partial = null;
  let inChord = false, chord = null, chordFirst = null;
  let graceKind = null, graceDepth = -1, graceNext = false;
  let hairOpen = false, pendingHair = null, tupletDepth = -1, depth = 0;
  const altStack = []; // para \alternative: guardar posición
  const clefAt = []; // [noteIndex, clef]
  const pitchOf = (tok) => {
    const m = /^([a-g])(isis|eses|is|es|s)?([',]*)/.exec(tok);
    const letter = m[1], acc = ACC[m[2] ?? ''];
    const up = (m[3].match(/'/g) ?? []).length - (m[3].match(/,/g) ?? []).length;
    let oct;
    const base = inChord && chord.length ? chord[chord.length - 1] : ref;
    if (base) {
      let d = STEP[letter] - base.step; oct = base.oct;
      if (d > 3) oct--; else if (d < -3) oct++;
      oct += up;
    } else oct = 3 + up;
    const p = { letter, acc, oct, step: STEP[letter] };
    return p;
  };
  const durOf = (tok) => {
    const m = /(\d+)(\.*)(?:\*(\d+)(?:\/(\d+))?)?$/.exec(tok);
    if (m && !/^[a-g]/.test(tok.slice(-m[0].length - 0, -m[0].length) + 'x') ) {}
    return m;
  };
  let last = null;
  let stopAlt = null;
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k] === '\\cr' ? '\\<' : toks[k] === '\\decr' ? '\\>' : toks[k];
    if (t === '{') { depth++; continue; }
    if (t === '}') { if (depth === tupletDepth) { triplet = false; tupletDepth = -1; } if (depth === graceDepth) { graceDepth = -1; graceKind = null; } depth--; continue; }
    if (t === '<<' || t === '>>' || t === '\\\\') { warnings.add('voces simultáneas (<< \\\\ >>): revisar a mano'); continue; }
    if (t === '\\times' || t === '\\tuplet') {
      const frac = toks[k + 1] === '#' ? null : null;
      // \times 2/3 { : la fracción viene como "2" "/3"? la regex la parte en 2 y /3 -> saltamos hasta la llave
      while (toks[k + 1] !== '{') k++;
      triplet = true; tupletDepth = depth + 1; continue;
    }
    if (t === '\\grace' || t === '\\acciaccatura' || t === '\\appoggiatura' || t === '\\slashedGrace') {
      // Notas de adorno: se marcan "grace" (ligadas, sin tachar) o "acciac" (tachadas); no ocupan tiempo.
      graceKind = t === '\\acciaccatura' || t === '\\slashedGrace' ? 'acciac' : 'grace';
      if (toks[k + 1] === '{') graceDepth = depth + 1; else graceNext = true;
      if (t === '\\appoggiatura') warnings.add('apoyatura: revisar si se toca a tiempo');
      continue;
    }
    if (t === '\\repeat') { k += 2; continue; }
    if (t === '\\alternative') {
      // { {alt1} {alt2} }: se queda solo con la última
      k++; // '{'
      const alts = []; let d = 0, startK = -1;
      for (k++; k < toks.length; k++) {
        if (toks[k] === '{') { if (d === 0) startK = k; d++; }
        else if (toks[k] === '}') { if (d === 0) break; d--; if (d === 0) alts.push([startK + 1, k]); }
      }
      const [a, b] = alts[alts.length - 1];
      toks.splice(k + 1, 0, ...toks.slice(a, b));
      continue;
    }
    if (t === '\\partial') { const m = /^(\d+)(\.*)(?:\*(\d+))?/.exec(toks[++k]); let b = 4 / Number(m[1]) * (2 - 1 / 2 ** m[2].length); if (m[3]) b *= Number(m[3]); partial = b; continue; }
    if (t === '\\ottava') { ottava = toks[++k] !== '#0'; continue; }
    if (t === '\\clef') { clef = toks[k + 1]?.startsWith('b') ? 'bass' : 'treble'; k++; clefAt.push([notes.length, clef]); continue; }
    if (t === '\\Treble' || t === '\\Bass') { clefAt.push([notes.length, t === '\\Treble' ? 'treble' : 'bass']); continue; }
    if (t === '\\fermata') { if (last) last.marks.add('fermata'); continue; }
    if (t === '\\<' || t === '\\>') {
      // Un regulador nuevo cierra el anterior en la misma nota.
      if (hairOpen && last && !inChord) last.marks.add('!');
      hairOpen = true; if (last && !inChord) last.marks.add(t[1]); else pendingHair = t[1]; continue;
    }
    if (t === '\\!') { if (last && hairOpen) last.marks.add('!'); hairOpen = false; continue; }
    const dyn = /^[_^-]?\\(ppp|pp|p|mp|mf|ff|fff|f|sf|sfz|fp)$/.exec(t);
    if (dyn) { if (last) last.marks.add(dyn[1] === 'sf' || dyn[1] === 'sfz' ? 'sf' : dyn[1] === 'fp' ? 'f' : dyn[1].replace(/^fff$/, 'ff').replace(/^ppp$/, 'pp')); continue; }
    if (t.startsWith('\\')) { if (!/^\\(stem|slur|tie|dyn|phrasing|bar|time|key|major|minor|override|set|cresc|dim|decresc|break|pageBreak|noBreak|oneVoice|voice|hide|unHide|tupletUp|tupletDown|tupletNeutral|autoBeam|cadenza|mark|tempo|arpeggio|sustain|una|tre|startTrill|stopTrill|f$|p$)/.test(t)) warnings.add(`orden ignorada: ${t}`); continue; }
    const art = /^[-_^]\s*([.>^|\-_+!])$/.exec(t);
    if (art) { const a = { '.': '.', '|': '.', '>': 'acc', '^': 'acc', '-': 'ten', '_': 'ten', '!': '.' }[art[1]]; if (a && last) last.marks.add(a); continue; }
    if (/^-\d$/.test(t)) { if (last && !inChord) last.marks.add('fing:' + t[1]); else if (inChord) chord.fing = true; continue; }
    if (t === '~') { if (last) last.marks.add('~'); continue; }
    if (t === '<') { inChord = true; chord = []; continue; }
    if (t === '>') {
      inChord = false;
      // la duración viene en el token siguiente si es un número
      let dt = null;
      if (/^\d+\.*$/.test(toks[k + 1] ?? '')) dt = toks[++k];
      if (dt) { const m = /^(\d+)(\.*)$/.exec(dt); dur = Number(m[1]); dots = m[2].length; }
      const n = { pitches: chord, dur, dots, triplet, marks: new Set(ottava ? ['8va'] : []), rest: false };
      if (graceKind && (graceDepth >= 0 || graceNext)) { n.marks.add(graceKind); n.grace = true; if (graceNext) { graceNext = false; graceKind = null; } }
      notes.push(n); last = n; ref = chord[0];
      if (pendingHair) { n.marks.add(pendingHair); pendingHair = null; }
      continue;
    }
    if (/^[()[\]|]$/.test(t) || t === '_' || t === '^') continue;
    const nm = /^([a-gsrR])((?:isis|eses|is|es|s)?)([',]*)[!?]?(\d+)?(\.*)(?:\*(\d+)(?:\/(\d+))?)?$/.exec(t);
    if (nm) {
      const [, l, , , d, dt, mul, div] = nm;
      if (inChord) { chord.push(pitchOf(t)); continue; }
      if (d) { dur = Number(d); dots = dt.length; }
      const n = { pitches: [], dur, dots, triplet, marks: new Set(), rest: l === 'r' || l === 'R', hidden: l === 's', full: l === 'R', mul: mul ? Number(mul) / (div ? Number(div) : 1) : 1 };
      if (!n.rest && !n.hidden) { const p = pitchOf(t); n.pitches = [p]; ref = p; if (ottava) n.marks.add('8va'); }
      if (graceKind && (graceDepth >= 0 || graceNext)) { n.marks.add(graceKind); n.grace = true; if (graceNext) { graceNext = false; graceKind = null; } }
      notes.push(n); last = n;
      if (pendingHair) { n.marks.add(pendingHair); pendingHair = null; }
      continue;
    }
    if (/^\d+\.*$/.test(t) || /^\/\d+$/.test(t) || t === '#0' || t === '#1') continue;
    warnings.add(`token ignorado: ${t}`);
  }
  return { notes, partial, clefAt };
}

const meterBeats = Number(beatsArg ?? 0) || null;
const NAME = { 1: 'w', 2: 'h', 4: 'q', 8: '8', 16: '16', 32: '32' };
function fmtPitch(p) { const pc = PC[p.letter]; const oct = p.oct + 1; return `${p.letter}${p.acc}${oct}`; }
// LilyPond octava: c' = do central = C4. Con \relative c'' la referencia es c''=C5. Nuestro oct interno: c=3 → C3? Ajuste:
// En Lily, "c" (sin comillas) es C3. Así que oct interno 3 = octava 3 → nota C3. fmtPitch suma 1: corregimos.
function pitchName(p) { return `${p.letter}${p.acc}${p.oct}`; }
function beatsOf(n) { if (n.grace) return 0; let b = 4 / n.dur * (2 - 1 / 2 ** n.dots); if (n.triplet) b = b * 2 / 3; return b * (n.mul ?? 1); }
function fmtNote(n, measureBeats) {
  if (n.full) { // R: silencio de compás entero
    const total = measureBeats * (n.mul ?? 1);
    const fig = { 4: 'w', 3: 'hd', 2: 'h', 1.5: 'qd', 1: 'q' }[measureBeats];
    const fm = n.marks.has('fermata') ? ':fermata' : '';
    const reps = Math.round(n.mul ?? 1);
    return Array.from({ length: reps }, (_, i) => `r:${fig}${i === reps - 1 ? fm : ''}`);
  }
  const d = NAME[n.dur] + (n.dots ? 'd' : '') + (n.triplet ? 't' : '');
  if (n.dots > 1) warnings.add('doble puntillo');
  const pitch = n.hidden ? 's' : n.rest ? 'r' : n.pitches.map(pitchName).join('+');
  const marks = [];
  const order = ['grace', 'acciac', 'fing', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'sf', '<', '>', '!', '.', 'acc', 'ten', '8va', 'fermata', '~'];
  const ms = [...n.marks];
  ms.sort((a, b) => order.indexOf(a.split(':')[0]) - order.indexOf(b.split(':')[0]));
  for (const m of ms) {
    if (m.startsWith('fing:')) { if (n.pitches.length === 1) marks.push(m.slice(5)); }
    else if ((n.rest || n.hidden) && ['.', 'acc', 'ten', '~', '8va'].includes(m)) continue;
    else marks.push(m);
  }
  const reps = n.mul && n.mul !== 1 && !n.full ? Math.round(n.mul) : 1;
  return Array.from({ length: reps }, () => [pitch, d, ...marks].join(':'));
}

function measures(res, mb) {
  const out = []; let cur = [], acc = 0;
  const clefs = []; let clef = null; let ci = 0;
  if (res.partial != null) {
    // relleno invisible delante del primer compás
    let gap = mb - res.partial; const fill = [];
    for (const [b, f] of [[3, 'hd'], [2, 'h'], [1.5, 'qd'], [1, 'q'], [0.75, '8d'], [0.5, '8'], [0.25, '16']]) while (gap >= b - 1e-6) { fill.push(`s:${f}`); gap -= b; }
    cur.push(...fill); acc = mb - res.partial;
  }
  res.notes.forEach((n, i) => {
    while (ci < res.clefAt.length && res.clefAt[ci][0] <= i) { clef = res.clefAt[ci][1]; ci++; }
    if (acc === 0 || (cur.length === 0)) clefs[out.length] = clef;
    for (const s of fmtNote(n, mb)) cur.push(s);
    acc += n.full ? mb * Math.round(n.mul ?? 1) : beatsOf(n) * (n.mul && !n.full ? 1 : 1);
    while (acc >= mb - 1e-6) {
      if (acc > mb + 1e-6 && !n.full) warnings.add(`nota que cruza la barra en el compás ${out.length + 1}`);
      if (n.full && acc > mb + 1e-6) { // varios compases de silencio
        const fig = cur.pop(); out.push([fig]); acc -= mb; clefs[out.length] = clef; continue;
      }
      out.push(cur); cur = []; acc = Math.max(0, acc - mb); clefs[out.length] = clef;
    }
  });
  if (cur.length) { out.push(cur); warnings.add(`último compás incompleto (${acc} pulsos)`); }
  return { out, clefs };
}

const fourths = (n) => n;
// Lily octava: "c" = C3, "c'" = C4. pitchOf usa oct interno desde parseRef (c''=5 → 3+2). Así que pitchName da la octava real.
const R = run(rightName), L = leftName && leftName !== '-' ? run(leftName) : null;
// \partial en el bloque común (Global): vale para las dos voces.
const gp = /\\partial\s+(\d+)(\.*)(?:\*(\d+))?/.exec(src);
if (gp) { let b = 4 / Number(gp[1]) * (2 - 1 / 2 ** gp[2].length); if (gp[3]) b *= Number(gp[3]); for (const v of [R, L]) if (v && v.partial == null) v.partial = b; }
const timeM = /\\time\s+(\d+)\/(\d+)/.exec(src);
const mb = meterBeats ?? (timeM ? Number(timeM[1]) * 4 / Number(timeM[2]) : 4);
const r = measures(R, mb), l = L ? measures(L, mb) : null;
const line = (ms) => ms.map((m, i) => `      | ${m.join(' ')}`).reduce((acc, s, i) => acc + (i % 4 === 0 ? (i ? ' |\n' : '') + s : ' ' + s.replace(/^\s+/, '')), '') + ' |';
console.log(`// ${r.out.length} compases (derecha) · ${l ? l.out.length : 0} (izquierda) · ${mb} pulsos por compás`);
console.log('score: `\n' + line(r.out) + '`,');
if (l) console.log('left: `\n' + line(l.out) + '`,');
if (l) { const tr = l.clefs.slice(0, l.out.length).map((c, i) => (c === 'treble' ? i + 1 : 0)).filter(Boolean); if (tr.length) console.log(`leftTreble: [${tr.join(', ')}],`); }
const rb = r.clefs.map((c, i) => (c === 'bass' ? i + 1 : 0)).filter(Boolean); if (rb.length) console.log(`// derecha en clave de Fa: compases ${rb.join(', ')}`);
if (warnings.size) console.log('// AVISOS: ' + [...warnings].join(' · '));
