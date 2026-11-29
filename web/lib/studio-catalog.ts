/**
 * Versioned data contract for Studio's future exact vehicle and commercial assets.
 * No seeded exact geometry or fitment claims: the approved registry starts empty.
 * This module has no network or storage side effects.
 */
export type Slot='wheels'|'paint'|'roof'|'glass'|'spoiler'|'front-bumper'|'rear-bumper'|'seats'|'steering-wheel'|'interior-trim'|'lighting';
export type VehicleIdentity={make:string;model:string;year:number;generation?:string|null;trim?:string|null;market?:string|null};
export type Rights={sourceUrl:string;licenseId:string;evidenceId:string;commercialDisplayApproved:boolean;derivativeUseApproved:boolean;reviewedAt:string};
export type Variant={id:string;make:string;model:string;generation:string;trim:string;market:string;yearFrom:number;yearTo:number};
export type AssetRef={id:string;version:string;path:string;sha256:string;rights:Rights};
export type SlotAnchor={slot:Slot;node:string;positionM:readonly [number,number,number];rotationDeg:readonly [number,number,number]};
export type VehicleAsset=AssetRef&{variantId:string;anchors:readonly SlotAnchor[];interior:boolean};
export type ProductAsset=AssetRef&{listingId:string;commercialReference:string;slot:Slot};
export type FitmentEvidence={variantId:string;listingId:string;slot:Slot;status:'declared'|'verified'|'rejected';source:string;reviewedAt:string;assetVersion:string;vehicleAssetVersion:string};
export type Registry={variants:readonly Variant[];vehicles:readonly VehicleAsset[];products:readonly ProductAsset[];fitment:readonly FitmentEvidence[]};
export const STUDIO_REGISTRY:Registry={variants:[],vehicles:[],products:[],fitment:[]};
const norm=(v:string|null|undefined)=>(v||'').trim().toLowerCase();
const nonempty=(v:string)=>Boolean(v.trim());
function rightsApproved(r:Rights){
 return r.commercialDisplayApproved&&r.derivativeUseApproved&&nonempty(r.licenseId)&&nonempty(r.evidenceId)&&/^https:\/\//.test(r.sourceUrl)&&Number.isFinite(Date.parse(r.reviewedAt));
}
function assetApproved(a:AssetRef){
 return rightsApproved(a.rights)&&nonempty(a.id)&&nonempty(a.version)&&/^\/studio-assets\/[a-zA-Z0-9_./-]+\.glb$/.test(a.path)&&!a.path.includes('..')&&/^[a-f0-9]{64}$/i.test(a.sha256);
}
export function resolveVariant(identity:VehicleIdentity,registry:Registry=STUDIO_REGISTRY){
 if(!norm(identity.make)||!norm(identity.model)||!norm(identity.generation)||!norm(identity.trim)||!norm(identity.market)||!Number.isInteger(identity.year))return null;
 const matches=registry.variants.filter(v=>norm(v.make)===norm(identity.make)&&norm(v.model)===norm(identity.model)&&norm(v.generation)===norm(identity.generation)&&norm(v.trim)===norm(identity.trim)&&norm(v.market)===norm(identity.market)&&identity.year>=v.yearFrom&&identity.year<=v.yearTo);
 return matches.length===1?matches[0]:null;
}
export function resolveVehicleAsset(variantId:string,registry:Registry=STUDIO_REGISTRY){
 const matches=registry.vehicles.filter(a=>a.variantId===variantId);
 if(registry.variants.filter(v=>v.id===variantId).length!==1)return null;
 if(matches.some(a=>!assetApproved(a)))return null;
 return matches.length===1?matches[0]:null;
}
export type PreviewDecision={state:'unmapped'|'unknown'|'rejected'|'ready';reason:string};
export function evaluateProductPreview(variantId:string|null,listingId:string,slot:Slot,registry:Registry=STUDIO_REGISTRY):PreviewDecision{
 if(!variantId||registry.variants.filter(v=>v.id===variantId).length!==1)return {state:'unknown',reason:'Version exacte du véhicule non résolue.'};
 const evidence=registry.fitment.filter(e=>e.variantId===variantId&&e.listingId===listingId&&e.slot===slot);
 // An explicit rejection always wins; conflicting evidence is not approval.
 if(evidence.some(e=>e.status==='rejected'))return {state:'rejected',reason:'Incompatibilité documentée.'};
 const vehicle=resolveVehicleAsset(variantId,registry);
 if(!vehicle||!vehicle.anchors.some(a=>a.slot===slot&&nonempty(a.node)&&a.positionM.every(Number.isFinite)&&a.rotationDeg.every(Number.isFinite)))return {state:'unmapped',reason:'Maquette ou emplacement 3D validé non disponible.'};
 const products=registry.products.filter(a=>a.listingId===listingId&&a.slot===slot);
 if(products.length!==1||!nonempty(products[0].commercialReference)||!assetApproved(products[0]))return {state:'unmapped',reason:'Géométrie commerciale validée non disponible.'};
 const approved=evidence.filter(e=>e.status==='verified'&&nonempty(e.source)&&Number.isFinite(Date.parse(e.reviewedAt))&&e.assetVersion===products[0].version&&e.vehicleAssetVersion===vehicle.version);
 if(approved.length!==1)return {state:'unknown',reason:'Compatibilité exacte non validée pour ces versions.'};
 return {state:'ready',reason:'Actifs et preuve de compatibilité référencés. Le moteur de rendu exact reste à intégrer.'};
}
