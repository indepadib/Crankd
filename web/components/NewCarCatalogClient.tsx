'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Check, GitCompareArrows, Search } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { cards, cardPath } from '@/lib/new-car-seo';
import { catalogCollator, indexVersions, loadMoroccoNewCars, selectCatalogModels } from '@/lib/new-car-catalog';
import type { Brand, Model, Version } from '@/lib/new-car-catalog';
import {
  catalogueKey, directoryBatchSize, directorySource, editionPrice, editionPriceLabel,
  newCarDirectoryHref, nextEditionSelection, preferredSegments, readNewCarDirectory,
} from '@/lib/new-car-directory';

const numberFormat=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:0});
const money=(n:number|null|undefined)=>n==null?'Tarif à compléter':numberFormat.format(n)+' DH';
const field='min-h-11 rounded-lg border border-white/15 bg-zinc-900 px-3 text-sm text-white focus:border-orange-400 focus:outline-none';

export default function NewCarCatalogClient() {
  const [open,setOpen]=useState(false);
  const [brands,setBrands]=useState<Brand[]>([]);
  const [models,setModels]=useState<Model[]>([]);
  const [versions,setVersions]=useState<Version[]>([]);
  const [loaded,setLoaded]=useState(false);
  const [error,setError]=useState(false);
  const [retry,setRetry]=useState(0);
  const [query,setQuery]=useState('');
  const [brand,setBrand]=useState('');
  const [segment,setSegment]=useState('');
  const [sort,setSort]=useState('brand');
  const [onlyPriced,setOnlyPriced]=useState(false);
  const [selected,setSelected]=useState<string[]>([]);
  const [limit,setLimit]=useState(directoryBatchSize);

  useEffect(()=>{
    const read=()=>{
      const values=readNewCarDirectory(window.location.search,window.location.hash);
      setOpen(values.enabled);
      setQuery(values.query);setBrand(values.brand);setSegment(values.segment);setOnlyPriced(values.onlyPriced);setSort(values.sort);
      setLimit(directoryBatchSize);
    };
    const timer=window.setTimeout(read,0);
    window.addEventListener('popstate', read);
    window.addEventListener('hashchange', read);
    return ()=>{window.clearTimeout(timer);window.removeEventListener('popstate',read);window.removeEventListener('hashchange',read);};
  },[]);

  useEffect(()=>{
    if(!open||loaded||error)return;
    let live=true;
    loadMoroccoNewCars(supabase).then(result=>{
      if(!live)return;
      setBrands(result.brands);
      setModels(result.models.map(m=>({...m,starting_price_mad:directorySource(m.starting_price_source_url,m.starting_price_verified_at)?editionPrice(m.starting_price_mad):null})));
      setVersions(result.versions.map(v=>({...v,price_mad:directorySource(v.source_url,v.verified_at)?editionPrice(v.price_mad):null})));
      setLoaded(true);
    }).catch(()=>{if(live)setError(true);});
    return()=>{live=false;};
  },[open,loaded,error,retry]);

  const brandNames=useMemo(()=>new Map(brands.map(b=>[b.id,b.name])),[brands]);
  const segments=useMemo(()=>[...new Set([...preferredSegments,...models.flatMap(m=>m.segment?[m.segment]:[])])].sort(catalogCollator.compare),[models]);
  const index=useMemo(()=>indexVersions(versions),[versions]);
  const brandId=brand?brands.find(b=>catalogueKey(b.name)===catalogueKey(brand))?.id??'unmatched':'all';
  const segmentMatch=segment?segments.find(s=>catalogueKey(s)===catalogueKey(segment))??segment:'Tous';
  const visible=useMemo(()=>selectCatalogModels(models,brandNames,index,
    {query,brand:brandId,segment:segmentMatch,sort,onlyPriced}),[models,brandNames,index,query,brandId,segmentMatch,sort,onlyPriced]);
  const compare=selected.flatMap(id=>{const v=versions.find(x=>x.id===id);return v?[v]:[];});

  function reset() {
    setQuery('');setBrand('');setSegment('');setOnlyPriced(false);setSort('brand');setLimit(directoryBatchSize);
  }
  function editionTitle(v:Version) {
    const model=models.find(m=>m.id===v.model_id);
    return [model?brandNames.get(model.brand_id):null,model?.name,v.name].filter(Boolean).join(' ');
  }
  const shareHref=newCarDirectoryHref({query,brand,segment,sort,onlyPriced});

  return <section aria-labelledby="directory-heading">
    <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-white/10 bg-zinc-900 p-5 sm:p-6">
      <div>
        <p className="text-xs font-black uppercase tracking-widest text-orange-300">Référentiel · en cours d’enrichissement</p>
        <h2 id="directory-heading" className="mt-2 text-2xl font-black">Catalogue complet</h2>
        <p className="mt-1 max-w-xl text-sm text-zinc-300">Explore toutes les marques, y compris les modèles dont le tarif ou les finitions restent à compléter. Les fiches mises en avant au-dessus sont celles qui ont une photo et un tarif sourcés.</p>
      </div>
      <button type="button" aria-expanded={open} aria-controls="directory-filters" onClick={()=>setOpen(value=>!value)} className="min-h-11 rounded-lg border border-orange-400/50 px-4 text-sm font-bold text-orange-200 hover:bg-orange-500/10">{open?'Replier le catalogue':'Ouvrir le catalogue et ses filtres'}</button>
    </div>
    {open && <div id="directory-filters" className="mt-4">
      <div className="grid gap-3 rounded-2xl border border-white/10 bg-zinc-950 p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto]">
        <label className="relative"><Search aria-hidden="true" size={17} className="pointer-events-none absolute left-3 top-3.5 text-zinc-400"/><input type="search" aria-label="Rechercher une marque, un modèle ou une version" value={query} onChange={event=>{setQuery(event.target.value);setLimit(directoryBatchSize)}} placeholder="Marque, modèle, finition…" className={field+' w-full pl-9'}/></label>
        <select aria-label="Marque" className={field} value={brandId==='unmatched'?brand:brands.find(b=>b.id===brandId)?.name??''} onChange={event=>{setBrand(event.target.value);setLimit(directoryBatchSize)}}>
          <option value="">Toutes les marques</option>{brand && brandId==='unmatched' && <option>{brand}</option>}
          {brands.map(b=><option key={b.id} value={b.name}>{b.name}</option>)}
        </select>
        <select aria-label="Segment" value={segmentMatch==='Tous'?'':segmentMatch} className={field} onChange={event=>{setSegment(event.target.value);setLimit(directoryBatchSize)}}>
          <option value="">Tous les segments</option>{segment && !segments.includes(segmentMatch) && <option>{segment}</option>}
          {segments.map(s=><option key={s}>{s}</option>)}
        </select>
        <button type="button" onClick={reset} className={field+' font-bold'}>Réinitialiser</button>
        <label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={onlyPriced} onChange={e=>{setOnlyPriced(e.target.checked);setLimit(directoryBatchSize)}} className="accent-orange-500"/> Tarif documenté uniquement</label>
        <label className="flex items-center gap-2 text-sm text-zinc-300">Trier
          <select className={field} value={sort} onChange={e=>{setSort(e.target.value);setLimit(directoryBatchSize)}}><option value="brand">Marque A–Z</option><option value="versions">Nombre de finitions</option><option value="price">Prix croissant</option></select>
        </label>
        <a className="inline-flex min-h-11 items-center text-sm font-bold text-orange-300 underline underline-offset-4" href={shareHref}>Lien vers ces filtres</a>
      </div>

      {!loaded ? (error ? <p role="alert" className="mt-4 text-sm text-amber-200">Impossible de vérifier le catalogue Maroc pour le moment. <button type="button" className="min-h-11 underline" onClick={()=>{setError(false);setRetry(n=>n+1)}}>Réessayer</button></p> : <p role="status" className="mt-4 text-sm text-zinc-400">Chargement du catalogue…</p>) : <>
        <p aria-live="polite" className="my-4 text-sm text-zinc-300">{visible.length} modèle{visible.length===1?'':'s'} correspondant{visible.length===1?'':'s'}{visible.length>limit?(' · '+limit+' affichés'):''}</p>
        {visible.length===0?<p className="rounded-xl border border-white/10 p-5 text-sm text-zinc-300">Aucun modèle publié pour ces filtres.</p>:
          <ul className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-zinc-900/60">
            {visible.slice(0,limit).map(m=>{
              const versions=index.byModel.get(m.id)??[];
              const card=cards.find(row=>row.brand===brandNames.get(m.brand_id)&&row.dbName===m.name);
              const modelSource=directorySource(m.starting_price_source_url,m.starting_price_verified_at);
              const price=m.starting_price_mad??index.minimumPrice.get(m.id);
              const priceEdition=m.starting_price_mad==null ? versions.find(v=>v.price_mad===price):undefined;
              const source=m.starting_price_mad!==null?modelSource:directorySource(priceEdition?.source_url??null,priceEdition?.verified_at??null);
              return <li key={m.id} className="px-4 py-4 sm:px-6">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <div><h3 className="font-black">{card?<Link className="underline underline-offset-4" href={cardPath(card)}>{card.label}</Link>:<>{brandNames.get(m.brand_id)} {m.name}</>}</h3><p className="text-xs text-zinc-400">{[m.segment,versions.length?versions.length+' finition(s) documentée(s)':'Finitions à compléter'].filter(Boolean).join(' · ')}</p></div>
                  <div className="text-sm text-zinc-200"><strong>{money(price)}</strong>{source&&<a className="ms-2 underline underline-offset-2" href={source}>Source du tarif</a>}</div>
                </div>
                {versions.length>0&&<details className="mt-3">
                  <summary className="min-h-11 cursor-pointer py-2 text-sm font-bold text-orange-300">Afficher les finitions de {m.name}</summary>
                  <ul className="space-y-2">
                    {versions.map(v=><li key={v.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-white/10 bg-black/25 p-3">
                      <div><p className="font-semibold">{v.name}</p><p className="text-xs text-zinc-400">{[v.model_year,v.engine,v.gearbox,v.fuel].filter(Boolean).join(' · ')||'Caractéristiques à compléter'}</p><p className="mt-1 text-sm">{money(v.price_mad)}{v.price_mad!==null?' · '+editionPriceLabel(v.price_type):''}</p></div>
                      <button type="button" aria-pressed={selected.includes(v.id)} aria-label={(selected.includes(v.id)?'Retirer du comparatif : ':'Ajouter au comparatif : ')+editionTitle(v)} disabled={v.price_mad===null||!selected.includes(v.id)&&selected.length>=3} onClick={()=>setSelected(old=>nextEditionSelection(old,v.id))} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/20 px-3 text-xs font-bold text-orange-200 disabled:opacity-40">
                        {selected.includes(v.id)?<Check aria-hidden="true" size={16}/>:<GitCompareArrows aria-hidden="true" size={16}/>}Comparer
                      </button>
                    </li>)}
                  </ul>
                </details>}
              </li>;
            })}
          </ul>}
        {visible.length>limit&&<button type="button" onClick={()=>setLimit(limit+directoryBatchSize)} className={field+' mt-4 font-bold'}>Voir {Math.min(directoryBatchSize,visible.length-limit)} modèles de plus</button>}
      </>}
    </div>}
    {compare.length>0&&<details className="fixed bottom-4 left-1/2 z-30 max-h-[78vh] w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 overflow-auto rounded-2xl border border-orange-500/35 bg-zinc-950 p-3 shadow-2xl">
      <summary className="min-h-11 cursor-pointer px-3 py-2 text-sm font-black text-orange-200">Comparer {compare.length}/3 finitions</summary>
      <p className="px-3 text-xs text-zinc-300">Un prix showroom et un prix clé en main ne couvrent pas forcément les mêmes frais.</p>
      <div className="overflow-x-auto">
        <table className="mt-2 w-full border-collapse text-left text-xs">
          <thead><tr className="border-b border-white/15"><th scope="col" className="p-3">Finition</th><th scope="col" className="p-3">Prix et périmètre</th><th scope="col" className="p-3">Motorisation</th></tr></thead>
          <tbody>{compare.map(v=>{
            const source=directorySource(v.source_url,v.verified_at);
            return <tr key={v.id} className="border-b border-white/10"><th scope="row" className="p-3 font-bold">{editionTitle(v)}</th><td className="p-3">{money(v.price_mad)} · {editionPriceLabel(v.price_type)} {source&&<a className="underline" href={source}>Source <ArrowUpRight aria-hidden="true" size={12} className="inline"/></a>}</td><td className="p-3">{[v.fuel,v.power_hp?v.power_hp+' ch':null,v.gearbox].filter(Boolean).join(' · ')||'Non renseignée'}</td></tr>;
          })}</tbody>
        </table>
      </div>
      <button type="button" onClick={()=>setSelected([])} className="min-h-11 px-3 text-xs text-zinc-300 underline">Vider le comparatif</button>
    </details>}
  </section>;
}
