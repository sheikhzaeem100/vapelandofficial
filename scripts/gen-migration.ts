/**
 * Generates migrations/0001_init.sql from the canonical DDL in server/schema.ts so
 * the Cloudflare D1 migration history and the runtime schema never drift apart.
 *
 *   npm run migrations
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { SCHEMA_SQL } from '../server/schema';

const header = `-- VAPELAND — initial schema\n-- Generated from server/schema.ts by scripts/gen-migration.ts. Do not edit by hand.\n-- Apply locally:  wrangler d1 migrations apply vapeland --local\n-- Apply remotely: wrangler d1 migrations apply vapeland --remote\n\n`;

mkdirSync('migrations', { recursive: true });
writeFileSync('migrations/0001_init.sql', `${header}${SCHEMA_SQL.trim()}\n`, 'utf8');
console.log(`Wrote migrations/0001_init.sql (${SCHEMA_SQL.length} bytes of DDL)`);
