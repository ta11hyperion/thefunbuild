import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { saveModel, removeModel, loadModel } from '@/server/engine-studio/artifacts';
import { objectStorage } from '@/server/object-storage';

const project='11111111-1111-4111-8111-111111111111';
const first='22222222-2222-4222-8222-222222222222';
const second='33333333-3333-4333-8333-333333333333';
let dir:string|undefined;
afterEach(async()=>{
 vi.unstubAllEnvs();vi.restoreAllMocks();
 if(dir)await rm(dir,{recursive:true,force:true});
 dir=undefined;
});
describe('model file deletion',()=>{
 it('removes only the requested local GLB, and is repeatable',async()=>{
  vi.stubEnv('STORAGE_PROVIDER','');
  dir=await mkdtemp(path.join(os.tmpdir(),'tfb-artifact-test-'));vi.stubEnv('TFB_ENGINE_ARTIFACT_DIR',dir);
  const bytes=Buffer.from('glTF-example');
  await saveModel(project,'house',first,bytes);await saveModel(project,'landscape',second,bytes);
  await removeModel(project,'house',first,'local');await removeModel(project,'house',first,'local');
  expect(await loadModel(project,'house',first,'local')).toBeNull();
  expect(await loadModel(project,'landscape',second,'local')).toEqual(bytes);
  await expect(removeModel(project,'house','../bad','local')).rejects.toThrow('Invalid artifact identity');
  expect(await readFile(path.join(dir,'engine-studio',project,'landscape',second+'.glb'))).toEqual(bytes);
 });
 it('uses the exact object key for a tracked remote artifact',async()=>{
  const remove=vi.spyOn(objectStorage,'remove').mockResolvedValue(undefined);
  await removeModel(project,'interior',first,'object');
  expect(remove).toHaveBeenCalledWith(`engine-studio/${project}/interior/${first}.glb`);
 });
});
