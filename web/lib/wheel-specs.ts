export const WHEEL_FIELDS=[
 {name:'wheel_diameter_in',label:'Diamètre de jante (pouces)',min:8,max:30,step:.1},
 {name:'wheel_width_in',label:'Largeur de jante (pouces)',min:3,max:18,step:.1},
 {name:'wheel_bolt_count',label:'Nombre de trous',min:3,max:10,step:1},
 {name:'wheel_pcd_mm',label:'Diamètre de fixation PCD (mm)',min:75,max:250,step:.1},
 {name:'wheel_offset_mm',label:'Déport ET (mm)',min:-100,max:150,step:.1},
 {name:'wheel_center_bore_mm',label:'Alésage central (mm)',min:40,max:160,step:.1}
] as const;
type WheelField=typeof WHEEL_FIELDS[number]['name'];
export type WheelSpecs=Record<WheelField,number>&{wheel_kind:'rim'|'complete';wheel_package:'single'|'pair'|'set4'};
export function parseWheelSpecs(read:(key:string)=>string):WheelSpecs{
 const kind=read('wheel_kind'),pack=read('wheel_package');
 if(kind!=='rim'&&kind!=='complete')throw Error('Précisez le type de roue.');
 if(pack!=='single'&&pack!=='pair'&&pack!=='set4')throw Error('Précisez la quantité comprise dans le prix.');
 const values={} as Record<WheelField,number>;
 for(const field of WHEEL_FIELDS){
  const raw=read(field.name).trim(),value=Number(raw);
  if(!raw||!Number.isFinite(value)||value<field.min||value>field.max||Math.abs(value/field.step-Math.round(value/field.step))>1e-6)throw Error('Vérifiez : '+field.label);
  values[field.name]=value;
 }
 return {...values,wheel_kind:kind,wheel_package:pack};
}
export const WHEEL_PACKAGE_LABEL={single:'1 roue / jante',pair:'2 roues / jantes',set4:'4 roues / jantes'} as const;
export function wheelSummary(s:Partial<WheelSpecs>):string|null{
 if(!s.wheel_kind||!s.wheel_package||WHEEL_FIELDS.some(f=>s[f.name]===null||s[f.name]===undefined||!Number.isFinite(Number(s[f.name]))))return null;
 return [s.wheel_diameter_in+' × '+s.wheel_width_in+'″',s.wheel_bolt_count+'×'+s.wheel_pcd_mm,'ET '+s.wheel_offset_mm,'Alésage '+s.wheel_center_bore_mm+' mm',WHEEL_PACKAGE_LABEL[s.wheel_package]].join(' · ');
}

export type WheelReference=Partial<Record<WheelField,number>>;
export function parseWheelReference(read:(key:string)=>string):WheelReference{
 const result:WheelReference={};
 for(const field of WHEEL_FIELDS){
  const raw=read(field.name).trim();if(!raw)continue;
  const value=Number(raw);
  if(!Number.isFinite(value)||value<field.min||value>field.max||Math.abs(value/field.step-Math.round(value/field.step))>1e-6)throw Error('Vérifiez : '+field.label);
  result[field.name]=value;
 }
 return result;
}
export type WheelComparison={state:'mismatch'|'review'|'same'|'unknown';reasons:string[];compared:number};
export function compareWheelReference(reference:WheelReference,product:Partial<WheelSpecs>):WheelComparison{
 const mismatches:string[]=[],review:string[]=[];let compared=0;
 for(const f of WHEEL_FIELDS){
  const a=reference[f.name],raw=product[f.name];
  if(a===undefined||a===null||raw===undefined||raw===null)continue;
  const b=Number(raw);
  if(!Number.isFinite(a)||!Number.isFinite(b)||a<f.min||a>f.max||b<f.min||b>f.max)continue;
  compared++;
  if(Math.abs(a-b)<1e-6)continue;
  if(f.name==='wheel_bolt_count'||f.name==='wheel_pcd_mm'||(f.name==='wheel_center_bore_mm'&&b<a)){
   mismatches.push(f.label+' : '+a+' → '+b);
  }else review.push(f.label+' : '+a+' → '+b);
 }
 if(mismatches.length)return {state:'mismatch',reasons:[...mismatches,...review],compared};
 if(review.length)return {state:'review',reasons:review,compared};
 if(compared!==WHEEL_FIELDS.length)return {state:'unknown',reasons:['Dimensions manquantes côté véhicule ou vendeur.'],compared};
 return {state:'same',reasons:['Dimensions de référence identiques ; charge, freins, pneus et dégagement restent à vérifier.'],compared};
}
function centimes(v:number){if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>1e12)return null;const n=Math.round(v*100);return Number.isSafeInteger(n)&&Math.abs(v-n/100)<1e-7?n:null;}
export function estimateWheelSet(product:Partial<WheelSpecs>&{price_mad:number;quantity:number},target=4){
 const units=product.wheel_package==='single'?1:product.wheel_package==='pair'?2:product.wheel_package==='set4'?4:0;
 const price=centimes(product.price_mad),stock=product.quantity;
 if(!units||!Number.isSafeInteger(target)||target<1||target>4||price===null||!Number.isSafeInteger(stock)||stock<0)return null;
 const packages=Math.ceil(target/units),total=packages*price;
 if(!Number.isSafeInteger(total))return null;
 return {packages,wheels:packages*units,total:total/100,stockSufficient:stock>=packages};
}
