import type {Metadata} from 'next';
import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {NewCarFeedback} from '@/components/NewCarFeedback';
import {NewCarEquipment} from '@/components/NewCarEquipment';
import {NewCarPhoto} from '@/components/NewCarPhoto';
import {carMoney,modelPriceContext,photoNotes} from '@/lib/new-car-editorial';
import {notFound} from 'next/navigation';
import {cardPath,catalogPath,findCard,findTrim,origin,positivePrice,safeSource,scriptJson,trimPath,type Card} from '@/lib/new-car-seo';
import {getSeoVersions} from '@/lib/new-car-seo-server';
import {brandPath,modelGenerationLabel} from '@/lib/new-car-showroom';
import {MarketSections} from '@/components/MarketSections';
import type {Version} from '@/lib/new-car-catalog';
export const dynamic='force-dynamic';
type Props={params:Promise<{segments:string[]}>};
const money=carMoney;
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
 return {title:`${title} | VROOQ`,description,alternates:{canonical:origin+p.path},openGraph:{type:'website',locale:'fr_MA',title,description,url:origin+p.path,images:[{url:origin+photoNotes[p.card.slug].file,alt:p.card.label}]}};
}
function Price({v,slug}:{v:Version;slug:Card['slug']}){
 const price=positivePrice(v.price_mad),source=safeSource(v.source_url);
 return <div className="mt-3 space-y-1">
   <p className="text-2xl font-black text-[#ffac80]">{price===null?'Tarif à confirmer':money(price)}</p>
   {price!==null && <p className="text-xs text-zinc-300">{modelPriceContext(slug)}</p>}
   {source && <a className="inline-flex items-center gap-1 text-xs text-[#ffd3bb] underline underline-offset-2" href={source}>Voir le tarif d’origine <ArrowUpRight aria-hidden="true" className="h-3 w-3"/></a>}
   {v.verified_at && <p className="text-xs text-zinc-400">Vérifié le <time dateTime={v.verified_at.slice(0,10)}>{v.verified_at.slice(0,10)}</time></p>}
 </div>;
}
function specs(v:Version){return [v.model_year&&`Millésime ${v.model_year}`,v.engine,v.gearbox,v.power_hp&&`${v.power_hp} ch`,v.fuel].filter(Boolean).join(' · ')}
export default async function ModelPage({params}:Props){
 const {card,versions,active,path}=await getPage(params);
 const peerSlug=card.slug==='renault-clio'?'renault-nouvelle-clio':card.slug==='renault-nouvelle-clio'?'renault-clio':null;
 const peer=peerSlug?findCard(peerSlug):undefined;
 const other=peer&&!active?(await getSeoVersions(peer.slug))[0]:undefined;
 const names=[{name:'Voitures neuves',url:origin+catalogPath},{name:card.brand,url:origin+brandPath(card.brand)},{name:card.label,url:origin+cardPath(card)},...(active?[{name:active.name,url:origin+path}]:[])];
 const crumbs={'@type':'BreadcrumbList',itemListElement:names.map((x,i)=>({'@type':'ListItem',position:i+1,name:x.name,item:x.url}))};
 const entity={'@type':'Vehicle',name:active?`${card.label} ${active.name}`:card.label,brand:{'@type':'Brand',name:card.brand},model:card.label,url:origin+path,image:origin+photoNotes[card.slug].file,...(active?.model_year?{vehicleModelDate:String(active.model_year)}:{}),...(active?.fuel?{fuelType:active.fuel}:{}),...(active?.gearbox?{vehicleTransmission:active.gearbox}:{})};
 const own=versions[0],p=positivePrice(own?.price_mad??null),q=positivePrice(other?.price_mad??null);
 return <main lang="fr" className="mx-auto max-w-6xl space-y-7 px-4 py-6 text-white sm:px-8 sm:py-9">
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:scriptJson({'@context':'https://schema.org','@graph':[crumbs,entity]})}}/>
 <MarketSections current="/voitures-neuves" />
 <nav aria-label="Fil d’Ariane" className="flex flex-wrap items-center gap-2 text-sm text-zinc-300">
   <Link className="inline-flex min-h-11 items-center underline underline-offset-2" href={catalogPath}>Voitures neuves</Link>
   <span aria-hidden="true">/</span>
   <Link className="inline-flex min-h-11 items-center underline underline-offset-2" href={brandPath(card.brand)}>{card.brand}</Link>
   <span aria-hidden="true">/</span>
   {active?<><Link className="inline-flex min-h-11 items-center underline underline-offset-2" href={cardPath(card)}>{card.label}</Link><span aria-hidden="true">/</span><span aria-current="page">{active.name}</span></>:<span aria-current="page">{card.label}</span>}
 </nav>
 <section className="grid items-start gap-6 lg:grid-cols-[1fr_1.15fr]">
   <div className="rounded-xl border border-[#634631] bg-[#241c18] p-5 sm:p-7">
     <p className="text-xs font-bold uppercase tracking-[.18em] text-[#ffac80]">Fiche Maroc · {modelGenerationLabel(card)??card.brand}</p>
     <h1 className="mt-2 text-3xl font-black leading-tight tracking-tight sm:text-5xl">{active?`${card.label} ${active.name}`:card.label+' au Maroc'}</h1>
     <p className="mt-3 text-sm leading-relaxed text-zinc-200">{card.body}</p>
     {active ? <Price v={active} slug={card.slug}/> : <a href="#versions" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-[#ff914f] px-4 text-sm font-extrabold text-[#20120c] hover:bg-[#ffac80]">Voir les prix par finition</a>}
   </div>
   <NewCarPhoto card={card} onDetail />
 </section>

 {active ? <section id="versions" className="rounded-xl border border-white/12 p-5">
   <h2 className="text-xl font-black">Caractéristiques de cette finition</h2>
   <p className="mt-2 text-sm text-zinc-200">{specs(active)}</p>
   <NewCarEquipment modelSlug={card.slug} version={active.name}/>
 </section> : <section id="versions" className="scroll-mt-4">
   <h2 className="text-2xl font-black">Versions et prix au Maroc</h2>
   {versions.length ? <ul className="mt-3 grid gap-3 sm:grid-cols-2">{versions.map(v=>{
     const href=trimPath(card,v.name);
     return <li className="rounded-xl border border-white/12 bg-[#192020]/40 p-5" key={v.id}>
       <h3 className="text-lg font-extrabold">{href?<Link className="underline underline-offset-2 hover:text-[#ffac80]" href={href}>{v.name}</Link>:v.name}</h3>
       <p className="mt-1 text-sm text-zinc-300">{specs(v)}</p>
       <Price v={v} slug={card.slug}/>
       {href&&<Link href={href+'#versions'} className="inline-flex min-h-11 items-center text-sm font-bold text-orange-200 underline">Voir les équipements et options</Link>}
     </li>;
   })}</ul> : <p className="mt-2 text-sm text-zinc-300">Aucun tarif de finition n’est disponible pour l’instant.</p>}
 </section>}

 {peer&&!active&&<section id="compare-clio" className="rounded-xl border border-white/12 p-5">
   <h2 className="text-xl font-black">Clio MY25 ou Nouvelle Clio MY26 ?</h2>
   <p className="mt-2 text-sm leading-relaxed text-zinc-200">Les configurations documentées sont toutes les deux essence. La MY25 Authentic+ propose 100 ch et une boîte CVT ; la Nouvelle Clio MY26 Evolution propose 115 ch et une boîte EDC à double embrayage.</p>
   {p!==null&&q!==null&&<p className="mt-2 font-bold text-[#ffac80]">Écart affiché entre ces deux configurations : {money(Math.abs(p-q))}.</p>}
   <Link className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-bold text-[#ffd3bb] underline underline-offset-2" href={cardPath(peer)}>{peer.label} <ArrowUpRight aria-hidden="true" className="h-4 w-4"/></Link>
 </section>}

 {card.slug==='byd-seal-u-dm-i'&&!active&&<section className="rounded-xl border border-white/12 p-5">
   <h2 className="text-xl font-black">Comfort ou Design : qu’est-ce qui change ?</h2>
   <div className="mt-3 grid gap-3 text-sm leading-relaxed text-zinc-200 sm:grid-cols-2">
     <p><strong>Comfort FWD.</strong> Traction, 160 kW et jusqu’à 80 km électriques WLTP selon la brochure.</p>
     <p><strong>Design AWD.</strong> Transmission intégrale, 238 kW et jusqu’à 70 km électriques WLTP selon la brochure.</p>
   </div>
   <a className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-bold text-[#ffd3bb] underline underline-offset-2" href="https://byd-maroc.com/uploads/pages/fichiers/a755a6e0a7b70436693d92d4471e524c15eab4bf.pdf#page=2">Fiche technique BYD Maroc <ArrowUpRight aria-hidden="true" className="h-4 w-4"/></a>
 </section>}

 {active?<Link className="inline-flex min-h-11 items-center text-sm text-orange-200 underline" href={cardPath(card)+'#retours'}>Voir les retours sur le modèle</Link>:<NewCarFeedback modelSlug={card.slug}/>}
 <p><a className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-[#ffd3bb] underline underline-offset-2" href={card.official}>Site du constructeur ou du distributeur au Maroc <ArrowUpRight aria-hidden="true" className="h-4 w-4"/></a></p>
 </main>;
}
