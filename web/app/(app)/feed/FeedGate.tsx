'use client';

import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';
import { useAuth } from '@/context/AuthProvider';

const MemberFeed = dynamic(() => import('@/components/Feed').then(module => module.Feed), {
    ssr: false,
    loading: () => <p role="status" className="py-8 text-zinc-300">Chargement du fil des membres…</p>,
});
export function FeedGate({ children }: { children: ReactNode }) {
    const { user, session, loading, recovering, authError } = useAuth();
    return user && session?.access_token && !loading && !recovering && !authError ? <MemberFeed /> : children;
}
