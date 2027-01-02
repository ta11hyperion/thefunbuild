// @vitest-environment jsdom
// A project's page is empty for now, and it is the person's own or it is not there: a visitor is sent to sign in, and a
// project that is someone else's, retired or not an id at all is a 404.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';

const session = vi.hoisted(() => ({ user: null as null | { id: string; name: string } }));
vi.mock('@/server/auth/session', () => ({ getAppUser: async () => session.user }));
vi.mock('next/headers', () => ({ headers: async () => new Headers() }));
const nav = vi.hoisted(() => ({
  redirect: vi.fn((to: string) => { throw new Error(`REDIRECT ${to}`); }),
  notFound: vi.fn(() => { throw new Error('NOT_FOUND'); }),
}));
vi.mock('next/navigation', () => nav);
vi.mock('@/components/engine-studio/EngineStudio', () => ({ EngineStudio: ({ title }: { title: string }) => <div>{title}</div> }));
const service = vi.hoisted(() => ({ getProject: vi.fn() }));
vi.mock('@/server/projects/service', () => service);

const A = '11111111-1111-4111-8111-111111111111';
const page = async (projectId: string) => {
  const { default: ProjectPage } = await import('@/app/(app)/projects/[projectId]/page');
  return ProjectPage({ params: Promise.resolve({ projectId }) });
};

afterEach(() => { cleanup(); session.user = null; vi.clearAllMocks(); });

describe('a project page', () => {
  it('sends a visitor to sign in and back', async () => {
    await expect(page(A)).rejects.toThrow(`REDIRECT /login?next=${encodeURIComponent(`/projects/${A}`)}`);
    expect(service.getProject).not.toHaveBeenCalled();
  });
  it('opens Engine Studio for the project\'s own person', async () => {
    session.user = { id: 'u1', name: 'Maya' };
    service.getProject.mockResolvedValue({ id: A, title: 'Linden', updatedAt: '2026-12-18T09:00:00.000Z' });
    const { container } = render(await page(A));
    expect(service.getProject).toHaveBeenCalledWith('u1', A);
    expect(container.querySelector('[data-testid="project-page"]')!.childElementCount).toBe(1);
    expect(container.textContent).toBe('Linden');
  });
  it('is not found when the project is not theirs, or is not an id', async () => {
    session.user = { id: 'u1', name: 'Maya' };
    service.getProject.mockResolvedValue(null);
    await expect(page(A)).rejects.toThrow('NOT_FOUND');
    await expect(page('not-an-id')).rejects.toThrow('NOT_FOUND');
    expect(service.getProject).toHaveBeenCalledTimes(1);
  });
});
