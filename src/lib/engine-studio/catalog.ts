import type { Domain, Kind, DesignSpec, ModelObject } from './contracts';

export type Component = {id:string; label:string; domain:Domain; kind:Kind; geometry:'parametric'|'assembly'|'mesh'; defaultSize:[number,number,number]; materials:string[]; source:string; license:string; review:'fixture'|'approved'|'candidate'; version:number; anchor:'center'; meshFile?:string; sourceUrl?:string; licenseUrl?:string; triangleBudget?:number};
// Fixtures are intentionally not production-approved. Add licensed, tested assets as separate entries.
export const materials = [
 {id:'cedar',label:'Warm cedar',color:'#92613e'}, {id:'plaster',label:'White plaster',color:'#e5dfd1'},
 {id:'graphite',label:'Graphite aluminum',color:'#343d38'}, {id:'oak',label:'Natural oak',color:'#bf9c70'},
 {id:'stone',label:'Natural stone',color:'#a49b8b'}, {id:'grass',label:'Woodland ground',color:'#7e925c'},
 {id:'water',label:'Pond water',color:'#537d7a'}, {id:'leaf',label:'Green foliage',color:'#557346'}
] as const;
const part=(id:string,label:string,domain:Domain,kind:Kind,geometry:Component['geometry'],defaultSize:Component['defaultSize'],materials:string[]):Component=>({id,label,domain,kind,geometry,defaultSize,materials,source:'TFB original reference generator',license:'TFB project asset',review:'fixture',version:1,anchor:'center'});
export const catalog:Component[]=[
 part('house.slab','Foundation slab','house','floor','parametric',[10,7,.24],['stone']),
 part('house.wall','Cedar wall assembly','house','wall','assembly',[10,.22,3.2],['cedar','plaster']),
 part('house.window.picture','Fixed picture window','house','window','assembly',[2.8,.22,2.1],['graphite']),
 part('house.window.mullion','Three-panel window','house','window','assembly',[2.8,.22,2.1],['graphite']),
 part('house.door.glazed','Glazed entry door','house','door','assembly',[1.1,.22,2.5],['graphite']),
 part('house.roof.shed','Shed roof assembly','house','roof','assembly',[11,8,.34],['graphite']),
 part('land.terrain','Terrain base','landscape','terrain','parametric',[22,20,.3],['grass']),
 part('land.pond','Organic pond','landscape','pond','assembly',[4,3,.2],['water']),
 part('land.tree','Reference tree','landscape','tree','assembly',[2.5,2.5,4.5],['leaf']),
 part('land.path','Stone pathway','landscape','path','assembly',[1.4,4,.07],['stone']),
 part('interior.floor','Oak floor','interior','floor','parametric',[9.5,6.5,.04],['oak']),
 part('interior.partition','Plaster partition','interior','partition','parametric',[3,.15,2.8],['plaster']),
];
export const compatible = (object:ModelObject)=>catalog.filter(c=>c.domain===catalog.find(x=>x.id===object.componentId)?.domain && c.kind===object.kind && c.id!==object.componentId&&c.review!=='candidate');
export function validateCatalog(spec:DesignSpec):string|null{
 for(const o of spec.objects){
  const c=catalog.find(c=>c.id===o.componentId);
  if(!c||c.review==='candidate'||c.domain!==spec.domain||c.kind!==o.kind||!c.materials.includes(o.materialId))return 'Invalid component/material: '+o.id;
  if(o.kind==='mesh'&&(!c.meshFile||c.review!=='approved'))return 'Approved mesh asset not configured: '+o.id;
  if(o.kind==='mesh'&&o.size.some((v,i)=>Math.abs(v-c.defaultSize[i])>.005))return 'Furniture keeps its catalog dimensions; replace rather than stretch: '+o.id;
  if((o.kind==='window'||o.kind==='door')&&(!o.hostId||!spec.objects.some(w=>w.id===o.hostId&&w.kind==='wall')))return 'Opening must belong to a wall: '+o.id;
 }
 return null;
}
export function referenceSpec(domain:Domain):DesignSpec{
 const o=(id:string,componentId:string,position:ModelObject['position'],size?:ModelObject['size'],hostId?:string,rotation=0):ModelObject=>{
  const c=catalog.find(x=>x.id===componentId)!;
  return {id,label:c.label,kind:c.kind,componentId,materialId:c.materials[0],position,size:size??c.defaultSize,rotation,floor:0,...(hostId?{hostId}:{})};
 };
 const objects=domain==='house'?[
  o('slab','house.slab',[0,0,.02]),o('front','house.wall',[0,-3.39,1.74]),
  o('rear','house.wall',[0,3.39,1.74]),o('left','house.wall',[-4.89,0,1.74],[6.6,.22,3.2],undefined,90),
  o('right','house.wall',[4.89,0,1.74],[6.6,.22,3.2],undefined,90),
  o('picture-west','house.window.picture',[-2.9,-3.39,1.66],undefined,'front'),
  o('picture-east','house.window.mullion',[2.9,-3.39,1.66],undefined,'front'),
  o('entry','house.door.glazed',[0,-3.39,1.39],undefined,'front'),
  o('roof','house.roof.shed',[0,0,3.64]),
 ]:domain==='landscape'?[
  o('terrain','land.terrain',[0,0,-.26]),o('pond','land.pond',[-4,-6,-.09]),
  o('path','land.path',[.8,-6.5,-.08]),o('tree-a','land.tree',[-7,-3,2.1]),
  o('tree-b','land.tree',[7,3,2.1],[3,3,5.5]),o('tree-c','land.tree',[6,-6,1.8],[2,2,3.8])
 ]:[o('interior-floor','interior.floor',[0,0,.164]),o('partition','interior.partition',[1.8,1.7,1.56],[3.2,.15,2.8],undefined,90)];
 if(domain==='house')for(const item of objects)if(item.kind==='wall')item.exteriorSide=['front','right'].includes(item.id)?'negative':'positive';
 return {version:1,units:'m',axes:'x-east,y-north,z-up',domain,objects};
}
