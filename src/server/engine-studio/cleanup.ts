import { and,eq,sql } from 'drizzle-orm';
import { getDatabase,type Database } from '@/server/db/client';
import { engineArtifactCleanup } from '@/server/db/schema';
import { DomainSchema,type Domain } from '@/lib/engine-studio/contracts';
import { removeModel } from './artifacts';

export type Transaction=Parameters<Parameters<Database['transaction']>[0]>[0];
type CleanupRef={id:string;storage?:'local'|'object'};
export async function enqueueCleanup(tx:Transaction,requestedBy:string,projectId:string,domain:Domain,model:CleanupRef){
 await tx.insert(engineArtifactCleanup).values({projectId,domain,modelId:model.id,requestedBy,storage:model.storage??'unknown'}).onConflictDoNothing();
}
export async function enqueueAbandonedModel(requestedBy:string,projectId:string,domain:Domain,model:CleanupRef){
 await getDatabase().transaction(tx=>enqueueCleanup(tx,requestedBy,projectId,domain,model));
}
/** Retry exact keys only; failed jobs remain durable. No model ID is ever reused. */
export async function drainCleanup(userId:string,projectId?:string):Promise<{cleanupPending:number}>{
 const db=getDatabase();
 const filter=projectId?and(eq(engineArtifactCleanup.requestedBy,userId),eq(engineArtifactCleanup.projectId,projectId)):eq(engineArtifactCleanup.requestedBy,userId);
 const rows=await db.select().from(engineArtifactCleanup).where(filter).limit(8);
 await Promise.all(rows.map(async row=>{
  try{
   const domain=DomainSchema.parse(row.domain);
   const storage=row.storage==='local'||row.storage==='object'?row.storage:'unknown';
   await removeModel(row.projectId,domain,row.modelId,storage);
   await db.delete(engineArtifactCleanup).where(and(eq(engineArtifactCleanup.projectId,row.projectId),eq(engineArtifactCleanup.domain,row.domain),eq(engineArtifactCleanup.modelId,row.modelId),eq(engineArtifactCleanup.requestedBy,userId)));
  }catch(e){console.error('Engine artifact cleanup pending',e instanceof Error?e.name:'Error');}
 }));
 const [count]=await db.select({n:sql<number>`count(*)::int`}).from(engineArtifactCleanup).where(filter);
 return {cleanupPending:count?.n??0};
}
/** A committed deletion/build is not reported as failed just because cleanup status is temporarily unavailable. */
export async function cleanupAfterMutation(userId:string,projectId?:string):Promise<{cleanupPending:number|null}>{
 try{return await drainCleanup(userId,projectId);}catch(e){console.error('Cleanup status unavailable',e instanceof Error?e.name:'Error');return {cleanupPending:null};}
}
