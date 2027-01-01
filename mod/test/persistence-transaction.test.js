import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyModDataTransactionToDraft,
  createModDataTransaction,
  restoreModDataBackup,
} from '../src/core/persistence.js';

test('draft transaction applies operations atomically and preserves other namespaces', () => {
  const run = {
    modData: {
      thien_dao: { schemaVersion: 0, nested: { count: 1, old: true } },
      other_mod: { schemaVersion: 7, value: 'unchanged' },
    },
  };
  const before = JSON.stringify(run);
  const transaction = createModDataTransaction(run, 'thien_dao', [
    { op: 'set', path: ['nested', 'count'], value: 2 },
    { op: 'set', path: ['new', 'enabled'], value: true },
    { op: 'delete', path: ['nested', 'old'] },
  ]);
  assert.equal(transaction.ok, true);
  assert.equal(transaction.schema_version, 1);
  assert.equal(transaction.draft.nested.count, 2);
  assert.equal(transaction.draft.new.enabled, true);
  assert.equal(Object.hasOwn(transaction.draft.nested, 'old'), false);
  assert.equal(transaction.live_unchanged, true);
  assert.equal(JSON.stringify(run), before);

  const next = applyModDataTransactionToDraft(run.modData, transaction);
  assert.equal(next.thien_dao.nested.count, 2);
  assert.deepEqual(next.other_mod, run.modData.other_mod);
  assert.equal(run.modData.thien_dao.nested.count, 1);
  assert.notEqual(next, run.modData);
  assert.notEqual(next.thien_dao, transaction.draft);

  const restored = restoreModDataBackup(transaction.backup);
  restored.nested.count = 99;
  assert.equal(transaction.backup.nested.count, 1);
});

test('invalid operations fail without mutating live modData', () => {
  const operations = [
    [{ op: 'set', path: ['__proto__', 'polluted'], value: true }],
    [{ op: 'delete', path: ['missing'] }],
    [{ op: 'set', path: ['nested', 'count', 'deeper'], value: 1 }],
  ];
  for (const ops of operations) {
    const run = { modData: { thien_dao: { nested: { count: 1 } } } };
    const before = JSON.stringify(run);
    const transaction = createModDataTransaction(run, 'thien_dao', ops);
    assert.equal(transaction.ok, false);
    assert.equal(transaction.live_unchanged, true);
    assert.equal(JSON.stringify(run), before);
    assert.equal({}.polluted, undefined);
  }
});

test('non-JSON values and cycles are rejected', () => {
  const undefinedRun = { modData: { thien_dao: {} } };
  const undefinedResult = createModDataTransaction(undefinedRun, 'thien_dao', [
    { op: 'set', path: ['bad'], value: undefined },
  ]);
  assert.equal(undefinedResult.ok, false);

  const cyclic = {};
  cyclic.self = cyclic;
  const cyclicRun = { modData: { thien_dao: cyclic } };
  const cyclicResult = createModDataTransaction(cyclicRun, 'thien_dao', []);
  assert.equal(cyclicResult.ok, false);
});

test('failed transactions cannot be applied to a draft', () => {
  const base = { other_mod: { value: 1 } };
  assert.throws(
    () => applyModDataTransactionToDraft(base, { ok: false }),
    /transaction is not ok/,
  );
  assert.deepEqual(base, { other_mod: { value: 1 } });
});
