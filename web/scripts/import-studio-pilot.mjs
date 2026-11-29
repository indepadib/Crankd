import {mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {embeddedStudioBuffers} from '../lib/studio-embedded-buffers.mjs';
import {inspectStudioHierarchy} from '../lib/studio-asset-inventory.mjs';
const source='https://raw.githubusercontent.com/lukaizj/car-mod-saas/2a4cbf3b06769d7dff84bfdd3d1f445ef672be1a/public/models/bmw-m4.web.glb';
const hash='1a072ff0aee180b1c13d60c0ae47c93e7c151240c532b60101449a651531b3e1';
const size=3886832;
const dir=new URL('../public/studio-pilot/',import.meta.url),file=new URL('bmw-m4.web.glb',dir);
const valid=b=>b.length===size&&b.toString('ascii',0,4)==='glTF'&&b.readUInt32LE(4)===2&&b.readUInt32LE(8)===b.length&&createHash('sha256').update(b).digest('hex')===hash;
const manifest=new URL('manifest.json',dir);
await mkdir(dir,{recursive:true});
try{
let bytes;try{bytes=await readFile(file);}catch{}
if(!bytes||!valid(bytes)){
 const response=await fetch(source,{redirect:'error',signal:AbortSignal.timeout(30000)});
 if(!response.ok||!response.body)throw Error('Pinned BMW asset unavailable: HTTP '+response.status);
 console.log('BMW source response:',response.status,response.headers.get('content-type'),response.headers.get('content-length'));
 const reader=response.body.getReader(),chunks=[];let length=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>size){await reader.cancel();throw Error('BMW size mismatch');}chunks.push(Buffer.from(value));}}finally{reader.releaseLock();}
 bytes=Buffer.concat(chunks);if(!valid(bytes))throw Error('BMW GLB integrity failure: '+bytes.length+' bytes, SHA-256 '+createHash('sha256').update(bytes).digest('hex'));
 await mkdir(dir,{recursive:true});await writeFile(file,bytes);
}
const length=bytes.readUInt32LE(12);
if(bytes.readUInt32LE(16)!==0x4e4f534a||20+length>bytes.length)throw Error('Invalid GLB JSON chunk');
const model=JSON.parse(bytes.subarray(20,20+length).toString('utf8'));
if(!embeddedStudioBuffers(model))throw Error('Unsupported buffer/image structure: '+JSON.stringify({buffers:(model.buffers??[]).map(b=>({hasUri:b.uri!==undefined,byteLength:b.byteLength,extensions:Object.keys(b.extensions??{})})),images:(model.images??[]).map(i=>({hasUri:i.uri!==undefined,hasBufferView:i.bufferView!==undefined,mimeType:i.mimeType})),extensions:model.extensionsUsed??[]}));
console.log('BMW M4 actual GLB imported and SHA-256 verified',bytes.length,'bytes; materials:',JSON.stringify((model.materials??[]).map(m=>m.name)));console.log('Extensions:',JSON.stringify(model.extensionsUsed??[]));
const inventory=inspectStudioHierarchy(model);console.log('Verified binary inventory:',JSON.stringify({nodes:inventory.nodeCount,meshNodes:inventory.meshNodeCount,triangleInstances:inventory.triangleInstances,warnings:inventory.warnings.length}));

await writeFile(manifest,JSON.stringify({available:true,bytes:bytes.length,sha256:hash,materials:(model.materials??[]).map(m=>m.name??''),nodes:(model.nodes??[]).map(n=>n.name??''),extensions:model.extensionsUsed??[],inventorySummary:{nodes:inventory.nodeCount,meshNodes:inventory.meshNodeCount,triangleInstances:inventory.triangleInstances}},null,2));
}catch(e){
 console.error('BMW asset import failed:',e instanceof Error?e.message:String(e));
 await rm(file,{force:true});
 await writeFile(manifest,JSON.stringify({available:false,reason:'asset-unavailable'}));
 if(!process.argv.includes('--optional'))process.exitCode=1;
 else console.warn('BMW disabled in this preview; Khronos/local GLB remains available.');
}
