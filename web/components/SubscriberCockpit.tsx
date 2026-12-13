'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowUpRight, CarFront, ClipboardList } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export function SubscriberCockpit({ accountId }: { accountId: string }) {
    const [counts, setCounts] = useState<{ garage: number | null; requests: number | null } | null>(null);
    const [reload, setReload] = useState(0);
    useEffect(() => {
        const controller = new AbortController();
        void Promise.allSettled([
            supabase.from('vehicles').select('id', { head: true, count: 'exact' }).eq('owner_id', accountId).abortSignal(controller.signal),
            supabase.from('part_requests').select('id', { head: true, count: 'exact' }).eq('buyer_id', accountId).eq('status','open').abortSignal(controller.signal),
        ]).then(([cars, requests]) => {
            if (!controller.signal.aborted) setCounts({
                garage: cars.status === 'fulfilled' && !cars.value.error ? cars.value.count : null,
                requests: requests.status === 'fulfilled' && !requests.value.error ? requests.value.count : null,
            });
        });
        return () => controller.abort();
    }, [accountId, reload]);
    const cards = [
        { label: 'Véhicules enregistrés', amount: counts?.garage, href: counts?.garage === 0 ? '/garage/add' : '/garage', action: counts?.garage === 0 ? 'Ajouter un véhicule' : 'Ouvrir mon garage', Icon: CarFront },
        { label: 'Demandes de pièces ouvertes', amount: counts?.requests, href: counts?.requests === 0 ? '/marketplace/parts/request' : '/marketplace/parts/requests', action: counts?.requests === 0 ? 'Demander un devis' : 'Suivre mes demandes', Icon: ClipboardList },
    ];
    return <section aria-labelledby="cockpit-title" className="space-y-5">
        <header className="rounded-3xl border border-[#80684f] bg-[#2c2119] p-6 sm:p-9">
            <p className="text-xs font-bold uppercase tracking-[.22em] text-[#ffd2ae]">VROOQ · Abonné</p>
            <h1 id="cockpit-title" className="mt-3 text-4xl font-black tracking-tight text-white sm:text-5xl">Poste de pilotage</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#eddbca]">Ton garage et tes demandes en cours. Les chiffres viennent de ton compte.</p>
        </header>
        <div className="grid gap-3 sm:grid-cols-2" aria-busy={counts === null}>
            {cards.map(({ label, amount, href, action, Icon }) => <article key={label} className="rounded-2xl border border-white/15 bg-white/[.04] p-5">
                <Icon aria-hidden="true" className="mb-4 h-5 w-5 text-orange-300" />
                <h2 className="text-sm text-zinc-200">{label}</h2>
                <p className="mt-1 text-3xl font-black text-white">{amount === undefined ? '…' : amount ?? 'Indisponible'}</p>
                <Link href={href} className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-orange-200 underline underline-offset-4">{action} <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
            </article>)}
        </div>
        {counts && (counts.garage === null || counts.requests === null) && <button type="button" onClick={() => { setCounts(null); setReload(value => value+1); }} className="min-h-11 rounded-lg border border-white/20 px-4 text-sm font-bold text-white">Réessayer le chargement</button>}
        <Link href="/feed" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-orange-200 underline underline-offset-4">Ouvrir mon fil <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
    </section>;
}
