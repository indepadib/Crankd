import Link from 'next/link';

const marketSections = [
    { href: '/marketplace/parts', label: 'Pièces auto' },
    { href: '/marketplace', label: 'Voitures d’occasion' },
    { href: '/voitures-neuves', label: 'Voitures neuves' },
] as const;

export function MarketSections({ current }: { current?: typeof marketSections[number]['href'] }) {
    return <nav aria-label="Marketplace VROOQ" className="grid grid-cols-3 gap-1.5 sm:max-w-2xl sm:gap-2">
        {marketSections.map(({ href, label }) => <Link
            key={href}
            href={href}
            aria-current={current === href ? 'page' : undefined}
            className={`flex min-h-11 items-center justify-center rounded-xl border px-2 py-2 text-center text-xs font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400 sm:text-sm ${current === href ? 'border-orange-400/60 bg-orange-500/15 text-orange-200' : 'border-white/10 bg-white/[.04] text-zinc-200 hover:border-orange-400/60 hover:text-white'}`}
        >{label}</Link>)}
    </nav>;
}
