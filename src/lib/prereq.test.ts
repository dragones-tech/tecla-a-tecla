// Cada cosa, antes de usarse: todo rasgo que se practica (figura, silencio, compás, tonalidad, dinámica, término,
// cambio de clave…) tiene que explicarse o practicarse antes, en la misma unidad o en las que se exigen para abrirla.
// La explicación se busca en el texto de las lecciones (título, descripción, introducción): ver EXPLAIN.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSE } from './course.ts';
import { getPiece, type Piece } from './pieces.ts';
import { generateSight } from './sight.ts';
import { TERMS } from './terms.ts';

const units = new Map(COURSE.map((u) => [u.id, u]));
const closure = (id: string, acc = new Set<string>()): Set<string> => {
  for (const r of units.get(id)?.requires ?? []) if (!acc.has(r)) { acc.add(r); closure(r, acc); }
  return acc;
};

// Texto explicativo de cada lección (intro + descripción + título).
const textOf = (l: any) => [l.title, l.description, ...(l.intro ?? []).flatMap((s: any) => [s.title, ...s.text, s.rhythm?.pattern ?? ''])].join(' \n ');
// Rasgos que se explican: regex sobre el texto, o por tipo de lección.
const EXPLAIN: Record<string, RegExp> = {
  'fig:w': /redonda/i, 'fig:h': /blanca/i, 'fig:q': /negra/i, 'fig:8': /corchea/i, 'fig:16': /semicorchea/i,
  'fig:hd': /blanca con puntillo/i, 'fig:qd': /negra con puntillo/i, 'fig:8d': /corchea con puntillo/i,
  'rest:w': /silencio de redonda|silencio.*redonda|silencios/i, 'rest:h': /silencio de blanca|silencios/i, 'rest:q': /silencio de negra|silencios/i,
  'rest:8': /silencio de corchea/i, 'rest:qd': /silencios también llevan puntillo|silencio de negra con puntillo/i, 'rest:hd': /silencios también llevan puntillo|silencio de blanca con puntillo/i,
  'fig:8t': /tresillo/i, 'fig:32': /fusa/i, 'fig:16d': /semicorchea con puntillo/i, 'fig:16t': /tresillos? de semicorcheas?/i, 'fig:32t': /tresillos? de fusas?/i, 'rest:32': /silencio de fusa/i, 'time:free': /senza tempo|sin compás fijo/i, 'time:C|': /alla breve/i, 'rest:16': /silencio de semicorchea/i,
  tie: /ligadura de prolongación|ligadura que une|ligadas? .*misma nota|une dos notas iguales/i,
  'time:2/4': /2\/4/, 'time:3/4': /3\/4/, 'time:4/4': /4\/4/, 'time:6/8': /6\/8/, 'time:3/8': /3\/8/, 'time:12/8': /12\/8/, 'time:C': /compasillo|\bC\b.*4\/4/,
  'clef:bass': /clave de fa/i, 'twohands': /dos manos|manos juntas|ambas manos/i,
  'chord2': /dos notas a la vez|intervalo armónico|terceras|a la vez/i, 'chord3': /acorde/i,
  anacrusis: /anacrusa/i, clefchange: /cambi[ao] de clave|cambia de clave|pasa a clave/i,
  hairpin: /regulador|crescendo|cresc/i, sharp: /sostenido|♯/i, flat: /bemol|♭/i, natural: /becuadro|♮/i,
  'ledger': /línea adicional|líneas adicionales/i,
  ottava: /8va|signo de octava/i, fermata: /calderón/i,
  staccato: /staccato|picad/i, accent: /acento/i, tenuto: /tenuto/i, sf: /sforzando/i, grace: /notas? de adorno/i,
};
for (const d of ['pp', 'p', 'mp', 'mf', 'f', 'ff']) EXPLAIN[`dyn:${d}`] = new RegExp(`\\(${d}\\)|«${d}»|\\b${d}\\b =|${{pp:'pianissimo',p:'piano',mp:'mezzo ?piano',mf:'mezzo ?forte',f:'forte',ff:'fortissimo'}[d]}`, 'i');

const KEY_SHARPS: Record<string, string[]> = { G: ['f'], D: ['f', 'c'], A: ['f','c','g'], E: ['f','c','g','d'], Em: ['f'], Bm: ['f','c'] };
const KEY_FLATS: Record<string, string[]> = { F: ['b'], Bb: ['b', 'e'], Eb: ['b','e','a'], Dm: ['b'], Gm: ['b', 'e'], Cm: ['b','e','a'] };

function pieceFeatures(ref: string | Piece): Set<string> {
  const p = typeof ref === 'string' ? getPiece(ref) : ref;
  const f = new Set<string>();
  f.add(`time:${p.time ?? p.meter + '/4'}`);
  if (p.key) f.add(`key:${p.key}`);
  if (p.expression) f.add(`expr:${p.expression}`);
  if (p.clef === 'bass') f.add('clef:bass');
  if (p.left) { f.add('twohands'); f.add('clef:bass'); }
  if (p.leftClefs?.includes('treble') || (p.rightClefs && new Set(p.rightClefs).size > 1)) f.add('clefchange');
  const hands = [p.measures, ...(p.left ? [p.left] : [])];
  if (hands.some((h) => h[0]?.some((n) => n.hidden))) f.add('anacrusis');
  hands.forEach((h, hi) => h.flat().forEach((n: any) => {
    const fig = n.duration + (n.dotted ? 'd' : n.triplet ? 't' : '');
    if (n.hidden) return;
    if (n.midi === null && !n.tied) f.add(`rest:${fig}`); else f.add(`fig:${fig}`);
    if (n.tie) f.add('tie');
    if (n.ottava) f.add('ottava');
    if (n.fermata) f.add('fermata');
    if (n.staccato) f.add('staccato');
    if (n.accent) f.add('accent');
    if (n.tenuto) f.add('tenuto');
    if (n.sforzando) f.add('sf');
    if (n.grace) f.add('grace');
    if (n.dynamic) f.add(`dyn:${n.dynamic}`);
    if (n.hairpinStart) f.add('hairpin');
    if (n.midis.length === 2) f.add('chord2');
    if (n.midis.length >= 3) f.add('chord3');
    for (const v of n.vexes ?? []) {
      const m = /^([a-g])(##|#|bb|b)?\//.exec(v);
      if (!m) continue;
      const inKey = (KEY_SHARPS[p.key ?? '']?.includes(m[1]) && m[2] === '#') || (KEY_FLATS[p.key ?? '']?.includes(m[1]) && m[2] === 'b');
      if (m[2] && !inKey) f.add(m[2].includes('#') ? 'sharp' : 'flat');
      if (!m[2] && (KEY_SHARPS[p.key ?? '']?.includes(m[1]) || KEY_FLATS[p.key ?? '']?.includes(m[1]))) f.add('natural');
    }
    const clef = hi === 0 ? p.clef : 'bass';
    for (const mm of n.midis) if (clef === 'treble' ? mm < 62 || mm > 79 : mm < 41 || mm > 59) f.add('ledger');
  }));
  return f;
}

function practiced(l: any): Set<string> {
  const f = new Set<string>();
  if (l.type === 'piece' || l.type === 'pedal') for (const r of l.pieces) for (const x of pieceFeatures(r)) f.add(x);
  // Primera vista: lo que sale en muchas piezas generadas con las opciones de la lección.
  if (l.type === 'sight') {
    let seed = 1;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 40; i++) for (const x of pieceFeatures(generateSight({ ...l.sight, rng }))) f.add(x);
  }
  if (l.type === 'rhythm') {
    f.add(`time:${l.time ?? l.meter + '/4'}`);
    for (const p of l.patterns) for (const t of p.split(/\s+/)) { const m = /^(w|h|q|8|16|32)(d|t)?(r?)(~?)$/.exec(t)!; f.add(`${m[3] ? 'rest' : 'fig'}:${m[1]}${m[2] ?? ''}`); if (m[4]) f.add('tie'); }
  }
  if (l.type === 'melody') { f.add(`time:${l.meter ?? 4}/4`); if (l.key) f.add(`key:${l.key}`); if (l.clef === 'bass') f.add('clef:bass'); if (l.eighths) f.add('fig:8'); }
  return f;
}
function explained(l: any): Set<string> {
  const f = new Set<string>();
  const t = textOf(l);
  for (const [k, re] of Object.entries(EXPLAIN)) if (re.test(t)) f.add(k);
  if (l.type === 'term') for (const id of l.terms) f.add(`expr:${TERMS[id]?.symbol}`), f.add(`term:${id}`);
  if (l.type === 'keys' && l.keys) for (const k of l.keys) f.add(`key:${k}`);
  if (l.type === 'scale') for (const s of l.scales) f.add(`key:${s.tonic}${s.minor ? 'm' : ''}`);
  return f;
}
// También cuenta como explicado lo que se ha practicado antes (por ejemplo, en Ritmo), salvo que sea la misma lección.
const report: Record<string, string[]> = {};
for (const u of COURSE) {
  const before = closure(u.id);
  const known = new Set<string>();
  for (const pu of COURSE) if (before.has(pu.id)) for (const l of pu.lessons) { explained(l).forEach((x) => known.add(x)); practiced(l).forEach((x) => known.add(x)); }
  for (const l of u.lessons) {
    explained(l).forEach((x) => known.add(x));
    for (const x of practiced(l)) if (!known.has(x)) (report[x] ??= []).push(`${u.id}/${l.id}`);
    practiced(l).forEach((x) => known.add(x));
  }
}
// Explicados con otras palabras (comprobado a mano).
const KNOWN: Record<string, string> = {
  'clefchange@hanon/hn-l1': 'La introducción de Hanon explica que la derecha empieza en clave de Fa.',
  'dyn:mf@partituras/p-l8': 'Partituras explica mp/mf («mezzo») antes de las melodías.',
  'dyn:pp@burgmuller/bg1-f3': 'Partituras: pp (pianissimo).',
  'dyn:pp@schumann/ch1-f1': 'Partituras: pp (pianissimo).',
  'expr:Allegro moderato@burgmuller/bg1-f1': 'Allegro y moderato se enseñan por separado en Partituras.',
  'expr:Allegro scherzando@burgmuller/bg2-f1': 'Allegro (Partituras) y scherzando (Términos y forma).',
  'expr:Allegro vivace@burgmuller2/bg8-f1': 'Allegro (Partituras) y vivace (términos de Burgmüller 2).',
  'expr:Gaiement et bien rythmé@schumann/sc2-f1': 'Se traduce en la introducción de la Marcha.',
  'expr:Moderato assai@schumann/ch1-f1': 'Se traduce en la introducción de la Canción antigua francesa.',
  'expr:Pas vite@schumann/sc1-f1': 'Se traduce en la introducción de Melodía.',
  'expr:Spiritoso@sonatina/cl1-f1': 'Se traduce en la introducción de la Sonatina.',
  'expr:Lento@album4/or1-f1': 'Se traduce en la introducción de Oración de la mañana.',
  'expr:Allegro con brio@album4/bg15-f1': 'Se traduce en la introducción de la Balada.',
  'expr:Vivace@sonatinas4/cl3-f1': 'Se traduce en la introducción del Vivace.',
  'rest:8t@sonatinas4/ku1-f2': 'La introducción de Kuhlau explica el silencio de tresillo.',
  'expr:Poco moto@elisa/el-f1': 'Se traduce en la introducción de Para Elisa.',
  'expr:Lent et douloureux@gymnopedie/gy-f1': 'Se traduce en la introducción de la Gymnopédie.',
  'expr:Allegro, ma non troppo@sonata49/sb1-f1': 'Se traduce en la introducción del Allegro.',
  'expr:Tempo di Menuetto@sonata49/sb2-f1': 'Se traduce en la introducción del Menuetto.',
  'expr:Lieblich@canciones5/cv-l1': 'Se traduce en la introducción de Heidenröslein.',
  'expr:Zart bewegt@canciones5/cv-l4': 'Se traduce en la introducción de la canción de cuna.',
  'expr:Andantino con moto@debussy/ar-f1': 'Se traduce en la introducción del Arabesque.',
  'rest:qt@debussy/ar-f1': 'La introducción del Arabesque explica la negra de tresillo y su silencio.',
  'fig:qt@debussy/ar-f5': 'La introducción del Arabesque explica la negra de tresillo.',
  'key:Gm@minuetos/mm-f1': 'Armaduras enseña las relativas menores; la introducción del minueto explica Sol menor.',
};

test('cada rasgo se explica o se practica antes de usarse', () => {
  const missing = Object.entries(report).flatMap(([k, v]) => v.map((l) => `${k}@${l}`)).filter((x) => !KNOWN[x]);
  assert.deepEqual(missing, []);
});
