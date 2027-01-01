'use client';
// A new project: ask only for its name.
import { useState, type FormEvent } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { createProject } from '@/lib/projects/client';
import { ProjectTitleSchema, type ProjectCard } from '@/lib/projects/contracts';
import { PROJECTS_COPY } from './copy';

export function CreateProjectDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (project: ProjectCard) => void }) {
  const c = PROJECTS_COPY.dialog;
  const [name, setName] = useState<string>(c.nameDefault);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const title = ProjectTitleSchema.safeParse(name);
    if (!title.success) { setError(c.nameError); return; }
    setBusy(true);
    setError(null);
    try {
      const project = await createProject({ title: title.data });
      setName(c.nameDefault);
      onCreated(project);
    } catch {
      setError(c.failed);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onClose={() => { if (!busy) onClose(); }} title={c.title} testId="create-project">
      <form className="s-new-home-modal" onSubmit={submit} data-testid="create-project-form">
        <p className="s-lede" style={{ margin: '0 0 16px' }}>{c.lede}</p>
        <div style={{ display: 'grid', alignContent: 'start', minWidth: 0 }}>
          <label className="s-form-label" htmlFor="new-project-name">{c.name}</label>
          <input id="new-project-name" type="text" maxLength={100} placeholder={c.namePlaceholder} value={name} onChange={(e) => setName(e.target.value)} data-testid="create-project-name" />
          {error ? <p className="s-error" role="alert">{error}</p> : null}
        </div>
        <div className="s-modal-bottom" style={{ gap: 8, gridColumn: '1 / -1' }}>
          <button type="button" className="s-pill" disabled={busy} onClick={onClose}>{c.later}</button>
          <button type="submit" className="s-pill s-primary" disabled={busy} data-testid="create-project-submit">{busy ? c.going : c.go}</button>
        </div>
      </form>
    </Dialog>
  );
}
