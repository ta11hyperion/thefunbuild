// @vitest-environment jsdom
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { emptyState } from '@/lib/engine-studio/contracts';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock('@/components/engine-studio/SketchCanvas', () => ({ SketchCanvas: () => <div>Sketch canvas</div> }));
vi.mock('@/components/engine-studio/ModelViewer', () => ({ ModelViewer: () => <div>Model viewer</div> }));

const projectId = '11111111-1111-4111-8111-111111111111';
const studioResponse = () => Response.json({ revision: 0, state: emptyState(), readOnly: false, canDeleteProject: true });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Engine Studio request lifecycle', () => {
  it('loads each stream, and reloads after an initial error', async () => {
    let fail = true;
    const fetch = vi.fn(async () => fail ? Response.json({ error: 'Database unavailable' }, { status: 503 }) : studioResponse());
    vi.stubGlobal('fetch', fetch);
    const { EngineStudio } = await import('@/components/engine-studio/EngineStudio');
    render(<EngineStudio projectId={projectId} title="Cedar House" />);
    expect(screen.getByText('Loading projects…')).toBeTruthy();
    await screen.findByText('Database unavailable');
    await waitFor(() => expect((screen.getByRole('button', { name: 'Reload' }) as HTMLButtonElement).disabled).toBe(false));
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Reload' }));
    await screen.findByText('Draw the house you have in mind.');
    expect(fetch).toHaveBeenCalledTimes(6);
    fireEvent.click(screen.getByRole('button', { name: /^Landscape$/ }));
    expect(screen.getByText('Draw the garden, paths, water and planting.')).toBeTruthy();
  });

  it('aborts the abandoned Strict Mode request and leaves the current streams usable', async () => {
    const pending: { signal: AbortSignal | null | undefined; resolve: (response: Response) => void }[] = [];
    vi.stubGlobal('fetch', vi.fn((_url: string, options?: RequestInit) =>
      new Promise<Response>(resolve => pending.push({ signal: options?.signal, resolve }))));
    const { EngineStudio } = await import('@/components/engine-studio/EngineStudio');
    const view = render(<StrictMode><EngineStudio projectId={projectId} title="Cedar House" /></StrictMode>);
    expect(pending).toHaveLength(6);
    expect(pending.slice(0, 3).every(r => r.signal?.aborted)).toBe(true);
    await act(async () => { for (const r of pending.slice(3)) r.resolve(studioResponse()); });
    expect(screen.getByText('Draw the house you have in mind.')).toBeTruthy();
    await act(async () => { for (const r of pending.slice(0, 3)) r.resolve(Response.json({ error: 'Stale failure' }, { status: 503 })); });
    expect(screen.queryByText('Stale failure')).toBeNull();
    expect(screen.getByText('Draw the house you have in mind.')).toBeTruthy();
    view.unmount();
    expect(pending.every(r => r.signal?.aborted)).toBe(true);
  });
});
