import { getRun } from './game.js';
import { readModData } from './persistence.js';

export const BASE_MOD_ID = 'thien_dao_tong_toc';
export const BASE_MOD_REFERENCE_VERSION = '0.10.46';

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function stateString(value) {
  try {
    return JSON.stringify(value ?? null);
  } catch {
    return null;
  }
}

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

function keyCount(value) {
  return isRecord(value) ? Object.keys(value).length : 0;
}

export function inspectBaseMod(
  tuTien,
  baseGlobal = globalThis.window?.__TD_TT_CORE_DEF ?? null,
) {
  const run = getRun(tuTien);
  if (!run) return { ok: false, read_only: true, error: 'Chưa vào kiếp chơi' };
  const before = stateString(run.modData);
  try {
    const data = readModData(run, BASE_MOD_ID);
    const vctct = isRecord(data?.vctct) ? data.vctct : null;
    const after = stateString(run.modData);
    const globalPresent = isRecord(baseGlobal);
    return {
      ok: true,
      read_only: true,
      base_mod: {
        id: BASE_MOD_ID,
        namespace_present: data !== null,
        top_level_key_count: keyCount(data),
        vctct_present: vctct !== null,
        done_count: keyCount(vctct?.done),
        notif_count: keyCount(vctct?.notifs),
      },
      global_def: {
        present: globalPresent,
        id: globalPresent ? baseGlobal.id ?? null : null,
        version: globalPresent ? baseGlobal.version ?? null : null,
        api_version: globalPresent ? baseGlobal.apiVersion ?? null : null,
        reference_version: BASE_MOD_REFERENCE_VERSION,
        version_match: globalPresent && baseGlobal.version === BASE_MOD_REFERENCE_VERSION,
      },
      live_unchanged: before !== null && before === after,
    };
  } catch (error) {
    const after = stateString(run.modData);
    return {
      ok: false,
      read_only: true,
      error: errorMessage(error),
      live_unchanged: before !== null && before === after,
    };
  }
}
