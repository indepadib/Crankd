
import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthProvider';

export interface Vehicle {
    id: string;
    make: string;
    model: string;
    year: number;
    image_url?: string;
    owner_id: string;
}

export function useGarage(userId?: string) {
    const { session, loading: authLoading, recovering } = useAuth();
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const requestSequence=useRef(0);
    const scope=userId||'guest';
    const [loadedScope,setLoadedScope]=useState<string|null>(null);

    const fetchGarage = useCallback(async () => {
        const request=++requestSequence.current;
        if (authLoading || recovering) return;
        setLoadedScope(scope);
        setVehicles([]);setError(null);
        if (userId && !session?.access_token) {
            setVehicles([]);
            setError('Ta session a expiré. Reconnecte-toi pour accéder au garage.');
            setLoading(false);
            return;
        }
        if (!userId) {
            setVehicles([]);
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const { data, error } = await supabase
                .from('vehicles')
                .select('*')
                .eq('owner_id', userId)
                .order('created_at', { ascending: false });

            if(request!==requestSequence.current)return;
            if (error) throw error;

            setVehicles((data || []) as Vehicle[]);
        } catch (err: unknown) {
            if(request!==requestSequence.current)return;
            console.error('Error fetching garage:', err);
            setError(err instanceof Error ? err.message : 'Failed to fetch garage');
        } finally {
            if(request===requestSequence.current)setLoading(false);
        }
    }, [userId, scope, authLoading, recovering, session?.access_token]);

    useEffect(() => {
        const timer=window.setTimeout(()=>void fetchGarage(),0);
        return()=>{window.clearTimeout(timer);++requestSequence.current;};
    }, [fetchGarage]);

    const addVehicle = async (vehicle: Omit<Vehicle, 'id' | 'owner_id'>) => {
        if (!userId) throw new Error('User not logged in');

        try {
            const { error } = await supabase.from('vehicles').insert({
                owner_id: userId,
                make: vehicle.make,
                model: vehicle.model,
                year: vehicle.year,
                image_url: vehicle.image_url
            });

            if (error) throw error;
            fetchGarage(); // Refresh list
        } catch (err) {
            console.error('Error adding vehicle:', err);
            throw err;
        }
    };

    const scopeReady=loadedScope===scope&&!authLoading&&!recovering;
    return { vehicles:scopeReady?vehicles:[], loading:!scopeReady||loading, error:scopeReady?error:null, refresh: fetchGarage, addVehicle };
}
