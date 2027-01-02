import type { EngineState, Domain } from './contracts';

export const deleteScopes = ['input','inspiration','model','specification','stream'] as const;
export type DeleteScope = typeof deleteScopes[number];
export const scopeLabels:Record<DeleteScope,string> = {
 input:'Delete original input',inspiration:'Delete inspiration',model:'Delete 3D model',
 specification:'Delete specification and model',stream:'Reset this engine',
};
export function deletionDescription(domain:Domain,scope:DeleteScope):string {
 const base:Record<DeleteScope,string>={
  input:'Deletes the original sketch, photo or description, AI interpretation and inspiration. Keeps independently built specifications and models.',
  inspiration:'Deletes the AI interpretation and imagined image. Keeps your original input, specification and model.',
  model:'Deletes the 3D model file. Keeps the design specification so you can build again.',
  specification:'Deletes the design specification and 3D model. Keeps the original input and inspiration.',
  stream:'Deletes every saved input, interpretation, inspiration, specification and model in this engine. Other independent engines remain intact.',
 };
 const dependent=domain==='house'&&deletesGeometry(scope)?' Also removes the dependent interior specification/model; its creative input and inspiration are preserved. Landscape is preserved.':'';
 return base[scope]+dependent;
}
export function deletesGeometry(scope:DeleteScope){return scope==='model'||scope==='specification'||scope==='stream';}
/** Pure field-level policy: the current reference/manual models do not depend on an inspiration. */
export function deleteFromState(state:EngineState,scope:DeleteScope):EngineState {
 switch(scope){
  case 'input':return {...state,input:null,interpretation:null,concept:null};
  case 'inspiration':return {...state,interpretation:null,concept:null};
  case 'model':return {...state,model:null};
  case 'specification':return {...state,spec:null,model:null};
  case 'stream':return {input:null,interpretation:null,concept:null,spec:null,model:null};
 }
}
