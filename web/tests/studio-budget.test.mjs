import test from 'node:test';
import assert from 'node:assert/strict';
import {budgetLine,projectBudget} from '../lib/studio-budget.ts';
const listing={id:'a',title:'Synthetic wheel',category:'roues',price_mad:900,quantity:4,wheel_package:'pair'};
const line={listing,packages:2};
test('budget counts actual sale packages and physical wheels',()=>assert.deepEqual(budgetLine(line),{state:'available',total:1800,wheels:4,priceChanged:false}));
test('stock shortfall flagged without claiming availability',()=>assert.equal(budgetLine({...line,packages:5}).state,'insufficient'));
test('updated price used with change notice',()=>assert.deepEqual(budgetLine(line,{...listing,price_mad:1000,status:'active'}),{state:'available',total:2000,wheels:4,priceChanged:true}));
test('missing or inactive offer never counts as available',()=>{assert.equal(budgetLine(line,null).state,'unavailable');assert.equal(budgetLine(line,{...listing,status:'inactive'}).total,null);});
test('sale package change invalidates estimate',()=>assert.equal(budgetLine(line,{...listing,wheel_package:'single',status:'active'}).state,'changed'));
test('negative and fractional quantities rejected',()=>{for(const packages of [-1,0,1.5,101])assert.equal(budgetLine({...line,packages}).state,'invalid');});
test('project total not silently partial if a refreshed offer is missing',()=>{const second={listing:{...listing,id:'b'},packages:1};assert.equal(projectBudget([line,second]).total,2700);const fresh=projectBudget([line,second],new Map([['a',{...listing,status:'active'}]]));assert.equal(fresh.total,null);assert.equal(fresh.allAvailable,false);});
test('unknown wheel package does not invent wheel count',()=>assert.equal(budgetLine({listing:{...listing,wheel_package:null},packages:2}).wheels,null));

test('centime totals exact, reject null, excess decimals and unsafe values',()=>{assert.equal(projectBudget([{listing:{...listing,price_mad:.1},packages:3},{listing:{...listing,id:'b',price_mad:.2},packages:1}]).total,.5);for(const price_mad of [null,undefined,1.001,NaN,Infinity,-1,1e14])assert.equal(budgetLine({listing:{...listing,price_mad},packages:2}).total,null);});
