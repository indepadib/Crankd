import type {Face,Vec} from './studio-mesh';
import type {SlotAnchor} from './studio-catalog';
import {decodeStudioGlb,fitStudioCamera} from './studio-glb.ts';

function position(p:Vec,a:SlotAnchor):Vec{
 const [rx,ry,rz]=a.rotationDeg.map(v=>v*Math.PI/180);
 const [x,y,z]=p;
 const y1=y*Math.cos(rx)-z*Math.sin(rx),z1=y*Math.sin(rx)+z*Math.cos(rx);
 const x2=x*Math.cos(ry)+z1*Math.sin(ry),z2=-x*Math.sin(ry)+z1*Math.cos(ry);
 return [x2*Math.cos(rz)-y1*Math.sin(rz)+a.positionM[0],x2*Math.sin(rz)+y1*Math.cos(rz)+a.positionM[1],z2+a.positionM[2]];
}
// The product GLB must have a reviewed local mounting origin, in metres, with the
// declared orientation. No scaling, mirroring, or inferred fitment occurs.
export function assembleStudioProduct(vehicleBytes:ArrayBuffer,productBytes:ArrayBuffer,anchors:readonly SlotAnchor[]):Face[]{
 if(!anchors.length||anchors.length>4||new Set(anchors.map(a=>a.node)).size!==anchors.length||anchors.some(a=>!a.node.trim()||a.positionM.length!==3||a.rotationDeg.length!==3||![...a.positionM,...a.rotationDeg].every(Number.isFinite)))throw Error('Invalid placement anchors');
 const base=decodeStudioGlb(vehicleBytes);
 const remaining=decodeStudioGlb(vehicleBytes,anchors.map(a=>a.node));
 const product=decodeStudioGlb(productBytes);
 if(remaining.length+product.length*anchors.length>16000)throw Error('Assembly triangle budget exceeded');
 const assembled=[...remaining,...anchors.flatMap(anchor=>product.map(face=>({color:face.color,v:face.v.map(p=>position(p,anchor))})))];
 return fitStudioCamera(assembled,base);
}
