import Image from 'next/image';
import type { Card } from '@/lib/new-car-seo';
import { photoNotes } from '@/lib/new-car-editorial';

export function NewCarPhoto({ card, onDetail=false }: {card:Card;onDetail?:boolean}) {
    const photo=photoNotes[card.slug];
    return <figure>
        <div className={`overflow-hidden bg-[#242120] ${onDetail?'aspect-[3/2] rounded-xl':'aspect-[16/10]'}`}>
            <Image src={photo.file} alt={card.label+' : vue extérieure du modèle'} width={photo.width} height={photo.height}
                sizes={onDetail?'(min-width: 1024px) 48vw, 100vw':'(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw'}
                className={`h-full w-full object-cover ${onDetail?'':'object-center'}`}/>
        </div>
        <figcaption className={`text-[11px] leading-relaxed text-zinc-400 ${onDetail?'pt-2':'px-4 pt-2'}`}>
            Photo du modèle, finition locale non garantie. <a className="underline underline-offset-2" href={photo.source}>{photo.author} / Wikimedia Commons</a> · <a className="underline underline-offset-2" href={photo.licenseUrl}>{photo.license}</a> · {photo.changes ?? 'Cadrage d’affichage adapté.'}
        </figcaption>
    </figure>;
}
