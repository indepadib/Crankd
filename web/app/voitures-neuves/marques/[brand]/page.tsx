import type {Metadata} from 'next';
import Link from 'next/link';
import Image from 'next/image';
import {notFound} from 'next/navigation';
import {ArrowUpRight} from 'lucide-react';
import {MarketSections} from '@/components/MarketSections';
import {NewCarShowroom} from '@/components/NewCarShowroom';
import {VehicleBodyIcon} from '@/components/VehicleBodyIcon';
import {cards,catalogPath,origin} from '@/lib/new-car-seo';
import {photoNotes} from '@/lib/new-car-editorial';
import {newCarDirectoryHref} from '@/lib/new-car-directory';
import {brandMediaComplete,brandPath,brandSlug,publicModelPath,showroom,showroomPhotos} from '@/lib/new-car-showroom';
import {catalogBrands,modelAddition,modelAnchor,modelsByBodyStyle} from '@/lib/new-car-browse';
import {getFeaturedVersions} from '@/lib/new-car-seo-server';

export const revalidate=1800;
type Props={params:Promise<{brand:string}>;searchParams:Promise<{type?:string|string[]}>};

async function getBrand(params:Props['params']) {
  const {brand:slug}=await params;
  const brand=catalogBrands.find(name=>brandSlug(name)===slug);
  if(!brand)notFound();
  const curated=cards.filter(card=>card.brand===brand);
  const entries=curated.length?showroom(await getFeaturedVersions().catch(()=>({}))).filter(({card})=>card.brand===brand):[];
  const media=showroomPhotos().filter(item=>item.brand===brand);
  const groups=modelsByBodyStyle(brand);
  return {brand,entries,media,groups,curated};
}

export async function generateMetadata({params,searchParams}:Props):Promise<Metadata> {
  const [{brand,entries},filter]=await Promise.all([getBrand(params),searchParams]);
  return {
    title:`${brand} neuf au Maroc : modèles, photos et tarifs | VROOQ`,
    description:`Parcours les modèles ${brand} par type de véhicule ou ouvre directement un modèle pour voir ses finitions.`,
    alternates:{canonical:origin+brandPath(brand)},
    ...(!brandMediaComplete(brand)||!entries.length||filter.type?{robots:{index:false,follow:true}}:{}),
  };
}

export default async function BrandPage({params,searchParams}:Props) {
  const [{brand,entries,media,groups,curated},filter]=await Promise.all([getBrand(params),searchParams]);
  const chosen=groups.find(group=>group.style.id===filter.type);
  const visible=chosen?[chosen]:groups;
  const href=brandPath(brand);
  const count=groups.reduce((n,g)=>n+g.names.length,0);
  const sortedNames=groups.flatMap(g=>g.names).sort((a,b)=>a.localeCompare(b,'fr',{numeric:true}));
  const modelHref=(model:string)=>publicModelPath(brand,model);
  return <main lang="fr-MA" className="mx-auto max-w-7xl space-y-6 px-4 py-6 pb-20 text-white sm:px-8 sm:py-9">
    <MarketSections current="/voitures-neuves"/>
    <nav aria-label="Fil d’Ariane" className="flex flex-wrap items-center gap-2 text-sm text-zinc-300">
      <Link className="inline-flex min-h-11 items-center underline underline-offset-2" href={catalogPath+'#marques'}>Marques</Link>
      <span aria-hidden="true">/</span><span aria-current="page">{brand}</span>
    </nav>
    <header className="rounded-2xl border border-[#674330] bg-[#241c18] p-5 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-widest text-orange-200">Voitures neuves · Maroc</p>
      <h1 className="mt-2 text-3xl font-black sm:text-5xl">{brand} neuf au Maroc</h1>
      <p className="mt-2 text-sm text-zinc-200">{count} modèle{count===1?'':'s'} dans le catalogue. Choisis un type de voiture ou ouvre directement le modèle qui t’intéresse.</p>
    </header>

    <nav aria-labelledby="types-heading" className="space-y-3">
      <h2 id="types-heading" className="text-xl font-black">Choisir un type de voiture</h2>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {groups.map(({style,names})=><li key={style.id}>
          <Link aria-current={chosen?.style.id===style.id?'page':undefined} href={href+'?type='+style.id+'#modeles'} className={'flex min-h-16 items-center gap-2 rounded-xl border px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-orange-300 '+(chosen?.style.id===style.id?'border-orange-400 bg-orange-400/10 text-orange-100':'border-white/15 bg-zinc-900 text-zinc-200 hover:border-orange-300')}>
            <VehicleBodyIcon glyph={style.glyph}/><span><strong className="block">{style.label}</strong><span className="text-xs text-zinc-400">{names.length} modèle{names.length===1?'':'s'}</span></span>
          </Link>
        </li>)}
      </ul>
      <Link href={newCarDirectoryHref({brand,segment:chosen?.style.label})} className="inline-flex min-h-11 items-center text-sm font-bold text-orange-200 underline underline-offset-2">Filtrer {brand} par prix, motorisation ou finition</Link>
    </nav>

    <details className="rounded-xl border border-white/15 bg-zinc-900/70 px-4">
      <summary className="min-h-12 cursor-pointer py-3 text-sm font-bold text-orange-200">Aller directement à un modèle</summary>
      <ul className="grid gap-x-4 pb-3 sm:grid-cols-3 lg:grid-cols-5">
        {sortedNames.map(model=><li key={model}><Link className="inline-flex min-h-11 items-center underline underline-offset-2 hover:text-orange-200" href={modelHref(model)}>{model}</Link></li>)}
      </ul>
    </details>

    <section id="modeles" aria-labelledby="models-heading" className="scroll-mt-4 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="models-heading" className="text-2xl font-black">{chosen?`${brand} · ${chosen.style.label}`:`Tous les modèles ${brand}`}</h2>
        {chosen&&<Link className="inline-flex min-h-11 items-center text-sm font-bold text-orange-200 underline underline-offset-2" href={href+'#modeles'}>Afficher tous les types</Link>}
      </div>
      {visible.map(({style,names})=><section key={style.id} className="space-y-3">
        {!chosen&&<h3 className="flex items-center gap-2 text-lg font-black"><VehicleBodyIcon glyph={style.glyph}/>{style.label}</h3>}
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {names.map(model=>{
            const card=curated.find(item=>item.dbName===model);
            const modelMedia=media.find(item=>item.model===model)?.photo;
            const photo=card?photoNotes[card.slug]:modelMedia;
            const added=modelAddition(brand,model);
            return <li key={model} id={modelAnchor(model)} className="scroll-mt-5 overflow-hidden rounded-xl border border-white/15 bg-zinc-900">
              {photo&&<figure>
                <Image src={photo.file} width={photo.width} height={photo.height} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" alt={brand+' '+model+', vue extérieure'} className="aspect-[16/10] h-auto w-full object-cover"/>
                <figcaption className="px-4 pt-2 text-xs text-zinc-400">Finition illustrée non garantie. <a className="underline" href={photo.source}>{photo.author}</a> · {'rightsBasis' in photo&&photo.rightsBasis==='manufacturer-mandate'?photo.license:<a className="underline" href={photo.licenseUrl}>{photo.license}</a>} · {'changes' in photo&&typeof photo.changes==='string'?photo.changes:'Image redimensionnée et cadrée.'}</figcaption>
              </figure>}
              <div className="p-4">
                {chosen?<h3 className="text-lg font-black">{model}</h3>:<h4 className="text-lg font-black">{model}</h4>}
                {modelMedia&&<p className="mt-1 text-sm text-zinc-300">{modelMedia.generation}</p>}
                {!added&&modelMedia&&'modelSource' in modelMedia&&typeof modelMedia.modelSource==='string'&&<a className="mt-2 block text-xs text-zinc-300 underline underline-offset-2" href={modelMedia.modelSource}>Modèle chez le distributeur marocain</a>}
                {added&&<a className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-orange-200 underline underline-offset-4" href={added.source}>Voir la fiche officielle <ArrowUpRight aria-hidden="true" size={14}/></a>}<Link className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-orange-200 underline underline-offset-4" href={modelHref(model)} aria-label={`Ouvrir la fiche de ${brand} ${model}`}>Ouvrir la fiche <ArrowUpRight aria-hidden="true" size={14}/></Link>
              </div>
            </li>;
          })}
        </ul>
      </section>)}
    </section>

    {!chosen&&entries.length>0&&<section aria-labelledby="brand-prices" className="space-y-3">
      <h2 id="brand-prices" className="text-2xl font-black">Prix de finitions vérifiés</h2>
      <NewCarShowroom entries={entries}/>
    </section>}
  </main>;
}
