import type { Metadata } from 'next';
import Link from 'next/link';
import { MarketSections } from '@/components/MarketSections';
import { UsedCarCatalog } from '@/components/UsedCarCatalog';
import { getUsedCars } from '@/lib/used-car-server';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Voitures d’occasion au Maroc : annonces et prix affichés | VROOQ',
  description: 'Parcours les annonces de voitures d’occasion sur VROOQ sans compte. Compare marque, modèle, année, ville et prix déclaré.',
  alternates: { canonical: 'https://vrooq.com/marketplace' },
};

export default async function MarketplacePage() {
  const cars = await getUsedCars().catch(() => null);
  return <main lang="fr-MA" className="mx-auto max-w-6xl space-y-8 px-4 py-7 pb-16 text-white sm:px-8">
    <Link href="/" className="inline-flex min-h-11 items-center text-sm font-black text-orange-300">VROOQ</Link>
    <MarketSections current="/marketplace" />
    <UsedCarCatalog cars={cars ?? []} unavailable={cars === null} />
    <aside className="rounded-2xl border border-white/15 bg-zinc-900/70 p-4 text-sm text-zinc-200">
      <p>Les prix des annonces sont déclarés par les vendeurs. Tu cherches plutôt les tarifs constructeur ?</p>
      <Link className="mt-1 inline-flex min-h-11 items-center font-bold text-orange-200 underline underline-offset-4" href="/voitures-neuves">Parcourir les voitures neuves</Link>
    </aside>
  </main>;
}
