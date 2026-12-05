import Link from 'next/link';
import {CLIO_PILOT,CLIO_SYSTEMS,clioCaptureUrl} from '@/lib/studio-pilot-clio';

export default function ClioPilotPage(){
 return <main className="mx-auto max-w-5xl space-y-7 px-4 pb-20">
   <Link href="/garage/studio" className="inline-flex min-h-11 items-center text-orange-300">Retour au Studio</Link>
   <header className="space-y-3">
     <p className="text-xs font-black uppercase tracking-widest text-orange-400">VROOQ Studio · Pilote Maroc</p>
     <h1 className="text-4xl font-black text-white">Renault Clio V</h1>
     <p className="text-lg text-zinc-200">Authentic+ · 1,0 TCe 100 ch · CVT · année-modèle 2025</p>
     <p className="text-sm text-zinc-400">Référence de capture : Blanc Glacier et roues Tôle 16 Flexwheel, selon le configurateur marocain.</p>
     <a className="inline-flex min-h-11 items-center text-sm font-semibold text-orange-300" href={CLIO_PILOT.nationalSource}>Consulter le configurateur Renault Maroc</a>
   </header>
   <section aria-label="Statut des preuves" className="grid gap-3 md:grid-cols-3">
     {[
       ['Configuration','Documentée', 'Vérifier l’année-modèle et la finition sur la voiture physique.'],
       ['Scan extérieur','Pas encore réalisé', 'Le guide ouvre la capture photo, pas un aperçu 3D.'],
       ['Éclaté et pièces','À documenter', 'Aucun fichier constructeur ni montage certifié dans cette fiche.'],
     ].map(([label,status,detail])=><div key={label} className="rounded-2xl border border-white/10 bg-white/5 p-4"><h2 className="text-xs uppercase tracking-wider text-orange-300">{label}</h2><p className="mt-2 font-black text-white">{status}</p><p className="mt-2 text-xs leading-5 text-zinc-300">{detail}</p></div>)}
   </section>
   <Link href={clioCaptureUrl()} className="inline-flex min-h-12 items-center rounded-xl bg-orange-500 px-5 font-black text-black">Préparer la capture de cette configuration</Link>
   <section className="space-y-4">
     <h2 className="text-2xl font-black text-white">Plan des 16 groupes</h2>
     <p className="text-sm text-zinc-400">Cette liste organise le travail. Elle ne confirme ni les références OEM, ni les variantes de montage.</p>
     <ul className="grid gap-3 md:grid-cols-2">{CLIO_SYSTEMS.map(group=><li key={group.id} className="rounded-2xl border border-white/10 bg-[#1b1d21] p-4"><p className="text-xs uppercase tracking-wider text-orange-300">{group.kind}</p><h3 className="mt-2 text-base font-black text-white">{group.label}</h3><p className="mt-1 text-sm text-zinc-300">{group.elements}</p><p className="mt-3 text-xs leading-5 text-zinc-400">{group.capture}</p></li>)}</ul>
   </section>
 </main>;
}
