import type {Face} from './studio-mesh';

// Interleaved positions, normals, and linearized RGB; independent triangles.
export function triangulateStudioFaces(faces:Face[]):Float32Array{
 const values:number[]=[];
 for(const face of faces){
  if(face.v.length<3||!/^#[0-9a-f]{6}$/i.test(face.color))continue;
  const color=[1,3,5].map(i=>Math.pow(parseInt(face.color.slice(i,i+2),16)/255,2.2));
  for(let i=1;i<face.v.length-1;i++){
   const a=face.v[0],b=face.v[i],c=face.v[i+1];
   if(![...a,...b,...c].every(Number.isFinite))continue;
   const u=b.map((n,j)=>n-a[j]),v=c.map((n,j)=>n-a[j]);
   const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   const length=Math.hypot(...n);
   if(length<1e-8)continue;
   const normal=n.map(x=>x/length);
   for(const p of [a,b,c])values.push(...p,...normal,...color);
  }
 }
 return new Float32Array(values);
}
