// What the sign-in and sign-up forms say when something goes wrong, and where they may send a person afterwards.

// Friendly, fixed messages. Enough to act on, nothing that reveals more than needed.
export function friendlyError(status: number | undefined, code: string | undefined): string {
  if (status === 429) return 'Too many attempts. Please wait a few minutes and try again.';
  if (status === 503) return "We're having trouble connecting right now. Please try again in a moment.";
  if (code === 'USER_ALREADY_EXISTS' || status === 422) return 'An account with this email already exists. Sign in instead.';
  if (code === 'INVALID_EMAIL_OR_PASSWORD' || status === 401) return 'Email or password is incorrect.';
  if (code === 'PASSWORD_TOO_SHORT') return 'Use at least 8 characters for your password.';
  return 'Something went wrong. Please try again.';
}

const DEFAULT_AFTER_AUTH = '/projects';
const PROBE_ORIGIN = 'http://local.invalid';

// Only same-site paths are accepted. Backslashes and control characters are refused because
// some browsers read "/\evil.example" as "//evil.example", which would leave the site.
export function safeNext(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || /[\\\u0000-\u001f\u007f]/.test(value)) {
    return DEFAULT_AFTER_AUTH;
  }
  const url = new URL(value, PROBE_ORIGIN);
  return url.origin === PROBE_ORIGIN ? `${url.pathname}${url.search}${url.hash}` : DEFAULT_AFTER_AUTH;
}
