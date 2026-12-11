import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {cardPath,catalogPath,findCard,findTrim,origin,positivePrice,safeSource,scriptJson,trimPath} from '@/lib/new-car-seo';
import {getSeoVersions} from '@/lib/new-car-seo-server';
import type {Version} from '@/lib/new-car-catalog';
export const dynamic='force-dynamic';
type Props={params:Promise<{segments:string[]}>};
const money=(n:number)=>new Intl.NumberFormat('fr-MA',{maximumFractionDigits:0}).format(n)+' DH';
async function getPage(params:Props['params']){
 const {segments:[slug,key,...extra]}=await params;
 const card=findCard(slug);if(!card||extra.length)notFound();
 const spec=key?findTrim(card,key):undefined;if(key&&!spec)notFound();
 const versions=await getSeoVersions(slug);
 const active=spec?versions.find(x=>x.name===spec.name):undefined;if(spec&&!active)notFound();
 return {card,versions,active,path:cardPath(card,key)};
}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const p=await getPage(params);
 const title=p.active?`${p.card.label} ${p.active.name} : fiche Maroc`:p.card.title;
 const description=p.active?`Motorisation, caractéristiques vérifiées et source marocaine de la version ${p.active.name}.`:p.card.body;
 return {title:`${title} | VROOQ`,description,alternates:{canonical:origin+p.path},openGraph:{type:'website',locale:'fr_MA',title,description,url:origin+p.path}};
}
function Price({v}:{v:Version}){
 const p=positivePrice(v.price_mad),source=safeSource(v.source_url);
 return <><p>{p===null?'Prix non vérifié au Maroc':`Prix de la configuration de référence : ${money(p)}`}</p>{v.verified_at&&<p>Source consultée le <time dateTime={v.verified_at.slice(0,10)}>{v.verified_at.slice(0,10)}</time>. Prix final et stock à confirmer.</p>}{source&&<p><a className="underline" href={source}>Source officielle de la version</a></p>}</>;
}
export default async function ModelPage({params}:Props){
 const {card,versions,active,path}=await getPage(params);
 const peerSlug=card.slug==='renault-clio'?'renault-nouvelle-clio':card.slug==='renault-nouvelle-clio'?'renault-clio':null;
 const peer=peerSlug?findCard(peerSlug):undefined;
 const other=peer&&!active?(await getSeoVersions(peer.slug))[0]:undefined;
 const names=[{name:'Voitures neuves',url:origin+catalogPath},{name:card.label,url:origin+cardPath(card)},...(active?[{name:active.name,url:origin+path}]:[])];
 const crumbs={'@type':'BreadcrumbList',itemListElement:names.map((x,i)=>({'@type':'ListItem',position:i+1,name:x.name,item:x.url}))};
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
