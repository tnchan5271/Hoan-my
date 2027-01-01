import { getRun } from './game.js';
import { MOD_ID, SCHEMA_VERSION } from './version.js';

const FORBIDDEN_SEGMENTS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_OPERATIONS = 100;
const MAX_PATH_SEGMENTS = 20;

function clone(value) {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

function stateString(value) {
  try {
    return JSON.stringify(value ?? null);
  } catch {
    return null;
  }
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function assertNamespace(namespace) {
  if (typeof namespace !== 'string' || namespace.length === 0 || FORBIDDEN_SEGMENTS.has(namespace)) {
    throw new Error('Invalid mod data namespace');
  }
}

function assertJsonValue(value, seen = new Set()) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('Mod data contains a non-finite number');
    return;
  }
  if (typeof value !== 'object') throw new Error('Mod data values must be JSON-compatible');
  if (seen.has(value)) throw new Error('Mod data contains a cycle');
  seen.add(value);
  if (Array.isArray(value)) {
    for (const item of value) assertJsonValue(item, seen);
  } else {
    for (const item of Object.values(value)) assertJsonValue(item, seen);
  }
  seen.delete(value);
}

function normalizePath(path) {
  if (!Array.isArray(path) || path.length === 0 || path.length > MAX_PATH_SEGMENTS) {
    throw new Error('Operation path must contain 1–20 segments');
  }
  for (const segment of path) {
    if (typeof segment !== 'string' || segment.length === 0 || FORBIDDEN_SEGMENTS.has(segment)) {
      throw new Error('Invalid operation path segment');
    }
  }
  return [...path];
}

function normalizeOperations(operations) {
  if (!Array.isArray(operations) || operations.length > MAX_OPERATIONS) {
    throw new Error('Operations must be an array with at most 100 items');
  }
  return operations.map((operation) => {
    if (!isRecord(operation) || (operation.op !== 'set' && operation.op !== 'delete')) {
      throw new Error('Invalid mod data operation');
    }
    const path = normalizePath(operation.path);
    if (operation.op === 'set') {
      if (!Object.hasOwn(operation, 'value')) throw new Error('Set operation requires a value');
      assertJsonValue(operation.value);
      return { op: 'set', path, value: clone(operation.value) };
    }
    return { op: 'delete', path };
  });
}

function applyOperation(target, operation) {
  const { op, path } = operation;
  let cursor = target;
  for (const segment of path.slice(0, -1)) {
    if (op === 'set' && !Object.hasOwn(cursor, segment)) cursor[segment] = {};
    if (!Object.hasOwn(cursor, segment) || !isRecord(cursor[segment])) {
      throw new Error(`Operation path is not an object: ${path.join('.')}`);
    }
    cursor = cursor[segment];
  }
  const leaf = path[path.length - 1];
  if (op === 'set') {
    cursor[leaf] = clone(operation.value);
    return;
  }
  if (!Object.hasOwn(cursor, leaf)) throw new Error(`Operation path not found: ${path.join('.')}`);
  delete cursor[leaf];
}

export function readModData(run, namespace = MOD_ID) {
  assertNamespace(namespace);
  if (!run || !run.modData || typeof run.modData !== 'object' || Array.isArray(run.modData)) {
    return null;
  }
  const value = run.modData[namespace];
  return isRecord(value) ? clone(value) : null;
}

export function migrateModData(data, targetVersion = SCHEMA_VERSION) {
  if (data === null || data === undefined) return { schemaVersion: targetVersion };
  if (!isRecord(data)) throw new Error('Mod data must be an object');
  assertJsonValue(data);
  const version = data.schemaVersion ?? 0;
  if (version === targetVersion) return clone(data);
  if (version === 0 && targetVersion === 1) {
    return { ...clone(data), schemaVersion: 1 };
  }
  throw new Error(`Unsupported mod data schema: ${version}`);
}

export function restoreModDataBackup(backup) {
  if (backup === null || backup === undefined) return null;
  if (!isRecord(backup)) throw new Error('Mod data backup must be an object');
  assertJsonValue(backup);
  return clone(backup);
}

export function applyModDataOperations(data, operations) {
  if (!isRecord(data)) throw new Error('Mod data must be an object');
  assertJsonValue(data);
  const normalized = normalizeOperations(operations);
  const result = clone(data);
  for (const operation of normalized) applyOperation(result, operation);
  return result;
}

export function createModDataTransaction(run, namespace = MOD_ID, operations = []) {
  const beforeState = stateString(run?.modData);
  try {
    if (!run || typeof run !== 'object') throw new Error('Chưa vào kiếp chơi');
    assertNamespace(namespace);
    const before = readModData(run, namespace);
    const backup = restoreModDataBackup(before);
    const migrated = migrateModData(before);
    const draft = applyModDataOperations(migrated, operations);
    const afterState = stateString(run.modData);
    return {
      ok: true,
      read_only: true,
      namespace,
      schema_version: draft.schemaVersion,
      has_existing_data: before !== null,
      changed: stateString(before) !== stateString(draft),
      live_unchanged: beforeState !== null && beforeState === afterState,
      backup,
      draft,
    };
  } catch (error) {
    const afterState = stateString(run?.modData);
    return {
      ok: false,
      read_only: true,
      namespace,
      error: errorMessage(error),
      live_unchanged: beforeState !== null && beforeState === afterState,
    };
  }
}

export function applyModDataTransactionToDraft(modData, transaction) {
  if (!transaction?.ok) throw new Error('Mod data transaction is not ok');
  assertNamespace(transaction.namespace);
  const base = modData ?? {};
  if (!isRecord(base)) throw new Error('Draft modData must be an object');
  assertJsonValue(base);
  assertJsonValue(transaction.draft);
  const next = clone(base);
  next[transaction.namespace] = clone(transaction.draft);
  return next;
}

export function createModDataDraft(tuTien, namespace = MOD_ID) {
  const run = getRun(tuTien);
  if (!run) return { ok: false, read_only: true, error: 'Chưa vào kiếp chơi' };
  const transaction = createModDataTransaction(run, namespace);
  if (!transaction.ok) {
    return {
      ok: false,
      read_only: true,
      namespace,
      error: transaction.error,
      live_unchanged: transaction.live_unchanged,
    };
  }
  return {
    ok: true,
    read_only: true,
    namespace,
    schema_version: transaction.schema_version,
    has_existing_data: transaction.has_existing_data,
    changed: transaction.changed,
    live_unchanged: transaction.live_unchanged,
  };
}
