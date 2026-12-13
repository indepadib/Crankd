import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CarFront } from 'lucide-react';
import { getUsedCar } from '@/lib/used-car-server';
import { usedCarMileage, usedCarPath, usedCarPrice } from '@/lib/used-car';

type Props = { params: Promise<{ id: string }> };
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const car = await getUsedCar(id);
  if (!car) return { title: 'Annonce indisponible | VROOQ', robots: { index:false,follow:true } };
  return {
    title: [car.make,car.model,car.year].filter(Boolean).join(' ') + ' | VROOQ Occasion',
    alternates: { canonical:'https://vrooq.com'+usedCarPath(id) },
    // Do not index individual offers until the owner and the offer can be confirmed.
    robots: { index:false,follow:true },
  };
}

export default async function UsedCarPage({ params }: Props) {
  const { id } = await params;
  const car = await getUsedCar(id);
  if (!car) notFound();
  const title = [car.make,car.model,car.year].filter(Boolean).join(' ');
  return <main lang="fr-MA" className="mx-auto max-w-5xl space-y-6 px-4 py-8 pb-16 text-white sm:px-8">
    <Link href="/marketplace#annonces" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-orange-300"><ArrowLeft aria-hidden="true" size={16} /> Retour aux annonces</Link>
    <div className="grid overflow-hidden rounded-3xl border border-white/10 bg-zinc-900 md:grid-cols-2">
      <div className="flex min-h-56 items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950">
        {car.images[0] ? <img src={car.images[0]} alt={title} width={800} height={480} className="h-full w-full object-cover" /> :
          <div className="flex flex-col items-center gap-3 p-6 text-center text-sm text-zinc-400"><CarFront aria-hidden="true" className="h-12 w-12" />Photo vendeur non disponible</div>}
      </div>
      <section className="space-y-5 p-7 md:p-10">
        <p className="text-xs font-black uppercase tracking-widest text-orange-300">VROOQ · Occasion</p>
        <h1 className="text-3xl font-black sm:text-4xl">{title}</h1>
        <p className="text-3xl font-black text-orange-300">{usedCarPrice(car)}</p>
        <p className="text-xs text-zinc-400">Prix déclaré dans la devise d’origine. Informations vendeur non vérifiées.</p>
        <dl className="space-y-2 text-sm text-zinc-200">
          <div className="flex justify-between border-b border-white/10 pb-2"><dt>Kilométrage déclaré</dt><dd>{usedCarMileage(car)}</dd></div>
          {car.location && <div className="flex justify-between border-b border-white/10 pb-2"><dt>Ville</dt><dd>{car.location}</dd></div>}
        </dl>
      </section>
    </div>
  </main>;
}
