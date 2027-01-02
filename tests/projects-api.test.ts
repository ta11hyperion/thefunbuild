// The projects API asks for a signed-in person, refuses cross-site writes and bad names, and answers with the person's own
// projects. The database is not reached in these tests.
import { afterEach, describe, expect, it, vi } from 'vitest';

const session = vi.hoisted(() => ({ user: null as null | { id: string; name: string } }));
vi.mock('@/server/auth/session', () => ({ getAppUser: async () => session.user }));
const service = vi.hoisted(() => ({ createProject: vi.fn(), listProjects: vi.fn(), deleteProject: vi.fn() }));
vi.mock('@/server/projects/service', () => service);
vi.mock('@/server/engine-studio/cleanup', () => ({ cleanupAfterMutation: async () => ({ cleanupPending: 0 }) }));

process.env.BETTER_AUTH_SECRET = 'x'.repeat(40);
process.env.BETTER_AUTH_URL = 'http://localhost:3000';

const A = '11111111-1111-4111-8111-111111111111';
const req = (method: string, body?: unknown, origin = 'http://localhost:3000', path = '/api/projects') =>
  new Request(`http://localhost:3000${path}`, { method, headers: { 'Content-Type': 'application/json', origin }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });

afterEach(() => { session.user = null; vi.clearAllMocks(); });

describe('projects API', () => {
  it('asks a visitor to sign in', async () => {
    const route = await import('@/app/api/projects/route');
    expect((await route.GET(req('GET'))).status).toBe(401);
    expect((await route.POST(req('POST', { title: 'A' }))).status).toBe(401);
    expect(service.createProject).not.toHaveBeenCalled();
    expect(service.listProjects).not.toHaveBeenCalled();
  });
  it('refuses writes from another site', async () => {
    session.user = { id: 'u1', name: 'Maya' };
    const route = await import('@/app/api/projects/route');
    expect((await route.POST(req('POST', { title: 'A' }, 'https://evil.example'))).status).toBe(403);
    expect(service.createProject).not.toHaveBeenCalled();
  });
  it('creates a project from a name and refuses anything else', async () => {
    session.user = { id: 'u1', name: 'Maya' };
    service.createProject.mockResolvedValue({ id: A, title: 'Linden', updatedAt: '2026-12-18T09:00:00.000Z' });
    const route = await import('@/app/api/projects/route');
    const created = await route.POST(req('POST', { title: '  Linden ' }));
    expect(created.status).toBe(201);
    expect(await created.json()).toMatchObject({ id: A, title: 'Linden' });
    expect(service.createProject).toHaveBeenCalledWith('u1', { title: 'Linden' });
    for (const bad of [{ title: '' }, { title: 'x'.repeat(101) }, { title: 'A', ownerUserId: 'u2' }, {}, 'text']) expect((await route.POST(req('POST', bad))).status).toBe(400);
    expect(service.createProject).toHaveBeenCalledTimes(1);
  });
  it('lists only the signed-in person\'s projects', async () => {
    session.user = { id: 'u1', name: 'Maya' };
    service.listProjects.mockResolvedValue([{ id: A, title: 'Linden', updatedAt: '2026-12-18T09:00:00.000Z' }]);
    const route = await import('@/app/api/projects/route');
    const response = await route.GET(req('GET'));
    expect(response.status).toBe(200);
    expect((await response.json()).projects).toHaveLength(1);
    expect(service.listProjects).toHaveBeenCalledWith('u1');
  });
  it('deletes a project for its owner, and says not found for anyone else', async () => {
    const route = await import('@/app/api/projects/[projectId]/route');
    const one = (origin?: string) => route.DELETE(req('DELETE', undefined, origin, `/api/projects/${A}`), { params: Promise.resolve({ projectId: A }) });
    expect((await one()).status).toBe(401);
    session.user = { id: 'u1', name: 'Maya' };
    expect((await one('https://evil.example')).status).toBe(403);
    service.deleteProject.mockResolvedValueOnce(true);
    expect((await one()).status).toBe(200);
    expect(service.deleteProject).toHaveBeenCalledWith('u1', A);
    service.deleteProject.mockResolvedValueOnce(false);
    expect((await one()).status).toBe(404);
    const bad = await route.DELETE(req('DELETE', undefined, undefined, '/api/projects/nope'), { params: Promise.resolve({ projectId: 'nope' }) });
    expect(bad.status).toBe(404);
  });
});
