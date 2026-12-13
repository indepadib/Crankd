import test from 'node:test';
import assert from 'node:assert/strict';
import { loginDestination, pendingQuoteLogin, quoteLoginHref } from '../lib/part-request-login.ts';

test('email login returns only to the existing quote page, with a known category', () => {
  assert.equal(quoteLoginHref('carrosserie'),'/login?intent=parts-quote&category=carrosserie');
  assert.equal(loginDestination('?intent=parts-quote&category=carrosserie',null),'/marketplace/parts/request?category=carrosserie');
  assert.equal(loginDestination('?intent=parts-quote&category=unknown',null),'/marketplace/parts/request');
  assert.equal(loginDestination('?intent=parts-quote&category=moteur&category=roues',null),'/marketplace/parts/request');
});

test('Google return uses only a fresh typed context, even when callback has no intent', () => {
  const pending=pendingQuoteLogin('?intent=parts-quote&category=roues',1000);
  assert.equal(loginDestination('?code=callback',pending,1200),'/marketplace/parts/request?category=roues');
  assert.equal(loginDestination('',pending,601001),'/feed');
  assert.equal(loginDestination('',pending,999),'/feed');
  assert.equal(loginDestination('','{not JSON',1200),'/feed');
});

test('arbitrary destination, vehicle id and duplicate intents cannot affect the redirect', () => {
  assert.equal(loginDestination('?next=https://example.test&returnTo=%2F%2Fexample.test',null),'/feed');
  assert.equal(loginDestination('?intent=parts-quote&next=https://example.test&vehicle=unknown',null),'/marketplace/parts/request');
  assert.equal(loginDestination('?intent=parts-quote&intent=other',null),'/feed');
  assert.equal(loginDestination('',JSON.stringify({path:'https://example.test',startedAt:1}),2),'/feed');
});
