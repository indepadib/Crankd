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
  const enabled=params.has('marque')||params.has('segment')||params.has('q')||params.has('prix')||params.has('tri')||params.get('catalogue')==='1'||hash==='#'+newCarDirectoryAnchor;
  return {
    enabled, brand:cleanValue(params.get('marque'),65), segment:cleanValue(params.get('segment'),65),
    query:cleanValue(params.get('q'),100), onlyPriced:params.get('prix')==='1', sort:sortValues.includes(sort)?sort:'brand',
  };
}

export function newCarDirectoryHref(filters: {brand?:string;segment?:string;query?:string;onlyPriced?:boolean;sort?:string} = {}) {
  const p=new URLSearchParams({catalogue:'1'});
  if(filters.brand)p.set('marque',cleanValue(filters.brand,65));
  if(filters.segment)p.set('segment',cleanValue(filters.segment,65));
  if(filters.query)p.set('q',cleanValue(filters.query,100));
  if(filters.onlyPriced)p.set('prix','1');
  if(filters.sort && filters.sort!=='brand' && sortValues.includes(filters.sort))p.set('tri',filters.sort);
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

export function eligiblePhoto(photo:{file:string;source:string;license:string;licenseUrl:string;author:string}|undefined) {
  return Boolean(photo && /^\/voitures\/[a-z0-9][a-z0-9.-]*\.(?:jpg|jpeg|png|webp)$/i.test(photo.file)
    && photo.author.trim() && photo.license.trim()
    && httpsSource(photo.source) && httpsSource(photo.licenseUrl));
}
