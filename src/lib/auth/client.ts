// Browser auth client. Sessions live in HTTP-only cookies set by the server. Nothing here stores
// a token, and nothing reads one from localStorage.
import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient();
