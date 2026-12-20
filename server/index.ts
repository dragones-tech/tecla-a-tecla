// El único servidor de Tecla a Tecla: la API (Hono + SQLite) y la app, en un solo puerto.
//
//   npm run dev    desarrollo: la app pasa por Vite (recarga al guardar); base de datos data/dev.sqlite
//   npm start      producción: la app compilada de dist/ (antes, npm run build); base de datos data/tecla.sqlite
//
// Variables de entorno:
//   PORT  puerto (5173 en desarrollo, 4317 en producción)
//   HOST  interfaz (127.0.0.1: solo este equipo). Para abrirlo a la red de casa, HOST=0.0.0.0;
//         ojo: aún no hay inicio de sesión, y el piano (Web MIDI) solo funciona con HTTPS o localhost.
//   DB    archivo de la base de datos
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import { Hono } from 'hono';
import { getRequestListener } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Store } from './db.ts';
import { createApp } from './app.ts';

const root = join(import.meta.dirname, '..');
const dev = process.argv.includes('--dev');
const port = Number(process.env.PORT ?? (dev ? 5173 : 4317));
const host = process.env.HOST ?? '127.0.0.1';
const dbPath = process.env.DB ?? join(root, 'data', dev ? 'dev.sqlite' : 'tecla.sqlite');
const dist = join(root, 'dist');

const store = new Store(dbPath);
const api = createApp(store);
const server = createServer();
let handle: (req: IncomingMessage, res: ServerResponse) => unknown;

if (dev) {
  // Vite solo como middleware, dentro de este mismo servidor (también su recarga en caliente).
  const { createServer: createVite } = await import('vite');
  const vite = await createVite({ root, server: { middlewareMode: true, hmr: { server } }, appType: 'spa' });
  const toApi = getRequestListener(api.fetch);
  handle = (req, res) => (req.url?.startsWith('/api/') ? toApi(req, res) : vite.middlewares(req, res));
  server.on('close', () => vite.close());
} else {
  if (!existsSync(join(dist, 'index.html'))) {
    console.error('No encuentro dist/. Compila la app antes: npm run build');
    process.exit(1);
  }
  const site = new Hono();
  site.route('/', api);
  // Los archivos de assets/ llevan su huella en el nombre: se pueden guardar para siempre.
  site.use('/assets/*', async (c, next) => {
    await next();
    if (c.res.ok) c.header('cache-control', 'public, max-age=31536000, immutable');
  });
  site.all('/api/*', (c) => c.json({ error: 'No existe.' }, 404));
  site.use('/*', serveStatic({ root: dist }));
  // App de una sola página: cualquier otra ruta devuelve index.html.
  site.get('/*', serveStatic({ root: dist, path: 'index.html' }));
  handle = getRequestListener(site.fetch);
}

server.on('request', (req, res) => handle(req, res));
server.listen(port, host, () => {
  console.log(`Tecla a Tecla ${dev ? '(desarrollo) ' : ''}en http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`);
  console.log(`Base de datos: ${dbPath}`);
});

for (const sig of ['SIGINT', 'SIGTERM'] as const)
  process.on(sig, () => {
    server.close();
    store.close();
    process.exit(0);
  });
