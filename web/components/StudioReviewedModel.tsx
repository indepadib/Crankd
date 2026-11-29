'use client';
import {useEffect,useState} from 'react';
import type {VehicleAsset,ProductAsset} from '@/lib/studio-catalog';
import {assembleStudioProduct} from '@/lib/studio-assembly';
import type {Face} from '@/lib/studio-mesh';
import {loadReviewedGlbBytes,decodeStudioGlb,fitStudioCamera} from '@/lib/studio-glb';
import {StudioViewport} from './StudioViewport';

export function StudioReviewedModel({asset,product}:{asset:VehicleAsset;product?:ProductAsset}){
 const [geometry,setGeometry]=useState<Face[]|null>(null);
 const [status,setStatus]=useState<'idle'|'loading'|'ready'|'error'>('idle');
 const [retry,setRetry]=useState(0);
 const [angle,setAngle]=useState(-32);
 const [elevation,setElevation]=useState(21);
 const [zoom,setZoom]=useState(1);
 useEffect(()=>{
  if(status==='idle')return;
  const controller=new AbortController();setGeometry(null);setStatus('loading');
  void (async()=>{const bytes=await loadReviewedGlbBytes(asset,controller.signal);if(!product)return fitStudioCamera(decodeStudioGlb(bytes));const productBytes=await loadReviewedGlbBytes(product,controller.signal);return assembleStudioProduct(bytes,productBytes,asset.anchors.filter(a=>a.slot===product.slot));})().then(faces=>{if(!controller.signal.aborted){setGeometry(faces);setStatus('ready');}}).catch(()=>{if(!controller.signal.aborted)setStatus('error');});
  return()=>controller.abort();
  // Parent keys the component by immutable asset ID/version/hash. Only retry triggers loading.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[retry]);
 return <div className="space-y-3 rounded-xl border border-white/10 bg-[#14161b] p-4">
  <h4 className="font-bold text-white">{product?'Aperçu de la pièce référencée':'Inspection du modèle 3D référencé'}</h4>
  <p className="text-xs text-zinc-400">{product?'Assemblage visuel sur les emplacements documentés. La quantité à commander et la pose restent à confirmer.':'Aperçu statique distinct du configurateur conceptuel. Les matériaux complexes restent non pris en charge.'}</p>
  {status==='idle'||status==='error'?<button type="button" onClick={()=>{setStatus('loading');setRetry(n=>n+1);}} className="min-h-11 rounded-xl border border-orange-500/30 px-4 text-sm font-bold text-orange-300">{status==='error'?'Réessayer le chargement':'Charger le modèle 3D'}</button>:status==='loading'?<p role="status" className="text-sm text-zinc-400">Vérification et chargement du modèle…</p>:geometry&&<>
   <StudioViewport geometry={geometry} polygons={[]} angle={angle} elevation={elevation} zoom={zoom} gpuEnabled={true} fallbackNote="WebGL nécessaire pour ce modèle. Aucun remplacement générique."/>
   <div className="grid gap-3 sm:grid-cols-3">{[{name:'Rotation',value:angle,min:-180,max:180,step:1,set:setAngle},{name:'Hauteur',value:elevation,min:5,max:65,step:1,set:setElevation},{name:'Zoom',value:zoom,min:.7,max:1.15,step:.05,set:setZoom}].map(c=><label key={c.name} className="text-xs text-zinc-300">{c.name}<input type="range" min={c.min} max={c.max} step={c.step} value={c.value} onChange={e=>c.set(Number(e.target.value))} className="mt-2 block w-full accent-orange-500"/></label>)}</div>
  </>}
  {status==='error'&&<p role="alert" className="text-xs text-amber-200">Modèle indisponible, intégrité incorrecte ou format non pris en charge. Aucun aperçu de substitution.</p>}
  <p className="text-xs text-zinc-500">Version {asset.version} · <a href={asset.rights.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">Source et droits</a> · {asset.rights.licenseId}</p>
 </div>;
}
