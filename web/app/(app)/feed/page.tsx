import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, Radio } from 'lucide-react';
import { marketNews, marketNewsCheckedAt, marketNewsPath } from '@/lib/new-car-market-news';
import { FeedGate } from './FeedGate';

export const metadata: Metadata = {
    title: 'Fil auto : actualités au Maroc | VROOQ',
    description: 'Lis sans compte les nouveautés du marché auto marocain et leurs sources.',
    alternates: { canonical: 'https://vrooq.com/feed' },
};

export default function FeedPage() {
    return <FeedGate><div className="mx-auto max-w-6xl space-y-7 text-white">
        <header className="relative overflow-hidden rounded-3xl border border-[#674330] bg-[#241c18] p-5 sm:p-10">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-orange-200"><Radio className="h-4 w-4" aria-hidden="true" /> Le fil VROOQ · Lecture libre</p>
            <h1 className="mt-4 max-w-3xl text-4xl font-black leading-[.98] tracking-tight sm:text-6xl">Ce qui bouge dans l’auto au Maroc.</h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-zinc-200 sm:text-base">Lancements, prix à confirmer et différences entre finitions. Les infos utiles avant de passer en concession.</p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5">
                <Link href="#dernieres-nouvelles" className="inline-flex min-h-11 items-center rounded-lg bg-[#ff914f] px-4 text-sm font-black text-[#20120c] focus-visible:outline-2 focus-visible:outline-offset-4">Lire les actualités</Link>
                <Link href="/login" className="inline-flex min-h-11 items-center text-sm font-semibold text-white underline-offset-4 hover:underline">Se connecter pour participer</Link>
            </div>
        </header>
        <section id="dernieres-nouvelles" aria-labelledby="marche-feed" className="scroll-mt-24 space-y-4">
            <div><h2 id="marche-feed" className="text-2xl font-black">Les dernières nouvelles du marché</h2><p className="mt-1 text-sm text-zinc-400">Sélection de la rédaction · Sources relevées le <time dateTime={marketNewsCheckedAt}>13 décembre 2026</time></p></div>
            <ul className="grid gap-3 sm:grid-cols-2">
                {marketNews.map(post => <li key={post.slug}><article className="flex h-full flex-col gap-2 rounded-2xl border border-white/15 bg-zinc-900 p-5">
                    <p className="text-xs font-bold uppercase tracking-wide text-orange-200">{post.tag} · {post.brand}</p>
                    <h3 className="text-lg font-black leading-tight">{post.title}</h3>
                    <p className="mb-1 flex-1 text-sm leading-6 text-zinc-200">{post.intro}</p>
                    <Link href={marketNewsPath+'#'+post.slug} aria-label={'Voir les sources : '+post.title} className="inline-flex min-h-11 w-fit items-center gap-2 text-sm font-bold text-orange-200 underline underline-offset-4">Voir les sources <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
                </article></li>)}
            </ul>
        </section>
        <p className="border-t border-white/10 pt-4 text-sm text-zinc-300">La publication, les commentaires et les réactions demandent un compte.</p>
    </div></FeedGate>;
}
