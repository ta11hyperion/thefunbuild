// Authentication rate limits, stored in PostgreSQL (table auth_rate_limit), so they hold across
// Vercel instances. Better Auth's own IP limiter is disabled in index.ts: it collapses every
// client without a usable IP into one shared bucket. These limits replace it.
//
//   sign-in, per client IP        every attempt counts        20 per 15 minutes
//   sign-in, per account          failed attempts only        5 per 15 minutes
//   sign-up, per client IP        every attempt counts        5 per hour
//
// The account limit is keyed by a keyed hash of the normalized email, so the table holds no raw
// addresses. A blocked response is identical whether or not the account exists, so the limiter
// does not reveal which emails are registered. A client without a usable IP skips the IP limits
// only; account limits still apply.
import { createHmac } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { getDatabase, type Database } from '@/server/db/client';
import { authRateLimit } from './schema';
import { clientIpFromHeaders } from './client-ip';
import { loadAuthConfig } from './config';

const MINUTE = 60 * 1000;

export const RULES = {
  signInIp: { max: 20, windowMs: 15 * MINUTE },
  signInAccount: { max: 5, windowMs: 15 * MINUTE },
  signUpIp: { max: 5, windowMs: 60 * MINUTE },
} as const;

type Rule = { max: number; windowMs: number };

export function hashedKey(scope: string, value: string, secret: string): string {
  return `${scope}:${createHmac('sha256', secret).update(value).digest('hex')}`;
}

export function accountEmail(email: string): string {
  return email.trim().toLowerCase();
}

// True when the key has reached its limit and the last attempt was inside the window.
export async function isLimited(db: Database, key: string, rule: Rule, now: number): Promise<boolean> {
  const [row] = await db
    .select({ count: authRateLimit.count, lastRequest: authRateLimit.lastRequest })
    .from(authRateLimit)
    .where(eq(authRateLimit.key, key))
    .limit(1);
  return row !== undefined && now - row.lastRequest < rule.windowMs && row.count >= rule.max;
}

// Records one attempt and returns the count inside the current window. Idle time longer than the
// window starts a new count. One statement, so concurrent attempts are counted in the database.
export async function countAttempt(db: Database, key: string, rule: Rule, now: number): Promise<number> {
  const result = await db.execute<{ count: number }>(sql`
    insert into auth_rate_limit (id, key, count, last_request)
    values (${key}, ${key}, 1, ${now})
    on conflict (key) do update set
      count = case when auth_rate_limit.last_request < ${now - rule.windowMs} then 1 else auth_rate_limit.count + 1 end,
      last_request = ${now}
    returning count
  `);
  return Number(result.rows[0]?.count ?? 0);
}

export async function clearAttempts(db: Database, key: string): Promise<void> {
  await db.delete(authRateLimit).where(eq(authRateLimit.key, key));
}

export function limitedResponse(): Response {
  return Response.json(
    { message: 'Too many requests. Please try again later.', code: 'RATE_LIMITED' },
    { status: 429, headers: { 'Cache-Control': 'no-store', 'Retry-After': '900' } },
  );
}

async function emailFrom(request: Request): Promise<string | null> {
  const body = (await request.clone().json().catch(() => null)) as { email?: unknown } | null;
  return typeof body?.email === 'string' && body.email.trim() ? body.email : null;
}

// Applies the limits to the two credential endpoints, then forwards the request to Better Auth.
// Other requests are forwarded unchanged.
export async function protectAuthRequest(request: Request, forward: (request: Request) => Promise<Response>): Promise<Response> {
  const path = new URL(request.url).pathname;
  const isSignIn = path.endsWith('/sign-in/email');
  const isSignUp = path.endsWith('/sign-up/email');
  if (!isSignIn && !isSignUp) {
    return forward(request);
  }

  const db = getDatabase();
  const secret = loadAuthConfig().secret;
  const now = Date.now();
  const ip = clientIpFromHeaders(request.headers);

  if (ip) {
    const rule = isSignIn ? RULES.signInIp : RULES.signUpIp;
    const count = await countAttempt(db, hashedKey(isSignIn ? 'signin-ip' : 'signup-ip', ip, secret), rule, now);
    if (count > rule.max) {
      return limitedResponse();
    }
  } else if (isSignUp) {
    // This sign-up has no IP limit. Seeing this warning in production means the platform header is missing.
    console.warn('Sign-up IP limit skipped: no usable client IP header');
  }

  if (!isSignIn) {
    return forward(request);
  }

  const email = await emailFrom(request);
  if (!email) {
    return forward(request);
  }
  const key = hashedKey('signin-account', accountEmail(email), secret);
  if (await isLimited(db, key, RULES.signInAccount, now)) {
    return limitedResponse();
  }
  const response = await forward(request);
  if (response.status === 401) {
    await countAttempt(db, key, RULES.signInAccount, now);
  } else if (response.ok) {
    await clearAttempts(db, key);
  }
  return response;
}

