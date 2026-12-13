import type {MetadataRoute} from 'next';
import {cards,cardPath,catalogPath,origin,trimPath} from '@/lib/new-car-seo';
import {getSeoVersions} from '@/lib/new-car-seo-server';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const checked=await Promise.all(cards.map(async c=>({c,vs:await getSeoVersions(c.slug)})));
 return [{url:origin+'/'},{url:origin+'/pieces-auto'},{url:origin+'/marketplace'},{url:origin+catalogPath},...checked.flatMap(({c,vs})=>[{url:origin+cardPath(c)},...vs.flatMap(v=>{const p=trimPath(c,v.name);return p?[{url:origin+p,lastModified:v.verified_at||undefined}]:[]})])];
}
