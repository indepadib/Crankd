import test from 'node:test';
import assert from 'node:assert/strict';
import {embeddedStudioBuffers} from '../lib/studio-embedded-buffers.mjs';
const sample=()=>({buffers:[{byteLength:100},{byteLength:240,extensions:{EXT_meshopt_compression:{fallback:true}}}],extensionsRequired:['EXT_meshopt_compression'],bufferViews:[{buffer:1,byteLength:240,extensions:{EXT_meshopt_compression:{buffer:0,byteLength:60,count:20,byteStride:12}}},{buffer:0,byteOffset:60,byteLength:40}],images:[{bufferView:1,mimeType:'image/webp'}]});
test('accepts required meshopt embedded fallback',()=>assert.equal(embeddedStudioBuffers(sample()),true));
test('rejects external URI',()=>{const a=sample();a.buffers[0].uri='external.bin';assert.equal(embeddedStudioBuffers(a),false);});
test('rejects uncompressed fallback references and optional compression',()=>{const a=sample();delete a.bufferViews[0].extensions;assert.equal(embeddedStudioBuffers(a),false);const b=sample();b.extensionsRequired=[];assert.equal(embeddedStudioBuffers(b),false);});
test('rejects compressed source outside embedded binary and size mismatch',()=>{const a=sample();a.bufferViews[0].extensions.EXT_meshopt_compression.byteLength=101;assert.equal(embeddedStudioBuffers(a),false);const b=sample();b.bufferViews[0].extensions.EXT_meshopt_compression.count=21;assert.equal(embeddedStudioBuffers(b),false);});
