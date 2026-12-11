import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {cardPath,catalogPath,findCard,findTrim,origin,positivePrice,safeSource,scriptJson,trimPath} from '@/lib/new-car-seo';
import {getSeoVersions} from '@/lib/new-car-seo-server';
import type {Version} from '@/lib/new-car-catalog';
export const dynamic='force-dynamic';
type Props={params:Promise<{segments:string[]}>};
const money=(n:number)=>new Intl.NumberFormat('fr-MA',{maximumFractionDigits:0}).format(n)+' DH';
async function getPage…489 tokens truncated…crumbList',itemListElement:names.map((x,i)=>({'@type':'ListItem',position:i+1,name:x.name,item:x.url}))};
 const entity={'@type':'Vehicle',name:active?`${card.label} ${active.name}`:card.label,brand:{'@type':'Brand',name:card.brand},model:card.label,url:origin+path,...(active?.model_year?{vehicleModelDate:String(active.model_year)}:{}),...(active?.fuel?{fuelType:active.fuel}:{}),...(active?.gearbox?{vehicleTransmission:active.gearbox}:{})};
 const own=versions[0],p=positivePrice(own?.price_mad??null),q=positivePrice(other?.price_mad??null);
 return <main lang="fr" className="mx-auto max-w-4xl space-y-5 p-6 text-white">
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:scriptJson({'@context':'https://schema.org','@graph':[crumbs,entity]})}}/>
 <nav aria-label="Fil d’Ariane"><Link className="underline" href={catalogPath}>Voitures neuves</Link>{active&&<> / <Link className="underline" href={cardPath(card)}>{card.label}</Link></>}</nav>
 <h1 className="text-4xl font-bold">{active?`${card.label} ${active.name}`:card.label+' au Maroc'}</h1><p>{card.body}</p>
 {active?<section><h2>Caractéristiques vérifiées</h2><p>{[active.model_year&&`Millésime ${active.model_year}`,active.engine,active.gearbox,active.power_hp&&`${active.power_hp} ch`,active.fuel].filter(Boolean).join(' · ')}</p><Price v={active}/></section>:<section><h2>Versions documentées</h2>{versions.length?<ul>{versions.map(v=>{const href=trimPath(card,v.name);return <li className="my-4" key={v.id}>{href&&<Link className="underline" href={href}>{v.name}</Link>}<Price v={v}/></li>})}</ul>:<p>Aucune version disponible dans le catalogue actuellement.</p>}</section>}
 {peer&&<section id="compare-clio"><h2>Comparer les deux Clio</h2><Link className="underline" href={cardPath(peer)}>{peer.label}</Link>{own&&other&&<><p>{[own,other].map(x=>[x.model_year,x.gearbox,x.power_hp&&`${x.power_hp} ch`].filter(Boolean).join(' · ')).join(' / ')}</p>{p!==null&&q!==null&&<p>Écart entre les configurations sourcées : {money(Math.abs(p-q))}. À vérifier sur des devis comparables.</p>}</>}</section>}
 <p><a className="underline" href={card.official}>Consulter le constructeur ou distributeur au Maroc</a></p></main>;
}
