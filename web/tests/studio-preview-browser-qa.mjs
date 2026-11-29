import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const require=createRequire(join(process.env.PLAYWRIGHT_HOME,'package.json'));
const {chromium}=require('playwright');
const base=process.env.STUDIO_QA_URL;
if(!/^https:\/\/[0-9a-f]{24}--crankd\.netlify\.app$/.test(base??''))throw Error('Immutable preview URL required');
const dir=process.env.STUDIO_QA_OUTPUT??'studio-qa';
await mkdir(dir,{recursive:true});
const digest=b=>createHash('sha256').update(b).digest('hex');
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const results=[];
try{
 for(const device of [{name:'desktop',viewport:{width:1440,height:960}},{name:'mobile',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}]){
  const context=await browser.newContext({...device,acceptDownloads:true});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(45000);
  try{
   const m=await context.request.get(base+'/studio-pilot/manifest.json');
   assert.ok(m.ok(),'Asset manifest must be served');const manifest=await m.json();
   assert.equal(manifest.available,true);assert.equal(manifest.sha256,'1a072ff0aee180b1c13d60c0ae47c93e7c151240c532b60101449a651531b3e1');
   const asset=await context.request.get(base+'/studio-pilot/bmw-m4.web.glb');
   assert.ok(asset.ok(),'Native model must be served');const bytes=await asset.body();assert.equal(bytes.length,3886832);assert.equal(digest(bytes),manifest.sha256);
   await page.goto(base+'/garage/studio',{waitUntil:'domcontentloaded'});
   await page.getByRole('heading',{name:'Ma voiture',exact:true}).waitFor();
   const load=page.getByRole('button',{name:'Charger la BMW M4',exact:true});
   await load.waitFor();await load.click();
   const viewer=page.locator('canvas[aria-label="Vue 3D interactive du modèle de référence"]');
   const paint=page.getByRole('button',{name:'Carrosserie',exact:true});
   await paint.waitFor();await viewer.waitFor();
   assert.ok(await viewer.evaluate(c=>c.width>0&&c.height>0),'Canvas dimensions');
   const original=await viewer.screenshot({path:join(dir,device.name+'-original.png')});
   assert.ok(original.length>10000,'Rendered screenshot should contain visual detail');
   await page.getByRole('button',{name:'Carrosserie · Rouge candy',exact:true}).click();
   const red=await viewer.screenshot({path:join(dir,device.name+'-red.png')});
   assert.notEqual(digest(original),digest(red),'Material change must alter rendered pixels');
   await page.getByRole('button',{name:'Jantes',exact:true}).click();
   await page.getByRole('button',{name:'Jantes · Graphite',exact:true}).click();
   await page.getByRole('button',{name:'Étriers',exact:true}).click();
   await page.getByRole('button',{name:'Étriers · Bleu nuit',exact:true}).click();
   const customized=await viewer.screenshot({path:join(dir,device.name+'-custom.png')});
   await page.getByRole('button',{name:'Voir l’apparence d’origine',exact:true}).click();
   const restored=await viewer.screenshot({path:join(dir,device.name+'-before.png')});
   assert.notEqual(digest(customized),digest(restored),'Before/after must change render');
   await page.getByRole('button',{name:'Voir ma personnalisation',exact:true}).click();
   await page.getByRole('button',{name:'Isoler les composants',exact:true}).click();
   assert.equal(await page.getByRole('button',{name:'Exporter l’aperçu',exact:true}).isDisabled(),true);
   await page.getByRole('button',{name:'Voir toute la voiture',exact:true}).click();
   const exported=page.waitForEvent('download');
   await page.getByRole('button',{name:'Exporter l’aperçu',exact:true}).click();
   const download=await exported;assert.match(download.suggestedFilename(),/^vrooq-bmw-m4-.*\.png$/);
   await download.saveAs(join(dir,device.name+'-export.png'));
   const png=await readFile(join(dir,device.name+'-export.png'));assert.equal(png.subarray(1,4).toString(),'PNG');assert.ok(png.length>10000);
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+2);
   assert.equal(overflow,false,'Page must not have horizontal overflow');
   await page.screenshot({path:join(dir,device.name+'-studio.png'),fullPage:true});
   await page.getByRole('link',{name:'Capturer ma voiture',exact:true}).click();
   await page.getByRole('heading',{name:'Capture ta vraie voiture.',exact:true}).waitFor();
   assert.equal(await page.getByRole('button',{name:'Exporter les photos et le manifeste',exact:true}).isDisabled(),true);
   await page.screenshot({path:join(dir,device.name+'-capture.png'),fullPage:true});
   assert.deepEqual(errors,[],'Uncaught browser errors');
   results.push({device:device.name,status:'pass'});
  }catch(e){results.push({device:device.name,status:'fail',error:String(e.message),pageErrors:errors});await page.screenshot({path:join(dir,device.name+'-failure.png'),fullPage:true}).catch(()=>{});}
  finally{await context.close();}
 }
}finally{await browser.close();}
console.log(JSON.stringify(results,null,2));
assert.ok(results.every(r=>r.status==='pass'),'Studio browser smoke failed');
