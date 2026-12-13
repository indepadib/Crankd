import type {Metadata} from 'next';
import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {MarketSections} from '@/components/MarketSections';
import {catalogBrands} from '@/lib/new-car-browse';
import {catalogPath,origin} from '@/lib/new-car-seo';
import {brandPath} from '@/lib/new-car-showroom';
import {marketNews,marketNewsCheckedAt,marketNewsPath} from '@/lib/new-car-market-news';

export const metadata:Metadata={title:'Actualités auto au Maroc : prix, nouveautés et finitions | VROOQ',description:'Suivez les lancements et comparez les finitions vendues au Maroc, à partir de sources datées.',alternates:{canonical:origin+marketNewsPath}};
export default function MarketNewsPage(){
 return <main lang="fr-MA" className="mx-auto max-w-6xl space-y-5 px-4 py-6 pb-20 text-white sm:px-8">
  <MarketSections current="/voitures-neuves"/>
  <header className="rounded-2xl border border-[#674330] bg-[#241c18] p-5 sm:p-8">
   <Link href={catalogPath} className="inline-flex min-h-11 items-center text-sm text-orange-200 underline">Retour aux voitures neuves</Link>
   <h1 className="text-3xl font-black sm:text-5xl">Actualités du marché marocain</h1>
   <p className="mt-3 max-w-2xl text-sm text-zinc-200">Ce qui vient de sortir, ce qui est annoncé et ce qu’il faut vérifier avant d’acheter.</p>
   <p className="mt-2 text-xs text-zinc-400">Sources relevées le <time dateTime={marketNewsCheckedAt}>13 décembre 2026</time>. Les annonces ne valent pas confirmation de stock.</p>
  </header>
  <nav aria-label="Dans ce dossier"><ul className="flex flex-wrap gap-2">
   {marketNews.map(x=><li key={x.slug}><a className="inline-flex min-h-11 items-center rounded-lg border border-white/20 px-3 text-sm font-bold text-orange-200" href={'#'+x.slug}>{x.brand}</a></li>)}
  </ul></nav>
  <div className="grid items-start gap-4 md:grid-cols-2">
   {marketNews.map(x=><article id={x.slug} key={x.slug} className="scroll-mt-4 space-y-3 rounded-xl border border-white/15 bg-zinc-900 p-5">
    <p className="text-xs font-bold uppercase tracking-wide text-orange-200">{x.tag} · {x.brand}</p>
    <h2 className="text-xl font-black">{x.title}</h2>
    <p className="text-sm leading-relaxed text-zinc-200">{x.intro}</p><p className="text-sm leading-relaxed text-zinc-300">{x.detail}</p>
    <p className="border-l-2 border-orange-300 pl-3 text-sm"><strong>À vérifier à l’achat : </strong>{x.buyer}</p>
    <div className="flex flex-wrap gap-x-3">
     {x.sources.map(([label,href])=><a key={href} href={href} className="inline-flex min-h-11 items-center gap-1 text-xs text-orange-200 underline">{label} <ArrowUpRight aria-hidden="true" size={13}/></a>)}
     {catalogBrands.includes(x.brand)&&<Link href={brandPath(x.brand)} className="inline-flex min-h-11 items-center text-xs text-zinc-200 underline">Gamme {x.brand}</Link>}
    </div>
   </article>)}
  </div>
 </main>;
}
