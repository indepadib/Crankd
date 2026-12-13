import type { Card } from './new-car-seo';
import { verifiedCarBatch } from './new-car-verified-batch';

type PhotoNote={file:string;author:string;width:number;height:number;source:string;license:string;licenseUrl:string;angle:string;changes?:string};

const basePhotoNotes = {
 'renault-clio': {
    file:'/voitures/clio-my25.jpg', author:'M 93', width:960, height:546,
    source:'https://commons.wikimedia.org/wiki/File:Renault_Clio_(V,_Facelift)_%E2%80%93_f_02092025.jpg',
    license:'CC BY-SA 3.0 DE', licenseUrl:'https://creativecommons.org/licenses/by-sa/3.0/de/',
    angle:'100 ch · CVT · Essence',
 },
 'renault-nouvelle-clio': {
    file:'/voitures/clio-my26.jpg', author:'Alexander-93', width:960, height:642,
    source:'https://commons.wikimedia.org/wiki/File:Renault_Clio_VI_IAA_2025_DSC_2380.jpg',
    license:'CC BY-SA 4.0', licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',
    angle:'115 ch · EDC · Essence',
 },
 'byd-seal-u-dm-i': {
    file:'/voitures/byd-seal-u-dmi.jpg', author:'Aethonatic', width:960, height:641,
    source:'https://commons.wikimedia.org/wiki/File:BYD_Seal_U_DM-i_-_7_June_2026.jpg',
    license:'CC0 1.0', licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/',
    angle:'Hybride rechargeable · Traction ou intégrale',
 },
};

export const photoNotes = { ...basePhotoNotes, ...Object.fromEntries(verifiedCarBatch.map(car=>[car.slug,{...car.photo,angle:[car.powerHp+' ch',car.gearbox,car.fuel].join(' · ')}])) } as Record<Card['slug'],PhotoNote>;

const currency = new Intl.NumberFormat('fr-MA',{maximumFractionDigits:0});
export const carMoney = (value:number) => currency.format(value)+' DH';
export function modelPriceContext(slug:Card['slug']) {
    return slug==='byd-seal-u-dm-i' ? 'Hors frais d’immatriculation' : 'Frais et disponibilité à confirmer';
}
