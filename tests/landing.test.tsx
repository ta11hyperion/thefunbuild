// @vitest-environment jsdom
// The landing page. Content comes from the landing source; the page renders it without any request.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }), usePathname: () => '/' }));

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new Error('the landing page must not fetch on render');
    }),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('landing content', () => {
  it('satisfies the contract and carries the prototype copy', async () => {
    const { landingSource } = await import('@/server/content/landing/source');
    const { LandingResponseSchema } = await import('@/lib/landing/contracts');
    const doc = landingSource();
    LandingResponseSchema.parse(doc);
    expect(doc.provenance.source).toBe('fixture');
    // The hero follows the owner's full-width design (2026-10-26).
    expect(doc.data.hero.headline).toEqual(['The home you imagine.', 'The design you build together.']);
    expect(doc.data.hero.highlights.map((h) => h.title)).toEqual(['Chat with Luna', 'Real 2D & 3D design', 'Architectural knowledge', 'Your home, together']);
    expect(doc.data.hero.media).toMatchObject({ id: 'landing-hero-dusk', kind: 'tfb-concept' });
    // Inspiration and the journal are not built yet: nothing on the page leads to them.
    expect(JSON.stringify(doc.data)).not.toMatch(/"\/(explore|journal)|#explore/);
    // No fabricated proof: no testimonials, ratings or press.
    expect(JSON.stringify(doc.data).toLowerCase()).not.toMatch(/testimonial|rating|trusted by|as seen in/);
  });
});

describe('landing page', () => {
  it('renders the hero, the nav anchors, the sections and the footer without any request', async () => {
    const { landingSource } = await import('@/server/content/landing/source');
    const { Landing } = await import('@/components/public/Landing');
    render(<Landing data={landingSource().data} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('The home you imagine.The design you build together.');
    const nav = screen.getByRole('navigation', { name: 'Landing' });
    expect(within(nav).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['/', '#how-it-works', '#faq']);
    expect(screen.getAllByRole('link', { name: 'Sign in' })[0]!.getAttribute('href')).toBe('/login');
    expect(screen.getAllByRole('link', { name: /Talk with Luna/ })[0]!.getAttribute('href')).toBe('/register');
    expect(screen.getByRole('link', { name: 'Start designing' }).getAttribute('href')).toBe('/projects');
    expect(screen.getByRole('link', { name: 'See how it works' }).getAttribute('href')).toBe('#how-it-works');
    expect(screen.getByRole('link', { name: 'Get started' }).getAttribute('href')).toBe('/register');
    expect(within(screen.getByTestId('hero-highlights')).getAllByRole('listitem')).toHaveLength(4);
    // Personal destinations go through sign-in; the sample house is labelled as a sample.
    expect(screen.getByRole('link', { name: 'Create your space ↗' }).getAttribute('href')).toBe('/register?next=%2Fprojects');
    expect(screen.getByText(/Sample project · Garden Gable House/)).toBeTruthy();
    for (const id of ['meet-luna', 'how-it-works', 'promises', 'faq']) expect(document.getElementById(id)).toBeTruthy();
    expect(screen.getByTestId('luna-demo')).toBeTruthy();
    expect(document.getElementById('explore')).toBeNull();
    expect([...document.querySelectorAll('a')].map((a) => a.getAttribute('href')).filter((h) => /^\/(explore|journal)/.test(h ?? ''))).toEqual([]);
    expect(screen.getByText('Architectural guidance is not a substitute for professional verification.')).toBeTruthy();
    // Concept imagery is labelled on the page.
    expect(screen.getAllByText('Concept imagery').length).toBeGreaterThan(0);
    // The 3D houses' materials and sky are credited to their makers at Poly Haven (CC0).
    const credits = screen.getByTestId('landing-credits');
    expect(within(credits).getByText('Credits')).toBeTruthy();
    expect(within(credits).getByRole('link', { name: 'Sunset Forest' }).getAttribute('href')).toBe('https://polyhaven.com/a/sunset_forest');
    const { MODEL_CREDITS } = await import('@/lib/media/credits');
    expect(within(credits).getAllByRole('listitem')).toHaveLength(MODEL_CREDITS.length);
    expect(new Set(MODEL_CREDITS.map((c) => c.url)).size).toBe(MODEL_CREDITS.length); // each asset credited once
    expect(fetch).not.toHaveBeenCalled();
  });
});
