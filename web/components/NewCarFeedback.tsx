import {ArrowUpRight} from 'lucide-react';

type RoadTest={source:string;date:string;market:string;version:string;url:`https://${string}`;takeaway:string};
const roadTests:Readonly<Partial<Record<string,RoadTest>>>={
 'renault-clio':{source:'Le Matin Auto',date:'2024-10-02',market:'Maroc',version:'Clio V restylée · 1.6 E-Tech Esprit Alpine',url:'https://lematin.ma/automobile/le-matin-auto-au-volant-de-la-renault-clio-16-e-tech-esprit-alpine/245164',takeaway:'Le journaliste apprécie le compromis entre confort et tenue de route sur les routes secondaires, mais relève des hésitations de boîte.'},
 'renault-nouvelle-clio':{source:'L’Observateur',date:'2026-06-09',market:'Maroc · Rabat',version:'Clio VI Full Hybrid E-Tech 160 ch',url:'https://lobservateur.info/article/118634/auto/essai-renault-clio-6-au-maroc-la-citadine-star-change-de-dimension',takeaway:'Dans la circulation de Rabat, l’essai relève des passages fréquents en électrique et des relances franches.'},
 'byd-seal-u-dm-i':{source:'Le Moniteur Automobile',date:'2024-05-20',market:'Belgique',version:'Seal U DM-i Design AWD · phase initiale',url:'https://www.moniteurautomobile.be/essais-auto/premier-essai/byd-seal-u-dm-i-2024.html',takeaway:'Le journaliste apprécie l’insonorisation et le maintien de caisse, mais note que de nombreuses commandes passent par l’écran.'},
 'dacia-duster':{source:'Le Matin Auto',date:'2025-04-23',market:'Maroc',version:'Duster III 1.5 dCi Journey 4x2 BVM6',url:'https://lematin.ma/automobile/le-matin-auto-au-volant-du-dacia-duster-15-dci-journey/275122',takeaway:'L’essai relève une bonne stabilité sur autoroute et un amortissement efficace, mais une direction peu communicative à vitesse élevée.'},
 'renault-kardian':{source:'Autonews',date:'2024-11-29',market:'Maroc · Tanger–M’Diq',version:'Kardian I 1.5 Blue dCi 102 ch, boîte manuelle',url:'https://autonews.ma/actualite-auto/essais/15508-renault-kardian-sous-le-signe-du-succes/',takeaway:'Sur la route côtière, la rédaction apprécie l’agilité en virage et le confort de suspension.'},
 'dacia-sandero':{source:'L’argus',date:'2026-06-19',market:'France',version:'Sandero III restylée Eco-G 120 GPL',url:'https://www.largus.fr/actualite-automobile/essai-dacia-sandero-eco-g-120-2026-que-vaut-la-voiture-gpl-la-moins-chere-du-marche-2207067.html',takeaway:'Les reprises restent convaincantes avec quatre personnes à bord, y compris sur les longues montées testées.'},
 'dacia-sandero-stepway':{source:'L’argus',date:'2026-02-18',market:'France',version:'Sandero Stepway III restylée Eco-G 120 EDC GPL',url:'https://www.largus.fr/actualite-automobile/essai-dacia-sandero-stepway-eco-g-120-2026-notre-avis-sur-la-version-gpl-a-boite-automatique-30045633.html',takeaway:'La boîte EDC est jugée réactive, mais elle maintient parfois le moteur dans les tours sur les routes de montagne.'},
 'dacia-logan':{source:'Autocritica',date:'2026-03-16',market:'Roumanie · article en roumain',version:'Logan III restylée Journey TCe 100 manuelle',url:'https://www.autocritica.ro/test-drive/test-drive-dacia-logan-cu-transmisie-automata/',takeaway:'Le journaliste trouve le moteur vif à basse et moyenne vitesse. La direction très assistée lui paraît surtout adaptée à la ville.'}
};
const dateFormat=new Intl.DateTimeFormat('fr-MA',{dateStyle:'medium',timeZone:'UTC'});
export function NewCarFeedback({modelSlug}:{modelSlug:string}) {
 const test=Object.hasOwn(roadTests,modelSlug)?roadTests[modelSlug]:undefined;
 return <section id="retours" aria-labelledby="retours-titre" className="scroll-mt-4 rounded-xl border border-white/15 p-5">
   <h2 id="retours-titre" className="text-xl font-black">Retours sur ce modèle</h2>
   <div className="mt-3 grid gap-5 sm:grid-cols-2">
     <div><h3 className="font-bold">Avis de propriétaires</h3><p className="mt-1 text-sm text-zinc-300">Aucun avis de propriétaire vérifié n’est encore publié sur VROOQ pour ce modèle.</p></div>
     <div><h3 className="font-bold">Essais routiers de la presse</h3>{test?<div className="mt-1 space-y-2 text-sm text-zinc-300">
       <p>{test.version} · {test.market}</p><p>{test.takeaway}</p>
       <p><a className="inline-flex min-h-11 items-center gap-1 text-orange-200 underline" href={test.url}>{test.source} <ArrowUpRight aria-hidden="true" size={14}/></a> · <time dateTime={test.date}>{dateFormat.format(new Date(test.date))}</time></p>
       <p className="text-xs text-zinc-400">L’essai porte sur la version indiquée, pas sur toutes les finitions.</p>
     </div>:<p className="mt-1 text-sm text-zinc-300">Aucun essai routier sourcé n’a encore été ajouté pour cette génération.</p>}</div>
   </div>
 </section>;
}
