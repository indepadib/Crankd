import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { MarketSections } from '@/components/MarketSections';
import NewCarCatalogClient from '@/components/NewCarCatalogClient';
import { NewCarPhoto } from '@/components/NewCarPhoto';
import { cards,cardPath,catalogPath,origin,positivePrice,safeSource } from '@/lib/new-car-seo';
import { carMoney,modelPriceContext,photoNotes } from '@/lib/new-car-editorial';
import { directorySource,eligiblePhoto,newCarDirectoryHref } from '@/lib/new-car-directory';
import { getFeaturedVersions } from '@/lib/new-car-seo-server';
import type { Version } from '@/lib/new-car-catalog';

export const revalidate=1800;
export const metadata:Metadata={
  title:'Voitures neuves au Maroc : marques, prix et finitions | VROOQ',
  description:'Explore les voitures neuves au Maroc par marque ou segment. Consulte les fiches avec photo sourcée, tarifs datés et détails par finition.',
  alternates:{canonical:origin+catalogPath},
};

const showcaseSegments=['Citadine','SUV','Berline','Compacte','Crossover','Utilitaire'];

export default async function CatalogPage(){
  let versions: Record<string,Version[]> = {};
  try { versions=await getFeaturedVersions(); } catch { /* Do not turn missing source data into offers. */ }
  const brands=[...new Set(cards.map(card=>card.brand))];
  const featured=cards.flatMap(card=>{
    const photo=photoNotes[card.slug];
    if(!eligiblePhoto(photo))return [];
    const priced=(versions[card.slug]??[]).flatMap(version=>{
      const amount=positivePrice(version.price_mad),source=safeSource(version.source_url);
      return amount!==null&&source&&directorySource(source,version.verified_at)?[{version,amount,source}]:[];
    }).sort((a,b)=>a.amount-b.amount);
    return priced.length?[{card,reference:priced[0],trims:priced.length}]:[];
  });

  return <main lang="fr-MA" className="mx-auto max-w-7xl px-4 py-5 pb-20 text-white sm:px-8 sm:py-8">
    <MarketSections current="/voitures-neuves" />
    <header className="mt-5 rounded-[2rem] border border-[#674330] bg-gradient-to-br from-[#332016] to-[#161413] px-5 py-7 sm:px-9 sm:py-10">
      <p className="text-xs font-bold uppercase tracking-[.18em] text-[#ffac80]">VROOQ · Guide d’achat neuf</p>
      <h1 className="mt-2 max-w-3xl text-4xl font-black leading-[1.04] tracking-tight sm:text-6xl">Voitures neuves au Maroc</h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-200 sm:text-base">Choisis une marque ou un segment. Compare ensuite les finitions, leur prix d’origine et les frais inclus, sans compte.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <a className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#ff8a49] px-4 text-sm font-extrabold text-[#20120c] hover:bg-[#ffac80]" href="#fiches-sourcees">Voir les fiches sourcées <ArrowDown aria-hidden="true" className="h-4 w-4"/></a>
        <a className="inline-flex min-h-11 items-center rounded-lg border border-white/25 px-4 text-sm font-extrabold hover:border-orange-400" href={newCarDirectoryHref()}>Rechercher dans le catalogue</a>
      </div>
    </header>

    <section aria-labelledby="explore-neuf" className="mt-6 grid gap-4 rounded-2xl border border-white/10 bg-zinc-900/70 p-5 md:grid-cols-[1fr_1.5fr]">
      <h2 id="explore-neuf" className="sr-only">Explorer le neuf</h2>
      <nav aria-label="Marques mises en avant">
        <h3 className="text-sm font-black">Par marque</h3>
        <ul className="mt-2 flex flex-wrap gap-2">{brands.map(brand=><li key={brand}><a className="inline-flex min-h-11 items-center rounded-lg border border-orange-400/35 px-3 text-sm font-bold text-orange-200 hover:bg-orange-500/10" href={newCarDirectoryHref({brand,onlyPriced:true})}>{brand}</a></li>)}
          <li><a className="inline-flex min-h-11 items-center text-xs font-bold text-zinc-300 underline underline-offset-4" href={newCarDirectoryHref()}>Toutes les marques</a></li>
        </ul>
      </nav>
      <nav aria-label="Segments automobiles">
        <h3 className="text-sm font-black">Par segment</h3>
        <ul className="mt-2 flex flex-wrap gap-2">{showcaseSegments.map(segment=><li key={segment}><a className="inline-flex min-h-11 items-center rounded-lg border border-white/15 px-3 text-sm font-semibold text-zinc-200 hover:border-orange-400" href={newCarDirectoryHref({segment})}>{segment}</a></li>)}</ul>
      </nav>
    </section>

    <section id="fiches-sourcees" aria-labelledby="featured-models" className="mt-7 scroll-mt-6">
      <h2 id="featured-models" className="text-2xl font-black tracking-tight sm:text-3xl">Photos et prix sourcés</h2>
      <p className="mt-1 text-sm text-zinc-300">Chaque fiche de cette sélection associe une photo documentée du modèle et au moins un tarif daté, consultable chez le distributeur.</p>
      {featured.length===0?<p className="mt-4 rounded-xl border border-white/10 p-5 text-sm text-zinc-300">Aucune fiche avec photo et tarif vérifiables ne peut être affichée pour le moment. Le référentiel reste accessible ci-dessous.</p>:
        <div className="mt-4 grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map(({card,reference,trims})=><article key={card.slug} className="overflow-hidden rounded-2xl border border-white/12 bg-[#181717]">
            <NewCarPhoto card={card} />
            <div className="p-4 pt-3">
              <div className="flex flex-wrap items-start justify-between gap-2"><h3 className="text-xl font-black leading-tight"><Link className="hover:text-[#ffac80]" href={cardPath(card)}>{card.label}</Link></h3><span className="rounded-md bg-orange-500/10 px-2 py-1 text-[11px] font-bold text-orange-200">{trims} tarif{trims===1?'':'s'} sourcé{trims===1?'':'s'}</span></div>
              <p className="mt-1 text-xs text-zinc-300">{photoNotes[card.slug].angle}</p>
              <p className="mt-4 text-2xl font-black text-[#ffb383]">{carMoney(reference.amount)}</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-200">{reference.version.name} · {modelPriceContext(card.slug)}</p>
              <a className="mt-1 inline-flex min-h-10 items-center text-xs text-zinc-300 underline underline-offset-2" href={reference.source}>Source du tarif · {reference.version.verified_at?.slice(0,10)}</a>
              <Link href={cardPath(card)} className="mt-2 flex min-h-11 items-center justify-between gap-3 rounded-lg border border-white/15 px-3 text-sm font-extrabold hover:border-[#ff985d]">Voir la fiche et les finitions <ArrowUpRight aria-hidden="true" className="h-4 w-4 text-[#ffac80]"/></Link>
              <a href={newCarDirectoryHref({brand:card.brand,query:card.dbName,onlyPriced:true})} className="mt-1 inline-flex min-h-11 items-center text-sm font-bold text-orange-200 underline underline-offset-4">Comparer les finitions</a>
            </div>
          </article>)}
        </div>}
    </section>
    <div id="recherche-modeles" className="mt-8 scroll-mt-6"><NewCarCatalogClient/></div>
    <p className="mt-7 text-xs leading-6 text-zinc-400">Les tarifs, frais et disponibilités peuvent changer. Vérifie le devis final auprès du distributeur.</p>
  </main>;
}
