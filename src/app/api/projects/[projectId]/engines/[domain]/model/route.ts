import { z } from 'zod';
import { requireUser, jsonError } from '@/server/http/api';
import { guardDatabase } from '@/server/http/outage';
import { DomainSchema } from '@/lib/engine-studio/contracts';
import { memberRole, readStream } from '@/server/engine-studio/store';
import { loadModel } from '@/server/engine-studio/artifacts';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const GET=guardDatabase(async(request:Request,context:{params:Promise<{projectId:string;domain:string}>})=>{
 const user=await requireUser(request);if(user instanceof Response)return user;
 const {projectId,domain:raw}=await context.params;const domain=DomainSchema.safeParse(raw);
 if(!z.uuid().safeParse(projectId).success||!domain.success||!await memberRole(user.id,projectId))return jsonError(404,'Model not found');
 const {state}=await readStream(projectId,domain.data);const model=state.model;
 if(!model||new URL(request.url).searchParams.get('id')!==model.id)return jsonError(404,'Model not found');
 const bytes=await loadModel(projectId,domain.data,model.id,model.storage);
 if(!bytes)return jsonError(404,'Model artifact not found');
 return new Response(new Uint8Array(bytes),{headers:{'Content-Type':'model/gltf-binary','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
});
