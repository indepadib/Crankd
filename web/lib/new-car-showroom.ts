import {catalogPath,cards,cardPath,positivePrice,safeSource,type Card} from './new-car-seo';
import {photoNotes} from './new-car-editorial';
import {directorySource,eligiblePhoto} from './new-car-directory';
import {modelAnchor,modelsByBodyStyle} from './new-car-browse';
import stagedPhotos from './new-car-local-photo-batch.json';
import type {Version} from './new-car-catalog';

export const brandSlug=(brand:string)=>brand.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const brandPath=(brand:string)=>`${catalogPath}/marques/${brandSlug(brand)}`;

export function publicModelPath(brand:string,model:string){
 const curated=cards.find(card=>card.brand===brand&&card.dbName===model);
 return curated?cardPath(curated):brandPath(brand)+'/'+modelAnchor(model);
}

export function showroomPhotos() {
  return Object.entries(stagedPhotos).flatMap(([key, photo])=>{
    const [brand,model]=key.split('|');
    if(!brand || !model || !eligiblePhoto(photo) || cards.some(card=>card.brand===brand&&card.dbName===model))return [];
    return [{brand,model,photo}];
  });
}

export function brandMediaComplete(brand:string) {
  const groups=modelsByBodyStyle(brand);
  const staged=new Set(showroomPhotos().filter(item=>item.brand===brand).map(item=>item.model));
  return groups.length>0&&groups.every(({names})=>names.every(model=>staged.has(model)||
    cards.some(card=>card.brand===brand&&card.dbName===model&&eligiblePhoto(photoNotes[card.slug]))));
}

export function showroom(versions:Record<string,Version[]>) {
  return cards.flatMap(card=>{
    const photo=photoNotes[card.slug];
    if(!eligiblePhoto(photo))return [];
    const prices=(versions[card.slug]??[]).flatMap(version=>{
      const amount=positivePrice(version.price_mad),source=safeSource(version.source_url);
      return amount!==null&&source&&directorySource(source,version.verified_at)?[{version,amount,source}]:[];
    }).sort((a,b)=>a.amount-b.amount);
    return prices.length?[{card,prices}]:[];
  });
}

export type ShowroomEntry=ReturnType<typeof showroom>[number];

export function groupShowroom(entries:ShowroomEntry[]) {
  const groups=new Map<string,ShowroomEntry[]>();
  for(const entry of entries){
    const brand=entry.card.brand;
    const group=groups.get(brand);
    if(group)group.push(entry);else groups.set(brand,[entry]);
  }
  return groups;
}

export function modelGenerationLabel(card:Card) {
  return card.slug==='renault-clio'?'Génération V · MY25':card.slug==='renault-nouvelle-clio'?'Génération VI · MY26':
    photoGeneration(card);
}

function photoGeneration(card:Card) {
  const photo=photoNotes[card.slug];
  return 'generation' in photo && typeof photo.generation==='string'?photo.generation:null;
}
