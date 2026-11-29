'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, Gauge, Wallet, ClipboardList, ShieldCheck } from 'lucide-react';
import { MAINTENANCE_RULES } from '@/lib/maintenance';

type Entry = { id:string; title:string; service_code:string|null; occurred_at:string; cost_amount:number|null; cost_currency:string|null; odometer_reading:number|null; odometer_unit:string|null; next_due_km:number|null };
type Vehicle = {id:string;make:string;model:string;year:number};
const number=(n:number)=>n.toLocaleString('fr-MA');
const date=(d:string)=>new Date(d).toLocaleDateString('fr-MA',{timeZone:'Africa/Casablanca'});
const valid=(v:unknown)=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))&&Number(v)>=0;
const money=(amount:number,currency:string)=>{try{return new Intl.NumberFormat('fr-MA',{style:'currency',currency,maximumFractionDigits:2}).format(amount);}catch{return number(amount)+' '+currency;}};

export function CarPassport({vehicle,logs,onRecordMaintenance,recordingDisabled}:{vehicle:Vehicle;logs:Entry[];onRecordMaintenance:(code:string)=>void;recordingDisabled:boolean}) {
  const [currentKm,setCurrentKm]=useState('');
  const [weeklyKm,setWeeklyKm]=useState('');
  const [planningHorizon,setPlanningHorizon]=useState(12);
  const [expensePeriod,setExpensePeriod]=useState<'all'|'year'>('all');
  const [expenseCurrency,setExpenseCurrency]=useState('');
  const metrics=useMemo(()=>{
    const sorted=[...logs].sort((a,b)=>b.occurred_at.localeCompare(a.occurred_at));
    const latestKm=sorted.find(l=>l.odometer_unit==='km'&&valid(l.odometer_reading));
    const totals=new Map<string,number>();
    let knownCosts=0,unknownCurrency=0;
    for(const l of sorted){
      if(!valid(l.cost_amount))continue;
      const currency=l.cost_currency?.trim().toUpperCase();
      if(!currency){unknownCurrency++;continue;}
      totals.set(currency,(totals.get(currency)||0)+Number(l.cost_amount));knownCosts++;
    }
    const latestByService=new Map<string,Entry>();
    for(const l of sorted)if(l.service_code&&!latestByService.has(l.service_code))latestByService.set(l.service_code,l);
    const due=[...latestByService.values()].filter(l=>l.odometer_unit==='km'&&valid(l.next_due_km)&&valid(l.odometer_reading)&&Number(l.next_due_km)>Number(l.odometer_reading)).sort((a,b)=>Number(a.next_due_km)-Number(b.next_due_km));
    return {sorted,latestKm,totals,knownCosts,unknownCurrency,due};
  },[logs]);
  const expenses=useMemo(()=>{
    const localYear=new Intl.DateTimeFormat('en',{year:'numeric',timeZone:'Africa/Casablanca'}).format(new Date());
    const entries=metrics.sorted.filter(l=>expensePeriod==='all'||(Number.isFinite(Date.parse(l.occurred_at))&&new Intl.DateTimeFormat('en',{year:'numeric',timeZone:'Africa/Casablanca'}).format(new Date(l.occurred_at))===localYear));
    const currencies=new Map<string,Map<string,number>>();
    let excluded=0;
    for(const l of entries){
      const code=l.cost_currency?.trim().toUpperCase();
      if(!valid(l.cost_amount)||!code){excluded++;continue;}
      const group=MAINTENANCE_RULES.find(rule=>rule.code===l.service_code)?.group||'Non classé';
      const groups=currencies.get(code)||new Map<string,number>();
      groups.set(group,(groups.get(group)||0)+Number(l.cost_amount));currencies.set(code,groups);
    }
    return {currencies,excluded,count:entries.length,localYear};
  },[metrics.sorted,expensePeriod]);
  const currency=expenses.currencies.has(expenseCurrency)?expenseCurrency:[...expenses.currencies.keys()].sort()[0]||'';
  const groups=[...(expenses.currencies.get(currency)||new Map<string,number>())].sort((a,b)=>b[1]-a[1]);
  const expenseTotal=groups.reduce((sum,row)=>sum+row[1],0);
  const inputKm=currentKm.trim()&&/^\d+$/.test(currentKm.trim())&&Number.isSafeInteger(Number(currentKm))?Number(currentKm):null;
  const invalidKm=currentKm!==''&&(inputKm===null||(metrics.latestKm&&inputKm<Number(metrics.latestKm.odometer_reading)));
  const comparisonKm=invalidKm?null:inputKm;
  const weeklyDistance=weeklyKm.trim()&&/^\d+$/.test(weeklyKm.trim())&&Number.isSafeInteger(Number(weeklyKm))&&Number(weeklyKm)>0?Number(weeklyKm):null;
  const planning=metrics.due.map(log=>{
    const due=Number(log.next_due_km),recorded=Number(log.odometer_reading);
    const remaining=comparisonKm===null?null:due-comparisonKm;
    const weeks=remaining!==null&&remaining>0&&weeklyDistance!==null?remaining/weeklyDistance:null;
    const progress=comparisonKm===null?null:Math.min(100,Math.max(0,(comparisonKm-recorded)/(due-recorded)*100));
    return {log,remaining,weeks,progress};
  });
  const reached=planning.filter(p=>p.remaining!==null&&p.remaining<=0).length;
  const withinHorizon=planning.filter(p=>p.weeks!==null&&p.weeks<=planningHorizon).length;
  return <section aria-label="Passeport automobile" className="space-y-5 rounded-3xl border border-orange-500/25 bg-[#191a1c] p-5 sm:p-7">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-400">VROOQ · Car Passport</p><h2 className="mt-2 text-2xl font-black text-white">{vehicle.make} {vehicle.model} · {vehicle.year}</h2><p className="mt-2 text-sm text-zinc-400">Ton carnet de bord privé, à partir des entretiens que tu as réellement enregistrés.</p></div>
      <span className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs text-zinc-300"><ShieldCheck className="h-4 w-4"/> Privé · non certifié</span>
    </header>
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><Gauge className="h-5 w-5 text-orange-400"/><p className="mt-3 text-xs text-zinc-400">Dernier relevé enregistré</p><p className="mt-1 text-xl font-bold text-white">{metrics.latestKm?number(Number(metrics.latestKm.odometer_reading))+' km':'Non renseigné'}</p>{metrics.latestKm&&<p className="mt-1 text-xs text-zinc-400">Le {date(metrics.latestKm.occurred_at)}</p>}</div>
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><Wallet className="h-5 w-5 text-orange-400"/><p className="mt-3 text-xs text-zinc-400">Dépenses documentées</p>{metrics.totals.size?[...metrics.totals].map(([currency,value])=><p key={currency} className="mt-1 text-xl font-bold text-white">{money(value,currency)}</p>):<p className="mt-1 text-sm font-bold text-white">Aucun coût renseigné</p>}<p className="mt-1 text-xs text-zinc-400">{metrics.knownCosts} coût(s) avec devise sur {logs.length} intervention(s){metrics.unknownCurrency?' · '+metrics.unknownCurrency+' sans devise exclu(s)':''}</p></div>
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><ClipboardList className="h-5 w-5 text-orange-400"/><p className="mt-3 text-xs text-zinc-400">Interventions affichées</p><p className="mt-1 text-xl font-bold text-white">{logs.length}</p><p className="mt-1 text-xs text-zinc-400">{metrics.sorted[0]?'Dernière : '+date(metrics.sorted[0].occurred_at):'Aucun entretien enregistré'}</p></div>
    </div>
    <div className="space-y-4 rounded-2xl border border-white/10 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-orange-400">VROOQ LifeCost</p><h3 className="mt-1 font-bold text-white">Où passent tes dépenses ?</h3><p className="mt-1 text-xs text-zinc-400">Entretien, réparation et autres interventions enregistrées. Hors carburant, assurance et achat du véhicule.</p></div><div className="flex rounded-xl border border-white/10 p-1"><button type="button" aria-pressed={expensePeriod==='all'} onClick={()=>setExpensePeriod('all')} className={'min-h-11 rounded-lg px-3 text-xs font-semibold '+(expensePeriod==='all'?'bg-orange-500 text-black':'text-zinc-300')}>Historique chargé</button><button type="button" aria-pressed={expensePeriod==='year'} onClick={()=>setExpensePeriod('year')} className={'min-h-11 rounded-lg px-3 text-xs font-semibold '+(expensePeriod==='year'?'bg-orange-500 text-black':'text-zinc-300')}>{expenses.localYear}</button></div></div>
      {groups.length?<>
        <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs text-zinc-400">Total documenté</p><p className="mt-1 text-2xl font-black tabular-nums text-white">{money(expenseTotal,currency)}</p></div>{expenses.currencies.size>1&&<label className="text-xs text-zinc-400">Devise<select value={currency} onChange={e=>setExpenseCurrency(e.target.value)} className="ml-2 rounded-lg border border-white/15 bg-[#242528] px-3 py-2 text-white">{[...expenses.currencies.keys()].sort().map(code=><option key={code} value={code}>{code}</option>)}</select></label>}</div>
        <div className="space-y-4">{groups.map(([label,amount])=><div key={label}><div className="flex justify-between gap-3 text-sm"><span className="text-zinc-300">{label}</span><span className="font-semibold tabular-nums text-white">{money(amount,currency)}</span></div><div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-orange-400" style={{width:(expenseTotal>0?amount/expenseTotal*100:0)+'%'}}/></div></div>)}</div>
      </>:<p className="text-sm text-zinc-400">Aucune dépense avec montant et devise pour cette période.</p>}
      <p className="text-xs text-zinc-400">{expenses.excluded} intervention(s) sur {expenses.count} sans coût exploitable. Les devises ne sont jamais additionnées entre elles.</p>
    </div>
    <div className="space-y-4 rounded-2xl border border-white/10 p-4">
      <header><p className="text-xs font-bold uppercase tracking-wider text-orange-400">VROOQ Maintenance Planner</p><h3 className="mt-1 flex items-center gap-2 font-bold text-white"><CalendarDays className="h-5 w-5 text-orange-400"/> Prépare tes prochains entretiens</h3><p className="mt-2 text-xs leading-5 text-zinc-400">Planification indicative basée sur les échéances que tu as saisies et ta distance hebdomadaire. Ce n'est pas un diagnostic ni un calendrier constructeur.</p></header>
      {planning.length?<>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-zinc-200">Kilométrage actuel (km)<input type="number" min={0} step={1} inputMode="numeric" value={currentKm} onChange={e=>setCurrentKm(e.target.value)} placeholder="Ex. 152000" className="mt-2 w-full rounded-xl border border-white/15 bg-[#242528] px-4 py-3 text-sm text-white"/></label>
          <label className="block text-sm font-semibold text-zinc-200">Distance hebdomadaire estimée (km)<input type="number" min={1} step={1} inputMode="numeric" value={weeklyKm} onChange={e=>setWeeklyKm(e.target.value)} placeholder="Ex. 250" className="mt-2 w-full rounded-xl border border-white/15 bg-[#242528] px-4 py-3 text-sm text-white"/></label>
        </div>
        {metrics.latestKm&&<button type="button" onClick={()=>setCurrentKm(String(metrics.latestKm?.odometer_reading??''))} className="min-h-11 text-left text-xs font-semibold text-orange-300 underline underline-offset-4">Simuler avec le dernier relevé : {number(Number(metrics.latestKm.odometer_reading))} km ({date(metrics.latestKm.occurred_at)})</button>}
        {invalidKm&&<p role="alert" className="text-xs text-amber-200">Le kilométrage doit être entier et au moins égal au dernier relevé connu.</p>}
        {weeklyKm!==''&&weeklyDistance===null&&<p role="alert" className="text-xs text-amber-200">Renseigne une distance hebdomadaire entière et positive.</p>}
        {comparisonKm!==null&&<div className="space-y-3 rounded-xl border border-white/10 bg-black/20 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-zinc-400">Horizon de planification</span><div className="flex gap-1">{[4,12,26].map(w=><button type="button" key={w} aria-pressed={planningHorizon===w} onClick={()=>setPlanningHorizon(w)} className={'min-h-11 rounded-lg px-3 text-xs font-bold '+(planningHorizon===w?'bg-orange-500 text-black':'text-zinc-300')}>{w} sem.</button>)}</div></div><div className="grid grid-cols-2 gap-3"><div><p className="text-xs text-zinc-400">Échéances atteintes</p><p className="mt-1 text-xl font-black text-white">{reached}</p></div><div><p className="text-xs text-zinc-400">À venir sous {planningHorizon} semaines</p><p className="mt-1 text-xl font-black text-white">{weeklyDistance===null?'—':withinHorizon}</p></div></div></div>}
        <div className="space-y-3">{planning.map(({log,remaining,weeks,progress})=>{
          const rule=MAINTENANCE_RULES.find(r=>r.code===log.service_code);
          const label=rule?.label||log.title;
          const status=remaining===null?'À comparer au compteur':remaining<=0?'Échéance déclarée atteinte ou dépassée':number(remaining)+' km restants';
          return <article key={log.id} className="space-y-3 rounded-xl border border-white/10 p-3">
            <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-sm font-bold text-white">{label}</p><p className="mt-1 text-xs text-zinc-400">Échéance déclarée : {number(Number(log.next_due_km))} km</p></div><span className={remaining!==null&&remaining<=0?'text-xs font-semibold text-amber-200':'text-xs font-medium text-zinc-300'}>{status}</span></div>
            {progress!==null&&<div className="space-y-1"><div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-white/10"><div className={'h-full rounded-full '+(progress>=100?'bg-amber-400':'bg-orange-400')} style={{width:progress+'%'}}/></div><p className="text-xs text-zinc-400">{Math.round(progress)} % de la distance saisie entre l'intervention et l'échéance</p></div>}
            {weeks!==null&&<p className="text-xs text-zinc-300">{weeks<1?'Moins d’une semaine':weeks>104?'Plus de deux ans':'Environ '+Math.ceil(weeks)+' semaine(s)'} au rythme indiqué. Estimation non garantie.</p>}
            <div className="flex flex-wrap gap-2">
              {rule&&<a href="#garage-maintenance" onClick={()=>{if(!recordingDisabled)onRecordMaintenance(rule.code);}} className="inline-flex min-h-11 items-center rounded-xl border border-white/20 px-3 text-xs font-bold text-white">{recordingDisabled?'Voir le formulaire d’entretien':'Enregistrer une intervention'}</a>}
              <Link href={'/marketplace/parts?vehicle='+encodeURIComponent(vehicle.id)} className="inline-flex min-h-11 items-center rounded-xl border border-orange-500/30 px-3 text-xs font-bold text-orange-300">Chercher des pièces</Link>
            </div>
          </article>;
        })}</div>
        <p className="text-xs text-zinc-400">Les deux valeurs de simulation ne sont pas sauvegardées ni envoyées à un tiers. Confirme les échéances avec ton carnet constructeur ou ton mécanicien.</p>
      </>:<div className="space-y-2 rounded-xl border border-dashed border-white/15 p-4"><p className="text-sm text-zinc-300">Aucune échéance kilométrique documentée pour l'instant.</p><a href="#garage-maintenance" className="inline-flex min-h-11 items-center text-sm font-bold text-orange-300">Ajouter un entretien et son échéance</a></div>}
    </div>
    <p className="text-xs leading-5 text-zinc-500">Calculs sur les 50 dernières interventions chargées au maximum ; les coûts manquants et les devises inconnues ne sont pas estimés. Ce carnet ne constitue ni un contrôle technique ni un historique certifié.</p>
  </section>;
}
