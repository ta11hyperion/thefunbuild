import { z } from 'zod';
import { deleteScopes } from './deletion';

export const domains = ['house', 'landscape', 'interior'] as const;
export const DomainSchema = z.enum(domains);
export type Domain = z.infer<typeof DomainSchema>;
export const kinds = ['floor','wall','window','door','roof','terrain','pond','tree','path','partition','mesh'] as const;
export const KindSchema = z.enum(kinds);
export type Kind = z.infer<typeof KindSchema>;
const vec = z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]);
const dimension = z.tuple([z.number().min(.01).max(100),z.number().min(.01).max(100),z.number().min(.01).max(50)]);
export const ObjectSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9_-]{0,63}$/), label: z.string().min(1).max(100),
  kind: KindSchema, componentId: z.string().max(80), materialId: z.string().max(80),
  position: vec, size: dimension, rotation: z.number().min(-360).max(360).default(0),
  hostId: z.string().max(64).optional(), exteriorSide:z.enum(['positive','negative']).optional(), floor: z.number().int().min(0).max(10).default(0),
}).strict();
export type ModelObject = z.infer<typeof ObjectSchema>;
export const SpecSchema = z.object({
  version: z.literal(1), units: z.literal('m'), axes: z.literal('x-east,y-north,z-up'), domain: DomainSchema,
  objects: z.array(ObjectSchema).min(1).max(120),
}).strict().superRefine((spec, ctx) => {
  const ids = new Set(spec.objects.map(o=>o.id));
  if(ids.size!==spec.objects.length)ctx.addIssue({code:'custom',message:'Object IDs must be unique'});
  for(const o of spec.objects){
    if(o.position.some(x=>Math.abs(x)>1000))ctx.addIssue({code:'custom',message:'Position out of bounds'});
    if(o.hostId && (!ids.has(o.hostId)||o.hostId===o.id))ctx.addIssue({code:'custom',message:'Invalid host ID: '+o.id});
  }
});
export type DesignSpec = z.infer<typeof SpecSchema>;
export const InputSchema = z.object({
  kind: z.enum(['sketch','upload','camera','text']), image: z.string().regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/).max(2_000_000).nullable(),
  words: z.string().max(2000), style: z.string().max(100),
}).strict().refine(i=>!!i.image||!!i.words.trim(),'Add a picture, sketch or description.');
export type EngineInput = z.infer<typeof InputSchema>;
export const ModelSchema = z.object({id:z.uuid(),spec:SpecSchema,houseModelId:z.uuid().nullable(),createdAt:z.string(),origin:z.enum(['reference','manual']),storage:z.enum(['local','object']).optional()});
export type ModelArtifact = z.infer<typeof ModelSchema>;
export const StateSchema = z.object({
  input: InputSchema.nullable(), interpretation:z.string().nullable(), concept:z.string().regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/).max(16_000_000).nullable(),
  spec:SpecSchema.nullable(), model:ModelSchema.nullable(),
});
export type EngineState = z.infer<typeof StateSchema>;
export type VersionedState = { revision: number; state: EngineState };
export const emptyState = (): EngineState=>({input:null,interpretation:null,concept:null,spec:null,model:null});
export const CommandSchema = z.discriminatedUnion('action',[
  z.object({action:z.literal('delete'),revision:z.number().int().nonnegative(),scope:z.enum(deleteScopes),interiorRevision:z.number().int().nonnegative().optional(),confirmation:z.literal('DELETE')}).strict(),
  z.object({action:z.literal('input'),revision:z.number().int().nonnegative(),input:InputSchema}).strict(),
  z.object({action:z.literal('imagine'),revision:z.number().int().nonnegative(),generateImage:z.boolean()}).strict(),
  z.object({action:z.literal('build'),revision:z.number().int().nonnegative(),spec:SpecSchema,origin:z.enum(['reference','manual'])}).strict(),
]);
