'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {Camera,ArrowLeft,Download,CheckCircle2,Trash2} from 'lucide-react';
const ANGLES=['Avant','Avant gauche','Profil gauche','Arrière gauche','Arrière','Arrière droit','Profil droit','Avant droit'];
const LIMIT=48,MAX_BYTES=90*1024*1024;
type Shot={id:string;slot:number|null;blob:Blob};
function Preview({blob}:{blob:Blob}){
 const [url,setUrl]=useState('');
 useEffect(()=>{const u=URL.createObjectURL(blob);setUrl(u);return()=>URL.revokeObjectURL(u);},[blob]);
 return url?<img src={url} alt="Photo de capture" className="h-full w-full object-cover"/>:null;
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
 const [shots,setShots]=useState<Shot[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[make,setMake]=useState(''),[model,setModel]=useState(''),[year,setYear]=useState('');
 useEffect(()=>{const params=new URLSearchParams(window.location.search);setMake((params.get('make')??'').slice(0,80));setModel((params.get('model')??'').slice(0,80));const y=params.get('year')??'';if(/^\d{4}$/.test(y))setYear(y);},[]);
 const lock=useRef(false),alive=useRef(true);useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 const coverage=ANGLES.filter((_,i)=>shots.some(s=>s.slot===i)).length;
 const extra=shots.filter(s=>s.slot===null);
 async function add(files:File[],slot:number|null){
  if(lock.current||!files.length)return;lock.current=true;setBusy(true);setError('');
  try{
   const next=slot===null?[...shots]:shots.filter(s=>s.slot!==slot);
   if(next.length+files.length>LIMIT)throw Error('48 photos maximum pour cet essai.');
   let total=next.reduce((n,s)=>n+s.blob.size,0);
   for(const file of files){const blob=await jpeg(file);total+=blob.size;if(total>MAX_BYTES)throw Error('Limite de 90 Mo après conversion.');next.push({id:crypto.randomUUID(),slot,blob});}
   if(alive.current)setShots(next);
  }catch(e){if(alive.current)setError(e instanceof Error?e.message:'Impossible de lire la photo');}
  finally{lock.current=false;if(alive.current)setBusy(false);}
 }
 async function exportSet(){
  if(lock.current||coverage!==8||!make.trim()||!model.trim())return;lock.current=true;setBusy(true);setError('');
  try{
   const sorted=[...shots].sort((a,b)=>(a.slot??99)-(b.slot??99));
   const entries=sorted.map((s,i)=>({name:'images/'+String(i+1).padStart(3,'0')+'.jpg',blob:s.blob,angle:s.slot===null?null:ANGLES[s.slot]}));
   const manifest={schema:'vrooq.capture.v1',vehicle:{make:make.trim(),model:model.trim(),year:year.trim()||null},photos:entries.map(({name,angle})=>({file:name,angle})),purpose:'experimental-reconstruction',coverage:'user-declared',automaticQualityCheck:false};
   const blob=await zipFiles([{name:'capture.json',blob:new Blob([JSON.stringify(manifest,null,2)],{type:'application/json'})},...entries]);
   if(!alive.current)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='vrooq-capture.zip';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),30000);
  }catch{if(alive.current)setError('Export impossible. Les photos restent dans cette page.');}finally{lock.current=false;if(alive.current)setBusy(false);}
 }
 return <main className="mx-auto max-w-5xl space-y-6 pb-24">
  <Link href="/garage/studio" className="inline-flex min-h-11 items-center gap-2 text-sm text-zinc-400"><ArrowLeft className="h-4 w-4"/> Studio</Link>
  <header><p className="text-xs font-bold uppercase tracking-widest text-orange-400">VROOQ Scan Lab · Prototype privé</p><h1 className="mt-2 text-3xl font-black text-white sm:text-5xl">Capture ta vraie voiture.</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">Prépare des photos pour un essai de reconstruction 3D. Aucun modèle n’est généré par cette page, et aucune image n’est envoyée au serveur.</p></header>
  <section className="space-y-3 rounded-2xl border border-white/10 bg-[#1b1d21] p-4"><h2 className="font-bold text-white">Identité du véhicule</h2><div className="grid gap-3 sm:grid-cols-3">{[{name:'Marque',v:make,set:setMake},{name:'Modèle / génération',v:model,set:setModel},{name:'Année (facultatif)',v:year,set:setYear}].map(f=><label key={f.name} className="text-xs text-zinc-300">{f.name}<input maxLength={80} disabled={busy} value={f.v} onChange={e=>f.set(e.target.value)} className="mt-1 block min-h-11 w-full rounded-xl border border-white/10 bg-[#242528] px-3 text-white"/></label>)}</div></section>
  <section className="space-y-3 rounded-2xl border border-white/10 bg-[#1b1d21] p-4"><h2 className="font-bold text-white">Avant de commencer</h2><p className="text-sm leading-6 text-zinc-300">Stationne dans un endroit sûr, à l’ombre ou sous un ciel couvert. Garde la voiture immobile, reste à distance constante et conserve le véhicule entier dans le cadre. Évite les personnes, plaques visibles, adresses et reflets forts. Les plaques doivent être masquées physiquement avant la prise de vue si possible.</p><p className="text-xs text-zinc-400">Les huit vues sont des repères de couverture, pas une garantie de reconstruction. Ajoute des photos intermédiaires avec recouvrement, puis des vues plus hautes. Les photos sont réencodées en JPEG, limitées à 2 048 px ; vérifie visuellement toute information sensible avant export.</p></section>
  <section className="space-y-4"><div className="flex items-center justify-between"><h2 className="text-xl font-black text-white">Tour du véhicule</h2><span className="text-sm font-bold text-orange-300">{coverage}/8 vues</span></div><div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-orange-500" style={{width:coverage/8*100+'%'}}/></div>
   <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{ANGLES.map((name,i)=>{const shot=shots.find(s=>s.slot===i);return <article key={name} className="overflow-hidden rounded-2xl border border-white/10 bg-[#1b1d21]"><div className="relative flex aspect-[4/3] items-center justify-center bg-[#242528]">{shot?<Preview blob={shot.blob}/>:<Camera className="h-8 w-8 text-zinc-500"/>}{shot&&<CheckCircle2 className="absolute right-2 top-2 h-6 w-6 rounded-full bg-black text-emerald-300"/>}</div><div className="space-y-2 p-3"><h3 className="text-xs font-bold text-white">{i+1}. {name}</h3><label className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-white/15 px-2 text-xs font-bold text-orange-300">{shot?'Remplacer':'Ajouter'}<input type="file" accept="image/*" capture="environment" disabled={busy} className="sr-only" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void add([file],i);}}/></label>{shot&&<button type="button" disabled={busy} onClick={()=>setShots(s=>s.filter(x=>x.id!==shot.id))} className="min-h-11 text-xs text-zinc-400">Retirer</button>}</div></article>;})}</div>
  </section>
  <section className="space-y-3 rounded-2xl border border-white/10 p-4"><h2 className="font-bold text-white">Vues supplémentaires · {extra.length}/40</h2><p className="text-sm text-zinc-400">Objectif d’essai : 30 à 48 images au total. Ajoute les vues intermédiaires et les détails, sans changer le véhicule.</p><label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-orange-500/40 px-4 text-sm font-bold text-orange-300">Ajouter des photos<input type="file" accept="image/*" multiple disabled={busy||extra.length>=40} className="sr-only" onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value='';if(files.length+extra.length>40){setError('40 vues supplémentaires maximum.');return;}void add(files,null);}}/></label><div className="grid grid-cols-4 gap-2 sm:grid-cols-8">{extra.map(s=><div key={s.id} className="relative aspect-square overflow-hidden rounded-lg bg-white/5"><Preview blob={s.blob}/><button type="button" aria-label="Retirer la photo" disabled={busy} onClick={()=>setShots(a=>a.filter(x=>x.id!==s.id))} className="absolute right-0 top-0 flex h-9 w-9 items-center justify-center rounded-bl-lg bg-black/80 text-white"><Trash2 className="h-4 w-4"/></button></div>)}</div></section>
  {error&&<p role="alert" className="text-sm text-amber-200">{error}</p>}
  <section className="space-y-3 rounded-2xl border border-orange-500/30 bg-[#1b1d21] p-5"><h2 className="font-bold text-white">Jeu de capture expérimental · {shots.length} photos</h2><p className="text-sm text-zinc-400">Export ZIP des JPEG et du manifeste des angles. Pour une reconstruction, un moteur externe et une validation des résultats sont encore nécessaires. Les huit repères peuvent être exportés même si la couverture dense est insuffisante.</p><button type="button" disabled={busy||coverage!==8||!make.trim()||!model.trim()} onClick={()=>void exportSet()} className="flex min-h-12 items-center gap-2 rounded-xl bg-orange-500 px-5 font-bold text-black disabled:opacity-40"><Download className="h-4 w-4"/>{busy?'Traitement…':'Exporter les photos et le manifeste'}</button><p className="text-xs text-zinc-400">Les photos restent dans la mémoire de cette page. Exporte avant de quitter ou de recharger.</p></section>
 </main>;
}
