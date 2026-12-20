import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { Store } from './db.ts';
import { createApp } from './app.ts';

let store: Store;
let app: ReturnType<typeof createApp>;

before(() => {
  store = new Store(':memory:');
  app = createApp(store);
});
after(() => store.close());

async function call(method: string, path: string, body?: unknown) {
  const res = await app.request(`/api${path}`, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: res.headers.get('content-type')?.includes('json') ? await res.json() : await res.arrayBuffer() };
}

const result = (lessonId: string, ok = 8) => ({
  lessonId,
  total: 10,
  firstTryCorrect: ok,
  mistakes: ['octave'],
  answers: [{ masteryKey: 'note:60', correct: true, ms: 1200 }],
});

test('cada perfil lleva su propio avance', async () => {
  const ana = (await call('POST', '/profiles', { name: '  Ana  ', emoji: '🎹' })).body;
  const leo = (await call('POST', '/profiles', { name: 'Leo', emoji: '🦊' })).body;
  assert.equal(ana.name, 'Ana');

  const r = await call('POST', `/profiles/${ana.id}/results`, { result: result('u0-l1'), day: '2026-12-14' });
  assert.equal(r.status, 200);
  assert.ok(r.body.progress.xp > 0);
  assert.equal(r.body.progress.mistakes['2026-12-14'].octave, 1);

  const sAna = (await call('GET', `/profiles/${ana.id}/state`)).body;
  const sLeo = (await call('GET', `/profiles/${leo.id}/state`)).body;
  assert.ok(sAna.progress.lessons['u0-l1']);
  assert.equal(sLeo.progress.xp, 0);
  assert.deepEqual(sLeo.progress.lessons, {});

  const list = (await call('GET', '/profiles')).body;
  assert.deepEqual(
    list.map((p: { name: string; xp: number }) => [p.name, p.xp > 0]),
    [
      ['Ana', true],
      ['Leo', false],
    ],
  );
  assert.equal(store.history(ana.id).length, 1);
});

test('hitos, preferencias, cambios y borrado', async () => {
  const p = (await call('POST', '/profiles', { name: 'Mar', emoji: '🐢' })).body;
  const m = await call('PUT', `/profiles/${p.id}/milestones/e0-postura`, { done: true });
  assert.equal(m.body.progress.milestones['e0-postura'], true);

  await call('PUT', `/profiles/${p.id}/prefs`, { prefs: { naming: 'letters' } });
  assert.equal((await call('GET', `/profiles/${p.id}/state`)).body.prefs.naming, 'letters');

  const u = await call('PATCH', `/profiles/${p.id}`, { name: 'Marta', emoji: '🐼' });
  assert.deepEqual([u.body.name, u.body.emoji], ['Marta', '🐼']);

  await call('POST', `/profiles/${p.id}/results`, { result: result('u0-l2'), day: '2026-12-14' });
  assert.equal((await call('DELETE', `/profiles/${p.id}`)).status, 200);
  assert.equal((await call('GET', `/profiles/${p.id}/state`)).status, 404);
  assert.equal(store.history(p.id).length, 0, 'el historial se borra con el perfil');
});

test('rechaza datos no válidos', async () => {
  assert.equal((await call('POST', '/profiles', { name: '   ', emoji: '🎹' })).status, 400);
  assert.equal((await call('POST', '/profiles', { name: 'x'.repeat(41), emoji: '🎹' })).status, 400);
  const p = (await call('POST', '/profiles', { name: 'Ok', emoji: '🎹' })).body;
  assert.equal((await call('POST', `/profiles/${p.id}/results`, { result: { lessonId: 1 }, day: '2026-12-14' })).status, 400);
  assert.equal((await call('POST', `/profiles/${p.id}/results`, { result: result('x'), day: 'ayer' })).status, 400);
  assert.equal((await call('PUT', `/profiles/${p.id}/progress`, { progress: { xp: 'mucho' } })).status, 400);
  assert.equal((await call('GET', '/profiles/no-existe/state')).status, 404);
  const bad = await app.request('/api/profiles', { method: 'POST', body: '{roto' });
  assert.equal(bad.status, 400);
});

test('importa el avance de antes y descarga la copia', async () => {
  const p = (await call('POST', '/profiles', { name: 'Yo', emoji: '🎹' })).body;
  const old = { version: 1, xp: 120, streak: 2, bestStreak: 3, lastActive: '2026-12-10', dailyGoal: 20, days: {}, lessons: { 'u0-l1': { stars: 3 } }, mastery: {} };
  const r = await call('PUT', `/profiles/${p.id}/progress`, { progress: old });
  assert.equal(r.body.progress.xp, 120);
  assert.deepEqual(r.body.progress.milestones, {}, 'los campos nuevos se completan');

  const backup = await call('GET', '/backup');
  assert.equal(backup.status, 200);
  const head = Buffer.from(backup.body as ArrayBuffer).subarray(0, 15).toString();
  assert.equal(head, 'SQLite format 3');
});
