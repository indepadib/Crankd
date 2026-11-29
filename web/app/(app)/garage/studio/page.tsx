'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,RotateCcw,Save,Share2,Check} from 'lucide-react';
import {useAuth} from '@/context/AuthProvider';
import {StudioProductPicker} from '@/components/StudioProductPicker';
import {StudioViewport} from '@/components/StudioViewport';
import dynamic from 'next/dynamic';
const StudioPbrPreview=dynamic(()=>import('@/components/StudioPbrPreview').then(m=>m.StudioPbrPreview),{ssr:false,loading:()=> <p className="py-10 text-center text-zinc-400">Chargement du laboratoire visuel…</p>});
import {Build,PAINTS,WHEELS,STOCK,normalizeBuild,meshFor,projectMesh} from '@/lib/studio-mesh';

const PRESETS:{label:string;build:Build}[]=[
 {label:'OEM+',build:{...STOCK,paint:'graphite',wheel:'classic'}},
 {label:'Sport',build:{...STOCK,paint:'red',wheel:'sport',roof:true,spoiler:true,tint:true}},
 {label:'Clean',build:{...STOCK,paint:'white',wheel:'sport',roof:true,tint:true}},
 {label:'Heritage',build:{...STOCK,paint:'green',wheel:'mesh'}}
];
type Saved={id:string;build:Build};
export default function StudioPage(){
 const {user,loading,recovering}=useAuth();
 if(loading||recovering)return <p role="status" className="py-16 text-center text-zinc-400">Chargement du Studio…</p>;
 return <Studio key={user?.id||'guest'} account={user?.id||'guest'}/>;
}
function Studio({account}:{account:string}){
 const [build,setBuild]=useState<Build>(STOCK);
 const [saved,setSaved]=useState<Saved[]>([]);
 const [ready,setReady]=useState(false);
 const [angle,setAngle]=useState(32);
 const [zoom,setZoom]=useState(1);
 const [elevation,setElevation]=useState(21);
 const [sideBySide,setSideBySide]=useState(false);
 const [vehicleContext,setVehicleContext]=useState('');
 const [initialBuild,setInitialBuild]=useState<Build>(STOCK);
 const [initialSet,setInitialSet]=useState(false);
 const drag=useRef<{x:number;y:number;angle:number;elevation:number;pointer:number}|null>(null);
 const [before,setBefore]=useState(false);
 const [notice,setNotice]=useState('');
 const [shareLink,setShareLink]=useState('');
 const key='vrooq-studio-v1:'+account;
 useEffect(()=>{
  try{
   const stored=JSON.parse(localStorage.getItem(key)||'[]');
   if(Array.isArray(stored))setSaved(stored.slice(0,12).flatMap((item:unknown)=>{
    if(!item||typeof item!=='object')return [];
    const row=item as Partial<Saved>,b=normalizeBuild(row.build);
    return typeof row.id==='string'&&b?[{id:row.id,build:b}]:[];
   }));
  }catch{setNotice('Les créations locales ne sont pas accessibles.');}
  try{
   const candidate=new URLSearchParams(window.location.search).get('vehicle')||'';
   if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(candidate))setVehicleContext(candidate);
   const hash=new URLSearchParams(window.location.hash.slice(1));
   const code=hash.get('build');
   if(code&&code.length<=500){const b=normalizeBuild(JSON.parse(code));if(b)setBuild(b);else setNotice('Ce lien de création est invalide.');}
  }catch{setNotice('Ce lien de création est invalide.');}
  setReady(true);
 },[key]);
 const faces=useMemo(()=>meshFor(before?initialBuild:build),[before,build,initialBuild]);
 const projected=useMemo(()=>projectMesh(faces,angle,zoom,elevation),[faces,angle,zoom,elevation]);
 const baselineFaces=useMemo(()=>meshFor(initialBuild),[initialBuild]);
 const [gpuEnabled,setGpuEnabled]=useState(true);
 const baseline=useMemo(()=>sideBySide?projectMesh(baselineFaces,angle,zoom,elevation):[],[baselineFaces,angle,zoom,elevation,sideBySide]);
 function update(p:Partial<Build>){setBuild(b=>({...b,...p}));setBefore(false);setShareLink('');setNotice('');}
 function apply(b:Build){setBuild(b);setBefore(false);setShareLink('');setNotice('');}
 function persist(next:Saved[]){try{localStorage.setItem(key,JSON.stringify(next));setSaved(next);return true;}catch{setNotice('Impossible de sauvegarder sur cet appareil.');return false;}}
 function save(){if(!ready)return;if(saved.length>=12){setNotice('12 créations maximum. Supprime une création pour en ajouter une.');return;}if(persist([{id:crypto.randomUUID(),build:{...build}},...saved]))setNotice('Création enregistrée sur cet appareil.');}
 async function share(){
  const link=window.location.origin+'/garage/studio#'+new URLSearchParams({build:JSON.stringify(build)}).toString();
  setShareLink(link);
  try{if(navigator.share){await navigator.share({title:'Ma création VROOQ Studio',url:link});setNotice('');return;}if(navigator.clipboard){await navigator.clipboard.writeText(link);setNotice('Lien copié.');}}catch{setNotice('Tu peux copier le lien ci-dessous.');}
 }
 const name=PAINTS.find(p=>p.id===build.paint)?.label;
 return <main className="mx-auto max-w-6xl space-y-5 pb-20">
  <Link href="/garage" className="inline-flex min-h-11 items-center gap-2 text-sm text-zinc-400 hover:text-white"><ArrowLeft className="h-4 w-4"/> Mon garage</Link>
  <header><p className="text-xs font-bold uppercase tracking-[.22em] text-orange-400">VROOQ · STUDIO / CONCEPT LAB</p><h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-5xl">Ton style. Ta création.</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">Configure d’abord l’apparence actuelle de ta voiture, puis crée une version personnalisée. Les offres réelles sont accessibles dans le Studio. La maquette 3D reste générique tant que le modèle exact n’est pas disponible.</p></header>
  <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-orange-500/30 bg-[#1b1d21] p-5 sm:p-7"><div><p className="text-xs font-bold uppercase tracking-widest text-orange-400">VROOQ · Scan Lab</p><h2 className="mt-2 text-2xl font-black text-white">Prépare le jumeau numérique de ta voiture</h2><p className="mt-2 max-w-xl text-sm text-zinc-400">Capture guidée multi-angle, export privé pour essais de reconstruction. La génération 3D automatique reste expérimentale et non connectée.</p></div><Link href="/garage/studio/capture" className="inline-flex min-h-12 items-center rounded-xl bg-orange-500 px-5 font-bold text-black">Commencer la capture</Link></section>
  <StudioPbrPreview/>
  <details className="space-y-4 rounded-2xl border border-white/10 p-3"><summary className="cursor-pointer text-sm font-bold text-zinc-400">Ancienne maquette conceptuelle · prototype uniquement</summary>
  <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#1b1d21] p-4"><div><h2 className="font-bold text-white">Configuration de départ</h2><p className="mt-1 text-xs text-zinc-400">{initialSet?'Ton apparence actuelle déclarée sert de référence à la comparaison.':'Choisis les couleurs et jantes actuelles, puis définis-les comme référence. Par défaut : maquette argent.'}</p></div><button type="button" onClick={()=>{setInitialBuild({...build});setInitialSet(true);setBefore(false);}} className="min-h-11 rounded-xl border border-orange-500/30 px-4 text-sm font-bold text-orange-300">Définir l’apparence actuelle</button></section>
  <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
   <section className="min-w-0 overflow-hidden rounded-3xl border border-white/10 bg-[#14161b]">
    <div className="flex flex-wrap justify-between gap-2 p-4"><span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Maquette générique · Hatchback</span><button type="button" aria-pressed={before} onClick={()=>{setSideBySide(false);setBefore(v=>!v);}} className="min-h-11 rounded-xl border border-white/15 px-4 text-sm font-bold text-white">{before?'Voir ma création':'Comparer au modèle initial'}</button></div>
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-3"><button type="button" aria-pressed={sideBySide} onClick={()=>{setSideBySide(v=>!v);setBefore(false);}} className={'min-h-11 rounded-xl border px-4 text-xs font-bold '+(sideBySide?'border-orange-400 text-orange-200':'border-white/15 text-white')}>Comparaison côte à côte</button><span className="text-xs text-zinc-400">Glisse pour tourner · commandes accessibles ci-dessous</span></div>
    <div className="flex items-center justify-end px-4 pb-2"><button type="button" aria-pressed={gpuEnabled} onClick={()=>setGpuEnabled(v=>!v)} className="min-h-11 rounded-lg border border-white/10 px-3 text-xs text-zinc-300">{gpuEnabled?'Rendu GPU activé':'Rendu léger activé'}</button></div>
    <div className={sideBySide?'grid gap-px bg-white/10 sm:grid-cols-2':''}>
     {(sideBySide?[{label:'Modèle initial',polys:baseline,geometry:baselineFaces},{label:'Ma création',polys:projected,geometry:faces}]:[{label:before?'Modèle initial':'Ma création',polys:projected,geometry:faces}]).map((scene,i)=><div key={i} className="relative min-w-0 bg-[#14161b]"><span className="absolute left-3 top-3 rounded-lg bg-black/40 px-2 py-1 text-xs text-white">{scene.label}</span><div role="group" aria-label={'Maquette 3D : '+scene.label} className="block w-full cursor-grab active:cursor-grabbing" style={{touchAction:'pan-y',background:'radial-gradient(ellipse,#373b46,#14161b)'}} onPointerDown={e=>{if(e.button!==0||drag.current)return;drag.current={x:e.clientX,y:e.clientY,angle,elevation,pointer:e.pointerId};e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{const d=drag.current;if(!d||d.pointer!==e.pointerId)return;setAngle(((Math.round(d.angle+(e.clientX-d.x)*.7)+180)%360+360)%360-180);if(e.pointerType!=='touch')setElevation(Math.max(5,Math.min(65,Math.round(d.elevation+(e.clientY-d.y)*.3))));}} onPointerUp={e=>{if(drag.current?.pointer===e.pointerId)drag.current=null;}} onPointerCancel={e=>{if(drag.current?.pointer===e.pointerId)drag.current=null;}} onLostPointerCapture={e=>{if(drag.current?.pointer===e.pointerId)drag.current=null;}}>
       <StudioViewport geometry={scene.geometry} polygons={scene.polys} angle={angle} elevation={elevation} zoom={zoom} gpuEnabled={gpuEnabled}/>
     </div></div>)}
    </div>
    <div className="grid gap-4 border-t border-white/10 p-4 sm:grid-cols-3"><label className="text-xs font-semibold text-zinc-300">Rotation · {angle}°<input className="mt-2 block w-full accent-orange-500" type="range" min={-180} max={180} step={1} value={angle} onChange={e=>setAngle(Number(e.target.value))}/></label><label className="text-xs font-semibold text-zinc-300">Hauteur · {elevation}°<input className="mt-2 block w-full accent-orange-500" type="range" min={5} max={65} step={1} value={elevation} onChange={e=>setElevation(Number(e.target.value))}/></label><label className="text-xs font-semibold text-zinc-300">Zoom · {Math.round(zoom*100)} %<input className="mt-2 block w-full accent-orange-500" type="range" min={.75} max={1.2} step={.05} value={zoom} onChange={e=>setZoom(Number(e.target.value))}/></label></div>
    <div className="flex flex-wrap gap-2 px-4 pb-4">{[{label:'Avant',a:-90},{label:'Profil',a:0},{label:'Arrière',a:90},{label:'3/4 avant',a:-32},{label:'3/4 arrière',a:32}].map(v=><button type="button" key={v.label} aria-pressed={angle===v.a} onClick={()=>setAngle(v.a)} className="min-h-11 rounded-lg border border-white/10 px-3 text-xs font-semibold text-white">{v.label}</button>)}</div>
   </section>
   <section className="space-y-5 rounded-3xl border border-white/10 bg-[#1b1d21] p-5">
    <div><h2 className="text-lg font-black text-white">Packs de style</h2><div className="mt-3 grid grid-cols-2 gap-2">{PRESETS.map(p=><button key={p.label} type="button" onClick={()=>apply(p.build)} className="min-h-11 rounded-xl border border-white/15 px-3 text-sm font-semibold text-white hover:border-orange-400">{p.label}</button>)}</div></div>
    <div><h2 className="text-lg font-black text-white">Peinture · {name}</h2><div className="mt-3 flex flex-wrap gap-2">{PAINTS.map(p=><button key={p.id} type="button" aria-label={p.label} aria-pressed={p.id===build.paint} title={p.label} onClick={()=>update({paint:p.id})} className={'flex h-12 w-12 items-center justify-center rounded-xl border-2 '+(p.id===build.paint?'border-orange-400':'border-white/10')} style={{backgroundColor:p.color}}>{p.id===build.paint&&<Check className="h-5 w-5 text-white drop-shadow-md"/>}</button>)}</div></div>
    <div><h2 className="text-lg font-black text-white">Jantes</h2><div className="mt-3 grid gap-2">{WHEELS.map(w=><button key={w.id} type="button" aria-pressed={w.id===build.wheel} onClick={()=>update({wheel:w.id})} className={'min-h-11 rounded-xl border px-4 text-left text-sm font-semibold '+(w.id===build.wheel?'border-orange-400 bg-orange-500/10 text-orange-200':'border-white/10 text-zinc-300')}>{w.label}</button>)}</div></div>
    <div><h2 className="text-lg font-black text-white">Extérieur</h2><div className="mt-3 space-y-3">{([{key:'roof',label:'Toit noir'},{key:'spoiler',label:'Aileron concept'},{key:'tint',label:'Vitres teintées'}] as const).map(t=><label key={t.key} className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-white/10 p-3 text-sm text-white">{t.label}<input type="checkbox" checked={build[t.key]} onChange={e=>update({[t.key]:e.target.checked})} className="h-5 w-5 accent-orange-500"/></label>)}</div></div>
    <div className="grid grid-cols-2 gap-2"><button type="button" onClick={save} disabled={!ready} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-orange-500 px-3 text-sm font-bold text-black disabled:opacity-50"><Save className="h-4 w-4"/> Enregistrer</button><button type="button" onClick={()=>void share()} className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/20 text-sm font-bold text-white"><Share2 className="h-4 w-4"/> Partager</button></div>
    <button type="button" onClick={()=>apply(STOCK)} className="flex min-h-11 items-center gap-2 text-sm text-zinc-300"><RotateCcw className="h-4 w-4"/> Réinitialiser</button>
    {notice&&<p role="status" className="text-xs text-orange-200">{notice}</p>}{shareLink&&<label className="block text-xs text-zinc-400">Lien partageable (aucune donnée du garage)<input readOnly value={shareLink} onFocus={e=>e.target.select()} className="mt-2 w-full rounded-lg border border-white/15 bg-black/30 p-2 text-xs text-white"/></label>}
   </section>
  </div>
  <section className="space-y-3 rounded-3xl border border-white/10 bg-[#1b1d21] p-5"><h2 className="text-xl font-black text-white">Mes créations</h2><p className="text-xs text-zinc-400">Enregistrées sur cet appareil, dans l'espace local de ce compte. Pas de synchronisation cloud.</p>{saved.length?<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{saved.map(row=><div key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 p-3"><div className="flex items-center gap-2"><span className="h-8 w-8 rounded-lg" style={{backgroundColor:PAINTS.find(p=>p.id===row.build.paint)?.color}}/><span className="text-sm text-white">{PAINTS.find(p=>p.id===row.build.paint)?.label} · {WHEELS.find(w=>w.id===row.build.wheel)?.label}</span></div><div className="flex gap-2"><button type="button" onClick={()=>apply(row.build)} className="min-h-11 text-xs font-bold text-orange-300">Ouvrir</button><button type="button" onClick={()=>persist(saved.filter(s=>s.id!==row.id))} className="min-h-11 text-xs text-zinc-400">Supprimer</button></div></div>)}</div>:<p className="text-sm text-zinc-400">Aucune création sauvegardée.</p>}</section>
  </details>
  <StudioProductPicker account={account} vehicleContext={vehicleContext} onVehicleChange={id=>{if(id===vehicleContext)return;setVehicleContext(id);setInitialBuild(STOCK);setInitialSet(false);setBuild(STOCK);setBefore(false);setSideBySide(false);setShareLink('');setNotice('Véhicule changé : configuration de départ réinitialisée.');}} />
 </main>;
}
