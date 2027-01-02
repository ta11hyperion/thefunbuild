'use client';
import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import type {Domain} from '@/lib/engine-studio/contracts';
export type Layer={domain:Domain;url:string};
export function ModelViewer({layers,onPick,initialCutaway=false}:{layers:Layer[];initialCutaway?:boolean;onPick:(domain:Domain,id:string)=>void}){
 const compass=useRef<HTMLSpanElement>(null);const host=useRef<HTMLDivElement>(null),pick=useRef(onPick);
 const controller=useRef<{fit:()=>void;top:()=>void;s:THREE.DirectionalLight;zoom:(n:number)=>void;visible:(floor:string,cutaway:boolean)=>void}|null>(null);
 const [error,setError]=useState(''),[loading,setLoading]=useState(true),[sun,setSun]=useState(14),[floor,setFloor]=useState('all'),[cutaway,setCutaway]=useState(initialCutaway);
 const key=JSON.stringify(layers);const filters=useRef({floor,cutaway});
 useEffect(()=>{pick.current=onPick;},[onPick]);
 useEffect(()=>{filters.current={floor,cutaway};},[floor,cutaway]);
 useEffect(()=>{
 // Initialize after the browser has committed the canvas container's layout.
 // A pending frame is cancelled if the model changes or the viewer unmounts.
 let dispose:(()=>void)|undefined;
 const frame=requestAnimationFrame(()=>{
 const el=host.current;if(!el)return;
 let disposed=false;let renderer:THREE.WebGLRenderer;
 try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});}catch{setError('3D graphics are unavailable in this browser. You can still download the GLB.');setLoading(false);return;}
 setError('');setLoading(true);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.domElement.setAttribute('aria-label','Interactive model');el.appendChild(renderer.domElement);
 const scene=new THREE.Scene();scene.background=new THREE.Color('#e9e6df');
 const camera=new THREE.PerspectiveCamera(42,1,.05,2000);camera.position.set(18,13,19);
 const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,1,0);controls.enableDamping=false;controls.update();
 const hemi=new THREE.HemisphereLight(0xf6f5ef,0x9f947e,2.0);scene.add(hemi);
 const directional=new THREE.DirectionalLight(0xffe8c5,2.8);directional.position.set(7,11,5);scene.add(directional);
 const group=new THREE.Group();scene.add(group);
 const grid=new THREE.GridHelper(40,40,0xbbb8ae,0xd4d0c8);grid.position.y=-.45;scene.add(grid);
 const draw=()=>{if(disposed)return;renderer.render(scene,camera);if(compass.current){const a=controls.target.clone().project(camera),b=controls.target.clone().add(new THREE.Vector3(0,0,-1)).project(camera);compass.current.style.transform='rotate('+Math.atan2(b.x-a.x,(b.y-a.y)*camera.aspect)*180/Math.PI+'deg)';}};controls.addEventListener('change',draw);
 const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();draw();};
 const ro=new ResizeObserver(resize);ro.observe(el);resize();
 const fit=()=>{const box=new THREE.Box3().setFromObject(group);if(box.isEmpty())return;const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()),d=Math.max(size.x,size.y,size.z)*1.7;controls.target.copy(center);camera.position.copy(center).add(new THREE.Vector3(d*.65,d*.48,d*.72));camera.near=Math.max(.02,d/1000);camera.far=Math.max(200,d*12);camera.updateProjectionMatrix();controls.update();draw();};
 const clear=(node:THREE.Object3D)=>{node.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){for(const v of Object.values(m))if(v instanceof THREE.Texture)v.dispose();m.dispose();}}});};
 const visibility=(f:string,cut:boolean)=>{group.traverse(n=>{if(n.userData.tfb_floor!==undefined){const hide= cut&&n.userData.tfb_domain==='house'&&(n.userData.tfb_kind==='roof'||['front','right'].includes(n.userData.tfb_id)||['front','right'].includes(n.userData.tfb_host));n.visible=!hide&&(f==='all'||String(n.userData.tfb_floor)===f);}});draw();};
 controller.current={fit,top:()=>{const d=camera.position.distanceTo(controls.target);camera.position.copy(controls.target).add(new THREE.Vector3(0,d,.001));controls.update();draw();},s:directional,zoom:n=>{camera.position.sub(controls.target).multiplyScalar(n).add(controls.target);controls.update();draw();},visible:visibility};
 const parsed=JSON.parse(key) as Layer[];
 Promise.allSettled(parsed.map(async layer=>{const result=await new GLTFLoader().loadAsync(layer.url);if(disposed){clear(result.scene);return;}result.scene.userData.domain=layer.domain;group.add(result.scene);})).then(results=>{if(disposed)return;setLoading(false);if(results.some(r=>r.status==='rejected'))setError('One or more GLB layers could not be loaded.');visibility(filters.current.floor,filters.current.cutaway);fit();});
 const ray=new THREE.Raycaster();let start=[0,0];const down=(e:PointerEvent)=>{start=[e.clientX,e.clientY];};const up=(e:PointerEvent)=>{if(Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;const r=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);for(const hit of ray.intersectObjects(group.children,true)){let n:THREE.Object3D|null=hit.object,id:string|undefined,domain:Domain|undefined,visible=true;while(n){if(!n.visible)visible=false;if(n.userData.tfb_id)id=n.userData.tfb_id;if(n.userData.domain)domain=n.userData.domain;n=n.parent;}if(id&&domain&&visible){pick.current(domain,id);return;}}};
 renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointerup',up);
 dispose=()=>{disposed=true;controller.current=null;ro.disconnect();controls.dispose();clear(group);grid.geometry.dispose();(grid.material as THREE.Material).dispose();renderer.dispose();renderer.domElement.remove();};
 });
 return()=>{cancelAnimationFrame(frame);dispose?.();};
 },[key]);
 const changeSun=(value:number)=>{setSun(value);const c=controller.current;if(!c)return;const a=(value-6)/12*Math.PI;c.s.position.set(Math.cos(a)*12,Math.max(.2,Math.sin(a)*12),5);c.zoom(1);};
 return <div className="eng-viewer"><div className="eng-view-tools"><span className="eng-compass" title="North is the negative Z axis">N <span ref={compass} style={{display:'inline-block'}}>↑</span></span><button onClick={()=>controller.current?.fit()}>Fit</button><button onClick={()=>controller.current?.top()}>Top</button><button aria-label="Zoom in" onClick={()=>controller.current?.zoom(.85)}>+</button><button aria-label="Zoom out" onClick={()=>controller.current?.zoom(1.18)}>−</button><label>Floor <select value={floor} onChange={e=>{setFloor(e.target.value);controller.current?.visible(e.target.value,cutaway);}}><option value="all">All</option><option value="0">Ground</option><option value="1">Upper</option></select></label><label><input type="checkbox" checked={cutaway} onChange={e=>{setCutaway(e.target.checked);controller.current?.visible(floor,e.target.checked);}}/> Cutaway</label><label title="Illustrative lighting angle, not site-specific solar analysis">Light <input type="range" min="6" max="18" value={sun} onChange={e=>changeSun(+e.target.value)}/></label></div><div ref={host} className="eng-gl"/>{loading&&<p className="eng-gl-note">Loading model…</p>}{error&&<p role="alert" className="eng-gl-note">{error}</p>}</div>;
}
