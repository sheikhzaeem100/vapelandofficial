import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createApp } from './api';
import { createSqliteDB, migrate } from './db';
import { createFsStorage } from './storage';
import { seed } from './seed';

/**
 * Node runtime entry point.
 * The same Hono application is exported for Cloudflare Workers in worker.ts —
 * only the database and storage adapters change.
 */
const port = Number(process.env.PORT || 3000);
const dataDir = process.env.DATA_DIR || '.data';

mkdirSync(dataDir, { recursive: true });

const db = await createSqliteDB(join(dataDir, 'vapeland.db'));
await migrate(db);
await seed(db);

const app = await createApp({
  db,
  storage: await createFsStorage(join(dataDir, 'media')),
  secret: process.env.SESSION_SECRET,
});

// Static client build (Vite output) + SPA fallback for clean URLs.
app.use('*', serveStatic({ root: './dist' }));
app.get('*', serveStatic({ path: './dist/index.html' }));

serve({ fetch: app.fetch, port, hostname: '0.0.0.0' }, (info) => {
  console.log(`VAPELAND server listening on http://0.0.0.0:${info.port}`);
});

export default app;
