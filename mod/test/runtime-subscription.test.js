import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/core/core.js';
import { createRuntimeSubscription } from '../src/core/runtime-subscription.js';

test('runtime subscription reports unsupported API without throwing', () => {
  const subscription = createRuntimeSubscription({}, () => {});
  const result = subscription.start();
  assert.equal(result.ok, false);
  assert.equal(result.supported, false);
  assert.equal(subscription.status().active, false);
  assert.equal(subscription.stop().ok, true);
});

test('runtime subscription guards callbacks after cleanup', () => {
  let listener = null;
  let unsubscribeCount = 0;
  let callbackCount = 0;
  const tuTien = {
    subscribe(callback) {
      listener = callback;
      return () => { unsubscribeCount += 1; };
    },
  };
  const subscription = createRuntimeSubscription(tuTien, () => { callbackCount += 1; });
  assert.equal(subscription.start().cleanup_safe, true);
  listener();
  listener();
  assert.equal(callbackCount, 2);
  assert.equal(subscription.stop().ok, true);
  listener();
  assert.equal(callbackCount, 2);
  assert.equal(unsubscribeCount, 1);
  assert.equal(subscription.status().active, false);
});

test('core events sync time without scanning NPC collection', () => {
  const run = { nam: 10 };
  Object.defineProperty(run, 'npc', {
    get() {
      throw new Error('NPC scan must not run on time event');
    },
  });
  let listener = null;
  const tuTien = {
    state: () => ({ run }),
    subscribe(callback) {
      listener = callback;
      return () => {};
    },
  };
  const core = createCore(tuTien);
  listener();
  assert.equal(core.report().clock.initialized, true);
  assert.equal(core.report().performance['core.time_sync'].count, 1);
  assert.equal(core.report().events.active, true);
  core.destroy();
  listener();
  assert.equal(core.report().performance['core.time_sync'].count, 1);
});
