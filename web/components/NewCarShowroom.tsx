import Link from 'next/link';
import {ArrowRight} from 'lucide-react';
import {NewCarPhoto} from './NewCarPhoto';
import {carMoney,modelPriceContext} from '@/lib/new-car-editorial';
import {newCarDirectoryHref} from '@/lib/new-car-directory';
import {cardPath,trimPath} from '@/lib/new-car-seo';
import {modelGenerationLabel,type ShowroomEntry} from '@/lib/new-car-showroom';

export function NewCarShowroom({entries,headingLevel=3}:{entries:ShowroomEntry[];headingLevel?:3|4}) {
  const Heading=headingLevel===4?'h4':'h3';
  return <ul className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {entries.map(({card,prices})=>{
      const main=prices[0], generation=modelGenerationLabel(card);
      return <li key={card.slug} className="overflow-hidden rounded-2xl border border-white/15 bg-[#181717]">
        <NewCarPhoto card={card} />
        <div className="p-4">
          {generation&&<p className="text-xs font-bold text-orange-200">{generation}</p>}
          <Heading className="mt-1 text-xl font-black leading-tight">
            <Link className="inline-flex min-h-11 items-center gap-2 hover:text-orange-200" href={cardPath(card)}>{card.label} <ArrowRight aria-hidden="true" className="h-4 w-4"/></Link>
          </Heading>
          <p className="mt-2 text-2xl font-black text-[#ffb383]">{carMoney(main.amount)}</p>
          <p className="text-xs text-zinc-200">{main.version.name} · {modelPriceContext(card.slug)}</p>
          <a className="inline-flex min-h-11 items-center text-xs text-zinc-300 underline underline-offset-2" href={main.source}>Source du tarif · {main.version.verified_at?.slice(0,10)}</a>
          <ul aria-label="Finitions sourcées" className="border-y border-white/10">
            {prices.map(({version})=>{
              const href=trimPath(card,version.name);
              return <li key={version.id}>{href
                ? <Link className="flex min-h-11 items-center justify-between gap-2 py-2 text-sm font-semibold text-zinc-100 hover:text-orange-200" href={href}>{version.name} <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0"/></Link>
                : <span className="block py-2 text-sm text-zinc-200">{version.name}</span>}</li>;
            })}
          </ul>
          <a href={newCarDirectoryHref({brand:card.brand,query:card.dbName,onlyPriced:true})} className="mt-2 inline-flex min-h-11 items-center text-sm font-bold text-orange-200 underline underline-offset-4">Comparer les finitions</a>
        </div>
      </li>;
    })}
  </ul>;
}
