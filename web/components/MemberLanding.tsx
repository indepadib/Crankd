'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, CarFront, ClipboardList, Compass, Radio, Wrench } from 'lucide-react';
import { Navbar } from './Navbar';
import { useMembership } from '@/hooks/useMembership';
import { useAuth } from '@/context/AuthProvider';

const common = [
    { href: '/feed', title: 'Mon fil', detail: 'Participer aux discussions et retrouver la communauté.', Icon: Radio },
    { href: '/garage', title: 'Mon garage', detail: 'Ajouter un véhicule et retrouver son carnet.', Icon: CarFront },
    { href: '/marketplace/parts', title: 'Les pièces', detail: 'Chercher par véhicule ou par référence.', Icon: Wrench },
] as const;

export function MemberLanding({ children }: { children: ReactNode }) {
    const audience = useMembership();
    const { user } = useAuth();
    if (audience === 'guest') return children;
    const subscriber = audience === 'subscriber';
    const firstName = String(user?.user_metadata?.first_name ?? '').trim().slice(0, 35);
    return <div className="min-h-screen bg-[#0d0d0e] text-[#fbf8f4]">
        <Navbar />
        <main id="contenu" className="mx-auto max-w-6xl space-y-8 px-4 pb-12 pt-24 sm:px-8 sm:pt-32">
            <header className={`relative overflow-hidden rounded-[1.65rem] border p-6 sm:p-12 ${subscriber ? 'border-[#8c7353] bg-[radial-gradient(ellipse_at_top_right,#473622,#1d1914_65%)]' : 'border-[#574035] bg-[radial-gradient(ellipse_at_top_right,#45271d,#1e1815_65%)]'}`}>
                <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.22em] text-[#ffc8a1]"><Compass aria-hidden="true" className="h-4 w-4" /> {subscriber ? 'VROOQ · Abonné' : 'VROOQ · Membre'}</p>
                <h1 className="mt-4 max-w-3xl break-words text-[clamp(2.2rem,7.5vw,4.3rem)] font-black leading-[.98] tracking-[-.05em]">{subscriber ? 'Ton poste de pilotage.' : firstName ? `Bonjour ${firstName}.` : 'Bienvenue dans ton espace.'}</h1>
                <p className="mt-4 max-w-xl text-sm leading-6 text-[#e5d9ce] sm:text-base">{subscriber ? 'Tes véhicules et tes demandes ouvertes au même endroit. Reprends là où tu t’es arrêté.' : 'Enregistre ta voiture, trouve la bonne pièce et échange avec les passionnés près de chez toi.'}</p>
                <Link href={subscriber ? '/start' : '/garage'} className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#ff985d] px-4 text-sm font-black text-[#20120c] focus-visible:outline-2 focus-visible:outline-offset-4 hover:bg-orange-300">{subscriber ? 'Ouvrir mon poste de pilotage' : 'Ouvrir mon garage'} <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
            </header>
            <section aria-labelledby="member-quick-title">
                <h2 id="member-quick-title" className="mb-4 text-2xl font-black">{subscriber ? 'Accès directs' : 'À faire sur VROOQ'}</h2>
                <ul className="grid gap-3 sm:grid-cols-3">
                    {(subscriber ? [{ href:'/marketplace/parts/requests', title:'Mes demandes', detail:'Suivre les demandes et retrouver les devis reçus.', Icon: ClipboardList }, ...common.slice(0,2)] : common).map(({ href, title, detail, Icon }) =>
                        <li key={href}><Link href={href} className="group block h-full rounded-2xl border border-white/15 bg-white/[.04] p-5 hover:border-orange-300/60 focus-visible:outline-2 focus-visible:outline-offset-4">
                            <Icon aria-hidden="true" className="mb-4 h-5 w-5 text-[#ffad7e]" />
                            <h3 className="font-black">{title}</h3><p className="mt-1 text-sm leading-6 text-zinc-300">{detail}</p>
                        </Link></li>)}
                </ul>
            </section>
            <Link href="/voitures-neuves" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#ffad7e] underline underline-offset-4">Parcourir le catalogue neuf <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
        </main>
    </div>;
}
