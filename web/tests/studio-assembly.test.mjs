import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeStudioGlb} from '../lib/studio-glb.ts';
import {assembleStudioProduct} from '../lib/studio-assembly.ts';
function glb(nodes){
 const doc={asset:{version:'2.0'},buffers:[{byteLength:36}],bufferViews:[{buffer:0,byteLength:36}],accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3'}],meshes:[{primitives:[{attributes:{POSITION:0}}]}],nodes,scenes:[{nodes:nodes.map((_,i)=>i)}]};
 const json=new TextEncoder().encode(JSON.stringify(doc)),padded=Math.ceil(json.length/4)*4;
 const b=new Uint8Array(20+padded+8+36),d=new DataView(b.buffer);d.setUint32(0,0x46546c67,true);d.setUint32(4,2,true);d.setUint32(8,b.length,true);d.setUint32(12,padded,true);d.setUint32(16,0x4e4f534a,true);b.fill(32,20,20+padded);b.set(json,20);d.setUint32(20+padded,36,true);d.setUint32(24+padded,0x004e4942,true);[0,0,0,1,0,0,0,1,0].forEach((v,i)=>d.setFloat32(28+padded+i*4,v,true));return b.buffer;
}
const vehicle=()=>glb([{name:'body',mesh:0},{name:'wheel-left',mesh:0,translation:[1,0,0]},{name:'wheel-right',mesh:0,translation:[-1,0,0]}]);
const product=()=>glb([{name:'product',mesh:0}]);
const anchor=(node,x)=>({slot:'wheels',node,positionM:[x,0,0],rotationDeg:[0,0,0]});
test('replaces named geometry, preserves other faces and applies two placements',()=>{const v=vehicle(),p=product();assert.equal(decodeStudioGlb(v,['wheel-left','wheel-right']).length,1);const a=assembleStudioProduct(v,p,[anchor('wheel-left',1),anchor('wheel-right',-1)]);assert.equal(a.length,3);assert.notDeepEqual(a[1].v,a[2].v);});
test('missing anchor fails closed instead of overlaying',()=>assert.throws(()=>assembleStudioProduct(vehicle(),product(),[anchor('missing',1)]),/missing/));
test('duplicate placement names rejected',()=>assert.throws(()=>assembleStudioProduct(vehicle(),product(),[anchor('wheel-left',1),anchor('wheel-left',2)]),/Invalid placement/));
test('duplicate active scene node names rejected',()=>assert.throws(()=>decodeStudioGlb(glb([{name:'body',mesh:0},{name:'wheel',mesh:0},{name:'wheel',mesh:0}]),['wheel']),/Ambiguous/));
test('empty attachment node rejected',()=>assert.throws(()=>decodeStudioGlb(glb([{name:'body',mesh:0},{name:'wheel'}]),['wheel']),/no geometry/));
test('nonfinite transform fails before assembly',()=>assert.throws(()=>assembleStudioProduct(vehicle(),product(),[anchor('wheel-left',Infinity)]),/Invalid placement/));
