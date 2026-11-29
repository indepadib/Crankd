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
