import {ArrowUpRight} from 'lucide-react';
import {getEquipment,type Status} from '@/lib/new-car-equipment';
const statusLabel:Record<Status,string>={serie:'De série',option:'En option',caracteristique:'Fiche technique',non_documente:'Non documenté'};
export function NewCarEquipment({modelSlug,version}:{modelSlug:string;version:string}){
 const details=getEquipment(modelSlug,version);
 if(!details)return <p className="mt-2 text-sm text-zinc-400">La liste des équipements et options de cette finition reste à documenter.</p>;
 return <div className="mt-3 space-y-3">
   <div className="grid items-start gap-2 sm:grid-cols-2">
     {details.sections.map(({label,items})=><details key={label} className="rounded-lg border border-white/15 bg-black/20 px-3">
       <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold text-orange-200">{label}</summary>
       <dl className="divide-y divide-white/10 pb-2 text-sm">{items.map(({label,value,status})=><div key={label} className="grid gap-1 py-2">
        <dt className="font-semibold">{label}</dt><dd className="text-zinc-300">{value?value+' · ':''}<span className="text-zinc-400">{statusLabel[status]}</span></dd>
       </div>)}</dl>
     </details>)}
   </div>
   {details.note&&<p className="text-xs leading-relaxed text-zinc-300">{details.note}</p>}
   <p className="text-xs text-zinc-300"><a className="inline-flex min-h-11 items-center gap-1 text-orange-200 underline underline-offset-2" href={details.source}>Source officielle Maroc <ArrowUpRight aria-hidden="true" size={14}/></a> · <time dateTime={details.checkedAt}>{details.checkedAt}</time></p>
 </div>;
}
