import type { Pool } from 'pg';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { loadDatabaseConfig, type EnvSource } from './config';
import { createPool } from './pg';
import { schema } from './schema';

// Server-only. Never import this module from a client component.
if (typeof window !== 'undefined') {
  throw new Error('src/server/db/client.ts must not be bundled for the browser');
}

// Pools are built in ./pg.ts (the one place a connection is made); re-exported for existing callers.
export { POOL_LIMITS, buildPoolConfig, createPool } from './pg';

export type Database = NodePgDatabase<typeof schema>;

let current: { pool: Pool; db: Database } | undefined;

// Lazy: nothing connects or validates configuration until the first call.
// Returns the same instance for the life of the warm server process.
export function getDatabase(env: EnvSource = process.env): Database {
  if (!current) {
    const pool = createPool(loadDatabaseConfig(env));
    current = { pool, db: drizzle(pool, { schema }) };
  }
  return current.db;
}

// For CLI diagnostics and tests. Ends the shared pool and allows a fresh one later.
export async function closeDatabase(): Promise<void> {
  if (!current) {
    return;
  }
  const { pool } = current;
  current = undefined;
  await pool.end();
}
