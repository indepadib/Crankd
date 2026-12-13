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
  </main>;
}
