// Small HTTP helpers for JSON route handlers. Responses are never cached.
import { loadAuthConfig } from '@/server/auth/config';
import { getAppUser, type AppUser } from '@/server/auth/session';

const NO_STORE = { 'Cache-Control': 'no-store' } as const;

export function jsonOk(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: NO_STORE });
}

export function jsonError(status: number, message: string): Response {
  return Response.json({ error: message }, { status, headers: NO_STORE });
}

// Cookie sessions are protected by SameSite=Lax, and state-changing requests must also come from
// the application's own origin when the browser sends an Origin header.
export function assertSameOrigin(request: Request): Response | null {
  const origin = request.headers.get('origin');
  if (!origin) {
    return null;
  }
  const allowed = loadAuthConfig().baseURL;
  return origin === allowed ? null : jsonError(403, 'Cross-site request blocked');
}

// Resolves the caller from the verified session. Browser-supplied user ids are never read.
export async function requireUser(request: Request): Promise<AppUser | Response> {
  const user = await getAppUser(request.headers);
  return user ?? jsonError(401, 'Sign in to continue');
}

// Parses a JSON body. Returns the Response to send when the body is not valid JSON.
export async function readJsonBody(request: Request): Promise<unknown | Response> {
  try {
    return await request.json();
  } catch {
    return jsonError(400, 'Invalid request body');
  }
}
