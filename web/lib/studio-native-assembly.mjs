import {Matrix4,Vector3,Group} from 'three';

// Explicit, unique hierarchy paths; no fuzzy matching or name-only fallback.
export function resolveAssemblyPath(root,path){
 if(!Array.isArray(path)||!path.length||path.length>40||path.some(p=>typeof p!=='string'||!p.trim()))throw Error('Invalid assembly path');
 let node=root;
 for(const part of path){const matches=node.children.filter(c=>c.name===part);if(matches.length!==1)throw Error('Missing or ambiguous assembly node: '+part);node=matches[0];}
 return node;
}
const ancestor=(a,b)=>{for(let n=b;n;n=n.parent)if(n===a)return true;return false;};
function rigid(m){
 const e=m.elements;if(e.some(x=>!Number.isFinite(x))||Math.abs(e[3])+Math.abs(e[7])+Math.abs(e[11])>1e-6||Math.abs(e[15]-1)>1e-6)return false;
 const x=new Vector3().setFromMatrixColumn(m,0),y=new Vector3().setFromMatrixColumn(m,1),z=new Vector3().setFromMatrixColumn(m,2);
 return [x,y,z].every(v=>Math.abs(v.length()-1)<1e-5)&&Math.abs(x.dot(y))<1e-5&&Math.abs(y.dot(z))<1e-5&&Math.abs(z.dot(x))<1e-5&&Math.abs(m.determinant()-1)<1e-5;
}
function localFrame(root,node){
 root.updateWorldMatrix(true,true);
 if(!Number.isFinite(root.matrixWorld.determinant())||Math.abs(root.matrixWorld.determinant())<1e-12)throw Error('Singular assembly root');
 const m=new Matrix4().copy(root.matrixWorld).invert().multiply(node.matrixWorld);
 if(!rigid(m))throw Error('Mount frame has scale, reflection or shear; normalize in asset preparation');
 return m;
}
// One controller owns replacements on a single static, meter-normalized vehicle root.
// Product scene must be a separately reviewed, detached GLB scene. Clones share its
// geometry/material resources; caller owns those resources until clear/dispose.
export function createNativeAssembly(root){
 const active=new Map();let closed=false;
 function remove(slot){const old=active.get(slot);if(!old)return;old.group.removeFromParent();for(const [n,visible] of old.originals)n.visible=visible;active.delete(slot);}
 function replace(slot,product,placements){
  if(closed||typeof slot!=='string'||!slot.trim()||!product||product.parent||product===root||!Array.isArray(placements)||placements.length<1||placements.length>4)throw Error('Invalid assembly replacement');
  if(product.children.length===0)throw Error('Empty replacement model');
  let meshes=0;product.traverse(n=>{if(n.isSkinnedMesh||n.isInstancedMesh||n.isLight||n.isCamera)throw Error('Only static visual product geometry supported');if(n.isMesh)meshes++;});if(!meshes)throw Error('Missing replacement mesh');
  const next=new Group();next.name='VROOQ replacement: '+slot;
  const originals=[],used=[],old=active.get(slot);
  for(const placement of placements){
   const target=resolveAssemblyPath(root,placement.originalPath),mount=resolveAssemblyPath(root,placement.mountPath),partMount=resolveAssemblyPath(product,placement.productMountPath);
   if(used.some(n=>ancestor(n,target)||ancestor(target,n)))throw Error('Overlapping replacement targets');
   for(const [key,entry] of active){if(key!==slot&&entry.originals.some(([n])=>ancestor(n,target)||ancestor(target,n)||ancestor(n,mount)))throw Error('Conflicting active component');if(ancestor(entry.group,target)||ancestor(entry.group,mount))throw Error('Replacement cannot target generated geometry');}
   // The mount cannot be inside a different hidden original. Original own descendants
   // are permitted as source frames; their matrices are still defined while hidden.
   used.push(target);
   const transform=localFrame(root,mount).multiply(localFrame(product,partMount).invert());
   if(!rigid(transform))throw Error('Invalid placement transform');
   const clone=product.clone(true);clone.matrixAutoUpdate=false;clone.matrix.copy(transform);clone.matrixWorldNeedsUpdate=true;next.add(clone);
   originals.push([target,old?.originals.find(([n])=>n===target)?.[1]??target.visible]);
  }
  // Prepare all placements before mutating any source object.
  remove(slot);for(const [n] of originals)n.visible=false;root.add(next);active.set(slot,{group:next,originals});root.updateWorldMatrix(true,true);return next;
 }
 return {replace,restore:remove,clear(){for(const slot of [...active.keys()])remove(slot);},dispose(){for(const slot of [...active.keys()])remove(slot);closed=true;},get slots(){return [...active.keys()];}};
}
