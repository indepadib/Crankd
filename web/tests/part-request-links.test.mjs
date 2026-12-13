import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePartCategory, partRequestPath, PART_CATEGORIES } from '../lib/parts.ts';

test('the quote link keeps every recognized marketplace category', () => {
  for (const { value } of PART_CATEGORIES) {
    assert.equal(normalizePartCategory(value),value);
    assert.equal(partRequestPath(value),'/marketplace/parts/request?category='+value);
  }
});

test('unknown or missing categories never become form selections', () => {
  assert.equal(normalizePartCategory(null),'');
  assert.equal(normalizePartCategory('Carrosserie'),'');
  assert.equal(partRequestPath('nonexistent'),'/marketplace/parts/request');
  assert.equal(partRequestPath(null),'/marketplace/parts/request');
});

test('preserves and encodes the vehicle reference without overriding the category', () => {
  assert.equal(partRequestPath(null,'garage-id'),'/marketplace/parts/request?vehicle=garage-id');
  assert.equal(partRequestPath('carrosserie','garage-id&category=roues'),'/marketplace/parts/request?category=carrosserie&vehicle=garage-id%26category%3Droues');
});
