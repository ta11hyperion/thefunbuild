// @vitest-environment jsdom
// The Projects page: the person's projects, a search over them, creating, deleting and opening one. The shell around it
// offers the brand, the rail and sign out.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

const router = { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router, usePathname: () => '/projects' }));

const auth = { getSession: vi.fn(), signOut: vi.fn(async () => ({})) };
vi.mock('@/lib/auth/client', () => ({ authClient: auth }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const C = '33333333-3333-4333-8333-333333333333';
const linden = { id: A, title: 'Linden House', updatedAt: '2026-11-16T10:00:00.000Z' };
const barn = { id: B, title: 'Barn', updatedAt: '2026-10-01T10:00:00.000Z' };
const garden = { id: C, title: 'Garden Gable', updatedAt: '2026-12-02T08:00:00.000Z' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const names = () => [...screen.getByTestId('projects-tiles').querySelectorAll('[data-testid^="projects-tile-"] b')].map((b) => b.textContent);

describe('Projects', () => {
  it('shows the welcome, the person\'s projects and the way to begin another', async () => {
    const { ProjectsPage } = await import('@/components/projects/ProjectsPage');
    const { container } = render(<ProjectsPage projects={[linden, barn]} />);
    expect(container.querySelector('.s-eyebrow')!.textContent!.replace(/\s+/g, ' ')).toBe('YOUR SPACE / AN ARCHITECTURE STUDIO');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Your projects,your imagination.');
    const tiles = screen.getByTestId('projects-tiles');
    expect(within(tiles).getByTestId(`projects-tile-${A}`).textContent).toContain('Linden House');
    expect(within(tiles).getByTestId(`projects-tile-${A}`).textContent).toContain('Updated 16 Nov 2026');
    expect(screen.getByText('2 projects taking shape.')).toBeTruthy();
    // Each card is a link to its own page.
    expect(within(tiles).getByTestId(`projects-tile-${A}`).getAttribute('href')).toBe(`/projects/${A}`);
    expect(within(tiles).getByTestId(`projects-tile-${B}`).getAttribute('href')).toBe(`/projects/${B}`);
    expect(screen.getByTestId('projects-create')).toBeTruthy();
    expect(screen.getByTestId('projects-another')).toBeTruthy();
  });

  it('consumes the deferred project-cleanup notice once', async () => {
    const { ProjectsPage } = await import('@/components/projects/ProjectsPage');
    const message = 'Project deleted; model-file cleanup pending. Use Retry file cleanup.';
    sessionStorage.setItem('tfb-cleanup-notice', message);
    const view = render(<ProjectsPage projects={[]} />);
    expect(await screen.findByText(message)).toBeTruthy();
    expect(sessionStorage.getItem('tfb-cleanup-notice')).toBeNull();
    view.unmount();
    render(<ProjectsPage projects={[]} />);
    expect(screen.queryByText(message)).toBeNull();
  });

  it('invites a person with no projects to begin their first', async () => {
    const { ProjectsPage } = await import('@/components/projects/ProjectsPage');
    render(<ProjectsPage projects={[]} />);
    expect(screen.getByText('No projects yet. A name is enough to begin.')).toBeTruthy();
    expect(screen.getByText('Your first project begins here.')).toBeTruthy();
  });

  it('signs the person out from the account menu and returns to the landing page', async () => {
    auth.getSession.mockResolvedValue({ data: { user: { name: 'Anant Verma', email: 'a@example.test' } } });
    const { AppShell } = await import('@/components/shell/AppShell');
    render(<AppShell><p>the page</p></AppShell>);
    fireEvent.click(await screen.findByRole('button', { name: 'Account menu · Anant Verma' }));
    expect(within(screen.getByRole('menu')).getAllByRole('menuitem').map((m) => m.textContent)).toEqual(['Projects', 'Sign out']);
    fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Sign out' }));
    await waitFor(() => expect(auth.signOut).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/'));
    expect(screen.getByText('the page')).toBeTruthy();
  });

  it('offers a visitor the way to an account instead of a menu', async () => {
    auth.getSession.mockResolvedValue({ data: null });
    const { AppShell } = await import('@/components/shell/AppShell');
    render(<AppShell><p>the page</p></AppShell>);
    expect((await screen.findByRole('link', { name: 'Create your space' })).getAttribute('href')).toBe('/register');
  });
});

describe('searching projects', () => {
  async function open(projects = [linden, barn, garden]) {
    const { ProjectsPage } = await import('@/components/projects/ProjectsPage');
    render(<ProjectsPage projects={projects} />);
    return screen.getByTestId('projects-search') as HTMLInputElement;
  }
  it('filters by name, in any case, and says how many match', async () => {
    const search = await open();
    fireEvent.change(search, { target: { value: 'LINDEN' } });
    expect(names()).toEqual(['Linden House']);
    expect(screen.getByTestId('projects-search-count').textContent).toBe('1 of 3 projects');
    expect(screen.queryByTestId('projects-another')).toBeNull();
  });
  it('needs every word to match, and says when nothing does', async () => {
    const search = await open();
    fireEvent.change(search, { target: { value: 'gable garden' } });
    expect(names()).toEqual(['Garden Gable']);
    fireEvent.change(search, { target: { value: 'barn gable' } });
    expect(names()).toEqual([]);
    expect(screen.getByTestId('projects-no-match').textContent).toBe('No projects match “barn gable”.');
  });
  it('clears with the button or Escape and brings every project back', async () => {
    const search = await open();
    fireEvent.change(search, { target: { value: 'barn' } });
    expect(names()).toEqual(['Barn']);
    fireEvent.click(screen.getByTestId('projects-search-clear'));
    expect(names()).toEqual(['Linden House', 'Barn', 'Garden Gable']);
    fireEvent.change(search, { target: { value: 'zzz' } });
    fireEvent.keyDown(search, { key: 'Escape' });
    expect(search.value).toBe('');
    expect(names()).toHaveLength(3);
    expect(screen.getByTestId('projects-another')).toBeTruthy();
  });
});

describe('creating a project', () => {
  async function open() {
    const { ProjectsPage } = await import('@/components/projects/ProjectsPage');
    render(<ProjectsPage projects={[linden]} />);
  }
  it('asks for a name, creates the project and shows it first', async () => {
    const fetch = vi.fn(async (_url: string, init?: RequestInit) => json({ id: B, title: JSON.parse(String(init?.body)).title, updatedAt: '2026-12-18T09:00:00.000Z' }, 201));
    vi.stubGlobal('fetch', fetch);
    await open();
    fireEvent.click(screen.getByTestId('projects-create'));
    const name = (await screen.findByTestId('create-project-name')) as HTMLInputElement;
    expect(name.value).toBe('Our new home');
    fireEvent.change(name, { target: { value: '  Orchard House  ' } });
    fireEvent.click(screen.getByTestId('create-project-submit'));
    await waitFor(() => expect(names()).toEqual(['Orchard House', 'Linden House']));
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0]![0]).toBe('/api/projects');
    expect(fetch.mock.calls[0]![1]).toMatchObject({ method: 'POST', body: JSON.stringify({ title: 'Orchard House' }) });
  });
  it('refuses an empty name without calling the server', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    await open();
    fireEvent.click(screen.getByTestId('projects-another'));
    fireEvent.change(await screen.findByTestId('create-project-name'), { target: { value: '   ' } });
    fireEvent.click(screen.getByTestId('create-project-submit'));
    expect((await screen.findByRole('alert')).textContent).toContain('Please give your new project a name');
    expect(fetch).not.toHaveBeenCalled();
  });
  it('keeps the dialog open and says so when the project could not be created', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json({ error: 'Sign in to continue' }, 401)));
    await open();
    fireEvent.click(screen.getByTestId('projects-create'));
    fireEvent.click(await screen.findByTestId('create-project-submit'));
    expect((await screen.findByRole('alert')).textContent).toContain('could not be created');
    expect(names()).toEqual(['Linden House']);
  });
});

describe('deleting a project', () => {
  async function open() {
    const { ProjectsPage } = await import('@/components/projects/ProjectsPage');
    render(<ProjectsPage projects={[linden, barn]} />);
  }
  it('asks first, and keeps the project when told to keep it', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    await open();
    fireEvent.click(screen.getByTestId(`projects-delete-${A}`));
    expect(screen.getByTestId(`projects-delete-sure-${A}`).textContent).toContain('cannot be undone');
    fireEvent.click(within(screen.getByTestId(`projects-delete-sure-${A}`)).getByRole('button', { name: 'Keep it' }));
    expect(screen.queryByTestId(`projects-delete-sure-${A}`)).toBeNull();
    expect(names()).toEqual(['Linden House', 'Barn']);
    expect(fetch).not.toHaveBeenCalled();
  });
  it('deletes once confirmed, and says so when it could not be', async () => {
    const fetch = vi.fn(async () => json({ deleted: true, cleanupPending: 0 }));
    vi.stubGlobal('fetch', fetch);
    await open();
    fireEvent.click(screen.getByTestId(`projects-delete-${A}`));
    fireEvent.click(screen.getByTestId(`projects-delete-yes-${A}`));
    await waitFor(() => expect(names()).toEqual(['Barn']));
    expect(fetch).toHaveBeenCalledWith(`/api/projects/${A}`, expect.objectContaining({ method: 'DELETE' }));
    fetch.mockImplementationOnce(async () => json({ error: 'Project not found' }, 404));
    fireEvent.click(screen.getByTestId(`projects-delete-${B}`));
    fireEvent.click(screen.getByTestId(`projects-delete-yes-${B}`));
    expect((await screen.findByRole('alert')).textContent).toContain('could not be deleted');
    expect(names()).toEqual(['Barn']);
  });
});

describe('application sidebar', () => {
  async function shell() {
    const { AppShell } = await import('@/components/shell/AppShell');
    render(<AppShell><p>the page</p></AppShell>);
  }
  it('lists Projects and marks it as the current page', async () => {
    auth.getSession.mockResolvedValue({ data: null });
    await shell();
    const rail = screen.getByTestId('sidebar');
    expect(within(rail).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['/projects']);
    expect(screen.getByTestId('rail-projects').getAttribute('aria-current')).toBe('page');
    expect(screen.getByTestId('studio-brand').getAttribute('href')).toBe('/projects');
  });
  it('collapses and expands, and remembers the choice', async () => {
    localStorage.clear();
    auth.getSession.mockResolvedValue({ data: null });
    await shell();
    const toggle = screen.getByTestId('application-rail-toggle');
    const root = screen.getByTestId('app-shell');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(root.className).toContain('s-rail-collapsed');
    expect(JSON.parse(localStorage.getItem('tfb.shell.rail.v1')!)).toEqual({ collapsed: true });
    cleanup();
    await shell();
    await waitFor(() => expect(screen.getByTestId('app-shell').className).toContain('s-rail-collapsed'));
    fireEvent.click(screen.getByTestId('application-rail-toggle'));
    expect(JSON.parse(localStorage.getItem('tfb.shell.rail.v1')!)).toEqual({ collapsed: false });
  });
});
