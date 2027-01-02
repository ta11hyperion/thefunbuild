import { and, eq, inArray, sql } from 'drizzle-orm';
import { getDatabase } from '@/server/db/client';
import { engineStudioStreams, projectMembers, projects } from '@/server/db/schema';
import { StateSchema, emptyState, type Domain, type EngineState, type VersionedState } from '@/lib/engine-studio/contracts';
import { deleteFromState,deletesGeometry,type DeleteScope } from '@/lib/engine-studio/deletion';
import { enqueueCleanup,type Transaction } from './cleanup';

export async function memberRole(userId:string,projectId:string){
 const [row]=await getDatabase().select({role:projectMembers.role}).from(projectMembers).where(and(eq(projectMembers.userId,userId),eq(projectMembers.projectId,projectId))).limit(1);
 return row?.role??null;
}
export async function readStream(projectId:string,domain:Domain):Promise<VersionedState>{
 const [row]=await getDatabase().select().from(engineStudioStreams).where(and(eq(engineStudioStreams.projectId,projectId),eq(engineStudioStreams.domain,domain))).limit(1);
 return row?{revision:row.revision,state:StateSchema.parse(row.state)}:{revision:0,state:emptyState()};
}
async function editable(tx:Transaction,userId:string,projectId:string){
 // Every stream write and project deletion takes this lock first. Recheck membership after acquiring it.
 await tx.execute(sql`select id from ${projects} where ${projects.id}=${projectId} for update`);
 const [member]=await tx.select({role:projectMembers.role}).from(projectMembers).where(and(eq(projectMembers.projectId,projectId),eq(projectMembers.userId,userId),inArray(projectMembers.role,['owner','editor']))).limit(1);
 return !!member;
}
async function current(tx:Transaction,projectId:string,domain:Domain):Promise<VersionedState>{
 const [row]=await tx.select().from(engineStudioStreams).where(and(eq(engineStudioStreams.projectId,projectId),eq(engineStudioStreams.domain,domain))).limit(1);
 return row?{revision:row.revision,state:StateSchema.parse(row.state)}:{revision:0,state:emptyState()};
}
async function put(tx:Transaction,userId:string,projectId:string,domain:Domain,old:VersionedState,state:EngineState):Promise<VersionedState|null>{
 let row:{revision:number}|undefined;
 if(old.revision===0){
  [row]=await tx.insert(engineStudioStreams).values({projectId,domain,revision:1,state}).onConflictDoNothing().returning({revision:engineStudioStreams.revision});
 }else{
  [row]=await tx.update(engineStudioStreams).set({revision:old.revision+1,state,updatedAt:new Date()}).where(and(eq(engineStudioStreams.projectId,projectId),eq(engineStudioStreams.domain,domain),eq(engineStudioStreams.revision,old.revision))).returning({revision:engineStudioStreams.revision});
 }
 if(!row)return null;
 if(old.state.model&&old.state.model.id!==state.model?.id)await enqueueCleanup(tx,userId,projectId,domain,old.state.model);
 await tx.update(projects).set({updatedAt:new Date()}).where(eq(projects.id,projectId));
 return {revision:row.revision,state};
}
export async function writeStream(userId:string,projectId:string,domain:Domain,revision:number,state:EngineState,requiredHouseModelId?:string):Promise<VersionedState|null>{
 return getDatabase().transaction(async tx=>{
  if(!await editable(tx,userId,projectId))return null;
  const old=await current(tx,projectId,domain);if(old.revision!==revision)return null;
  if(requiredHouseModelId&&(await current(tx,projectId,'house')).state.model?.id!==requiredHouseModelId)return null;
  return put(tx,userId,projectId,domain,old,state);
 });
}
export async function deleteStreamData(userId:string,projectId:string,domain:Domain,revision:number,scope:DeleteScope,interiorRevision?:number):Promise<{stream:VersionedState;interior?:VersionedState}|null>{
 return getDatabase().transaction(async tx=>{
  if(!await editable(tx,userId,projectId))return null;
  const old=await current(tx,projectId,domain);if(old.revision!==revision)return null;
  const dependent=domain==='house'&&deletesGeometry(scope)?await current(tx,projectId,'interior'):null;
  // A confirmation also pins the dependent stream revision, so we never delete newer interior edits unseen by the user.
  if(dependent&&dependent.revision!==interiorRevision)return null;
  const stream=await put(tx,userId,projectId,domain,old,deleteFromState(old.state,scope));if(!stream)return null;
  if(dependent&&(dependent.state.spec||dependent.state.model)){
   const interior=await put(tx,userId,projectId,'interior',dependent,deleteFromState(dependent.state,'specification'));
   if(!interior)throw new Error('Dependent stream could not be updated.');
   return {stream,interior};
  }
  return {stream};
 });
}
