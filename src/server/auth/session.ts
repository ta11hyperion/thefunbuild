// Resolves the signed-in application user from the verified server-side session.
// A userId from the browser is never trusted.
import { eq } from 'drizzle-orm';
import { getDatabase } from '@/server/db/client';
import { users } from '@/server/db/schema';
import { ensureAppUser, getAuth } from './index';
import { ServiceUnavailable } from '@/server/http/outage';

export type AppUser = {
  // users.id (uuid). Used for every ownership check.
  id: string;
  name: string;
};

export async function getAppUser(headers: Headers): Promise<AppUser | null> {
  let result: Awaited<ReturnType<ReturnType<typeof getAuth>['api']['getSession']>>;
  try {
    result = await getAuth().api.getSession({ headers });
  } catch (error) {
    // A 4xx from Better Auth means the session is not valid. Anything else is an internal failure,
    // such as a database outage. It must not look like a signed-out visitor.
    const status = (error as { statusCode?: unknown } | null)?.statusCode;
    if (typeof status === 'number' && status < 500) {
      return null;
    }
    throw new ServiceUnavailable('Session lookup failed', { cause: error });
  }
  if (!result) {
    return null;
  }
  const authSubject = result.user.id;
  const db = getDatabase();
  const lookup = () =>
    db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.authSubject, authSubject))
      .limit(1);

  const [existing] = await lookup();
  if (existing) {
    return { id: existing.id, name: result.user.name };
  }
  // Covers sessions created before the bridge existed. Idempotent, and only written when missing.
  await ensureAppUser(authSubject, result.user.name);
  const [created] = await lookup();
  return created ? { id: created.id, name: result.user.name } : null;
}
