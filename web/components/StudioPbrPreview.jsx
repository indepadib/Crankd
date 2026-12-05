'use client';
import {useEffect,useRef,useState} from 'react';
import {Box3,Vector3,Scene,Color,PerspectiveCamera,WebGLRenderer,PMREMGenerator,ACESFilmicToneMapping,SRGBColorSpace,AmbientLight,DirectionalLight,PlaneGeometry,Mesh,MeshStandardMaterial} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {embeddedStudioBuffers} from '@/lib/studio-embedded-buffers.mjs';
import {createNativeAssembly} from '@/lib/studio-native-assembly.mjs';
import {inspectStudioHierarchy} from '@/lib/studio-asset-inventory.mjs';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const BENCHMARK='https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/e124e8d8d7330a5372bc2b4d00d39a4a9d7997ea/Models/CarConcept/glTF-Binary/CarConcept.glb';
const BMW='/studio-pilot/bmw-m4.web.glb';
const BMW_HASH='1a072ff0aee180b1c13d60c0ae47c93e7c151240c532b60101449a651531b3e1';
const LIMIT=20*1024*1024;
const ALLOWED=new Set(['KHR_materials_clearcoat','KHR_materials_emissive_strength','KHR_materials_iridescence','KHR_materials_transmission','KHR_materials_variants','KHR_texture_transform','KHR_materials_ior','KHR_materials_specular','EXT_meshopt_compression','EXT_texture_webp','KHR_mesh_quantization']);
const BMW_MATERIALS={paint:['Meshesbody151Mtl'],rims:['Meshesm8rim1Mtl','Meshesm8rim0011Mtl'],calipers:['Caliper1Mtl']};
const LABELS={paint:'Carrosserie',rims:'Jantes',calipers:'Étriers'};
const COLORS=[['Rouge candy','#b41c30'],['Graphite','#31373f'],['Blanc nacré','#dce3e9'],['Bleu nuit','#1b3e79'],['Vert profond','#244b3c']];
function validate(bytes){
 const d=new DataView(bytes);
 if(bytes.byteLength<28||bytes.byteLength>LIMIT||d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==bytes.byteLength)throw Error('Fichier GLB invalide');
 const length=d.getUint32(12,true);if(!length||length%4||length>2*1024*1024||20+length+8>bytes.byteLength||d.getUint32(16,true)!==0x4e4f534a)throw Error('Structure GLB invalide');
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,length)));
 if(doc.asset?.version!=='2.0'||!embeddedStudioBuffers(doc)||doc.extensionsUsed?.some(e=>!ALLOWED.has(e))||doc.extensionsRequired?.some(e=>!ALLOWED.has(e)))throw Error('Actif non autonome ou extension non prise en charge');
 if((doc.nodes?.length??0)>600||(doc.meshes?.length??0)>250||(doc.images?.length??0)>40||doc.accessors?.some(a=>!Number.isSafeInteger(a.count)||a.count<0||a.count>600000))throw Error('Actif trop complexe pour cette prévisualisation');
 return doc;
}
async function fetchBenchmark(signal,url=BENCHMARK){
 const r=await fetch(url,{signal,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});if(!r.ok||!r.body)throw Error('Source de référence indisponible');
 const reader=r.body.getReader(),chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>LIMIT){await reader.cancel();throw Error('Modèle trop volumineux');}chunks.push(value);}}finally{reader.releaseLock();}
 const out=new Uint8Array(size);let offset=0;for(const chunk of chunks){out.set(chunk,offset);offset+=chunk.length;}return out.buffer;
}
function disposeObject(root){const materials=new Set(),textures=new Set(),geometries=new Set();root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});for(const g of geometries)g.dispose();for(const t of textures)t.dispose();for(const m of materials)m.dispose();}
export function StudioPbrPreview({vehicleName=''}){
 const mount=useRef(null),engine=useRef(null);
 const [source,setSource]=useState(null),[status,setStatus]=useState('idle'),[error,setError]=useState(''),[paint,setPaint]=useState({}),[groups,setGroups]=useState([]),[group,setGroup]=useState('paint');
 const [before,setBefore]=useState(false),[notice,setNotice]=useState(''),[inspection,setInspection]=useState(false);
 const request=useRef(0);
 const [inventory,setInventory]=useState(null);
 const [bmwAvailable,setBmwAvailable]=useState(null);
 useEffect(()=>{let active=true;const controller=new AbortController();void fetch('/studio-pilot/manifest.json',{signal:controller.signal,cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Manifest unavailable');return r.json();}).then(m=>{if(active)setBmwAvailable(m.available===true&&m.sha256===BMW_HASH);}).catch(()=>{if(active)setBmwAvailable(false);});return()=>{active=false;controller.abort();};},[]);
 useEffect(()=>{
  if(!source||!mount.current)return;
  const token=++request.current,controller=new AbortController(),host=mount.current;
  let renderer,scene,controls,env,room,floor,model,observer,camera,assembly,disposed=false,draw=()=>{};
  setStatus('loading');setError('');setPaint({});setGroups([]);setGroup('paint');setBefore(false);setNotice('');setInspection(false);setInventory(null);
  const fail=msg=>{if(!disposed&&request.current===token){setError(msg);setStatus('error');}};
  const lost=e=>{e.preventDefault();fail('Contexte graphique perdu. Relance le modèle.');};
  void(async()=>{
   try{
    const bytes=source.file?await source.file.arrayBuffer():await fetchBenchmark(controller.signal,source.bmw?BMW:BENCHMARK);
    if(disposed)return;
    if(source.bmw){const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(digest!==BMW_HASH)throw Error('Intégrité du fichier BMW incorrecte');}
    const document=validate(bytes);const report=inspectStudioHierarchy(document);
    renderer=new WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));renderer.outputColorSpace=SRGBColorSpace;renderer.toneMapping=ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
    renderer.domElement.setAttribute('aria-label','Vue 3D interactive du modèle de référence');renderer.domElement.style.display='block';renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';host.replaceChildren(renderer.domElement);renderer.domElement.addEventListener('webglcontextlost',lost);
    scene=new Scene();scene.background=new Color('#202329');camera=new PerspectiveCamera(38,1,.05,100);
    const pmrem=new PMREMGenerator(renderer);room=new RoomEnvironment();env=pmrem.fromScene(room,.04);scene.environment=env.texture;pmrem.dispose();room.dispose();room=null;
    const key=new DirectionalLight('#fff3e8',2.4);key.position.set(4,7,5);scene.add(key);const fill=new DirectionalLight('#d5e5ff',1.6);fill.position.set(-4,3,-5);scene.add(fill,new AmbientLight('#ffffff',.45));
    const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes,'');if(disposed){disposeObject(gltf.scene);return;}
    model=gltf.scene;scene.add(model);assembly=createNativeAssembly(model);
    const box=new Box3().setFromObject(model),size=box.getSize(new Vector3()),center=box.getCenter(new Vector3()),span=Math.max(size.x,size.y,size.z);
    if(!Number.isFinite(span)||span<=0)throw Error('Géométrie vide');
    model.scale.setScalar(4.5/span);model.position.set(-center.x*4.5/span,-box.min.y*4.5/span,-center.z*4.5/span);
    floor=new Mesh(new PlaneGeometry(50,50),new MeshStandardMaterial({color:'#292b30',roughness:.86,metalness:.05}));floor.rotation.x=-Math.PI/2;floor.position.y=-.02;scene.add(floor);
    camera.position.set(5.7,2.7,6.2);controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.7,0);controls.enableDamping=false;controls.enablePan=false;controls.minDistance=3;controls.maxDistance=11;controls.maxPolarAngle=Math.PI*.49;controls.update();
    draw=()=>{if(!disposed&&!renderer.getContext().isContextLost())renderer.render(scene,camera);};
    function resize(){if(disposed)return;const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw();}
    controls.addEventListener('change',draw);observer=new ResizeObserver(resize);observer.observe(host);resize();
    const targets={paint:new Set(),rims:new Set(),calipers:new Set()},original=new Map(),meshVisibility=new Map();
    model.traverse(o=>{if(o.isMesh)meshVisibility.set(o,o.visible);});
    model.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){
     if(!m.isMeshStandardMaterial)continue;
     for(const k of Object.keys(targets)){
      const match=source.bmw?BMW_MATERIALS[k].includes(m.name):k==='paint'&&/^paint[ _-]*[12](?:\b|_)/i.test(m.name||'');
      if(match){targets[k].add(m);original.set(m,m.color.clone());}
     }
    }});
    const available=Object.keys(targets).filter(k=>targets[k].size>0);
    engine.current={assembly,inspect(k){for(const [mesh,visible] of meshVisibility){const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];mesh.visible=visible&&(!k||mats.some(m=>targets[k]?.has(m)));}draw();},apply(recipe,showOriginal=false){for(const [m,c] of original)m.color.copy(c);if(!showOriginal)for(const [k,hex] of Object.entries(recipe)){if(typeof hex==='string'&&/^#[0-9a-f]{6}$/i.test(hex))for(const m of targets[k]??[])m.color.set(hex);}draw();},snapshot(){draw();return new Promise((resolve,reject)=>renderer.domElement.toBlob(blob=>blob?resolve(blob):reject(Error('Image indisponible')),'image/png'));},view(name){const views={front:[0,1.8,7.5],side:[7.5,1.8,0],rear:[0,1.8,-7.5],quarter:[5.7,2.7,6.2],cabin:[2.6,3.4,2.9]};camera.position.set(...views[name]);controls.update();draw();}};
    setInventory(report);setGroups(available);setGroup(available[0]??'paint');setStatus('ready');
   }catch(e){if(!disposed&&!controller.signal.aborted)fail(e instanceof Error?e.message:'Rendu indisponible');}
  })();
  return()=>{disposed=true;controller.abort();engine.current=null;observer?.disconnect();controls?.dispose();assembly?.dispose();if(model)disposeObject(model);if(floor){floor.geometry.dispose();floor.material.dispose();}env?.dispose();room?.dispose();renderer?.domElement.removeEventListener('webglcontextlost',lost);renderer?.dispose();host.replaceChildren();};
 },[source]);
 function applyColors(next){engine.current?.apply(next,false);setPaint(next);setBefore(false);setNotice('');}
 function compare(){engine.current?.inspect(null);setInspection(false);const next=!before;engine.current?.apply(paint,next);setBefore(next);setNotice('');}
 async function exportPreview(){
  const active=engine.current;if(!active||status!=='ready'||!source?.bmw||inspection)return;
  try{
   const raw=await active.snapshot();if(engine.current!==active)return;
   const bitmap=await createImageBitmap(raw);let blob;try{const canvas=document.createElement('canvas');canvas.width=bitmap.width;const strip=Math.max(64,Math.ceil(bitmap.width/14));canvas.height=bitmap.height+strip;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Export indisponible');ctx.drawImage(bitmap,0,0);ctx.fillStyle='#17191d';ctx.fillRect(0,bitmap.height,canvas.width,strip);ctx.fillStyle='#fff';ctx.font=Math.max(11,Math.floor(canvas.width/65))+'px sans-serif';ctx.fillText('VROOQ · BMW M4 · Démonstration non affiliée',10,bitmap.height+strip*.28);ctx.fillText('SRT Performance / CC BY 4.0 · dérivé lukaizj/car-mod-saas',10,bitmap.height+strip*.53);ctx.fillText('creativecommons.org/licenses/by/4.0/ · modèle recoloré',10,bitmap.height+strip*.78);blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Export indisponible')),'image/png'));}finally{bitmap.close();}if(engine.current!==active)return;
   const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='vrooq-bmw-m4-'+(before?'original':'custom')+'.png';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),30000);setNotice('Aperçu exporté sur cet appareil. Les crédits du modèle sont inclus dans l’image.');
  }catch{if(engine.current===active)setNotice('Export indisponible sur cet appareil.');}
 }
 function exportInventory(){
  if(!inventory||status!=='ready')return;
  const payload={...inventory,asset:source?.bmw?{id:'bmw-m4-pilot',sha256:BMW_HASH}:source?.benchmark?{id:'khronos-concept'}:{id:'local-unverified'}};
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='vrooq-asset-inventory.json';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 function loadFile(e){const file=e.target.files?.[0];e.target.value='';if(!file)return;if(!file.name.toLowerCase().endsWith('.glb')||file.size>LIMIT){setError('Choisis un GLB de 20 Mo maximum.');return;}setSource({file});}
 return <section className="overflow-hidden rounded-3xl border border-white/10 bg-[#15171b]">
  <header className="flex flex-wrap items-start justify-between gap-4 p-5 sm:p-7"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-orange-400">2 · Personnaliser</p><h2 className="mt-2 text-2xl font-black text-white sm:text-3xl">{source?.bmw?'BMW M4 Competition · Démo':source?.file?'Modèle local · Inspection':source?.benchmark?'Concept Khronos · Démo':'Explore le Studio 3D'}</h2><p className="mt-2 max-w-xl text-sm text-zinc-400">{vehicleName?'Ton véhicule : '+vehicleName+'. Aucun modèle exact validé dans ce pilote. Les démonstrations sont indépendantes de ton garage.':'Choisis une démonstration pour essayer les couleurs en 3D. Aucun véhicule de démonstration ne remplace ta voiture.'}</p></div><span className="rounded-full border border-white/15 px-3 py-2 text-xs text-zinc-300">Préversion · QA</span></header>
  <div className="relative aspect-[16/10] min-h-[240px] overflow-hidden bg-[#202329]"><div ref={mount} className="absolute inset-0"/>{status!=='ready'&&<div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#202329] p-5 text-center"><p className="text-lg font-bold text-white">{status==='loading'?'Chargement des matériaux et de la géométrie…':status==='error'?'Le rendu n’a pas pu être chargé':'Découvre le rendu de référence'}</p><p className="max-w-sm text-sm text-zinc-400">{error||'Le modèle de référence est chargé uniquement à ta demande. Aucun téléchargement permanent.'}</p>{status!=='loading'&&<div className="flex flex-wrap justify-center gap-2"><button type="button" disabled={bmwAvailable!==true} onClick={()=>setSource({bmw:true})} className="min-h-12 rounded-xl bg-orange-500 px-5 font-bold text-black disabled:opacity-40">{bmwAvailable===null?'Vérification du modèle BMW…':bmwAvailable?'Charger la BMW M4':'BMW indisponible dans cette version'}</button><button type="button" onClick={()=>setSource({benchmark:true})} className="min-h-12 rounded-xl border border-white/20 px-5 font-bold text-white">Référence Khronos</button></div>}</div>}</div>
  <div className="space-y-5 p-5 sm:p-7">
   {status==='ready'&&<><div className="flex flex-wrap gap-2">{[['Vue 3/4','quarter'],['Avant','front'],['Profil','side'],['Arrière','rear'],['Vue rapprochée','cabin']].map(([label,id])=><button key={id} type="button" onClick={()=>engine.current?.view(id)} className="min-h-11 rounded-xl border border-white/15 px-4 text-xs font-bold text-white">{label}</button>)}</div>{groups.length>0&&<div className="space-y-3"><div className="flex flex-wrap gap-2">{groups.map(k=><button key={k} type="button" aria-pressed={group===k} onClick={()=>{setGroup(k);if(inspection)engine.current?.inspect(k);}} className={'min-h-11 rounded-xl border px-4 text-sm font-bold '+(group===k?'border-orange-400 bg-orange-500/10 text-orange-200':'border-white/15 text-zinc-300')}>{LABELS[k]}</button>)}</div><div className="flex flex-wrap items-center gap-3">{COLORS.map(([label,hex])=><button key={hex} type="button" aria-label={LABELS[group]+' · '+label} title={label} aria-pressed={!before&&paint[group]===hex} onClick={()=>applyColors({...paint,[group]:hex})} className={'h-12 w-12 rounded-full border-2 '+(!before&&paint[group]===hex?'border-orange-400':'border-white/20')} style={{backgroundColor:hex}}/>)}<button type="button" onClick={()=>applyColors({})} className="min-h-11 text-xs font-bold text-zinc-300">Réinitialiser</button></div><div className="flex flex-wrap items-center gap-3"><button type="button" aria-pressed={inspection} onClick={()=>{const next=!inspection;engine.current?.inspect(next?group:null);setInspection(next);}} className="min-h-11 rounded-xl border border-white/15 px-4 text-xs font-bold text-white">{inspection?'Voir toute la voiture':'Isoler les composants'}</button><p className="text-xs text-zinc-400">Inspection par matériau, sans remplacement de pièces.</p></div></div>}</>}
   {status==='ready'&&groups.length>0&&<div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-4"><button type="button" aria-pressed={before} disabled={!Object.keys(paint).length} onClick={compare} className="min-h-11 rounded-xl border border-orange-500/40 px-4 text-sm font-bold text-orange-300 disabled:opacity-40">{before?'Voir ma personnalisation':'Voir l’apparence d’origine'}</button><span className="text-xs text-zinc-400">{before?'Modèle d’origine':'Ma personnalisation'}</span>{source?.bmw&&<button type="button" disabled={inspection} onClick={()=>void exportPreview()} className="min-h-11 rounded-xl border border-white/15 px-4 text-sm font-bold text-white">Exporter l’aperçu</button>}</div>}
   {notice&&<p role="status" className="text-xs text-zinc-300">{notice}</p>}
   {error&&status==='ready'&&<p role="alert" className="text-xs text-amber-200">{error}</p>}
   <details className="space-y-3 rounded-xl border border-white/10 p-3"><summary className="cursor-pointer text-xs font-bold text-zinc-400">Autres modèles, fichier GLB et crédits</summary>
   <div className="flex flex-wrap gap-3"><button type="button" disabled={bmwAvailable!==true} onClick={()=>setSource({bmw:true})} className="min-h-11 rounded-xl border border-orange-500/40 px-4 text-sm font-bold text-orange-300 disabled:opacity-40">BMW M4</button><button type="button" onClick={()=>setSource({benchmark:true})} className="min-h-11 rounded-xl border border-white/20 px-4 text-sm font-semibold text-white">Khronos Concept</button><label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-white/20 px-4 text-sm font-semibold text-white">Inspecter un GLB local<input type="file" accept=".glb" className="sr-only" onChange={loadFile}/></label>{source&&<button type="button" onClick={()=>{setSource(null);setStatus('idle');setError('');}} className="min-h-11 px-3 text-sm text-zinc-400">Fermer le modèle</button>}</div>
   {status==='ready'&&inventory&&<details className="space-y-3 rounded-xl border border-white/10 p-3"><summary className="cursor-pointer text-sm font-bold text-white">Atelier de préparation · inventaire GLB</summary><p className="text-xs text-zinc-400">{inventory.nodeCount} nœuds · {inventory.meshNodeCount} nœuds géométriques · {inventory.triangleInstances.toLocaleString('fr-MA')} triangles (instances). Les catégories sont des suggestions à valider, pas des pièces homologuées.</p><div className="max-h-64 overflow-auto rounded-lg border border-white/10">{inventory.rows.filter(r=>r.meshIndex!==null).map(r=><div key={r.nodeIndex} className="border-b border-white/10 p-2 text-xs"><p className="break-all font-bold text-white">#{r.nodeIndex} {r.path.filter(Boolean).join(' / ')||'Sans nom'}</p><p className="break-all text-zinc-400">{r.groupCandidate} · {r.triangles} triangles · {r.materials.join(', ')||'Sans matériau nommé'}{r.pathUnique?'':' · chemin ambigu'}</p></div>)}</div><button type="button" onClick={exportInventory} className="min-h-11 rounded-xl border border-orange-500/40 px-4 text-sm font-bold text-orange-300">Exporter l’inventaire JSON</button></details>}
   {source?.bmw&&<p className="text-xs leading-5 text-zinc-400">BMW M4 Competition M Package · SRT Performance, <a href="https://sketchfab.com/3d-models/bmw-m4-competition-m-package-5c0a2dafb1ad408d9fc9eeef9aee531b" className="underline" target="_blank" rel="noreferrer">source</a> · <a href="https://creativecommons.org/licenses/by/4.0/" className="underline" target="_blank" rel="noreferrer">CC BY 4.0</a>. Dérivé optimisé par lukaizj/car-mod-saas : compression Meshopt et WebP, textures limitées à 512 px, retrait de quatre maillages et trois textures. Préversion visuelle, non affiliée à BMW, droits des marques à revoir.</p>}
   <p className="text-xs leading-5 text-zinc-400">Référence : Car Concept, Eric Chadwick / Darmstadt Graphics Group GmbH (2024), CC BY 4.0. <a href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept" target="_blank" rel="noreferrer" className="underline">Source et licences</a>. Marques Khronos présentes dans l’actif d’origine ; aucune affiliation. Démonstration technique uniquement. Les fichiers locaux restent dans ton navigateur.</p>
   </details>
  </div>
 </section>;
}
