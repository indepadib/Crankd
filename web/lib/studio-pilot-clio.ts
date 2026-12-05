export const CLIO_PILOT = {
 id:'renault-clio-v-ma-my25-authentic-plus-tce100-cvt',
 make:'Renault',model:'Clio',generation:'Clio V',market:'MA',modelYear:2025,
 trim:'Authentic+',powertrain:'1.0 TCe 100',gearbox:'CVT',
 paint:'Blanc Glacier',wheels:'Tôle 16 Flexwheel',
 nationalSource:'https://www.renault.ma/vehicules-hybrides/clio/configurateur.html',
 exactGlb:null,oemExplodedAsset:null,fitmentValidated:false,
} as const;

export const CLIO_SYSTEMS = [
 {id:'wheels',label:'01 · Roues et pneus',elements:'Jantes, pneus, enjoliveurs, fixations et moyeux',capture:'Les quatre roues, flanc de pneu et profil ; relever entraxe, alésage, déport et dégagement séparément.',kind:'extérieur'},
 {id:'lights',label:'02 · Éclairage',elements:'Projecteurs, feux arrière, clignotants et éclairages auxiliaires',capture:'Vues avant/arrière et gros plans ; confirmer type et côté au catalogue de pièces.',kind:'extérieur'},
 {id:'front',label:'03 · Carrosserie avant',elements:'Capot, bouclier, calandre, ailes et habillages',capture:'Face, quarts avant et points de raccord ; fixations et supports par documentation.',kind:'extérieur'},
 {id:'rear',label:'04 · Carrosserie arrière',elements:'Hayon, bouclier, protections et habillages',capture:'Arrière et quarts arrière ; fixations et variantes par documentation.',kind:'extérieur'},
 {id:'sides',label:'05 · Carrosserie latérale',elements:'Portes, poignées, bas de caisse, pavillon et trappe',capture:'Deux profils, vues hautes et joints visibles.',kind:'extérieur'},
 {id:'glass',label:'06 · Vitrage et rétroviseurs',elements:'Pare-brise, vitres, rétroviseurs et essuie-glaces',capture:'Photographier montants et contours, ne pas générer la surface vitrée si les reflets trompent.',kind:'extérieur'},
 {id:'interior',label:'07 · Habitacle et coffre',elements:'Sièges, planche de bord, garnitures, volant et coffre',capture:'Séance photo distincte, avec accord, objets et données identifiantes retirés.',kind:'séance séparée'},
 {id:'powertrain',label:'08 · Moteur et admission',elements:'Bloc, admission, alimentation, supports et périphériques',capture:'Ne pas déduire les références depuis la carrosserie ; utiliser une documentation autorisée.',kind:'catalogue'},
 {id:'gearbox',label:'09 · Transmission CVT',elements:'Boîte, commande, arbres de transmission et supports',capture:'Identifier la boîte réelle par source autorisée, jamais par ressemblance.',kind:'catalogue'},
 {id:'steering',label:'10 · Direction et suspension',elements:'Crémaillère, amortisseurs, bras, rotules et trains roulants',capture:'Documentation atelier et références propres à la configuration.',kind:'catalogue'},
 {id:'brakes',label:'11 · Freinage',elements:'Disques ou tambours selon essieu, étriers, circuit et capteurs',capture:'Documenter la monte réelle et exclure tout achat automatique.',kind:'catalogue'},
 {id:'cooling',label:'12 · Refroidissement et climatisation',elements:'Radiateur, ventilateur, durites, condenseur et climatisation',capture:'Éclaté et variantes provenant d’une source autorisée.',kind:'catalogue'},
 {id:'electrical',label:'13 · Électricité et électronique',elements:'Batterie 12 V, faisceaux, calculateurs et capteurs',capture:'Références et indices d’équipement propres à la configuration.',kind:'catalogue'},
 {id:'fuel',label:'14 · Alimentation et échappement',elements:'Réservoir, alimentation, ligne d’échappement et traitement des émissions',capture:'Documentation de la motorisation et du marché, sans réutiliser une variante diesel ou hybride.',kind:'catalogue'},
 {id:'structure',label:'15 · Structure et dessous',elements:'Caisse, longerons, berceaux, protections de soubassement et ancrages',capture:'Données structurelles de source autorisée. Aucune prise de vue sous le véhicule sans atelier adapté.',kind:'catalogue'},
 {id:'restraints',label:'16 · Sécurité passive',elements:'Ceintures, airbags, points d’ancrage et fixation sièges enfants',capture:'Documentation uniquement ; pas de consigne de démontage et pas de compatibilité automatique.',kind:'catalogue'},
] as const;

export type PilotIdentity = Partial<Pick<typeof CLIO_PILOT,'make'|'model'|'generation'|'market'|'modelYear'|'trim'|'powertrain'|'gearbox'>>;
const keys=['make','model','generation','market','modelYear','trim','powertrain','gearbox'] as const;
export function assessClioPilotIdentity(input:Partial<Record<(typeof keys)[number],string|number>>){
 const missing=keys.filter(key=>input[key]===undefined||input[key]==='');
 const mismatch=keys.filter(key=>!missing.includes(key)&&input[key]!==CLIO_PILOT[key]);
 const state=mismatch.length?'different-configuration':missing.length?'identity-incomplete':'configuration-documented';
 return {state,missing,mismatch,exact3D:false,confirmedFitment:false} as const;
}

export function clioCaptureUrl(){
 const q=new URLSearchParams({make:CLIO_PILOT.make,model:'Clio V · Authentic+ 1.0 TCe 100 CVT',year:String(CLIO_PILOT.modelYear)});
 return '/garage/studio/capture?'+q.toString();
}
