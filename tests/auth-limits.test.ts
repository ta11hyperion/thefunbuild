// Unit tests for the client-IP reader and rate-limit keys (no database). The database behaviour
// is in tests/db-integration/auth-limits.test.ts. Header values here are simulated.
import { describe, expect, it } from 'vitest';
import { clientIpFromHeaders } from '@/server/auth/client-ip';
import { accountEmail, hashedKey } from '@/server/auth/limits';

const headers = (value?: string) => new Headers(value === undefined ? {} : { 'x-vercel-forwarded-for': value });

describe('client IP from x-vercel-forwarded-for (simulated headers)', () => {
  it('accepts one IPv4 or IPv6 address', () => {
    expect(clientIpFromHeaders(headers('203.0.113.10'))).toBe('203.0.113.10');
    expect(clientIpFromHeaders(headers('2001:DB8::1'))).toBe('2001:db8::1');
  });

  it('never trusts a list: the leftmost value is client-controlled', () => {
    expect(clientIpFromHeaders(headers('198.51.100.7, 203.0.113.10'))).toBeNull();
    expect(clientIpFromHeaders(headers('198.51.100.7,'))).toBeNull();
  });

  it('treats malformed values as unknown', () => {
    expect(clientIpFromHeaders(headers('not-an-ip'))).toBeNull();
    expect(clientIpFromHeaders(headers('999.1.1.1'))).toBeNull();
    expect(clientIpFromHeaders(headers('   '))).toBeNull();
    expect(clientIpFromHeaders(headers('203.0.113.10:443'))).toBeNull();
  });

  it('ignores x-forwarded-for: only the platform header is read', () => {
    const onlyForwardedFor = new Headers({ 'x-forwarded-for': '203.0.113.10' });
    expect(clientIpFromHeaders(onlyForwardedFor)).toBeNull();
  });

  it('reports unknown when the platform header is absent', () => {
    expect(clientIpFromHeaders(headers())).toBeNull();
  });
});

describe('rate-limit keys', () => {
  const secret = 'a-test-secret-that-is-at-least-32-characters-long';

  it('normalizes account emails before keying them', () => {
    expect(accountEmail('  Parent.A@Example.TEST ')).toBe('parent.a@example.test');
  });

  it('never stores the raw email or IP in the key', () => {
    const key = hashedKey('signin-account', accountEmail('parent.a@example.test'), secret);
    expect(key).toMatch(/^signin-account:[0-9a-f]{64}$/);
    expect(key).not.toContain('parent');
    expect(key).not.toContain('example');
  });

  it('gives the same key for the same email, and different keys for different scopes or secrets', () => {
    const a = hashedKey('signin-account', 'x@example.test', secret);
    expect(hashedKey('signin-account', 'x@example.test', secret)).toBe(a);
    expect(hashedKey('signup-ip', 'x@example.test', secret)).not.toBe(a);
    expect(hashedKey('signin-account', 'x@example.test', 'another-secret-value-that-is-long-enough')).not.toBe(a);
  });
});
