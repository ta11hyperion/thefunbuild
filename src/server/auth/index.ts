// Better Auth instance. Created on first use, with the existing database client (no second
// PostgreSQL client). Nothing connects at import time.
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { getDatabase } from '@/server/db/client';
import { users } from '@/server/db/schema';
import { authAccount, authRateLimit, authSession, authUser, authVerification } from './schema';
import { loadAuthConfig } from './config';

// Keeps one application `users` row per authenticated identity. Idempotent.
export async function ensureAppUser(authSubject: string, displayName: string | null) {
  const db = getDatabase();
  await db
    .insert(users)
    .values({ authSubject, displayName })
    .onConflictDoNothing({ target: users.authSubject });
}

function buildAuth(config: ReturnType<typeof loadAuthConfig>) {
  return betterAuth({
      baseURL: config.baseURL,
      secret: config.secret,
      trustedOrigins: [config.baseURL],
      database: drizzleAdapter(getDatabase(), {
        provider: 'pg',
        schema: {
          user: authUser,
          session: authSession,
          account: authAccount,
          verification: authVerification,
          rateLimit: authRateLimit,
        },
      }),
      emailAndPassword: {
        enabled: true,
        autoSignIn: true,
        minPasswordLength: 8,
        maxPasswordLength: 128,
      },
      session: {
        expiresIn: 60 * 60 * 24 * 14,
        updateAge: 60 * 60 * 24,
      },
      // Better Auth's IP limiter is off: it puts every client without a usable IP into one shared
      // bucket. Sign-in and sign-up are limited by protectAuthRequest (src/server/auth/limits.ts),
      // which stores its counters in the same database table.
      rateLimit: {
        enabled: false,
        storage: 'database',
        window: 60,
        max: 60,
        customRules: {
          '/sign-in/email': { window: 900, max: 5 },
          '/sign-up/email': { window: 3600, max: 5 },
        },
      },
      advanced: {
        defaultCookieAttributes: {
          httpOnly: true,
          sameSite: 'lax',
          secure: config.secure,
        },
      },
      databaseHooks: {
        user: {
          create: {
            after: async (user) => {
              await ensureAppUser(user.id, user.name);
            },
          },
        },
      },
  });
}

let instance: ReturnType<typeof buildAuth> | undefined;

export function getAuth() {
  if (!instance) {
    instance = buildAuth(loadAuthConfig());
  }
  return instance;
}
