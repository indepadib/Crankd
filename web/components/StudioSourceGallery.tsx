'use client';
import {useState} from 'react';
import dynamic from 'next/dynamic';
const NativeStudio=dynamic(()=>import('@/components/StudioPbrPreview').then(m=>m.StudioPbrPreview),{ssr:false,loading:()=> <p className="py-10 text-center text-zinc-400">Chargement du laboratoire visuel…</p>});
const MODELS=[
 {id:'a5fe97bea44040dfa25a7082a54073b0',name:'Renault Clio 2023',slug:'2023-renault-clio',note:'Référence proposée · licence et téléchargement non vérifiés.'},
 {id:'8fbb3a6f3dcc409585cb6d7153b473fb',name:'Renault Clio 2024',slug:'2024-renault-clio',note:'tonielpro520 · CC Attribution annoncée · 549,7 k triangles · import non approuvé.'}
] as const;
type Source='sketchfab'|'native';
export function StudioSourceGallery(){
 const [source,setSource]=useState<Source>('sketchfab');
 const [selected,setSelected]=useState<string>(MODELS[0].id);
 const [opened,setOpened]=useState<string|null>(null);
 const model=MODELS.find(m=>m.id===selected)??MODELS[0];
 const modelUrl='https://sketchfab.com/3d-models/'+model.slug+'-'+model.id;
 return <section className="space-y-4">
  <header className="rounded-2xl border border-white/10 bg-[#1b1d21] p-4 sm:p-5">
   <p className="text-xs font-bold uppercase tracking-[.2em] text-orange-400">VROOQ · Studio 3D</p>
   <h2 className="mt-2 text-xl font-black text-white sm:text-2xl">Choisir une source de géométrie</h2>
   <p className="mt-2 text-sm text-zinc-400">Bibliothèque de références visuelles et moteur indépendant. Aucun modèle présenté ici ne constitue une validation de la finition exacte de ton véhicule ou du montage de pièces.</p>
   <div className="mt-4 grid grid-cols-2 gap-2">{([{id:'sketchfab',name:'Véhicules · Sketchfab'},{id:'native',name:'Rendu natif · Khronos / GLB'}] as const).map(tab=><button key={tab.id} type="button" aria-pressed={source===tab.id} onClick={()=>{setSource(tab.id);setOpened(null);}} className={'min-h-12 rounded-xl border px-3 text-xs font-bold sm:text-sm '+(source===tab.id?'border-orange-500 bg-orange-500/10 text-orange-200':'border-white/10 text-zinc-300')}>{tab.name}</button>)}</div>
  </header>
  {source==='native'?<NativeStudio/>:<div className="overflow-hidden rounded-3xl border border-white/10 bg-[#1b1d21]">
   <div className="flex flex-wrap items-center justify-between gap-3 p-5"><div><p className="text-xs font-semibold text-orange-300">Références externes · consultation</p><h3 className="mt-1 text-2xl font-black text-white">{model.name}</h3></div><label className="text-xs text-zinc-400">Sélectionner un modèle<select value={selected} onChange={e=>{setSelected(e.target.value);setOpened(null);}} className="mt-1 block min-h-11 rounded-xl border border-white/10 bg-[#242528] px-3 text-sm text-white">{MODELS.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label></div>
   <div className="relative aspect-[16/10] min-h-[260px] bg-[#202329]">
    {opened===model.id?<iframe key={model.id} title={'Visualiseur Sketchfab : '+model.name} src={'https://sketchfab.com/models/'+model.id+'/embed'} sandbox="allow-scripts allow-same-origin allow-popups allow-forms" allow="fullscreen; autoplay; xr-spatial-tracking" allowFullScreen referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full border-0"/>:<div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center"><p className="text-lg font-bold text-white">Découvrir le véhicule en 3D</p><p className="max-w-md text-sm text-zinc-400">Le visualiseur externe se charge uniquement à ta demande. Sketchfab peut utiliser ses propres cookies et ressources. Aucun identifiant VROOQ ne lui est transmis par ce composant.</p><button type="button" onClick={()=>setOpened(model.id)} className="min-h-12 rounded-xl bg-orange-500 px-5 font-bold text-black">Ouvrir le visualiseur 3D</button></div>}
   </div>
   <div className="space-y-2 p-5 text-xs text-zinc-400"><p>{model.note}</p><p>Consultation uniquement : les commandes de peinture, le remplacement de pièces et la récupération de fichiers ne sont pas activés pour ces références.</p><div className="flex flex-wrap gap-4"><a href={modelUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-bold text-orange-300">Voir la source sur Sketchfab</a>{opened&&<button type="button" onClick={()=>setOpened(null)} className="min-h-11 text-zinc-300">Fermer le visualiseur</button>}</div><p>Si le modèle ne se charge pas, ouvre sa page source. Le chargement d’une iframe ne garantit pas que la géométrie est accessible.</p></div>
  </div>}
 </section>;
}
