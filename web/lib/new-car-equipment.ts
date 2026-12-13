import data from './new-car-trim-equipment.json';
import {catalogueKey} from './new-car-directory';
export type Status='serie'|'option'|'caracteristique'|'non_documente';
type Equipment={source:string;checkedAt:string;note?:string;sections:{label:string;items:{label:string;value?:string;status:Status}[]}[]};
const byModel=data as Record<string,Record<string,Equipment>>;
export const getEquipment=(modelSlug:string,version:string):Equipment|undefined=>Object.hasOwn(byModel,modelSlug)&&Object.hasOwn(byModel[modelSlug],version)?byModel[modelSlug][version]:undefined;

export const equipmentLabels={
  camera:'Caméra de stationnement',
  '360':'Caméra 360°',
  acc:'Régulateur adaptatif',
  phone:'Apple CarPlay / Android Auto',
  sunroof:'Toit ouvrant',
  heat:'Sièges chauffants',
} as const;
const equipmentPatterns:Record<keyof typeof equipmentLabels,RegExp>={
 camera:/camera.*(?:360|540|recul|arriere|stationnement)/,
 '360':/camera.*360/,acc:/regulateur.*adaptatif/,
 phone:/apple carplay|android auto/,sunroof:/toit.*ouvrant/,heat:/sieges?.*chauffant/,
};
export function equipmentStatus(modelSlug:string,version:string,key:string):'serie'|'option'|undefined{
 if(!Object.hasOwn(equipmentPatterns,key))return undefined;
 const pattern=equipmentPatterns[key as keyof typeof equipmentPatterns];
 const rows=getEquipment(modelSlug,version)?.sections.flatMap(section=>section.items)??[];
 if(rows.some(item=>item.status==='serie'&&pattern.test(catalogueKey(item.label))))return 'serie';
 if(rows.some(item=>item.status==='option'&&pattern.test(catalogueKey(item.label))))return 'option';
 return undefined;
}
export function standardEquipment(modelSlug:string,version:string,key:string){
 return equipmentStatus(modelSlug,version,key)==='serie';
}

