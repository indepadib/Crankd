import test from 'node:test';
import assert from 'node:assert/strict';
import {triangulateStudioFaces} from '../lib/studio-triangulate.ts';
import {meshFor,STOCK} from '../lib/studio-mesh.ts';
test('quad triangulates into two interleaved triangles',()=>{const result=triangulateStudioFaces([{v:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],color:'#ffffff'}]);assert.equal(result.length,54);assert.deepEqual(Array.from(result.slice(3,9)),[0,0,1,1,1,1]);});
test('rejects malformed color and degenerate triangles',()=>assert.equal(triangulateStudioFaces([{v:[[0,0,0],[0,0,0],[1,1,1]],color:'#ffffff'},{v:[[0,0,0],[1,0,0],[0,1,0]],color:'red'}]).length,0));
test('all stock vehicle vertex attributes are finite',()=>{const vertices=triangulateStudioFaces(meshFor(STOCK));assert.ok(vertices.length>1000);assert.equal(vertices.length%27,0);assert.ok(vertices.every(Number.isFinite));});
test('geometry changes with wheel design and spoiler',()=>{const a=triangulateStudioFaces(meshFor(STOCK));const b=triangulateStudioFaces(meshFor({...STOCK,wheel:'sport',spoiler:true}));assert.notDeepEqual(a,b);});
