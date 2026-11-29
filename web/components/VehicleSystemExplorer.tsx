'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { MAINTENANCE_RULES } from '@/lib/maintenance';

type Vehicle = {id:string;make:string;model:string;year:number};
type Entry = {id:string;title:string;service_code:string|null;occurred_at:string;odometer_reading:number|null;odometer_unit:string|null};
const SYSTEMS = [
  {id:'engine',label:'Moteur',groups:['Moteur','Filtres','Distribution','Refroidissement','Fluides','Allumage','Injection'],category:'moteur',x:160,y:78,description:'Entretien du moteur, filtration, distribution et refroidissement.'},
  {id:'brakes',label:'Freinage',groups:['Freinage'],category:'suspension',x:76,y:105,description:'Interventions documentées sur les freins et leurs composants.'},
  {id:'electrical',label:'Électricité',groups:['Électricité'],category:'electricite',x:244,y:105,description:'Batterie, démarrage et alternateur.'},
  {id:'transmission',label:'Transmission',groups:['Transmission'],category:'transmission',x:160,y:165,description:'Embrayage, boîte de vitesses et entretien associé.'},
  {id:'cabin',label:'Habitacle',groups:['Confort'],category:'interieur',x:160,y:225,description:'Confort et climatisation.'},
  {id:'chassis',label:'Train roulant',groups:['Train roulant'],category:'suspension',x:76,y:292,description:'Suspensions et roulements de roue.'},
  {id:'tires',label:'Roues et pneus',groups:['Pneus'],category:'roues',x:244,y:292,description:'Pneumatiques, géométrie et parallélisme.'},
  {id:'body',label:'Carrosserie',groups:['Carrosserie','Esthétique','Personnalisation'],category:'carrosserie',x:160,y:335,description:'Carrosserie, vitrage et soins esthétiques.'},
] as const;
const ruleByCode=new Map(MAINTENANCE_RULES.map(rule=>[rule.code,rule]));

export function VehicleSystemExplorer({vehicle,logs,onRecordMaintenance,recordingDisabled}:{vehicle:Vehicle;logs:Entry[];onRecordMaintenance:(code:string)=>void;recordingDisabled:boolean}) {
  const [systemId,setSystemId]=useState<string>('engine');
  const system=SYSTEMS.find(s=>s.id===systemId)||SYSTEMS[0];
  const indexed=useMemo(()=>{
    const out=new Map<string,Entry[]>();
    for(const entry of logs){
      const group=entry.service_code?ruleByCode.get(entry.service_code)?.group:undefined;
      const target=SYSTEMS.find(s=>group&&s.groups.some(g=>g===group));
      if(!target)continue;
      const list=out.get(target.id)||[];list.push(entry);out.set(target.id,list);
    }
    for(const list of out.values())list.sort((a,b)=>b.occurred_at.localeCompare(a.occurred_at));
    return out;
  },[logs]);
  const entries=indexed.get(system.id)||[];
  const rules=MAINTENANCE_RULES.filter(rule=>system.groups.some(group=>group===rule.group));
  const [chosenCode,setChosenCode]=useState('');
  const activeCode=rules.some(r=>r.code===chosenCode)?chosenCode:rules[0]?.code||'';
  const mapped=Array.from(indexed.values()).reduce((count,list)=>count+list.length,0);
  return <section className="space-y-5 rounded-3xl border border-white/10 bg-[#191a1c] p-5 sm:p-7" aria-label="Explorateur des systèmes du véhicule">
    <header><p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-400">VROOQ · Vehicle Twin / V1</p><h2 className="mt-2 text-2xl font-black text-white">Explore les systèmes de ta voiture</h2><p className="mt-2 text-sm leading-6 text-zinc-400">{vehicle.make} {vehicle.model} · {vehicle.year}. Sélectionne un système pour retrouver les entretiens enregistrés et rechercher des pièces.</p></header>
    <div className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div className="space-y-3">
        <div className="relative mx-auto max-w-[320px] rounded-2xl border border-white/10 bg-[#101114] p-2">
          <svg viewBox="0 0 320 400" className="h-auto w-full" role="img" aria-label="Schéma générique de huit systèmes automobiles, non spécifique au modèle">
            <g fill="none" stroke="#52525b" strokeWidth="2"><rect x="99" y="46" width="122" height="308" rx="43" fill="#1b2027"/><path d="M113 143 Q160 112 207 143 L207 252 Q160 280 113 252 Z" fill="#252932"/><rect x="82" y="83" width="24" height="54" rx="8"/><rect x="214" y="83" width="24" height="54" rx="8"/><rect x="82" y="264" width="24" height="54" rx="8"/><rect x="214" y="264" width="24" height="54" rx="8"/><path d="M160 92 V315 M106 110 H214 M106 290 H214" strokeDasharray="4 5"/></g>
            {SYSTEMS.map((item,i)=><g key={item.id}><circle cx={item.x} cy={item.y} r={item.id===system.id?19:14} fill={item.id===system.id?'#f97316':'#2b3039'} stroke={item.id===system.id?'#ffb780':'#71717a'} strokeWidth="2"/><text x={item.x} y={item.y+4} fill={item.id===system.id?'#111827':'#e4e4e7'} fontSize="12" fontWeight="700" textAnchor="middle">{i+1}</text></g>)}
            <text x="160" y="25" fill="#a1a1aa" textAnchor="middle" fontSize="12">Avant (illustration)</text><text x="160" y="382" fill="#a1a1aa" textAnchor="middle" fontSize="12">Arrière</text>
          </svg>
        </div>
        <div className="grid grid-cols-2 gap-2">{SYSTEMS.map((item,i)=><button key={item.id} type="button" aria-pressed={system.id===item.id} onClick={()=>{setSystemId(item.id);setChosenCode('');}} className={'flex min-h-12 items-center gap-2 rounded-xl border p-2 text-left text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-300 '+(system.id===item.id?'border-orange-500/50 bg-orange-500/10 text-orange-200':'border-white/10 text-zinc-300')}><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10">{i+1}</span><span className="flex-1">{item.label}</span><span className="tabular-nums text-zinc-400" aria-label={(indexed.get(item.id)?.length||0)+' interventions'}>{indexed.get(item.id)?.length||0}</span></button>)}</div>
        <p className="text-xs text-zinc-500">Schéma de repérage conceptuel : il ne représente pas l’implantation mécanique exacte de ton modèle.</p>
      </div>
      <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.025] p-4">
        <div aria-live="polite"><p className="text-xs text-orange-300">Système sélectionné</p><h3 className="mt-1 text-xl font-black text-white">{system.label}</h3><p className="mt-2 text-sm text-zinc-400">{system.description}</p><p className="mt-4 text-sm font-semibold text-white">{entries.length} intervention(s) dans l’historique chargé</p></div>
        {entries.length?<div className="space-y-2">{entries.slice(0,3).map(entry=><article key={entry.id} className="rounded-xl border border-white/10 p-3"><p className="text-sm font-bold text-white">{entry.title}</p><p className="mt-1 text-xs text-zinc-400">{new Date(entry.occurred_at).toLocaleDateString('fr-MA',{timeZone:'Africa/Casablanca'})}{entry.odometer_unit==='km'&&entry.odometer_reading!==null?' · '+Number(entry.odometer_reading).toLocaleString('fr-MA')+' km':''}</p></article>)}{entries.length>3&&<a href="#garage-maintenance" className="inline-flex min-h-11 items-center text-xs font-bold text-orange-300">Voir tout l’historique</a>}</div>:<p className="text-sm text-zinc-400">Aucune intervention classée dans ce système parmi les entrées chargées. Cela ne signifie pas que le système est en bon ou mauvais état.</p>}
        <label className="block text-sm font-semibold text-zinc-200">Intervention à enregistrer<select value={activeCode} onChange={e=>setChosenCode(e.target.value)} className="mt-2 w-full rounded-xl border border-white/15 bg-[#242528] px-3 py-3 text-sm text-white">{rules.map(rule=><option key={rule.code} value={rule.code}>{rule.label}</option>)}</select></label>
        <a href="#garage-maintenance" onClick={()=>{if(!recordingDisabled&&activeCode)onRecordMaintenance(activeCode);}} className="flex min-h-11 items-center justify-center rounded-xl bg-orange-500 px-3 text-center text-sm font-bold text-black">{recordingDisabled?'Voir le formulaire en cours':'Enregistrer une intervention'}</a>
        <Link href={'/marketplace/parts?vehicle='+encodeURIComponent(vehicle.id)+'&category='+encodeURIComponent(system.category)} className="flex min-h-11 items-center justify-center rounded-xl border border-white/20 px-3 text-center text-sm font-bold text-white">Chercher des pièces de ce système</Link>
      </div>
    </div>
    <p className="text-xs leading-5 text-zinc-500">{mapped} intervention(s) rattachée(s) aux huit systèmes sur {logs.length} chargées. Les autres restent dans l’historique. Ni télémétrie en direct, ni diagnostic de panne, ni certification de compatibilité.</p>
  </section>;
}
