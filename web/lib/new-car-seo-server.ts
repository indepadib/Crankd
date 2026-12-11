import 'server-only';
import {cache} from 'react';
import {createClient} from '@supabase/supabase-js';
import type {Version} from './new-car-catalog';
import {findCard,safeSource} from './new-car-seo';

export const getSeoVersions=cache(async (slug:string):Promise<Version[]>=>{
 const card=findCard(slug);if(!card)return [];
 const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/,'').replace(/\/rest\/v1$/,'');
 if(!key||!url||key.startsWith('sb_secret_'))throw new Error('Configuration catalogue publique manquante');
 if(!key.startsWith('sb_publishable_')){
  let role:string|undefined;
  try{role=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString('utf8')).role}catch{throw new Error('Clé catalogue publique invalide')}
  if(role!=='anon')throw new Error('Clé anonyme attendue');
 }
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const b=await db.from('new_car_brands').select('id').eq('name',card.brand).maybeSingle();if(b.error)throw b.error;if(!b.data)return [];
 const m=await db.from('new_car_models').select('id').eq('brand_id',b.data.id).eq('name',card.dbName).eq('market','MA').eq('active',true).maybeSingle();if(m.error)throw m.error;if(!m.data)return [];
 const v=await db.from('new_car_versions').select('id,model_id,name,model_year,engine,gearbox,fuel,power_hp,price_mad,price_type,availability,source_url,verified_at').eq('model_id',m.data.id).in('name',card.versions.map(x=>x.name)).not('source_url','is',null).not('verified_at','is',null).order('name',{ascending:true});if(v.error)throw v.error;
 const trusted=(v.data||[]).filter(x=>safeSource(x.source_url)&&x.verified_at) as Version[];
 return trusted.filter(x=>trusted.filter(z=>z.name===x.name).length===1);
});
