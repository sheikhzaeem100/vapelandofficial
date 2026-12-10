import { SCHEMA_SQL } from './schema';

/**
 * Minimal database contract implemented by both runtimes:
 *  - Node  -> better-sqlite3 (local SQLite file)
 *  - Worker -> Cloudflare D1 (prepare/bind/all/first/run)
 * The subset is intentionally identical to D1's API so route code is portable.
 */
export interface DB {
  all<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  first<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null>;
  run(sql: string, params?: unknown[]): Promise<{ changes: number; lastRowId: number | null }>;
  exec(sql: string): Promise<void>;
}

function normalise(params: unknown[] = []): (string | number | null)[] {
  return params.map((p) => {
    if (p === undefined || p === null) return null;
    if (typeof p === 'boolean') return p ? 1 : 0;
    if (typeof p === 'number' || typeof p === 'string') return p;
    return String(p);
  });
}

export async function migrate(db: DB): Promise<void> {
  await db.exec(SCHEMA_SQL);
}

export async function createSqliteDB(filename: string): Promise<DB> {
  const { default: Database } = await import('better-sqlite3');
  const sqlite = new Database(filename);
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');
  sqlite.pragma('busy_timeout = 5000');

  return {
    async all<T>(sql: string, params: unknown[] = []) {
      return sqlite.prepare(sql).all(...normalise(params)) as T[];
    },
    async first<T>(sql: string, params: unknown[] = []) {
      const row = sqlite.prepare(sql).get(...normalise(params));
      return (row as T) ?? null;
    },
    async run(sql: string, params: unknown[] = []) {
      const info = sqlite.prepare(sql).run(...normalise(params));
      return {
        changes: info.changes,
        lastRowId: info.lastInsertRowid != null ? Number(info.lastInsertRowid) : null,
      };
    },
    async exec(sql: string) {
      sqlite.exec(sql);
    },
  };
}
