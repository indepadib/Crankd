import type {Metadata} from 'next';
import Link from 'next/link';
import Image from 'next/image';
import {notFound,permanentRedirect} from 'next/navigation';
import {ArrowUpRight} from 'lucide-react';
import {MarketSections} from '@/components/MarketSections';
import {NewCarFeedback} from '@/components/NewCarFeedback';
import {NewCarEquipment} from '@/components/NewCarEquipment';
import {VehicleBodyIcon} from '@/components/VehicleBodyIcon';
import {catalogBrands,modelAddition,modelAnchor,modelsByBodyStyle} from '@/lib/new-car-browse';
import {cards,cardPath,catalogPath,origin} from '@/lib/new-car-seo';
import {directorySource,editionPrice,editionPriceLabel,newCarDirectoryHref} from '@/lib/new-car-directory';
import {brandPath,brandSlug,publicModelPath,showroomPhotos} from '@/lib/new-car-showroom';
import {getLocalReference} from '@/lib/new-car-local-reference';
import {getModelVersions} from '@/lib/new-car-seo-server';
import {carMoney} from '@/lib/new-car-editorial';

export const revalidate=1800;
type Props={params:Promise<{brand:string;model:string}>};
async function read(params:Props['params']){
 const p=await params;
 const brand=catalogBrands.find(name=>brandSlug(name)===p.brand);
 if(!brand)notFound();
 const groups=modelsByBodyStyle(brand);
 const group=groups.find(g=>g.names.some(model=>modelAnchor(model)===p.model));
 const model=group?.names.find(model=>modelAnchor(model)===p.model);
 if(!group||!model)notFound();
 const featured=cards.find(x=>x.brand===brand&&x.dbName===model);
 if(featured)permanentRedirect(cardPath(featured));
 return {brand,model,style:group.style,path:publicModelPath(brand,model)};
}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {brand,model,path}=await read(params);
 return {title:`${brand} ${model} au Maroc : finitions et données | VROOQ`,
  alternates:{canonical:origin+path},robots:{index:false,follow:true}};
}
export default async function DirectoryModelPage({params}:Props){
 const {brand,model,style,path}=await read(params);
 const media=showroomPhotos().find(x=>x.brand===brand&&x.model===model);
 const photo=media?.photo;
 const ref=getLocalReference(brand,model);
 const official=modelAddition(brand,model)?.source??ref?.source??(photo&&'modelSource' in photo?photo.modelSource:undefined);
 const modelData=await getModelVersions(brand,model);
 const reported=modelData.model;
 const priceSource=reported&&directorySource(reported.starting_price_source_url,reported.starting_price_verified_at);
 const price=priceSource?editionPrice(reported?.starting_price_mad):null;
 return <main lang="fr-MA" className="mx-auto max-w-6xl space-y-6 px-4 py-6 pb-20 text-white sm:px-8">
   <MarketSections current="/voitures-neuves"/>
   <nav aria-label="Fil d’Ariane" className="flex flex-wrap items-center gap-2 text-sm text-zinc-300">
    <Link href={catalogPath+'#marques'} className="inline-flex min-h-11 items-center underline">Marques</Link><span aria-hidden="true">/</span>
    <Link href={brandPath(brand)} className="inline-flex min-h-11 items-center underline">{brand}</Link><span aria-hidden="true">/</span>
    <span aria-current="page">{model}</span>
   </nav>
   <header className="grid items-start gap-4 lg:grid-cols-2">
    <div className="rounded-2xl border border-[#674330] bg-[#241c18] p-5 sm:p-8">
     <p className="flex items-center gap-2 text-sm font-bold text-orange-200"><VehicleBodyIcon glyph={style.glyph}/>{style.label} · Maroc</p>
     <h1 className="mt-2 text-3xl font-black sm:text-5xl">{brand} {model}</h1>
     {media&&<p className="mt-2 text-sm text-zinc-300">{media.photo.generation}</p>}
     {price!==null&&priceSource&&<p className="mt-2 text-sm">À partir de <strong>{carMoney(price)}</strong> · <a className="text-orange-200 underline" href={priceSource}>Source du tarif</a></p>}
     <a href="#finitions" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-[#ff914f] px-4 text-sm font-bold text-[#20120c]">Voir les finitions</a>
    </div>
    {photo&&<figure>
     <Image src={photo.file} width={photo.width} height={photo.height} sizes="(min-width: 1024px) 50vw, 100vw" alt={brand+' '+model+', vue extérieure'} className="h-auto w-full rounded-xl border border-white/15 object-contain"/>
     <figcaption className="mt-2 text-xs text-zinc-400">Photo du modèle ; finition illustrée non garantie. <a href={photo.source} className="underline">{photo.author}</a> · {'rightsBasis' in photo&&photo.rightsBasis==='manufacturer-mandate'?photo.license:<a href={photo.licenseUrl} className="underline">{photo.license}</a>}{'changes' in photo&&typeof photo.changes==='string'?' · '+photo.changes:''}</figcaption>
    </figure>}
   </header>
   <section id="finitions" aria-labelledby="finitions-title" className="scroll-mt-4">
    <h2 id="finitions-title" className="text-2xl font-black">Finitions et équipements</h2>
    {modelData.versions.length>0?<ul className="mt-3 grid gap-3 sm:grid-cols-2">{modelData.versions.map(version=>{
     const source=directorySource(version.source_url,version.verified_at);
     const notes=version.name===ref?.name?ref.notes:null;
     return <li key={version.id} className="rounded-xl border border-white/15 p-4">
      <h3 className="font-bold">{version.name}</h3>
      <p className="mt-1 text-sm text-zinc-300">{[version.model_year,version.engine,version.fuel,version.gearbox,version.power_hp&&version.power_hp+' ch'].filter(Boolean).join(' · ')||'Motorisation non renseignée'}</p>
      <p className="mt-1 text-sm">{version.price_mad===null?'Tarif à documenter':carMoney(version.price_mad)+' · '+editionPriceLabel(version.price_type)}</p>
      {notes&&<p className="mt-1 text-xs text-zinc-400">{notes}</p>}
      {source&&<p className="text-xs text-zinc-300"><a className="inline-flex min-h-11 items-center gap-1 text-orange-200 underline" href={source}>Fiche de la finition <ArrowUpRight aria-hidden="true" size={14}/></a>{version.verified_at&&' · '+version.verified_at.slice(0,10)}</p>}
      <NewCarEquipment modelSlug={brandSlug(brand)+'-'+modelAnchor(model).slice(7)} version={version.name}/>
     </li>;
    })}</ul>:<p className="mt-2 text-sm text-zinc-400">{modelData.error?'Le catalogue des finitions n’a pas pu être chargé.':'Prix, finitions et options : aucune fiche vérifiée n’est encore disponible pour ce modèle.'}</p>}
    <Link href={newCarDirectoryHref({brand,exactModel:model})} className="mt-2 inline-flex min-h-11 items-center text-sm text-orange-200 underline">Voir ce modèle dans le comparateur</Link>
   </section>
   <NewCarFeedback modelSlug={path}/>
   {typeof official==='string'&&<a className="inline-flex min-h-11 items-center gap-1 text-sm text-orange-200 underline" href={official}>Fiche du distributeur au Maroc <ArrowUpRight aria-hidden="true" size={14}/></a>}
 </main>;
}
