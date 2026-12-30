import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeTake, isClean, matchTake, type Combo, type NoteHit } from './technique.ts';

// Cinco dedos de la derecha, negras: Do Re Mi Fa Sol.
const scale: Combo = {
  id: 't',
  title: 't',
  source: 't',
  hands: 'right',
  stage: 1,
  meter: 4,
  bpm: [60, 120],
  steps: [60, 62, 64, 65, 67].map((midi, i) => ({ notes: [{ midi, finger: i + 1, hand: 0 }], beats: 1 })),
};
const take = (ons: number[], vels: number[], gap = 0) => ons.map((on, i) => [{ on, velocity: vels[i], off: (ons[i + 1] ?? on + 500) + gap } as NoteHit]);

test('regular, ligado y con un dedo débil', () => {
  const a = analyzeTake(scale, take([0, 500, 1000, 1500, 2000], [80, 80, 80, 40, 80], 20));
  assert.ok(a.evenness > 0.99);
  assert.deepEqual(a.weakest, { hand: 0, finger: 4 });
  assert.deepEqual(a.legato, { ok: 4, cut: 0, blurred: 0 });
});

test('irregular y cortado', () => {
  const a = analyzeTake(scale, take([0, 300, 1000, 1200, 2000], [80, 80, 80, 80, 80], -200));
  assert.ok(a.evenness < 0.8);
  assert.equal(a.legato!.cut, 4);
  assert.equal(a.weakest, null);
});

test('nota sostenida soltada antes de tiempo', () => {
  const held: Combo = { ...scale, holds: [{ midi: 60, hand: 0, from: 0, to: 4 }] };
  const hits = take([0, 500, 1000, 1500, 2000], [80, 80, 80, 80, 80]);
  hits[0][0].off = 900;
  assert.equal(analyzeTake(held, hits).holdsBroken, 1);
  hits[0][0].off = 2100;
  assert.equal(analyzeTake(held, hits).holdsBroken, 0);
});

test('con metrónomo: emparejar, faltas y notas de más', () => {
  const ev = [60, 62, 64, 65, 67].map((midi, i) => ({ midi, on: 1000 + i * 500 + 10, velocity: 70, off: 1000 + i * 500 + 480 }));
  const m = matchTake(scale, ev, 1000, 500);
  assert.equal(m.missing, 0);
  assert.equal(m.extra, 0);
  assert.equal(m.onTime, 5);
  assert.ok(isClean(m, analyzeTake(scale, m.hits)));
  const m2 = matchTake(scale, [...ev.slice(0, 3), { midi: 69, on: 2510, velocity: 70 }], 1000, 500);
  assert.equal(m2.missing, 2);
  assert.equal(m2.extra, 1);
});

test('combos de Beyer: digitación de la posición y compases completos', async () => {
  const { COMBOS } = await import('./combos.ts');
  const { comboBeats } = await import('./technique.ts');
  assert.equal(COMBOS.filter((c) => c.id.startsWith('beyer')).length, 35);
  for (const c of COMBOS.filter((c) => c.id.startsWith('beyer'))) {
    const beats = comboBeats(c);
    assert.ok(beats % 3 === 0 || beats % 4 === 0, c.id);
    for (const s of c.steps) for (const n of s.notes) assert.ok(n.finger >= 1 && n.finger <= 5, c.id);
  }
  const r6 = COMBOS.find((c) => c.id === 'beyer-r6')!;
  assert.deepEqual(r6.steps.slice(0, 4).map((s) => s.notes[0].finger), [4, 3, 2, 1]);
  const l9 = COMBOS.find((c) => c.id === 'beyer-l9')!;
  assert.deepEqual(l9.steps.slice(0, 5).map((s) => s.notes[0].finger), [5, 4, 3, 2, 1]);
});

test('el calentamiento de las lecciones existe en el catálogo', async () => {
  const { COURSE } = await import('./course.ts');
  const { getCombo } = await import('./combos.ts');
  for (const u of COURSE) for (const l of u.lessons) for (const id of l.warmup ?? []) assert.ok(getCombo(id), `${l.id}: ${id}`);
});

test('Schmitt n.º 34: el Do se sostiene hasta el Sol final', async () => {
  const { getCombo } = await import('./combos.ts');
  const { comboBeats } = await import('./technique.ts');
  const c = getCombo('schmitt-34')!;
  assert.equal(comboBeats(c), 5);
  assert.equal(c.steps[0].notes.length, 4);
  for (const h of c.holds!) assert.ok(c.steps[h.from].notes.some((n) => n.midi === h.midi && n.hand === h.hand));
});

test('Schmitt n.º 1: digitación impresa', async () => {
  const { getCombo } = await import('./combos.ts');
  const c = getCombo('schmitt-1')!;
  assert.deepEqual(c.steps.slice(0, 16).map((s) => s.notes[0].finger), [1, 2, 3, 4, 5, 4, 3, 2, 1, 2, 3, 4, 5, 4, 3, 2]);
  assert.deepEqual(c.steps.slice(0, 16).map((s) => s.notes[1].finger), [5, 4, 3, 2, 1, 2, 3, 4, 5, 4, 3, 2, 1, 2, 3, 4]);
});

test('Beyer en espejo: n.º 4 como en el escaneo', async () => {
  const { getCombo } = await import('./combos.ts');
  const c = getCombo('beyer-m4')!;
  // Derecha Si4 Do5 Re5 Mi5 | Fa5 Mi5 Re5 Do5; izquierda Fa4 Mi4 Re4 Do4 | Si3 Do4 Re4 Mi4; final Si4/Fa4.
  assert.deepEqual(c.steps.slice(0, 8).map((s) => s.notes[0].midi), [71, 72, 74, 76, 77, 76, 74, 72]);
  assert.deepEqual(c.steps.slice(0, 8).map((s) => s.notes[1].midi), [65, 64, 62, 60, 59, 60, 62, 64]);
  assert.deepEqual(c.steps.at(-1)!.notes.map((n) => n.midi), [71, 65]);
});

test('paso del pulgar: compases completos y digitación impresa', async () => {
  const { getCombo } = await import('./combos.ts');
  const { comboBeats } = await import('./technique.ts');
  assert.equal(comboBeats(getCombo('merz-r')!), 16);
  assert.equal(comboBeats(getCombo('rohde-r')!), 8);
  assert.equal(comboBeats(getCombo('rohde-l')!), 4);
  assert.equal(comboBeats(getCombo('rohde-escala-r')!), 8);
  assert.deepEqual(getCombo('rohde-escala-r')!.steps.map((s) => s.notes[0].finger), [1, 2, 3, 1, 2, 3, 4, 5, 5, 4, 3, 2, 1, 3, 2, 1]);
});

test('acordes de nuestras piezas: digitación de cada acorde y compases completos', async () => {
  const { getCombo } = await import('./combos.ts');
  const { comboBeats } = await import('./technique.ts');
  const c = getCombo('acordes-acordes-do-sol7')!;
  assert.equal(comboBeats(c), 16);
  assert.deepEqual(c.steps[0].notes.map((n) => [n.midi, n.finger]), [[48, 5], [52, 3], [55, 1]]);
  assert.deepEqual(c.steps[1].notes.map((n) => [n.midi, n.finger]), [[47, 5], [53, 2], [55, 1]]);
  assert.equal(comboBeats(getCombo('acordes-oda-manos')!), 32);
});

test('Schmitt n.º 34–39: un compás sobre el Do sostenido y la nota final', async () => {
  const { getCombo } = await import('./combos.ts');
  const { comboBeats } = await import('./technique.ts');
  for (let n = 34; n <= 39; n++) {
    const c = getCombo(`schmitt-${n}`)!;
    assert.equal(comboBeats(c), 5, `${n}`);
    assert.equal(c.holds![0].to, 16);
  }
  const rh = getCombo('schmitt-37')!.steps.slice(0, 8).map((s, i) => s.notes[i === 0 ? 1 : 0].midi);
  assert.deepEqual(rh, [64, 65, 64, 65, 62, 67, 62, 67]);
});

test('Beyer a tres manos: el maestro dura lo mismo que el alumno', async () => {
  const { getCombo } = await import('./combos.ts');
  const { comboBeats } = await import('./technique.ts');
  const c = getCombo('beyer-trio-1')!;
  assert.equal(comboBeats(c), 32);
  const end = Math.max(...c.teacher!.map((t) => t.beat + t.beats));
  assert.equal(end, 32);
  assert.deepEqual(c.steps.map((s) => s.notes[0].finger), [1, 2, 3, 2, 4, 3, 2, 1]);
});

test('Beyer a tres manos: en cada variación el maestro dura lo mismo que el alumno', async () => {
  const { COMBOS } = await import('./combos.ts');
  const { comboBeats } = await import('./technique.ts');
  const trios = COMBOS.filter((c) => c.id.startsWith('beyer-trio'));
  assert.equal(trios.length, 7);
  for (const c of trios) {
    const end = Math.max(...c.teacher!.map((t) => t.beat + t.beats));
    assert.equal(end, comboBeats(c), c.id);
    assert.ok(c.teacher!.every((t) => t.midis.every((m) => m >= 21 && m <= 72)), c.id);
  }
});

test('cada combo tiene el compás de su fuente: ninguna nota cruza la barra', async () => {
  const { COMBOS } = await import('./combos.ts');
  const { stepStarts } = await import('./technique.ts');
  for (const c of COMBOS) {
    const starts = stepStarts(c);
    c.steps.forEach((s, i) => {
      const inBar = starts[i] % c.meter;
      assert.ok(inBar + s.beats <= c.meter + 1e-9, `${c.id}: el paso ${i} cruza la barra`);
    });
  }
  // Schmitt n.º 1 está en compasillo: dos compases de semicorcheas y la negra final (no es 3/4).
  assert.equal(COMBOS.find((c) => c.id === 'schmitt-1')!.meter, 4);
  for (const id of ['beyer-r2', 'beyer-r3', 'beyer-r7', 'beyer-l2', 'beyer-l3', 'beyer-l7', 'beyer-m3', 'beyer-m7', 'beyer-trio-1-v3'])
    assert.equal(COMBOS.find((c) => c.id === id)!.meter, 3, id);
});
