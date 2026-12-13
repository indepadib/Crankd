import assert from 'node:assert/strict';
import test from 'node:test';
import { alignVerifiedSegments,alignVerifiedVersions } from '../lib/new-car-batch-overlay.ts';

test('adds a sourced price only to the exact make and model and replaces an older reference',()=>{
 const brands=[{id:'d',name:'Dacia'},{id:'r',name:'Renault'}];
 const models=[{id:'s',name:'Sandero',brand_id:'d'},{id:'step',name:'Sandero Stepway',brand_id:'d'},{id:'unrelated',name:'Kardian',brand_id:'d'}];
 const older={id:'old',name:'Streetway Essential TCe 100',model_id:'s',price_mad:132000,verified_at:'2026-11-23'};
 const current=alignVerifiedVersions(brands,models,[older]);
 assert.deepEqual(current.map(v=>[v.model_id,v.price_mad]),[['s',133000],['step',158000]]);
 assert.equal(current[0].price_type,'configurator');
 const newer={...older,id:'newer',price_mad:140000,verified_at:'2026-12-14'};
 assert.equal(alignVerifiedVersions(brands,models,[newer]).filter(x=>x.model_id==='s').length,1);
 assert.ok(alignVerifiedVersions(brands,models,[newer]).some(x=>x.id==='newer'));
});

test('documents an absent segment without recategorizing other makes',()=>{
 const models=[{id:'a',name:'Kardian',brand_id:'r',segment:null},{id:'b',name:'Kardian',brand_id:'d',segment:null}];
 assert.deepEqual(alignVerifiedSegments([{id:'r',name:'Renault'},{id:'d',name:'Dacia'}],models).map(m=>m.segment),['SUV',null]);
});
