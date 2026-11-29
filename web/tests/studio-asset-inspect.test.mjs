import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inspectGlb} from '../scripts/studio-asset-inspect.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
function model(){return {asset:{version:'2.0'},buffers:[{byteLength:36}],bufferViews:[{buffer:0,byteLength:36}],accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3'}],meshes:[{primitives:[{attributes:{POSITION:0}}]}],nodes:[{name:'wheel-anchor',mesh:0}],scenes:[{nodes:[0]}],scene:0};}
function glb(doc=model()){
 const raw=Buffer.from(JSON.stringify(doc));const json=Buffer.alloc(Math.ceil(raw.length/4)*4,32);raw.copy(json);
 const bytes=Buffer.alloc(20+json.length+8+36);bytes.writeUInt32LE(0x46546c67,0);bytes.writeUInt32LE(2,4);bytes.writeUInt32LE(bytes.length,8);bytes.writeUInt32LE(json.length,12);bytes.writeUInt32LE(0x4e4f534a,16);json.copy(bytes,20);bytes.writeUInt32LE(36,20+json.length);bytes.writeUInt32LE(0x004e4942,24+json.length);return bytes;
}
const inspect=(doc,anchors=[])=>{const b=glb(doc);return inspectGlb(b,hash(b),anchors);};
test('accepts minimal synthetic embedded geometry and unique active anchor',()=>assert.equal(inspect(model(),['wheel-anchor']).vertices,3));
test('rejects incorrect hash',()=>assert.throws(()=>inspectGlb(glb(),'0'.repeat(64)),/SHA-256/));
test('rejects invalid header and truncated bytes',()=>{const b=glb();b.writeUInt32LE(1,4);assert.throws(()=>inspectGlb(b,hash(b)),/header/);const c=glb().subarray(0,-1);assert.throws(()=>inspectGlb(c,hash(c)),/header/);});
test('rejects external buffer and image',()=>{const a=model();a.buffers[0].uri='https://example.invalid/external.bin';assert.throws(()=>inspect(a),/embedded BIN/);const b=model();b.images=[{uri:'https://example.invalid/image.png'}];assert.throws(()=>inspect(b),/embedded PNG/);});
test('rejects unreviewed extensions',()=>{const a=model();a.extensionsUsed=['KHR_draco_mesh_compression'];assert.throws(()=>inspect(a),/Extensions/);});
test('rejects invalid buffer bounds',()=>{const a=model();a.bufferViews[0].byteLength=100;assert.throws(()=>inspect(a),/outside BIN/);});
test('rejects excessive vertex count',()=>{const a=model();a.accessors[0].count=300001;assert.throws(()=>inspect(a),/Unsupported accessor/);});
test('rejects missing or duplicate scene anchors',()=>{assert.throws(()=>inspect(model(),['missing']),/anchor/);const a=model();a.nodes.push({name:'wheel-anchor'});a.scenes[0].nodes.push(1);assert.throws(()=>inspect(a,['wheel-anchor']),/ambiguous/);});
test('rejects cyclic nodes and scenes without renderable mesh',()=>{const a=model();a.nodes[0].children=[0];assert.throws(()=>inspect(a),/repeated/);const b=model();delete b.nodes[0].mesh;assert.throws(()=>inspect(b),/No renderable/);});
