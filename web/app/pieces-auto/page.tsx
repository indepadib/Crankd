import type { Metadata } from 'next';
import Link from 'next/link';
import { PART_CATEGORIES } from '@/lib/parts';

const title = 'Comment trouver une pièce auto d’occasion au Maroc ? | VROOQ';
const description = 'Cherche une pièce auto d’occasion par famille et référence OEM au Maroc. Vérifie la version de ta voiture avant de comparer une annonce ou de demander un devis.';
const canonical = 'https://vrooq.com/pieces-auto';

export const metadata: Metadata = {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, locale: 'fr_MA', type: 'website', siteName: 'VROOQ' },
};

const guides: Partial<Record<(typeof PART_CATEGORIES)[number]['value'], string>> = {
    carrosserie: 'Pare-chocs, ailes et rétroviseurs : précise la phase du modèle, le côté et les options visibles, comme les capteurs.',
    roues: 'Jantes et pneus : relève les dimensions et, pour la jante, les marquages de fixation et de déport. Fais confirmer la compatibilité.',
    moteur: 'Filtre, alternateur ou démarreur : le modèle seul ne suffit pas. Donne le carburant, la motorisation et la référence si elle est lisible.',
    electricite: 'Optique ou capteur : compare le côté, le connecteur et la référence inscrite sur la pièce.',
    suspension: 'Freinage et suspension : relève la version du véhicule et fais vérifier la référence par un professionnel.',
};

export default function PublicPartsGuide() {
    return (
        <main lang="fr-MA" className="mx-auto max-w-5xl space-y-10 px-5 py-12 text-zinc-100 md:px-8">
            <nav aria-label="Fil d’Ariane" className="flex items-center gap-2 text-sm text-zinc-400">
                <Link href="/" className="hover:text-white">VROOQ</Link><span aria-hidden="true">/</span><span>Guide pièces auto</span>
            </nav>
            <header className="rounded-3xl border border-orange-500/20 bg-gradient-to-br from-[#24180f] to-[#141415] p-6 md:p-10">
                <p className="text-xs font-black uppercase tracking-widest text-orange-300">VROOQ Parts · Maroc</p>
                <h1 className="mt-3 text-3xl font-black tracking-tight text-white md:text-5xl">Trouver une pièce auto d’occasion au Maroc</h1>
                <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-300">Commence par la version de ta voiture et, si tu l’as, la référence d’origine de la pièce. Tu sauras quoi chercher dans la bonne famille et quoi vérifier avant de choisir une annonce.</p>
                <div className="mt-5 flex flex-wrap gap-3">
                    <Link href="/marketplace/parts" className="inline-flex min-h-12 items-center rounded-xl bg-orange-500 px-4 py-3 text-sm font-black text-zinc-950 hover:bg-orange-400">Explorer les annonces de pièces</Link>
                    <Link href="/marketplace/parts/request" className="inline-flex min-h-12 items-center rounded-xl border border-white/20 px-4 py-3 text-sm font-bold hover:bg-white/10">Voir le formulaire de devis</Link>
                </div>
                <p className="mt-3 text-xs text-zinc-400">La demande de devis nécessite un compte. Cette page ne présente ni stock ni prix.</p>
            </header>
            <section aria-labelledby="familles">
                <h2 id="familles" className="text-2xl font-bold text-white">Choisis la bonne famille</h2>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                    {PART_CATEGORIES.filter(category => guides[category.value]).map(category => (
                        <li key={category.value} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                            <Link href={'/marketplace/parts?category=' + category.value} className="block min-h-11 text-base font-bold text-orange-300 underline-offset-4 hover:underline">{category.label}</Link>
                            <p className="text-sm leading-6 text-zinc-300">{guides[category.value]}</p>
                        </li>
                    ))}
                </ul>
            </section>
            <section aria-labelledby="version" className="space-y-3">
                <h2 id="version" className="text-2xl font-bold text-white">Vérifie la version, pas seulement le nom</h2>
                <p className="max-w-2xl text-sm leading-7 text-zinc-300">Par exemple, la Clio MY25 et la Nouvelle Clio ont des fiches distinctes chez VROOQ. Ce sont des repères pour identifier ton véhicule, pas des listes de pièces compatibles.</p>
                <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-orange-300">
                    <li><Link className="inline-flex min-h-11 items-center underline underline-offset-4" href="/voitures-neuves/renault-clio">Renault Clio MY25</Link></li>
                    <li><Link className="inline-flex min-h-11 items-center underline underline-offset-4" href="/voitures-neuves/renault-nouvelle-clio">Nouvelle Renault Clio</Link></li>
                    <li><Link className="inline-flex min-h-11 items-center underline underline-offset-4" href="/voitures-neuves">Catalogue véhicules au Maroc</Link></li>
                </ul>
            </section>
            <section aria-labelledby="reference" className="space-y-3 rounded-xl border border-white/10 p-5">
                <h2 id="reference" className="text-2xl font-bold text-white">Prépare une demande exploitable</h2>
                <p className="max-w-2xl text-sm leading-7 text-zinc-300">La référence OEM identifie la pièce d’origine. Recopie-la depuis le marquage ou demande-la à ton réparateur. Ajoute la version et l’année de la voiture, le côté si nécessaire, l’état accepté et ta ville. Avant de conclure, fais confirmer la compatibilité, l’état et les éventuels frais de livraison par le vendeur.</p>
            </section>
        </main>
    );
}
