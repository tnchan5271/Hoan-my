/**
 * Mod: nghe_tong_hop 1.0.13
 * Gộp 3 mod cho nhân vật của người chơi:
 *  - Ultimate Crafting: chuyển Hạ, Trung, Hỏng và Hỏng nặng sang Thượng (1.0.4).
 *  - Nghề Nghiệp Tối Đại: 4 nghề lên bậc 4, kinh nghiệm 600; mở khóa toàn bộ bí phương.
 *  - Full 10 Hệ + Overreach: 10 nhóm specialty và overreach cho 4 nghề.
 * 1.0.1: mở rộng ô túi bằng oTuiThem (mặc định +300 ô).
 * 1.0.6: tùy chọn "mua trước dược liệu": chọn đan phương hoặc công thức ủ và số mẻ, mod giữ sẵn dược liệu
 * 1.0.7: phối hợp craftDistribution với Hoang Co; Ultimate Rates được ưu tiên ổn định theo mọi thứ tự nạp.
 *        trong túi (trả linh thạch theo giá gốc). Panel chỉ hiện khi đang mở cửa sổ luyện chế.
 * 1.0.12: đối chiếu data game 0.3.7 — phụ liệu "phu" dạng tiêu chí (loai/he/pham, loại gate_herb)
 *        được mua trước như nguyên liệu ủ; sửa regex nhận diện tab ủ rượu/trà; đồng bộ version.
 * 1.0.13: thêm content/bang/ 4 công thức mới (2 luyện đan: An Thần Đan, Dưỡng Cốt Đan;
 *        2 luyện khí: Hộ Thân Kiếm, Băng Sương Kiếm) kèm vật phẩm đầu ra và sách công thức,
 *        dựng theo đúng format CSV của game, chỉ số lấy từ công thức thật cùng bậc.
 */
'use strict';

const MOD_ID = 'nghe_tong_hop';
const VERSION = '1.0.13';
const PROFESSIONS = ['luyen_dan', 'che_phu', 'luyen_bao', 'tran_phap'];
const ELEMENT_GROUPS = ['am', 'bang', 'hoa', 'kim', 'loi', 'moc', 'phong', 'tho', 'thuy', 'vo_sac'];
const MAX_BAC = 4;
const MAX_EXP = 600;
const BAG_EXTRA = 300;
const BATCH_CHOICES = [1, 2, 3, 5, 10];
const STOCK_KEY = 'nghe_tong_hop.stock';
const PANEL_ID = 'nghe-tong-hop-stock';
const GROUP_LABEL = { luyen_dan: 'Luyện đan', che_phu: 'Chế phù', luyen_bao: 'Luyện bảo', tran_phap: 'Trận pháp', brew: 'Ủ rượu' };

const DEFAULT_CFG = {
  ultimate_rates: true,
  max_professions: true,
  ten_elements: true,
  unlock_recipes: true,
  bag_expand: true,
  buy_herbs: false,
};
let cfg = { ...DEFAULT_CFG };
let applying = false;

// Lựa chọn mua trước: { kind: 'craft' | 'brew', id, batches }. Lưu trong trình duyệt, lỗi thì dùng mặc định.
function loadStock() {
  try {
    const s = JSON.parse(localStorage.getItem(STOCK_KEY) || '{}');
    return {
      kind: s.kind === 'brew' ? 'brew' : 'craft',
      id: typeof s.id === 'string' ? s.id : '',
      // Cố định 1 mẻ mỗi lần luyện hoặc ủ.
      batches: 1,
      // Lựa chọn đã chọn của từng tab (luyen_dan, che_phu, luyen_bao, tran_phap, brew).
      byGroup: s.byGroup && typeof s.byGroup === 'object' ? s.byGroup : {},
    };
  } catch (e) {
    return { kind: 'craft', id: '', batches: 1, byGroup: {} };
  }
}
function saveStock(s) {
  try { localStorage.setItem(STOCK_KEY, JSON.stringify(s)); } catch (e) { /* không lưu được thì thôi */ }
}
let stock = loadStock();

// 1.0.4: khóa phẩm chất thật của game: ha, trung, thuong (bảng BatchOddsTables).
// Hạ, Trung và Hỏng đều chuyển sang Thượng; tổng xác suất giữ nguyên.
// Game tự gộp cuc vào thuong sau hook (craft_base.modDistribution), nên không có Cực riêng.
const LOW_TIER_KEYS = ['ha', 'trung', 'hong', 'hong_nang'];

function transformDistribution(value) {
  if (!value || typeof value !== 'object') return value;
  if (!cfg.ultimate_rates) return value;
  const out = { ...value };
  let moved = 0;
  for (const k of LOW_TIER_KEYS) {
    moved += Number(out[k]) || 0;
    out[k] = 0;
  }
  out.thuong = (Number(out.thuong) || 0) + moved;
  return out;
}

// ---- Mua trước dược liệu ---------------------------------------------------

// Khớp một nguyên liệu ủ rượu với vật phẩm (giống matchBrewInput của game).
function matchBrewInput(input, item) {
  if (input.item) return item.id === input.item;
  if (input.kind && item.loai !== input.kind) return false;
  if (input.herb_element) {
    const els = [input.herb_element].flat();
    if (!(item.he || []).some((h) => els.includes(h))) return false;
  }
  if (input.herb_grade) {
    const g = gradeOf(item);
    if (g < input.herb_grade[0] || g > input.herb_grade[1]) return false;
  }
  if (input.skip_tags && input.skip_tags.length && (item.tag || []).some((t) => input.skip_tags.includes(t))) return false;
  return true;
}

// Phẩm cấp của vật phẩm (game chuẩn hóa qua Pk(pham_cap)).
const gradeOf = (item) => Number(item?.pham_cap) || 0;

// 1.0.12: khớp phụ liệu "phu" dạng tiêu chí, theo đúng luật yb của game 0.3.7:
// không gate_herb, đúng loai, he giao nhau (nếu có), phẩm cấp >= pham (mặc định 1).
function matchPhuInput(c, item) {
  if (!item || item.gate_herb) return false;
  if (item.loai !== c.loai) return false;
  if (c.he && !(item.he || []).some((h) => c.he.includes(h))) return false;
  return gradeOf(item) >= (Number(c.pham) || 1);
}

const itemOf = (tt, id) => (tt.content.items && tt.content.items.get(id)) || null;
const priceOf = (tt, id) => Number(itemOf(tt, id)?.gia) || 0;
const nameOf = (tt, id) => itemOf(tt, id)?.ten || id;
const allItems = (tt) => Array.from(tt.content.items.values());
const bagHas = (bag, id) => Number(bag[id]) || 0;

function recipeName(tt, dp) {
  const r = tt.content.donPhuong?.get?.(dp);
  return r ? nameOf(tt, r.ra) : dp;
}
function brewRecipe(tt, id) {
  return tt.content.brewRecipes?.get?.(id) || null;
}
function brewName(tt, id) {
  const r = brewRecipe(tt, id);
  return r && r.output ? nameOf(tt, r.output.item) : id;
}
function brewToolIcon(tt, id) {
  const vessel = brewRecipe(tt, id)?.vessel;
  // Chảo thường dùng cho trà; bình dùng cho rượu. Cả hai vẫn thuộc nhóm brew.
  return vessel === 'pan' ? '🍵 ' : '🍶 ';
}

// Lấy phẩm cấp theo vật phẩm đầu ra; nếu thiếu dữ liệu thì dùng phẩm cấp của phương.
function recipeGrade(tt, dp) {
  const r = tt.content.donPhuong?.get?.(dp);
  const outputGrade = Number(itemOf(tt, r?.ra)?.pham_cap);
  if (Number.isFinite(outputGrade) && outputGrade > 0) return outputGrade;
  const recipeGrade = Number(itemOf(tt, dp)?.pham_cap);
  return Number.isFinite(recipeGrade) && recipeGrade > 0 ? recipeGrade : 0;
}
function brewGrade(tt, id) {
  const r = tt.content.brewRecipes?.get?.(id);
  const grade = Number(itemOf(tt, r?.output?.item)?.pham_cap);
  return Number.isFinite(grade) && grade > 0 ? grade : 0;
}
function gradeLabel(grade) {
  return grade > 0 ? `【Phẩm cấp ${grade}】 ` : '【Chưa phân cấp】 ';
}

/**
 * Kế hoạch mua trước cho lựa chọn hiện tại, đủ số mẻ đã chọn.
 * Trả { ok, loi } hoặc { ok, purchases: [[id, số lượng]], cost, fee, have, affordable }.
 */
function stockPlan(tt, nv, s) {
  const bag = nv.tuiDo || {};
  const purchases = [];
  let cost = 0;
  let fee = 0;

  if (s.kind === 'craft') {
    const r = tt.content.donPhuong?.get?.(s.id);
    if (!r) return { ok: false, loi: 'không có đan phương này' };
    if (!(nv.donPhuong || []).includes(s.id)) return { ok: false, loi: 'chưa học đan phương này' };
    // 1.0.8: tính cả chủ liệu và phụ liệu.
    // Gộp theo ID trước để nếu cùng một vật phẩm xuất hiện ở cả hai nhóm
    // thì số lượng cần mua vẫn được tính trên tổng định mức, không bị tính thiếu.
    // 1.0.12: phụ liệu dạng tiêu chí (không có id) được khớp bằng matchPhuInput,
    // mua cây rẻ nhất khớp như nguyên liệu ủ.
    const requirements = new Map();
    const criteria = [];
    for (const c of [...(r.chu || []), ...(r.phu || [])]) {
      if (!c) continue;
      const n = Math.max(0, Number(c.so) || 0) * s.batches;
      if (c.id) requirements.set(c.id, (requirements.get(c.id) || 0) + n);
      else if (c.loai) criteria.push({ c, need: n });
    }
    for (const [id, need] of requirements) {
      const missing = Math.max(0, need - bagHas(bag, id));
      if (missing) {
        purchases.push([id, missing]);
        cost += missing * priceOf(tt, id);
      }
    }
    for (const { c, need } of criteria) {
      const cands = allItems(tt)
        .filter((it) => matchPhuInput(c, it))
        .sort((a, b) => priceOf(tt, a.id) - priceOf(tt, b.id) || a.id.localeCompare(b.id));
      if (!cands.length) return { ok: false, loi: 'không có vật phẩm nào khớp phụ liệu' };
      const have = cands.reduce((sum, it) => sum + bagHas(bag, it.id), 0);
      const missing = Math.max(0, need - have);
      if (missing) {
        purchases.push([cands[0].id, missing]);
        cost += missing * priceOf(tt, cands[0].id);
      }
    }
    // Phí cơ bản của công thức, game trừ mỗi mẻ khi luyện. Chỉ dùng để kiểm tra đủ tiền trước khi mua.
    fee = (Number(r.linh_thach) || 0) * s.batches;
  } else {
    const r = tt.content.brewRecipes?.get?.(s.id);
    if (!r) return { ok: false, loi: 'không có công thức ủ này' };
    const all = allItems(tt);
    for (const inp of r.inputs || []) {
      const need = (Number(inp.count) || 0) * s.batches;
      // Game lấy cây rẻ nhất trước, nên mua đúng cây rẻ nhất phù hợp.
      const cands = all
        .filter((it) => matchBrewInput(inp, it))
        .sort((a, b) => (Number(a.gia) || 0) - (Number(b.gia) || 0) || a.id.localeCompare(b.id));
      if (!cands.length) return { ok: false, loi: 'không có vật phẩm nào khớp nguyên liệu ủ' };
      const have = cands.reduce((sum, it) => sum + bagHas(bag, it.id), 0);
      const missing = Math.max(0, need - have);
      if (missing) {
        purchases.push([cands[0].id, missing]);
        cost += missing * (Number(cands[0].gia) || 0);
      }
    }
  }

  const have = Number(nv.linhThach) || 0;
  return { ok: true, purchases, cost, fee, have, affordable: have >= cost + fee };
}

// Giữ sẵn dược liệu cho lựa chọn hiện tại. Chỉ ghi khi có gì để mua và đủ linh thạch.
// Cửa sổ luyện chế đang mở. Chỉ khi đó mod mới ghi túi, để không đổi túi lúc game khác đang đọc chỉ số.
const panelOpen = () => typeof document !== 'undefined' && !!document.querySelector('.luyen-che');

function autoStock(tt, mod) {
  if (applying || !cfg.buy_herbs || !stock.id || !panelOpen()) return;
  const store = tt.game?.store;
  if (!store || typeof store.getState !== 'function' || typeof store.setState !== 'function') return;
  const state = store.getState();
  const run = state?.run;
  const nv = run?.nhanVat;
  if (!nv) return;

  const plan = stockPlan(tt, nv, stock);
  if (!plan.ok || !plan.purchases.length || !plan.affordable) return;

  applying = true;
  try {
    const bag = { ...(nv.tuiDo || {}) };
    for (const [id, n] of plan.purchases) bag[id] = bagHas(bag, id) + n;
    store.setState({
      ...state,
      run: { ...run, nhanVat: { ...nv, tuiDo: bag, linhThach: (Number(nv.linhThach) || 0) - plan.cost } },
    });
    mod.log('mua trước dược liệu: ' + plan.purchases.map(([id, n]) => nameOf(tt, id) + ' ×' + n).join(', ')
      + ' (−' + plan.cost + ' linh thạch)');
  } catch (e) {
    mod.log('mua trước dược liệu lỗi: ' + (e && e.message));
  } finally {
    applying = false;
  }
}

// Panel trong cửa sổ luyện chế: chỉ hiện khi tùy chọn đang bật và cửa sổ đang mở.
function mountStockPanel(tt, mod) {
  const kit = tt.ui && tt.ui.kit;
  if (!kit || typeof document === 'undefined') return;

  let box = null;
  let status = null;

  const updateStatus = () => {
    if (!status) return;
    const nv = tt.game?.store?.getState?.()?.run?.nhanVat;
    if (!nv || !stock.id) { status.textContent = 'Chọn công thức để mod giữ sẵn dược liệu.'; return; }
    const plan = stockPlan(tt, nv, stock);
    if (!plan.ok) { status.textContent = plan.loi; return; }
    if (!plan.purchases.length) { status.textContent = `Đã đủ dược liệu giữ ${stock.batches} mẻ.`; return; }
    const lines = plan.purchases.map(([id, n]) => `${nameOf(tt, id)} ×${n}`).join(', ');
    status.textContent = `Còn thiếu: ${lines}. Cần ${plan.cost} linh thạch (phí mẻ ${plan.fee}), đang có ${plan.have}.`
      + (plan.affordable ? '' : ' Chưa đủ linh thạch, tạm chưa mua.');
  };

  // Tab đang mở trong cửa sổ luyện chế, suy ra từ tên công thức đang hiện trong cửa sổ.
  // Trả về 'luyen_dan' | 'che_phu' | 'luyen_bao' | 'tran_phap' | 'brew', hoặc null nếu không nhận ra.
  const visibleGroup = (win) => {
    const text = win.textContent || '';
    const score = new Map();
    const bump = (key, name) => {
      if (name && text.includes(name)) score.set(key, (score.get(key) || 0) + 1);
    };
    for (const [dp, r] of tt.content.donPhuong || []) bump(r.nghe, recipeName(tt, dp));
    for (const id of tt.content.brewRecipes?.keys?.() || []) {
      const r = brewRecipe(tt, id);
      bump('brew', brewName(tt, id));
      bump('brew', id);
      bump('brew', r?.output?.item);
    }
    // Một số màn ủ trà dùng nhãn riêng, không ghi tên output trong phần tiêu đề.
    if (/ủ\s*(rượu|trà|chè)|pha\s*trà|nấu\s*trà/i.test(text)) {
      score.set('brew', (score.get('brew') || 0) + 10);
    }
    let best = null;
    let bestN = 0;
    for (const [k, n] of score) if (n > bestN) { best = k; bestN = n; }
    return best;
  };

  let shownGroup = undefined;

  const build = (group) => {
    box.replaceChildren();
    shownGroup = group;
    const nv = tt.game?.store?.getState?.()?.run?.nhanVat;
    const crafts = nv ? (nv.donPhuong || []).filter((dp) => tt.content.donPhuong?.get?.(dp)) : [];
    const brews = Array.from(tt.content.brewRecipes?.keys?.() || []);
    const isBrewTab = group === 'brew';
    const options = [{ value: '', label: '— chọn —' }];
    if (!isBrewTab) {
      crafts
        .filter((dp) => !group || tt.content.donPhuong.get(dp).nghe === group)
        .map((dp) => ({ id: dp, grade: recipeGrade(tt, dp), name: recipeName(tt, dp) }))
        .sort((a, b) => b.grade - a.grade || a.name.localeCompare(b.name, 'vi'))
        .forEach((x) => options.push({
          value: 'craft:' + x.id,
          label: gradeLabel(x.grade) + x.name,
        }));
    }
    if (isBrewTab || !group) {
      brews
        .map((id) => ({ id, grade: brewGrade(tt, id), name: brewName(tt, id) }))
        .sort((a, b) => b.grade - a.grade || a.name.localeCompare(b.name, 'vi'))
        .forEach((x) => options.push({
          value: 'brew:' + x.id,
          label: brewToolIcon(tt, x.id) + gradeLabel(x.grade) + x.name,
        }));
    }

    const remembered = (stock.byGroup && stock.byGroup[group || '']) || '';
    const title = document.createElement('div');
    title.textContent = '🧪 Mua trước dược liệu' + (group ? ' · ' + (GROUP_LABEL[group] || group) : '');
    title.style.cssText = 'font-weight:700;margin-bottom:4px;';

    status = document.createElement('div');
    status.style.cssText = 'font-size:12px;margin-top:4px;';

    box.append(
      title,
      kit.select({
        options,
        value: remembered,
        onChange: (v) => {
          const [kind, ...rest] = String(v).split(':');
          const id = rest.join(':');
          const byGroup = { ...(stock.byGroup || {}) };
          if (id) byGroup[group || ''] = v; else delete byGroup[group || ''];
          // Đang giữ sẵn theo lựa chọn này (chỉ đổi khi người chơi chọn).
          stock = { ...stock, kind: kind === 'brew' ? 'brew' : 'craft', id, byGroup };
          saveStock(stock);
          autoStock(tt, mod);
          updateStatus();
        },
      }),
      status,
    );
    updateStatus();
  };

  const sync = () => {
    const win = cfg.buy_herbs ? document.querySelector('.luyen-che') : null;
    if (!win) {
      if (box) { box.remove(); box = null; status = null; }
      return;
    }
    const group = visibleGroup(win);
    if (!box) {
      box = document.createElement('div');
      box.id = PANEL_ID;
      box.style.cssText = 'margin:8px 0;padding:8px;border:1px solid rgba(0,0,0,.2);border-radius:6px;';
      build(group);
    } else if (group !== shownGroup && group !== null) {
      // Đổi tab: danh sách theo tab mới, hiện lựa chọn đã nhớ của tab đó.
      build(group);
    }
    if (box.parentNode !== win) win.appendChild(box);
  };

  setInterval(() => {
    try { sync(); } catch (e) { mod.log('panel mua trước lỗi: ' + (e && e.message)); }
  }, 700);
  // Cập nhật dòng trạng thái khi túi hoặc linh thạch đổi.
  return () => updateStatus();
}

// ---- Nghề và bí phương ----------------------------------------------------

/** Nghề, bí phương, specialty và overreach trên nhân vật hiện tại. Chỉ ghi khi có thay đổi. */
function applyNghe(tt, mod) {
  if (applying) return;
  const store = tt.game?.store;
  if (!store || typeof store.getState !== 'function' || typeof store.setState !== 'function') return;
  applying = true;
  try {
    const state = store.getState();
    const run = state?.run;
    const nv = run?.nhanVat;
    if (!nv || !nv.nghe) return;

    const nextNghe = { ...nv.nghe };
    let changed = false;

    for (const p of PROFESSIONS) {
      let cur = nv.nghe[p];
      if (!cur) {
        // 1.0.2: nghề chưa có trong save thì tạo mới (trước đây bị bỏ qua).
        if (!cfg.max_professions) continue;
        cur = { bac: 0, kinhNghiem: 0, insights: [] };
      }
      let next = cur;

      if (cfg.max_professions && (cur.bac !== MAX_BAC || cur.kinhNghiem !== MAX_EXP)) {
        next = { ...next, bac: MAX_BAC, kinhNghiem: MAX_EXP };
      }

      // 1.0.2: bí phương theo từng nghề (trường `nghe` của bí phương).
      if (cfg.unlock_recipes && tt.content?.donPhuong && typeof tt.content.donPhuong.entries === 'function') {
        const ids = Array.from(tt.content.donPhuong.entries())
          .filter(([, v]) => v && v.nghe === p)
          .map(([k]) => k);
        const have = Array.isArray(next.donPhuong) ? next.donPhuong : [];
        if (ids.length !== have.length || ids.some((id) => !have.includes(id))) {
          next = { ...next, donPhuong: ids };
        }
      }

      if (cfg.ten_elements) {
        const ins = Array.isArray(cur.insights) ? cur.insights.slice() : [];
        const have = new Set(
          ins.map((e) => (e && e.kind === 'specialty' ? 'specialty:' + e.group : e && e.kind)),
        );
        const before = ins.length;
        for (const g of ELEMENT_GROUPS) {
          if (!have.has('specialty:' + g)) {
            ins.push({ kind: 'specialty', group: g });
            have.add('specialty:' + g);
          }
        }
        if (!have.has('overreach')) ins.push({ kind: 'overreach' });
        if (ins.length !== before) next = { ...next, insights: ins };
      }

      if (next !== cur) {
        nextNghe[p] = next;
        changed = true;
      }
    }

    let nextDon = Array.isArray(nv.donPhuong) ? nv.donPhuong : [];
    if (cfg.unlock_recipes && tt.content?.donPhuong && typeof tt.content.donPhuong.keys === 'function') {
      const all = Array.from(tt.content.donPhuong.keys());
      if (all.length !== nextDon.length || all.some((id) => !nextDon.includes(id))) {
        nextDon = all;
        changed = true;
      }
    }

    const extraNv = {};
    if (cfg.bag_expand && (nv.oTuiThem ?? 0) < BAG_EXTRA) {
      extraNv.oTuiThem = BAG_EXTRA;
      changed = true;
    }

    if (!changed) return;
    store.setState({
      ...state,
      run: { ...run, nhanVat: { ...nv, nghe: nextNghe, donPhuong: nextDon, ...extraNv } },
    });
  } catch (e) {
    mod.log('apply nghề lỗi: ' + (e && e.message));
  } finally {
    applying = false;
  }
}

(window.tuTienMods = window.tuTienMods || []).push({
  id: MOD_ID,
  name: 'Nghề tổng hợp',
  version: VERSION,
  apiVersion: 1,
  description: 'Gộp Ultimate Crafting, Nghề tối đa và 10 hệ + Overreach cho nhân vật của người chơi.',

  boot(tt, mod) {
    cfg = { ...DEFAULT_CFG, ...(mod.options || {}) };
    // Shared runtime contract: Hoang Co reads this after all mods have booted.
    globalThis.__tutien_nghe_tong_hop_policy = { ultimate_rates: !!cfg.ultimate_rates };
    mod.log('boot nghe_tong_hop ' + VERSION + '; options =', cfg);

    // Khởi đầu Đan tu: thuộc mod Nghề tổng hợp, không phụ thuộc thể chất.
    // Chỉ áp dụng khi tạo kiếp mới; giữ nguyên nghề và vật phẩm đã có.
    try {
      mod.patch('core/kernel/run', 'createRun', (goc) => (...args) => {
        const run = goc(...args);
        const nv = run?.nhanVat;
        if (!nv) return run;
        nv.school = 'school.dan';
        nv.nghe = { ...(nv.nghe || {}) };
        if (!nv.nghe.luyen_dan) nv.nghe.luyen_dan = { bac: 0, kinhNghiem: 0, insights: [] };
        nv.tuiDo = { ...(nv.tuiDo || {}) };
        nv.tuiDo['item.hon_nguyen_dan_dinh'] = (Number(nv.tuiDo['item.hon_nguyen_dan_dinh']) || 0) + 1;
        return run;
      });
      mod.log('createRun: khởi đầu Đan tu, hồ sơ Luyện đan, Hỗn Nguyên Đan Đỉnh x1');
    } catch (e) {
      mod.log('không đăng ký được createRun initializer Đan tu: ' + (e?.message ?? e));
    }

    if (cfg.ultimate_rates) {
      mod.modify('craftDistribution', ({ value }) => transformDistribution(value));
    }
  },

  ready(tt, mod) {
    const refreshPanel = mountStockPanel(tt, mod) || (() => {});
    // Chỉ ghi túi/nghề sau khi game đã chạy ổn định, tránh xung đột với mod khác đọc chỉ số lúc khởi động
    // (ví dụ buff +1% mỗi ô vật phẩm của Hoàng Cổ).
    let live = false;
    const run = () => {
      if (!live) return;
      autoStock(tt, mod);
      applyNghe(tt, mod);
      refreshPanel();
    };
    setTimeout(() => { live = true; run(); }, 1500);
    try {
      const store = tt.game?.store;
      if (typeof store?.subscribe === 'function') store.subscribe(run);
      else setInterval(run, 1000);
    } catch (e) {
      mod.log('không đăng ký được store, dùng interval. ' + (e && e.message));
      setInterval(run, 1000);
    }
    mod.log('ready nghe_tong_hop ' + VERSION);
  },
});
