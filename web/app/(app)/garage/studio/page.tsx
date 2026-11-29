'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {ArrowLeft,Camera} from 'lucide-react';
import {useAuth} from '@/context/AuthProvider';
import {StudioProductPicker} from '@/components/StudioProductPicker';
const StudioPbrPreview=dynamic(()=>import('@/components/StudioPbrPreview').then(m=>m.StudioPbrPreview),{ssr:false,loading:()=> <p className="py-10 text-center text-zinc-400">Chargement du Studio…</p>});
export default function StudioPage(){
 const {user,loading,recovering}=useAuth();
 if(loading||recovering)return <p role="status" className="py-16 text-center text-zinc-400">Chargement du Studio…</p>;
 return <Studio key={user?.id||'guest'} account={user?.id||'guest'}/>;
}
function Studio({account}:{account:string}){
 const [vehicle,setVehicle]=useState('');
 useEffect(()=>{const id=new URLSearchParams(window.location.search).get('vehicle')??'';if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))setVehicle(id);if(new URLSearchParams(window.location.hash.slice(1)).has('build'))window.location.replace('/garage/studio/concept'+window.location.hash);},[]);
 return <main className="mx-auto max-w-6xl space-y-5 pb-24">
  <Link href="/garage" className="inline-flex min-h-11 items-center gap-2 text-sm text-zinc-400"><ArrowLeft className="h-4 w-4"/> Mon garage</Link>
  <header><p className="text-xs font-bold uppercase tracking-[.22em] text-orange-400">VROOQ STUDIO · Préversion</p><h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-5xl">Imagine ta prochaine évolution.</h1><p className="mt-2 text-sm text-zinc-400">Choisis ta voiture, explore le rendu 3D et retrouve les pièces de ton projet.</p></header>
  <StudioProductPicker account={account} vehicleContext={vehicle} onVehicleChange={setVehicle} renderPreview={car=><div className="space-y-3"><StudioPbrPreview key={car?.id??'demo'} vehicleName={car?car.make+' '+car.model+' '+car.year:''}/><div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-4"><div><p className="font-bold text-white">Ton modèle n’est pas encore disponible ?</p><p className="mt-1 text-xs text-zinc-400">Prépare une capture privée pour les futurs essais de reconstruction 3D.</p></div><Link href="/garage/studio/capture" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-orange-500/40 px-4 text-sm font-bold text-orange-300"><Camera className="h-4 w-4"/> Capturer ma voiture</Link></div></div>}/>
  <details className="rounded-xl border border-white/10 p-3"><summary className="cursor-pointer text-xs text-zinc-400">Anciens projets conceptuels</summary><Link href="/garage/studio/concept" className="inline-flex min-h-11 items-center text-sm text-orange-300">Retrouver mes anciennes créations locales</Link></details>
 </main>;
}
