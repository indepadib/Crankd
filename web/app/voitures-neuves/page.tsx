import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { MarketSections } from '@/components/MarketSections';
import NewCarCatalogClient from '@/components/NewCarCatalogClient';
import { NewCarShowroom } from '@/components/NewCarShowroom';
import { catalogPath,origin } from '@/lib/new-car-seo';
import { newCarDirectoryHref } from '@/lib/new-car-directory';
import { brandPath,groupShowroom,showroom } from '@/lib/new-car-showroom';
import { catalogBrands, brandModelCount } from '@/lib/new-car-browse';
import {marketNews,marketNewsPath} from '@/lib/new-car-market-news';
import { getFeaturedVersions } from '@/lib/new-car-seo-server';

export const revalidate=1800;
export const metadata:Metadata={
  title:'Voitures neuves au Maroc : marques, prix et finitions | VROOQ',
  description:'Explore les voitures neuves au Maroc par marque ou segment. Consulte les fiches avec photo sourcée, tarifs datés et détails par finition.',
  alternates:{canonical:origin+catalogPath},
};

export default async function CatalogPage(){
  const featured=showroom(await getFeaturedVersions().catch(()=>({})));
  const brands=groupShowroom(featured);
  const letters=[...new Set(catalogBrands.map(brand=>brand.normalize('NFD')[0].toUpperCase()))];

  return <main lang="fr-MA" className="mx-auto max-w-7xl px-4 py-5 pb-20 text-white sm:px-8 sm:py-8">
    <MarketSections current="/voitures-neuves" />
    <header className="mt-5 rounded-[2rem] border border-[#674330] bg-gradient-to-br from-[#332016] to-[#161413] px-5 py-7 sm:px-9 sm:py-10">
      <p className="text-xs font-bold uppercase tracking-[.18em] text-[#ffac80]">VROOQ · Guide d’achat neuf</p>
      <h1 className="mt-2 max-w-3xl text-4xl font-black leading-[1.04] tracking-tight sm:text-6xl">Voitures neuves au Maroc</h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-200 sm:text-base">Choisis une marque, puis explore ses types de voitures ou ouvre directement un modèle. Consulte et compare les finitions sans compte.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <a className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#ff8a49] px-4 text-sm font-extrabold text-[#20120c] hover:bg-[#ffac80]" href="#marques">Choisir une marque <ArrowDown aria-hidden="true" className="h-4 w-4"/></a>
        <a className="inline-flex min-h-11 items-center rounded-lg border border-white/25 px-4 text-sm font-extrabold hover:border-orange-400" href={newCarDirectoryHref()}>Rechercher dans le catalogue</a>
      </div>
    </header>

    <section id="marques" aria-labelledby="explore-neuf" className="mt-6 scroll-mt-6 space-y-4">
      <div>
        <p className="text-xs font-black uppercase tracking-widest text-orange-200">Explorer le catalogue</p>
        <h2 id="explore-neuf" className="text-2xl font-black sm:text-3xl">Choisir une marque</h2>
      </div>
      <nav aria-label="Les marques par ordre alphabétique" className="flex flex-wrap gap-1">
        {letters.map(letter=><a key={letter} href={'#marques-'+letter} aria-label={'Marques commençant par '+letter} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-white/15 bg-zinc-900 text-sm font-bold hover:border-orange-300">{letter}</a>)}
      </nav>
      {letters.map(letter=><section key={letter} id={'marques-'+letter} className="scroll-mt-5 border-t border-white/10 pt-3">
        <h3 className="mb-2 text-sm font-black text-orange-200">{letter}</h3>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {catalogBrands.filter(brand=>brand.normalize('NFD')[0].toUpperCase()===letter).map(brand=><li key={brand}>
            <Link href={brandPath(brand)} className="flex min-h-14 items-center justify-between gap-2 rounded-xl border border-white/15 bg-zinc-900 px-3 text-sm font-bold hover:border-orange-300 hover:text-orange-200 focus-visible:outline-2 focus-visible:outline-orange-300">
              <span>{brand}</span><span className="shrink-0 text-xs font-medium text-zinc-400" aria-label={brandModelCount(brand)+' modèles'}>{brandModelCount(brand)}</span>
            </Link>
          </li>)}
        </ul>
      </section>)}
    </section>

    <section id="fiches-sourcees" aria-labelledby="featured-models" className="mt-7 scroll-mt-6">
      <h2 id="featured-models" className="text-2xl font-black tracking-tight sm:text-3xl">Photos et prix sourcés</h2>
      <p className="mt-1 text-sm text-zinc-300">Chaque fiche de cette sélection associe une photo documentée du modèle et au moins un tarif daté, consultable chez le distributeur.</p>
      {featured.length===0?<p className="mt-4 rounded-xl border border-white/10 p-5 text-sm text-zinc-300">Aucune fiche avec photo et tarif vérifiables ne peut être affichée pour le moment. Le référentiel reste accessible ci-dessous.</p>:
        <div className="mt-5 space-y-8">
          {[...brands].map(([brand,entries])=><section key={brand} aria-label={brand} className="space-y-3">
            <h3><Link className="inline-flex min-h-11 items-center gap-2 text-xl font-black hover:text-orange-200" href={brandPath(brand)}>{brand} <ArrowRight aria-hidden="true" className="h-4 w-4"/></Link></h3>
            <NewCarShowroom entries={entries} headingLevel={4}/>
          </section>)}
        </div>}
    </section>
    <section aria-labelledby="market-updates" className="mt-8 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
       <h2 id="market-updates" className="text-2xl font-black">Dernières infos du marché marocain</h2>
       <Link className="inline-flex min-h-11 items-center text-sm font-bold text-orange-200 underline" href={marketNewsPath}>Toutes les actualités</Link>
      </div>
      <ul className="grid gap-3 md:grid-cols-3">
        {marketNews.slice(0,3).map(post=><li key={post.slug}><Link href={marketNewsPath+'#'+post.slug} className="block h-full rounded-xl border border-white/15 bg-zinc-900 p-4 hover:border-orange-300">
          <p className="text-xs font-bold text-orange-200">{post.tag} · {post.brand}</p><h3 className="mt-1 font-bold">{post.title}</h3>
        </Link></li>)}
      </ul>
    </section>
    <div id="recherche-modeles" className="mt-8 scroll-mt-6"><NewCarCatalogClient/></div>
    <p className="mt-7 text-xs leading-6 text-zinc-400">Les tarifs, frais et disponibilités peuvent changer. Vérifie le devis final auprès du distributeur.</p>
  </main>;
}
