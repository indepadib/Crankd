import {additionalTrims,getLocalReference} from './new-car-local-reference.ts';
import {editionFilterActive,matchingEdition,type EditionFilters} from './new-car-directory.ts';
import { alignVerifiedSegments,alignVerifiedVersions } from './new-car-batch-overlay.ts';
import type { SupabaseClient } from '@supabase/supabase-js';

export type Brand={id:string;name:string};
export type Model={id:string;name:string;segment:string|null;brand_id:string;starting_price_mad:number|null;starting_price_source_url:string|null;starting_price_verified_at:string|null};
export type Version={id:string;model_id:string;name:string;model_year:number|null;engine:string|null;gearbox:string|null;fuel:string|null;power_hp:number|null;price_mad:number|null;price_type:string|null;availability:string;source_url:string|null;verified_at:string|null};
type Client=Pick<SupabaseClient, 'from'>;
const pageSize=200, pageBudget=100, idsPerBatch=60;
export const catalogCollator=new Intl.Collator('fr-MA',{sensitivity:'base',numeric:true});

function compareId(a:string,b:string) { return a===b ? 0 : a<b ? -1 : 1 }

type Page<T>={data:T[]|null,error:unknown};
async function allRows<T extends {id:string}>(load:(first:number,last:number)=>PromiseLike<Page<T>>){
  const rows:T[]=[];
  const seen=new Set<string>();
  for(let page=0;page<pageBudget;page++){
    const first=page*pageSize;
    const {data,error}=await load(first,first+pageSize-1);
    if(error)throw error;
    for(const row of data??[]){
      if(seen.has(row.id))throw Error('Catalogue changed during loading');
      rows.push(row);seen.add(row.id);
    }
    if((data?.length??0)<pageSize)return rows;
  }
  throw Error('Catalogue read budget exceeded');
}

export async function loadMoroccoNewCars(client:Client){
  // The reviewed catalogue importer writes market='MA'. Never silently fall
  // back to an unscoped list if a legacy environment lacks this column.
  const models=await allRows<Model>((first,last)=>client.from('new_car_models')
    .select('id,name,segment,brand_id,starting_price_mad,starting_price_source_url,starting_price_verified_at')
    .eq('active',true).eq('market','MA').order('id',{ascending:true}).range(first,last));
  if(!models.length)return {brands:[] as Brand[],models,versions:[] as Version[]};

  const brands:Brand[]=[], versions:Version[]=[];
  const brandIds=[...new Set(models.map(m=>m.brand_id))];
  const ids=models.map(m=>m.id);
  async function loadBrands(){
    for(let i=0;i<brandIds.length;i+=idsPerBatch){
      const part=await allRows<Brand>((first,last)=>client.from('new_car_brands').select('id,name')
        .in('id',brandIds.slice(i,i+idsPerBatch)).order('id',{ascending:true}).range(first,last));
      brands.push(...part);
    }
  }
  async function loadVersions(){
    for(let i=0;i<ids.length;i+=idsPerBatch){
      const part=await allRows<Version>((first,last)=>client.from('new_car_versions')
        .select('id,model_id,name,model_year,engine,gearbox,fuel,power_hp,price_mad,price_type,availability,source_url,verified_at')
        .in('model_id',ids.slice(i,i+idsPerBatch)).not('source_url','is',null).not('verified_at','is',null)
        .order('id',{ascending:true}).range(first,last));
      versions.push(...part);
    }
  }
  await Promise.all([loadBrands(),loadVersions()]);
  brands.sort((a,b)=>catalogCollator.compare(a.name,b.name)||compareId(a.id,b.id));
  let resolvedVersions=alignVerifiedVersions(brands,models,versions);
  const brandNames=new Map(brands.map(b=>[b.id,b.name]));
  for(const model of models){
    const brand=brandNames.get(model.brand_id)??'';
    if(!getLocalReference(brand,model.name))continue;
    resolvedVersions=[
      ...resolvedVersions.filter(v=>v.model_id!==model.id),
      ...additionalTrims(brand,model,resolvedVersions.filter(v=>v.model_id===model.id)),
    ];
  }
  resolvedVersions.sort((a,b)=>catalogCollator.compare(a.name,b.name)||
    ((b.model_year??0)-(a.model_year??0))||compareId(a.id,b.id));
  return {brands,models:alignVerifiedSegments(brands,models),versions:resolvedVersions};
}

export function indexVersions(versions:Version[]){
  const byModel=new Map<string,Version[]>(),minimumPrice=new Map<string,number>();
  for(const v of versions){
    const bucket=byModel.get(v.model_id);
    if(bucket)bucket.push(v);else byModel.set(v.model_id,[v]);
    if(v.price_mad!==null)minimumPrice.set(v.model_id,Math.min(minimumPrice.get(v.model_id)??Infinity,v.price_mad));
  }
  return {byModel,minimumPrice};
}

export function selectCatalogModels(models:Model[], brands:Map<string,string>, index:ReturnType<typeof indexVersions>,
  {query,brand,segment,sort,onlyPriced,editions={},equipmentMatches}:{query:string;brand:string;segment:string;sort:string;onlyPriced:boolean;editions?:EditionFilters;equipmentMatches?:(v:Version,key:string)=>boolean}){
  const normalized=(s:string)=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase('fr-MA').trim();
  const q=normalized(query);
  const brandName=(id:string)=>brands.get(id)??'';
  const {budget,...editionSpecs}=editions;
  const hasEditionSpecs=editionFilterActive(editionSpecs);
  const showEdition=(v:Version)=>matchingEdition(v,editions)&&(!editions.equipment||Boolean(equipmentMatches?.(v,editions.equipment)))&&(!onlyPriced||v.price_mad!==null);
  const price=(m:Model)=>hasEditionSpecs?Math.min(Infinity,...(index.byModel.get(m.id)??[]).filter(showEdition).map(v=>v.price_mad??Infinity)):Math.min(m.starting_price_mad??Infinity,index.minimumPrice.get(m.id)??Infinity);
  return models.filter(m=>{
    const associated=index.byModel.get(m.id)??[];
    return (brand==='all'||m.brand_id===brand)&&(segment==='Tous'||m.segment===segment)&&
      (!hasEditionSpecs||associated.some(showEdition))&&
      (!budget||price(m)<=Number(budget))&&
      (!onlyPriced||Number.isFinite(price(m)))&&
      (!q||normalized([brandName(m.brand_id),m.name,...associated.map(v=>v.name)].join(' ')).includes(q));
  }).sort((a,b)=>{
    if(sort==='versions'){
      const count=(m:Model)=>index.byModel.get(m.id)?.length??0;
      const d=count(b)-count(a);
      if(d)return d;
    }
    if(sort==='price'){
      const ap=price(a),bp=price(b);
      if(ap!==bp)return ap<bp?-1:1;
    }
    return catalogCollator.compare(brandName(a.brand_id),brandName(b.brand_id))||
      catalogCollator.compare(a.name,b.name)||compareId(a.id,b.id);
  });
}
