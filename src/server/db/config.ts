import { X509Certificate } from 'node:crypto';
import { z } from 'zod';

export const REQUIRED_DATABASE_NAME = 'thefunbuilddb';

// Errors carry fixed messages only. Never interpolate DATABASE_URL, credentials,
// hostnames or certificate contents into an error.
export class DatabaseConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DatabaseConfigError';
  }
}

// Accepts process.env or any plain record of the same shape (used by tests).
export type EnvSource = Record<string, string | undefined>;

export type DatabaseConfig = {
  connectionString: string;
  host: string;
  databaseName: string;
  // PEM text of the Aiven CA, or undefined to use Node's trusted root chain.
  caPem?: string;
};

const envSchema = z.object({
  AIVEN_CA_CERT_BASE64: z.string().optional(),
});

// The variable holding the connection URL. DATABASE_URL is the application's (and the migrating admin's) login;
// a component with its own least-privilege login names its variable, e.g. SPACES_KB_WRITER_DATABASE_URL.
const URL_VAR = /^([A-Z][A-Z0-9_]*_)?DATABASE_URL$/;
function checkedUrlVar(urlVar: string): string {
  if (!URL_VAR.test(urlVar)) throw new DatabaseConfigError('the connection URL variable must be named *DATABASE_URL');
  return urlVar;
}

const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

// Connection-string options that control TLS. They are rejected rather than merged,
// so the verified TLS configuration in client.ts cannot be silently weakened.
function hasTlsOverride(params: URLSearchParams): string | undefined {
  for (const key of params.keys()) {
    if (key.toLowerCase().startsWith('ssl') || key.toLowerCase() === 'uselibpqcompat') {
      return key;
    }
  }
  return undefined;
}

export function parseDatabaseUrl(rawUrl: string, urlVar = 'DATABASE_URL'): { host: string; databaseName: string } {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new DatabaseConfigError(`${urlVar} is not a valid URL`);
  }

  if (url.protocol !== 'postgresql:' && url.protocol !== 'postgres:') {
    throw new DatabaseConfigError(`${urlVar} must use the postgresql: or postgres: protocol`);
  }

  if (!url.username || !url.password) {
    throw new DatabaseConfigError(`${urlVar} must include a username and password`);
  }

  if (!url.hostname) {
    throw new DatabaseConfigError(`${urlVar} must include a hostname`);
  }

  let databaseName: string;
  try {
    databaseName = decodeURIComponent(url.pathname.replace(/^\//, ''));
  } catch {
    throw new DatabaseConfigError(`${urlVar} database name is not valid`);
  }
  if (databaseName !== REQUIRED_DATABASE_NAME) {
    throw new DatabaseConfigError(`${urlVar} must select the ${REQUIRED_DATABASE_NAME} database`);
  }

  const tlsOverride = hasTlsOverride(url.searchParams);
  if (tlsOverride) {
    throw new DatabaseConfigError(
      `${urlVar} must not set TLS options (found "${tlsOverride}"); TLS is configured by the application`,
    );
  }

  return { host: url.hostname, databaseName };
}

// Accepts base64 of a single PEM certificate. Validates with Node's X509 parser.
export function decodeCaCertificate(base64Value: string): string {
  const compact = base64Value.replace(/\s+/g, '');
  if (compact.length === 0 || compact.length % 4 !== 0 || !BASE64_PATTERN.test(compact)) {
    throw new DatabaseConfigError('AIVEN_CA_CERT_BASE64 is not valid base64');
  }

  const pem = Buffer.from(compact, 'base64').toString('utf8');
  if (!pem.includes('-----BEGIN CERTIFICATE-----') || !pem.includes('-----END CERTIFICATE-----')) {
    throw new DatabaseConfigError('AIVEN_CA_CERT_BASE64 does not decode to a PEM certificate');
  }

  try {
    new X509Certificate(pem);
  } catch {
    throw new DatabaseConfigError('AIVEN_CA_CERT_BASE64 does not contain a parsable certificate');
  }

  return pem;
}

// Validates database configuration. Throws DatabaseConfigError when the URL variable
// (DATABASE_URL unless named) is missing, so only database operations need it. Callers
// that do not need the database never call this.
export function loadDatabaseConfig(env: EnvSource = process.env, urlVar = 'DATABASE_URL'): DatabaseConfig {
  const parsed = envSchema.parse(env);

  const rawUrl = env[checkedUrlVar(urlVar)]?.trim();
  if (!rawUrl) {
    throw new DatabaseConfigError(`${urlVar} is not configured`);
  }

  const { host, databaseName } = parseDatabaseUrl(rawUrl, urlVar);

  const rawCa = parsed.AIVEN_CA_CERT_BASE64?.trim();
  const caPem = rawCa ? decodeCaCertificate(rawCa) : undefined;

  return {
    connectionString: rawUrl,
    host,
    databaseName,
    caPem,
  };
}

// True when DATABASE_URL is set, without validating it. Lets scripts report
// "not executed" instead of a configuration error.
export function isDatabaseConfigured(env: EnvSource = process.env, urlVar = 'DATABASE_URL'): boolean {
  return Boolean(env[checkedUrlVar(urlVar)]?.trim());
}

// Loads an env file into process.env without overriding values already set. Scripts and tests only;
// an absent file is not an error (the caller reports the missing variable).
export function loadEnvFile(path: string): void {
  try {
    process.loadEnvFile(path);
  } catch {
    // absent file
  }
}
