'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { deleteProject, retryArtifactCleanup } from '@/lib/projects/client';
import type { ProjectCard } from '@/lib/projects/contracts';
import { CreateProjectDialog } from './CreateProject';
import { PROJECTS_COPY } from './copy';

export const PROJECT_PICTURE = '/studio/hero.webp';

// A fixed time zone and locale, so the server's render and the browser's agree.
const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** The projects whose name contains every word of the query (any case). An empty query keeps them all. */
export function searchProjects(projects: ProjectCard[], query: string): ProjectCard[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return projects;
  return projects.filter((project) => {
    const hay = project.title.toLowerCase();
    return words.every((word) => hay.includes(word));
  });
}

/** The Projects page: the person's projects, a search over them, and the way to begin another. */
export function ProjectsPage({ projects: initial }: { projects: ProjectCard[] }) {
  const c = PROJECTS_COPY;
  const [projects, setProjects] = useState(initial);
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const shown = useMemo(() => searchProjects(projects, query), [projects, query]);
  const searching = query.trim().length > 0;
  const created = (project: ProjectCard) => { setProjects((all) => [project, ...all]); setQuery(''); setCreating(false); };
  // A project to delete, asked about first.
  const [sure, setSure] = useState<string | null>(null), [deleting, setDeleting] = useState<string | null>(null), [failed, setFailed] = useState('');
  const [cleanupNotice, setCleanupNotice] = useState(''), [retrying, setRetrying] = useState(false);
  useEffect(() => {
    // Read the cross-page notice after hydration; do not consume it if this
    // mount is abandoned (including React Strict Mode's setup/cleanup probe).
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const message = sessionStorage.getItem('tfb-cleanup-notice');
        if (message) { setCleanupNotice(message); sessionStorage.removeItem('tfb-cleanup-notice'); }
      } catch { /* browser storage unavailable */ }
    });
    return () => { cancelled = true; };
  }, []);
  const retryCleanup = async () => {
    setRetrying(true);
    try {
      const result = await retryArtifactCleanup();
      setCleanupNotice(result.cleanupPending === 0 ? 'No pending model-file cleanup.' : result.cleanupPending === null ? 'Cleanup status unavailable. Try again.' : `${result.cleanupPending} files remain queued for cleanup.`);
    } catch { setCleanupNotice('Could not retry file cleanup. Try again.'); }
    finally { setRetrying(false); }
  };
  const remove = async (id: string) => {
    setDeleting(id); setFailed('');
    try {
      const result = await deleteProject(id);
      if (result.cleanupPending === null || result.cleanupPending > 0) setCleanupNotice('Project deleted. Model-file cleanup is pending.');
      setProjects((all) => all.filter((p) => p.id !== id)); setSure(null);
    } catch { setFailed(c.remove.failed); }
    finally { setDeleting(null); }
  };
  return (
    <main className="projects-landing" data-testid="projects-page">
      <header className="projects-head">
        <div>
          <span className="s-eyebrow">{c.kicker.replace('  /  ', '  /  ')}</span>
          <h1>{c.title[0]}<br /><em>{c.title[1]}</em></h1>
          <p>{c.lede}</p>
        </div>
        <button type="button" className="s-pill s-primary" onClick={() => setCreating(true)} data-testid="projects-create">{c.create}</button>
      </header>
      <section aria-label={c.yours}>
        <div className="s-section-heading">
          <h2>{c.yours}</h2>
          <p>{projects.length ? c.yoursSub(projects.length) : c.noneSub}</p>
        </div>
        <div className="projects-search" role="search">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input type="search" aria-label={c.search.label} placeholder={c.search.placeholder} value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setQuery(''); }} data-testid="projects-search" />
          {query ? <button type="button" aria-label={c.search.clear} onClick={() => setQuery('')} data-testid="projects-search-clear">×</button> : null}
        </div>
        <p className="projects-search-count" aria-live="polite" data-testid="projects-search-count">{searching ? c.search.count(shown.length, projects.length) : ''}</p>
        {searching && !shown.length ? <p className="projects-no-match" data-testid="projects-no-match">{c.search.none(query.trim())}</p> : null}
        <p><button type="button" className="s-pill" disabled={retrying || !!deleting} onClick={() => void retryCleanup()}>{retrying ? 'Retrying…' : 'Retry file cleanup'}</button></p>
        {cleanupNotice && <p role="status">{cleanupNotice}</p>}
        <div className="projects-grid" data-testid="projects-tiles">
          {shown.map((project) => (
            <div key={project.id} className="projects-tile-wrap">
              <Link href={`/projects/${project.id}`} className="projects-tile" data-testid={`projects-tile-${project.id}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={PROJECT_PICTURE} alt="" />
                <div className="projects-tile-copy">
                  <b>{project.title}</b>
                  <span>{c.card.updated(DATE.format(new Date(project.updatedAt)))}</span>
                </div>
              </Link>
              {sure === project.id ? (
                <div className="projects-tile-sure" role="group" aria-label={`Delete ${project.title}?`} data-testid={`projects-delete-sure-${project.id}`}>
                  <p>{c.remove.ask}</p>
                  <span><button type="button" className="s-pill" onClick={() => setSure(null)} disabled={deleting === project.id}>{c.remove.keep}</button><button type="button" className="s-pill s-danger" onClick={() => void remove(project.id)} disabled={deleting === project.id} data-testid={`projects-delete-yes-${project.id}`}>{deleting === project.id ? c.remove.going : c.remove.yes}</button></span>
                </div>
              ) : (
                <button type="button" className="projects-tile-delete" aria-label={`Delete ${project.title}`} title="Delete this project" onClick={() => { setSure(project.id); setFailed(''); }} data-testid={`projects-delete-${project.id}`}>🗑</button>
              )}
            </div>
          ))}
          {failed ? <p className="projects-no-match" role="alert">{failed}</p> : null}
          {!searching ? (
            <button type="button" onClick={() => setCreating(true)} className="projects-tile projects-add" data-testid="projects-another">
              <strong>＋</strong>
              <h3>{projects.length ? c.createCard.title : c.firstTitle}</h3>
              <p>{projects.length ? c.createCard.body : c.firstBody}</p>
              <span>{c.createCard.cta}</span>
            </button>
          ) : null}
        </div>
      </section>
      <CreateProjectDialog open={creating} onClose={() => setCreating(false)} onCreated={created} />
    </main>
  );
}
