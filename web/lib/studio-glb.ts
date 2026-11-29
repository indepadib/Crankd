import type {Face,Vec} from './studio-mesh';
import type {AssetRef} from './studio-catalog';

export const MAX_GLB_BYTES=16*1024*1024;
const MAX_TRIANGLES=16000;
type View={buffer:number;byteOffset?:number;byteLength:number;byteStride?:number};
type Accessor={bufferView:number;byteOffset?:number;componentType:number;type:string;count:number;normalized?:boolean;sparse?:unknown};
type Primitive={attributes:{POSITION?:number};indices?:number;material?:number;mode?:number;targets?:unknown};
type Node={name?:string;mesh?:number;children?:number[];matrix?:number[];translation?:number[];rotation?:number[];scale?:number[];skin?:unknown};
type Material={pbrMetallicRoughness?:{baseColorFactor?:number[];baseColorTexture?:unknown};normalTexture?:unknown;occlusionTexture?:unknown;emissiveTexture?:unknown;alphaMode?:string;extensions?:unknown};
type Doc={asset:{version:string};buffers:{byteLength:number;uri?:string}[];bufferViews:View[];accessors:Accessor[];nodes:Node[];meshes:{primitives:Primitive[]}[];scenes:{nodes:number[]}[];scene?:number;materials?:Material[];images?:unknown[];textures?:unknown[];extensionsUsed?:unknown[];extensionsRequired?:unknown[];animations?:unknown[];skins?:unknown[]};
const requireCondition=(ok:unknown,msg:string)=>{if(!ok)throw Error(msg);};
const uint=(n:number)=>Number.isSafeInteger(n)&&n>=0;
const identity=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const finite=(a:number[],n:number)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
function multiply(a:number[],b:number[]){return Array.from({length:16},(_,i)=>{const col=Math.floor(i/4),row=i%4;return [0,1,2,3].reduce((sum,k)=>sum+a[k*4+row]*b[col*4+k],0);});}
function local(node:Node){
 if(node.matrix!==undefined){requireCondition(finite(node.matrix,16)&&node.matrix[3]===0&&node.matrix[7]===0&&node.matrix[11]===0&&node.matrix[15]===1,'Invalid affine matrix');return node.matrix;}
 const t=node.translation??[0,0,0],q=node.rotation??[0,0,0,1],s=node.scale??[1,1,1];
 requireCondition(finite(t,3)&&finite(q,4)&&finite(s,3)&&s.every(x=>x!==0),'Invalid TRS');
 const length=Math.hypot(...q);requireCondition(Math.abs(length-1)<.001,'Invalid quaternion');
 const [x,y,z,w]=q.map(v=>v/length);
 return [(1-2*y*y-2*z*z)*s[0],(2*x*y+2*z*w)*s[0],(2*x*z-2*y*w)*s[0],0,(2*x*y-2*z*w)*s[1],(1-2*x*x-2*z*z)*s[1],(2*y*z+2*x*w)*s[1],0,(2*x*z+2*y*w)*s[2],(2*y*z-2*x*w)*s[2],(1-2*x*x-2*y*y)*s[2],0,...t,1];
}
function transform(p:Vec,m:number[]):Vec{return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];}
function materialColor(m?:Material){
 requireCondition(!m?.extensions&&!m?.pbrMetallicRoughness?.baseColorTexture&&!m?.normalTexture&&!m?.occlusionTexture&&!m?.emissiveTexture&&(!m?.alphaMode||m.alphaMode==='OPAQUE'),'Textured or transparent material requires full renderer');
 const rgba=m?.pbrMetallicRoughness?.baseColorFactor??[.58,.58,.58,1];
 requireCondition(finite(rgba,4)&&rgba.every(v=>v>=0&&v<=1)&&rgba[3]===1,'Invalid opaque material');
 return '#'+rgba.slice(0,3).map(x=>Math.round(Math.pow(x,1/2.2)*255).toString(16).padStart(2,'0')).join('');
}
// Intentionally narrow static, untextured, opaque triangle subset; not general glTF support.
export function decodeStudioGlb(bytes:ArrayBuffer,excludeNodes:readonly string[]=[]):Face[]{
 requireCondition(new Set(excludeNodes).size===excludeNodes.length&&excludeNodes.every(n=>typeof n==='string'&&n.trim()),'Invalid replacement nodes');
 const excluded=new Set(excludeNodes),found=new Set<string>(),removedGeometry=new Set<string>();
 const d=new DataView(bytes),size=bytes.byteLength;
 requireCondition(size>=28&&size<=MAX_GLB_BYTES&&d.getUint32(0,true)===0x46546c67&&d.getUint32(4,true)===2&&d.getUint32(8,true)===size,'Invalid GLB header');
 const jsonLength=d.getUint32(12,true),binStart=20+jsonLength+8;
 requireCondition(jsonLength>0&&jsonLength%4===0&&jsonLength<=2*1024*1024&&binStart<=size&&d.getUint32(16,true)===0x4e4f534a,'Invalid JSON chunk');
 const doc=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(bytes,20,jsonLength))) as Doc;
 const binLength=d.getUint32(binStart-8,true);
 requireCondition(d.getUint32(binStart-4,true)===0x004e4942&&binLength%4===0&&binStart+binLength===size,'Invalid BIN chunk');
 requireCondition(doc?.asset?.version==='2.0'&&!doc.extensionsUsed?.length&&!doc.extensionsRequired?.length&&!doc.animations?.length&&!doc.skins?.length&&!doc.images?.length&&!doc.textures?.length,'Unsupported GLB feature');
 requireCondition(Array.isArray(doc.buffers)&&doc.buffers.length===1&&doc.buffers[0].uri===undefined&&uint(doc.buffers[0].byteLength)&&doc.buffers[0].byteLength<=binLength&&binLength-doc.buffers[0].byteLength<=3,'Invalid embedded buffer');
 requireCondition(Array.isArray(doc.nodes)&&doc.nodes.length<=400&&Array.isArray(doc.meshes)&&doc.meshes.length<=150&&Array.isArray(doc.bufferViews)&&doc.bufferViews.length<=1200&&Array.isArray(doc.accessors)&&doc.accessors.length<=1500,'Asset complexity limit');
 function accessor(index:number,type:string,components:number,allowed:number[]){
  requireCondition(uint(index)&&index<doc.accessors.length,'Invalid accessor index');
  const a=doc.accessors[index];requireCondition(a&&a.type===type&&allowed.includes(a.componentType)&&!a.normalized&&!a.sparse&&uint(a.count)&&a.count>0&&a.count<=300000&&uint(a.bufferView)&&a.bufferView<doc.bufferViews.length,'Unsupported accessor');
  const v=doc.bufferViews[a.bufferView],width=a.componentType===5121?1:a.componentType===5123?2:4,element=width*components,stride=v?.byteStride??element,offset=(v?.byteOffset??0)+(a.byteOffset??0);
  requireCondition(v&&v.buffer===0&&uint(v.byteOffset??0)&&uint(a.byteOffset??0)&&uint(v.byteLength)&&uint(stride)&&stride>=element&&stride%width===0&&offset%width===0&&(a.byteOffset??0)+(a.count-1)*stride+element<=v.byteLength&&(v.byteOffset??0)+v.byteLength<=doc.buffers[0].byteLength,'Accessor outside buffer');
  const read=(i:number,j:number)=>{requireCondition(uint(i)&&i<a.count,'Index outside accessor');const p=binStart+offset+i*stride+j*width;return a.componentType===5126?d.getFloat32(p,true):a.componentType===5125?d.getUint32(p,true):a.componentType===5123?d.getUint16(p,true):d.getUint8(p);};
  return {count:a.count,read};
 }
 const result:Face[]=[];const visited=new Set<number>();
 function walk(index:number,parent:number[],hiddenBy:string|null=null){
  requireCondition(uint(index)&&index<doc.nodes.length&&!visited.has(index),'Invalid or repeated node');
  visited.add(index);const node=doc.nodes[index];requireCondition(node&&!node.skin,'Unsupported node');const matrix=multiply(parent,local(node));
  let hidden=hiddenBy;
  if(node.name&&excluded.has(node.name)){requireCondition(!found.has(node.name)&&!hiddenBy,'Ambiguous or nested replacement node');found.add(node.name);hidden=node.name;}
  if(node.mesh!==undefined){
   requireCondition(uint(node.mesh)&&node.mesh<doc.meshes.length,'Invalid mesh');const mesh=doc.meshes[node.mesh];
   requireCondition(Array.isArray(mesh.primitives)&&mesh.primitives.length<=32,'Primitive limit');
   for(const primitive of mesh.primitives){
    requireCondition((primitive.mode??4)===4&&primitive.targets===undefined&&primitive.attributes?.POSITION!==undefined,'Expected static triangles');
    const p=accessor(primitive.attributes.POSITION!, 'VEC3',3,[5126]);
    const indices=primitive.indices===undefined?null:accessor(primitive.indices,'SCALAR',1,[5121,5123,5125]);const count=indices?.count??p.count;
    requireCondition(count%3===0&&count/3<=MAX_TRIANGLES,'Triangle budget exceeded');
    if(hidden){removedGeometry.add(hidden);continue;}
    requireCondition(result.length+count/3<=MAX_TRIANGLES,'Triangle budget exceeded');
    if(primitive.material!==undefined)requireCondition(uint(primitive.material)&&primitive.material<(doc.materials?.length??0),'Invalid material');
    const color=materialColor(primitive.material===undefined?undefined:doc.materials?.[primitive.material]);
    for(let i=0;i<count;i+=3){
     const v=[i,i+1,i+2].map(j=>{const k=indices?indices.read(j,0):j;const point=transform([p.read(k,0),p.read(k,1),p.read(k,2)],matrix);requireCondition(point.every(Number.isFinite),'Invalid vertex');return point;});
     result.push({v,color});
    }
   }
  }
  for(const child of node.children??[])walk(child,matrix,hidden);
 }
 const scene=doc.scenes?.[doc.scene??0];requireCondition(Array.isArray(scene?.nodes)&&scene.nodes.length>0,'Missing active scene');for(const index of scene.nodes)walk(index,identity());
 requireCondition(excludeNodes.every(n=>found.has(n)&&removedGeometry.has(n)),'Replacement node missing or has no geometry');
 requireCondition(result.length>0,'Empty geometry');
 return result;
}
// Fit camera only; geometry is not altered for technical compatibility assessments.
// glTF Y-up + Z-longitudinal convention is a reviewed intake requirement.
export function fitStudioCamera(faces:Face[],reference:Face[]=faces):Face[]{
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const f of reference)for(const p of f.v)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k]);}
 const span=Math.max(...hi.map((x,i)=>x-lo[i]));requireCondition(Number.isFinite(span)&&span>0,'Invalid geometry extent');
 const scale=4.3/span,cx=(lo[0]+hi[0])/2,cz=(lo[2]+hi[2])/2;
 return faces.map(f=>({color:f.color,v:f.v.map(([x,y,z]):Vec=>[(z-cz)*scale,(y-lo[1])*scale,(cx-x)*scale])}));
}
export async function loadReviewedGlbBytes(asset:AssetRef,signal:AbortSignal):Promise<ArrayBuffer>{
 requireCondition(/^\/studio-assets\/[a-zA-Z0-9_./-]+\.glb$/.test(asset.path)&&!asset.path.includes('..')&&/^[a-f0-9]{64}$/i.test(asset.sha256),'Invalid registered asset');
 const response=await fetch(asset.path,{signal,redirect:'error',credentials:'same-origin'});
 requireCondition(response.ok&&!!response.body,'Asset unavailable');
 const length=Number(response.headers.get('content-length')??0);requireCondition(!length||length<=MAX_GLB_BYTES,'Asset too large');
 const reader=response.body!.getReader();const parts:Uint8Array[]=[];let total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_GLB_BYTES){await reader.cancel();throw Error('Asset too large');}parts.push(value);}}
 finally{reader.releaseLock();}
 const bytes=new Uint8Array(total);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length;}
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 requireCondition(digest===asset.sha256.toLowerCase(),'Asset integrity mismatch');
 return bytes.buffer;
}

export async function loadReviewedGlb(asset:AssetRef,signal:AbortSignal):Promise<Face[]>{return fitStudioCamera(decodeStudioGlb(await loadReviewedGlbBytes(asset,signal)));}
