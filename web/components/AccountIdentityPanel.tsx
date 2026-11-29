'use client';
import {useEffect,useState} from 'react';
import {supabase} from '@/lib/supabase';
import {ShieldCheck,Mail,RefreshCw} from 'lucide-react';

type Account={id:string;email:string|null;confirmed:boolean;providers:string[];vehicles:number|null;posts:number|null;listings:number|null};
export function AccountIdentityPanel({accountId}:{accountId:string}){
 const [account,setAccount]=useState<Account|null>(null);
 const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading');
 const [retry,setRetry]=useState(0);
 useEffect(()=>{
  let active=true;
  setStatus('loading');setAccount(null);
  void (async()=>{
   try{
    const auth=await supabase.auth.getUser();
    const u=auth.data.user;
    if(!active)return;
    if(auth.error||!u||u.id!==accountId)throw Error('Session non vérifiée');
    // Each count is scoped to the authenticated UUID; errors are unknown, not zero.
    const counts=await Promise.allSettled([
      supabase.from('vehicles').select('id',{count:'exact',head:true}).eq('owner_id',u.id),
      supabase.from('posts').select('id',{count:'exact',head:true}).eq('author_id',u.id),
      supabase.from('part_listings').select('id',{count:'exact',head:true}).eq('seller_id',u.id)
    ]);
    if(!active)return;
    const count=(i:number)=>{const r=counts[i];return r.status==='fulfilled'&&!r.value.error?r.value.count??null:null;};
    const providers=Array.from(new Set((u.identities??[]).map(i=>i.provider).filter(p=>typeof p==='string')));
    setAccount({id:u.id,email:u.email??null,confirmed:!!u.email_confirmed_at,providers,vehicles:count(0),posts:count(1),listings:count(2)});
    setStatus('ready');
   }catch{if(active){setAccount(null);setStatus('error');}}
  })();
  return()=>{active=false;};
 },[accountId,retry]);
 return <section className="space-y-4 rounded-3xl border border-white/10 bg-[#1a1b1d] p-5" aria-label="Identité du compte">
  <div className="flex items-start gap-3"><ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-orange-400"/><div><h2 className="font-bold text-white">Mon compte VROOQ</h2><p className="mt-1 text-xs text-zinc-400">Informations privées. Vérifie que tes méthodes de connexion retrouvent le même compte.</p></div></div>
  {status==='loading'?<p role="status" className="text-sm text-zinc-400">Vérification auprès du serveur…</p>:status==='error'?<p role="alert" className="text-sm text-amber-200">Impossible de vérifier le compte. Réessaie sans recréer de profil.</p>:account&&account.id===accountId&&<>
   <div className="space-y-1 rounded-xl bg-white/[.04] p-3"><p className="flex items-center gap-2 text-xs text-zinc-400"><Mail className="h-4 w-4"/> E-mail enregistré</p><p className="break-all text-sm font-bold text-white">{account.email??'Non renseigné'}</p><p className="text-xs text-zinc-400">{account.confirmed?'E-mail confirmé':'Confirmation non établie'}</p></div>
   <div className="space-y-2"><h3 className="text-xs font-bold text-zinc-300">Identités associées</h3>{['email','google'].map(provider=><div key={provider} className="flex items-center justify-between gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm"><span className="text-white">{provider==='email'?'E-mail':'Google'}</span><span className={account.providers.includes(provider)?'text-emerald-300 text-xs':'text-zinc-400 text-xs'}>{account.providers.includes(provider)?'Associée':'Non détectée'}</span></div>)}<p className="text-xs text-zinc-400">Une identité e-mail associée ne confirme pas à elle seule la présence d’un mot de passe. Aucun lien automatique n’est forcé par cette page.</p></div>
   <div className="grid grid-cols-3 gap-2">{[{name:'Véhicules',n:account.vehicles},{name:'Posts',n:account.posts},{name:'Annonces',n:account.listings}].map(item=><div key={item.name} className="rounded-xl border border-white/10 p-2 text-center"><p className="text-xl font-black text-white">{item.n??'—'}</p><p className="text-[10px] text-zinc-400">{item.name}</p></div>)}</div>
   <p className="text-xs text-zinc-400">Ces compteurs reflètent les données enregistrées sur le serveur, pas les brouillons de cet appareil.</p>
   <details className="rounded-lg border border-white/10 p-3 text-xs text-zinc-400"><summary className="cursor-pointer font-semibold text-white">Identifiant technique du compte</summary><p className="mt-2 break-all font-mono">{account.id}</p><p className="mt-2">Compare cet identifiant après les deux types de connexion. Ne partage jamais ton mot de passe ni tes jetons de connexion.</p></details>
  </>}
  <button type="button" disabled={status==='loading'} onClick={()=>setRetry(n=>n+1)} className="flex min-h-11 items-center gap-2 text-xs font-bold text-orange-300 disabled:opacity-40"><RefreshCw className="h-4 w-4"/> Actualiser la vérification</button>
 </section>;
}
