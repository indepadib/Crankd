'use client';
import {useState,useRef,useEffect} from 'react';
import Link from 'next/link';
import {supabase} from '@/lib/supabase';
import {moneyMAD} from '@/lib/parts';
import {projectBudget,type BudgetLine,type CurrentOffer} from '@/lib/studio-budget';

export function StudioProjectBudget({lines,onQuantity,onRemove}:{lines:BudgetLine[];onQuantity:(id:string,n:number)=>void;onRemove:(id:string)=>void}){
 const ids=lines.map(l=>l.listing.id).sort().join(',');
 const [snapshot,setSnapshot]=useState<{scope:string;checkedAt:string;offers:Map<string,CurrentOffer>}|null>(null);
 const [request,setRequest]=useState<{scope:string;state:'loading'|'error'}|null>(null);
 const revision=useRef(0);
 useEffect(()=>()=>{revision.current++;},[ids]);
 const verified=snapshot?.scope===ids?snapshot:null;
 const loading=request?.scope===ids&&request.state==='loading';
 const failed=request?.scope===ids&&request.state==='error';
 const budget=projectBudget(lines,verified?.offers);
 async function refresh(){
  if(loading||!ids)return;
  const seq=++revision.current;setRequest({scope:ids,state:'loading'});setSnapshot(null);
  try{
   const {data,error}=await supabase.from('part_listings').select('id,title,category,price_mad,quantity,wheel_package,status').in('id',ids.split(','));
   if(seq!==revision.current)return;
   if(error)throw error;
   setSnapshot({scope:ids,checkedAt:new Date().toISOString(),offers:new Map((data??[]).map(row=>[row.id,row as CurrentOffer]))});setRequest(null);
  }catch{if(seq===revision.current)setRequest({scope:ids,state:'error'});}
 }
 if(!lines.length)return null;
 return <section className="space-y-4 rounded-2xl border border-orange-500/25 bg-orange-500/[.05] p-4 sm:p-5" aria-label="Budget du projet">
  <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-orange-300">Mon projet</p><h3 className="mt-1 text-lg font-black text-white">{lines.length} référence(s)</h3><p className="mt-1 text-xs text-zinc-400">Pièces uniquement · hors montage et livraison</p></div><div className="text-right"><p className="text-xs text-zinc-400">Budget estimé</p><p className="text-2xl font-black text-orange-300">{budget.total===null?'À confirmer':moneyMAD(budget.total)}</p></div></div>
  <div className="space-y-3">{lines.map((line,i)=>{const p=line.listing,r=budget.results[i];return <article key={p.id} className="space-y-2 rounded-xl border border-white/10 bg-[#1b1d21] p-3">
   <div className="flex justify-between gap-3"><h4 className="text-sm font-bold text-white">{p.title}</h4><p className="shrink-0 text-sm font-bold text-white">{r.total===null?'—':moneyMAD(r.total)}</p></div>
   <div className="flex flex-wrap items-center gap-3"><label className="flex items-center gap-2 text-xs text-zinc-300">Unités de vente<select value={line.packages} onChange={e=>onQuantity(p.id,Number(e.target.value))} className="min-h-11 rounded-lg border border-white/10 bg-[#242528] px-3 text-white">{Array.from({length:Math.max(10,line.packages)},(_,n)=><option key={n+1} value={n+1}>{n+1}</option>)}</select></label>{r.wheels!==null&&<span className="text-xs text-zinc-300">{r.wheels} roue(s) / jante(s)</span>}</div>
   <p className={'text-xs '+(r.state==='available'?'text-zinc-300':'text-amber-200')}>{r.state==='unavailable'?'Annonce indisponible ou non accessible.':r.state==='changed'?'Conditionnement ou catégorie modifié : retire puis ajoute à nouveau la référence.':r.state==='invalid'?'Montant ou quantité à vérifier.':r.state==='insufficient'?'Stock annoncé insuffisant.':verified?'Quantité disponible lors de la vérification.':'Stock annoncé lors de la sélection, non revérifié.'}{r.priceChanged?' Prix mis à jour.':''}</p>
   <div className="flex flex-wrap gap-4"><Link href={'/marketplace/parts/'+encodeURIComponent(p.id)} className="inline-flex min-h-11 items-center text-xs font-bold text-orange-300">Voir / contacter le vendeur</Link><button type="button" onClick={()=>onRemove(p.id)} className="min-h-11 text-xs text-zinc-400">Retirer</button></div>
  </article>;})}</div>
  <button type="button" disabled={loading} onClick={()=>void refresh()} className="min-h-11 rounded-xl bg-orange-500 px-4 text-sm font-bold text-black disabled:opacity-50">{loading?'Vérification…':'Actualiser les prix et stocks'}</button>
  {failed&&<p role="alert" className="text-xs text-amber-200">Vérification impossible. Les montants affichés restent les estimations initiales.</p>}
  {verified&&<p role="status" className="text-xs text-zinc-400">Vérifié le {new Date(verified.checkedAt).toLocaleString('fr-MA',{timeZone:'Africa/Casablanca'})}. {budget.allAvailable?'Les quantités demandées étaient disponibles.':'Certaines références doivent être revues.'}</p>}
  <p className="text-xs leading-5 text-zinc-400">Liste de préparation, non panier transactionnel. La disponibilité peut changer et aucune réservation ni commande groupée ne sont créées. Pour plusieurs unités, confirme la quantité avec le vendeur. Le montage et la compatibilité restent à vérifier.</p>
 </section>;
}
