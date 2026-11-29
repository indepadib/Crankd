// Inventory of the active GLTF scene, not an engineering or fitment approval.
// Stable GLTF node indices remain useful even when the loader sanitizes names.
const GROUPS=[
 ['brakes',/caliper|brake|brembo/],['wheels',/wheel|rim|tyre|tire|hub/],
 ['glass',/glass|window|windshield/],['lighting',/headlight|taillight|redlight|lamp|led/],
 ['interior',/interior|seat|dash|steering|carpet/],['body',/body|paint|bumper|hood|bonnet|door|roof|fender|spoiler|grill/]
];
function candidate(name,materials){
 const tokens=[name,...materials].map(s=>s.toLowerCase());
 const groups=GROUPS.filter(([,rx])=>tokens.some(s=>rx.test(s))).map(([id])=>id);
 return groups.length===1?groups[0]:groups.length?'mixed':'unknown';
}
export function inspectStudioHierarchy(doc){
 const nodes=doc?.nodes??[],meshes=doc?.meshes??[],materials=doc?.materials??[],accessors=doc?.accessors??[],scenes=doc?.scenes??[];
 if(![nodes,meshes,materials,accessors,scenes].every(Array.isArray)||nodes.length>600||meshes.length>250||materials.length>500||accessors.length>3000)throw Error('Unsupported asset inventory size');
 const scene=scenes[doc.scene??0];if(!scene||!Array.isArray(scene.nodes)||!scene.nodes.length)throw Error('Missing active scene');
 const rows=[],visited=new Set(),warnings=[];
 function walk(siblings,parentPath,ancestors,depth,parentIndex){
  if(!Array.isArray(siblings)||depth>40)throw Error('Invalid scene hierarchy');
  const names=new Map();
  for(const i of siblings){if(!Number.isInteger(i)||i<0||i>=nodes.length||!nodes[i])throw Error('Invalid node index');const n=nodes[i].name??'';names.set(n,(names.get(n)??0)+1);}
  for(const i of siblings){
   if(visited.has(i))throw Error('Scene graph contains a cycle or shared node');visited.add(i);
   const node=nodes[i],name=typeof node.name==='string'?node.name:'',path=[...parentPath,name],unique=ancestors&&!!name.trim()&&names.get(name)===1;
   if(!unique)warnings.push('Node '+i+': unnamed or ambiguous ancestor/path; review runtime mapping');
   let triangles=0,primitiveCount=0,matNames=[],materialIndices=[],nonTrianglePrimitives=0;
   if(node.mesh!==undefined){
    const mesh=meshes[node.mesh];if(!mesh||!Array.isArray(mesh.primitives)||!mesh.primitives.length||mesh.primitives.length>100)throw Error('Invalid mesh');
    primitiveCount=mesh.primitives.length;
    for(const p of mesh.primitives){
     const mode=p.mode??4,idx=p.indices??p.attributes?.POSITION;
     if(!Number.isInteger(idx)||!accessors[idx]||!Number.isSafeInteger(accessors[idx].count)||accessors[idx].count<0)throw Error('Invalid primitive accessor');
     const count=accessors[idx].count;
     if(mode===4){if(count%3)throw Error('Invalid triangle count');triangles+=count/3;}else if(mode===5||mode===6)triangles+=Math.max(0,count-2);else nonTrianglePrimitives++;
     if(p.material!==undefined){if(!Number.isInteger(p.material)||!materials[p.material])throw Error('Invalid material index');materialIndices.push(p.material);matNames.push(materials[p.material].name??'');}
    }
   }
   const group=candidate(name,matNames);
   rows.push({nodeIndex:i,parentIndex,name,path,pathUnique:unique,meshIndex:node.mesh??null,primitiveCount,triangles,nonTrianglePrimitives,materialIndices:[...new Set(materialIndices)],materials:[...new Set(matNames)],groupCandidate:group,review:'unreviewed'});
   if(node.children!==undefined)walk(node.children,path,unique,depth+1,i);
  }
 }
 walk(scene.nodes,[],true,0,null);
 const meshNodes=rows.filter(r=>r.meshIndex!==null),totalTriangles=meshNodes.reduce((n,r)=>n+r.triangles,0);
 if(totalTriangles>2500000)warnings.push('Triangle instance budget requires device review');
 return {schema:'vrooq.asset-inventory.v1',review:'unreviewed',sceneIndex:doc.scene??0,nodeCount:rows.length,meshNodeCount:meshNodes.length,triangleInstances:totalTriangles,rows,warnings,limitations:['Candidate groups are inferred from names, not verified boundaries.','GLTF paths need runtime name and pivot validation.','No mounting points, real-world dimensions, rights or technical fitment are approved.']};
}
