import 'server-only';
import { cache } from 'react';
import { createClient } from '@supabase/supabase-js';
import { publicUsedCar, usedCarPath, type UsedCar } from './used-car';
const columns = 'id,make,model,year,price,currency,mileage,mileage_unit,location,images';

function publicCatalogueClient() {
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
  if (!base || !key || key.startsWith('sb_secret_')) throw new Error('Configuration catalogue publique manquante');
  if (!key.startsWith('sb_publishable_')) {
    let role;
    try { role = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString('utf8')).role; } catch { /* Refuse other keys. */ }
    if (role !== 'anon') throw new Error('Clé anonyme attendue');
  }
  const origin = new URL(base).origin;
  return { db:createClient(base,key,{ auth:{ persistSession:false, autoRefreshToken:false, detectSessionInUrl:false } }), origin };
}

export const getUsedCars = cache(async (): Promise<UsedCar[]> => {
  const { db, origin } = publicCatalogueClient();
  const { data,error } = await db.from('listings').select(columns).eq('status','active').order('created_at',{ ascending:false }).limit(100);
  if (error) throw error;
  return (data ?? []).flatMap(row => {
    const car = publicUsedCar(row,origin);
    return car ? [car] : [];
  });
});

export const getUsedCar = cache(async (id: string): Promise<UsedCar | null> => {
  if (!usedCarPath(id)) return null;
  const { db, origin } = publicCatalogueClient();
  const { data,error } = await db.from('listings').select(columns).eq('status','active').eq('id',id).maybeSingle();
  if (error) throw error;
  return data ? publicUsedCar(data,origin) : null;
});
