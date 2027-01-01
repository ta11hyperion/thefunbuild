import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DatabaseConfigError,
  decodeCaCertificate,
  isDatabaseConfigured,
  loadDatabaseConfig,
  parseDatabaseUrl,
} from '@/server/db/config';
import { buildPoolConfig } from '@/server/db/client';

// Throwaway self-signed certificate used only to exercise PEM validation. Not a real CA.
const TEST_PEM = `-----BEGIN CERTIFICATE-----
MIIDHTCCAgWgAwIBAgIUcH5A5qcbJHglFXhLV8UIZb6aRDgwDQYJKoZIhvcNAQEL
BQAwHjEcMBoGA1UEAwwTdGhlZnVuYnVpbGQtdGVzdC1jYTAeFw0yNjEwMTcxOTEy
MTBaFw0zNjEwMTQxOTEyMTBaMB4xHDAaBgNVBAMME3RoZWZ1bmJ1aWxkLXRlc3Qt
Y2EwggEiMA0GCSqGSIb3DQEBAQUAA4IBDwAwggEKAoIBAQDp5fSH1hAUMSmElSjI
jamHMKXgQ4V07omLnPPZdbiB1HBGF2ZfuQ3aZ8OD8tHbZfx/+6xAKEuuXyyNLBu7
H9UROav/sIJGa4N/9KKcOnbgWYGVyOLd6H0hJSrow74HqM02SbDH8k1CtuONjR/V
lbshP1f4UNotm5xxz5YKhF+kfuiEPANUcUYjRSsEDf9MeCgnWWsd6VxaqewJgB/n
fsuPRV9Dzprgz9NDAogbyfIVoDWJatbesjROw/mxGfeUvxm17Hi6kXamgPgRa5qB
QDJ/6x//fWSyKacvF3D5y+yn+HZAgKxVJr3LalwT5CqKyyyZ7XNKByb23rCVqWub
lYKZAgMBAAGjUzBRMB0GA1UdDgQWBBRfrveZu2WfKJ0QTE48hkCjQy4VuzAfBgNV
HSMEGDAWgBRfrveZu2WfKJ0QTE48hkCjQy4VuzAPBgNVHRMBAf8EBTADAQH/MA0G
CSqGSIb3DQEBCwUAA4IBAQBFHRNDhQD4yJQ36Axt18NysuLB5HX20jmrowcaVXGP
7xoWq4J1VE4IWE2yN3C2isOZGkwl22VGaKVqTECEMCYmYJjQbvWETpeFZ4pU3vGZ
0ftI7kfEBR/oq4GcwpLA6Z2XkQ9A/5YTInv6x68FVxbvdfshyfNNShqJkIY7/mj7
D+SJfA2KqXaIZmnPm8nZywHW4Him62iACHpFopcacq7iY/seOM5Z1zDLtAsocsXB
4b5uX2A2895yr0jHDqnV9/9Ngj/SPkwIxWTAU3fs+iBnUVbVyPvyRnZg6EfUlaQa
kF++SmosEgchEovw2PqHh4UkI/fyRxc5yWnpqOicfsJB
-----END CERTIFICATE-----
`;

const TEST_USER = 'test_app_user';
const TEST_PASSWORD = 'S3cret-Test-Pw';
const TEST_HOST = 'db-test-host.example.invalid';
const VALID_URL = `postgres://${TEST_USER}:${TEST_PASSWORD}@${TEST_HOST}:12345/thefunbuilddb`;

function expectNoCredentials(message: string) {
  expect(message).not.toContain(TEST_PASSWORD);
  expect(message).not.toContain(TEST_USER);
  expect(message).not.toContain(TEST_HOST);
  expect(message).not.toContain('postgres://');
}

afterEach(() => {
  vi.resetModules();
  vi.doUnmock('pg');
  vi.unstubAllEnvs();
});

describe('database configuration', () => {
  it('rejects a missing DATABASE_URL', () => {
    expect(() => loadDatabaseConfig({})).toThrow(DatabaseConfigError);
    expect(() => loadDatabaseConfig({ DATABASE_URL: '   ' })).toThrow('DATABASE_URL is not configured');
  });

  it('accepts a valid thefunbuilddb URL', () => {
    const config = loadDatabaseConfig({ DATABASE_URL: VALID_URL });
    expect(config.databaseName).toBe('thefunbuilddb');
    expect(config.host).toBe(TEST_HOST);
    expect(config.caPem).toBeUndefined();
  });

  it('accepts the postgresql: scheme as well as postgres:', () => {
    const url = VALID_URL.replace('postgres://', 'postgresql://');
    expect(() => parseDatabaseUrl(url)).not.toThrow();
  });

  it('rejects any other database name', () => {
    const url = `postgres://${TEST_USER}:${TEST_PASSWORD}@${TEST_HOST}:12345/defaultdb`;
    expect(() => parseDatabaseUrl(url)).toThrow('must select the thefunbuilddb database');
  });

  it('rejects a malformed URL', () => {
    expect(() => parseDatabaseUrl('not a url at all')).toThrow('DATABASE_URL is not a valid URL');
  });

  it('rejects an unsupported protocol', () => {
    const url = VALID_URL.replace('postgres://', 'mysql://');
    expect(() => parseDatabaseUrl(url)).toThrow('postgresql: or postgres:');
  });

  it('rejects a URL without a username or password', () => {
    expect(() => parseDatabaseUrl(`postgres://${TEST_HOST}/thefunbuilddb`)).toThrow('username and password');
    expect(() => parseDatabaseUrl(`postgres://${TEST_USER}@${TEST_HOST}/thefunbuilddb`)).toThrow(
      'username and password',
    );
  });

  it('rejects a URL without a hostname', () => {
    // The WHATWG parser may reject an empty host before the explicit hostname check runs.
    expect(() => parseDatabaseUrl(`postgres://${TEST_USER}:${TEST_PASSWORD}@/thefunbuilddb`)).toThrow(
      DatabaseConfigError,
    );
    expect(() => parseDatabaseUrl(`postgres://${TEST_USER}:${TEST_PASSWORD}@/thefunbuilddb`)).toThrow(
      /valid URL|must include a hostname/,
    );
  });

  it.each(['sslmode=disable', 'sslmode=require', 'sslrootcert=/tmp/ca.pem', 'ssl=false', 'uselibpqcompat=true'])(
    'rejects TLS overrides in the connection string (%s)',
    (param) => {
      expect(() => parseDatabaseUrl(`${VALID_URL}?${param}`)).toThrow('must not set TLS options');
    },
  );

  it('rejects invalid base64 for the CA certificate', () => {
    expect(() => decodeCaCertificate('@@@not-base64@@@')).toThrow('not valid base64');
  });

  it('rejects base64 that does not decode to a PEM certificate', () => {
    const notPem = Buffer.from('just some text, not a certificate').toString('base64');
    expect(() => decodeCaCertificate(notPem)).toThrow('does not decode to a PEM certificate');
  });

  it('rejects a PEM block that is not a parsable certificate', () => {
    const broken = '-----BEGIN CERTIFICATE-----\nAAAA\n-----END CERTIFICATE-----\n';
    expect(() => decodeCaCertificate(Buffer.from(broken).toString('base64'))).toThrow(
      'does not contain a parsable certificate',
    );
  });

  it('accepts a valid base64-encoded PEM certificate', () => {
    const encoded = Buffer.from(TEST_PEM).toString('base64');
    const config = loadDatabaseConfig({ DATABASE_URL: VALID_URL, AIVEN_CA_CERT_BASE64: encoded });
    expect(config.caPem).toContain('-----BEGIN CERTIFICATE-----');
  });

  it('keeps credentials out of every error message', () => {
    const cases: Array<() => void> = [
      () => parseDatabaseUrl(VALID_URL.replace('postgres://', 'mysql://')),
      () => parseDatabaseUrl(`postgres://${TEST_USER}:${TEST_PASSWORD}@${TEST_HOST}/wrongdb`),
      () => parseDatabaseUrl(`postgres://${TEST_USER}:${TEST_PASSWORD}@${TEST_HOST}/thefunbuilddb?sslmode=disable`),
      () => loadDatabaseConfig({ DATABASE_URL: `${TEST_USER}:${TEST_PASSWORD}@@@` }),
      () => loadDatabaseConfig({ DATABASE_URL: VALID_URL, AIVEN_CA_CERT_BASE64: 'bad base64 !!' }),
    ];
    for (const attempt of cases) {
      let message = '';
      try {
        attempt();
      } catch (error) {
        message = (error as Error).message;
      }
      expect(message.length).toBeGreaterThan(0);
      expectNoCredentials(message);
    }
  });

  it('reports whether DATABASE_URL is set without validating it', () => {
    expect(isDatabaseConfigured({})).toBe(false);
    expect(isDatabaseConfigured({ DATABASE_URL: 'anything' })).toBe(true);
  });

  it('never disables certificate verification in the pool configuration', () => {
    const withoutCa = buildPoolConfig(loadDatabaseConfig({ DATABASE_URL: VALID_URL }));
    const withCa = buildPoolConfig(
      loadDatabaseConfig({ DATABASE_URL: VALID_URL, AIVEN_CA_CERT_BASE64: Buffer.from(TEST_PEM).toString('base64') }),
    );

    for (const poolConfig of [withoutCa, withCa]) {
      expect(poolConfig.ssl).toMatchObject({ rejectUnauthorized: true });
      expect(JSON.stringify(poolConfig.ssl)).not.toContain('false');
    }
    expect(withCa.ssl).toMatchObject({ ca: expect.stringContaining('BEGIN CERTIFICATE') });
    expect(withoutCa.ssl).not.toHaveProperty('ca');
  });

  it('uses the bounded pool limits', () => {
    const poolConfig = buildPoolConfig(loadDatabaseConfig({ DATABASE_URL: VALID_URL }));
    expect(poolConfig).toMatchObject({ max: 3, idleTimeoutMillis: 10000, connectionTimeoutMillis: 5000 });
  });
});

describe('database client initialization', () => {
  it('does not create a pool on import', async () => {
    const PoolSpy = vi.fn(function FakePool() {
      return { on: vi.fn(), end: vi.fn() };
    });
    vi.doMock('pg', () => ({ Pool: PoolSpy }));
    vi.resetModules();

    await import('@/server/db/client');
    expect(PoolSpy).not.toHaveBeenCalled();
  });

  it('fails with a configuration error and no pool when DATABASE_URL is missing', async () => {
    const PoolSpy = vi.fn(function FakePool() {
      return { on: vi.fn(), end: vi.fn() };
    });
    vi.doMock('pg', () => ({ Pool: PoolSpy }));
    vi.resetModules();

    const client = await import('@/server/db/client');
    expect(() => client.getDatabase({})).toThrow('DATABASE_URL is not configured');
    expect(PoolSpy).not.toHaveBeenCalled();
  });

  it('creates exactly one pool and reuses it', async () => {
    const PoolSpy = vi.fn(function FakePool() {
      return { on: vi.fn(), end: vi.fn().mockResolvedValue(undefined) };
    });
    vi.doMock('pg', () => ({ Pool: PoolSpy }));
    vi.resetModules();

    const client = await import('@/server/db/client');
    const first = client.getDatabase({ DATABASE_URL: VALID_URL });
    const second = client.getDatabase({ DATABASE_URL: VALID_URL });

    expect(first).toBe(second);
    expect(PoolSpy).toHaveBeenCalledTimes(1);
    await client.closeDatabase();
  });
});

describe('named connection URL variables (least-privilege logins) and pool options', () => {
  it('reads the named variable, and its errors name that variable', () => {
    const env = { DATABASE_URL: 'not used', SPACES_KB_WRITER_DATABASE_URL: VALID_URL };
    expect(loadDatabaseConfig(env, 'SPACES_KB_WRITER_DATABASE_URL').connectionString).toBe(VALID_URL);
    expect(() => loadDatabaseConfig({}, 'SPACES_KB_WRITER_DATABASE_URL')).toThrow('SPACES_KB_WRITER_DATABASE_URL is not configured');
    expect(() => loadDatabaseConfig({ SPACES_KB_WRITER_DATABASE_URL: `${VALID_URL}?sslmode=disable` }, 'SPACES_KB_WRITER_DATABASE_URL'))
      .toThrow(/^SPACES_KB_WRITER_DATABASE_URL must not set TLS options/);
    expect(isDatabaseConfigured(env, 'SPACES_KB_WRITER_DATABASE_URL')).toBe(true);
  });

  it('accepts only *DATABASE_URL variable names', () => {
    expect(() => loadDatabaseConfig({ OPENAI_API_KEY: VALID_URL }, 'OPENAI_API_KEY')).toThrow('the connection URL variable must be named *DATABASE_URL');
  });

  it('a component may state its own limits and session options; TLS stays verified', () => {
    const config = buildPoolConfig(loadDatabaseConfig({ DATABASE_URL: VALID_URL }), {
      limits: { max: 4, statement_timeout: 60_000 }, applicationName: 'kb-test', options: '-c default_transaction_isolation=serializable',
    });
    expect(config).toMatchObject({ max: 4, statement_timeout: 60_000, application_name: 'kb-test', options: '-c default_transaction_isolation=serializable', ssl: { rejectUnauthorized: true } });
    expect(config.query_timeout).toBeUndefined();
  });
});
