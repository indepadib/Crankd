// Original procedural concept geometry. Units are illustrative, not OEM dimensions.
export type Vec=[number,number,number];
export type Face={v:Vec[];color:string};
export type Build={paint:string;wheel:string;roof:boolean;spoiler:boolean;tint:boolean};
export const PAINTS=[{id:'silver',label:'Argent',color:'#a3a9b4'},{id:'graphite',label:'Graphite',color:'#444b55'},{id:'white',label:'Blanc',color:'#e4e7ec'},{id:'red',label:'Rouge',color:'#b52a35'},{id:'blue',label:'Bleu',color:'#255bb1'},{id:'green',label:'Vert',color:'#3f6956'},{id:'orange',label:'Orange',color:'#d66b24'}] as const;
export const WHEELS=[{id:'classic',label:'5 branches',spokes:5,color:'#b9bec6'},{id:'sport',label:'10 branches',spokes:10,color:'#292d33'},{id:'mesh',label:'Multibranches',spokes:16,color:'#b6a073'}] as const;
export const STOCK:Build={paint:'silver',wheel:'classic',roof:false,spoiler:false,tint:false};
export function normalizeBuild(value:unknown):Build|null{
 if(!value||typeof value!=='object')return null;
 const b=value as Partial<Build>;
 if(!PAINTS.some(p=>p.id===b.paint)||!WHEELS.some(w=>w.id===b.wheel)||typeof b.roof!=='boolean'||typeof b.spoiler!=='boolean'||typeof b.tint!=='boolean')return null;
 return {paint:b.paint!,wheel:b.wheel!,roof:b.roof,spoiler:b.spoiler,tint:b.tint};
}
export function meshFor(b:Build):Face[]{
 const color=PAINTS.find(p=>p.id===b.paint)?.color||PAINTS[0].color;
 const wheel=WHEELS.find(w=>w.id===b.wheel)||WHEELS[0];
 const f:Face[]=[];const add=(v:Vec[],color:string)=>f.push({v,color});
 // Closed faceted body shell and tapered upper cabin.
 const section=(x:number,y0:number,y1:number,width:number,topWidth:number):Vec[]=>[[x,y0,-width*.85],[x,y0,width*.85],[x,y1-.16,width],[x,y1,topWidth],[x,y1,-topWidth],[x,y1-.16,-width]];
 const profiles=[[-2.18,.42,.86,.73,.65],[-1.75,.38,1.02,.86,.75],[-.9,.38,1.08,.89,.77],[.9,.38,1.08,.89,.77],[1.78,.4,1.03,.86,.75],[2.12,.46,.88,.73,.64]];
 // Subdivide the shell at the wheel arches. The clearance is visual, not an engineering dimension.
 const positions=[...new Set([...profiles.map(p=>p[0]),...[-1.33,1.33].flatMap(cx=>Array.from({length:13},(_,i)=>cx+(i-6)*.08))])].sort((a,b)=>a-b);
 const rings=positions.map(x=>{
  const upper=profiles.findIndex(p=>p[0]>=x);
  if(upper<=0){const p=profiles[0];return section(p[0],p[1],p[2],p[3],p[4]);}
  const a=profiles[upper-1],b=profiles[upper],t=(x-a[0])/(b[0]-a[0]);
  const values=a.slice(1).map((v,i)=>v+(b[i+1]-v)*t);
  const distance=Math.min(Math.abs(x+1.33),Math.abs(x-1.33));
  const clearance=distance<.46?.44+Math.sqrt(.46*.46-distance*distance):0;
  const lower=Math.min(values[1]-.18,Math.max(values[0],clearance));
  return section(x,lower,values[1],values[2],values[3]);
 });
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<6;j++)add([rings[i][j],rings[i][(j+1)%6],rings[i+1][(j+1)%6],rings[i+1][j]],j===0?'#262a30':color);
 add(rings[0],color);add(rings[rings.length-1],color);
 const cabin=[[-.98,1.06,.76],[-.42,1.63,.57],[.85,1.64,.58],[1.55,1.06,.76]];
 const glass=b.tint?'#151c26':'#52697a';
 for(let i=0;i<cabin.length-1;i++){
  const [x,y,z]=cabin[i], [xx,yy,zz]=cabin[i+1];
  add([[x,y,-z],[x,y,z],[xx,yy,zz],[xx,yy,-zz]],i===1?(b.roof?'#24272e':color):glass);
  for(const sign of [-1,1])add([[x,y,sign*z],[xx,yy,sign*zz],[xx,1.06,sign*.77],[x,1.06,sign*.77]],glass);
 }
 // Vertical pillar accents and front/rear lamp panels.
 for(const sign of [-1,1]){
  add([[-.08,1.06,sign*.774],[-.06,1.63,sign*.574],[.02,1.63,sign*.574],[.04,1.06,sign*.774]],'#272c34');
  add([[-2.19,.69,sign*.23],[-2.19,.69,sign*.65],[-2.19,.81,sign*.65],[-2.19,.81,sign*.23]],'#e5eef7');
  add([[2.13,.69,sign*.27],[2.13,.69,sign*.65],[2.13,.81,sign*.65],[2.13,.81,sign*.27]],'#d94b50');
 }
 add([[-2.2,.48,-.48],[-2.2,.48,.48],[-2.2,.61,.48],[-2.2,.61,-.48]],'#25282e');
 // Wheels: cylindrical tires, annular sidewalls, recessed rim and real radial spoke geometry.
 const n=20;
 for(const x of [-1.33,1.33])for(const side of [-1,1]){
  const z0=side*.69,z1=side*.94;const y=.44;
  const point=(r:number,a:number,z:number):Vec=>[x+r*Math.cos(a),y+r*Math.sin(a),z];
  for(let i=0;i<n;i++){
   const a=i*2*Math.PI/n,c=(i+1)*2*Math.PI/n;
   add([point(.42,a,z0),point(.42,c,z0),point(.42,c,z1),point(.42,a,z1)],'#20232a');
   add([point(.42,a,z1),point(.42,c,z1),point(.31,c,z1+side*.004),point(.31,a,z1+side*.004)],'#30343a');
   add([[x,y,z1-side*.015],point(.31,a,z1-side*.015),point(.31,c,z1-side*.015)],'#111318');
   add([point(.31,a,z1+side*.008),point(.31,c,z1+side*.008),point(.285,c,z1+side*.008),point(.285,a,z1+side*.008)],wheel.color);
  }
  for(let i=0;i<wheel.spokes;i++){
   const a=i*2*Math.PI/wheel.spokes,delta=wheel.spokes>10?.052:.095;
   add([point(.06,a-delta,z1+side*.02),point(.29,a-delta,z1+side*.02),point(.29,a+delta,z1+side*.02),point(.06,a+delta,z1+side*.02)],wheel.color);
  }
  for(let i=0;i<10;i++)add([[x,y,z1+side*.024],point(.068,i*2*Math.PI/10,z1+side*.024),point(.068,(i+1)*2*Math.PI/10,z1+side*.024)],wheel.color);
 }
 if(b.spoiler){
  for(const z of [-.45,.45])add([[1.29,1.1,z],[1.52,1.1,z],[1.62,1.48,z],[1.43,1.48,z]],'#30343a');
  add([[1.36,1.48,-.79],[1.77,1.48,-.79],[1.77,1.48,.79],[1.36,1.48,.79]],'#30343a');
  add([[1.77,1.48,-.79],[1.77,1.42,-.79],[1.77,1.42,.79],[1.77,1.48,.79]],'#1e2229');
 }
 return f;
}
export function projectMesh(faces:Face[],yaw:number,zoom:number,elevation=21){
 const a=yaw*Math.PI/180,el=elevation*Math.PI/180;
 const rotate=([x,y,z]:Vec):Vec=>{const u=x*Math.cos(a)-z*Math.sin(a),w=x*Math.sin(a)+z*Math.cos(a);return [u,(y-.8)*Math.cos(el)-w*Math.sin(el),(y-.8)*Math.sin(el)+w*Math.cos(el)];};
 const shade=(color:string,k:number)=>{const rgb=parseInt(color.slice(1),16);return 'rgb('+[rgb>>16&255,rgb>>8&255,rgb&255].map(v=>Math.round(Math.min(255,v*k))).join(',')+')';};
 return faces.map((face,i)=>{
  const v=face.v.map(rotate),depth=v.reduce((s,p)=>s+p[2],0)/v.length;
  const a=v[0],b=v[1],c=v[2],u=b.map((n,i)=>n-a[i]),w=c.map((n,i)=>n-a[i]);
  const normal=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
  const norm=Math.hypot(...normal)||1,light=.68+.35*Math.abs((normal[0]*-.35+normal[1]*.8+normal[2]*.45)/norm);
  const points=v.map(([x,y,z])=>{const scale=92*zoom*8/(8-z);return (300+x*scale).toFixed(2)+','+(176-y*scale).toFixed(2);}).join(' ');
  return {i,depth,points,fill:shade(face.color,light)};
 }).sort((a,b)=>a.depth-b.depth);
}
