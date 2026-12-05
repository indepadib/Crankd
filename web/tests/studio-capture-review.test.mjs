import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CAPTURE_ANGLES,CAPTURE_CHECKS,captureReadiness} from '../lib/studio-capture-review.ts';

const car={make:'Véhicule test',model:'Maquette privée',year:''};
const views=CAPTURE_ANGLES.map((_,slot)=>({slot,id:'angle-'+slot}));
const allChecks=Object.fromEntries(CAPTURE_CHECKS.map(c=>[c.id,true]));
const confirm=(photos=views,identity=car)=>({key:captureReadiness(photos,identity).key,checks:allChecks});

test('eight named angles present individually; duplicates and extras cannot inflate coverage',()=>{
 const r=captureReadiness([{slot:null,id:'extra'},{slot:0,id:'A'},{slot:0,id:'B'},{slot:7,id:'end'}],car);
 assert.equal(r.coverage,2);
 assert.equal(r.nextSlot,1);
 assert.deepEqual(r.missing,[1,2,3,4,5,6]);
});

test('requires the eight angles, identity, and exact current review; dense 30 photos is optional',()=>{
 const r=captureReadiness(views,car,confirm());
 assert.equal(r.canExport,true);
 assert.equal(r.remainingForDense,22);
 assert.equal(r.confirmed.length,3);
 assert.equal(captureReadiness(views,car).canExport,false);
 assert.equal(captureReadiness(views.slice(1),car,confirm(views.slice(1))).canExport,false);
 assert.equal(captureReadiness(views,{...car,make:''},confirm(views,{...car,make:''})).canExport,false);
 assert.equal(captureReadiness(views,{...car,year:'Mauvaise saisie'},confirm(views,{...car,year:'Mauvaise saisie'})).canExport,false);
 assert.equal(captureReadiness(views,{...car,year:'2021'},confirm(views,{...car,year:'2021'})).canExport,true);
});

test('invalidates prior confirmation if a shot is replaced, extra added, or vehicle changed',()=>{
 const old=confirm();
 for(const s of [views.map(x=>x.slot===4?{...x,id:'different-image'}:x),[...views,{slot:null,id:'extra'}],views.slice(0,7)]){
  const prepared=captureReadiness(s,car,old);
  assert.equal(prepared.canExport,false);
  assert.deepEqual(prepared.confirmed,[]);
 }
 assert.equal(captureReadiness(views,{...car,model:'Un autre modèle'},old).canExport,false);
 assert.equal(captureReadiness([...views].reverse(),car,old).canExport,true);
});

test('browser page and export both enforce review; export never asserts reconstruction or auto-quality',()=>{
 const src=readFileSync(new URL('../app/(app)/garage/studio/capture/page.tsx',import.meta.url),'utf8');
 assert.match(src,/captureReadiness\(shots,\{make,model,year\},review\)/);
 assert.match(src,/exportSet\(\)[\s\S]{0,75}if\(lock.current\|\|!canExport\)return/);
 assert.match(src,/disabled=\{busy\|\|!canExport\}/);
 assert.match(src,/automaticQualityCheck:false,manualReview/);
 assert.match(src,/reconstructionPerformed:false/);
 assert.match(src,/object-contain/);
 assert.match(src,/Choisir dans la galerie/);
 assert.match(src,/n’envoie aucune image au serveur/);
});
