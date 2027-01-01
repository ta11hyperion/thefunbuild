// Image records. Every picture the interface shows carries its provenance so concept imagery is never presented as a
// view of the family's actual design (deck rule; charter §2).
import { z } from 'zod';

/** tfb-concept: original or generated TFB concept imagery · licensed: third-party photography under a recorded licence ·
 *  engine: an actual model view produced by the geometry engine · placeholder: temporary illustrative stand-in. */
export const MEDIA_KINDS = ['tfb-concept', 'licensed', 'engine', 'placeholder'] as const;
export const MediaKindSchema = z.enum(MEDIA_KINDS);
export type MediaKind = z.infer<typeof MediaKindSchema>;

export const LocalMediaPathSchema = z.string().regex(/^\/media\/[a-z0-9/_-]+\.(webp|jpg|jpeg|png|avif)$/i, 'Expected a local /media path');

export const MediaRecordSchema = z.strictObject({
  id: z.string().min(1).max(64),
  src: LocalMediaPathSchema,
  alt: z.string().min(1).max(240),
  width: z.int().positive(),
  height: z.int().positive(),
  kind: MediaKindSchema,
  /** Licence name for licensed photography (for example "Unsplash License", "CC BY 4.0"). */
  license: z.string().min(1).max(80).optional(),
  /** Who made it and where it came from. */
  attribution: z.string().min(1).max(240).optional(),
  /** Anything a reviewer should know: resolution limits, replacement plans. */
  note: z.string().min(1).max(240).optional(),
});
export type MediaRecord = z.infer<typeof MediaRecordSchema>;

/** The label shown on the picture itself. Engine views carry none. */
export function mediaLabel(kind: MediaKind): string | null {
  switch (kind) {
    case 'tfb-concept':
      return 'Concept imagery';
    case 'licensed':
      return 'Photograph';
    case 'placeholder':
      return 'Illustrative';
    case 'engine':
      return null;
  }
}
