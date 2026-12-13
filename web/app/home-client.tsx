'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { MarketSections } from '@/components/MarketSections';
import { Navbar } from '@/components/Navbar';
import {
    Car,
    MapPin,
    Users,
    ChevronRight,
    ShieldCheck,
    Gauge,
    TrendingUp,
    Compass,
    ArrowUpRight,
    ArrowRight,
    Wrench,
    ClipboardList
} from 'lucide-react';

const INVENTORY = [
    {
        id: 'inv-1',
        num: '01',
        make: 'BMW',
        model: 'M4 Competition',
        year: 2024,
        image: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800&q=80',
        desc: 'Twin-turbo inline-6 precision builder with track-ready cooling and active M differential.',
        type: 'track' as const,
        themeColor: 'from-blue-500 to-indigo-600'
    },
    {
        id: 'inv-2',
        num: '02',
        make: 'Ferrari',
        model: 'Roma Spider',
        year: 2024,
        image: 'https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=800&q=80',
        desc: 'Timeless open-top elegance. Handcrafted twin-turbo V8 delivering sensory perfection.',
        type: 'meet' as const,
        themeColor: 'from-red-500 to-rose-600'
    },
    {
        id: 'inv-3',
        num: '03',
        make: 'Porsche',
        model: '911 Turbo S',
        year: 2023,
        image: 'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?w=800&q=80',
        desc: 'The benchmark for supercar execution. Twin-turbo flat-six, active aero, and rear-wheel steer.',
        type: 'track' as const,
        themeColor: 'from-orange-500 to-red-600'
    },
    {
        id: 'inv-4',
        num: '04',
        make: 'Mercedes-Benz',
        model: 'AMG GT R',
        year: 2021,
        image: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=800&q=80',
        desc: 'Race-bred aerodynamics and coilover suspension setup developed on the Green Hell.',
        type: 'drive' as const,
        themeColor: 'from-emerald-500 to-teal-600'
    }
];

const BRANDS = [
    { name: 'Porsche', origin: 'DE' },
    { name: 'Ferrari', origin: 'IT' },
    { name: 'Lamborghini', origin: 'IT' },
    { name: 'BMW M', origin: 'DE' },
    { name: 'AMG', origin: 'DE' },
    { name: 'Aston Martin', origin: 'UK' }
];

export default function Home() {
    const router = useRouter();
    const [selectedCarIndex, setSelectedCarIndex] = useState(2); // Porsche 911 active by default
    const [username, setUsername] = useState('');

    const handleClaimUsername = (e: React.FormEvent) => {
        e.preventDefault();
        if (!username) return;
        const cleanName = username.replace(/[^a-zA-Z0-9_]/g, '');
        router.push(`/signup?username=${cleanName}`);
    };

    const activeCar = INVENTORY[selectedCarIndex];

    return (
        <div className="min-h-screen bg-[#070708] text-white overflow-x-hidden flex flex-col justify-between selection:bg-signal-orange selection:text-white">
            <Navbar />

            {/* Ambient Lighting Background */}
            <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
                <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-signal-orange/5 rounded-full blur-[150px]" />
                <div className="absolute top-[40%] right-[-10%] w-[50vw] h-[50vw] bg-blue-600/5 rounded-full blur-[160px]" />
                {/* Tech Grid Line Overlay */}
                <div className="absolute inset-0 opacity-[0.03]"
                    style={{
                        backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
                        backgroundSize: '40px 40px'
                    }}
                />
            </div>

            {/* The first screen shows the actual quote journey, not sample stock. */}
            <section className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-10 pt-24 sm:px-6 md:pb-16 md:pt-36">
                <div className="mb-4"><MarketSections /></div>
                <div className="relative overflow-hidden rounded-[32px] border border-white/10 bg-gradient-to-br from-[#211811] via-[#141315] to-[#0b0b0c] p-5 shadow-2xl sm:p-8 md:p-12">
                    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-14">
                        <div>
                            <p className="text-xs font-black uppercase tracking-[0.19em] text-orange-300">VROOQ Parts · Maroc</p>
                            <h1 className="mt-3 max-w-2xl text-[2.55rem] font-black leading-[1.02] tracking-tight text-white sm:text-5xl lg:text-7xl">
                                La bonne pièce commence par <span className="text-orange-400">ton modèle.</span>
                            </h1>
                            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-zinc-300">
                                Cherche une pièce d’occasion par modèle ou référence. Si tu ne la trouves pas, découvre comment déposer une demande de devis.
                            </p>
                            <div className="mt-5 flex flex-wrap items-center gap-2 sm:gap-4">
                                <Link href="/marketplace/parts" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-sm font-black text-zinc-950 hover:bg-orange-400 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-400">
                                    Trouver une pièce <ArrowRight aria-hidden="true" className="h-4 w-4" />
                                </Link>
                                <Link href="/marketplace/parts/request" className="inline-flex min-h-12 items-center px-2 text-sm font-bold text-zinc-200 underline-offset-4 hover:underline">Voir comment demander un devis</Link>
                            </div>
                            <p className="mt-2 text-xs text-zinc-400">Offres et devis selon les vendeurs disponibles.</p>
                        </div>
                        <div className="rounded-2xl border border-orange-400/25 bg-black/25 p-4 sm:p-5">
                            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-orange-300">Les bons repères</p>
                            <ol className="mt-3 divide-y divide-white/10 text-sm">
                                {[
                                    { icon: Car, title: 'Ta voiture', detail: 'Identifie la marque et le modèle' },
                                    { icon: Wrench, title: 'Ta pièce', detail: 'Vérifie la référence avant de choisir' },
                                    { icon: ClipboardList, title: 'Pièce introuvable ?', detail: 'Consulte le parcours de demande' },
                                ].map(({ icon: Icon, title, detail }, index) => (
                                    <li key={title} className="grid grid-cols-[1.25rem_1fr_auto] items-center gap-3 py-2.5">
                                        <Icon aria-hidden="true" className="h-4 w-4 text-orange-400" />
                                        <span><strong className="block text-white">{title}</strong><span className="text-xs text-zinc-400">{detail}</span></span>
                                        <span aria-hidden="true" className="font-mono text-xs text-zinc-400">0{index + 1}</span>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </div>

                    {/* Onboarding Username Form */}
                    <div className="max-w-xl mx-auto mt-8 border-t border-white/5 pt-6">
                        <p className="text-center text-xs text-zinc-400 font-medium mb-4">
                            Un seul compte pour ta voiture, tes clubs et, si tu le souhaites, ta boutique de pièces :
                        </p>
                        <form
                            onSubmit={handleClaimUsername}
                            className="flex flex-col sm:flex-row gap-2.5 p-2 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md focus-within:border-signal-orange/40 transition-all shadow-xl"
                        >
                            <div className="flex-1 flex items-center px-4 gap-1">
                                <span className="text-signal-orange font-bold text-lg select-none">@</span>
                                <input
                                    type="text"
                                    value={username}
                                    onChange={e => setUsername(e.target.value)}
                                    placeholder="username"
                                    className="bg-transparent text-white placeholder-text-muted text-sm font-semibold focus:outline-none w-full"
                                    required
                                />
                            </div>
                            <button
                                type="submit"
                                className="px-6 py-3 bg-white text-[#070708] font-bold rounded-xl text-xs uppercase tracking-wider hover:bg-zinc-200 transition-all active:scale-[0.97] flex items-center justify-center gap-1.5"
                            >
                                Choisir mon pseudo
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </form>
                    </div>
                </div>
            </section>

            {/* ── 2. FEATURE SPECS & DETAILS SECTION ── */}
            <section className="relative z-10 py-12 max-w-7xl mx-auto px-6 w-full">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                    {/* Left: Headline & Sourcing Info */}
                    <div className="lg:col-span-5 rounded-[32px] bg-[#111113] border border-white/5 p-8 flex flex-col justify-between space-y-8">
                        <div className="space-y-4">
                            <span className="text-signal-orange text-[10px] font-mono uppercase tracking-widest">NOTRE MISSION</span>
                            <h2 className="text-3xl font-black uppercase italic tracking-tight leading-none text-white">
                                LA VOITURE, PLUS SIMPLE AU MAROC.
                            </h2>
                            <p className="text-zinc-400 text-sm leading-relaxed">
                                VROOQ rassemble ton garage personnel, des annonces réelles de pièces automobiles et une communauté de passionnés. Les caractéristiques et correspondances de pièces restent déclaratives pendant la phase pilote.
                            </p>
                        </div>

                        {/* Small horizontal block */}
                        <div className="border-t border-white/5 pt-6 space-y-2">
                            <div className="flex items-center gap-2 text-white font-bold text-sm">
                                <span className="h-2 w-2 rounded-full bg-signal-orange animate-pulse" />
                                COMMENCER AU MAROC
                            </div>
                            <p className="text-xs text-zinc-500">
                                Notre priorité : des vendeurs locaux, des prix en dirhams et des véhicules enregistrés avec leurs informations techniques marocaines.
                            </p>
                        </div>
                    </div>

                    {/* Right: Technical Specs Showcase */}
                    <div className="lg:col-span-7 rounded-[32px] bg-[#111113] border border-white/5 p-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                        <div className="md:col-span-6 space-y-6">
                            <span className="text-zinc-500 text-[10px] font-mono uppercase tracking-widest block">Parcours VROOQ</span>
                            <div className="space-y-4">
                                <p className="text-sm text-zinc-300">Découvre la communauté, crée ton garage et explore les pièces proposées par de vrais utilisateurs.</p>
                                <Link href="/start" className="inline-flex items-center gap-2 text-sm font-bold text-orange-400 hover:text-orange-300">
                                    Explorer VROOQ <ArrowRight className="h-4 w-4" />
                                </Link>
                                <Link href="/voitures-neuves" className="block text-sm font-bold text-orange-300 hover:underline">Voitures neuves au Maroc : comparer les versions</Link>
                                <Link href="/pieces-auto" className="block text-sm font-bold text-orange-300 hover:underline">Guide pièces auto : rechercher par modèle et référence</Link>
                            </div>
                        </div>

                        {/* Vector Silhouette Simulation */}
                        <div className="md:col-span-6 h-full min-h-[200px] flex items-center justify-center bg-black/30 rounded-2xl border border-white/5 p-6 relative overflow-hidden">
                            <div className="absolute inset-0 opacity-10 bg-[url('https://images.unsplash.com/photo-1542362567-b07e54358753?q=80&w=600&auto=format&fit=crop')] bg-cover bg-center grayscale" />
                            <div className="relative text-center z-10 space-y-2">
                                <Car className="h-10 w-10 text-signal-orange mx-auto opacity-80" />
                                <span className="block text-[10px] font-mono text-zinc-400 uppercase tracking-widest">Aero Tuned Vector</span>
                                <span className="block text-xs text-zinc-600 font-bold">1:18 Chassis Blueprint</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── 3. INTERACTIVE SHOWCASE ("DÉCOUVREZ NOS UNIVERS AUTO") ── */}
            <section className="relative z-10 py-12 max-w-7xl mx-auto px-6 w-full">
                <div className="rounded-[40px] bg-[#111113] border border-white/5 p-8 md:p-12">
                    <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
                        <div>
                            <span className="text-signal-orange text-[10px] font-mono uppercase tracking-widest block mb-2">INSPIRATION AUTO</span>
                            <h2 className="text-4xl font-black uppercase italic tracking-tight leading-none text-white">
                                DÉCOUVREZ NOS UNIVERS AUTO<span className="text-signal-orange">.</span>
                            </h2>
                        </div>
                        <p className="text-zinc-500 text-sm max-w-xs">
                            Ces images sont des inspirations automobiles, pas des annonces disponibles à l’achat.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        {/* LEFT: Accordion List (40% width) */}
                        <div className="lg:col-span-5 space-y-3">
                            {INVENTORY.map((car, idx) => {
                                const isActive = selectedCarIndex === idx;
                                return (
                                    <button
                                        key={car.id}
                                        onClick={() => setSelectedCarIndex(idx)}
                                        className={`w-full text-left p-5 rounded-2xl border transition-all duration-300 flex items-center justify-between ${
                                            isActive
                                                ? 'bg-white/5 border-signal-orange/40 shadow-lg'
                                                : 'bg-transparent border-white/5 hover:border-white/10 hover:bg-white/2'
                                        }`}
                                    >
                                        <div className="flex items-center gap-4">
                                            <span className={`text-xs font-mono font-bold ${isActive ? 'text-signal-orange' : 'text-zinc-500'}`}>
                                                {car.num}
                                            </span>
                                            <div>
                                                <span className="block text-xs text-zinc-500 font-semibold">{car.make}</span>
                                                <span className={`block font-bold text-sm tracking-tight ${isActive ? 'text-white' : 'text-zinc-300'}`}>
                                                    {car.model}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {isActive ? (
                                                <span className="h-1.5 w-1.5 rounded-full bg-signal-orange" />
                                            ) : (
                                                <ChevronRight className="h-4 w-4 text-zinc-600" />
                                            )}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        {/* RIGHT: Active Car Showcase Card (60% width) */}
                        <div className="lg:col-span-7">
                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={activeCar.id}
                                    initial={{ opacity: 0, y: 15 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -15 }}
                                    transition={{ duration: 0.4 }}
                                    className="rounded-3xl bg-[#0b0b0c] border border-white/5 p-6 space-y-6 relative overflow-hidden"
                                >
                                    {/* Image */}
                                    <div className="aspect-[16/9] w-full rounded-2xl overflow-hidden relative border border-white/5 bg-black/40">
                                        <img
                                            src={activeCar.image}
                                            alt={`${activeCar.make} ${activeCar.model}`}
                                            className="w-full h-full object-cover object-center"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

                                        {/* Status Badge */}
                                        <div className="absolute top-4 left-4 flex items-center gap-1.5 px-3 py-1 bg-black/50 backdrop-blur rounded-full border border-white/10">
                                            <span className="h-1.5 w-1.5 rounded-full bg-signal-orange animate-pulse" />
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-white">Concept visuel</span>
                                        </div>

                                        {/* These are editorial examples, not cars listed for sale. */}
                                        <div className="absolute bottom-4 left-5 rounded-full border border-white/15 bg-black/60 px-3 py-2 text-xs font-bold text-white">
                                            Inspiration automobile · Visuel non contractuel
                                        </div>
                                    </div>

                                    {/* Details */}
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <h3 className="text-2xl font-black uppercase text-white italic tracking-tight">
                                                    {activeCar.year} {activeCar.make} {activeCar.model}
                                                </h3>
                                                <p className="text-zinc-400 text-xs mt-1">
                                                    {activeCar.desc}
                                                </p>
                                            </div>
                                            <Link
                                                href="/marketplace"
                                                aria-label="Explorer les annonces réelles de la marketplace"
                                                className="p-3 bg-white/5 border border-white/10 rounded-xl text-white hover:bg-white/10 transition-colors"
                                            >
                                                <ArrowUpRight className="h-4 w-4" />
                                            </Link>
                                        </div>

                                        <p className="border-t border-white/10 pt-4 text-xs leading-6 text-zinc-400">
                                            Illustration éditoriale uniquement. Aucun véhicule présenté ici n’est une annonce ni une offre vérifiée.
                                        </p>
                                    </div>
                                </motion.div>
                            </AnimatePresence>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── 4. MOROCCO LAUNCH / TRUST ── */}
            <section className="relative z-10 py-12 max-w-7xl mx-auto px-6 w-full">
                <div className="rounded-[36px] border border-white/10 bg-[#111113] p-7 md:p-12">
                    <span className="text-signal-orange text-xs font-bold uppercase tracking-widest">VROOQ commence au Maroc</span>
                    <h2 className="mt-4 max-w-3xl text-3xl font-black tracking-tight text-white md:text-4xl">
                        Ton garage, tes pièces, ta communauté.
                    </h2>
                    <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-400">
                        Nous ouvrons progressivement la plateforme aux passionnés et vendeurs marocains.
                        Les annonces affichées dans la marketplace proviennent des utilisateurs ;
                        les exemples visuels de cette page ne sont pas des offres vérifiées.
                    </p>
                    <div className="mt-8 grid gap-4 md:grid-cols-3">
                        {[
                            { title: 'Créer mon garage', detail: 'Enregistre ta voiture pour personnaliser ton expérience.', href: '/signup' },
                            { title: 'Trouver une pièce', detail: 'Parcours les annonces d’occasion et vérifie la référence OEM.', href: '/marketplace/parts' },
                            { title: 'Devenir vendeur', detail: 'Active ta boutique gratuitement et commence à publier.', href: '/marketplace/parts/sell' },
                        ].map((action) => (
                            <Link key={action.title} href={action.href} className="group rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition-colors hover:border-orange-500/50">
                                <span className="block text-base font-bold text-white">{action.title}</span>
                                <span className="mt-2 block text-sm leading-6 text-zinc-400">{action.detail}</span>
                                <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-orange-400">Découvrir <ArrowRight className="h-4 w-4" /></span>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── 5. BRAND PARTNERS LOGOS ── */}
            <section className="relative z-10 py-12 max-w-7xl mx-auto px-6 w-full text-center">
                <span className="text-zinc-600 text-[10px] font-mono uppercase tracking-widest block mb-8">
                    MARQUES CITÉES À TITRE D’INSPIRATION — AUCUN PARTENARIAT REVENDIQUÉ
                </span>

                <div className="flex flex-wrap justify-center items-center gap-x-12 gap-y-6">
                    {BRANDS.map(brand => (
                        <div
                            key={brand.name}
                            className="px-6 py-2.5 rounded-full bg-white/2 border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all text-xs font-black uppercase tracking-widest italic text-zinc-400 hover:text-white cursor-default"
                        >
                            {brand.name} <span className="text-zinc-600 text-[9px] font-mono ml-1">{brand.origin}</span>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── FOOTER ── */}
            <footer className="py-12 bg-zinc-950/40 border-t border-white/5 relative z-10 w-full mt-auto">
                <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="text-center md:text-left space-y-1">
                        <h3 className="text-xl font-black tracking-tighter text-white uppercase italic">VROOQ<span className="text-signal-orange">.</span></h3>
                        <p className="text-zinc-500 text-[11px]">© 2026 VROOQ Maroc · Bêta automobile.</p>
                    </div>
                    <div className="flex gap-6 text-xs font-bold text-zinc-500">
                        <Link href="/login" className="hover:text-white transition-colors">Se connecter</Link>
                        <Link href="/signup" className="hover:text-white transition-colors">S’inscrire</Link>
                        <Link href="/start" className="text-signal-orange hover:text-orange-400 transition-colors">Mon espace</Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
