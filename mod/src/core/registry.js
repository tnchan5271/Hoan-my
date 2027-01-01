import { normalizeConfig } from './config.js';
import { collectionEntries, readEntityIdentity } from './identity.js';
import { readLifeState } from './life-state.js';

export { collectionEntries } from './identity.js';

export function createEntityRegistry(run, overrides = {}) {
  const config = normalizeConfig(overrides);
  const collection = run && typeof run === 'object' ? run.npc : null;
  const { type, entries } = collectionEntries(collection);
  const selected = entries.slice(0, config.inspectLimit);
  const identities = new Map();
  const duplicateIds = new Set();
  let missingId = 0;

  for (const [key, npc] of selected) {
    if (!npc || typeof npc !== 'object') {
      missingId += 1;
      continue;
    }
    const identity = readEntityIdentity(npc, type === 'object' ? key : null);
    if (identity.id === null) {
      missingId += 1;
      continue;
    }
    if (identities.has(identity.id)) {
      duplicateIds.add(identity.id);
      continue;
    }
    identities.set(identity.id, Object.freeze({
      id: identity.id,
      name: identity.name,
      id_source: identity.id_source,
      collection_key: identity.collection_key,
      life: readLifeState(npc),
    }));
  }

  return {
    get(id) {
      if (id === undefined || id === null) return null;
      return identities.get(String(id)) ?? null;
    },
    list() {
      return Array.from(identities.values());
    },
    stats() {
      return {
        collection: 'npc',
        type,
        total: entries.length,
        scanned: selected.length,
        count: identities.size,
        missing_id: missingId,
        duplicate_ids: Array.from(duplicateIds).slice(0, 20),
        truncated: entries.length > selected.length,
      };
    },
  };
}
