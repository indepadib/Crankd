'use client';

import {useEffect,useRef,useState} from 'react';
import type {ChangeEvent,PointerEvent} from 'react';
import Link from 'next/link';
import {ArrowLeft,Camera,Download,RotateCcw} from 'lucide-react';
import {PAINTS,WHEELS} from '@/lib/studio-mesh';

type Point={x:number;y:number};
type Wheel=Point&{radius:number;ratio:number};
type Mode='paint'|'wheel1'|'wheel2';
type Photo={image:HTMLImageElement;width:number;height:number};
const MAX_BYTES=12*1024*1024;
const MAX_SIDE=1600;
const defaultWheel=(point:Point):Wheel=>({...point,radius:.085,ratio:.82});
const field='mt-2 w-full rounded-xl border border-white/15 bg-[#25272c] px-3 py-3 text-sm text-white';
function clamp(n:number,min=0,max=1){return Math.min(max,Math.max(min,n));}

function render(ctx:CanvasRenderingContext2D,photo:Photo,points:Point[],paint:string,opacity:number,wheels:(Wheel|null)[],wheelId:string,before:boolean,guides:boolean){
 const {width:w,height:h}=photo;
 ctx.clearRect(0,0,w,h);ctx.drawImage(photo.image,0,0,w,h);
 if(!before){
  if(points.length>=3){
   ctx.save();ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x*w,p.y*h):ctx.moveTo(p.x*w,p.y*h));ctx.closePath();ctx.clip();
   ctx.globalCompositeOperation='color';ctx.globalAlpha=opacity;ctx.fillStyle=paint;ctx.fillRect(0,0,w,h);
   ctx.restore();
  }
  const style=WHEELS.find(v=>v.id===wheelId)||WHEELS[0];
  for(const wheel of wheels){
   if(!wheel)continue;
   ctx.save();ctx.translate(wheel.x*w,wheel.y*h);ctx.scale(wheel.ratio,1);
   const r=wheel.radius*Math.min(w,h);
   ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fillStyle='#202329';ctx.fill();
   ctx.beginPath();ctx.arc(0,0,r*.92,0,Math.PI*2);ctx.fillStyle=style.color;ctx.fill();
   ctx.beginPath();ctx.arc(0,0,r*.81,0,Math.PI*2);ctx.fillStyle='#181b20';ctx.fill();
   ctx.lineCap='round';ctx.strokeStyle=style.color;ctx.lineWidth=Math.max(1,r*(style.spokes>10?.05:.09));
   for(let i=0;i<style.spokes;i++){const a=i*2*Math.PI/style.spokes;ctx.beginPath();ctx.moveTo(Math.cos(a)*r*.16,Math.sin(a)*r*.16);ctx.lineTo(Math.cos(a)*r*.8,Math.sin(a)*r*.8);ctx.stroke();}
   ctx.beginPath();ctx.arc(0,0,r*.17,0,Math.PI*2);ctx.fillStyle=style.color;ctx.fill();ctx.restore();
  }
  if(guides&&points.length){
   ctx.save();ctx.strokeStyle='#ffb66d';ctx.lineWidth=Math.max(2,w/650);ctx.setLineDash([w/100,w/160]);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x*w,p.y*h):ctx.moveTo(p.x*w,p.y*h));if(points.length>=3)ctx.closePath();ctx.stroke();ctx.setLineDash([]);
   for(const p of points){ctx.beginPath();ctx.arc(p.x*w,p.y*h,Math.max(4,w/240),0,Math.PI*2);ctx.fillStyle='#ff9a45';ctx.fill();}
   ctx.restore();
  }
 }
}

export default function PhotoStudioPage(){
 const [photo,setPhoto]=useState<Photo|null>(null);
 const [points,setPoints]=useState<Point[]>([]);
 const [wheels,setWheels]=useState<(Wheel|null)[]>([null,null]);
 const [mode,setMode]=useState<Mode>('paint');
 const [paint,setPaint]=useState<string>(PAINTS[3].color);
 const [opacity,setOpacity]=useState(.8);
 const [wheelStyle,setWheelStyle]=useState<string>('sport');
 const [before,setBefore]=useState(false);
 const [guides,setGuides]=useState(true);
 const [loading,setLoading]=useState(false);
 const [notice,setNotice]=useState('');
 const [coordX,setCoordX]=useState('50');
 const [coordY,setCoordY]=useState('50');
 const canvas=useRef<HTMLCanvasElement|null>(null);
 const loadSeq=useRef(0);
 const objectUrl=useRef<string|null>(null);
 useEffect(()=>()=>{loadSeq.current++;if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);objectUrl.current=null;},[]);
 useEffect(()=>{
  if(!photo||!canvas.current)return;
  const ctx=canvas.current.getContext('2d');
  if(ctx)render(ctx,photo,points,paint,opacity,wheels,wheelStyle,before,guides);
 },[photo,points,paint,opacity,wheels,wheelStyle,before,guides]);
 async function choosePhoto(event:ChangeEvent<HTMLInputElement>){
  const file=event.target.files?.[0];event.target.value='';
  if(!file)return;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>MAX_BYTES){setNotice('Choisis une image JPG, PNG ou WebP de 12 Mo maximum.');return;}
  const seq=++loadSeq.current;
  if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);
  const url=URL.createObjectURL(file);objectUrl.current=url;
  setLoading(true);setNotice('');
  try{
   const image=new Image();image.src=url;await image.decode();
   if(seq!==loadSeq.current)return;
   const max=Math.max(image.naturalWidth,image.naturalHeight);
   if(!max||image.naturalWidth*image.naturalHeight>40_000_000)throw Error('dimensions');
   const scale=Math.min(1,MAX_SIDE/max);
   setPhoto({image,width:Math.max(1,Math.round(image.naturalWidth*scale)),height:Math.max(1,Math.round(image.naturalHeight*scale))});
   setPoints([]);setWheels([null,null]);setMode('paint');setBefore(false);setGuides(true);
  }catch{if(seq===loadSeq.current)setNotice('Impossible de lire cette image. Essaie une photo plus petite.');}
  finally{URL.revokeObjectURL(url);if(objectUrl.current===url)objectUrl.current=null;if(seq===loadSeq.current)setLoading(false);}
 }
 function place(point:Point){
  if(!photo||loading)return;
  setBefore(false);
  if(mode==='paint'){if(points.length>=40){setNotice('40 points maximum pour la zone.');return;}setPoints(p=>p.length>=40?p:[...p,point]);}
  else{const index=mode==='wheel1'?0:1;setWheels(prev=>prev.map((w,i)=>i===index?{...(w||defaultWheel(point)),...point}:w));}
 }
 function clickCanvas(e:PointerEvent<HTMLCanvasElement>){
  if(e.button!==0)return;
  const rect=e.currentTarget.getBoundingClientRect();
  place({x:clamp((e.clientX-rect.left)/rect.width),y:clamp((e.clientY-rect.top)/rect.height)});
 }
 function placeCoordinates(){
  if(coordX.trim()===''||coordY.trim()===''||!Number.isFinite(Number(coordX))||!Number.isFinite(Number(coordY))||Number(coordX)<0||Number(coordX)>100||Number(coordY)<0||Number(coordY)>100){setNotice('Saisis deux positions entre 0 et 100 %.');return;}
  place({x:Number(coordX)/100,y:Number(coordY)/100});
 }
 const index=mode==='wheel1'?0:1;
 const activeWheel=mode==='paint'?null:wheels[index];
 function updateWheel(p:Partial<Wheel>){setWheels(prev=>prev.map((w,i)=>i===index&&w?{...w,...p}:w));setBefore(false);}
 function reset(){setPoints([]);setWheels([null,null]);setBefore(false);setNotice('');}
 function removePhoto(){loadSeq.current++;if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);objectUrl.current=null;setLoading(false);setPhoto(null);reset();}
 function exportPhoto(){
  if(!photo||loading)return;
  try{
   const output=document.createElement('canvas');output.width=photo.width;output.height=photo.height;
   const ctx=output.getContext('2d');if(!ctx)throw Error('canvas');
   render(ctx,photo,points,paint,opacity,wheels,wheelStyle,false,false);
   output.toBlob(blob=>{
    if(!blob){setNotice('Export indisponible sur cet appareil.');return;}
    const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='vrooq-reality-preview.jpg';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
   },'image/jpeg',.92);
  }catch{setNotice('Export impossible. Réessaie avec une photo plus petite.');}
 }
 return <main className="mx-auto max-w-6xl space-y-5 pb-20">
  <Link href="/garage/studio" className="inline-flex min-h-11 items-center gap-2 text-sm text-zinc-400"><ArrowLeft className="h-4 w-4"/> VROOQ Studio</Link>
  <header><p className="text-xs font-bold uppercase tracking-widest text-orange-400">VROOQ · Reality Preview</p><h1 className="mt-2 text-3xl font-black text-white sm:text-5xl">Un nouveau look, sur ta voiture.</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">Utilise une photo de profil ou de trois quarts, sélectionne la zone à teinter et positionne les jantes. Aperçu manuel en 2D, sans IA générative ni mesure de compatibilité.</p></header>
  <section className="space-y-3 rounded-2xl border border-white/10 bg-[#1b1d21] p-4">
   <label className="block text-sm font-bold text-white"><Camera className="mr-2 inline h-5 w-5 text-orange-400"/> {photo?'Changer de photo':'Choisir ma photo'}<input className={field} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>void choosePhoto(e)}/></label>
   <p className="text-xs text-zinc-400">JPG, PNG, WebP · 12 Mo max. Traitement en mémoire sur cet appareil, sans téléversement ni sauvegarde automatique. Évite les personnes et les plaques visibles avant de partager.</p>
   {loading&&<p role="status" className="text-sm text-zinc-400">Lecture de la photo…</p>}
   {notice&&<p role="status" className="text-sm text-amber-200">{notice}</p>}
   {photo&&<button type="button" onClick={removePhoto} className="min-h-11 text-sm font-semibold text-zinc-300 underline">Retirer la photo</button>}
  </section>
  {photo&&<div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
   <section className="min-w-0 overflow-hidden rounded-3xl border border-white/10 bg-[#14161b]">
    <div className="flex flex-wrap items-center justify-between gap-2 p-4"><span className="text-sm font-bold text-white">{before?'Photo originale':'Aperçu personnalisé'}</span><button type="button" aria-pressed={before} onClick={()=>setBefore(v=>!v)} className="min-h-11 rounded-xl border border-white/15 px-3 text-sm text-white">{before?'Voir l’aperçu':'Voir l’original'}</button></div>
    <canvas ref={canvas} width={photo.width} height={photo.height} className="block h-auto w-full cursor-crosshair" style={{touchAction:'pan-y'}} role="img" aria-label="Photo du véhicule et aperçu des modifications. Les commandes de position ci-dessous offrent une alternative au clic." onPointerDown={clickCanvas}/>
    <div className="flex flex-wrap items-center gap-3 p-4"><label className="flex min-h-11 items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={guides} onChange={e=>setGuides(e.target.checked)} className="accent-orange-500"/> Repères de sélection</label><button type="button" onClick={reset} className="flex min-h-11 items-center gap-2 text-xs font-bold text-zinc-300"><RotateCcw className="h-4 w-4"/> Réinitialiser</button><button type="button" onClick={exportPhoto} disabled={loading} className="ml-auto flex min-h-11 items-center gap-2 rounded-xl bg-orange-500 px-3 text-sm font-bold text-black disabled:opacity-40"><Download className="h-4 w-4"/> Exporter le concept</button></div>
   </section>
   <section className="space-y-5 rounded-3xl border border-white/10 bg-[#1b1d21] p-5">
    <h2 className="font-bold text-white">1 · Sélectionne une zone</h2>
    <div className="grid grid-cols-3 gap-2">{([{id:'paint',label:'Peinture'},{id:'wheel1',label:'Jante 1'},{id:'wheel2',label:'Jante 2'}] as const).map(m=><button key={m.id} type="button" aria-pressed={mode===m.id} onClick={()=>{setMode(m.id);setBefore(false);}} className={'min-h-11 rounded-xl border px-2 text-xs font-bold '+(mode===m.id?'border-orange-400 bg-orange-500/10 text-orange-200':'border-white/10 text-zinc-300')}>{m.label}</button>)}</div>
    <p className="text-xs leading-5 text-zinc-400">{mode==='paint'?'Clique les contours d’une zone de carrosserie dans l’ordre (3 points minimum). Évite les vitres et les roues.':'Clique le centre de la jante, puis règle sa taille et sa largeur. L’overlay est une illustration, sans occlusion automatique.'}</p>
    <details className="rounded-xl border border-white/10 p-3"><summary className="cursor-pointer text-xs font-semibold text-zinc-300">Position précise au clavier</summary><div className="mt-2 grid grid-cols-2 gap-2"><label className="text-xs text-zinc-300">X (%)<input type="number" min={0} max={100} value={coordX} onChange={e=>setCoordX(e.target.value)} className={field}/></label><label className="text-xs text-zinc-300">Y (%)<input type="number" min={0} max={100} value={coordY} onChange={e=>setCoordY(e.target.value)} className={field}/></label></div><button type="button" onClick={placeCoordinates} className="mt-2 min-h-11 text-xs font-bold text-orange-300">Placer</button></details>
    {mode==='paint'?<div className="space-y-3"><p className="text-xs text-zinc-400">{points.length} point(s) · {points.length>=3?'zone active':'zone à compléter'}</p><div className="flex gap-3"><button type="button" disabled={!points.length} onClick={()=>setPoints(p=>p.slice(0,-1))} className="min-h-11 text-xs font-bold text-zinc-300 disabled:opacity-40">Annuler le point</button><button type="button" onClick={()=>setPoints([])} className="min-h-11 text-xs font-bold text-zinc-300">Effacer la zone</button></div><h2 className="font-bold text-white">2 · Teinte de peinture</h2><div className="flex flex-wrap gap-2">{PAINTS.map(p=><button type="button" key={p.id} aria-label={p.label} aria-pressed={paint===p.color} onClick={()=>{setPaint(p.color);setBefore(false);}} className={'h-11 w-11 rounded-xl border-2 '+(paint===p.color?'border-orange-400':'border-white/10')} style={{backgroundColor:p.color}}/>)}</div><label className="block text-sm text-zinc-300">Intensité · {Math.round(opacity*100)} %<input type="range" min={0} max={1} step={.05} value={opacity} onChange={e=>{setOpacity(Number(e.target.value));setBefore(false);}} className="mt-2 block w-full accent-orange-500"/></label><p className="text-xs text-zinc-500">La teinte conserve la luminosité de la photo. Le noir, le blanc et les reflets réels ne sont pas simulés fidèlement.</p></div>:<div className="space-y-3"><h2 className="font-bold text-white">2 · Style des jantes</h2><div className="grid gap-2">{WHEELS.map(w=><button key={w.id} type="button" aria-pressed={wheelStyle===w.id} onClick={()=>{setWheelStyle(w.id);setBefore(false);}} className={'min-h-11 rounded-xl border px-3 text-left text-sm '+(wheelStyle===w.id?'border-orange-400 text-orange-200':'border-white/10 text-zinc-300')}>{w.label}</button>)}</div>{activeWheel&&<><label className="block text-sm text-zinc-300">Rayon visuel<input type="range" min={.015} max={.25} step={.005} value={activeWheel.radius} onChange={e=>updateWheel({radius:Number(e.target.value)})} className="mt-2 block w-full accent-orange-500"/></label><label className="block text-sm text-zinc-300">Largeur / perspective<input type="range" min={.25} max={1.2} step={.05} value={activeWheel.ratio} onChange={e=>updateWheel({ratio:Number(e.target.value)})} className="mt-2 block w-full accent-orange-500"/></label><button type="button" onClick={()=>setWheels(prev=>prev.map((w,i)=>i===index?null:w))} className="min-h-11 text-xs font-bold text-zinc-300">Retirer cette jante</button></>}</div>}
    <p className="text-xs leading-5 text-zinc-500">Concept visuel uniquement. Vérifie les références de pièces, les dimensions, le montage et la conformité avant tout achat. L’export contient une image redimensionnée avec les modifications, sans les repères.</p>
   </section>
  </div>}
 </main>;
}
