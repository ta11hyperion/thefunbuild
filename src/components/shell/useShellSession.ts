'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { authClient } from '@/lib/auth/client';

export type ShellSession = { status: 'loading' } | { status: 'guest' } | { status: 'user'; name: string };

/** The signed-in person for the shell's chips, or guest. One explicit fetch after mount; sessions live in HTTP-only
 *  cookies, nothing is stored here. The server render and the first client render both show the loading state. */
export function useShellSession(): ShellSession {
  const [session, setSession] = useState<ShellSession>({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    authClient
      .getSession()
      .then(({ data }) => {
        if (!alive) return;
        const user = data?.user;
        if (!user) {
          setSession({ status: 'guest' });
          return;
        }
        const name = user.name?.trim();
        setSession({ status: 'user', name: name && name.length > 0 ? name : (user.email ?? 'You') });
      })
      .catch(() => {
        if (alive) setSession({ status: 'guest' });
      });
    return () => {
      alive = false;
    };
  }, []);
  return session;
}

/** The shell shares its session with the pages inside it, so no page fetches it again. */
export const ShellSessionContext = createContext<ShellSession>({ status: 'loading' });

export function useSessionFromShell(): ShellSession {
  return useContext(ShellSessionContext);
}

/** The first name, for greetings. */
export function firstNameOf(session: ShellSession): string | null {
  if (session.status !== 'user') return null;
  return session.name.split(/\s+/)[0] ?? session.name;
}
