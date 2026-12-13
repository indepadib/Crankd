import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogueKey, directorySource, editionPrice, editionPriceLabel, eligiblePhoto, newCarDirectoryHref, nextEditionSelection, readNewCarDirectory } from '../lib/new-car-directory.ts';

test('defaults to a focused showroom and round-trips a shareable filtered directory',()=>{
  assert.equal(readNewCarDirectory('', '').enabled,false);
  const target=new URL(newCarDirectoryHref({brand:'Renault',segment:'Citadine',query:'Clio E-Tech',onlyPriced:true,sort:'price'}),'https://vrooq.com');
  assert.deepEqual(readNewCarDirectory(target.search,target.hash),{enabled:true,editions:{},exactModel:'',brand:'Renault',segment:'Citadine',query:'Clio E-Tech',onlyPriced:true,sort:'price'});
  assert.equal(catalogueKey('  ÉLECTRIQUE '),'electrique');
  assert.equal(readNewCarDirectory('?tri=fictif').sort,'brand');
});

test('does not display an undocumented amount or unlicensed external photo as a featured offer',()=>{
  assert.equal(editionPrice('207500'),207500);
  assert.equal(editionPrice(0),null);
  assert.equal(directorySource('https://www.renault.ma/','2026-12-13'),'https://www.renault.ma/');
  assert.equal(directorySource('https://www.renault.ma/',null),null);
  assert.equal(directorySource('javascript:void(0)','2026-12-13'),null);
  const photo={file:'/voitures/clio.jpg',author:'Photographe',license:'CC BY 4.0',source:'https://commons.wikimedia.org/wiki/File:Clio.jpg',licenseUrl:'https://creativecommons.org/licenses/by/4.0/'};
  assert.equal(eligiblePhoto(photo),true);
  assert.equal(eligiblePhoto({...photo,file:'https://example.test/clio.jpg'}),false);
  assert.equal(eligiblePhoto({...photo,license:''}),false);
});

test('compares at most three editions and distinguishes the tariff perimeter',()=>{
  assert.deepEqual(nextEditionSelection(['a','b'],'c'),['a','b','c']);
  assert.deepEqual(nextEditionSelection(['a','b','c'],'d'),['a','b','c']);
  assert.deepEqual(nextEditionSelection(['a','b','c'],'b'),['a','c']);
  assert.notEqual(editionPriceLabel('showroom'),editionPriceLabel('turnkey'));
});

test('edition share links round-trip bounds and reject forged slider values',()=>{
 const target=new URL(newCarDirectoryHref({editions:{fuel:'Hybride rechargeable',gearbox:'Automatique',budget:'250000',year:'2026',power:'150'}}),'https://vrooq.com');
 assert.deepEqual(readNewCarDirectory(target.search).editions,{fuel:'Hybride rechargeable',gearbox:'Automatique',budget:'250000',year:'2026',power:'150'});
 assert.deepEqual(readNewCarDirectory('?budget=-2&millesime=bad&puissance=Infinity').editions,{});
});
