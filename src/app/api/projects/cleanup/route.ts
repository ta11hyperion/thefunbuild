import { assertSameOrigin,jsonOk,requireUser } from '@/server/http/api';
import { guardDatabase } from '@/server/http/outage';
import { cleanupAfterMutation } from '@/server/engine-studio/cleanup';
export const runtime='nodejs';
export const dynamic='force-dynamic';
/** Available even after a project is deleted. Only this authenticated user's cleanup jobs are processed. */
export const POST=guardDatabase(async(request:Request)=>{
 const denied=assertSameOrigin(request);if(denied)return denied;
 const user=await requireUser(request);if(user instanceof Response)return user;
 return jsonOk(await cleanupAfterMutation(user.id));
});
