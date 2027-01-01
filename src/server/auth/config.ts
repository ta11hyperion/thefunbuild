// Authentication configuration. Validated lazily, at first use. Error messages are fixed text:
// they never include the secret, the base URL or any other value.
import { z } from 'zod';

export class AuthConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthConfigError';
  }
}

const envSchema = z.object({
  BETTER_AUTH_SECRET: z.string().optional(),
  BETTER_AUTH_URL: z.string().optional(),
  NODE_ENV: z.string().optional(),
});

// Local development only. Production must name its public origin explicitly, so that cookies
// and origin checks can never silently fall back to localhost.
const DEVELOPMENT_URL = 'http://localhost:3000';

export type AuthConfig = {
  secret: string;
  baseURL: string;
  // Cookies are marked Secure only over HTTPS. Local HTTP development still works.
  secure: boolean;
};

export function loadAuthConfig(env: Record<string, string | undefined> = process.env): AuthConfig {
  const parsed = envSchema.parse(env);
  const secret = parsed.BETTER_AUTH_SECRET?.trim();
  if (!secret) {
    throw new AuthConfigError('BETTER_AUTH_SECRET is not configured');
  }
  if (secret.length < 32) {
    throw new AuthConfigError('BETTER_AUTH_SECRET must be at least 32 characters');
  }

  const configuredUrl = parsed.BETTER_AUTH_URL?.trim();
  if (!configuredUrl && parsed.NODE_ENV === 'production') {
    throw new AuthConfigError('BETTER_AUTH_URL is not configured');
  }
  const rawUrl = configuredUrl || DEVELOPMENT_URL;
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new AuthConfigError('BETTER_AUTH_URL is not a valid URL');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new AuthConfigError('BETTER_AUTH_URL must use http or https');
  }
  // Production over plain HTTP would send session cookies without the Secure flag.
  // Loopback stays allowed so that `next start` can be tested locally.
  const loopback = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (parsed.NODE_ENV === 'production' && url.protocol === 'http:' && !loopback) {
    throw new AuthConfigError('BETTER_AUTH_URL must use https in production');
  }

  return {
    secret,
    baseURL: url.origin,
    secure: url.protocol === 'https:',
  };
}
