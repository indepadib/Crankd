export const newCarDirectoryAnchor='recherche-modeles';
export const preferredSegments=['Micro citadine','Citadine','Berline','Compacte','SUV','Crossover','Monospace','Utilitaire'];
export const directoryBatchSize=12;
const sortValues=['brand','versions','price'];

export function catalogueKey(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase('fr').trim();
}

function cleanValue(value: unknown, max: number) {
  return typeof value==='string' ? value.trim().slice(0,max) : '';
}

export function readNewCarDirectory(search: string, hash = '') {
  const params=new URLSearchParams(search);
  const sort=params.get('tri')??'';
  const editions=cleanEditionFilters(params);
  const enabled=editionFilterActive(editions)||params.has('marque')||params.has('segment')||params.has('q')||params.has('modele')||params.has('prix')||params.has('tri')||params.get('catalogue')==='1'||hash==='#'+newCarDirectoryAnchor;
  return {
    enabled, editions, brand:cleanValue(params.get('marque'),65), segment:cleanValue(params.get('segment'),65),
    query:cleanValue(params.get('q'),100), exactModel:cleanValue(params.get('modele'),100), onlyPriced:params.get('prix')==='1', sort:sortValues.includes(sort)?sort:'brand',
  };
}

export function newCarDirectoryHref(filters: {brand?:string;segment?:string;query?:string;exactModel?:string;onlyPriced?:boolean;sort?:string;editions?:EditionFilters} = {}) {
  const p=new URLSearchParams({catalogue:'1'});
  if(filters.brand)p.set('marque',cleanValue(filters.brand,65));
  if(filters.segment)p.set('segment',cleanValue(filters.segment,65));
  if(filters.exactModel)p.set('modele',cleanValue(filters.exactModel,100));
  if(filters.query)p.set('q',cleanValue(filters.query,100));
  if(filters.onlyPriced)p.set('prix','1');
  if(filters.sort && filters.sort!=='brand' && sortValues.includes(filters.sort))p.set('tri',filters.sort);
  for(const [field,param] of editionFilterFields){const value=filters.editions?.[field];if(value)p.set(param,value);}
  const validEditions=cleanEditionFilters(p);
  for(const [field,param] of editionFilterFields){if(!validEditions[field])p.delete(param);}
  return '/voitures-neuves?'+p+'#'+newCarDirectoryAnchor;
}

function httpsSource(raw:string|null) {
  if(!raw)return null;
  try {
    const u=new URL(raw);
    return u.protocol==='https:' && !u.username && !u.password ? u.href : null;
  } catch { return null; }
}

export function directorySource(raw:string|null,date:string|null) {
  return date && Number.isFinite(Date.parse(date)) ? httpsSource(raw) : null;
}

export function editionPrice(value:unknown) {
  const n=typeof value==='number'?value:typeof value==='string'&&/^\d+(?:\.\d+)?$/.test(value.trim())?Number(value):NaN;
  return Number.isFinite(n)&&n>0?n:null;
}

export function editionPriceLabel(value:string|null) {
  return value==='showroom'?'Prix showroom':value==='turnkey'?'Prix clé en main':value==='configurator'?'Tarif configurateur, frais à confirmer':'Type de prix non précisé';
}

export function nextEditionSelection(ids:string[],id:string) {
  return ids.includes(id) ? ids.filter(x=>x!==id) : ids.length<3 ? [...ids,id] : ids;
}

export function eligiblePhoto(photo:{file:string;source:string;license:string;licenseUrl:string;author:string;rightsBasis?:string}|undefined) {
  return Boolean(photo && /^\/voitures\/[a-z0-9][a-z0-9.-]*\.(?:jpg|jpeg|png|webp)$/i.test(photo.file)
    && photo.author.trim() && photo.license.trim()
    && httpsSource(photo.source) && (photo.rightsBasis==='manufacturer-mandate'?photo.license==='Visuel officiel utilisé sous autorisation':httpsSource(photo.licenseUrl)));
}

export const editionFilterFields=[
  ['fuel','energie','Énergie'],
  ['gearbox','boite','Boîte de vitesses'],
  ['year','millesime','Millésime'],
  ['budget','budget','Budget maximum'],
  ['power','puissance','Puissance minimale'],
  ['equipment','equipement','Équipement de série'],
] as const;
export type EditionFilters=Partial<Record<(typeof editionFilterFields)[number][0],string>>;
export const budgetOptions=['150000','200000','250000','300000','400000','500000','750000','1000000'];
export const editionEquipmentKeys=['camera','360','acc','phone','sunroof','heat'];
export const powerOptions=['100','130','150','180','200','250','300'];
export const editionFilterActive=(filters:EditionFilters)=>editionFilterFields.some(([field])=>Boolean(filters[field]));

export function cleanEditionFilters(params:URLSearchParams):EditionFilters {
  const filters:EditionFilters={};
  for(const [field,param] of editionFilterFields){
    const value=cleanValue(params.get(param),55);
    if(!value)continue;
    if(field==='budget'&&!budgetOptions.includes(value)||field==='power'&&!powerOptions.includes(value)||field==='year'&&!/^20\d{2}$/.test(value)||field==='equipment'&&!editionEquipmentKeys.includes(value))continue;
    filters[field]=value;
  }
  return filters;
}

type FilterableEdition={fuel:string|null;gearbox:string|null;model_year:number|null;price_mad:number|null;power_hp:number|null};
export function editionFuel(value:string|null) {
  const key=catalogueKey(value??'');
  if(!key||/^(unknown|inconnu|non renseigne|n\/?a|autre|-)$/u.test(key))return '';
  if(/\bphev\b|rechargeable|plug.in|\bdm-[ip]\b/.test(key))return 'Hybride rechargeable';
  if(/\bmhev\b|micro.hybrid|hybrid.*leger|hybrid.*48/.test(key))return 'Hybride léger';
  if(/\bhev\b|hybrid|hybride/.test(key))return 'Hybride';
  if(/electri|\bbev\b|^ev$/.test(key))return 'Électrique';
  if(/essence|petrol|gasoline/.test(key))return 'Essence';
  if(/diesel|gazole/.test(key))return 'Diesel';
  return cleanValue(value,55);
}
export function editionGearbox(value:string|null) {
  const key=catalogueKey(value??'');
  if(!key||/^(unknown|inconnu|non renseigne|n\/?a|autre|-)$/u.test(key))return '';
  if(/manuel|manual|\bbvm\b|^mt(?:\s|$)/.test(key))return 'Manuelle';
  if(/automati|\bbva\b|\bedc\b|\bdsg\b|\bdct\b|\bcvt\b|\beat[568]\b|^at(?:\s|$)/.test(key))return 'Automatique';
  return cleanValue(value,55);
}
export function matchingEdition<T extends FilterableEdition>(row:T,filters:EditionFilters) {
  return (!filters.fuel||catalogueKey(editionFuel(row.fuel))===catalogueKey(filters.fuel))&&
    (!filters.gearbox||catalogueKey(editionGearbox(row.gearbox))===catalogueKey(filters.gearbox))&&
    (!filters.year||String(row.model_year)===filters.year)&&
    (!filters.budget||row.price_mad!==null&&row.price_mad<=Number(filters.budget))&&
    (!filters.power||row.power_hp!==null&&row.power_hp>=Number(filters.power));
}
