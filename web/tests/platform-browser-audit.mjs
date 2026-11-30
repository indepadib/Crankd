import {createRequire} from 'node:module';
import {join} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(join(process.env.PLAYWRIGHT_HOME,'package.json'))('playwright');
const base=process.env.VROOQ_QA_URL;
if(!/^https:\/\/[0-9a-f]{24}--crankd\.netlify\.app$/.test(base??''))throw Error('Immutable deploy required');
await mkdir('platform-qa',{recursive:true});
const routes=['/','/login','/signup','/feed','/start','/garage','/garage/add','/garage/studio','/marketplace','/marketplace/parts','/marketplace/parts/new','/marketplace/parts/request','/voitures-neuves','/registry','/communities','/convoys','/profile','/settings','/create','/tv'];
const browser=await chromium.launch({headless:true,args:['--disable-dev-shm-usage']});
const results=[];
let edgeDenied=false;
try{
 for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
  const context=await browser.newContext({viewport});
  for(const route of routes){
   if(edgeDenied){results.push({route,width:viewport.width,status:'not-tested',error:'Stopped after upstream access denial'});continue;}
   await new Promise(resolve=>setTimeout(resolve,4000));
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const result={route,width:viewport.width,status:'pass'};
   try{
    const res=await page.goto(base+route,{waitUntil:'domcontentloaded',timeout:15000});
    if(res&&[403,429].includes(res.status())){edgeDenied=true;result.edge={status:res.status(),requestId:res.headers()['x-nf-request-id']??null,retryAfter:res.headers()['retry-after']??null};}
    assert.ok(res&&res.status()<400,'HTTP '+res?.status());
    await page.locator('body').waitFor({timeout:8000});
    // Let hydration finish; bounded wait for read-only anonymous smoke.
    await page.waitForTimeout(1200);
    const state=await page.evaluate(()=>({text:document.body.innerText.trim(),overflow:document.documentElement.scrollWidth>innerWidth+2}));
    assert.ok(state.text.length>25,'Blank/empty route');
    assert.ok(!/Application error: a client-side exception|Internal Server Error|404\s+This page could not be found/i.test(state.text),'Error screen');
    assert.equal(state.overflow,false,'Horizontal overflow');
    assert.deepEqual(errors,[],'Browser errors');
    result.finalPath=new URL(page.url()).pathname;
    if(result.finalPath!==route)result.status='redirect-review';
    if(['/','/feed','/garage','/marketplace','/marketplace/parts','/profile'].includes(route))await page.screenshot({path:'platform-qa/'+viewport.width+'-'+(route.slice(1).replaceAll('/','-')||'home')+'.png',fullPage:false});
   }catch(e){result.status='fail';result.error=String(e.message).slice(0,500);await page.screenshot({path:'platform-qa/'+viewport.width+'-'+(route.slice(1).replaceAll('/','-')||'home')+'-failure.png'}).catch(()=>{});}
   results.push(result);await page.close();
  }
  await context.close();
 }
}finally{await browser.close();}
await writeFile('platform-qa/results.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));assert.ok(results.every(r=>r.status==='pass'),'Failed, redirected or untested routes remain');
