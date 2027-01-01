// H07D production hardening: the auth configuration must fail closed in production, and the
// post-sign-in redirect must stay on the site. These checks need no database.
import { describe, expect, it } from 'vitest';
import { loadAuthConfig, AuthConfigError } from '@/server/auth/config';

const SECRET = 'a-test-secret-that-is-at-least-32-characters-long';

describe('auth configuration in production (H07D)', () => {
  it('refuses to start without an explicit BETTER_AUTH_URL', () => {
    expect(() => loadAuthConfig({ BETTER_AUTH_SECRET: SECRET, NODE_ENV: 'production' })).toThrow(AuthConfigError);
    expect(() => loadAuthConfig({ BETTER_AUTH_SECRET: SECRET, NODE_ENV: 'production' })).toThrow(
      'BETTER_AUTH_URL is not configured',
    );
  });

  it('refuses plain HTTP for a public host in production', () => {
    expect(() =>
      loadAuthConfig({ BETTER_AUTH_SECRET: SECRET, BETTER_AUTH_URL: 'http://thefunbuild.com', NODE_ENV: 'production' }),
    ).toThrow('BETTER_AUTH_URL must use https in production');
  });

  it('accepts the production apex origin over HTTPS, with Secure cookies', () => {
    const config = loadAuthConfig({
      BETTER_AUTH_SECRET: SECRET,
      BETTER_AUTH_URL: 'https://thefunbuild.com',
      NODE_ENV: 'production',
    });
    expect(config.baseURL).toBe('https://thefunbuild.com');
    expect(config.secure).toBe(true);
  });

  it('still allows loopback HTTP in production mode for local `next start` checks', () => {
    const config = loadAuthConfig({
      BETTER_AUTH_SECRET: SECRET,
      BETTER_AUTH_URL: 'http://localhost:3100',
      NODE_ENV: 'production',
    });
    expect(config.baseURL).toBe('http://localhost:3100');
    expect(config.secure).toBe(false);
  });

  it('keeps the localhost default for development when no URL is set', () => {
    expect(loadAuthConfig({ BETTER_AUTH_SECRET: SECRET, NODE_ENV: 'development' }).baseURL).toBe('http://localhost:3000');
  });
});
