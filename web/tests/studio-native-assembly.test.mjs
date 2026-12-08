import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh,BoxGeometry,MeshStandardMaterial,Vector3} from 'three';
import {createNativeAssembly,resolveAssemblyPath} from '../lib/studio-native-assembly.mjs';
const named=(name,x=0)=>{const g=new Group();g.name=name;g.position.x=x;return g;};
function fixture(){
 const display=named('display');display.scale.setScalar(2);display.position.set(4,0,0);
 const vehicle=named('vehicle');display.add(vehicle);
 const hub=named('hub',1),rim=named('rim'),brake=named('brake'),mount=named('mount',.2);hub.add(rim,brake,mount);vehicle.add(hub);
 const part=named('product'),socket=named('socket',.1);part.add(socket,new Mesh(new BoxGeometry(.4,.4,.4),new MeshStandardMaterial()));
 const placement={originalPath:['hub','rim'],mountPath:['hub','mount'],productMountPath:['socket']};
 return {display,vehicle,hub,rim,brake,mount,part,socket,placement,controller:createNativeAssembly(vehicle)};
}
test('mounts a real Three.js mesh at the intended frame under display scaling',()=>{const f=fixture();const g=f.controller.replace('rim',f.part,[f.placement]);f.display.updateMatrixWorld(true);const a=g.children[0].getObjectByName('socket').getWorldPosition(new Vector3()),b=f.mount.getWorldPosition(new Vector3());assert.ok(a.distanceTo(b)<1e-8);assert.equal(f.rim.visible,false);assert.equal(f.brake.visible,true);});
test('restore retains original visibility and removes generated group',()=>{const f=fixture();f.rim.visible=false;const g=f.controller.replace('rim',f.part,[f.placement]);f.controller.restore('rim');assert.equal(g.parent,null);assert.equal(f.rim.visible,false);assert.deepEqual(f.controller.slots,[]);});
test('repeated replacement restores previous original state',()=>{const f=fixture();const a=f.controller.replace('rim',f.part,[f.placement]);f.controller.replace('rim',f.part,[f.placement]);assert.equal(a.parent,null);f.controller.clear();assert.equal(f.rim.visible,true);});
test('invalid second placement leaves existing assembly intact',()=>{const f=fixture();const a=f.controller.replace('rim',f.part,[f.placement]);assert.throws(()=>f.controller.replace('rim',f.part,[f.placement,{...f.placement,mountPath:['missing']} ]));assert.equal(a.parent,f.vehicle);assert.equal(f.rim.visible,false);});
test('reject duplicate names, scale, mirror and overlapping slots',()=>{const f=fixture();f.hub.add(named('rim'));assert.throws(()=>resolveAssemblyPath(f.vehicle,['hub','rim']));f.hub.remove(f.hub.children.at(-1));f.mount.scale.x=-1;assert.throws(()=>f.controller.replace('rim',f.part,[f.placement]));f.mount.scale.x=1;f.controller.replace('rim',f.part,[f.placement]);assert.throws(()=>f.controller.replace('other',f.part,[f.placement]));});
test('dispose prevents further replacements and restores source',()=>{const f=fixture();f.controller.replace('rim',f.part,[f.placement]);f.controller.dispose();assert.equal(f.rim.visible,true);assert.throws(()=>f.controller.replace('rim',f.part,[f.placement]));});
