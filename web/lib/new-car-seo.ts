import { verifiedCarBatch } from './new-car-verified-batch.ts';
export const origin='https://vrooq.com';
export const catalogPath='/voitures-neuves';
export const primaryCards=[
 {slug:'renault-clio',brand:'Renault',dbName:'Clio',label:'Renault Clio MY25',title:'Renault Clio MY25 au Maroc : prix et version Authentic+',body:'L’Authentic+ MY25 associe un TCe essence de 100 ch à une boîte CVT. Si vous hésitez avec la Nouvelle Clio, comparez le millésime, la boîte et les équipements à devis égal.',official:'https://www.renault.ma/vehicules-hybrides/clio/configurateur.html',versions:[{key:'authentic-plus-tce-100-cvt-my25',name:'Authentic+ TCe 100 CVT MY25'}]},
 {slug:'renault-nouvelle-clio',brand:'Renault',dbName:'Nouvelle Clio',label:'Nouvelle Renault Clio MY26',title:'Nouvelle Renault Clio MY26 au Maroc : prix et version Evolution',body:'L’Evolution MY26 associe un TCe essence de 115 ch à une boîte EDC. Vérifiez les équipements et les frais inclus au devis avant de comparer à la Clio MY25.',official:'https://www.renault.ma/vehicules-hybrides/nouvelle-clio/configurateur.html',versions:[{key:'evolution-tce-115-edc-my26',name:'Evolution TCe 115 EDC MY26'}]},
 {slug:'byd-seal-u-dm-i',brand:'BYD',dbName:'Seal U PHEV',label:'BYD Seal U DM-i',title:'BYD Seal U DM-i au Maroc : finitions Confort et Design',body:'Ce SUV est un hybride rechargeable. Avant de choisir, comparez vos possibilités de recharge et les conditions de garantie. Demandez au distributeur un devis daté précisant finition, frais et délai.',official:'https://byd-maroc.com/seal-u-dm-i',versions:[{key:'confort',name:'DM-i Confort'},{key:'design',name:'DM-i Design'}]},
] as const;
export const cards=[...primaryCards,...verifiedCarBatch.map(car=>({
 slug:car.slug,brand:car.brand,dbName:car.dbName,label:car.label,
 title:car.label+' au Maroc : prix et finition',
 body:`${car.sourceVersion} : ${car.fuel.toLocaleLowerCase('fr')} de ${car.powerHp} ch, boîte ${car.gearbox.toLocaleLowerCase('fr')}. Le tarif correspond à la configuration affichée par le constructeur marocain ; vérifie les frais, les équipements et le délai sur un devis.`,
 official:car.priceSource,versions:[{key:'configuration-reference',name:car.sourceVersion}],
}))] as const;
export type Card=(typeof cards)[number];
export function findCard(slug:string){return cards.find(x=>x.slug===slug)}
export function findTrim(card:Card,key:string){return card.versions.find(x=>x.key===key)}
export function cardPath(card:Card,version?:string){return `${catalogPath}/${card.slug}${version?'/'+version:''}`}
export function paths(){return [catalogPath,...cards.flatMap(x=>[cardPath(x),...x.versions.map(v=>cardPath(x,v.key))])]}
export function safeSource(raw:string|null){if(!raw)return null;try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&['renault.ma','www.renault.ma','dacia.ma','www.dacia.ma','byd-maroc.com','www.byd-maroc.com'].includes(u.hostname)?u.href:null}catch{return null}}
export function positivePrice(value:unknown){const n=typeof value==='number'?value:typeof value==='string'&&/^\d+(?:\.\d+)?$/.test(value.trim())?Number(value):NaN;return Number.isFinite(n)&&n>0?n:null}
export function scriptJson(value:unknown){return JSON.stringify(value).replace(/</g,'\\u003c')}
export function trimPath(card:Card,name:string){const v=card.versions.find(x=>x.name===name);return v?cardPath(card,v.key):null}
