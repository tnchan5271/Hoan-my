import test from 'node:test';
import assert from 'node:assert/strict';
import { createEntityLifecycle } from '../src/core/entity-lifecycle.js';
import { readLifeState } from '../src/core/life-state.js';
import { createEntityRegistry } from '../src/core/registry.js';

test('life flags are explicit but remain unverified', () => {
  assert.equal(readLifeState({ daChet: true }).status, 'death_flagged');
  assert.equal(readLifeState({ chet: true }).status, 'death_flagged');
  assert.equal(readLifeState({ song: false }).status, 'inactive_flagged');
  assert.equal(readLifeState({ song: true }).status, 'alive_flagged');
  assert.equal(readLifeState({}).status, 'unknown');
  assert.equal(readLifeState({ daChet: true }).verified, false);
});

test('registry carries life flags without changing NPC identity', () => {
  const registry = createEntityRegistry({
    npc: {
      a: { song: true },
      b: { daChet: true },
      c: { song: false },
    },
  });
  const states = Object.fromEntries(
    registry.list().map((identity) => [identity.collection_key, identity.life.status]),
  );
  assert.deepEqual(states, {
    a: 'alive_flagged',
    b: 'death_flagged',
    c: 'inactive_flagged',
  });
});

test('lifecycle records flag changes but never infers death from removal', () => {
  const lifecycle = createEntityLifecycle();
  const run = { nhanVat: { id: 'player' }, npc: { a: { song: true } } };
  lifecycle.sync(run);
  run.npc.a.daChet = true;
  const flagged = lifecycle.sync(run);
  assert.equal(flagged.life_flag_changes, 1);
  const change = flagged.events.find((event) => event.type === 'npc_life_flag_changed');
  assert.equal(change.from, 'alive_flagged');
  assert.equal(change.to, 'death_flagged');

  delete run.npc.a;
  const removed = lifecycle.sync(run);
  assert.equal(removed.removed, 1);
  assert.ok(removed.events.some((event) => event.type === 'npc_removed'));
  assert.equal(removed.events.some((event) => event.type === 'npc_died'), false);
  assert.equal(
    removed.events.some((event) => event.type === 'npc_life_flag_changed' && event.to === 'death_flagged'),
    false,
  );
});
