import type { Metadata } from 'next';
import Link from 'next/link';
import { MarketSections } from '@/components/MarketSections';
import NewCarCatalogClient from '@/components/NewCarCatalogClient';
import {cards,cardPath,catalogPath,origin} from '@/lib/new-car-seo';
export const metadata:Metadata={title:'Voitures neuves au Maroc : modèles, versions et prix sourcés | VROOQ',description:'Explorez les voitures neuves au Maroc, comparez les finitions et retrouvez les prix documentés par les sources marocaines.',alternates:{canonical:origin+catalogPath}};
export default function CatalogPage(){return <main lang="fr" className="mx-auto max-w-7xl px-5 py-8 text-white"><MarketSections current="/voitures-neuves"/><h1 className="my-4 text-4xl font-bold">Voitures neuves au Maroc</h1><p>Comparez les modèles et les finitions, avec des liens vers les sources marocaines.</p><nav aria-label="Fiches automobiles" className="my-6"><ul className="space-y-2">{cards.map(card=><li key={card.slug}><Link className="underline" href={cardPath(card)}>{card.label}</Link></li>)}</ul></nav><NewCarCatalogClient/></main>}
