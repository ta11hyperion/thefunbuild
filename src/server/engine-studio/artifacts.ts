import { mkdir,readFile,writeFile,unlink } from 'node:fs/promises';
import path from 'node:path';
import { objectStorage } from '@/server/object-storage';
import type { Domain } from '@/lib/engine-studio/contracts';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const key=(projectId:string,domain:Domain,id:string)=>{
 if(!uuid.test(projectId)||!uuid.test(id)||!['house','landscape','interior'].includes(domain))throw new Error('Invalid artifact identity.');
 return `engine-studio/${projectId}/${domain}/${id}.glb`;
};
function localFile(k:string){
 if(process.env.NODE_ENV==='production' && !process.env.TFB_ENGINE_ARTIFACT_DIR)throw new Error('Set up the engine artifact store.');
 // Artifacts are mutable runtime data, not application files to bundle.
 // Production requires an explicitly configured persistent directory.
 const root=process.env.TFB_ENGINE_ARTIFACT_DIR;
 if(root)return path.join(/*turbopackIgnore: true*/ root,k);
 return path.join(/*turbopackIgnore: true*/ process.cwd(),'.tfb-engine-artifacts',k);
}
export async function saveModel(projectId:string,domain:Domain,id:string,bytes:Buffer):Promise<'local'|'object'>{
 const k=key(projectId,domain,id);
 if(objectStorage.configured()){await objectStorage.put(k,bytes,'model/gltf-binary');return 'object';}
 const p=localFile(k);await mkdir(path.dirname(p),{recursive:true});await writeFile(p,bytes,{flag:'wx'});return 'local';
}
export async function loadModel(projectId:string,domain:Domain,id:string,storage?:'local'|'object'){
 const k=key(projectId,domain,id);
 if(storage==='object'||(!storage&&objectStorage.configured())){if(!objectStorage.configured())throw new Error('Object store unavailable.');return objectStorage.get(k);}
 try{return await readFile(localFile(k));}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return null;throw e;}
}

/** Only server-owned, UUID-scoped GLBs are removed; never walk a shared storage prefix. */
export async function removeModel(projectId:string,domain:Domain,id:string,storage:'local'|'object'|'unknown'){
 const k=key(projectId,domain,id);
 if(storage==='object'||(storage==='unknown'&&objectStorage.configured()))await objectStorage.remove(k);
 if(storage==='local'||(storage==='unknown'&&(process.env.NODE_ENV!=='production'||process.env.TFB_ENGINE_ARTIFACT_DIR))){
  try{await unlink(localFile(k));}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
 }else if(storage==='unknown'&&!objectStorage.configured())throw new Error('Unknown original artifact store; configure it before retrying.');
}
