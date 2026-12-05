export const CAPTURE_ANGLES=[
 {name:'Avant',hint:'Face au capot, les deux coins de la voiture visibles.'},
 {name:'Avant gauche',hint:'À 45° devant : garde le capot et le côté gauche entiers.'},
 {name:'Profil gauche',hint:'De côté, avec les deux roues et les deux pare-chocs visibles.'},
 {name:'Arrière gauche',hint:'À 45° derrière : garde le coffre et le côté gauche entiers.'},
 {name:'Arrière',hint:'Face au coffre, garde les deux coins arrière dans le cadre.'},
 {name:'Arrière droit',hint:'À 45° derrière : garde le coffre et le côté droit entiers.'},
 {name:'Profil droit',hint:'De côté, avec les deux roues et les deux pare-chocs visibles.'},
 {name:'Avant droit',hint:'À 45° devant : garde le capot et le côté droit entiers.'},
] as const;
export const CAPTURE_CHECKS=[
 {id:'same-car',label:'C’est la même voiture, immobile, sans changement de configuration.'},
 {id:'framing',label:'Les photos sont nettes ; la voiture est entière sur les huit vues et les images intermédiaires se recouvrent si j’en ai ajouté.'},
 {id:'privacy',label:'J’ai retiré ou masqué les plaques, personnes, adresses et autres éléments privés visibles.'},
] as const;
export type CaptureCheck = (typeof CAPTURE_CHECKS)[number]['id'];
type Photo={id:string;slot:number|null};
type Identity={make:string;model:string;year:string};
type Confirmation={key:string;checks:Partial<Record<CaptureCheck,boolean>>};
export function captureReadiness(shots:Photo[],identity:Identity,confirmation?:Confirmation){
 const unique=new Set(shots.map(shot=>shot.slot));
 const missing=CAPTURE_ANGLES.flatMap((_,index)=>unique.has(index)?[]:[index]);
 const coverage=CAPTURE_ANGLES.length-missing.length;
 const identityFields=[identity.make.trim(),identity.model.trim(),identity.year.trim()];
 const [make,model,year]=identityFields;
 const identityValid=Boolean(make&&model&&(!year||/^\d{4}$/.test(year)));
 const key=JSON.stringify([...identityFields,shots.map(shot=>shot.id).sort()]);
 const checks=confirmation?.key===key?confirmation.checks:{};
 const confirmed=CAPTURE_CHECKS.flatMap(check=>checks[check.id]?[check.id]:[]);
 const complete=confirmed.length===CAPTURE_CHECKS.length;
 return {coverage,missing,nextSlot:missing[0]??null,key,checks,confirmed,complete,
  identityValid,remainingForDense:Math.max(0,30-shots.length),canExport:coverage===CAPTURE_ANGLES.length&&identityValid&&complete};
}
