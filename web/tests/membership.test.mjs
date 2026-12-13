import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasActiveMembership } from '../lib/membership.ts';

test('French VROOQ account views only accept active non-expired administrator claims', () => {
  const now = Date.parse('2026-12-13T00:00:00Z');
  const state = (status, expires_at) => ({ vrooq_membership: { status, expires_at } });
  assert.equal(hasActiveMembership(undefined, now), false);
  assert.equal(hasActiveMembership(state('active', '2026-12-13T00:00:00Z'), now), false);
  assert.equal(hasActiveMembership(state('active', 'invalid'), now), false);
  assert.equal(hasActiveMembership(state('cancelled', '2027-01-13T00:00:00Z'), now), false);
  assert.equal(hasActiveMembership(state('active', '2027-01-13T00:00:00Z'), now), true);
});
