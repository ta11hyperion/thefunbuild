import { z } from 'zod';

// Integer millimeters only. Bounds follow the product spec (plan extent ±100000 mm).
const coordinateMm = z.number().int().safe().min(-100000).max(100000);
const dimensionMm = z.number().int().safe().positive();
const wallHeightMm = z.number().int().safe().min(2200).max(5000);

export const RoomSchema = z.strictObject({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1),
  xMm: coordinateMm,
  yMm: coordinateMm,
  widthMm: dimensionMm.min(1500).max(30000),
  depthMm: dimensionMm.min(1500).max(30000),
  wallHeightMm,
});

export const HouseDocumentSchema = z.strictObject({
  schemaVersion: z.literal(1),
  units: z.literal('mm'),
  revision: z.number().int().safe().nonnegative(),
  rooms: z.array(RoomSchema),
  // The Home Planner's document (requirements, relationships, layout, refinement), kept with the home. Opaque here;
  // src/lib/home-planner/model.ts validates it on every read. Absent on homes planned before the planner existed.
  // The `rooms` below are the earliest form of the house and stay empty on new homes.
  planner: z.record(z.string(), z.unknown()).optional(),
  // Models an earlier version of the application derived from the plan and kept with it. Not written any more; kept
  // optional so homes stored with them still read.
  concept: z.record(z.string(), z.unknown()).optional(),
  brief: z.record(z.string(), z.unknown()).optional(),
});

export type Room = z.infer<typeof RoomSchema>;
export type HouseDocument = z.infer<typeof HouseDocumentSchema>;
