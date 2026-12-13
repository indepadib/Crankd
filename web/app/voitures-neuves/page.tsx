import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { MarketSections } from '@/components/MarketSections';
import NewCarCatalogClient from '@/components/NewCarCatalogClient';
import { NewCarPhoto } from '@/components/NewCarPhoto';
import { cards,cardPath,catalogPath,origin,positivePrice,safeSource } from '@/lib/new-car-seo';
import { carMoney, modelPriceContext, photoNotes } from '@/lib/new-car-editorial';
import { getFeaturedVersions } from '@/lib/new-car-seo-server';
import type { Version } from '@/lib/new-car-catalog';

export const revalidate=1800;
export const metadata:Metadata={
    title:'Voitures neuves au Maroc : photos, prix et finitions | VROOQ',
    description:'Compare les prix sourcés et les motorisations des voitures neuves au Maroc. Photos, versions Renault Clio et BYD Seal U DM-i, et catalogue des marques.',
    alternates:{canonical:origin+catalogPath},
};

export default async function CatalogPage(){
    let versions: Record<string, Version[]> = {};
    try { versions = await getFeaturedVersions(); } catch { /* Keep catalogue and source links readable if prices are unavailable. */ }
    return <main lang="fr" className="mx-auto max-w-7xl px-4 py-5 text-white sm:px-8 sm:py-8">
        <MarketSections current="/voitures-neuves" />
        <section aria-labelledby="new-cars-title" className="mt-5 rounded-2xl border border-[#604330] bg-gradient-to-br from-[#32241c] to-[#181514] px-5 py-7 sm:px-8 sm:py-10">
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[#ffac80]">Catalogue VROOQ · Maroc</p>
            <h1 id="new-cars-title" className="mt-2 max-w-3xl text-4xl font-black leading-[1.04] tracking-tight sm:text-6xl">Voitures neuves au Maroc</h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-200 sm:text-base">Compare les finitions et les tarifs réellement affichés par les distributeurs, sans compte.</p>
            <a className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#ff8a49] px-4 text-sm font-extrabold text-[#20120c] hover:bg-[#ffac80]" href="#recherche-modeles">Chercher dans le catalogue <ArrowDown aria-hidden="true" className="h-4 w-4"/></a>
        </section>
        <section aria-labelledby="featured-models" className="mt-7">
            <h2 id="featured-models" className="text-2xl font-black tracking-tight sm:text-3xl">Trois modèles, des tarifs sourcés</h2>
            <p className="mt-1 text-sm text-zinc-300">Photos du modèle, détails par finition et lien vers le tarif d’origine.</p>
            <div className="mt-4 grid items-start gap-4 md:grid-cols-3">
                {cards.map(card=>{
                    const list=(versions[card.slug]??[]).filter(row => positivePrice(row.price_mad)!==null);
                    const reference=[...list].sort((a,b)=>(positivePrice(a.price_mad)??Infinity)-(positivePrice(b.price_mad)??Infinity))[0];
                    const value=positivePrice(reference?.price_mad??null), source=safeSource(reference?.source_url??null);
                    return <article key={card.slug} className="overflow-hidden rounded-2xl border border-white/12 bg-[#181717]">
                        <NewCarPhoto card={card} />
                        <div className="p-4 pt-3">
                            <h3 className="text-xl font-black leading-tight"><Link className="hover:text-[#ffac80]" href={cardPath(card)}>{card.label}</Link></h3>
                            <p className="mt-1 text-xs text-zinc-300">{photoNotes[card.slug].angle}</p>
                            <p className="mt-4 text-2xl font-black text-[#ffb383]">{value!==null?carMoney(value):'Tarif à confirmer'}</p>
                            {reference && source && <>
                                <p className="mt-1 text-xs leading-relaxed text-zinc-200">{reference.name} · {modelPriceContext(card.slug)}</p>
                                <a className="mt-1 inline-block text-xs text-zinc-300 underline underline-offset-2" href={source}>Source du tarif{reference.verified_at ? ` · ${reference.verified_at.slice(0,10)}` : ''}</a>
                            </>}
                            <Link href={cardPath(card)} className="mt-3 flex min-h-11 items-center justify-between gap-3 rounded-lg border border-white/15 px-3 text-sm font-extrabold hover:border-[#ff985d]">Voir la fiche et les versions <ArrowUpRight aria-hidden="true" className="h-4 w-4 text-[#ffac80]"/></Link>
                        </div>
                    </article>;
                })}
            </div>
        </section>
        <div id="recherche-modeles" className="mt-8 scroll-mt-6 border-t border-white/12 pt-1"><NewCarCatalogClient/></div>
    </main>;
}
