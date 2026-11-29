import {createHash} from 'node:crypto';
import {readFile,realpath,stat} from 'node:fs/promises';
import {resolve,relative,isAbsolute} from 'node:path';
import {TextDecoder} from 'node:util';

export const MAX_ASSET_BYTES=16*1024*1024;
const MAX_JSON_BYTES=2*1024*1024;
const check=(condition,message)=>{if(!condition)throw new Error(message);};
const integer=(n)=>Number.isSafeInteger(n)&&n>=0;
const list=(v)=>Array.isArray(v)?v:[];

export function inspectGlb(bytes,expectedHash,requiredNodes=[]){
 check(Buffer.isBuffer(bytes)&&bytes.length>=20&&bytes.length<=MAX_ASSET_BYTES,'Asset size outside budget');
 check(/^[a-f0-9]{64}$/i.test(expectedHash)&&createHash('sha256').update(bytes).digest('hex')===expectedHash.toLowerCase(),'SHA-256 mismatch');
 check(bytes.readUInt32LE(0)===0x46546c67&&bytes.readUInt32LE(4)===2&&bytes.readUInt32LE(8)===bytes.length,'Invalid GLB 2 header');
 const jsonLength=bytes.readUInt32LE(12);
 check(bytes.readUInt32LE(16)===0x4e4f534a&&jsonLength>0&&jsonLength%4===0&&jsonLength<=MAX_JSON_BYTES&&20+jsonLength<=bytes.length,'Invalid JSON chunk');
 const model=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(20,20+jsonLength)));
 check(model&&typeof model==='object'&&model.asset?.version==='2.0','Expected glTF 2.0');
 const next=20+jsonLength;
 let binLength=0;
 if(next<bytes.length){
  check(next+8<=bytes.length,'Truncated BIN header');
  binLength=bytes.readUInt32LE(next);
  check(bytes.readUInt32LE(next+4)===0x004e4942&&binLength%4===0&&next+8+binLength===bytes.length,'Invalid BIN chunk or trailing data');
 }
 // Initial intake deliberately supports only self-contained, uncompressed core assets.
 check(!list(model.extensionsUsed).length&&!list(model.extensionsRequired).length,'Extensions require separate renderer review');
 const buffers=list(model.buffers),views=list(model.bufferViews),accessors=list(model.accessors),nodes=list(model.nodes),meshes=list(model.meshes),scenes=list(model.scenes),images=list(model.images),textures=list(model.textures);
 check(buffers.length===1&&buffers[0]&&buffers[0].uri===undefined&&integer(buffers[0].byteLength)&&buffers[0].byteLength>0&&buffers[0].byteLength<=binLength&&binLength-buffers[0].byteLength<=3,'Expected embedded BIN buffer');
 check(nodes.length>0&&nodes.length<=400&&meshes.length>0&&meshes.length<=150&&views.length<=1200&&accessors.length<=1500&&images.length<=24&&textures.length<=48,'Asset structure outside budget');
 const validIndex=(index,arr)=>integer(index)&&index<arr.length;
 for(const view of views)check(view&&view.buffer===0&&integer(view.byteOffset??0)&&integer(view.byteLength)&&view.byteLength>0&&(view.byteOffset??0)+view.byteLength<=buffers[0].byteLength,'Buffer view outside BIN');
 let vertices=0;
 for(const accessor of accessors)check(accessor&&integer(accessor.count)&&accessor.count<=300000&&validIndex(accessor.bufferView,views)&&accessor.sparse===undefined,'Unsupported accessor');
 for(const mesh of meshes){
  check(Array.isArray(mesh.primitives)&&mesh.primitives.length>0&&mesh.primitives.length<=32,'Invalid primitive count');
  for(const primitive of mesh.primitives){
   const position=primitive.attributes?.POSITION;
   check((primitive.mode??4)===4&&validIndex(position,accessors),'Expected triangle geometry with POSITION');
   const a=accessors[position];check(a.type==='VEC3'&&a.componentType===5126&&a.count>0,'Invalid POSITION accessor');
   if(primitive.indices!==undefined)check(validIndex(primitive.indices,accessors),'Invalid indices reference');
   vertices+=a.count;
  }
 }
 check(vertices<=300000,'Vertex budget exceeded');
 for(const image of images)check(image&&image.uri===undefined&&validIndex(image.bufferView,views)&&['image/png','image/jpeg'].includes(image.mimeType),'Images must be embedded PNG/JPEG');
 for(const texture of textures)check(texture&&validIndex(texture.source,images),'Invalid texture source');
 const scene=scenes[model.scene??0];check(scene&&Array.isArray(scene.nodes)&&scene.nodes.length>0,'Missing active scene');
 const reached=new Set(),active=new Set();
 function walk(index){
  check(validIndex(index,nodes)&&!active.has(index)&&!reached.has(index),'Invalid or repeated scene node');
  const node=nodes[index];check(node&&typeof node==='object','Invalid node');
  if(node.mesh!==undefined)check(validIndex(node.mesh,meshes),'Invalid node mesh');
  reached.add(index);active.add(index);for(const child of list(node.children))walk(child);active.delete(index);
 }
 for(const index of scene.nodes)walk(index);
 check([...reached].some(i=>nodes[i].mesh!==undefined),'No renderable mesh in active scene');
 for(const name of requiredNodes)check(typeof name==='string'&&name.trim()&&[...reached].filter(i=>nodes[i].name===name).length===1,'Missing or ambiguous active scene anchor: '+name);
 return {bytes:bytes.length,nodes:nodes.length,meshes:meshes.length,vertices,images:images.length};
}

export async function inspectAsset(asset,publicRoot){
 check(/^\/studio-assets\/[a-zA-Z0-9_./-]+\.glb$/.test(asset.path)&&!asset.path.includes('..'),'Unsafe asset path');
 const root=await realpath(publicRoot);
 const file=await realpath(resolve(root,'.'+asset.path));
 const rel=relative(root,file);check(rel.startsWith('studio-assets/')&&!isAbsolute(rel),'Asset escapes public studio directory');
 const info=await stat(file);check(info.isFile()&&info.size<=MAX_ASSET_BYTES,'Asset exceeds file size budget');
 return inspectGlb(await readFile(file),asset.sha256,(asset.anchors||[]).map(a=>a.node));
}
