'use client';
import {useEffect,useRef,useState} from 'react';
import type {Face} from '@/lib/studio-mesh';
import {triangulateStudioFaces} from '@/lib/studio-triangulate';

type Poly={i:number;points:string;fill:string};
type Props={geometry:Face[];polygons:Poly[];angle:number;elevation:number;zoom:number;gpuEnabled:boolean;fallbackNote?:string};
type Camera={angle:number;elevation:number;zoom:number};
type Engine={draw:(camera:Camera)=>void;upload:(geometry:Face[])=>void;dispose:()=>void};

const vertex=`
 attribute vec3 position;
 attribute vec3 normal;
 attribute vec3 color;
 uniform float yaw;
 uniform float pitch;
 uniform float zoom;
 varying vec3 vColor;
 varying vec3 vNormal;
 varying vec3 vPosition;
 void main(){
  vec3 p=vec3(position.x,position.y-.8,position.z);
  float x=p.x*cos(yaw)-p.z*sin(yaw);
  float z=p.x*sin(yaw)+p.z*cos(yaw);
  float y=p.y*cos(pitch)-z*sin(pitch);
  z=p.y*sin(pitch)+z*cos(pitch);
  float w=8.0-z;
  gl_Position=vec4(x*2.453333*zoom,y*4.205714*zoom,(21.0/19.0)*w-40.0/19.0,w);
  vColor=color;
  vNormal=normal;
  vPosition=position;
 }`;
const fragment=`
 precision mediump float;
 varying vec3 vColor;
 varying vec3 vNormal;
 varying vec3 vPosition;
 void main(){
  vec3 n=normalize(vNormal);
  vec3 key=normalize(vec3(-.35,.85,.55));
  vec3 fill=normalize(vec3(.8,.4,-.7));
  float light=.30+.53*abs(dot(n,key))+.14*abs(dot(n,fill));
  float sheen=pow(abs(dot(n,normalize(vec3(.1,.85,.4)))),24.0)*.12;
  vec3 rgb=pow(clamp(vColor*light+vec3(sheen),0.0,1.0),vec3(1.0/2.2));
  gl_FragColor=vec4(rgb,1.0);
 }`;

function makeEngine(canvas:HTMLCanvasElement):Engine{
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,powerPreference:'low-power'});
 if(!gl)throw Error('WebGL indisponible');
 const context=gl;
 const shaders:WebGLShader[]=[];
 let program:WebGLProgram|null=null;
 let buffer:WebGLBuffer|null=null;
 function cleanup(){if(buffer)context.deleteBuffer(buffer);if(program)context.deleteProgram(program);for(const sh of shaders)context.deleteShader(sh);}
 function shader(type:number,source:string){
  const sh=context.createShader(type);if(!sh)throw Error('shader');shaders.push(sh);
  context.shaderSource(sh,source);context.compileShader(sh);
  if(!context.getShaderParameter(sh,context.COMPILE_STATUS))throw Error('shader compilation');
  return sh;
 }
 try{
  program=context.createProgram();if(!program)throw Error('program');
  context.attachShader(program,shader(context.VERTEX_SHADER,vertex));context.attachShader(program,shader(context.FRAGMENT_SHADER,fragment));context.linkProgram(program);
  if(!context.getProgramParameter(program,context.LINK_STATUS))throw Error('shader link');
  context.useProgram(program);
  buffer=context.createBuffer();if(!buffer)throw Error('buffer');
  context.bindBuffer(context.ARRAY_BUFFER,buffer);
  for(const [index,name] of ['position','normal','color'].entries()){
   const loc=context.getAttribLocation(program,name);if(loc<0)throw Error('attribute');
   context.enableVertexAttribArray(loc);context.vertexAttribPointer(loc,3,context.FLOAT,false,36,index*12);
  }
  const yaw=context.getUniformLocation(program,'yaw'),pitch=context.getUniformLocation(program,'pitch'),zoom=context.getUniformLocation(program,'zoom');
  if(yaw===null||pitch===null||zoom===null)throw Error('uniform');
  context.enable(context.DEPTH_TEST);context.depthFunc(context.LEQUAL);context.clearColor(0,0,0,0);
  let count=0;
  return {
   upload(geometry){const data=triangulateStudioFaces(geometry);context.bindBuffer(context.ARRAY_BUFFER,buffer);context.bufferData(context.ARRAY_BUFFER,data,context.STATIC_DRAW);count=data.length/9;},
   draw(camera){
    if(context.isContextLost())return;
    const ratio=Math.min(window.devicePixelRatio||1,2),width=Math.max(1,Math.min(1600,Math.round(canvas.clientWidth*ratio))),height=Math.max(1,Math.round(width*350/600));
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    context.viewport(0,0,width,height);context.clear(context.COLOR_BUFFER_BIT|context.DEPTH_BUFFER_BIT);
    context.uniform1f(yaw,camera.angle*Math.PI/180);context.uniform1f(pitch,camera.elevation*Math.PI/180);context.uniform1f(zoom,camera.zoom);
    context.drawArrays(context.TRIANGLES,0,count);
   },
   dispose:cleanup
  };
 }catch(error){cleanup();throw error;}
}

export function StudioViewport({geometry,polygons,angle,elevation,zoom,gpuEnabled,fallbackNote}:Props){
 const ref=useRef<HTMLCanvasElement>(null);
 const engine=useRef<Engine|null>(null);
 const current=useRef({geometry,angle,elevation,zoom});
 const [failed,setFailed]=useState(false);
 const [ready,setReady]=useState(false);
 useEffect(()=>{current.current={geometry,angle,elevation,zoom};},[geometry,angle,elevation,zoom]);
 useEffect(()=>{
  if(!gpuEnabled||failed||!ref.current)return;
  const canvas=ref.current;
  let renderer:Engine|null=null;
  let observer:ResizeObserver|null=null;
  function lost(e:Event){e.preventDefault();setFailed(true);setReady(false);}
  function draw(){try{renderer?.draw(current.current);}catch{setFailed(true);setReady(false);}}
  try{
   renderer=makeEngine(canvas);engine.current=renderer;renderer.upload(current.current.geometry);draw();setReady(true);
   canvas.addEventListener('webglcontextlost',lost);
   if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(draw);observer.observe(canvas);}
   else window.addEventListener('resize',draw);
  }catch{setFailed(true);setReady(false);}
  return()=>{observer?.disconnect();window.removeEventListener('resize',draw);canvas.removeEventListener('webglcontextlost',lost);renderer?.dispose();engine.current=null;};
 },[gpuEnabled,failed]);
 useEffect(()=>{try{engine.current?.upload(geometry);engine.current?.draw(current.current);}catch{setFailed(true);setReady(false);}},[geometry]);
 useEffect(()=>{try{engine.current?.draw({angle,elevation,zoom});}catch{setFailed(true);setReady(false);}},[angle,elevation,zoom]);
 const showGpu=gpuEnabled&&!failed&&ready;
 return <div className="relative aspect-[12/7] w-full">
   <svg aria-hidden="true" viewBox="0 0 600 350" className="absolute inset-0 h-full w-full">
     <ellipse cx="300" cy="257" rx="210" ry="32" fill="#090a0d" opacity=".65"/>
     {!showGpu&&polygons.map(poly=><polygon key={poly.i} points={poly.points} fill={poly.fill} stroke={poly.fill} strokeWidth=".4" strokeLinejoin="round"/>)}
   </svg>
   {!showGpu&&fallbackNote&&<p role="status" className="absolute inset-0 flex items-center justify-center p-5 text-center text-xs text-zinc-300">{fallbackNote}</p>}
   {gpuEnabled&&!failed&&<canvas ref={ref} aria-hidden="true" className={'absolute inset-0 h-full w-full '+(showGpu?'opacity-100':'opacity-0')}/>}
   <span className="pointer-events-none absolute bottom-2 right-2 rounded bg-black/50 px-2 py-1 text-[10px] text-zinc-300">{showGpu?'GPU · WebGL':failed?'Mode léger · GPU indisponible':'Mode léger · SVG'}</span>
 </div>;
}
