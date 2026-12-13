'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CarFront, Gauge, MapPin, Search } from 'lucide-react';
import { useAuth } from '@/context/AuthProvider';
import { vehicleListingLoginHref } from '@/lib/part-request-login';
import { usedCarMileage, usedCarPath, usedCarPrice, type UsedCar } from '@/lib/used-car';

export function UsedCarCatalog({ cars, unavailable }: { cars: UsedCar[]; unavailable: boolean }) {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [localDrafts, setLocalDrafts] = useState(0);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const items: unknown = JSON.parse(localStorage.getItem('local-listings') ?? '[]');
        if (Array.isArray(items)) setLocalDrafts(items.filter(item => typeof item?.id === 'string' && item.id.startsWith('local-list-')).length);
      } catch { /* Draft storage never affects the public catalogue. */ }
    },0);
    return () => window.clearTimeout(timer);
  }, []);
  const filtered = cars.filter(car => [car.make,car.model,car.year,car.location].join(' ').toLocaleLowerCase('fr').includes(query.trim().toLocaleLowerCase('fr')));
  const createHref = user ? '/create?type=listing' : vehicleListingLoginHref;

  return <>
    <header className="rounded-[2rem] border border-orange-500/20 bg-gradient-to-br from-[#261910] to-zinc-950 p-6 md:p-10">
      <p className="text-xs font-black uppercase tracking-widest text-orange-300">VROOQ · Marché auto</p>
      <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">Voitures d’occasion</h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-300">Consulte les annonces sans compte. Les prix et kilométrages sont affichés dans la devise et l’unité déclarées, sans conversion.</p>
      <a href="#annonces" className="me-3 mt-5 inline-flex min-h-11 items-center rounded-xl bg-orange-500 px-4 py-2 text-sm font-black text-black hover:bg-orange-400">Voir les annonces</a>
      <Link href={createHref} className="mt-5 inline-flex min-h-11 items-center rounded-xl border border-white/20 px-4 py-2 text-sm font-bold hover:bg-white/10">Publier une voiture</Link>
    </header>

    <section id="annonces" aria-labelledby="annonces-heading" className="scroll-mt-8">
      <h2 id="annonces-heading" className="text-2xl font-black">Annonces disponibles</h2>
      {unavailable ? <p role="alert" className="mt-4 text-sm text-amber-200">Catalogue momentanément indisponible. <a className="underline" href="/marketplace">Réessayer</a></p> : <>
        <label className="relative mt-4 block max-w-xl">
          <span className="sr-only">Rechercher une annonce</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-zinc-400" />
          <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Marque, modèle, année ou ville" className="min-h-11 w-full rounded-xl border border-white/15 bg-zinc-900 pl-11 pr-4 text-sm focus:border-orange-400 focus:outline-none" />
        </label>
        <p aria-live="polite" className="my-4 text-sm text-zinc-400">{filtered.length} annonce{filtered.length === 1 ? '' : 's'}</p>
        {filtered.length === 0 ? <p className="rounded-xl border border-white/10 p-5 text-sm text-zinc-300">{query.trim() ? 'Aucune annonce ne correspond à ta recherche.' : 'Aucune annonce active pour le moment.'}</p> :
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map(car => {
              const href = usedCarPath(car.id);
              if (!href) return null;
              const title = [car.make,car.model,car.year].filter(Boolean).join(' ');
              return <li key={car.id} className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-900">
                <Link href={href} className="group block focus-visible:outline-2 focus-visible:outline-orange-400">
                  <div className="flex aspect-[16/9] items-center justify-center overflow-hidden bg-gradient-to-br from-zinc-800 to-zinc-950">
                    {car.images[0] ? <img src={car.images[0]} alt={title} width={640} height={360} loading="lazy" className="h-full w-full object-cover" /> :
                      <div className="flex flex-col items-center gap-2 text-xs text-zinc-400"><CarFront aria-hidden="true" className="h-9 w-9" />Photo vendeur non disponible</div>}
                  </div>
                  <div className="space-y-3 p-5">
                    <h3 className="text-lg font-black group-hover:text-orange-200">{title}</h3>
                    <p className="text-2xl font-black text-orange-300">{usedCarPrice(car)}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-300">
                      <span className="inline-flex items-center gap-1.5"><Gauge aria-hidden="true" className="h-3.5 w-3.5" />{usedCarMileage(car)}</span>
                      {car.location && <span className="inline-flex items-center gap-1.5"><MapPin aria-hidden="true" className="h-3.5 w-3.5" />{car.location}</span>}
                    </div>
                    <span className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-orange-300 underline underline-offset-4">Voir l’annonce <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></span>
                  </div>
                </Link>
              </li>;
            })}
          </ul>}
      </>}
    </section>
    {localDrafts > 0 && <p role="status" className="rounded-xl border border-amber-500/20 p-4 text-sm text-amber-100">Tes anciennes annonces enregistrées uniquement sur cet appareil ne sont pas publiques. <Link href={createHref} className="underline">Publier une annonce</Link></p>}
  </>;
}
