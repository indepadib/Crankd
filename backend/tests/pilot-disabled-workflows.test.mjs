import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

for (const [name, code] of [
  ['create-payment-intent', 'PAYMENT_UNAVAILABLE'],
  ['transfer-ownership', 'TRANSFER_UNAVAILABLE'],
]) {
  const path = new URL('../functions/' + name + '/index.ts', import.meta.url);
  let handler;
  vm.runInNewContext(readFileSync(path, 'utf8'), {
    Deno: { serve: (registered) => { handler = registered; } },
    Response,
  });
  assert.equal(typeof handler, 'function');

  test(name + ': disabled pilot cannot report success', async () => {
    let bodyRead = false;
    const reply = handler({
      method: 'POST',
      json() { bodyRead = true; throw Error('disabled handler must not read a body'); },
    });
    assert.equal(reply.status, 503);
    assert.equal(reply.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await reply.json(), { success: false, code });
    assert.equal(bodyRead, false);
  });

  test(name + ': preflight and unsupported methods are distinct', async () => {
    const preflight = handler({ method: 'OPTIONS' });
    assert.equal(preflight.status, 204);
    assert.equal(await preflight.text(), '');
    const other = handler({ method: 'GET' });
    assert.equal(other.status, 405);
    assert.equal(other.headers.get('allow'), 'POST, OPTIONS');
    assert.deepEqual(await other.json(), { success: false, code: 'METHOD_NOT_ALLOWED' });
  });
}
