export type BudgetListing={id:string;title:string;category:string;price_mad:number;quantity:number;wheel_package?:'single'|'pair'|'set4'|null};
export type CurrentOffer=BudgetListing&{status:string};
export type BudgetLine={listing:BudgetListing;packages:number};
const whole=(v:number)=>Number.isSafeInteger(v)&&v>=0;
function centimes(v:number){if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>1e12)return null;const n=Math.round(v*100);return Number.isSafeInteger(n)&&Math.abs(v-n/100)<1e-7?n:null;}

export function wheelPackageSize(value:BudgetListing['wheel_package']){return value==='single'?1:value==='pair'?2:value==='set4'?4:null;}
export function budgetLine(line:BudgetLine,offer?:CurrentOffer|null){
 const {listing,packages}=line;
 const current=offer===undefined?listing:offer;
 if(!current||('status' in current&&current.status!=='active'))return {state:'unavailable' as const,total:null,wheels:null,priceChanged:false};
 if(current.id!==listing.id||current.category!==listing.category||(current.wheel_package??null)!==(listing.wheel_package??null))return {state:'changed' as const,total:null,wheels:null,priceChanged:false};
 const price=current.price_mad,stock=current.quantity,c=centimes(price),totalCents=c===null?null:c*packages;
 if(c===null||!whole(stock)||!whole(packages)||packages<1||packages>100||totalCents===null||!whole(totalCents))return {state:'invalid' as const,total:null,wheels:null,priceChanged:false};
 const size=wheelPackageSize(current.wheel_package);
 return {state:stock>=packages?'available' as const:'insufficient' as const,total:totalCents/100,wheels:size?size*packages:null,priceChanged:price!==listing.price_mad};
}
export function projectBudget(lines:readonly BudgetLine[],offers?:ReadonlyMap<string,CurrentOffer>){
 const results=lines.map(line=>budgetLine(line,offers?offers.get(line.listing.id)??null:undefined));
 const total=results.every(r=>r.total!==null)?results.reduce((n,r)=>n+Math.round((r.total??0)*100),0):null;
 return {results,total:total!==null&&whole(total)?total/100:null,allAvailable:results.length>0&&results.every(r=>r.state==='available')};
}
