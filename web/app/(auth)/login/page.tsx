'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthProvider';
import { loginDestination, pendingQuoteLogin, pendingQuoteLoginKey, marketAuthHref } from '@/lib/part-request-login';
import { Eye, EyeOff, Mail, Lock, ArrowRight, ShieldAlert } from 'lucide-react';

export default function LoginPage() {
    const router = useRouter();
    const { user, loading: authLoading } = useAuth();
    const [signupHref, setSignupHref] = useState('/signup');
    useEffect(() => {
        const timer = window.setTimeout(() => setSignupHref(marketAuthHref('/signup', window.location.search)), 0);
        return () => window.clearTimeout(timer);
    }, []);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const redirected = useRef(false);
    const envMissing = !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    const finishLogin = useCallback(() => {
        if (redirected.current) return;
        redirected.current = true;
        let pending: string | null = null;
        try {
            pending = sessionStorage.getItem(pendingQuoteLoginKey);
            sessionStorage.removeItem(pendingQuoteLoginKey);
        } catch { /* An unavailable tab store does not block login. */ }
        router.replace(loginDestination(window.location.search, pending));
    }, [router]);

    useEffect(() => {
        if (!authLoading && user) finishLogin();
    }, [authLoading, user, finishLogin]);

    useEffect(() => {
        const query = new URLSearchParams(window.location.search);
        const hash = new URLSearchParams(window.location.hash.slice(1));
        if (!query.has('error') && !hash.has('error') && !query.has('error_code') && !hash.has('error_code')) return;
        try { sessionStorage.removeItem(pendingQuoteLoginKey); } catch { /* See login fallback. */ }
        const timer = window.setTimeout(() => setError('La connexion externe n’a pas abouti. Réessaie ou utilise ton e-mail.'), 0);
        return () => window.clearTimeout(timer);
    }, []);

    const handleGoogleLogin = async () => {
        if (googleLoading || loading || envMissing) return;
        setGoogleLoading(true);
        setError(null);
        try {
            const pending = pendingQuoteLogin(window.location.search);
            if (pending) sessionStorage.setItem(pendingQuoteLoginKey, pending);
            else sessionStorage.removeItem(pendingQuoteLoginKey);
        } catch { /* The existing Google flow still works without tab storage. */ }
        try {
            const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: `${window.location.origin}/login`,
                    queryParams: { prompt: 'select_account' },
                },
            });
            if (oauthError || !data.url) throw oauthError || new Error('Redirection indisponible');
        } catch {
            try { sessionStorage.removeItem(pendingQuoteLoginKey); } catch { /* See login fallback. */ }
            setError('Impossible de lancer la connexion Google. Réessaie ou utilise ton e-mail.');
            setGoogleLoading(false);
        }
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (loading || googleLoading) return;
        if (envMissing) {
            setError('Database connection is missing. Please define NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your Netlify settings.');
            return;
        }

        setLoading(true);
        setError(null);

        try { sessionStorage.removeItem(pendingQuoteLoginKey); } catch { /* See login fallback. */ }
        try {
            const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
            if (error) {
                setError(error.message);
                setLoading(false);
            } else {
                finishLogin();
            }
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
            setLoading(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6"
        >
            <div>
                <h2 className="text-3xl font-black text-white uppercase italic tracking-tight">Connexion VROOQ</h2>
                <p className="text-zinc-500 text-sm mt-1">Retrouve ton garage, tes annonces et la communauté.</p>
            </div>

            {envMissing && (
                <div className="p-4 bg-orange-500/10 border border-orange-500/20 rounded-2xl flex gap-3 text-xs text-orange-400">
                    <ShieldAlert className="h-5 w-5 shrink-0" />
                    <div>
                        <span className="font-bold block mb-1">Configuration Needed</span>
                        This deploy is running in offline mock mode. To connect, define your Supabase credentials in Netlify&apos;s Environment Variables.
                    </div>
                </div>
            )}

            <button type="button" onClick={() => void handleGoogleLogin()} disabled={envMissing || loading || googleLoading || authLoading} className="flex w-full min-h-12 items-center justify-center gap-3 rounded-xl border border-white/20 bg-white px-4 py-3 text-sm font-semibold text-zinc-900 transition-colors hover:bg-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-50">
                <span aria-hidden="true" className="text-lg font-bold text-blue-600">G</span>
                {googleLoading ? 'Connexion à Google…' : 'Continuer avec Google'}
            </button>
            <div className="flex items-center gap-3 text-xs text-zinc-400"><span className="h-px flex-1 bg-white/10"/>ou avec ton e-mail<span className="h-px flex-1 bg-white/10"/></div>
            {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs font-semibold text-red-300">{error}</p>}
            <form onSubmit={handleLogin} className="space-y-4">
                {/* Email */}
                <div className="space-y-1.5">
                    <label htmlFor="login-email" className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Email</label>
                    <div className="relative group">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 group-focus-within:text-signal-orange transition-colors" />
                        <input
                            id="login-email"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            required
                            placeholder="driver@vrooq.com"
                            className="w-full pl-11 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none focus:border-signal-orange/40 focus:bg-white/10 transition-all font-semibold"
                        />
                    </div>
                </div>

                {/* Mot de passe */}
                <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                        <label htmlFor="login-password" className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Mot de passe</label>
                        <Link href="/forgot-password" className="text-[10px] font-bold text-signal-orange hover:text-orange-400 transition-colors">Mot de passe oublié ?</Link>
                    </div>
                    <div className="relative group">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 group-focus-within:text-signal-orange transition-colors" />
                        <input
                            id="login-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            required
                            placeholder="••••••••"
                            className="w-full pl-11 pr-12 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none focus:border-signal-orange/40 focus:bg-white/10 transition-all font-semibold"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition-colors"
                        >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={loading || googleLoading || envMissing}
                    className="w-full py-3 bg-signal-orange text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 hover:bg-signal-orange-dim transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_4px_20px_rgba(249,115,22,0.15)]"
                >
                    {loading ? (
                        <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                        <>Se connecter <ArrowRight className="h-4 w-4" /></>
                    )}
                </button>
            </form>

            <div className="h-px bg-white/5 my-6" />

            <p className="text-zinc-500 text-xs text-center font-semibold">
                Pas encore de compte ?{' '}
                <Link href={signupHref} className="text-signal-orange hover:text-orange-400 transition-colors">
                    Créer un compte
                </Link>
            </p>
        </motion.div>
    );
}
