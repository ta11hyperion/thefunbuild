import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, writeFile, readFile, rm, realpath } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { DesignSpec } from '@/lib/engine-studio/contracts';
import { catalog, validateCatalog } from '@/lib/engine-studio/catalog';
const exec=promisify(execFile);
// One Blender process per server instance for this development lab; replace with durable job queue for production.
let active=false;
export async function buildGLB(spec:DesignSpec){
 if(active)throw new Error('The Blender worker is busy. Try again shortly.');
 const fault=validateCatalog(spec);if(fault)throw new Error(fault);
 active=true;
 let scratch:string|undefined;
 try{
  scratch=await mkdtemp(path.join(os.tmpdir(),'tfb-engine-'));
  const input=path.join(scratch,'spec.json'),output=path.join(scratch,'model.glb');
  // Only trusted registry entries may resolve mesh paths; user-provided data never supplies a path.
  const objects=await Promise.all(spec.objects.map(async o=>{
   if(o.kind!=='mesh')return o;
   const asset=catalog.find(c=>c.id===o.componentId)!;
   const root=await realpath(path.join(process.cwd(),'assets/engine-studio'));
   const file=await realpath(path.resolve(root,asset.meshFile!));
   if(!file.startsWith(root+path.sep)||path.extname(file).toLowerCase()!=='.glb')throw new Error('Invalid catalog mesh path.');
   return {...o,meshFile:file};
  }));
  await writeFile(input,JSON.stringify({...spec,objects}));
  await exec(process.env.TFB_BLENDER_BIN||process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','1','-P',path.join(process.cwd(),'blender/engine_studio/build.py'),'--',input,output],{timeout:120_000,maxBuffer:2_000_000});
  const bytes=await readFile(output);
  if(bytes.subarray(0,4).toString()!=='glTF')throw new Error('Invalid Blender output.');
  return bytes;
 }finally{active=false;if(scratch)await rm(scratch,{recursive:true,force:true});}
}
