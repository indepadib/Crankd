import test from 'node:test';
import assert from 'node:assert/strict';
import {parseWheelReference,compareWheelReference,estimateWheelSet} from '../lib/wheel-specs.ts';
const v={wheel_diameter_in:17,wheel_width_in:7.5,wheel_bolt_count:5,wheel_pcd_mm:114.3,wheel_offset_mm:0,wheel_center_bore_mm:60.1};
test('reference blank remains unknown rather than zero',()=>assert.deepEqual(parseWheelReference(()=>''),{}));
test('explicit zero offset valid and fraction bolt count rejected',()=>{assert.equal(parseWheelReference(k=>k==='wheel_offset_mm'?'0':'').wheel_offset_mm,0);assert.throws(()=>parseWheelReference(k=>k==='wheel_bolt_count'?'4.5':''));});
test('all dimensions equal gives comparison only, not verified fitment',()=>assert.equal(compareWheelReference(v,v).state,'same'));
test('missing seller or reference field never reports full match',()=>{assert.equal(compareWheelReference(v,{...v,wheel_offset_mm:null}).state,'unknown');assert.equal(compareWheelReference({},v).state,'unknown');});
test('different bolt count or PCD or smaller center bore blocks direct fit',()=>{for(const patch of [{wheel_bolt_count:4},{wheel_pcd_mm:112},{wheel_center_bore_mm:57.1}])assert.equal(compareWheelReference(v,{...v,...patch}).state,'mismatch');});
test('larger bore, diameter, offset or width differences require review',()=>{for(const patch of [{wheel_center_bore_mm:67.1},{wheel_diameter_in:18},{wheel_offset_mm:30},{wheel_width_in:8}])assert.equal(compareWheelReference(v,{...v,...patch}).state,'review');});
test('sale units calculate exact packages and advertised stock',()=>{assert.deepEqual(estimateWheelSet({wheel_package:'pair',price_mad:900,quantity:2}),{packages:2,wheels:4,total:1800,stockSufficient:true});assert.equal(estimateWheelSet({wheel_package:'single',price_mad:400,quantity:3}).stockSufficient,false);assert.equal(estimateWheelSet({wheel_package:'set4',price_mad:1800,quantity:1},1).wheels,4);});
test('unknown package or invalid quantity cannot invent a set price',()=>{assert.equal(estimateWheelSet({price_mad:400,quantity:5}),null);assert.equal(estimateWheelSet({wheel_package:'pair',price_mad:400,quantity:-1}),null);});

test('wheel estimate uses centimes without rounding away fractions',()=>{assert.equal(estimateWheelSet({wheel_package:'pair',price_mad:900.25,quantity:2}).total,1800.5);assert.equal(estimateWheelSet({wheel_package:'pair',price_mad:null,quantity:2}),null);assert.equal(estimateWheelSet({wheel_package:'single',price_mad:1.001,quantity:4}),null);});
