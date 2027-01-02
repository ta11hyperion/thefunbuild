import {describe,expect,it} from 'vitest';
import {domains,SpecSchema,InputSchema,emptyState,StateSchema} from '@/lib/engine-studio/contracts';
import {catalog,referenceSpec,validateCatalog,compatible} from '@/lib/engine-studio/catalog';

describe('Phase I stream contract',()=>{
 it.each(domains)('validates the %s reference specification',domain=>{
  const spec=SpecSchema.parse(referenceSpec(domain));expect(validateCatalog(spec)).toBeNull();
  expect(spec.domain).toBe(domain);expect(spec.units).toBe('m');
  expect(new Set(spec.objects.map(o=>o.id)).size).toBe(spec.objects.length);
 });
 it('does not allow cross-stream asset ownership',()=>{
  const spec=referenceSpec('house');spec.objects[0].componentId='interior.floor';expect(validateCatalog(spec)).toMatch(/Invalid/);
 });
 it('preserves object identity while replacing a compatible window',()=>{
  const spec=referenceSpec('house');const window=spec.objects.find(o=>o.id==='picture-west')!;
  const replacement=compatible(window)[0];expect(replacement.id).toBe('house.window.mullion');
  Object.assign(window,{componentId:replacement.id,label:replacement.label});
  expect(validateCatalog(spec)).toBeNull();expect(window.hostId).toBe('front');expect(window.id).toBe('picture-west');
 });
 it('does not offer floor replacements from another domain',()=>expect(compatible(referenceSpec('house').objects[0])).toEqual([]));
 it('rejects duplicate or missing-host IDs',()=>{
  const spec=referenceSpec('house');spec.objects[1].id=spec.objects[0].id;expect(SpecSchema.safeParse(spec).success).toBe(false);
 });
 it('every catalog entry supplies provenance, dimensions and version',()=>{
  for(const c of catalog){expect(c.source).toBeTruthy();expect(c.license).toBeTruthy();expect(c.version).toBeGreaterThan(0);expect(c.defaultSize.every(x=>x>0)).toBe(true);}
 });
 it('rejects blank input and non-image URLs',()=>{
  expect(InputSchema.safeParse({kind:'sketch',image:null,words:'',style:''}).success).toBe(false);
  expect(InputSchema.safeParse({kind:'upload',image:'https://example.com/a.png',words:'',style:''}).success).toBe(false);
 });
 it('keeps independent empty states',()=>{
  const a=emptyState(),b=emptyState();a.interpretation='test';expect(b.interpretation).toBeNull();expect(StateSchema.safeParse(b).success).toBe(true);
 });
});
