'use client';

import {useCallback,useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { photoNotes } from '@/lib/new-car-editorial';
import stagedPhotos from '@/lib/new-car-local-photo-batch.json';
import { ArrowUpRight, Check, GitCompareArrows, Search } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { cards } from '@/lib/new-car-seo';
import {additionalTrims} from '@/lib/new-car-local-reference';
import {equipmentLabels,equipmentStatus,standardEquipment} from '@/lib/new-car-equipment';
import {resolvedBody} from '@/lib/new-car-body';
import {catalogBrands,modelAnchor,modelExistsInSnapshot,modelsByBodyStyle} from '@/lib/new-car-browse';
import {brandPath,brandSlug,publicModelPath} from '@/lib/new-car-showroom';
import { catalogCollator, indexVersions, loadMoroccoNewCars, selectCatalogModels } from '@/lib/new-car-catalog';
import type { Brand, Model, Version } from '@/lib/new-car-catalog';
import {
  catalogueKey, directoryBatchSize, directorySource, editionPrice, editionPriceLabel,
  newCarDirectoryHref, nextEditionSelection, preferredSegments, readNewCarDirectory,
  budgetOptions, powerOptions, editionFilterFields, editionFilterActive, editionFuel, editionGearbox, matchingEdition, type EditionFilters,
} from '@/lib/new-car-directory';

type DirectoryPhoto = { file:string; author:string; source:string; license:string; licenseUrl:string; width:number; height:number; generation?:string; changes?:string;rightsBasis?:string; };
const stagedMedia:Record<string,DirectoryPhoto> = stagedPhotos;

const numberFormat=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:0});
const money=(n:number|null|undefined)=>n==null?'Tarif à compléter':numberFormat.format(n)+' DH';
const formatDate=new Intl.DateTimeFormat('fr-MA',{dateStyle:'medium',timeZone:'UTC'});
function verifiedDate(value:string|null|undefined) {
  if(!value)return null;
  const when=new Date(value);
  return Number.isFinite(when.getTime())?formatDate.format(when):null;
}
const field='min-h-11 rounded-lg border border-white/15 bg-zinc-900 px-3 text-sm text-white focus:border-orange-400 focus:outline-none';

function withLocalModels(data: { brands: Brand[]; models: Model[]; versions: Version[] }) {
  const brands = [...data.brands], models = [...data.models], versions = [...data.versions];
  const brandByKey = new Map(brands.map(brand => [catalogueKey(brand.name), brand]));
  const existing = new Set(models.map(model => model.brand_id + '|' + catalogueKey(model.name)));
  for (const name of catalogBrands) {
    const key = catalogueKey(name);
    let brand = brandByKey.get(key);
    if (!brand) {
      brand = { id: 'snapshot-brand:'+brandSlug(name), name };
      brands.push(brand);
    }
    for (const group of modelsByBodyStyle(name)) for (const modelName of group.names) {
      if (existing.has(brand.id + '|' + catalogueKey(modelName))) continue;
      const model: Model = { id: 'snapshot-model:'+brandSlug(name)+':'+modelAnchor(modelName), brand_id:brand.id,
        name:modelName, segment:group.style.label, starting_price_mad:null, starting_price_source_url:null, starting_price_verified_at:null };
      models.push(model);
      versions.push(...additionalTrims(name, model, []));
    }
  }
  return { brands:brands.sort((a,b)=>catalogCollator.compare(a.name,b.name)), models, versions };
}

export default function NewCarCatalogClient() {
  const [open,setOpen]=useState(false);
  const [brands,setBrands]=useState<Brand[]>([]);
  const [models,setModels]=useState<Model[]>([]);
  const [versions,setVersions]=useState<Version[]>([]);
  const [loaded,setLoaded]=useState(false);
  const [error,setError]=useState(false);
  const [retry,setRetry]=useState(0);
  const [query,setQuery]=useState('');
  const [exactModel,setExactModel]=useState('');
  const [brand,setBrand]=useState('');
  const [segment,setSegment]=useState('');
  const [sort,setSort]=useState('brand');
  const [editions,setEditions]=useState<EditionFilters>({});
  const [onlyPriced,setOnlyPriced]=useState(false);
  const [selected,setSelected]=useState<string[]>([]);
  const [limit,setLimit]=useState(directoryBatchSize);

  useEffect(()=>{
    const read=()=>{
      const values=readNewCarDirectory(window.location.search,window.location.hash);
      setOpen(values.enabled);
      setQuery(values.exactModel||values.query);setExactModel(values.exactModel);setBrand(values.brand);setSegment(values.segment);setOnlyPriced(values.onlyPriced);setSort(values.sort);setEditions(values.editions);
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
    const apply = (raw: { brands: Brand[]; models: Model[]; versions: Version[] }) => {
      if(!live)return;
      const result=withLocalModels(raw);
      setBrands(result.brands);
      const names=new Map(result.brands.map(b=>[b.id,b.name]));
      setModels(result.models.map(m=>({...m,segment:resolvedBody(names.get(m.brand_id)??'',m.name,m.segment)??'Type à confirmer',starting_price_mad:directorySource(m.starting_price_source_url,m.starting_price_verified_at)?editionPrice(m.starting_price_mad):null})));
      setVersions(result.versions.filter(v=>directorySource(v.source_url,v.verified_at)).map(v=>({...v,price_mad:editionPrice(v.price_mad)})));
      setLoaded(true);
    };
    loadMoroccoNewCars(supabase).then(apply).catch(()=>{
      if(!live)return;
      setError(true);
      apply({brands:[],models:[],versions:[]});
    });
    return()=>{live=false;};
  },[open,loaded,error,retry]);

  const brandNames=useMemo(()=>new Map(brands.map(b=>[b.id,b.name])),[brands]);
  const segments=useMemo(()=>[...new Set(models.length?models.flatMap(m=>m.segment?[m.segment]:[]):preferredSegments)].sort(catalogCollator.compare),[models]);
  const cardSlugs=useMemo(()=>new Map(models.flatMap(m=>{
    const card=cards.find(c=>c.brand===brandNames.get(m.brand_id)&&c.dbName===m.name);
    const brand=brandNames.get(m.brand_id);
    return brand?[[m.id,card?.slug??brandSlug(brand)+'-'+modelAnchor(m.name).slice(7)] as const]:[];
  })),[models,brandNames]);
  const equipmentMatches=useCallback((version:Version,key:string)=>standardEquipment(cardSlugs.get(version.model_id)??'',version.name,key),[cardSlugs]);
  const editionChoices=useMemo(()=>{
    const values=(rows:string[])=>Array.from(new Set(rows.filter(Boolean))).sort(catalogCollator.compare);
    const ids=new Set(models.filter(m=>(!brand||catalogueKey(brandNames.get(m.brand_id)??'')===catalogueKey(brand))&&(!segment||catalogueKey(m.segment??'')===catalogueKey(segment))).map(m=>m.id));
    const available=versions.filter(v=>ids.has(v.model_id));
    return {fuel:values(available.map(v=>editionFuel(v.fuel))),gearbox:values(available.map(v=>editionGearbox(v.gearbox))),
      year:values(available.map(v=>v.model_year?String(v.model_year):'')).reverse(),budget:budgetOptions,power:powerOptions,equipment:Object.keys(equipmentLabels).filter(key=>available.some(v=>equipmentMatches(v,key)))};
  },[versions,models,brand,brandNames,segment,equipmentMatches]);
  const index=useMemo(()=>indexVersions(versions),[versions]);
  const brandId=brand?brands.find(b=>catalogueKey(b.name)===catalogueKey(brand))?.id??'unmatched':'all';
  const segmentMatch=segment?segments.find(s=>catalogueKey(s)===catalogueKey(segment))??segment:'Tous';
  const visible=useMemo(()=>selectCatalogModels(models,brandNames,index,
    {query,brand:brandId,segment:segmentMatch,sort,onlyPriced,editions,equipmentMatches}).filter(model=>!exactModel||catalogueKey(model.name)===catalogueKey(exactModel)),[models,brandNames,index,query,brandId,segmentMatch,sort,onlyPriced,editions,equipmentMatches,exactModel]);
  const compare=selected.flatMap(id=>{const v=versions.find(x=>x.id===id);return v?[v]:[];});
  const differences=Object.entries(equipmentLabels).flatMap(([key,label])=>{
    const values=compare.map(v=>equipmentStatus(cardSlugs.get(v.model_id)??'',v.name,key));
    return values.some(Boolean)?[{label,values}]:[];
  });

  function reset() {
    setQuery('');setExactModel('');setBrand('');setSegment('');setOnlyPriced(false);setSort('brand');setEditions({});setLimit(directoryBatchSize);
  }
  function editionTitle(v:Version) {
    const model=models.find(m=>m.id===v.model_id);
    return [model?brandNames.get(model.brand_id):null,model?.name,v.name].filter(Boolean).join(' ');
  }
  const editionSpecific=Boolean(editions.fuel||editions.gearbox||editions.year||editions.power||editions.equipment);
  const shareHref=newCarDirectoryHref({query:exactModel?'':query,exactModel,brand,segment,sort,onlyPriced,editions});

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
        <label className="relative"><Search aria-hidden="true" size={17} className="pointer-events-none absolute left-3 top-3.5 text-zinc-400"/><input type="search" aria-label="Rechercher une marque, un modèle ou une version" value={query} onChange={event=>{setQuery(event.target.value);setExactModel('');setLimit(directoryBatchSize)}} placeholder="Marque, modèle, finition…" className={field+' w-full pl-9'}/></label>
        <select aria-label="Marque" className={field} value={brandId==='unmatched'?brand:brands.find(b=>b.id===brandId)?.name??''} onChange={event=>{setBrand(event.target.value);setExactModel('');setLimit(directoryBatchSize)}}>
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

      <details key={editionFilterActive(editions)?'with-edition-filters':'no-edition-filters'} open={editionFilterActive(editions)||undefined} className="mt-3 rounded-xl border border-white/10 bg-zinc-900 px-4">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold text-orange-200">Filtres de finition et de budget</summary>
        <div className="grid gap-3 pb-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {editionFilterFields.map(([key,,label])=>{
            const value=editions[key]??'';
            const options=editionChoices[key].includes(value)||!value?editionChoices[key]:[...editionChoices[key],value];
            return <label key={key} className="grid gap-1 text-xs font-bold text-zinc-300">{label}
              <select value={value} className={field+' w-full'} onChange={e=>{setEditions(old=>({...old,[key]:e.target.value}));setLimit(directoryBatchSize);}}>
                <option value="">Indifférent</option>
                {options.map(choice=><option key={choice} value={choice}>{key==='budget'?money(Number(choice)):key==='power'?choice+' ch':key==='equipment'?equipmentLabels[choice as keyof typeof equipmentLabels]??choice:choice}</option>)}
              </select>
            </label>;
          })}
        </div>
        <p className="pb-4 text-xs text-zinc-400">Les critères de finition doivent tous correspondre à la même version. Une donnée non renseignée ne valide pas un filtre. Les options payantes n’entrent pas dans « Équipement de série ».</p>
      </details>

      {error && <p role="alert" className="mt-4 text-sm text-amber-200">Les données en ligne ne répondent pas. Tu peux continuer à parcourir le référentiel. <button type="button" className="min-h-11 underline" onClick={()=>{setLoaded(false);setError(false);setRetry(n=>n+1)}}>Réessayer</button></p>}
      {!loaded ? <p role="status" className="mt-4 text-sm text-zinc-400">Chargement du catalogue…</p> : <>
        <p aria-live="polite" className="my-4 text-sm text-zinc-300">{visible.length} modèle{visible.length===1?'':'s'} correspondant{visible.length===1?'':'s'}{visible.length>limit?(' · '+limit+' affichés'):''}</p>
        {visible.length===0?<p className="rounded-xl border border-white/10 p-5 text-sm text-zinc-300">Aucun modèle ne correspond aux critères dans les données documentées.</p>:
          <ul className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-zinc-900/60">
            {visible.slice(0,limit).map(m=>{
              const allEditions=index.byModel.get(m.id)??[];
              const versions=allEditions.filter(v=>matchingEdition(v,editions)&&(!editions.equipment||equipmentMatches(v,editions.equipment))&&(!onlyPriced||v.price_mad!==null));
              const card=cards.find(row=>row.brand===brandNames.get(m.brand_id)&&row.dbName===m.name);
              const brandLabel=brandNames.get(m.brand_id)??'';
              const hasModelPage=Boolean(card||modelExistsInSnapshot(brandLabel,m.name));
              const photo:DirectoryPhoto|undefined=card ? photoNotes[card.slug] : stagedMedia[brandLabel+'|'+m.name];
              const modelSource=directorySource(m.starting_price_source_url,m.starting_price_verified_at);
              const bestEdition=versions.reduce<Version|undefined>((best,v)=>v.price_mad!==null&&(!best||v.price_mad<(best.price_mad??Infinity))?v:best,undefined);
              const modelPrice=editionSpecific?null:m.starting_price_mad;
              const priceEdition=bestEdition&&(modelPrice===null||(bestEdition.price_mad??Infinity)<modelPrice)?bestEdition:undefined;
              const price=priceEdition?.price_mad??modelPrice;
              const source=priceEdition?directorySource(priceEdition.source_url,priceEdition.verified_at):modelSource;
              const priceChecked=verifiedDate(priceEdition?.verified_at??m.starting_price_verified_at);
              return <li key={m.id} className="px-4 py-4 sm:px-6">
                <div className={photo?'grid gap-3 sm:grid-cols-[9.5rem_minmax(0,1fr)]':'grid gap-3'}>
                  {photo&&<figure className="w-full max-w-[13rem] sm:max-w-none">
                    <Image src={photo.file} width={photo.width} height={photo.height} alt={(photo.generation??(brandLabel+' '+m.name))+', vue extérieure'} sizes="(min-width: 640px) 152px, 208px" className="aspect-[16/10] h-auto w-full rounded-lg object-cover"/>
                    <figcaption className="mt-1 text-[10px] leading-relaxed text-zinc-400">
                      {photo.generation ? <span>{photo.generation}. </span> : null}Finition illustrée non garantie. <a className="underline" href={photo.source}>{photo.author}</a> · {photo.rightsBasis==='manufacturer-mandate'?photo.license:<a className="underline" href={photo.licenseUrl}>{photo.license}</a>} · {photo.changes??'Photo redimensionnée et cadrée.'}
                    </figcaption>
                  </figure>}
                  <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <div><h3 className="font-black">{hasModelPage?<Link className="underline underline-offset-4" href={publicModelPath(brandLabel,m.name)}>{card?.label??brandLabel+' '+m.name}</Link>:[brandLabel,m.name].filter(Boolean).join(' ')}</h3><p className="text-xs text-zinc-400">{[m.segment,versions.length?versions.length+' finition(s) '+(editionFilterActive(editions)?'correspondante(s)':'documentée(s)'):'Finitions à compléter'].filter(Boolean).join(' · ')}</p>{brandLabel&&photo&&<Link className="mt-1 inline-flex min-h-8 items-center text-xs text-orange-200 underline underline-offset-2" href={brandPath(brandLabel)}>Voir la gamme {brandLabel}</Link>}{!photo&&<p className="mt-1 text-xs text-zinc-400">Photo documentée à compléter</p>}</div>
                    <div className="text-sm text-zinc-200">{price!=null&&source?<><strong>À partir de {money(price)}</strong><a className="ms-2 underline underline-offset-2" href={source}>Source du tarif</a>{priceEdition&&<p className="text-xs text-zinc-400">{editionPriceLabel(priceEdition.price_type)}</p>}{priceChecked&&<p className="text-xs text-zinc-400">Tarif vérifié le {priceChecked}</p>}</>:<strong>Tarif à compléter</strong>}</div>
                  </div>
                </div>
                {versions.length>0&&<details className="mt-3">
                  <summary className="min-h-11 cursor-pointer py-2 text-sm font-bold text-orange-300">Afficher les finitions de {m.name}</summary>
                  <ul className="space-y-2">
                    {versions.map(v=><li key={v.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-white/10 bg-black/25 p-3">
                      <div><p className="font-semibold">{v.name}</p><p className="text-xs text-zinc-400">{[v.model_year,v.engine,v.gearbox,v.fuel].filter(Boolean).join(' · ')||'Caractéristiques à compléter'}</p><p className="mt-1 text-sm">{money(v.price_mad)}{v.price_mad!==null?' · '+editionPriceLabel(v.price_type):''}</p></div>
                      <button type="button" aria-pressed={selected.includes(v.id)} aria-label={(selected.includes(v.id)?'Retirer du comparatif : ':'Ajouter au comparatif : ')+editionTitle(v)} disabled={!selected.includes(v.id)&&selected.length>=3} onClick={()=>setSelected(old=>nextEditionSelection(old,v.id))} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/20 px-3 text-xs font-bold text-orange-200 disabled:opacity-40">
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
      {differences.length>0&&<div className="overflow-x-auto px-3">
        <h3 className="mt-4 text-sm font-black">Ce qui est inclus, ce qui coûte en plus</h3>
        <table className="mt-2 w-full border-collapse text-left text-xs">
          <thead><tr className="border-b border-white/15"><th scope="col" className="p-2">Équipement</th>{compare.map(v=><th key={v.id} scope="col" className="p-2">{editionTitle(v)}</th>)}</tr></thead>
          <tbody>{differences.map(({label,values})=><tr key={label} className="border-b border-white/10"><th scope="row" className="p-2 font-bold">{label}</th>{values.map((value,i)=><td key={compare[i].id} className="p-2">{value==='serie'?'De série':value==='option'?'En option':'Non documenté'}</td>)}</tr>)}</tbody>
        </table>
        <p className="mt-2 text-xs text-zinc-400">« Non documenté » ne signifie pas « absent ».</p>
      </div>}
      <button type="button" onClick={()=>setSelected([])} className="min-h-11 px-3 text-xs text-zinc-300 underline">Vider le comparatif</button>
    </details>}
  </section>;
}
