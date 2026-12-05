import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectStudioHierarchy} from '../lib/studio-asset-inventory.mjs';
const fixture=()=>({scenes:[{nodes:[0]}],nodes:[{name:'Vehicle',children:[1,2]},{name:'Wheel',mesh:0},{name:'Brake',mesh:1}],meshes:[{primitives:[{indices:0,material:0}]},{primitives:[{attributes:{POSITION:1},material:1}]}],materials:[{name:'rim'},{name:'caliper'}],accessors:[{count:12},{count:9}]});
test('inventories actual hierarchy, materials and primitive counts',()=>{const r=inspectStudioHierarchy(fixture());assert.equal(r.meshNodeCount,2);assert.equal(r.triangleInstances,7);assert.deepEqual(r.rows[1].path,['Vehicle','Wheel']);assert.equal(r.rows[1].groupCandidate,'wheels');assert.equal(r.rows[2].groupCandidate,'brakes');assert.equal(r.review,'unreviewed');});
test('ambiguous sibling names require review',()=>{const d=fixture();d.nodes[2].name='Wheel';const r=inspectStudioHierarchy(d);assert.equal(r.rows[1].pathUnique,false);assert.equal(r.rows[2].pathUnique,false);assert.equal(r.warnings.length,2);});
test('cycles and shared nodes fail closed',()=>{const d=fixture();d.nodes[1].children=[0];assert.throws(()=>inspectStudioHierarchy(d));const e=fixture();e.nodes[2].children=[1];assert.throws(()=>inspectStudioHierarchy(e));});
test('invalid scene, accessor and triangle count rejected',()=>{for(const mutate of [d=>d.scenes[0].nodes=[9],d=>d.meshes[0].primitives[0].indices=99,d=>d.accessors[0].count=13]){const d=fixture();mutate(d);assert.throws(()=>inspectStudioHierarchy(d));}});
test('mixed component material labels not automatically classified',()=>{const d=fixture();d.materials[0].name='caliper';assert.equal(inspectStudioHierarchy(d).rows[1].groupCandidate,'mixed');});
