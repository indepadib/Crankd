export function embeddedStudioBuffers(doc){
 const buffers=doc?.buffers,views=doc?.bufferViews??[];
 if(!Array.isArray(buffers)||buffers.length<1||buffers.length>4||!Array.isArray(views)||views.length>3000||buffers.some(b=>!b||b.uri!==undefined||!Number.isSafeInteger(b.byteLength)||b.byteLength<=0||b.byteLength>64*1024*1024))return false;
 if(doc.images?.some(i=>!i||i.uri!==undefined||!Number.isInteger(i.bufferView)||i.bufferView<0||i.bufferView>=views.length))return false;
 if(buffers.length>1&&!doc.extensionsRequired?.includes('EXT_meshopt_compression'))return false;
 for(let i=1;i<buffers.length;i++){
  if(buffers[i].extensions?.EXT_meshopt_compression?.fallback!==true)return false;
 }
 const inside=(offset,length,limit)=>Number.isSafeInteger(offset)&&offset>=0&&Number.isSafeInteger(length)&&length>0&&offset+length<=limit;
 let expanded=0;
 for(const v of views){
  if(!v||!Number.isInteger(v.buffer)||!buffers[v.buffer]||!inside(v.byteOffset??0,v.byteLength,buffers[v.buffer].byteLength))return false;
  const ext=v.extensions?.EXT_meshopt_compression;
  if(v.buffer>0&&!ext)return false;
  if(ext){
   if(ext.buffer!==0||!inside(ext.byteOffset??0,ext.byteLength,buffers[0].byteLength)||!Number.isSafeInteger(ext.count)||ext.count<=0||!Number.isSafeInteger(ext.byteStride)||ext.byteStride<=0||ext.count*ext.byteStride!==v.byteLength)return false;
   expanded+=v.byteLength;if(expanded>64*1024*1024)return false;
  }
 }
 return true;
}
