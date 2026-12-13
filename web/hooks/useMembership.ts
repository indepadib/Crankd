'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthProvider';
import { hasActiveMembership, type Membership } from '@/lib/membership';
import { supabase } from '@/lib/supabase';

export function useMembership(): Membership {
    const { user, session, authError } = useAuth();
    const id = authError ? null : user?.id;
    const token = session?.access_token;
    const claimed = hasActiveMembership(user?.app_metadata);
    const [confirmed, setConfirmed] = useState<{ token: string; expiresAt: number } | null>(null);
    useEffect(() => {
        if (!id || !token || !claimed) return;
        let current = true;
        let expiry: ReturnType<typeof setTimeout> | undefined;
        // Verification uses Auth, not browser storage or user-editable metadata.
        void supabase.auth.getUser(token).then(({ data, error }) => {
            if (!current || error || data.user?.id !== id || !hasActiveMembership(data.user.app_metadata)) return;
            const expiresAt = Date.parse(data.user.app_metadata.vrooq_membership.expires_at);
            setConfirmed({ token, expiresAt });
            if (expiresAt - Date.now() <= 2147483647) expiry = setTimeout(() => setConfirmed(null), Math.max(0, expiresAt - Date.now()));
        }).catch(() => { /* Unverified sessions keep the free view. */ });
        return () => { current = false; clearTimeout(expiry); };
    }, [id, token, claimed]);
    if (!id || !token) return 'guest';
    return claimed && confirmed && confirmed.token === token && confirmed.expiresAt > Date.now() ? 'subscriber' : 'member';
}
