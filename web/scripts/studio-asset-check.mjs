import {fileURLToPath} from 'node:url';
import {STUDIO_REGISTRY,resolveVehicleAsset,evaluateProductPreview} from '../lib/studio-catalog.ts';
import {inspectAsset} from './studio-asset-inspect.mjs';
const root=fileURLToPath(new URL('../public/',import.meta.url));
const registry=STUDIO_REGISTRY;
const assets=[...registry.vehicles,...registry.products];
const paths=new Set();
for(const asset of registry.vehicles){
 if(resolveVehicleAsset(asset.variantId,registry)!==asset)throw new Error('Unapproved or ambiguous vehicle asset: '+asset.id);
}
for(const asset of registry.products){
 const approved=registry.variants.some(v=>evaluateProductPreview(v.id,asset.listingId,asset.slot,registry).state==='ready');
 if(!approved)throw new Error('No reviewed version-linked fitment for product asset: '+asset.id);
}
for(const asset of assets){
 if(paths.has(asset.path))throw new Error('Duplicate asset path: '+asset.path);
 paths.add(asset.path);
 console.log(asset.id,await inspectAsset(asset,root));
}
console.log(assets.length+' registered assets inspected. Empty registry is allowed; it is not evidence of vehicle coverage.');
