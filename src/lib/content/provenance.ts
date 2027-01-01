// Every UX1 content endpoint answers `{ data, provenance }`. The provenance says where the data came from, so the UI
// can label illustrative content and UX2 can replace one source at a time without touching components.
import { z } from 'zod';

export const PROVENANCE_SOURCES = ['database', 'repository', 'engine', 'model', 'fixture'] as const;
export const ProvenanceSourceSchema = z.enum(PROVENANCE_SOURCES);
export type ProvenanceSource = z.infer<typeof ProvenanceSourceSchema>;

export const ProvenanceSchema = z.strictObject({
  source: ProvenanceSourceSchema,
  /** Short, human label: "Demo story", "Style guide cards", "Pascal design state". */
  label: z.string().min(1).max(80),
  /** When the data was produced or last changed, if known. */
  asOf: z.iso.datetime().optional(),
});
export type Provenance = z.infer<typeof ProvenanceSchema>;

/** Wraps a data contract in the provenance envelope. */
export function envelope<T extends z.ZodType>(data: T) {
  return z.strictObject({ data, provenance: ProvenanceSchema });
}

export type Envelope<T> = { data: T; provenance: Provenance };

export const fixtureProvenance = (label: string): Provenance => ({ source: 'fixture', label });
export const repositoryProvenance = (label: string): Provenance => ({ source: 'repository', label });

/** True when the UI must show the "Illustrative" tag for this provenance. */
export function isIllustrative(provenance: Provenance): boolean {
  return provenance.source === 'fixture';
}
