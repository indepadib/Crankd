'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,Camera} from 'lucide-react';
import {useAuth} from '@/context/AuthProvider';
import {StudioProductPicker} from '@/components/StudioProductPicker';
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
  <header><p className="text-xs font-bold uppercase tracking-[.22em] text-orange-400">VROOQ STUDIO</p><h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-5xl">Prépare ton projet auto.</h1><p className="mt-2 text-sm text-zinc-400">Choisis un véhicule de ton garage pour rechercher des pièces selon les informations déclarées. Aucun modèle 3D exact n’est affiché sans maquette validée pour la version sélectionnée.</p></header>
  <Link href="/garage/studio/pilote-clio" className="inline-flex min-h-11 items-center rounded-xl border border-orange-500/35 px-4 text-sm font-bold text-orange-300">Voir le pilote Renault Clio V</Link>
  <StudioProductPicker account={account} vehicleContext={vehicle} onVehicleChange={setVehicle} renderPreview={car=><div className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-4"><div><p className="font-bold text-white">2 · Scan Lab : dossier photo</p><p className="mt-1 text-xs text-zinc-400">Photographie {" "}{car?car.make+' '+car.model+' '+car.year:'ton véhicule'} sous plusieurs angles. Exporte un dossier photo local. Le Scan Lab ne reconnaît ni ne reconstruit le véhicule.</p></div><Link href={car?{pathname:"/garage/studio/capture",query:{make:car.make,model:car.model,year:String(car.year)}}:"/garage/studio/capture"} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-orange-500/40 px-4 text-sm font-bold text-orange-300"><Camera className="h-4 w-4"/> Ouvrir le guide photo</Link></div></div>}/>
  <details className="rounded-xl border border-white/10 p-3"><summary className="cursor-pointer text-xs text-zinc-400">Concept Lab · Maquette 3D générique</summary><Link href="/garage/studio/concept" className="inline-flex min-h-11 items-center text-sm text-orange-300">Personnaliser une maquette de démonstration</Link></details>
 </main>;
}
