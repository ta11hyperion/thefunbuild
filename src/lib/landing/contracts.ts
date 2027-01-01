// GET /api/landing: the landing page as one content document (prototype screen 01 plus the sections in
// thefunbuild-docs/ux1/UX1_LANDING_PAGE_CONTENT.md). The page renders from this; only button labels live in code.
// Keep this file free of server-only imports.
import { z } from 'zod';
import { ICON_NAMES } from '@/components/ui/icons';
import { envelope } from '@/lib/content/provenance';
import { MediaRecordSchema } from '@/lib/media/contracts';

const Href = z.string().regex(/^(\/(?!\/)[^\s]*|#[a-z0-9-]+)$/, 'Expected a local path or an anchor');
const Short = z.string().min(1).max(120);
const Line = z.string().min(1).max(400);

export const LinkSchema = z.strictObject({ label: Short, href: Href });
export type LandingLink = z.infer<typeof LinkSchema>;

const Titled = z.strictObject({ title: Short, body: Line });
const Headed = { overline: Short, headline: Short };

export const LandingSchema = z.strictObject({
  nav: z.strictObject({ links: z.array(LinkSchema).min(3).max(4), signIn: LinkSchema, start: LinkSchema }),
  /** The full-bleed hero (owner's design, 2026-10-26): photograph, centred two-line headline, two buttons, and four
   *  highlights along the bottom edge. */
  hero: z.strictObject({
    /** Each entry is one line on a wide screen (they run together on phones). */
    headline: z.array(Short).min(1).max(3),
    body: z.array(Short).min(1).max(3),
    primary: LinkSchema,
    secondary: LinkSchema,
    highlights: z.array(z.strictObject({ icon: z.enum(ICON_NAMES), title: Short, body: Short })).length(4),
    media: MediaRecordSchema,
  }),
  features: z.array(z.strictObject({ id: Short, icon: z.enum(ICON_NAMES), title: Short, body: Line })).length(4),
  meetLuna: z.strictObject({
    ...Headed,
    anchor: z.string().regex(/^[a-z0-9-]+$/),
    body: Line,
    conversation: z.array(z.strictObject({ role: z.enum(['family', 'luna']), text: Line })).min(2).max(6),
    vision: z.array(z.strictObject({ title: Short, status: Short })).min(2).max(5),
    points: z.array(Titled).length(3),
    note: Short,
  }),
  howItWorks: z.strictObject({
    ...Headed,
    anchor: z.string().regex(/^[a-z0-9-]+$/),
    steps: z.array(z.strictObject({ number: z.string().regex(/^\d\d$/), title: Short, body: Line })).length(5),
    closing: Line,
  }),
  ways: z.strictObject({
    ...Headed,
    ways: z.array(z.strictObject({ icon: z.enum(ICON_NAMES), title: Short, body: Line })).length(3),
    views: z.array(Short).length(4),
    caption: Line,
    note: Line,
  }),
  families: z.strictObject({ ...Headed, cards: z.array(Titled).length(5) }),
  promises: z.strictObject({ ...Headed, items: z.array(Titled).length(4) }),
  audiences: z.strictObject({ ...Headed, cards: z.array(Titled).length(5) }),
  handoff: z.strictObject({
    ...Headed,
    body: Line,
    cta: LinkSchema,
    cover: z.strictObject({ eyebrow: Short, title: Short, body: Line, media: MediaRecordSchema }),
  }),
  faq: z.strictObject({ ...Headed, items: z.array(z.strictObject({ question: Short, answer: Line })).min(5).max(8) }),
  closing: z.strictObject({ title: Short, body: Line, primary: LinkSchema, secondary: LinkSchema, media: MediaRecordSchema }),
  footer: z.strictObject({
    columns: z.array(z.strictObject({ title: Short, links: z.array(LinkSchema).min(1).max(5) })).min(2).max(4),
    legal: Line,
    copyright: Short,
  }),
});
export type Landing = z.infer<typeof LandingSchema>;

export const LandingResponseSchema = envelope(LandingSchema);
export type LandingResponse = z.infer<typeof LandingResponseSchema>;
