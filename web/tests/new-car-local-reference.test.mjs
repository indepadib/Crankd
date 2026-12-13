import assert from 'node:assert/strict';
import test from 'node:test';
import {additionalTrims} from '../lib/new-car-local-reference.ts';
test('manufacturer records keep exact market model identity and do not invent a price',()=>{
 assert.deepEqual(additionalTrims('Chery',{id:'1',name:'3'},[]),[]);
 const omoda=additionalTrims('Omoda',{id:'1',name:'3'},[])[0];
 assert.equal(omoda.price_mad,null);
 assert.equal(omoda.model_id,'1');
 assert.equal(omoda.availability,'unknown');
});
test('an older trim alias is replaced once by a sourced local edition, a newer source is kept',()=>{
 const older={id:'v1',model_id:'a',name:'CS55 Exclusive',verified_at:'2026-08-12'};
 const updated=additionalTrims('Changan',{id:'a',name:'CS55 PHEV'},[older]);
 assert.equal(updated.length,1);
 assert.equal(updated[0].id,'v1');
 assert.equal(updated[0].price_mad,269900);
 assert.equal(updated[0].name,'Exclusive');
 const newer={...older,verified_at:'2026-12-14'};
 assert.deepEqual(additionalTrims('Changan',{id:'a',name:'CS55 PHEV'},[newer]),[newer]);
});
