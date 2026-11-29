import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveVariant,resolveVehicleAsset,evaluateProductPreview,STUDIO_REGISTRY} from '../lib/studio-catalog.ts';

// Synthetic fixtures ONLY. No actual brand, seller, inventory or fitment claim.
const identity={make:'Test Make',model:'Test Model',generation:'G1',trim:'T1',market:'MA',year:2020};
function fixture(){
 const rights={sourceUrl:'https://example.invalid/rights',licenseId:'TEST-ONLY',evidenceId:'synthetic',commercialDisplayApproved:true,derivativeUseApproved:true,reviewedAt:'2026-01-01'};
 const variant={id:'v1',...identity,yearFrom:2019,yearTo:2021};
 const vehicle={id:'car-asset',version:'1',variantId:'v1',path:'/studio-assets/test-car.glb',sha256:'a'.repeat(64),rights:{...rights},anchors:[{slot:'wheels',node:'wheel-anchor',positionM:[0,0,0],rotationDeg:[0,0,0]}],interior:false};
 const product={id:'sku-asset',version:'2',listingId:'test-listing',commercialReference:'TEST-SKU',slot:'wheels',path:'/studio-assets/test-wheel.glb',sha256:'b'.repeat(64),rights:{...rights}};
 const evidence={variantId:'v1',listingId:'test-listing',slot:'wheels',status:'verified',source:'synthetic evidence',reviewedAt:'2026-01-01',assetVersion:'2',vehicleAssetVersion:'1'};
 return {variants:[variant],vehicles:[vehicle],products:[product],fitment:[evidence]};
}
const check=r=>evaluateProductPreview('v1','test-listing','wheels',r).state;
test('empty production registry cannot identify or approve a vehicle',()=>{assert.equal(resolveVariant(identity,STUDIO_REGISTRY),null);assert.equal(check(STUDIO_REGISTRY),'unknown');});
test('complete normalized exact identity and year resolve one variant',()=>{assert.equal(resolveVariant({...identity,make:' TEST MAKE '},fixture())?.id,'v1');});
test('missing trim, generation, market or out-of-range year never resolve',()=>{for(const patch of [{trim:''},{trim:' '},{generation:null},{market:''},{year:2018},{year:2022},{year:2020.5}])assert.equal(resolveVariant({...identity,...patch},fixture()),null);});
test('ambiguous variant candidates fail closed',()=>{const r=fixture();r.variants.push({...r.variants[0],id:'v2'});assert.equal(resolveVariant(identity,r),null);});
test('all reviewed synthetic metadata permits eligibility only',()=>assert.equal(check(fixture()),'ready'));
test('license approval required for both assets',()=>{for(const key of ['vehicles','products'])for(const flag of ['commercialDisplayApproved','derivativeUseApproved']){const r=fixture();r[key][0].rights[flag]=false;assert.equal(check(r),'unmapped');}});
test('invalid asset path or hash blocks eligibility',()=>{for(const patch of [{path:'https://example.invalid/test.glb'},{path:'/studio-assets/../test.glb'},{sha256:'bad'}]){const r=fixture();Object.assign(r.products[0],patch);assert.equal(check(r),'unmapped');}});
test('vehicle or product absent or slot missing blocks preview',()=>{for(const key of ['vehicles','products']){const r=fixture();r[key]=[];assert.equal(check(r),'unmapped');}const r=fixture();r.vehicles[0].anchors=[];assert.equal(check(r),'unmapped');});
test('declared or missing fitment does not equal verified',()=>{const r=fixture();r.fitment[0].status='declared';assert.equal(check(r),'unknown');r.fitment=[];assert.equal(check(r),'unknown');});
test('rejection wins even if positive evidence exists',()=>{const r=fixture();r.fitment.push({...r.fitment[0],status:'rejected'});assert.equal(check(r),'rejected');});
test('version changes invalidate approval',()=>{for(const key of ['vehicles','products']){const r=fixture();r[key][0].version='new-version';assert.equal(check(r),'unknown');}});
test('multiple asset or approval candidates fail closed',()=>{for(const key of ['vehicles','products']){const r=fixture();r[key].push({...r[key][0],version:'duplicate'});assert.equal(check(r),'unmapped');}const r=fixture();r.fitment.push({...r.fitment[0]});assert.equal(check(r),'unknown');});
test('duplicate variant id cannot bypass resolution',()=>{const r=fixture();r.variants.push({...r.variants[0]});assert.equal(resolveVehicleAsset('v1',r),null);assert.equal(check(r),'unknown');});
test('other listing or slot cannot inherit approval',()=>{const r=fixture();assert.equal(evaluateProductPreview('v1','other-listing','wheels',r).state,'unmapped');assert.equal(evaluateProductPreview('v1','test-listing','seats',r).state,'unmapped');});
