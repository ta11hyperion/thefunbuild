import {describe,it,expect} from 'vitest';
import {deleteFromState,deletesGeometry,deletionDescription} from '@/lib/engine-studio/deletion';
import {CommandSchema,emptyState,type EngineState} from '@/lib/engine-studio/contracts';
import {referenceSpec} from '@/lib/engine-studio/catalog';

const spec=referenceSpec('house');
const sample:EngineState={input:{kind:'text',image:null,words:'A timber house',style:'Modern'},interpretation:'timber home',concept:'data:image/png;base64,YQ==',spec,model:{id:'11111111-1111-4111-8111-111111111111',spec,origin:'manual',houseModelId:null,createdAt:'2027-01-01',storage:'local'}};
describe('permanent delete scopes',()=>{
 it('deletes only inspiration and interpretation, retaining original and manual geometry',()=>{
  const d=deleteFromState(sample,'inspiration');expect(d.concept).toBeNull();expect(d.interpretation).toBeNull();expect(d.input).toBe(sample.input);expect(d.model).toBe(sample.model);expect(d.spec).toBe(spec);expect(sample.concept).not.toBeNull();
 });
 it('deletes input and derived inspiration, keeps independent model',()=>{const d=deleteFromState(sample,'input');expect(d.input).toBeNull();expect(d.interpretation).toBeNull();expect(d.concept).toBeNull();expect(d.model).toBe(sample.model);});
 it('deletes model but leaves spec ready to build again',()=>{const d=deleteFromState(sample,'model');expect(d.model).toBeNull();expect(d.spec).toBe(spec);expect(d.input).toBe(sample.input);});
 it('deletes geometry while preserving inspiration',()=>{const d=deleteFromState(sample,'specification');expect(d.model).toBeNull();expect(d.spec).toBeNull();expect(d.concept).toBe(sample.concept);});
 it('resets the whole engine, repeatedly and idempotently',()=>{expect(deleteFromState(sample,'stream')).toEqual(emptyState());expect(deleteFromState(emptyState(),'stream')).toEqual(emptyState());});
 it('marks only shell geometry deletions as dependent-affecting',()=>{expect(deletesGeometry('inspiration')).toBe(false);expect(deletesGeometry('model')).toBe(true);expect(deletionDescription('house','stream')).toMatch(/dependent interior/);expect(deletionDescription('landscape','stream')).not.toMatch(/dependent interior/);});
 it('rejects unconfirmed and unknown deletion scope requests',()=>{const cmd={action:'delete',revision:3,scope:'stream',confirmation:'DELETE',interiorRevision:2};expect(CommandSchema.safeParse(cmd).success).toBe(true);expect(CommandSchema.safeParse({...cmd,confirmation:'yes'}).success).toBe(false);expect(CommandSchema.safeParse({...cmd,scope:'everything'}).success).toBe(false);});
});
