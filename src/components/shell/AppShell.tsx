'use client';

// The application shell, after the final prototype: the bar across the full width, held at the top, and under it the
// rail and the page. The rail collapses to its icons with a toggle in its own header; the choice is remembered in
// this browser. The body does not scroll
// (globals.css), so this root is the scroll container. Rendered once by the (app) layout so navigation between pages
// keeps it mounted.
import { usePathname } from 'next/navigation';
import { useSyncExternalStore, type ReactNode } from 'react';
import { cx } from '@/components/ui/cx';
import { GlobalRail, GlobalTopbar, globalAt } from './Chrome';
import { ShellSessionContext, useShellSession } from './useShellSession';

const RAIL_KEY = 'tfb.shell.rail.v1';
const RAIL_EVENT = 'tfb:rail-changed';

// The collapsed flag lives in this browser's storage. The server render and the first client render both show the
// open rail; the saved choice is applied right after.
const readCollapsed = (): boolean => {
  try { return JSON.parse(localStorage.getItem(RAIL_KEY) ?? '{}')?.collapsed === true; } catch { return false; }
};
const subscribeRail = (notify: () => void) => {
  window.addEventListener(RAIL_EVENT, notify);
  window.addEventListener('storage', notify);
  return () => { window.removeEventListener(RAIL_EVENT, notify); window.removeEventListener('storage', notify); };
};

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '/';
  const session = useShellSession();
  const railCollapsed = useSyncExternalStore(subscribeRail, readCollapsed, () => false);
  const toggleRail = () => {
    try { localStorage.setItem(RAIL_KEY, JSON.stringify({ collapsed: !railCollapsed })); } catch { /* Storage can be unavailable; the rail then stays as it is. */ }
    window.dispatchEvent(new Event(RAIL_EVENT));
  };
  return (
    <ShellSessionContext.Provider value={session}>
      <div data-ux1="" data-testid="app-shell" className={cx('s-app s-portfolio h-full overflow-y-auto', railCollapsed && 's-rail-collapsed')}>
        <GlobalTopbar session={session} />
        <div className="s-shell s-shell-single">
          <GlobalRail active={globalAt(pathname)} collapsed={railCollapsed} onToggle={toggleRail} />
          <main id="main" className="min-w-0">{children}</main>
        </div>
      </div>
    </ShellSessionContext.Provider>
  );
}
