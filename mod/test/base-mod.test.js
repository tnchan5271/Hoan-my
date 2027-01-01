import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectBaseMod } from '../src/core/base-mod.js';
import { registerFoundationActions } from '../src/core/actions.js';

function makeTuTien(run) {
  return { state: () => ({ run }) };
}

test('base mod inspection reads metadata and counts without executing base mod', () => {
  const run = {
    modData: {
      thien_dao_tong_toc: {
        vctct: { done: { c1: true }, notifs: { n1: true } },
        other: { value: 1 },
      },
      thien_dao: { schemaVersion: 1 },
    },
  };
  const before = JSON.stringify(run);
  let bootCalls = 0;
  let readyCalls = 0;
  const baseGlobal = {
    id: 'thien_dao_tong_toc',
    version: '0.10.46',
    apiVersion: 1,
    boot: () => { bootCalls += 1; },
    ready: () => { readyCalls += 1; },
  };
  const report = inspectBaseMod(makeTuTien(run), baseGlobal);
  assert.equal(report.ok, true);
  assert.equal(report.read_only, true);
  assert.equal(report.base_mod.namespace_present, true);
  assert.equal(report.base_mod.top_level_key_count, 2);
  assert.equal(report.base_mod.done_count, 1);
  assert.equal(report.base_mod.notif_count, 1);
  assert.equal(report.global_def.present, true);
  assert.equal(report.global_def.version_match, true);
  assert.equal(report.live_unchanged, true);
  assert.equal(bootCalls, 0);
  assert.equal(readyCalls, 0);
  assert.equal(JSON.stringify(run), before);
  assert.equal(Object.hasOwn(report, 'data'), false);
});

test('base mod inspection handles missing namespace and global definition', () => {
  const report = inspectBaseMod(makeTuTien({ modData: {} }), null);
  assert.equal(report.ok, true);
  assert.equal(report.base_mod.namespace_present, false);
  assert.equal(report.base_mod.top_level_key_count, 0);
  assert.equal(report.global_def.present, false);
  assert.equal(report.global_def.version_match, false);
  assert.equal(report.live_unchanged, true);
});

test('base mod action is registered as read-only', () => {
  const run = { modData: { thien_dao_tong_toc: { vctct: { done: {}, notifs: {} } } } };
  const mod = {
    actions: {},
    log() {},
    addAction(name, handler) {
      this.actions[name] = handler;
    },
  };
  registerFoundationActions(makeTuTien(run), mod);
  assert.equal(typeof mod.actions['thien_dao:base-mod'], 'function');
  const report = mod.actions['thien_dao:base-mod']();
  assert.equal(report.ok, true);
  assert.equal(report.read_only, true);
  assert.equal(report.base_mod.namespace_present, true);
});
