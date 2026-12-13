import 'server-only';
import {cache} from 'react';
import {createClient} from '@supabase/supabase-js';
import type {Model,Version} from './new-car-catalog';
import {additionalTrims} from './new-car-local-reference';
import {directorySource,editionPrice} from './new-car-directory';
import {primaryCards as cards,safeSource} from './new-car-seo';
import {verifiedCarBatch} from './new-car-verified-batch';
import {referenceVersion} from './new-car-batch-overlay';

function publicCatalogClient(){
 const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/,'').replace(/\/rest\/v1$/,'');
 if(!key||!url||key.startsWith('sb_secret_'))throw new Error('Configuration catalogue publique manquante');
 if(!key.startsWith('sb_publishable_')){
  let role:string|undefined;
  try{role=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString('utf8')).role}catch{throw new Error('Clé catalogue publique invalide')}
  if(role!=='anon')throw new Error('Clé anonyme attendue');
 }
 return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}

const readFeaturedDatabase=cache(async ():Promise<Record<string,Version[]>>=>{
 const db=publicCatalogClient();
 const b=await db.from('new_car_brands').select('id,name').in('name',[...new Set(cards.map(x=>x.brand))]);
 if(b.error)throw b.error;if(!b.data?.length)return {};
 const m=await db.from('new_car_models').select('id,brand_id,name').in('brand_id',b.data.map(x=>x.id)).in('name',cards.map(x=>x.dbName)).eq('market','MA').eq('active',true);
 if(m.error)throw m.error;
 const models = new Map(cards.flatMap(card=>{
   const brandId=b.data?.find(x=>x.name===card.brand)?.id;
   const matches=m.data?.filter(x=>x.brand_id===brandId&&x.name===card.dbName) ?? [];
   return matches.length===1?[[card.slug,matches[0].id] as const]:[];
 }));
 if(!models.size)return {};
 const v=await db.from('new_car_versions').select('id,model_id,name,model_year,engine,gearbox,fuel,power_hp,price_mad,price_type,availability,source_url,verified_at')
   .in('model_id',[...models.values()]).in('name',cards.flatMap(x=>x.versions.map(z=>z.name)))
   .not('source_url','is',null).not('verified_at','is',null).order('name',{ascending:true});
 if(v.error)throw v.error;
 const trusted=(v.data||[]).filter(x=>safeSource(x.source_url)&&Number.isFinite(Date.parse(x.verified_at))) as Version[];
 return Object.fromEntries(cards.map(card=>{
   const chosen=trusted.filter(x=>x.model_id===models.get(card.slug)&&card.versions.some(y=>y.name===x.name));
   return [card.slug,chosen.filter(x=>chosen.filter(z=>z.name===x.name).length===1)];
 }));
});

export const getFeaturedVersions=cache(async ():Promise<Record<string,Version[]>>=>{
 const batch=Object.fromEntries(verifiedCarBatch.map(car=>[car.slug,[referenceVersion(car)]]));
 try {return {...await readFeaturedDatabase(),...batch};}
 catch {return batch;}
});

export async function getSeoVersions(slug:string) {
 return (await getFeaturedVersions())[slug] ?? [];
}


export const getModelVersions=cache(async (brand:string,name:string):Promise<{model:Model|null;versions:Version[];error:boolean}>=>{
 const fallback=(error:boolean)=>({model:null,versions:additionalTrims(brand,{id:'official-'+brand+'-'+name,name},[]),error});
 try{
  const db=publicCatalogClient();
  const b=await db.from('new_car_brands').select('id').eq('name',brand).limit(2);
  if(b.error)throw b.error;
  if(b.data?.length!==1)return fallback(false);
  const m=await db.from('new_car_models').select('id,brand_id,name,segment,starting_price_mad,starting_price_source_url,starting_price_verified_at')
   .eq('brand_id',b.data[0].id).eq('name',name).eq('active',true).eq('market','MA').limit(2);
  if(m.error)throw m.error;
  const model=m.data?.length===1?m.data[0] as Model:null;
  if(!model)return fallback(false);
  const rows=await db.from('new_car_versions').select('id,model_id,name,model_year,engine,gearbox,fuel,power_hp,price_mad,price_type,availability,source_url,verified_at')
   .eq('model_id',model.id).not('source_url','is',null).not('verified_at','is',null).order('name',{ascending:true}).limit(100);
  if(rows.error)return {model,versions:additionalTrims(brand,model,[]),error:true};
  const versions=(rows.data as Version[]).filter(v=>directorySource(v.source_url,v.verified_at)).map(v=>({...v,price_mad:editionPrice(v.price_mad)}));
  return {model,versions:additionalTrims(brand,model,versions),error:false};
 }catch {return fallback(true);}
});
