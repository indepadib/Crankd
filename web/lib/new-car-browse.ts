import index from './new-car-brand-index.json';
import additions from './new-car-brand-additions.json';
import {resolvedBody} from './new-car-body';
import { catalogueKey } from './new-car-directory';

const baseModels: Record<string, Record<string,string|null>>=index;
const listedAdditions:Record<string,Record<string,{segment:string;source:string;listed:string}>>=additions;
export const modelAddition=(brand:string,model:string)=>listedAdditions[brand]?.[model];
export const modelAnchor=(model:string)=>'modele-'+catalogueKey(model).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const allModels:Record<string,Record<string,string|null>>=Object.fromEntries([...new Set([...Object.keys(baseModels),...Object.keys(listedAdditions)])].map(brand=>[
  brand,{...baseModels[brand],...Object.fromEntries(Object.entries(listedAdditions[brand]??{}).map(([model,facts])=>[model,facts.segment]))}
]));
export const bodyStyles=[
  { id:'quadricycle', label:'Quadricycle', glyph:'quad' },
  { id:'micro-citadine', label:'Micro-citadine', glyph:'micro' },
  { id:'citadine', label:'Citadine', glyph:'city' },
  { id:'compacte', label:'Compacte', glyph:'compact' },
  { id:'suv', label:'SUV', glyph:'suv' },
  { id:'suv-coupe', label:'SUV coupé', glyph:'suvCoupe' },
  { id:'crossover', label:'Crossover', glyph:'crossover' },
  { id:'berline', label:'Berline', glyph:'sedan' },
  { id:'monospace', label:'Monospace', glyph:'mpv' },
  { id:'ludospace', label:'Ludospace', glyph:'ludo' },
  { id:'fastback', label:'Fastback', glyph:'fastback' },
  { id:'break-de-chasse', label:'Break de chasse', glyph:'wagon' },
  { id:'coupe', label:'Coupé', glyph:'coupe' },
  { id:'cabriolet', label:'Cabriolet', glyph:'cabrio' },
  { id:'pick-up', label:'Pick-up', glyph:'pickup' },
  { id:'fourgon', label:'Fourgon', glyph:'van' },
  { id:'camionnette-plateau', label:'Camionnette plateau', glyph:'flatbed' },
  { id:'camion', label:'Camion', glyph:'truck' },
  { id:'utilitaire', label:'Utilitaire', glyph:'van' },
  { id:'non-classe', label:'Type à confirmer', glyph:'unknown' },
] as const;
export type BodyStyle=(typeof bodyStyles)[number];
const collator = new Intl.Collator('fr',{sensitivity:'base',numeric:true});
export const catalogBrands=Object.keys(allModels).sort(collator.compare);
export const modelExistsInSnapshot=(brand:string,model:string)=>Object.hasOwn(allModels,brand)&&Object.hasOwn(allModels[brand],model);
export const brandModelCount=(brand:string)=>Object.keys(allModels[brand]??{}).length;

export function bodyStyle(value:string|null):BodyStyle {
  const key=catalogueKey(value??'').replace(/\s+/g,'-');
  return bodyStyles.find(style=>style.id===key)??bodyStyles[bodyStyles.length-1];
}

export function modelsByBodyStyle(brand:string) {
  const models=Object.entries(allModels[brand]??{}).sort(([a],[b])=>collator.compare(a,b));
  return bodyStyles.flatMap(style=>{
    const names=models.filter(([name,segment])=>bodyStyle(resolvedBody(brand,name,segment)).id===style.id).map(([model])=>model);
    return names.length?[{style,names}]:[];
  });
}
