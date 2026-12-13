'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CarFront, Check, Compass, Package, ShoppingBag, Store, UserRound, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthProvider';
import { useMembership } from '@/hooks/useMembership';
import { SubscriberCockpit } from '@/components/SubscriberCockpit';

type Snapshot = { vehicleCount:number|null; sellerActive:boolean|null; shopName:string; listingCount:number|null; loading:boolean; error:boolean };

export default function MySpacePage() {
  const {user} = useAuth();
  const audience = useMembership();
  if (audience === 'subscriber' && user) return <div className="mx-auto max-w-5xl pb-8"><SubscriberCockpit key={user.id} accountId={user.id} /></div>;
  return <MemberSpace />;
}

function MemberSpace() {
  const {user,session,loading:authLoading,authError} = useAuth();
  const [snapshot,setSnapshot] = useState<Snapshot>({vehicleCount:null,sellerActive:null,shopName:'',listingCount:null,loading:true,error:false});
  const [tab,setTab] = useState<'driver'|'merchant'>('driver');
  const [retry,setRetry]=useState(0);

  useEffect(()=>{
    if(!user || !session?.access_token || authError) return;
    let mounted=true;
    void (async()=>{
      try {
      const [cars,shop,listings]=await Promise.all([
        supabase.from('vehicles').select('id',{head:true,count:'exact'}).eq('owner_id',user.id),
        supabase.from('part_sellers').select('shop_name,status').eq('seller_id',user.id).maybeSingle(),
        supabase.from('part_listings').select('id',{head:true,count:'exact'}).eq('seller_id',user.id),
      ]);
      if(!mounted)return;
      setSnapshot({
        vehicleCount:cars.error?null:cars.count??null,
        sellerActive:shop.error?null:shop.data?.status==='active',
        shopName:shop.error?'':shop.data?.shop_name||'',
        listingCount:listings.error?null:listings.count??null,
        loading:false,
        error:!!(cars.error||shop.error||listings.error||cars.count===null||listings.count===null),
      });
      if(retry===0)setTab(shop.data?.status==='active'||user.user_metadata?.account_intent==='sell'?'merchant':'driver');
      }catch{if(mounted)setSnapshot({vehicleCount:null,sellerActive:null,shopName:'',listingCount:null,loading:false,error:true});}
    })();
    return()=>{mounted=false;};
  },[user,session?.access_token,authError,retry]);

  if(authLoading)return <div role="status" className="py-20 text-center text-sm text-zinc-400">Ouverture de ton espace…</div>;
  if(!user)return <div className="mx-auto max-w-xl space-y-5 py-10 text-center"><h1 className="text-2xl font-black text-white">Connecte-toi pour personnaliser VROOQ</h1><Link href="/login" className="inline-flex rounded-xl bg-orange-500 px-5 py-3 font-bold text-black">Se connecter</Link></div>;
  const actions = tab==='driver' ? [
    {number:'1',title:'Ajoute ta voiture',detail:'Avec les caractéristiques de ta carte grise marocaine.',href:snapshot.vehicleCount===0?'/garage/add':'/garage',done:(snapshot.vehicleCount??0)>0,button:snapshot.vehicleCount===0?'Ajouter ma voiture':'Mon garage'},
    {number:'2',title:'Trouve une pièce ou demande plusieurs devis',detail:'Catalogue ou demande de pièce aux vendeurs spécialisés.',href:'/marketplace/parts/request',done:false,button:'Demander un devis'},
    {number:'3',title:'Rejoins des passionnés',detail:'Découvre les clubs en lien avec ton véhicule.',href:'/communities',done:false,button:'Les clubs'},
  ] : [
    {number:'1',title:'Active ta boutique',detail:'Gratuit pendant le pilote, sans abonnement ni paiement réel.',href:'/marketplace/parts/sell',done:snapshot.sellerActive===true,button:'Ma boutique'},
    {number:'2',title:'Dépose une pièce',detail:'Photo, état et référence OEM, prix obligatoirement en DH.',href:'/marketplace/parts/new',done:(snapshot.listingCount??0)>0,button:'Publier une pièce'},
    {number:'3',title:'Réponds aux demandes de pièces',detail:'Définis tes catégories et envoie tes propres devis en dirhams.',href:'/marketplace/parts/inbox',done:false,button:'Boîte à devis'},
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-7 pb-20">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-400">VROOQ Maroc · Mon espace</p>
        <h1 className="text-3xl font-black text-white sm:text-4xl">Bienvenue {user.user_metadata?.first_name||user.user_metadata?.username||''}.</h1>
        <p className="max-w-xl text-sm leading-6 text-zinc-400">Ton compte fonctionne pour les deux usages. Choisis un espace ci-dessous pour retrouver directement les actions utiles.</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Choisir son espace VROOQ">
        <button type="button" onClick={()=>setTab('driver')} aria-pressed={tab==='driver'} className={'flex items-start gap-3 rounded-2xl border p-5 text-left '+(tab==='driver'?'border-orange-500/60 bg-orange-500/10':'border-white/10 bg-white/[0.03]')}>
          <CarFront className="mt-1 h-6 w-6 text-orange-400"/><span><strong className="block text-lg text-white">Mon Garage</strong><span className="mt-1 block text-xs leading-5 text-zinc-400">Automobiliste · pièces · clubs</span><span className="mt-2 block text-xs text-orange-300">{snapshot.loading?'Chargement…':snapshot.vehicleCount===null?'Nombre de véhicules indisponible':snapshot.vehicleCount+' voiture(s) enregistrée(s)'}</span></span>
        </button>
        <button type="button" onClick={()=>setTab('merchant')} aria-pressed={tab==='merchant'} className={'flex items-start gap-3 rounded-2xl border p-5 text-left '+(tab==='merchant'?'border-orange-500/60 bg-orange-500/10':'border-white/10 bg-white/[0.03]')}>
          <Store className="mt-1 h-6 w-6 text-orange-400"/><span><strong className="block text-lg text-white">Ma Boutique</strong><span className="mt-1 block text-xs leading-5 text-zinc-400">Vendeur · annonces · demandes</span><span className="mt-2 block text-xs text-orange-300">{snapshot.loading?'Chargement…':(snapshot.sellerActive===null?'Statut indisponible':snapshot.sellerActive?'Boutique active':'Boutique à activer')+' · '+(snapshot.listingCount===null?'Annonces indisponibles':snapshot.listingCount+' annonce(s)')}</span></span>
        </button>
      </div>
      {snapshot.error&&<div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/25 p-4 text-sm text-amber-200"><span>Certaines données de ton compte n’ont pas pu être chargées.</span><button type="button" disabled={snapshot.loading} onClick={()=>{setSnapshot(prev=>({...prev,loading:true,error:false}));setRetry(n=>n+1);}} className="min-h-11 rounded-lg border border-amber-400/30 px-3 font-bold">Réessayer</button></div>}
      <Link href="/feed" className="flex items-center justify-between gap-3 rounded-2xl border border-orange-500/30 bg-orange-500/10 p-5 text-white transition-colors hover:bg-orange-500/15"><span className="flex items-center gap-3"><Compass className="h-6 w-6 text-orange-400"/><span><strong className="block text-base">Ouvrir mon fil d’actualité</strong><span className="mt-1 block text-xs text-zinc-300">Publications, passionnés et communauté VROOQ</span></span></span><ArrowRight className="h-5 w-5 shrink-0 text-orange-400"/></Link>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-black text-white">{tab==='driver'?'Mes prochaines actions':'Mon parcours vendeur'}</h2><span className="text-xs text-zinc-400">{snapshot.loading?'Actualisation…':'Informations de mon compte'}</span></div>
        {actions.map(item=>(
          <div key={item.number} className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-[#1d1e20] p-4 sm:p-5">
            <div className={'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-black '+(item.done?'bg-emerald-400/10 text-emerald-300':'bg-orange-500/10 text-orange-300')}>{item.done?<Check className="h-5 w-5"/>:item.number}</div>
            <div className="min-w-[170px] flex-1"><p className="text-sm font-bold text-white">{item.title}</p><p className="mt-1 text-xs leading-5 text-zinc-400">{item.detail}</p></div>
            <Link href={item.href} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-xs font-bold text-white hover:border-orange-400/50">{item.button}<ArrowRight className="h-4 w-4"/></Link>
          </div>
        ))}
      </section>
      <div className="grid gap-3 sm:grid-cols-3">
        <Link href="/garage" className="flex items-center gap-2 rounded-xl border border-white/10 p-4 text-xs font-bold text-zinc-300 hover:text-white"><CarFront className="h-4 w-4"/> Garage</Link>
        <Link href="/marketplace/parts" className="flex items-center gap-2 rounded-xl border border-white/10 p-4 text-xs font-bold text-zinc-300 hover:text-white"><ShoppingBag className="h-4 w-4"/> Pièces</Link>
        <Link href="/feed" className="flex items-center gap-2 rounded-xl border border-white/10 p-4 text-xs font-bold text-zinc-300 hover:text-white"><Users className="h-4 w-4"/> Actualités</Link>
        <Link href="/profile" className="flex items-center gap-2 rounded-xl border border-white/10 p-4 text-xs font-bold text-zinc-300 hover:text-white"><UserRound className="h-4 w-4"/> Mon profil</Link>
      </div>
      <p className="flex items-start gap-2 text-xs leading-6 text-zinc-500"><Package className="mt-1 h-4 w-4 shrink-0"/> L’activation de la boutique ne signifie pas identité vérifiée. Les paiements et expéditions restent en préparation tant que les prestataires ne sont pas intégrés.</p>
    </div>
  );
}
