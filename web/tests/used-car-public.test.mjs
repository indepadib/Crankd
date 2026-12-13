import assert from 'node:assert/strict';
import test from 'node:test';
import { publicUsedCar, usedCarMileage, usedCarPath, usedCarPhoto, usedCarPrice } from '../lib/used-car.ts';

const root='https://public-example.supabase.co';
const id='12345678-1234-4334-8334-123456789abc';
const photo=root+'/storage/v1/object/public/vrooq-post-media/'+id+'/vehicle-listing-'+id+'.jpg';
const row={id,make:'Hyundai',model:'Genesis Coupe',price:'10000',currency:'USD',mileage:175000,mileage_unit:'mi',year:2010,location:'Casablanca'};

test('uses the original price and mileage units without inventing values', () => {
  const car=publicUsedCar(row,root);
  assert.equal(usedCarPath(car.id),'/voitures-occasion/'+id);
  assert.match(usedCarPrice(car),/10[\s\u00a0\u202f]?000 USD$/);
  assert.match(usedCarMileage(car),/175[\s\u00a0\u202f]?000 mi$/);
  assert.equal(usedCarPrice(publicUsedCar({...row,currency:null},root)),'Prix non renseigné');
  assert.equal(usedCarMileage(publicUsedCar({...row,mileage_unit:null},root)),'Kilométrage non renseigné');
});

test('shows only first-party vehicle-upload photos and strips nonpublic fields', () => {
  assert.equal(usedCarPhoto(photo,root),photo);
  assert.equal(usedCarPhoto('https://images.example.com/stock.jpg',root),null);
  assert.equal(usedCarPhoto(photo.replace(root,root+'.example.net'),root),null);
  assert.equal(usedCarPhoto(photo.replace('/vehicle-listing-','/'),root),null);
  const car=publicUsedCar({...row,images:[photo,'data:image/png;base64,XX'],seller_id:id,vin:'hidden',description:'private'},root);
  assert.deepEqual(car.images,[photo]);
  for(const field of ['seller_id','vin','description']) assert.equal(field in car,false);
  assert.equal(publicUsedCar({...row,location:'14 avenue test'},root).location,null);
});

test('rejects a non-UUID route identifier', () => {
  assert.equal(usedCarPath('../../feed'),null);
  assert.equal(publicUsedCar({...row,id:'demo'},root),null);
});
