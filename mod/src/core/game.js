import { findNpcMatches } from './identity.js';

export { readIdentity } from './identity.js';

export function getRun(tuTien) {
  try {
    return tuTien.state().run || null;
  } catch {
    return null;
  }
}

export function getCharacter(tuTien) {
  const run = getRun(tuTien);
  return run && run.nhanVat ? run.nhanVat : null;
}

export function getInventory(character) {
  if (!character || !character.tuiDo || typeof character.tuiDo !== 'object') return {};
  return character.tuiDo;
}

export function findNpc(tuTien, npcId) {
  const run = getRun(tuTien);
  const matches = findNpcMatches(run, npcId, { includeLegacy: true });
  return matches.length === 1 ? matches[0].npc : null;
}

export function log(mod, message) {
  try {
    if (mod && typeof mod.log === 'function') {
      mod.log(`[Thiên Đạo] ${message}`);
    }
  } catch {
    return;
  }
}

export function toast(mod, text) {
  try {
    if (mod && mod.ui && typeof mod.ui.toast === 'function') {
      mod.ui.toast(text);
    }
  } catch {
    return;
  }
}
