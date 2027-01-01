// Pages that belong to a signed-in person. A visitor is sent to the login page and brought back afterwards.
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAppUser, type AppUser } from './session';

/** The signed-in person for a server-rendered page, or a redirect to `/login?next=<here>` for a visitor. */
export async function requireAppUser(next: string): Promise<AppUser> {
  const user = await getAppUser(await headers());
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}
