// API JSON con Hono.
//
//   GET    /api/profiles                          perfiles de la casa, con XP y última actividad
//   POST   /api/profiles               {name, emoji}
//   PATCH  /api/profiles/:id           {name?, emoji?}
//   DELETE /api/profiles/:id
//   GET    /api/profiles/:id/state                {profile, progress, prefs}
//   POST   /api/profiles/:id/results   {result, day}        → {progress}
//   PUT    /api/profiles/:id/milestones/:mid {done}         → {progress}
//   PUT    /api/profiles/:id/prefs     {prefs}
//   PUT    /api/profiles/:id/progress  {progress}  importar el avance guardado antes en el navegador
//   GET    /api/backup                            la base de datos entera (.sqlite)
//
// La app (archivos) la sirve server/index.ts: con Vite en desarrollo, desde dist/ en producción.
import { Hono, type Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import type { Store } from './db.ts';
import type { LessonResult, Progress } from '../src/lib/progress.ts';

const MAX_BODY = 1_000_000;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function fail(status: 400 | 404 | 413, message: string): never {
  throw new HTTPException(status, { message });
}

async function body(c: Context): Promise<Record<string, unknown>> {
  const text = await c.req.text();
  if (text.length > MAX_BODY) fail(413, 'Demasiados datos.');
  if (!text) return {};
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    fail(400, 'JSON no válido.');
  }
  return isObject(v) ? v : fail(400, 'JSON no válido.');
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function cleanName(v: unknown): string {
  if (typeof v !== 'string') fail(400, 'Falta el nombre.');
  const name = v.trim().replace(/\s+/g, ' ');
  if (!name || name.length > 40) fail(400, 'El nombre debe tener entre 1 y 40 caracteres.');
  return name;
}

function cleanEmoji(v: unknown): string {
  if (typeof v !== 'string' || !v || [...v].length > 4) fail(400, 'Avatar no válido.');
  return v;
}

function checkResult(v: unknown): LessonResult {
  if (
    !isObject(v) ||
    typeof v.lessonId !== 'string' ||
    !Number.isInteger(v.total) ||
    !Number.isInteger(v.firstTryCorrect) ||
    !Array.isArray(v.answers) ||
    (v.mistakes !== undefined && !Array.isArray(v.mistakes)) ||
    (v.assisted !== undefined && !Number.isInteger(v.assisted))
  )
    fail(400, 'Resultado de lección no válido.');
  return v as unknown as LessonResult;
}

function checkProgress(v: unknown): Progress {
  if (!isObject(v) || v.version !== 1 || typeof v.xp !== 'number' || !isObject(v.lessons)) fail(400, 'Avance no válido.');
  return v as unknown as Progress;
}

export function createApp(store: Store) {
  const app = new Hono().basePath('/api');

  app.onError((e, c) => {
    if (e instanceof HTTPException) return c.json({ error: e.message }, e.status);
    console.error(e);
    return c.json({ error: 'Error del servidor.' }, 500);
  });
  app.notFound((c) => c.json({ error: 'No existe.' }, 404));
  app.use(async (c, next) => {
    await next();
    c.header('cache-control', 'no-store');
  });

  /** El perfil de la ruta, o 404. */
  const profileOf = (c: Context) => {
    const id = c.req.param('id') ?? '';
    return store.getProfile(id) ?? fail(404, 'Ese perfil no existe.');
  };

  app.get('/profiles', (c) => c.json(store.listProfiles()));

  app.post('/profiles', async (c) => {
    const b = await body(c);
    return c.json(store.createProfile(cleanName(b.name), cleanEmoji(b.emoji)), 201);
  });

  app.patch('/profiles/:id', async (c) => {
    const { id } = profileOf(c);
    const b = await body(c);
    store.updateProfile(id, {
      name: b.name === undefined ? undefined : cleanName(b.name),
      emoji: b.emoji === undefined ? undefined : cleanEmoji(b.emoji),
    });
    return c.json(store.getProfile(id));
  });

  app.delete('/profiles/:id', (c) => {
    store.deleteProfile(profileOf(c).id);
    return c.json({ ok: true });
  });

  app.get('/profiles/:id/state', (c) => {
    const profile = profileOf(c);
    return c.json({ profile, progress: store.getProgress(profile.id), prefs: store.getPrefs(profile.id) });
  });

  app.post('/profiles/:id/results', async (c) => {
    const { id } = profileOf(c);
    const b = await body(c);
    if (typeof b.day !== 'string' || !DAY.test(b.day)) fail(400, 'Fecha no válida.');
    return c.json({ progress: store.addResult(id, checkResult(b.result), b.day) });
  });

  app.put('/profiles/:id/milestones/:mid', async (c) => {
    const { id } = profileOf(c);
    const b = await body(c);
    if (typeof b.done !== 'boolean') fail(400, 'Falta "done".');
    return c.json({ progress: store.setMilestone(id, c.req.param('mid'), b.done) });
  });

  app.put('/profiles/:id/prefs', async (c) => {
    const { id } = profileOf(c);
    const b = await body(c);
    if (!isObject(b.prefs)) fail(400, 'Preferencias no válidas.');
    store.savePrefs(id, b.prefs);
    return c.json({ ok: true });
  });

  app.put('/profiles/:id/progress', async (c) => {
    const { id } = profileOf(c);
    const b = await body(c);
    store.saveProgress(id, checkProgress(b.progress));
    return c.json({ progress: store.getProgress(id) });
  });

  app.get('/backup', (c) => {
    const file = join(tmpdir(), `tecla-${randomUUID()}.sqlite`);
    try {
      store.backupTo(file);
      const day = new Date().toISOString().slice(0, 10);
      return c.body(readFileSync(file), 200, {
        'content-type': 'application/vnd.sqlite3',
        'content-disposition': `attachment; filename="tecla-a-tecla-${day}.sqlite"`,
      });
    } finally {
      rmSync(file, { force: true });
    }
  });

  return app;
}
