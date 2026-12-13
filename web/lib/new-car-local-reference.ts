import type {Model,Version} from './new-car-catalog.ts';

const models=[
 {brand:'Changan',model:'CS55 PHEV',slug:'changan-cs55-phev-exclusive',name:'Exclusive',engine:'1,5 L essence + électrique',gearbox:'E-CVT',fuel:'Hybride rechargeable',power:325,price:269900,source:'https://changan.ma/model/cs55-phev',aliases:['exclusive'],notes:'Prix affiché hors immatriculation et peinture métallisée.'},
 {brand:'Omoda',model:'3',slug:'omoda-3-lux',name:'OMODA 3 1.5L ESS CVT LUX',engine:'1,5 L essence',gearbox:'CVT',fuel:'Essence',power:null,price:null,source:'https://www.omodaauto.ma/fr/gamme/omoda-maroc-cfao-mobility/Omoda3',aliases:['lux'],notes:null},
] as const;
export const getLocalReference=(brand:string,model:string)=>models.find(x=>x.brand===brand&&x.model===model);
export function additionalTrims(brand:string,model:Pick<Model,'id'|'name'>,versions:Version[]):Version[]{
 const ref=getLocalReference(brand,model.name);
 if(!ref)return versions;
 const match=(v:Version)=>v.name===ref.name||ref.aliases.some(a=>v.name.toLocaleLowerCase('fr').split(/[^a-z0-9]+/).includes(a));
 const known=versions.find(match);
 if(known&&known.verified_at&&known.verified_at.slice(0,10)>'2026-12-13')return versions;
 const row:Version={
  id:known?.id??'official-'+ref.slug,model_id:model.id,name:ref.name,model_year:known?.model_year??null,engine:ref.engine,
  gearbox:ref.gearbox,fuel:ref.fuel,power_hp:ref.power,price_mad:ref.price,price_type:ref.price===null?null:'showroom',
  availability:'unknown',source_url:ref.source,verified_at:'2026-12-13',
 };
 return [...versions.filter(v=>!match(v)),row];
}
