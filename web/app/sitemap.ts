import type {MetadataRoute} from 'next';
import {cards,cardPath,catalogPath,origin,trimPath} from '@/lib/new-car-seo';
import {marketNewsPath,marketNewsCheckedAt} from '@/lib/new-car-market-news';
import {getSeoVersions} from '@/lib/new-car-seo-server';
import {brandMediaComplete,brandPath,groupShowroom,showroom} from '@/lib/new-car-showroom';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const checked=await Promise.all(cards.map(async c=>({c,vs:await getSeoVersions(c.slug)})));
 const brandUrls=[...groupShowroom(showroom(Object.fromEntries(checked.map(({c,vs})=>[c.slug,vs])))).keys()]
   .filter(brandMediaComplete)
   .map(brand=>({url:origin+brandPath(brand)}));
 return [...brandUrls,{url:origin+'/'},{url:origin+'/pieces-auto'},{url:origin+'/marketplace'},{url:origin+catalogPath},{url:origin+marketNewsPath,lastModified:marketNewsCheckedAt},...checked.flatMap(({c,vs})=>[{url:origin+cardPath(c)},...vs.flatMap(v=>{const p=trimPath(c,v.name);return p?[{url:origin+p,lastModified:v.verified_at||undefined}]:[]})])];
}
