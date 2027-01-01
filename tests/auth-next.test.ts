// Where sign-in may send a person afterwards: only a path on this site.
import { describe, expect, it } from 'vitest';
import { friendlyError, safeNext } from '@/lib/auth/next';

describe('safeNext', () => {
  it('keeps a local path with its query and fragment', () => {
    expect(safeNext('/start')).toBe('/start');
    expect(safeNext('/home?new=1#top')).toBe('/home?new=1#top');
  });
  it('falls back to Your Homes for anything that could leave the site', () => {
    for (const bad of [null, undefined, '', 'https://evil.example', '//evil.example', '/\\evil.example', '/a\nb', 'home']) expect(safeNext(bad)).toBe('/projects');
  });
});

describe('friendlyError', () => {
  it('says what to do without revealing more than needed', () => {
    expect(friendlyError(429, undefined)).toMatch(/Too many attempts/);
    expect(friendlyError(503, undefined)).toMatch(/trouble connecting/);
    expect(friendlyError(401, 'INVALID_EMAIL_OR_PASSWORD')).toBe('Email or password is incorrect.');
    expect(friendlyError(422, 'USER_ALREADY_EXISTS')).toMatch(/already exists/);
    expect(friendlyError(400, 'PASSWORD_TOO_SHORT')).toMatch(/at least 8 characters/);
    expect(friendlyError(500, undefined)).toBe('Something went wrong. Please try again.');
  });
});
