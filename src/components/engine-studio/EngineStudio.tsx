'use client';
/* eslint-disable @next/next/no-img-element */
import {useCallback,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {deleteProject,retryArtifactCleanup} from '@/lib/projects/client';
import {deleteScopes,scopeLabels,deletionDescription,type DeleteScope} from '@/lib/engine-studio/deletion';
import {LunaSymbol} from '@/components/ui/Avatar';
import {domains,emptyState,SpecSchema,type Domain,type EngineInput,type VersionedState,type ModelObject,type DesignSpec} from '@/lib/engine-studio/contracts';
import {catalog,compatible,referenceSpec,materials,validateCatalog} from '@/lib/engine-studio/catalog';
import {SketchCanvas} from './SketchCanvas';
import {ModelViewer,type Layer} from './ModelViewer';
import './engine.css';
const names:Record<Domain,string>={house:'House',landscape:'Landscape',interior:'Interior'};
const shots:Record<Domain,string>={house:'/styles/modern-exterior.jpg',landscape:'/media/story/garden-gable-garden.webp',interior:'/styles/modern-living.jpg'};
const questions:Record<Domain,string>={house:'Draw the house you have in mind.',landscape:'Draw the garden, paths, water and planting.',interior:'Draw your room or floor layout.'};
const empty=():Record<Domain,VersionedState>=>({house:{revision:0,state:emptyState()},landscape:{revision:0,state:emptyState()},interior:{revision:0,state:emptyState()}});
type Stage='input'|'concept'|'model';
export function EngineStudio({projectId,title}:{projectId:string;title:string}){
 const router=useRouter();
 const [canDeleteProject,setCanDeleteProject]=useState(false),[deleteMenu,setDeleteMenu]=useState(false),[confirmDelete,setConfirmDelete]=useState<DeleteScope|'project'|null>(null),[canvasReset,setCanvasReset]=useState(0);
 const [domain,setDomain]=useState<Domain>('house'),[streams,setStreams]=useState(empty),[stage,setStage]=useState<Stage>('input'),[ready,setReady]=useState(false),[readOnly,setReadOnly]=useState(false),[busy,setBusy]=useState('Loading projects…'),[error,setError]=useState(''),[notice,setNotice]=useState(''),[catalogOpen,setCatalogOpen]=useState(false);
 const [kind,setKind]=useState<EngineInput['kind']>('sketch'),[image,setImage]=useState<string|null>(null),[words,setWords]=useState(''),[style,setStyle]=useState('Warm modern'),[draft,setDraft]=useState<DesignSpec|null>(null),[jsonText,setJsonText]=useState(''),[selected,setSelected]=useState(''),[combined,setCombined]=useState(true);
 const [loadRequest,setLoadRequest]=useState<{domain:Domain}>({domain:'house'});
 const active=streams[domain],state=active.state;
 const endpoint=(d:Domain)=>`/api/projects/${projectId}/engines/${d}`;
 const restore=useCallback((d:Domain,s:VersionedState)=>{const i=s.state.input;setKind(i?.kind??'sketch');setImage(i?.image??null);setWords(i?.words??'');setStyle(i?.style??'Warm modern');const spec=s.state.spec;setDraft(spec);setJsonText(spec?JSON.stringify(spec,null,2):'');setSelected('');setStage(s.state.model?'model':s.state.interpretation?'concept':'input');setDomain(d);},[]);
 // Reload is a user event; the effect only performs I/O and applies the asynchronous result.
 function load(){setBusy('Loading projects…');setError('');setReady(false);setLoadRequest({domain});}
 useEffect(()=>{
  const controller=new AbortController();
  const signal=controller.signal;
  Promise.all(domains.map(async d=>{
   const r=await fetch(`/api/projects/${projectId}/engines/${d}`,{cache:'no-store',signal});
   if(!r.ok)throw Error((await r.json()).error||'Could not load engine streams.');
   return [d,await r.json()] as const;
  })).then(entries=>{
   if(signal.aborted)return;
   const data=Object.fromEntries(entries) as Record<Domain,VersionedState&{readOnly:boolean;canDeleteProject?:boolean}>;
   setStreams(data);setReadOnly(data.house.readOnly);setCanDeleteProject(!!data.house.canDeleteProject);
   restore(loadRequest.domain,data[loadRequest.domain]);setReady(true);
  }).catch(e=>{
   if(!signal.aborted)setError(e instanceof Error?e.message:'Could not load engine streams. Check the database migration.');
  }).finally(()=>{
   if(!signal.aborted)setBusy('');
  });
  return()=>controller.abort();
 },[projectId,loadRequest,restore]);
 function switchTo(d:Domain){if(busy||d===domain)return;setError('');setNotice('');setDeleteMenu(false);setConfirmDelete(null);restore(d,streams[d]);}
 async function command(action:Record<string,unknown>,message:string,revision=active.revision):Promise<VersionedState|null>{setBusy(message);setError('');setNotice('');try{const r=await fetch(endpoint(domain),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...action,revision})});const data=await r.json();if(!r.ok)throw Error(data.error||'Operation failed');setStreams(s=>({...s,[domain]:data,...(data.interior?{interior:data.interior}:{})}));if(data.cleanupPending===null||data.cleanupPending>0)setNotice('Model-file cleanup pending. You can retry it.');return data;}catch(e){setError(e instanceof Error?e.message:'Operation failed');return null;}finally{setBusy('');}}
 const [deleteTarget,setDeleteTarget]=useState<{domain:Domain;revision:number;interiorRevision:number}|null>(null);
 function askDelete(scope:DeleteScope|'project'){setDeleteMenu(false);setDeleteTarget({domain,revision:active.revision,interiorRevision:streams.interior.revision});setConfirmDelete(scope);}
 async function doDelete(){
  if(!confirmDelete||!deleteTarget||busy||readOnly)return;
  const scope=confirmDelete;setConfirmDelete(null);
  if(scope==='project'){
   setBusy('Deleting project…');setError('');
   try{const result=await deleteProject(projectId);if(result.cleanupPending===null||result.cleanupPending){try{window.sessionStorage.setItem('tfb-cleanup-notice','Project deleted; model-file cleanup pending. Use Retry file cleanup.');}catch{/* browser storage unavailable */}}router.push('/projects');router.refresh();}
   catch(e){setError(e instanceof Error?e.message:'Project deletion failed');setBusy('');}
   return;
  }
  if(deleteTarget.domain!==domain){setError('Engine changed. Confirm deletion again.');return;}
  const result=await command({action:'delete',scope,confirmation:'DELETE',interiorRevision:deleteTarget.interiorRevision},'Deleting saved data…',deleteTarget.revision);
  if(result){
   setCanvasReset(n=>n+1);restore(domain,result);
   if(scope==='input'||scope==='inspiration'||scope==='stream')setStage('input');
   if(scope==='model'||scope==='specification')setStage('model');
   const pending=(result as VersionedState&{cleanupPending?:number|null}).cleanupPending;
   setNotice(pending===null||(pending??0)>0?'Saved data deleted. Model-file cleanup pending; use Retry file cleanup.':'Saved data permanently deleted.');
  }
 }
 async function retryCleanup(){
  setBusy('Retrying file cleanup…');setError('');
  try{const r=await retryArtifactCleanup();setNotice(r.cleanupPending===0?'No pending model-file cleanup.':r.cleanupPending===null?'Cleanup status unavailable. Try again.':r.cleanupPending+' files remain queued for cleanup.');}
  catch(e){setError(e instanceof Error?e.message:'Retry failed');}finally{setBusy('');}
 }
 async function save(){return command({action:'input',input:{kind,image,words,style}},'Saving input…');}
 async function imagine(generateImage:boolean){const result=await save();if(!result)return;const r=await command({action:'imagine',generateImage},generateImage?'Luna is interpreting and imagining your design…':'Luna is interpreting your design…',result.revision);if(r)setStage('concept');}
 async function build(spec:DesignSpec,origin:'reference'|'manual'){const valid=SpecSchema.safeParse(spec);if(!valid.success){setError(valid.error.issues[0]?.message||'Invalid specification');return;}const fault=validateCatalog(valid.data);if(fault){setError(fault);return;}const result=await command({action:'build',spec:valid.data,origin},'Blender is constructing the 3D model…');if(result){setDraft(valid.data);setJsonText(JSON.stringify(valid.data,null,2));setStage('model');const pending=(result as VersionedState&{cleanupPending?:number|null}).cleanupPending;setNotice(pending===null||(pending??0)>0?'Model saved. Previous file cleanup pending.':'Model saved.');}}
 const chooseReference=()=>{const spec=referenceSpec(domain);setDraft(spec);setJsonText(JSON.stringify(spec,null,2));setSelected('');setStage('model');setNotice('Reference specification loaded. It is a deterministic test fixture, not an AI interpretation.');};
 function applyJSON(){try{const spec=SpecSchema.parse(JSON.parse(jsonText));if(spec.domain!==domain)throw Error('Domain mismatch');const fault=validateCatalog(spec);if(fault)throw Error(fault);setDraft(spec);setError('');setNotice('Specification applied. Build to update the model.');}catch(e){setError(e instanceof Error?e.message:'Invalid JSON');}}
 function edit(patch:Partial<ModelObject>){if(!draft)return;const target=draft.objects.find(o=>o.id===selected);const offset=target&&patch.position?patch.position.map((n,i)=>n-target.position[i]):null;const next={...draft,objects:draft.objects.map(o=>o.id===selected?{...o,...patch}:offset&&o.hostId===selected?{...o,position:o.position.map((n,i)=>n+offset[i]) as [number,number,number]}:o)};setDraft(next);setJsonText(JSON.stringify(next,null,2));}
 function remove(){if(!draft||readOnly||busy)return;const next={...draft,objects:draft.objects.filter(o=>o.id!==selected&&o.hostId!==selected)};if(!state.model){setDraft(next.objects.length?next:null);setJsonText(next.objects.length?JSON.stringify(next,null,2):'');setSelected('');return;}if(!next.objects.length){askDelete('specification');return;}if(!window.confirm('Permanently remove this object and its hosted openings, and rebuild the model? Other draft changes will also be applied. This cannot be undone.'))return;void build(next,'manual').then(()=>setSelected(''));}
 const fileInput=useRef<HTMLInputElement>(null);
 async function file(f:File|undefined){if(!f)return;try{const bitmap=await createImageBitmap(f);const c=document.createElement('canvas'),ratio=Math.min(1,1200/Math.max(bitmap.width,bitmap.height));c.width=Math.round(bitmap.width*ratio);c.height=Math.round(bitmap.height*ratio);c.getContext('2d')!.drawImage(bitmap,0,0,c.width,c.height);bitmap.close();setImage(c.toDataURL('image/jpeg',.86));setError('');}catch{setError('Use a supported image file.');}}
 const interiorStale=!!streams.interior.state.model&&streams.interior.state.model.houseModelId!==streams.house.state.model?.id;
 const layers:Layer[]=domains.flatMap(d=>{const m=streams[d].state.model;if(!m||(!combined&&d!==domain)||(d==='interior'&&interiorStale))return [];return [{domain:d,url:endpoint(d)+'/model?id='+m.id}];});
 const obj=draft?.objects.find(o=>o.id===selected);
 return <div className="eng"><div className="eng-crumb"><Link href="/projects">‹ Your projects</Link><span>/</span>{title}<span className="eng-spacer"/><button onClick={()=>setCatalogOpen(true)}>Component library</button><button disabled={!ready||!!busy||readOnly} onClick={()=>setDeleteMenu(v=>!v)} aria-expanded={deleteMenu}>Manage data</button></div>
 <header className="eng-header"><div><p className="eng-kicker">Engine studio</p><h1>{title}</h1></div><nav aria-label="Design engines">{domains.map(d=><button key={d} disabled={!!busy||!ready} aria-pressed={domain===d} onClick={()=>switchTo(d)}>{names[d]} {streams[d].state.model?'✓':''}</button>)}</nav></header>
 <div className="eng-stages">{(['input','concept','model'] as const).map((s,i)=><button key={s} aria-pressed={s===stage} disabled={!ready||!!busy} onClick={()=>setStage(s)}>{['Your input','Imagined design','3D workspace'][i]}</button>)}</div>
 {deleteMenu&&<div className="eng-manage" role="group" aria-label="Manage saved data">
 <h3>{names[domain]} data</h3>{deleteScopes.map(scope=><button key={scope} disabled={!!busy||readOnly} onClick={()=>askDelete(scope)}>{scopeLabels[scope]}</button>)}
 <button disabled={!!busy} onClick={()=>void retryCleanup()}>Retry file cleanup</button>{canDeleteProject&&<button className="eng-danger" onClick={()=>askDelete('project')}>Delete entire project</button>}
 </div>}
 {busy&&<div role="status" className="eng-status">{busy}</div>}{error&&<div role="alert" className="eng-error">{error} <button disabled={!!busy} onClick={load}>Reload</button></div>}{notice&&<div role="status" className="eng-status">{notice}</div>}
 {!ready?<div className="eng-empty">Waiting for project data.</div>:<div className="eng-grid"><main>
 {stage==='input'&&<><h2>{questions[domain]}</h2><div className="eng-tools">{(['sketch','upload','camera','text'] as const).map(k=><button key={k} disabled={readOnly||!!busy} aria-pressed={kind===k} onClick={()=>{if(kind!==k){setKind(k);setImage(null);}}}>{({sketch:'Sketch it',upload:'Upload picture',camera:'Snap a picture',text:'Describe'})[k]}</button>)}</div>
 {kind==='sketch'?<SketchCanvas key={domain+':'+kind+':'+canvasReset} initial={image} onChange={setImage}/>:kind==='text'?<div className="eng-empty">Describe your {names[domain].toLowerCase()} in the sidebar.</div>:<div className="eng-upload">{image?<img src={image} alt="Design input"/>:<p>{kind==='camera'?'Take a photo or choose an existing image.':'Choose an inspiration or existing room photo.'}</p>}<input key={kind} type="file" accept="image/png,image/jpeg,image/webp" capture={kind==='camera'?'environment':undefined} ref={fileInput} onChange={e=>void file(e.target.files?.[0])} disabled={readOnly||!!busy}/></div>}
 </>}
 {stage==='concept'&&<><h2>Your imagined {names[domain].toLowerCase()}</h2>{(state.concept||state.interpretation)&&<button className="eng-danger" disabled={readOnly||!!busy} onClick={()=>askDelete('inspiration')}>Delete inspiration</button>}{state.concept?<img className="eng-concept" src={state.concept} alt="Generated design inspiration"/>:state.input?.image?<><img className="eng-concept" src={state.input.image} alt="Original input"/><p>Original input · no generated concept yet</p></>:<div className="eng-empty">No inspiration image yet.</div>}{state.interpretation&&<div className="eng-reading"><h3>Design interpretation</h3><p>{state.interpretation}</p></div>}<button onClick={()=>setStage('input')}>← Refine input</button></>}
 {stage==='model'&&<><div className="eng-between"><h2>3D workspace</h2><label><input type="checkbox" checked={combined} onChange={e=>setCombined(e.target.checked)}/> All model layers</label></div>{layers.length?<ModelViewer key={domain} initialCutaway={domain==='interior'} layers={layers} onPick={(d,id)=>{if(d===domain)setSelected(id);else setNotice('Switch to '+names[d]+' to edit '+id+'.');}}/>:<div className="eng-empty"><p>No model yet.</p><button onClick={chooseReference}>Load reference specification</button></div>}
 {interiorStale&&<p className="eng-error">Interior excluded from combined scene because the house model changed. Review and rebuild it.</p>}{state.model&&<div className="eng-tools"><span>{state.model.origin==='reference'?'Reference fixture':'Manual specification'} · {state.model.spec.objects.length} objects</span><a href={endpoint(domain)+'/model?id='+state.model.id} download={domain+'.glb'}>Download GLB</a><button className="eng-danger" disabled={readOnly||!!busy} onClick={()=>askDelete('model')}>Delete model</button></div>}
 <details className="eng-spec"><summary>Design specification (JSON)</summary><textarea aria-label="Design specification JSON" value={jsonText} onChange={e=>setJsonText(e.target.value)} rows={12}/><button disabled={readOnly||!!busy} onClick={applyJSON}>Apply specification</button></details></>}
 </main><aside>
 <div className="eng-luna"><LunaSymbol size={42}/><h3>Luna</h3></div>
 {stage==='input'&&<><p>Tell Luna what you would like to create or preserve.</p><label>Design notes<textarea value={words} onChange={e=>setWords(e.target.value)} maxLength={2000} rows={5} placeholder="Natural timber, generous windows, a quiet garden…"/></label><label>Style<input value={style} onChange={e=>setStyle(e.target.value)} maxLength={100}/></label><button className="eng-primary" disabled={readOnly||!!busy||(!words.trim()&&!image)} onClick={()=>void imagine(true)}>Imagine it</button><button disabled={readOnly||!!busy||(!words.trim()&&!image)} onClick={()=>void imagine(false)}>Interpret without image</button><button disabled={readOnly||!!busy||(!words.trim()&&!image)} onClick={async()=>{if(await save())setNotice('Input saved.');}}>Save input</button><div className="eng-style"><img src={shots[domain]} alt={names[domain]+' style reference'}/><small>Style reference</small></div></>}
 {stage==='concept'&&<><p>Original input and interpretation are saved independently. Automatic interpretation-to-geometry mapping is the next engine milestone.</p><button disabled={!!busy} onClick={chooseReference}>Load reference model specification</button><button onClick={()=>setStage('model')}>Open 3D workspace</button></>}
 {stage==='model'&&<><h3>{obj?.label??'Model components'}</h3>{domain==='interior'&&!streams.house.state.model&&<p>Build the house first. Interior data is kept separately.</p>}{obj?<><p>{obj.kind} · {obj.id}</p>{(['position','size'] as const).map(k=><fieldset key={k}><legend>{k==='position'?'Position (m)':'Dimensions (m)'}</legend>{obj[k].map((v,i)=><label key={i}>{['X','Y','Z'][i]}<input type="number" step=".05" value={v} onChange={e=>{const n=[...obj[k]] as [number,number,number];n[i]=+e.target.value;edit({[k]:n});}}/></label>)}</fieldset>)}<label>Material<select value={obj.materialId} onChange={e=>edit({materialId:e.target.value})}>{catalog.find(c=>c.id===obj.componentId)?.materials.map(m=><option key={m} value={m}>{materials.find(v=>v.id===m)?.label??m}</option>)}</select></label>{compatible(obj).length>0&&<label>Replace component<select value={obj.componentId} onChange={e=>{const c=catalog.find(x=>x.id===e.target.value)!;edit({componentId:c.id,label:c.label,materialId:c.materials[0]});}}><option value={obj.componentId}>{obj.label}</option>{compatible(obj).map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label>}<button disabled={readOnly||!!busy} onClick={remove}>{state.model?'Delete object and rebuild':'Remove object from draft'}</button><button onClick={()=>setSelected('')}>Back to components</button></>:<div className="eng-objects">{draft?.objects.map(o=><button key={o.id} onClick={()=>setSelected(o.id)}>{o.label}<small>{o.id}</small></button>)}</div>}
 <button className="eng-primary" disabled={readOnly||!!busy||!draft||(domain==='interior'&&!streams.house.state.model)} onClick={()=>draft&&void build(draft,'manual')}>Build / rebuild in Blender</button><button disabled={readOnly||!!busy} onClick={chooseReference}>Load reference specification</button><button disabled={readOnly||!!busy||(domain==='interior'&&!streams.house.state.model)} onClick={()=>void build(referenceSpec(domain),'reference')}>Build reference fixture</button><p className="eng-small">Reference components are development fixtures, not final photoreal assets. Model edits take effect on rebuild.</p></>}
 </aside></div>}
 {confirmDelete&&<div className="eng-modal" role="dialog" aria-modal="true" aria-label="Confirm permanent deletion"><div className="eng-confirm"><h2>{confirmDelete==='project'?'Delete '+title+'?':scopeLabels[confirmDelete]+'?'}</h2><p>{confirmDelete==='project'?'Permanently deletes the entire project and all three engine streams, including project revisions and model files. Your account, other projects and Spaces knowledge base are preserved.':deletionDescription(domain,confirmDelete)}</p><p><strong>This is permanent. There is no undo.</strong></p><div className="eng-tools"><button autoFocus onClick={()=>setConfirmDelete(null)}>Cancel</button><button className="eng-danger" disabled={!!busy} onClick={()=>void doDelete()}>Delete permanently</button></div></div></div>}
 {catalogOpen&&<div className="eng-modal" role="dialog" aria-modal="true" aria-label="Component library"><div><div className="eng-between"><h2>Component library</h2><button onClick={()=>setCatalogOpen(false)}>Close</button></div><p>Asset families, provenance, permitted materials and review status. Only curated entries are allowed in the builder.</p>{domains.map(d=><section key={d}><h3>{names[d]}</h3><div className="eng-catalog">{catalog.filter(c=>c.domain===d).map(c=><article key={c.id}><h4>{c.label}</h4><small>{c.geometry} · {c.review} · v{c.version}</small><p>{c.id}</p><p>{c.source} · {c.license}</p><p>{c.defaultSize.join(' × ')} m · {c.anchor} anchor</p></article>)}</div></section>)}</div></div>}
 </div>;
}
