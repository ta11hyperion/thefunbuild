'use client';
// The shell's chrome, after the final prototype: the brand, the person's menu and the collapsible rail on the left.
// The rail lists the sections that exist; it grows as the sections they lead to are built.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
// The studio's look (the final prototype's stylesheet, prefixed s-).
import '@/styles/studio.css';
import { authClient } from '@/lib/auth/client';
import { SHELL_COPY } from './copy';
import { cx } from '@/components/ui/cx';
import type { ShellSession } from './useShellSession';

export function BrandMark() {
  return <span className="s-brand-mark" aria-hidden="true"><svg viewBox="0 0 36 42"><path d="M2 17 18 2 34 17v23M8 40V20l10-9 10 9v20M2 40h32" /></svg></span>;
}

export function Brand({ subtitle = true }: { subtitle?: boolean }) {
  return (
    <Link href="/projects" className="s-brand" data-testid="studio-brand" aria-label={`${SHELL_COPY.brand} · ${SHELL_COPY.projects}`}>
      <BrandMark />
      <span className="s-brand-stack"><span className="s-brand-name">{SHELL_COPY.brand}</span>{subtitle ? <span className="s-brand-subtitle">{SHELL_COPY.subtitle}</span> : null}</span>
    </Link>
  );
}

/** Which of Your space's destinations an address is. */
export function globalAt(path: string): string | null {
  if (path === '/projects' || path.startsWith('/projects/')) return 'projects';
  return null;
}

const ICONS: Record<string, ReactNode> = {
  projects: <svg viewBox="0 0 24 24"><path d="m3 11 9-8 9 8v10H3z" /><path d="M9 21v-7h6v7" /></svg>,
};

export function GlobalTopbar({ session }: { session: ShellSession }) {
  return (
    <header className="s-topbar" data-testid="topbar" data-print-hide>
      <Brand />
      <div className="s-top-actions">
        <AccountButton session={session} />
      </div>
    </header>
  );
}

/** The sidebar: its own header holds the toggle, as in most applications. Collapsed, it narrows to its icons. */
export function GlobalRail({ active, collapsed, onToggle }: { active: string | null; collapsed: boolean; onToggle: () => void }) {
  const g = SHELL_COPY.rail;
  const toggle = collapsed ? g.expand : g.collapse;
  return (
    <aside id="application-navigation" className="s-global-rail" aria-label={g.navLabel} data-testid="sidebar" data-print-hide>
      <div className="s-rail-head">
        <div className="s-eyebrow">{g.yourSpace}</div>
        <button type="button" className="s-rail-toggle" aria-controls="application-navigation" aria-expanded={!collapsed} aria-label={toggle} title={toggle} onClick={onToggle} data-testid="application-rail-toggle"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={collapsed ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'} /></svg></button>
      </div>
      <Link href="/projects" className={cx('s-global-link', active === 'projects' && 's-active')} aria-current={active === 'projects' ? 'page' : undefined} aria-label={SHELL_COPY.projects} title={SHELL_COPY.projects} data-testid="rail-projects">{ICONS.projects}<span>{SHELL_COPY.projects}</span></Link>
      <div className="s-global-footer">
        <div className="s-global-footnote">{g.footnote}</div>
      </div>
    </aside>
  );
}

/** The person's initials; a small menu to sign out (or, for a visitor, the way to an account). */
export function AccountButton({ session }: { session: ShellSession }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('pointerdown', down);
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('pointerdown', down); window.removeEventListener('keydown', key); };
  }, [open]);
  if (session.status === 'loading') return <span className="s-avatar" aria-hidden="true" />;
  if (session.status === 'guest') return <Link href="/register" className="s-avatar" aria-label={SHELL_COPY.account.guest} data-top-avatar="">✳</Link>;
  const initials = session.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '·';
  const signOut = async () => { setOpen(false); await authClient.signOut(); router.push('/'); router.refresh(); };
  return (
    <div ref={box} style={{ position: 'relative' }} data-testid="user-chip">
      <button type="button" className="s-avatar" aria-haspopup="menu" aria-expanded={open} aria-label={SHELL_COPY.account.menu(session.name)} onClick={() => setOpen((v) => !v)} data-top-avatar="">{initials}</button>
      {open ? (
        <div role="menu" style={{ position: 'absolute', right: 0, top: 'calc(100% + 8px)', zIndex: 60, width: 220, background: '#fffcf6', border: '1px solid var(--line)', borderRadius: 14, padding: 6, boxShadow: '0 18px 50px #0f241b33' }}>
          <div style={{ padding: '8px 10px 10px', borderBottom: '1px solid var(--line)', marginBottom: 4 }}><strong style={{ fontFamily: 'var(--serif)', fontSize: 16, fontWeight: 400 }}>{session.name}</strong><br /><small className="s-muted">{SHELL_COPY.account.workspace}</small></div>
          <Link role="menuitem" href="/projects" onClick={() => setOpen(false)} style={{ display: 'block', padding: '8px 10px', borderRadius: 9, color: 'inherit', textDecoration: 'none' }}>{SHELL_COPY.projects}</Link>
          <button role="menuitem" type="button" onClick={signOut} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '8px 10px', borderRadius: 9, border: 0, background: 'transparent' }}>{SHELL_COPY.account.signOut}</button>
        </div>
      ) : null}
    </div>
  );
}
