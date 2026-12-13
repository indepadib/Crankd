import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { indexVersions,loadMoroccoNewCars,selectCatalogModels } from '../lib/new-car-catalog.ts';

const model=(id,name,brand_id,market='MA',active=true)=>({id,name,brand_id,market,active,segment:null,starting_price_mad:null});
const version=(id,model_id,name='First',price_mad=null,source_url='https://constructor.invalid')=>
  ({id,model_id,name,model_year:null,price_mad,source_url,verified_at:'2026-11-30'});
function mock(tables,modelError=undefined){
  const operations=[];
  return {operations, from(table){
    let sorter, filters=[];
    const api={select(){return api;},eq(key,val){filters.push(r=>r[key]===val); operations.push([table,'eq',key,val]);return api;},
      in(key,values){filters.push(r=>values.includes(r[key])); return api;},
      not(key){filters.push(r=>r[key]!=null);return api;},
      order(key){sorter=key;operations.push([table,'order',key]);return api;},
      async range(first,last) {
        operations.push([table,'range',first,last]);
        if(table==='new_car_models'&&modelError)return {data:null,error:modelError};
        const data=[...tables[table]].filter(r=>filters.every(f=>f(r)));
        if(sorter)data.sort((a,b)=>a[sorter].localeCompare(b[sorter]));
        return {data:data.slice(first,last+1),error:null};
      }};
    return api;
  }};
}

test('entry point applies Morocco/active and keeps only linked brands and sourced versions',async()=>{
 const db=mock({new_car_brands:[{id:'a',name:'Étoile'},{id:'x',name:'Extra'}],
   new_car_models:[model('i2','Hors Maroc','x','FR'),model('i3','Inactive MA','x','MA',false),model('i1','Auris','a')],
   new_car_versions:[version('v4','i1','Non sourcée',10,null),version('v3','i2'),version('v2','i1','V10'),version('v1','i1','V2')]});
 const catalog=await loadMoroccoNewCars(db);
 assert.deepEqual(catalog.brands.map(x=>x.id),['a']);
 assert.deepEqual(catalog.models.map(x=>x.id),['i1']);
 assert.deepEqual(catalog.versions.map(x=>x.name),['V2','V10']);
 assert.ok(db.operations.some(x=>x.join(':')==='new_car_models:eq:market:MA'));
});

test('entry point fails closed when market column is unavailable', async()=>{
 const error={code:'42703'};
 const db=mock({},error);
 await assert.rejects(loadMoroccoNewCars(db),e=>e===error);
 assert.equal(db.operations.filter(x=>x[1]==='range').length,1);
});

test('paginates stable ranges and batches model ids',async()=>{
 const all=Array.from({length:410},(_,i)=>model(String(i).padStart(4,'0'),'Modèle '+i,'b')).reverse();
 const db=mock({new_car_models:all,new_car_brands:[{id:'b',name:'Marque'}],new_car_versions:all.map(x=>version(x.id,x.id))});
 const catalog=await loadMoroccoNewCars(db);
 assert.equal(catalog.models.length,410);assert.equal(catalog.versions.length,410);
 assert.deepEqual(db.operations.filter(x=>x[0]==='new_car_models'&&x[1]==='range'),[
  ['new_car_models','range',0,199],['new_car_models','range',200,399],['new_car_models','range',400,599]
 ]);
 assert.equal(catalog.models[0].id,'0000');
});

test('same price / same version count uses stable fallback, unknown prices last, accent-insensitive',()=>{
 const b=new Map([['b','Étoile']]);
 const all=[model('b','Gamma','b'),model('a','Âlpha','b'),model('c','Beta','b')];
 const idx=indexVersions([version('1','b','First',300),version('2','a','First',300)]);
 function pick(o){return selectCatalogModels(all,b,idx,{query:'',brand:'all',segment:'Tous',sort:'price',onlyPriced:false,...o}).map(x=>x.id);}
 assert.deepEqual(pick(),['a','b','c']);
 assert.deepEqual(pick({sort:'versions'}),['a','b','c']);
 assert.deepEqual(pick({onlyPriced:true}),['a','b']);
 assert.deepEqual(pick({query:'etoile alpha'}),['a']);
});

test('real catalogue page calls the same tested entry point and surfaces errors',()=>{
 const page=readFileSync(new URL('../components/NewCarCatalogClient.tsx',import.meta.url),'utf8');
 assert.match(page,/loadMoroccoNewCars\(supabase\)/);
 assert.match(page,/Tu peux continuer à parcourir le référentiel/);
 assert.doesNotMatch(page,/supabase\.from\('new_car_models'\)/);
});

test('power, gearbox, fuel and budget must match the same documented version; model starting prices cannot leak',()=>{
 const b=new Map([['m','Marque']]);
 const models=[{...model('x','Faux positif','m'),starting_price_mad:140000},model('y','Vrai positif','m')];
 const v=(id,model_id,name,price_mad,fuel,gearbox,power_hp)=>({...version(id,model_id,name,price_mad),fuel,gearbox,power_hp,model_year:2026});
 const idx=indexVersions([
  v('x1','x','A',140000,'Essence','BVM',100),
  v('x2','x','B',290000,'PHEV','BVA',200),
  v('y1','y','A',240000,'Hybride rechargeable','DCT',180),
 ]);
 const base={brand:'all',query:'',segment:'Tous',sort:'price',onlyPriced:false};
 assert.deepEqual(selectCatalogModels(models,b,idx,{...base,editions:{fuel:'Hybride rechargeable',gearbox:'Automatique',power:'150',budget:'250000',year:'2026'}}).map(x=>x.id),['y']);
 assert.deepEqual(selectCatalogModels(models,b,idx,{...base,editions:{budget:'150000'}}).map(x=>x.id),['x']);
 assert.deepEqual(selectCatalogModels(models,b,idx,{...base,editions:{fuel:'Hybride rechargeable',year:'2025'}}),[]);
});

test('a documented standard item is required on the same edition, not passed through on unknown options',()=>{
 const one=model('a','Alpha','b');
 const info=new Map([['b','Étoile']]);
 const cheap={...version('cheap','a','Pack',199000),power_hp:130};
 const standard={...version('standard','a','Série',269000),power_hp:130};
 const index=indexVersions([cheap,standard]);
 const common={query:'',brand:'all',segment:'Tous',sort:'brand',onlyPriced:false,equipmentMatches:(v,k)=>v.id==='standard'&&k==='camera'};
 assert.equal(selectCatalogModels([one],info,index,{...common,editions:{equipment:'camera',budget:'200000'}}).length,0);
 assert.equal(selectCatalogModels([one],info,index,{...common,editions:{equipment:'camera',budget:'300000'}}).length,1);
 assert.equal(selectCatalogModels([one],info,index,{...common,equipmentMatches:undefined,editions:{equipment:'camera'}}).length,0);
});
