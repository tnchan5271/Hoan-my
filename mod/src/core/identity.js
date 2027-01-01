export function collectionEntries(collection) {
  if (Array.isArray(collection)) {
    return { type: 'array', entries: collection.map((npc) => [null, npc]) };
  }
  if (collection && typeof collection === 'object') {
    return { type: 'object', entries: Object.entries(collection) };
  }
  return { type: typeof collection, entries: [] };
}

export function readIdentity(npc, fallbackId = null) {
  if (!npc || typeof npc !== 'object') {
    return {
      id: fallbackId == null ? null : String(fallbackId),
      name: null,
      id_source: fallbackId == null ? null : 'collection_key',
    };
  }
  const candidates = [
    ['id', npc.id],
    ['nhanVatId', npc.nhanVatId],
    ['npcId', npc.npcId],
  ];
  for (const [source, value] of candidates) {
    if (value !== undefined && value !== null && value !== '') {
      return {
        id: String(value),
        name: npc.ten ?? npc.name ?? null,
        id_source: source,
      };
    }
  }
  return {
    id: fallbackId == null ? null : String(fallbackId),
    name: npc.ten ?? npc.name ?? null,
    id_source: fallbackId == null ? null : 'collection_key',
  };
}

export function readEntityIdentity(npc, fallbackId = null) {
  return {
    ...readIdentity(npc, fallbackId),
    collection_key: fallbackId == null ? null : String(fallbackId),
  };
}

export function readPlayerIdentity(run) {
  const character = run && typeof run === 'object' ? run.nhanVat : null;
  const identity = readIdentity(character);
  if (identity.id !== null) {
    return { ...identity, identity_verified: true, identity_candidates: [] };
  }
  const identityCandidates = [];
  if (run && typeof run === 'object') {
    if (run.active && typeof run.active === 'object' && Object.hasOwn(run.active, 'id')) {
      identityCandidates.push({ source: 'run.active.id', verified: false });
    }
    for (const key of ['kiep', 'seed', 'npcNext']) {
      if (Object.hasOwn(run, key)) {
        identityCandidates.push({ source: `run.${key}`, verified: false });
      }
    }
  }
  return { ...identity, identity_verified: false, identity_candidates: identityCandidates };
}

export function findNpcMatches(run, npcId, { includeLegacy = false } = {}) {
  if (!run || typeof run !== 'object' || npcId === undefined || npcId === null) return [];
  const soughtId = String(npcId);
  const collectionKeys = includeLegacy ? ['npc', 'npcList', 'nhanVatKhac'] : ['npc'];
  const matches = [];
  for (const collectionKey of collectionKeys) {
    const { type, entries } = collectionEntries(run[collectionKey]);
    for (const [key, npc] of entries) {
      if (!npc || typeof npc !== 'object') continue;
      const identity = readEntityIdentity(npc, type === 'object' ? key : null);
      const matchesId = identity.id === soughtId;
      const matchesCollectionKey = identity.collection_key !== null
        && identity.collection_key === soughtId;
      if (matchesId || matchesCollectionKey) {
        matches.push({ npc, identity, collection: collectionKey });
      }
    }
  }
  return matches;
}
