// Database outage handling: only real connection and timeout signals become a 503. Everything
// else still surfaces, and the response and log never carry internal details.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UNAVAILABLE_MESSAGE, guardDatabase, isDatabaseUnavailable } from '@/server/http/outage';

afterEach(() => vi.restoreAllMocks());

describe('isDatabaseUnavailable', () => {
  it('recognises connection failures, shutdowns and timeouts, including wrapped driver errors', () => {
    expect(isDatabaseUnavailable(Object.assign(new Error('connect failed'), { code: 'ECONNREFUSED' }))).toBe(true);
    expect(isDatabaseUnavailable(Object.assign(new Error('Failed query: select 1'), { cause: { code: '08006' } }))).toBe(true);
    expect(isDatabaseUnavailable(Object.assign(new Error('terminating'), { code: '57P01' }))).toBe(true);
    expect(isDatabaseUnavailable(new Error('timeout exceeded when trying to connect'))).toBe(true);
    expect(isDatabaseUnavailable(new Error('Query read timeout'))).toBe(true);
  });

  it('does not treat ordinary failures as an outage', () => {
    expect(isDatabaseUnavailable(new Error('boom'))).toBe(false);
    expect(isDatabaseUnavailable(Object.assign(new Error('duplicate key'), { code: '23505' }))).toBe(false);
    expect(isDatabaseUnavailable(new Error('DATABASE_URL is not configured'))).toBe(false);
  });
});

describe('guardDatabase', () => {
  it('turns an outage into a 503 with a friendly message and no internal detail', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const handler = guardDatabase(async () => {
      throw Object.assign(new Error('connect ECONNREFUSED 10.0.0.5:5432 postgres://user:secret@host'), { code: 'ECONNREFUSED' });
    });
    const response = await handler();
    expect(response.status).toBe(503);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const body = await response.text();
    expect(body).toBe(JSON.stringify({ error: UNAVAILABLE_MESSAGE }));
    expect(body).not.toMatch(/ECONNREFUSED|10\.0\.0\.5|secret|postgres/);
    expect(logged).toHaveBeenCalledWith('Database unavailable', { signal: 'ECONNREFUSED' });
    expect(JSON.stringify(logged.mock.calls)).not.toMatch(/secret|10\.0\.0\.5/);
  });

  it('rethrows other errors, so they are still reported as failures', async () => {
    const handler = guardDatabase(async () => {
      throw new Error('unexpected');
    });
    await expect(handler()).rejects.toThrow('unexpected');
  });

  it('leaves authorization and validation responses unchanged', async () => {
    const handler = guardDatabase(async () => Response.json({ error: 'Sign in to continue' }, { status: 401 }));
    const response = await handler();
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'Sign in to continue' });
  });
});
