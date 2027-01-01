import test from 'node:test';
import assert from 'node:assert/strict';
import { findNpc } from '../src/core/game.js';
import {
  findNpcMatches,
  readEntityIdentity,
  readPlayerIdentity,
} from '../src/core/identity.js';
import { createEntityRegistry } from '../src/core/registry.js';

test('entity identity preserves direct ids and collection keys', () => {
  const fallback = readEntityIdentity({ ten: 'A', daChet: false }, 'npc.a');
  assert.equal(fallback.id, 'npc.a');
  assert.equal(fallback.collection_key, 'npc.a');
  assert.equal(fallback.id_source, 'collection_key');

  const direct = readEntityIdentity({ id: 'a', ten: 'A' }, 'npc.a');
  assert.equal(direct.id, 'a');
  assert.equal(direct.collection_key, 'npc.a');
  assert.equal(direct.id_source, 'id');
});

test('NPC matching supports runtime keys without using display names', () => {
  const run = {
    npc: {
      'npc.a': { ten: 'A' },
      'npc.b': { id: 'b', ten: 'B' },
    },
  };
  assert.equal(findNpcMatches(run, 'npc.a').length, 1);
  assert.equal(findNpcMatches(run, 'npc.b').length, 1);
  assert.equal(findNpcMatches(run, 'b').length, 1);
  assert.equal(findNpcMatches(run, 'B').length, 0);
  assert.equal(findNpcMatches(run, 'A').length, 0);
});

test('ambiguous NPC identities do not return an arbitrary record', () => {
  const first = { id: 'shared', ten: 'First' };
  const second = { id: 'shared', ten: 'Second' };
  const run = { npc: { a: first, b: second } };
  const tuTien = { state: () => ({ run }) };
  assert.equal(findNpcMatches(run, 'shared').length, 2);
  assert.equal(findNpc(tuTien, 'shared'), null);
});

test('player identity reports unverified run candidates without values', () => {
  const identity = readPlayerIdentity({
    active: { id: 'active-id' },
    kiep: 7,
    seed: 11,
    npcNext: 42,
    nhanVat: { ten: 'Player' },
  });
  assert.equal(identity.identity_verified, false);
  assert.deepEqual(identity.identity_candidates, [
    { source: 'run.active.id', verified: false },
    { source: 'run.kiep', verified: false },
    { source: 'run.seed', verified: false },
    { source: 'run.npcNext', verified: false },
  ]);
  assert.equal(JSON.stringify(identity.identity_candidates).includes('active-id'), false);

  const direct = readPlayerIdentity({ nhanVat: { id: 'player-id' } });
  assert.equal(direct.identity_verified, true);
  assert.deepEqual(direct.identity_candidates, []);
});

test('registry reports duplicate and invalid records without mutation', () => {
  const run = { npc: { a: { id: 'shared' }, b: { id: 'shared' }, bad: null } };
  const before = JSON.stringify(run);
  const registry = createEntityRegistry(run);
  assert.equal(registry.stats().count, 1);
  assert.deepEqual(registry.stats().duplicate_ids, ['shared']);
  assert.equal(registry.stats().missing_id, 1);
  assert.equal(registry.list()[0].collection_key, 'a');
  assert.equal(JSON.stringify(run), before);
});
