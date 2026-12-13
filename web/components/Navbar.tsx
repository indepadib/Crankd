'use client';

import Link from "next/link";
import React from 'react';
import { useAuth } from '@/context/AuthProvider';

export const Navbar = () => {
    return (
        <nav aria-label="Navigation principale" className="fixed top-0 left-0 right-0 z-50 border-b border-white/5" style={{ background: 'rgba(9,9,11,0.8)', backdropFilter: 'blur(20px)' }}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
                <Link href="/" className="flex items-center gap-2 group">
                    <span className="text-2xl font-black tracking-tighter text-white group-hover:text-signal-orange transition-colors">
                        VROOQ
                    </span>
                    <span className="hidden min-[360px]:inline text-[10px] font-bold text-signal-orange bg-signal-orange/10 border border-signal-orange/20 px-2 py-0.5 rounded-full uppercase tracking-widest">
                        Beta
                    </span>
                </Link>

                <div className="flex items-center gap-2.5 sm:gap-6">
                    <Link href="/feed" prefetch={false} className="inline-flex min-h-11 items-center whitespace-nowrap text-xs font-bold text-zinc-200 hover:text-white sm:text-sm">Le fil</Link>
                    <Link
                        href="/marketplace/parts/sell"
                        className="text-sm font-bold text-text-dim hover:text-white transition-colors hidden md:block"
                    >
                        Espace vendeur
                    </Link>
                    <AuthButton />
                </div>
            </div>
        </nav>
    );
};

function AuthButton() {
    const { user } = useAuth();

    if (user) {
        return (
            <Link
                href="/start"
                className="bg-signal-orange text-[#190e07] px-3 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-bold hover:bg-signal-orange-dim transition-colors"
            >
                Mon espace →
            </Link>
        );
    }

    return (
        <div className="flex items-center gap-2 sm:gap-3">
            <Link
                href="/login"
                className="text-white text-xs sm:text-sm font-bold hover:text-text-dim transition-colors"
            >
                Connexion
            </Link>
            <Link
                href="/signup"
                className="bg-signal-orange text-[#190e07] px-3 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-bold hover:bg-signal-orange-dim transition-colors"
            >
                S’inscrire
            </Link>
        </div>
    );
}
