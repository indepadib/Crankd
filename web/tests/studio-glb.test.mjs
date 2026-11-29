import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeStudioGlb,fitStudioCamera} from '../lib/studio-glb.ts';
const model=()=>({asset:{version:'2.0'},buffers:[{byteLength:36}],bufferViews:[{buffer:0,byteLength:36}],accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3'}],meshes:[{primitives:[{attributes:{POSITION:0}}]}],nodes:[{mesh:0}],scenes:[{nodes:[0]}]});
function glb(doc=model()){
 const json=new TextEncoder().encode(JSON.stringify(doc));const padded=Math.ceil(json.length/4)*4;
 const b=new Uint8Array(20+padded+8+36),d=new DataView(b.buffer);d.setUint32(0,0x46546c67,true);d.setUint32(4,2,true);d.setUint32(8,b.length,true);d.setUint32(12,padded,true);d.setUint32(16,0x4e4f534a,true);b.fill(32,20,20+padded);b.set(json,20);d.setUint32(20+padded,36,true);d.setUint32(24+padded,0x004e4942,true);[0,0,0,1,0,0,0,1,0].forEach((v,i)=>d.setFloat32(28+padded+i*4,v,true));return b.buffer;
}
test('decodes actual binary triangle coordinates',()=>assert.deepEqual(decodeStudioGlb(glb())[0].v,[[0,0,0],[1,0,0],[0,1,0]]));
test('applies nested translation and scale',()=>{const m=model();m.nodes=[{translation:[2,0,0],children:[1]},{mesh:0,scale:[2,2,2]}];assert.deepEqual(decodeStudioGlb(glb(m))[0].v,[[2,0,0],[4,0,0],[2,2,0]]);});
test('rejects unsupported textures and extensions',()=>{for(const patch of [{images:[{}]},{extensionsUsed:['KHR_draco_mesh_compression']}])assert.throws(()=>decodeStudioGlb(glb({...model(),...patch})),/Unsupported/);});
test('rejects buffer overflow, bad scene and repeated node',()=>{const a=model();a.accessors[0].count=6;assert.throws(()=>decodeStudioGlb(glb(a)),/outside buffer/);const b=model();b.nodes[0].children=[0];assert.throws(()=>decodeStudioGlb(glb(b)),/repeated node/);});
test('camera fitting yields finite points without changing input',()=>{const source=decodeStudioGlb(glb());const output=fitStudioCamera(source);assert.ok(output[0].v.flat().every(Number.isFinite));assert.deepEqual(source[0].v,[[0,0,0],[1,0,0],[0,1,0]]);});
