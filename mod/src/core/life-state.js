function result(status, fields) {
  return Object.freeze({
    status,
    verified: false,
    fields: Object.freeze([...fields]),
  });
}

export function readLifeState(npc) {
  if (!npc || typeof npc !== 'object') return result('unknown', []);
  const deathFields = ['daChet', 'chet'].filter((field) => npc[field] === true);
  if (deathFields.length > 0) return result('death_flagged', deathFields);
  if (npc.song === false) return result('inactive_flagged', ['song']);
  if (npc.song === true) return result('alive_flagged', ['song']);
  return result('unknown', []);
}
