import Link from 'next/link';
import Image from 'next/image';
import { ArrowDownRight, ArrowRight, ArrowUpRight, CarFront, CircleHelp, ClipboardList, Gauge, Wrench } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { primaryCards, cardPath } from '@/lib/new-car-seo';
import { marketNews, marketNewsPath } from '@/lib/new-car-market-news';

const destinations = [
    { href: '/marketplace/parts', title: 'Pièces auto', detail: 'Recherche par modèle ou référence.', action: 'Chercher une pièce', icon: Wrench },
    { href: '/marketplace', title: 'Voitures d’occasion', detail: 'Parcours les annonces des vendeurs.', action: 'Voir les annonces', icon: CarFront },
    { href: '/voitures-neuves', title: 'Voitures neuves', detail: 'Compare les finitions et les prix sourcés.', action: 'Comparer les modèles', icon: Gauge },
] as const;

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ff873f]';

function GarageIllustration() {
    return <svg aria-hidden="true" viewBox="0 0 650 370" className="h-full w-full">
        <defs>
            <linearGradient id="market-shell" x2="0" y2="1" gradientUnits="objectBoundingBox">
                <stop stopColor="#59534a"/><stop offset="0.5" stopColor="#242323"/><stop offset="1" stopColor="#101111"/>
            </linearGradient>
            <linearGradient id="market-glass" x2="1" y2="1" gradientUnits="objectBoundingBox">
                <stop stopColor="#35332e"/><stop offset="1" stopColor="#161719"/>
            </linearGradient>
            <pattern id="market-grid" width="31" height="31" patternUnits="userSpaceOnUse">
                <path d="M31 0H0v31" fill="none" stroke="#d7b59b" strokeOpacity=".11"/>
            </pattern>
        </defs>
        <path d="M45 24h556v303H45z" fill="url(#market-grid)" opacity=".7"/>
        <path d="M45 51V24h27m502 0h27v27M45 300v27h27m502 0h27v-27" fill="none" stroke="#a88467" strokeOpacity=".65"/>
        <path d="M53 277h541M189 304h267M189 298v12m267-12v12" fill="none" stroke="#b77e55" strokeOpacity=".62" strokeDasharray="4 5"/>
        <ellipse cx="330" cy="266" rx="263" ry="22" fill="#050505" opacity=".8"/>
        <path d="M67 239l8-37c2-10 10-17 23-21l50-16 56-47c25-20 52-28 86-28h75c37 0 62 10 91 29l47 35 59 9c21 4 32 15 35 32l6 33-11 19-62 9H120l-44-5z" fill="url(#market-shell)" stroke="#a99a85" strokeWidth="2"/>
        <path d="M156 165l59-43c18-14 42-22 73-22h77c37 0 60 11 83 27l36 29-327 13z" fill="url(#market-glass)" stroke="#7d7163" strokeWidth="1.7"/>
        <path d="M279 102l-20 63m111-64 18 59m59-32 25 30M178 167l306-11-18 23-31 8-186 13-85-8" fill="none" stroke="#7f7a71" strokeWidth="1.5"/>
        <path d="M87 214l51-10m101 23h179m108-14 59-8M260 247h150m-121-60h28m75-7h24" fill="none" stroke="#bca48c" strokeOpacity=".54" strokeWidth="2"/>
        <path d="M85 195l45-12 17 3-28 11-37 8m451-31 46 8 7 12-46-8" fill="#f58a48" stroke="#ffbe8e" strokeWidth="1.5"/>
        <path d="M138 248a55 55 0 0 1 110 0m151 0a55 55 0 0 1 110 0" fill="#131313" stroke="#807263" strokeWidth="2"/>
        {[193, 454].map(x => <g key={x} transform={`translate(${x} 241)`}>
            <circle r="43" fill="#0d0d0d" stroke="#343331" strokeWidth="3"/>
            <circle r="29" fill="#201e1c" stroke="#9a8e7c" strokeWidth="2"/>
            <path d="M0-27 2-7 25-10 9 2l7 22L0 9l-17 14 7-22-16-11 22 3z" fill="#ada398" opacity=".8"/>
            <circle r="7" fill="#211f1c" stroke="#f58a48" strokeWidth="1.5"/>
        </g>)}
        <path d="M193 195v-34l-48-42H68m386 76v-40l44-57h81" fill="none" stroke="#ff965c" strokeWidth="1.25" strokeOpacity=".8"/>
        <circle cx="193" cy="195" r="4" fill="#ff965c"/><circle cx="454" cy="195" r="4" fill="#ff965c"/>
        <path d="M68 115h23m465-21h23" stroke="#ff965c" strokeWidth="2"/>
    </svg>;
}

export default function MarketHome() {
    return <div className="min-h-screen bg-[#0d0d0e] text-[#fbf8f4]">
        <Navbar />
        <main id="contenu" className="mx-auto w-full max-w-[90rem] px-4 pt-20 sm:px-8 sm:pt-24 lg:px-12">
            <section aria-labelledby="market-title" className="relative isolate overflow-hidden rounded-[1.4rem] border border-[#42352c] bg-[#161312] px-5 pb-4 pt-7 sm:px-7 sm:pb-6 sm:pt-12 lg:px-10 lg:pt-12">
                <div aria-hidden="true" className="pointer-events-none absolute right-0 top-0 -z-10 h-full w-full bg-[radial-gradient(ellipse_at_86%_23%,#56341f_0%,transparent_55%)] opacity-75" />
                <div className="pointer-events-none absolute right-0 top-0 -z-10 hidden h-[28rem] w-[58%] sm:block lg:right-5 lg:top-3 lg:w-[55%]">
                    <div className="absolute inset-0 z-10 bg-gradient-to-r from-[#161312] via-transparent to-transparent" />
                    <GarageIllustration />
                </div>
                <div className="relative max-w-[43rem] pb-6 sm:pb-9 lg:pb-12">
                    <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.2em] text-[#ffc49f]"><span className="h-px w-5 bg-[#ff873f]"/> VROOQ · Marché automobile marocain</p>
                    <h1 id="market-title" className="mt-3 text-[clamp(1.95rem,8.7vw,5rem)] font-black leading-[.96] tracking-[-.055em]">
                        La bonne pièce.<br/><span className="text-[#ff985d]">La bonne voiture.</span>
                    </h1>
                    <p className="mt-4 max-w-[32rem] text-sm leading-relaxed text-[#eee1d6] sm:text-base">
                        Pièces, occasion, neuf : cherche et compare au Maroc sans créer de compte.
                    </p>
                </div>
                <nav aria-label="Marketplace VROOQ" className="grid gap-2 sm:grid-cols-3 sm:gap-3">
                    {destinations.map(({ href, title, detail, action, icon: Icon }, index) => <Link
                        key={href} href={href} aria-label={title}
                        className={`group grid min-h-16 grid-cols-[2.3rem_1fr_auto] items-center gap-x-3 rounded-xl border px-3 py-2.5 sm:min-h-[9.5rem] sm:grid-cols-[1fr_auto] sm:content-start sm:gap-y-0.5 sm:px-4 sm:py-4 ${focus} ${index === 0 ? 'border-[#ffa270] bg-[#ff8642] text-[#20120c] hover:bg-[#ff9b64]' : 'border-[#635148] bg-[#241e1b] text-[#fef4ed] hover:border-[#ff9b64] hover:bg-[#2b221e]'}`}>
                        <Icon aria-hidden="true" className={`h-5 w-5 sm:mb-2 ${index === 0 ? '' : 'text-[#ffab7a]'}`} />
                        <span className={`hidden font-mono text-xs sm:col-start-2 sm:row-start-1 sm:block ${index === 0 ? 'text-[#64321b]' : 'text-[#c4a791]'}`}>0{index+1}</span>
                        <span className="min-w-0 sm:col-span-2">
                            <span className="block text-base font-extrabold leading-tight tracking-tight sm:text-[1.38rem]">{title}</span>
                            <span className={`mt-0.5 block text-xs leading-snug ${index === 0 ? 'text-[#4b2516]' : 'text-[#e0cfc3]'}`}>{detail}</span>
                        </span>
                        <ArrowDownRight aria-hidden="true" className="h-4 w-4 sm:hidden" />
                        <span aria-hidden="true" className="mt-3 hidden items-center gap-2 text-xs font-extrabold sm:col-span-2 sm:flex">{action} <ArrowUpRight className="h-3.5 w-3.5" /></span>
                    </Link>)}
                </nav>
            </section>

            <section aria-labelledby="quote-title" className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-white/12 bg-[#171718] px-4 py-4 sm:px-6">
                <ClipboardList aria-hidden="true" className="h-5 w-5 shrink-0 text-[#ff985d]"/>
                <div className="min-w-0 flex-1 basis-44">
                    <h2 id="quote-title" className="font-extrabold">Tu ne trouves pas ta pièce ?</h2>
                    <p className="text-sm text-[#c4bcb6]">Décris-la pour demander un devis aux vendeurs disponibles.</p>
                </div>
                <Link href="/marketplace/parts/request" className={`inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#f7f0e9] px-4 text-sm font-extrabold text-[#171312] hover:bg-white ${focus}`}>Demander un devis <ArrowRight aria-hidden="true" className="h-4 w-4"/></Link>
            </section>

            <section aria-labelledby="public-feed-title" className="mt-5 grid gap-4 overflow-hidden rounded-2xl border border-white/15 bg-[#191717] lg:grid-cols-[.85fr_1.15fr]">
                <div className="flex flex-col justify-center p-5 sm:p-8">
                    <p className="text-[11px] font-extrabold uppercase tracking-[.17em] text-[#ffc49f]">Le fil · Sans inscription</p>
                    <h2 id="public-feed-title" className="mt-2 text-3xl font-black tracking-tight">L’auto au Maroc, côté terrain.</h2>
                    <p className="mt-2 max-w-md text-sm leading-6 text-zinc-300">Nouveautés, tarifs à vérifier et équipements qui changent vraiment d’une finition à l’autre.</p>
                    <Link href="/feed" className={`mt-3 inline-flex min-h-11 w-fit items-center gap-2 text-sm font-bold text-[#ffb283] underline underline-offset-4 ${focus}`}>Lire le fil <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
                </div>
                <figure className="bg-black/30">
                <Link href={marketNewsPath+'#'+marketNews[1].slug} className={`group relative isolate flex min-h-52 items-end overflow-hidden px-5 py-5 sm:min-h-56 sm:px-8 ${focus}`}>
                    <Image src="/voitures/renault-boreal-2026.jpg" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="-z-20 object-cover object-[50%_44%]" />
                    <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/65 to-black/5" />
                    <span className="flex max-w-lg items-center gap-3 text-lg font-black leading-tight group-hover:underline sm:text-2xl">{marketNews[1].title} <ArrowUpRight aria-hidden="true" className="h-5 w-5 shrink-0 text-[#ffab7a]" /></span>
                </Link>
                <figcaption className="px-5 py-2 text-xs text-zinc-300 sm:px-8">Photo recadrée : <a href="https://commons.wikimedia.org/wiki/File:2026_Renault_Boreal_front_view_01.png" className="underline">Autosdeprimera</a> · <a href="https://creativecommons.org/licenses/by/3.0/" className="underline">CC BY 3.0</a></figcaption>
                </figure>
            </section>

            <div className="grid gap-7 py-10 sm:py-14 lg:grid-cols-[1.35fr_1fr]">
                <section aria-labelledby="model-title">
                    <h2 id="model-title" className="text-2xl font-black tracking-tight">Modèles à comparer</h2>
                    <p className="mt-1 text-sm text-[#c4bcb6]">Fiches et finitions du catalogue marocain.</p>
                    <ul className="mt-3 divide-y divide-white/12 border-y border-white/12">
                        {primaryCards.map(card => <li key={card.slug}><Link href={cardPath(card)} className={`flex min-h-12 items-center justify-between gap-3 py-2 text-sm font-bold hover:text-[#ffad7e] ${focus}`}>{card.label} <ArrowUpRight aria-hidden="true" className="h-4 w-4 text-[#ffab7a]"/></Link></li>)}
                    </ul>
                </section>
                <section aria-labelledby="act-title" className="rounded-2xl border border-white/12 px-5 py-5">
                    <CircleHelp aria-hidden="true" className="mb-3 h-5 w-5 text-[#ffab7a]"/>
                    <h2 id="act-title" className="text-xl font-black">Le compte, quand tu en as besoin.</h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#c4bcb6]">Le catalogue reste ouvert. Connecte-toi pour publier, demander un devis ou gérer ton garage.</p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4">
                        <Link href="/pieces-auto" className={`inline-flex min-h-11 items-center text-sm font-bold text-[#ffab7a] hover:underline ${focus}`}>Guide des pièces</Link>
                        <Link href="/start" className={`inline-flex min-h-11 items-center text-sm font-bold hover:underline ${focus}`}>Mon espace VROOQ</Link>
                    </div>
                </section>
            </div>
        </main>
        <footer className="mx-auto flex max-w-[90rem] flex-wrap items-center gap-x-5 border-t border-white/12 px-4 py-5 text-sm text-[#c4bcb6] sm:px-8 lg:px-12">
            <span className="font-extrabold text-white">VROOQ Maroc</span>
            <Link href="/marketplace/parts/sell" className={`inline-flex min-h-11 items-center hover:text-white ${focus}`}>Espace vendeur</Link>
            <Link href="/login" className={`inline-flex min-h-11 items-center hover:text-white ${focus}`}>Se connecter</Link>
        </footer>
    </div>;
}
