// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';

const renderer = vi.hoisted(() => vi.fn());
vi.mock('three', () => ({ WebGLRenderer: class { constructor() { renderer(); throw new Error('WebGL unavailable'); } } }));
vi.mock('three/addons/controls/OrbitControls.js', () => ({ OrbitControls: vi.fn() }));
vi.mock('three/addons/loaders/GLTFLoader.js', () => ({ GLTFLoader: vi.fn() }));

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

function frameQueue() {
  let sequence = 0;
  const frames = new Map<number, FrameRequestCallback>();
  vi.stubGlobal('requestAnimationFrame', vi.fn((callback: FrameRequestCallback) => { frames.set(++sequence, callback); return sequence; }));
  vi.stubGlobal('cancelAnimationFrame', vi.fn((id: number) => { frames.delete(id); }));
  return { frames, flush: () => { for (const [id, callback] of [...frames]) { frames.delete(id); callback(0); } } };
}

describe('Model Viewer setup', () => {
  it('defers WebGL initialization and reports a device without WebGL', async () => {
    const queue = frameQueue();
    const { ModelViewer } = await import('@/components/engine-studio/ModelViewer');
    render(<ModelViewer layers={[{ domain: 'house', url: '/model.glb' }]} onPick={vi.fn()} />);
    expect(renderer).not.toHaveBeenCalled();
    expect(screen.getByText('Loading model…')).toBeTruthy();
    act(() => queue.flush());
    expect(renderer).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert').textContent).toContain('3D graphics are unavailable');
    expect(screen.queryByText('Loading model…')).toBeNull();
  });

  it('cancels the scheduled setup when unmounted', async () => {
    const queue = frameQueue();
    const { ModelViewer } = await import('@/components/engine-studio/ModelViewer');
    const view = render(<ModelViewer layers={[{ domain: 'house', url: '/model.glb' }]} onPick={vi.fn()} />);
    expect(queue.frames.size).toBe(1);
    view.unmount();
    expect(queue.frames.size).toBe(0);
    act(() => queue.flush());
    expect(renderer).not.toHaveBeenCalled();
  });
});
