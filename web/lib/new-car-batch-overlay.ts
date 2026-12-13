import { verifiedCarBatch } from './new-car-verified-batch.ts';
import type { Brand, Model, Version } from './new-car-catalog';

export function referenceVersion(car:(typeof verifiedCarBatch)[number], modelId:string=car.slug):Version {
 return {id:'official-'+car.slug,model_id:modelId,name:car.sourceVersion,model_year:null,engine:null,gearbox:car.gearbox,fuel:car.fuel,power_hp:car.powerHp,
  price_mad:car.priceMad,price_type:'configurator',availability:'unknown',source_url:car.priceSource,verified_at:car.verifiedAt};
}

export function alignVerifiedSegments(brands:Brand[],models:Model[]):Model[] {
 const names = new Map(brands.map(brand=>[brand.id,brand.name]));
 return models.map(model=>{
  if(model.segment)return model;
  const car=verifiedCarBatch.find(car=>model.name===car.dbName&&names.get(model.brand_id)===car.brand);
  return car?{...model,segment:car.category}:model;
 });
}

export function alignVerifiedVersions(brands:Brand[],models:Model[],versions:Version[]):Version[]{
 const references=verifiedCarBatch.flatMap(car=>{
  const brand=brands.find(b=>b.name===car.brand);
  const matches=models.filter(m=>m.name===car.dbName&&m.brand_id===brand?.id);
  return matches.length===1?[{car,modelId:matches[0].id}]:[];
 });
 return [
  ...versions.filter(v=>!references.some(({car,modelId})=>v.model_id===modelId&&v.name===car.dbVersion&&(!v.verified_at||Date.parse(v.verified_at)<=Date.parse(car.verifiedAt+'T23:59:59Z')))),
  ...references.filter(({car,modelId})=>!versions.some(v=>v.model_id===modelId&&v.name===car.dbVersion&&v.verified_at&&Date.parse(v.verified_at)>Date.parse(car.verifiedAt+'T23:59:59Z')&&v.price_mad!==null))
    .map(({car,modelId})=>referenceVersion(car,modelId)),
 ];
}
