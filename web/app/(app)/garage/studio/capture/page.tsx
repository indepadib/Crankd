'use client';
import {Suspense,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import {ArrowLeft,Download,CheckCircle2,Trash2} from 'lucide-react';
import {CAPTURE_ANGLES as ANGLES,CAPTURE_CHECKS,captureReadiness} from '@/lib/studio-capture-review';
import type {CaptureCheck} from '@/lib/studio-capture-review';
import {classifyCaptureDuplicate,fingerprintCaptureJpeg} from '@/lib/studio-capture-unique';
// Marks where to stand around the car, as seen from above; the front is up.
const CAMERA_POINTS=[[40,8],[14,13],[8,40],[14,67],[40,72],[66,67],[72,40],[66,13]] as const;
function AngleGuide({slot}:{slot:number}){
 const [x,y]=CAMERA_POINTS[slot];
 return <svg viewBox="0 0 80 80" aria-hidden="true" className="h-[86%] max-h-24 w-[86%] max-w-24">
  <circle cx="40" cy="40" r="32" fill="none" stroke="#52525b" strokeDasharray="2 3"/>
  <path d={`M${x} ${y}L40 40`} stroke="#fdba74" strokeWidth="1.6" strokeDasharray="3 2"/>
  <path d="M30 26Q30 19 36 19H44Q50 19 50 26V55Q50 61 44 61H36Q30 61 30 55Z" fill="#27272a" stroke="#a1a1aa" strokeWidth="1.5"/>
  <path d="M34 32L40 26L46 32 M34 49H46" fill="none" stroke="#e4e4e7" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
  <circle cx={x} cy={y} r="4.8" fill="#fb923c" stroke="#18181b" strokeWidth="1.4"/>
 </svg>;
}
const LIMIT=48,MAX_BYTES=90*1024*1024;
type Shot={id:string;slot:number|null;blob:Blob;fingerprint:string};
function Preview({blob,label}:{blob:Blob;label:string}){
 const image=useRef<HTMLImageElement>(null);
 useEffect(()=>{
  const node=image.current;if(!node)return;
  const url=URL.createObjectURL(blob);node.src=url;
  return()=>{node.removeAttribute('src');URL.revokeObjectURL(url);};
 },[blob]);
 // Local blob already resized in the browser; no network/image optimizer is involved.
 // eslint-disable-next-line @next/next/no-img-element
 return <img ref={image} alt={label} className="h-full w-full object-contain"/>;
}
function ReviewDialog({shot,label,onClose}:{shot:Shot;label:string;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const node=dialog.current;if(node&&!node.open)node.showModal();},[]);
 return <dialog ref={dialog} aria-labelledby="capture-review-title" onClose={onClose} className="m-auto w-[calc(100%-2rem)] max-w-3xl rounded-2xl border border-white/20 bg-[#1b1d21] p-4 text-white backdrop:bg-black/80">
  <div className="flex items-center justify-between gap-2"><h2 id="capture-review-title" className="font-bold">{label}</h2><button type="button" onClick={()=>dialog.current?.close()} className="min-h-11 rounded-lg border border-white/20 px-4 text-sm">Fermer</button></div>
  <div className="mt-3 h-[55vh] max-h-[520px] bg-black"><Preview blob={shot.blob} label={label}/></div>
  <p className="mt-3 text-sm text-zinc-400">Vérifie les bords du véhicule, la netteté et ce qui est visible autour. Ferme puis remplace la photo si nécessaire.</p>
 </dialog>;
}
async function jpeg(file:File){
 if(!file.type.startsWith('image/')||file.size>25*1024*1024)throw Error('Image non prise en charge ou supérieure à 25 Mo.');
 const bitmap=await createImageBitmap(file);
 try{
  const scale=Math.min(1,2048/Math.max(bitmap.width,bitmap.height));
  if(Math.min(bitmap.width,bitmap.height)<640)throw Error('Photo trop petite : 640 px minimum sur le côté court.');
  const c=document.createElement('canvas');c.width=Math.round(bitmap.width*scale);c.height=Math.round(bitmap.height*scale);
  const ctx=c.getContext('2d');if(!ctx)throw Error('Décodage indisponible');
  ctx.drawImage(bitmap,0,0,c.width,c.height);
  return await new Promise<Blob>((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Conversion impossible')),'image/jpeg',.9));
 }finally{bitmap.close();}
}
// ZIP store format (no compression): bounded files, CRC32, ASCII names only.
function crc32(bytes:Uint8Array){let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
async function zipFiles(files:{name:string;blob:Blob}[]){
 const parts:BlobPart[]=[],central:BlobPart[]=[];let offset=0,centralSize=0;
 for(const file of files){
  const name=new TextEncoder().encode(file.name),data=new Uint8Array(await file.blob.arrayBuffer()),crc=crc32(data);
  const header=new Uint8Array(30+name.length),h=new DataView(header.buffer);
  h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,name.length,true);header.set(name,30);
  const record=new Uint8Array(46+name.length),r=new DataView(record.buffer);
  r.setUint32(0,0x02014b50,true);r.setUint16(4,20,true);r.setUint16(6,20,true);r.setUint32(16,crc,true);r.setUint32(20,data.length,true);r.setUint32(24,data.length,true);r.setUint16(28,name.length,true);r.setUint32(42,offset,true);record.set(name,46);
  parts.push(header,data);central.push(record);offset+=header.length+data.length;centralSize+=record.length;
 }
 const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true);
 return new Blob([...parts,...central,end],{type:'application/zip'});
}
export default function CapturePage(){
 return <Suspense fallback={<p role="status" className="text-sm text-zinc-400">Chargement du guide photo…</p>}><CaptureGuide/></Suspense>;
}
function CaptureGuide(){
 const params=useSearchParams();
 const [shots,setShots]=useState<Shot[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [make,setMake]=useState(()=>(params.get('make')??'').slice(0,80));
 const [model,setModel]=useState(()=>(params.get('model')??'').slice(0,80));
 const [year,setYear]=useState(()=>{const y=params.get('year')??'';return /^\d{4}$/.test(y)?y:'';});
 const lock=useRef(false),alive=useRef(true);useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 const [review,setReview]=useState<{key:string;checks:Partial<Record<CaptureCheck,boolean>>}>({key:'',checks:{}});
 const [reviewShot,setReviewShot]=useState<{shot:Shot;label:string}|null>(null);
 const readiness=captureReadiness(shots,{make,model,year},review);
 const {coverage,nextSlot,canExport}=readiness;
 const checks=[
  {label:'Identité déclarée',done:readiness.identityValid&&readiness.checks['same-car']===true,href:'#identite'},
  {label:`Vues repères ${coverage}/${ANGLES.length}`,done:coverage===ANGLES.length,href:'#tour'},
  {label:'Netteté et cadrage revus',done:readiness.checks.framing===true,href:'#verification'},
  {label:'Confidentialité revue',done:readiness.checks.privacy===true,href:'#verification'},
 ];
 function pickFile(event:React.ChangeEvent<HTMLInputElement>,slot:number){
  const file=event.target.files?.[0];
  event.target.value='';
  if(file)void add([file],slot);
 }
 function toggleReview(id:CaptureCheck,checked:boolean){
  setReview(current=>({key:readiness.key,checks:{...(current.key===readiness.key?current.checks:{}),[id]:checked}}));
 }
 const extra=shots.filter(s=>s.slot===null);
 async function add(files:File[],slot:number|null){
  if(lock.current||!files.length)return;lock.current=true;setBusy(true);setError('');
  try{
   const next=slot===null?[...shots]:shots.filter(s=>s.slot!==slot);
   if(next.length+files.length>LIMIT)throw Error('48 photos maximum pour cet essai.');
   let total=next.reduce((n,s)=>n+s.blob.size,0);
   for(const file of files){
    const blob=await jpeg(file);
    const fingerprint=await fingerprintCaptureJpeg(blob);
    const duplicate=classifyCaptureDuplicate(slot===null?next:shots,slot,fingerprint);
    if(duplicate==='same-slot')return; // Identical retake: preserve original and its review.
    if(duplicate==='other-shot')throw Error('Cette image a déjà été ajoutée. Prends une photo différente pour cet angle.');
    total+=blob.size;
    if(total>MAX_BYTES)throw Error('Limite de 90 Mo après conversion.');
    next.push({id:crypto.randomUUID(),slot,blob,fingerprint});
   }
   if(alive.current)setShots(next);
  }catch(e){if(alive.current)setError(e instanceof Error?e.message:'Impossible de lire la photo');}
  finally{lock.current=false;if(alive.current)setBusy(false);}
 }
 async function exportSet(){
  if(lock.current||!canExport)return;lock.current=true;setBusy(true);setError('');
  try{
   const sorted=[...shots].sort((a,b)=>(a.slot??99)-(b.slot??99));
   const entries=sorted.map((s,i)=>({name:'images/'+String(i+1).padStart(3,'0')+'.jpg',blob:s.blob,angle:s.slot===null?null:ANGLES[s.slot].name}));
   const manifest={schema:'vrooq.capture.v1',vehicle:{make:make.trim(),model:model.trim(),year:year.trim()||null},photos:entries.map(({name,angle})=>({file:name,angle})),purpose:'experimental-reconstruction',coverage:'user-declared',automaticQualityCheck:false,manualReview:{method:'user-checklist',confirmed:readiness.confirmed},reconstructionPerformed:false};
   const blob=await zipFiles([{name:'capture.json',blob:new Blob([JSON.stringify(manifest,null,2)],{type:'application/json'})},...entries]);
   if(!alive.current)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='vrooq-capture.zip';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),30000);
  }catch{if(alive.current)setError('Export impossible. Les photos restent dans cette page.');}finally{lock.current=false;if(alive.current)setBusy(false);}
 }
 return <main className="mx-auto max-w-5xl space-y-6 pb-24">
  <Link href="/garage/studio" className="inline-flex min-h-11 items-center gap-2 text-sm text-zinc-400"><ArrowLeft className="h-4 w-4"/> Studio</Link>
  <header><p className="text-xs font-bold uppercase tracking-widest text-orange-400">VROOQ Scan Lab · Dossier photo local</p><h1 className="mt-2 text-3xl font-black text-white sm:text-5xl">Prépare les photos de ta voiture.</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">Fais le tour de ta voiture, vérifie tes photos et exporte-les. La marque et le modèle sont renseignés manuellement. Le Scan Lab ne reconnaît pas le véhicule, ne crée pas de modèle 3D et n’envoie aucune image au serveur.</p></header>
  <nav aria-label="Préparation du dossier photo" className="space-y-4 rounded-2xl border border-orange-500/25 bg-[#1b1d21] p-4">
   <h2 className="font-black text-white">Ton dossier photo</h2>
   <ul className="grid gap-2 sm:grid-cols-2">{checks.map(check=><li key={check.label}><a href={check.href} className="flex min-h-11 items-center justify-between gap-2 rounded-xl bg-black/20 px-3 text-sm text-zinc-200"><span>{check.label}</span><strong className={check.done?'text-emerald-300':'text-zinc-400'}>{check.done?'OK':'À compléter'}</strong></a></li>)}</ul>
   {nextSlot!==null?<label className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl bg-orange-500 px-4 text-center text-sm font-black text-black focus-within:ring-2 focus-within:ring-orange-200">Prendre la prochaine vue : {ANGLES[nextSlot].name}<input type="file" accept="image/*" capture="environment" aria-label="Prendre la prochaine vue" disabled={busy} className="sr-only" onChange={event=>pickFile(event,nextSlot)}/></label>:!canExport?<a href={readiness.identityValid?'#verification':'#identite'} className="inline-flex min-h-11 items-center rounded-xl border border-orange-500/35 px-4 text-sm font-bold text-orange-300">{readiness.identityValid?'Relire les photos puis confirmer':'Compléter l’identité du véhicule'}</a>:<a href="#export-photos" className="inline-flex min-h-11 items-center rounded-xl bg-orange-500 px-4 text-sm font-black text-black">Accéder à l’export photo</a>}
   <p className="text-xs text-zinc-400">Angles déclarés, netteté et confidentialité revues par toi. Aucun modèle 3D n’est généré ici.</p>
  </nav>
  <section id="identite" className="space-y-3 rounded-2xl border border-white/10 bg-[#1b1d21] p-4"><h2 className="font-bold text-white">Identité du véhicule</h2><div className="grid gap-3 sm:grid-cols-3">{[{name:'Marque',v:make,set:setMake},{name:'Modèle / génération',v:model,set:setModel},{name:'Année (facultatif)',v:year,set:setYear}].map(f=><label key={f.name} className="text-xs text-zinc-300">{f.name}<input maxLength={80} disabled={busy} value={f.v} onChange={e=>f.set(e.target.value)} className="mt-1 block min-h-11 w-full rounded-xl border border-white/10 bg-[#242528] px-3 text-white"/></label>)}</div></section>
  <section className="space-y-3 rounded-2xl border border-white/10 bg-[#1b1d21] p-4"><h2 className="font-bold text-white">Avant de commencer</h2><p className="text-sm leading-6 text-zinc-300">Stationne dans un endroit sûr, à l’ombre ou sous un ciel couvert. Garde la voiture immobile, reste à distance constante et conserve le véhicule entier dans le cadre. Évite les personnes, plaques visibles, adresses et reflets forts. Les plaques doivent être masquées physiquement avant la prise de vue si possible.</p><p className="text-xs text-zinc-400">Les huit vues sont des repères de couverture, pas une garantie de reconstruction. Ajoute des photos intermédiaires avec recouvrement, puis des vues plus hautes. Les photos sont réencodées en JPEG, limitées à 2 048 px ; vérifie visuellement toute information sensible avant export.</p></section>
  <section id="tour" className="space-y-4">
   <div className="flex items-center justify-between"><h2 className="text-xl font-black text-white">Tour du véhicule</h2><span className="text-sm font-bold text-orange-300">{coverage}/{ANGLES.length} vues</span></div>
   <div role="progressbar" aria-label="Vues repères ajoutées" aria-valuenow={coverage} aria-valuemin={0} aria-valuemax={ANGLES.length} className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-orange-500" style={{width:coverage/ANGLES.length*100+'%'}}/></div>
   <p role="status" className="text-sm text-zinc-300">{nextSlot!==null?<><strong>Prochaine vue conseillée : {ANGLES[nextSlot].name}.</strong> {ANGLES[nextSlot].hint}</>:'Les huit repères sont présents. Ouvre les aperçus pour les vérifier avant l’export.'}</p>
   <p className="text-xs text-zinc-400">Sur les schémas vus du dessus, le point orange indique où te placer ; la flèche désigne l’avant.</p>
   <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{ANGLES.map(({name,hint},i)=>{
    const shot=shots.find(s=>s.slot===i),label='Vue : '+name;
    return <article key={name} className={'min-w-0 overflow-hidden rounded-2xl border bg-[#1b1d21] '+(nextSlot===i?'border-orange-500/60':'border-white/10')}>
     <div className="relative flex aspect-[4/3] items-center justify-center bg-[#242528]">
      {shot?<button type="button" aria-label={'Examiner en entier : '+name} onClick={()=>setReviewShot({shot,label})} className="absolute inset-0 h-full w-full focus-visible:outline-2 focus-visible:outline-orange-400"><Preview blob={shot.blob} label={label}/></button>:<AngleGuide slot={i}/>}
      {shot&&<CheckCircle2 aria-hidden className="pointer-events-none absolute right-2 top-2 h-6 w-6 rounded-full bg-black text-emerald-300"/>}
     </div>
     <div className="space-y-2 p-3"><h3 className="text-xs font-bold text-white">{i+1}. {name}</h3><p className="text-xs text-zinc-400">{hint}</p>
      <div className="grid gap-2">
       <label className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-white/15 px-2 text-xs focus-within:ring-2 focus-within:ring-orange-400 font-bold text-orange-300">{shot?'Reprendre':'Prendre la photo'}<input type="file" aria-label={'Prendre une photo : '+name} accept="image/*" capture="environment" disabled={busy} className="sr-only" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void add([file],i);}}/></label>
       <label className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-white/15 px-2 text-xs focus-within:ring-2 focus-within:ring-orange-400 font-bold text-zinc-300">{shot?'Remplacer depuis la galerie':'Choisir dans la galerie'}<input type="file" aria-label={'Choisir une photo : '+name} accept="image/*" disabled={busy} className="sr-only" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void add([file],i);}}/></label>
      </div>
      {shot&&<button type="button" disabled={busy} onClick={()=>setShots(s=>s.filter(x=>x.id!==shot.id))} className="min-h-11 text-xs text-zinc-400">Retirer</button>}
     </div>
    </article>;
   })}</div>
  </section>
  <section className="space-y-3 rounded-2xl border border-white/10 p-4"><h2 className="font-bold text-white">Vues supplémentaires · {extra.length}/40</h2><p className="text-sm text-zinc-400">Pour un lot plus dense, tourne autour de la voiture par petits pas, vise des photos qui se recouvrent d’environ deux tiers et ajoute un second tour légèrement plus haut. Les gros plans et l’intérieur sont à garder séparés du tour extérieur. {readiness.remainingForDense>0?'Encore '+readiness.remainingForDense+' photos pour atteindre le repère de 30.':'Repère de 30 photos atteint ; la qualité n’est pas vérifiée automatiquement.'}</p><label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-orange-500/40 px-4 text-sm font-bold text-orange-300">Ajouter des photos<input type="file" accept="image/*" multiple disabled={busy||extra.length>=40} className="sr-only" onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value='';if(files.length+extra.length>40){setError('40 vues supplémentaires maximum.');return;}void add(files,null);}}/></label><div className="grid grid-cols-4 gap-2 sm:grid-cols-8">{extra.map((s,i)=>{const label='Vue extérieure supplémentaire '+(i+1);return <div key={s.id} className="relative aspect-square overflow-hidden rounded-lg bg-white/5"><button type="button" aria-label={'Examiner : '+label} className="h-full w-full" onClick={()=>setReviewShot({shot:s,label})}><Preview blob={s.blob} label={label}/></button><button type="button" aria-label={'Retirer : '+label} disabled={busy} onClick={()=>setShots(a=>a.filter(x=>x.id!==s.id))} className="absolute right-0 top-0 flex h-9 w-9 items-center justify-center rounded-bl-lg bg-black/80 text-white"><Trash2 className="h-4 w-4"/></button></div>;})}</div></section>
  <fieldset id="verification" disabled={busy||coverage!==ANGLES.length} className="space-y-3 rounded-2xl border border-white/10 p-4">
   <legend className="font-bold text-white">Vérification manuelle · {readiness.confirmed.length}/{CAPTURE_CHECKS.length}</legend>
   <p className="text-sm text-zinc-400">{coverage!==ANGLES.length?'Ajoute les huit vues pour vérifier le lot.':'Ouvre les photos en plein cadre avant de confirmer. Si tu remplaces une image ou modifies le véhicule, ces confirmations sont réinitialisées.'}</p>
   {CAPTURE_CHECKS.map(check=><label key={check.id} className="flex min-h-11 items-start gap-3 py-2 text-sm leading-6 text-zinc-300"><input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-orange-500" checked={readiness.checks[check.id]===true} onChange={e=>toggleReview(check.id,e.target.checked)}/>{check.label}</label>)}
  </fieldset>
  {reviewShot&&<ReviewDialog shot={reviewShot.shot} label={reviewShot.label} onClose={()=>setReviewShot(null)}/>}

  {error&&<p role="alert" className="text-sm text-amber-200">{error}</p>}
  <section id="export-photos" className="space-y-3 rounded-2xl border border-orange-500/30 bg-[#1b1d21] p-5"><h2 className="font-bold text-white">Export du dossier photo · {shots.length} photos</h2><p className="text-sm text-zinc-400">Le ZIP contient les JPEG, les angles déclarés et ta vérification manuelle, pas un modèle 3D. Il faut les huit repères, la marque, le modèle et les trois confirmations. L’année est facultative (quatre chiffres). Le repère indicatif de 30 photos ne bloque pas l’export.</p><button type="button" disabled={busy||!canExport} onClick={()=>void exportSet()} className="flex min-h-12 items-center gap-2 rounded-xl bg-orange-500 px-5 font-bold text-black disabled:opacity-40"><Download className="h-4 w-4"/>{busy?'Traitement…':'Exporter les photos et le manifeste'}</button><p className="text-xs text-zinc-400">Les photos restent dans la mémoire de cette page. Exporte avant de quitter ou de recharger.</p></section>
 </main>;
}
