import { createApp } from './server/api';
import type { DB } from './server/db';
import type { Storage } from './server/storage';
import { SCHEMA_SQL } from './server/schema';

/**
 * Cloudflare Workers entry point.
 * Bindings (see wrangler.toml):
 *   DB      -> Cloudflare D1 database
 *   BUCKET  -> Cloudflare R2 bucket for uploaded images
 *   ASSETS  -> static asset binding for the built React client
 */
export interface Env {
  DB: D1Database;
  BUCKET: R2Bucket;
  ASSETS?: { fetch: (request: Request) => Promise<Response> };
  SESSION_SECRET?: string;
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD?: string;
}

interface D1PreparedLike {
  bind: (...values: unknown[]) => D1PreparedLike;
  all: <T>() => Promise<{ results: T[] }>;
  first: <T>() => Promise<T | null>;
  run: () => Promise<{ meta?: { changes?: number; last_row_id?: number } }>;
}

function d1Adapter(d1: D1Database): DB {
  const statement = (sql: string, params: unknown[] = []): D1PreparedLike =>
    params.length
      ? (d1.prepare(sql).bind(...params) as unknown as D1PreparedLike)
      : (d1.prepare(sql) as unknown as D1PreparedLike);

  return {
    async all<T>(sql: string, params: unknown[] = []) {
      const { results } = await statement(sql, params).all<T>();
      return results ?? [];
    },
    async first<T>(sql: string, params: unknown[] = []) {
      return (await statement(sql, params).first<T>()) ?? null;
    },
    async run(sql: string, params: unknown[] = []) {
      const result = await statement(sql, params).run();
      return {
        changes: result.meta?.changes ?? 0,
        lastRowId: result.meta?.last_row_id ?? null,
      };
    },
    async exec(sql: string) {
      const statements = sql
        .split(';')
        .map((part) => part.trim())
        .filter(Boolean);
      for (const single of statements) await d1.prepare(single).run();
    },
  };
}

function r2Storage(bucket: R2Bucket): Storage {
  return {
    async put(key, body, contentType) {
      await bucket.put(key, body, { httpMetadata: { contentType } });
    },
    async get(key) {
      const object = await bucket.get(key);
      if (!object) return null;
      const buffer = new Uint8Array(await object.arrayBuffer());
      return {
        body: buffer,
        contentType: object.httpMetadata?.contentType ?? 'application/octet-stream',
      };
    },
    async delete(key) {
      await bucket.delete(key);
    },
  };
}

let ready: Promise<unknown> | null = null;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (env.ASSETS && !url.pathname.startsWith('/api/') && url.pathname !== '/sitemap.xml' && url.pathname !== '/robots.txt') {
      const asset = await env.ASSETS.fetch(request);
      if (asset.status !== 404) return asset;
    }

    const db = d1Adapter(env.DB);
    if (!ready) {
      ready = (async () => {
        const statements = SCHEMA_SQL.split(';')
          .map((part) => part.trim())
          .filter(Boolean);
        for (const statement of statements) {
          try {
            await env.DB.prepare(statement).run();
          } catch {
            /* table already exists */
          }
        }
      })();
    }
    await ready;

    const app = await createApp({
      db,
      storage: r2Storage(env.BUCKET),
      secret: env.SESSION_SECRET,
    });

    return app.fetch(request, env);
  },
};
