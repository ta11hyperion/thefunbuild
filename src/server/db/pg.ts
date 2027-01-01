import { Pool, type PoolClient, type PoolConfig, type QueryResult, type QueryResultRow } from 'pg';
import type { DatabaseConfig } from './config';

// The one place a PostgreSQL connection is made. Every component (the Drizzle client in ./client.ts, the
// Spaces knowledge module, scripts and tests) builds its pool here, so TLS, limits and idle-error handling
// live in one module. tests/db-boundaries.test.ts allows no other pg Pool or Client.
// Server-only. Never import this module from a client component.
if (typeof window !== 'undefined') {
  throw new Error('src/server/db/pg.ts must not be bundled for the browser');
}

export type { Pool, PoolClient, PoolConfig };

/** Anything that runs a query: a pool, a client inside a transaction. */
export type Queryable = { query<R extends QueryResultRow = QueryResultRow>(text: string, params?: unknown[]): Promise<QueryResult<R>> };

export type PoolLimits = Pick<PoolConfig, 'max' | 'idleTimeoutMillis' | 'connectionTimeoutMillis' | 'keepAlive' | 'statement_timeout' | 'query_timeout'>;

// Initial limits for a small MVP. Per warm server instance, not global (see ../thefunbuild-docs/h07d/VERCEL_DEPLOYMENT.md).
// keepAlive stops idle TCP connections from silently dying behind the Aiven load balancer.
// The timeouts stop one stuck query from holding a connection of the three indefinitely.
export const POOL_LIMITS = {
  max: 3,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 5000,
  keepAlive: true,
  statement_timeout: 15000,
  query_timeout: 20000,
} as const satisfies PoolLimits;

export type PoolOptions = {
  /** Replaces POOL_LIMITS as a whole (a component with different needs states all of its limits). */
  limits?: PoolLimits;
  /** Shown in pg_stat_activity. */
  applicationName?: string;
  /** Server options for every session, e.g. '-c default_transaction_isolation=serializable'. */
  options?: string;
  /** Replaces the idle-client error logger (tests that end sessions on purpose pass a no-op). */
  onIdleError?: (error: NodeJS.ErrnoException) => void;
};

// TLS is always verified. Hostname checking stays on (Node default).
// A supplied Aiven CA replaces the default roots; without one, Node's trusted chain is used.
export function buildPoolConfig(config: DatabaseConfig, o: PoolOptions = {}): PoolConfig {
  return {
    connectionString: config.connectionString,
    ...(o.limits ?? POOL_LIMITS),
    ...(o.applicationName ? { application_name: o.applicationName } : {}),
    ...(o.options ? { options: o.options } : {}),
    ssl: {
      rejectUnauthorized: true,
      ...(config.caPem ? { ca: config.caPem } : {}),
    },
  };
}

export function createPool(config: DatabaseConfig, o: PoolOptions = {}): Pool {
  const pool = new Pool(buildPoolConfig(config, o));
  // Without a listener, an idle-client error would crash the process. Log only the error code.
  pool.on('error', o.onIdleError ?? ((error: NodeJS.ErrnoException) => {
    console.error('Idle database client error', { code: error.code ?? 'unknown' });
  }));
  return pool;
}

export type TransactionOptions = {
  /** Default READ COMMITTED, stated explicitly so a session default cannot change it. */
  isolation?: 'READ COMMITTED' | 'REPEATABLE READ' | 'SERIALIZABLE';
  /** Further attempts after a deadlock (40P01). Default 3. */
  deadlockRetries?: number;
  /** Called before each retry (tests and logs). */
  onRetry?: (info: { attempt: number; code: string }) => void;
};

/**
 * Runs fn in one transaction on one client; rolls back on any error. A transaction chosen as a deadlock victim is
 * rolled back whole and retried, a bounded number of times: fn must only touch the database, so a retry repeats
 * nothing that the rollback did not undo.
 */
export async function withTransaction<T>(pool: Pool, fn: (client: PoolClient) => Promise<T>, opts: TransactionOptions = {}): Promise<T> {
  const retries = opts.deadlockRetries ?? 3;
  for (let attempt = 0; ; attempt++) {
    const client = await pool.connect();
    try {
      await client.query(`BEGIN ISOLATION LEVEL ${opts.isolation ?? 'READ COMMITTED'}`);
      const out = await fn(client);
      await client.query('COMMIT');
      return out;
    } catch (e) {
      await client.query('ROLLBACK').catch(() => {});
      if ((e as { code?: string }).code !== '40P01' || attempt >= retries) throw e;
      opts.onRetry?.({ attempt: attempt + 1, code: '40P01' });
    } finally {
      client.release();
    }
    await new Promise((r) => setTimeout(r, 50 * 2 ** attempt + Math.floor(Math.random() * 50)));
  }
}
