// The image provenance manifest. Every picture the interface shows is listed here with its kind (TFB concept imagery,
// licensed photography, an actual engine view, or a temporary placeholder), licence and attribution. Validated at
// module load so a malformed record fails a test, not a page.
import { MediaRecordSchema, type MediaRecord } from '@/lib/media/contracts';

const PROTOTYPE_NOTE = 'From the interactive prototype (540 px or smaller). Replace with the original high-resolution render as the screen is built (decision A).';
const PROTOTYPE_ATTRIBUTION = 'The Fun Build concept imagery, generated for the interactive prototype';

const RECORDS: MediaRecord[] = [
  {
    id: 'landing-hero-dusk',
    src: '/media/story/landing-hero-dusk.webp',
    alt: 'A modern house of glass, stone and timber at dusk, lit from within, across a pool and a lit garden with mountains behind',
    width: 1774,
    height: 887,
    kind: 'tfb-concept',
    attribution: 'The Fun Build concept imagery, supplied by the owner for the landing hero (2026-10-26)',
  },
  {
    id: 'garden-gable-sunset',
    src: '/media/story/garden-gable-sunset.webp',
    alt: 'Garden Gable House at sunset: a gabled stone and timber home with a glazed end, seen across the garden',
    width: 540,
    height: 360,
    kind: 'tfb-concept',
    attribution: PROTOTYPE_ATTRIBUTION,
    note: PROTOTYPE_NOTE,
  },
  {
    id: 'garden-gable-detail',
    src: '/media/story/garden-gable-detail.webp',
    alt: 'Garden Gable House, detail of the stone and timber facade in warm evening light',
    width: 463,
    height: 380,
    kind: 'tfb-concept',
    attribution: PROTOTYPE_ATTRIBUTION,
    note: PROTOTYPE_NOTE,
  },
  {
    id: 'garden-gable-garden',
    src: '/media/story/garden-gable-garden.webp',
    alt: 'Garden Gable House from the garden, the living room glazing open to the terrace',
    width: 528,
    height: 380,
    kind: 'tfb-concept',
    attribution: PROTOTYPE_ATTRIBUTION,
    note: PROTOTYPE_NOTE,
  },
  {
    id: 'garden-gable-dusk',
    src: '/media/story/garden-gable-dusk.webp',
    alt: 'Garden Gable House at dusk, a wide view with the windows lit',
    width: 540,
    height: 270,
    kind: 'tfb-concept',
    attribution: PROTOTYPE_ATTRIBUTION,
    note: PROTOTYPE_NOTE,
  },
  {
    id: 'garden-gable-evening',
    src: '/media/story/garden-gable-evening.webp',
    alt: 'Garden Gable House in the evening, the gable end glowing against the trees',
    width: 540,
    height: 360,
    kind: 'tfb-concept',
    attribution: PROTOTYPE_ATTRIBUTION,
    note: PROTOTYPE_NOTE,
  },
];

export const MEDIA: readonly MediaRecord[] = RECORDS.map((record) => MediaRecordSchema.parse(record));

const BY_ID = new Map(MEDIA.map((record) => [record.id, record]));

/** A media record by id, or null when none is listed. */
export const mediaOrNull = (id: string): MediaRecord | null => BY_ID.get(id) ?? null;
/** A media record by id. Throws for an unknown id: fixtures must only reference listed images. */
export function media(id: string): MediaRecord {
  const record = BY_ID.get(id);
  if (!record) throw new Error(`Unknown media id: ${id}`);
  return record;
}
