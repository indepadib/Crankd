'use client';
import {useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {supabase} from '@/lib/supabase';
import {moneyMAD,partConditionLabel} from '@/lib/parts';
import {wheelSummary,type WheelSpecs} from '@/lib/wheel-specs';
import {resolveVariant,resolveVehicleAsset,evaluateProductPreview,STUDIO_REGISTRY} from '@/lib/studio-catalog';
import {StudioReviewedModel} from '@/components/StudioReviewedModel';

type Car={id:string;make:string;model:string;year:number};
type Spec={fuel_type:string|null;engine_code:string|null};
type Listing=Partial<WheelSpecs>&{id:string;title:string;category:string;price_mad:number;quantity:number;part_condition:string;part_brand:string|null;oem_reference:string|null;compatible_year_from:number|null;compatible_year_to:number|null;compatible_fuel:string|null;compatible_engine_code:string|null;city:string};
const CATEGORIES=[{id:'roues',label:'Jantes et pneus'},{id:'carrosserie',label:'Peinture et carrosserie'},{id:'interieur',label:'Habitacle'},{id:'accessoires',label:'Accessoires'},{id:'electricite',label:'Éclairage et électricité'}] as const;
const field='min-h-12 w-full rounded-xl border border-white/15 bg-[#242528] px-3 text-sm text-white';
const normal=(s:string|null|undefined)=>(s||'').trim().toLowerCase();

export function StudioProductPicker({account,vehicleContext,onVehicleChange}:{account:string;vehicleContext:string;onVehicleChange:(id:string)=>void}){
 const [cars,setCars]=useState<Car[]>([]);
 const [garageState,setGarageState]=useState<'loading'|'ready'|'error'>('loading');
 const [garageRetry,setGarageRetry]=useState(0);
 const [category,setCategory]=useState<string>('roues');
 const [listings,setListings]=useState<Listing[]>([]);
 const [listState,setListState]=useState<'idle'|'loading'|'ready'|'error'>('idle');
 const [loadedScope,setLoadedScope]=useState('');
 const [retry,setRetry]=useState(0);
 const [project,setProject]=useState<{vehicleId:string;items:Listing[]}>({vehicleId:'',items:[]});
 const car=cars.find(c=>c.id===vehicleContext);
 const scope=car?car.id+':'+category+':'+retry:'';
 const shortlist=garageState==='ready'&&car&&project.vehicleId===car.id?project.items:[];
 const [generation,setGeneration]=useState('');
 const [trim,setTrim]=useState('');
 const [market,setMarket]=useState('');
 const variant=car?resolveVariant({...car,generation,trim,market}):null;
 const asset=variant?resolveVehicleAsset(variant.id):null;
 const [previewListing,setPreviewListing]=useState<{scope:string;id:string}|null>(null);
 useEffect(()=>{
  let active=true;
  if(account==='guest'){setGarageState('ready');return;}
  setGarageState('loading');
  void (async()=>{
   try{const {data,error}=await supabase.from('vehicles').select('id,make,model,year').eq('owner_id',account).order('created_at',{ascending:false}).limit(100);
   if(!active)return;if(error)throw error;setCars((data||[]) as Car[]);setGarageState('ready');}
   catch{if(active){setCars([]);setGarageState('error');}}
  })();
  return()=>{active=false;};
 },[account,garageRetry]);
 useEffect(()=>{
  if(!car||garageState!=='ready')return;
  let active=true;
  setListState('loading');setLoadedScope(scope);setListings([]);
  void (async()=>{
   try{
    const [parts,spec]=await Promise.all([
      supabase.from('part_listings').select('id,title,category,price_mad,quantity,part_condition,part_brand,oem_reference,compatible_year_from,compatible_year_to,compatible_fuel,compatible_engine_code,city,wheel_kind,wheel_package,wheel_diameter_in,wheel_width_in,wheel_bolt_count,wheel_pcd_mm,wheel_offset_mm,wheel_center_bore_mm').eq('status','active').gt('quantity',0).eq('category',category).eq('compatible_make',car.make).eq('compatible_model',car.model).order('created_at',{ascending:false}).limit(80),
      supabase.from('vehicle_specs').select('fuel_type,engine_code').eq('vehicle_id',car.id).eq('owner_id',account).maybeSingle()
    ]);
    if(!active)return;if(parts.error||spec.error)throw parts.error||spec.error;
    const details=spec.data as Spec|null;
    const matched=((parts.data||[]) as Listing[]).filter(p=>
     (!p.compatible_year_from||car.year>=p.compatible_year_from)&&(!p.compatible_year_to||car.year<=p.compatible_year_to)&&
     (!p.compatible_fuel||(normal(details?.fuel_type)===normal(p.compatible_fuel)))&&
     (!p.compatible_engine_code||(normal(details?.engine_code)===normal(p.compatible_engine_code)))&&
     p.price_mad!==null&&Number.isFinite(Number(p.price_mad))&&Number(p.price_mad)>=0);
    setListings(matched);setListState('ready');
   }catch{if(active)setListState('error');}
  })();
  return()=>{active=false;};
 },[car?.id,car?.make,car?.model,car?.year,account,category,garageState,scope]);
 const shown=loadedScope===scope&&listState==='ready'?listings:[];
 const previewProduct=previewListing?.scope===scope&&category==='roues'&&shown.some(p=>p.id===previewListing.id)&&evaluateProductPreview(variant?.id??null,previewListing.id,'wheels').state==='ready'?STUDIO_REGISTRY.products.find(p=>p.listingId===previewListing.id&&p.slot==='wheels'):undefined;
 const selected=useMemo(()=>new Set(shortlist.map(p=>p.id)),[shortlist]);
 const total=shortlist.reduce((sum,p)=>sum+Number(p.price_mad),0);
 const chooseCar=(id:string)=>{onVehicleChange(id);setProject({vehicleId:id,items:[]});setGeneration('');setTrim('');setMarket('');};
 const toggleListing=(listing:Listing)=>{if(!car||garageState!=='ready'||loadedScope!==scope||listState!=='ready')return;setProject(prev=>{const items=prev.vehicleId===car.id?prev.items:[];return {vehicleId:car.id,items:items.some(x=>x.id===listing.id)?items.filter(x=>x.id!==listing.id):[...items,listing]};});};
 const removeListing=(id:string)=>setProject(prev=>({...prev,items:prev.items.filter(x=>x.id!==id)}));
 const marketHref='/marketplace/parts?'+new URLSearchParams({category,...(car?{vehicle:car.id}:{})}).toString();
 const quoteHref='/marketplace/parts/request'+(car?'?vehicle='+encodeURIComponent(car.id):'');
 return <section className="space-y-5 rounded-3xl border border-white/10 bg-[#1b1d21] p-5 sm:p-7">
  <header><p className="text-xs font-bold uppercase tracking-widest text-orange-400">VROOQ · Shop My Build</p><h2 className="mt-2 text-2xl font-black text-white">Les vraies pièces de ton projet</h2><p className="mt-2 text-sm leading-6 text-zinc-400">Sélectionne ta voiture et retrouve les annonces réelles. Les pièces ci-dessous ne sont pas encore liées à une géométrie 3D spécifique : les styles de la maquette restent indicatifs.</p></header>
  {account==='guest'?<Link href="/login" className="inline-flex min-h-11 items-center rounded-xl bg-orange-500 px-4 font-bold text-black">Se connecter pour choisir une voiture</Link>:garageState==='loading'?<p role="status" className="text-sm text-zinc-400">Chargement de tes véhicules…</p>:garageState==='error'?<div role="alert" className="text-sm text-amber-200">Garage indisponible. <button type="button" onClick={()=>setGarageRetry(n=>n+1)} className="min-h-11 underline">Réessayer</button></div>:cars.length?<label className="block text-sm font-bold text-white">Véhicule du garage<select className={field+' mt-2'} value={car?.id||''} onChange={e=>chooseCar(e.target.value)}><option value="">Choisir un véhicule</option>{cars.map(c=><option key={c.id} value={c.id}>{c.make} {c.model} · {c.year}</option>)}</select></label>:<Link href="/garage/add" className="inline-flex min-h-11 items-center text-sm font-bold text-orange-300">Ajouter ma voiture</Link>}
  {car&&garageState==='ready'&&<div key={car.id} className="space-y-3 rounded-2xl border border-white/10 p-4"><h3 className="font-bold text-white">Identifier la version exacte</h3><p className="text-xs text-zinc-400">Détails déclaratifs, non enregistrés. Aucun modèle exact n'est substitué à une maquette sans preuve.</p><div className="grid gap-3 sm:grid-cols-3"><label className="text-xs text-zinc-300">Génération<input className={field+' mt-1'} value={generation} maxLength={80} onChange={e=>setGeneration(e.target.value)} placeholder="Ex. code génération"/></label><label className="text-xs text-zinc-300">Finition<input className={field+' mt-1'} value={trim} maxLength={80} onChange={e=>setTrim(e.target.value)} placeholder="Finition constructeur"/></label><label className="text-xs text-zinc-300">Marché d'origine<input className={field+' mt-1'} value={market} maxLength={80} onChange={e=>setMarket(e.target.value)} placeholder="Ex. Maroc"/></label></div><p role="status" className="text-xs text-amber-200">{asset?'Actif référencé ; inspection 3D disponible si le format est pris en charge.':variant?'Version identifiée ; maquette licenciée non disponible.':'Version exacte non confirmée dans le registre. Aperçu conceptuel uniquement.'}</p></div>}
  {asset&&garageState==='ready'&&<><StudioReviewedModel key={asset.id+':'+asset.version+':'+asset.sha256+':'+(previewProduct?.id??'stock')+':'+(previewProduct?.version??'')} asset={asset} product={previewProduct}/>{previewProduct&&<button type="button" onClick={()=>setPreviewListing(null)} className="min-h-11 text-sm font-bold text-orange-300">Revenir au modèle de départ</button>}</>}
  <div className="flex flex-wrap gap-2">{CATEGORIES.map(c=><button type="button" key={c.id} aria-pressed={category===c.id} onClick={()=>setCategory(c.id)} className={'min-h-11 rounded-xl border px-3 text-xs font-semibold '+(category===c.id?'border-orange-400 bg-orange-500/10 text-orange-200':'border-white/10 text-zinc-300')}>{c.label}</button>)}</div>
  {!car?<p className="text-sm text-zinc-400">Choisis ta voiture pour filtrer les annonces selon les caractéristiques déclarées par les vendeurs.</p>:loadedScope!==scope||listState==='loading'?<p role="status" className="text-sm text-zinc-400">Recherche des annonces…</p>:listState==='error'?<div role="alert" className="text-sm text-amber-200">Impossible de vérifier les annonces. <button type="button" onClick={()=>setRetry(n=>n+1)} className="min-h-11 underline">Réessayer</button></div>:shown.length?<div className="grid gap-3 sm:grid-cols-2">{shown.map(p=><article key={p.id} className="space-y-3 rounded-2xl border border-white/10 p-4"><div className="flex flex-wrap justify-between gap-2"><h3 className="font-bold text-white">{p.title}</h3><p className="font-black text-orange-300">{moneyMAD(Number(p.price_mad))}</p></div><p className="text-xs text-zinc-400">{p.city} · {partConditionLabel(p.part_condition)} · stock annoncé {p.quantity}</p>{p.oem_reference&&<p className="text-xs text-zinc-400">Réf. : {p.oem_reference}</p>}{category==='roues'&&wheelSummary(p)&&<p className="text-xs text-zinc-300">Déclaré : {wheelSummary(p)}</p>}{category==='roues'&&<div className="text-xs text-zinc-400">{evaluateProductPreview(variant?.id??null,p.id,'wheels').state==='ready'?<button type="button" onClick={()=>setPreviewListing({scope,id:p.id})} className="min-h-11 font-bold text-orange-300">Essayer cette pièce en 3D</button>:evaluateProductPreview(variant?.id??null,p.id,'wheels').reason}</div>}<div className="flex flex-wrap gap-2"><button type="button" aria-pressed={selected.has(p.id)} onClick={()=>toggleListing(p)} className="min-h-11 rounded-xl border border-white/20 px-3 text-xs font-bold text-white">{selected.has(p.id)?'Retirer du projet':'Ajouter au projet'}</button><Link href={'/marketplace/parts/'+encodeURIComponent(p.id)} className="inline-flex min-h-11 items-center rounded-xl bg-orange-500 px-3 text-xs font-bold text-black">Voir / demander commande</Link></div></article>)}</div>:<div className="rounded-xl border border-dashed border-white/15 p-4"><p className="text-sm text-zinc-300">Aucune annonce correspondante dans les résultats chargés.</p><Link href={quoteHref} className="mt-2 inline-flex min-h-11 items-center text-sm font-bold text-orange-300">Demander un devis</Link></div>}
  {shortlist.length>0&&<div className="space-y-3 rounded-2xl border border-orange-500/25 bg-orange-500/[.05] p-4"><div className="flex justify-between gap-2"><h3 className="font-bold text-white">Mon projet · {shortlist.length} annonce(s)</h3><span className="font-black text-orange-300">{moneyMAD(total)}</span></div>{shortlist.map(p=><div key={p.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2"><span className="text-sm text-white">{p.title}</span><div className="flex gap-2"><Link href={'/marketplace/parts/'+encodeURIComponent(p.id)} className="inline-flex min-h-11 items-center text-xs font-bold text-orange-300">Commander</Link><button type="button" onClick={()=>removeListing(p.id)} className="min-h-11 text-xs text-zinc-400">Retirer</button></div></div>)}<p className="text-xs text-zinc-400">Total indicatif des prix affichés, une unité d’annonce chacune. Quantité nécessaire, stock, prix, frais de pose et livraison à confirmer. Liste temporaire, pas un panier transactionnel.</p></div>}
  <div className="flex flex-wrap gap-3"><Link href={marketHref} className="inline-flex min-h-11 items-center rounded-xl border border-white/15 px-4 text-sm font-bold text-white">Voir le catalogue</Link><Link href={quoteHref} className="inline-flex min-h-11 items-center rounded-xl border border-orange-500/30 px-4 text-sm font-bold text-orange-300">Demander des devis</Link></div>
  <p className="text-xs leading-5 text-zinc-500">Filtre conservateur sur 80 annonces récentes maximum par catégorie, marque et modèle exacts, puis année et caractéristiques disponibles. Ni certification de montage, ni correspondance 3D avec la référence commerciale. Commande pilote : confirmation par vendeur, pas de débit automatique.</p>
 </section>;
}
