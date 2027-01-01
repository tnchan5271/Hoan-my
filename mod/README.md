# Thiên Đạo — Mod API v1 L1 Core

## Phát hiện từ nguồn công khai

- Game **Vạn Kiếp Tu Tiên / Myriad Fates: Path to Immortality** có **Mod API v1**.
- Mod mẫu `thaiho110/vktt-trainer-mod` dùng `mod.yaml`, `main.js` ES module, `mod.addAction`, `mod.log`, `mod.ui.toast`, `tuTien.state().run.nhanVat` và `env.run.nhanVat` trong action.
- Bundle nghiên cứu `TD_GAME_API_RESEARCH.zip` là bản **0.3.7a**, API **1**; bảng dữ liệu `tu-tien-bang-0.3.7d.zip` là bản **0.3.7d**. Runtime F12 đã xác nhận game đang chạy **0.3.7d**; đây vẫn là bằng chứng schema, chưa phải full save.
- Manifest hiện nhắm `game_version: 0.3.7d`. Cần kiểm tra build và save tương ứng trước khi cài mod thật.

Nguồn tham khảo:
- [vktt-trainer-mod](https://github.com/thaiho110/vktt-trainer-mod)
- [Nghich-Thien-Cai-Menh](https://github.com/manhvile/Nghich-Thien-Cai-Menh)
- [Trang game](https://van-kiep-tu-tien.vuhaiquan2k1.workers.dev/)

Đã đối chiếu thêm bằng chứng R0 trong [R0 findings](../docs/TD-02-R0-Findings.md): có candidate `run.npc`, `run.family.members`, `run.modData`, NPC `parents/generation` và character snapshot. Đây chỉ là bằng chứng source; full save thật, quyền ghi, migration, time skip và runtime compatibility vẫn chưa được xác minh.

Tham khảo thêm [reference mod 0.10.46 và giới hạn file VKT](../docs/TD-02-R0-Reference-Mod-0.10.46.md).

## Cấu trúc mod

```text
mod.yaml                      Khai báo id, api_version, game_version và script
main.js                       Đăng ký mod vào window.tuTienMods với boot/ready
src/core/runtime.js           Composition root và lifecycle của mod
src/core/runtime-subscription.js Guarded subscribe cho time-only events
src/core/core.js              L1 core composition và read-only sync/report
src/core/lifecycle.js         Boot/ready/destroy idempotent và cleanup
src/core/module-registry.js   Module dependencies, start/stop và retry
src/core/config.js            Cấu hình read-only và giới hạn inspection
src/core/registry.js          Entity registry chỉ đọc canonical run.npc
src/core/entity-lifecycle.js  Đồng bộ NPC/player reference và thay đổi
src/core/clock.js             Nhận biết thời gian và chặn backwards/duplicate
src/core/processing-guard.js  Bounded duplicate-processing guard
src/core/consistency.js       Kiểm tra identity, inventory và modData
src/core/diagnostics.js       Bounded error/info log
src/core/performance.js       Bounded timing metrics cho explicit operations
src/core/persistence.js       Draft transaction: validate, migrate, backup/restore và apply trên clone
src/core/inspect.js           Inspection cũ và native inspection read-only
src/core/base-mod.js          Base mod metadata/namespace inspector read-only
src/core/actions.js           Actions inspect, draft, base-mod, core-sync và core-report
src/core/identity.js          Identity, collection key, player candidates và NPC matching
src/core/life-state.js        Explicit nhưng unverified NPC life flags
src/core/game.js              Adapter đọc run, nhân vật, kho, NPC, log và toast
src/core/spike.js             Technical spike cũ và action thien_dao:spike
test/                         Test Node dùng mock game, không cần dependency
```

## Phạm vi hiện tại

- `boot`/`ready` được bảo vệ khỏi đăng ký lặp; `destroy` chạy cleanup theo thứ tự ngược và idempotent.
- Module registry hỗ trợ dependency order, phát hiện cycle/missing dependency và retry khi boot thất bại.
- `thien_dao:inspect` đọc `run.nhanVat`, `run.npc`, inventory và candidate time fields; registry giới hạn mặc định tối đa 500 entry và báo `truncated` khi bị cắt.
- `run.npc` là canonical collection cho registry mới. `npcList` và `nhanVatKhac` chỉ được giữ trong inspection cũ như diagnostic, không được coi là API đã xác nhận.
- Native inspection báo `runtime_shape` cho `tongMon`, `family`, faction/birth/truyenTong fields và các namespace `modData`; không giả định path của bản cũ.
- Thiếu `id` trực tiếp trên `nhanVat` được báo là warning chưa xác minh, kèm candidate ở cấp `run`; không suy ra identity từ display name.
- NPC matching hỗ trợ direct ID và collection key của object map; nếu nhiều record trùng identity, lookup trả `null` thay vì chọn record đầu tiên.
- Registry báo `duplicate_ids` và bản ghi invalid; entity lifecycle không suy ra removal/death khi inspection bị cắt hoặc thiếu collection.
- Clock đọc `run.nam` và candidate time fields; duplicate sample và backwards year bị chặn cho tới khi core được reset ở biên save/load.
- Consistency checker báo identity, inventory và modData schema vấn đề; error log và performance meter đều có giới hạn bộ nhớ.
- `thien_dao:core-sync` và `thien_dao:core-report` chỉ tạo báo cáo read-only, không quét NPC mỗi khung hình.
- `thien_dao:base-mod` đọc namespace `thien_dao_tong_toc`, metadata `window.__TD_TT_CORE_DEF` và count; không gọi `boot`/`ready`, helper khởi tạo hoặc action ghi của base mod. Reference base mod target `0.3.7a`, runtime hiện tại `0.3.7d` nên mọi path đều được guard.
- Module `events` dùng `subscribe` nếu game cung cấp; callback chỉ sync thời gian, không quét NPC và bị vô hiệu sau destroy. API không có subscribe hoặc unsubscribe được báo rõ.
- Life flags `daChet`/`chet`/`song` được ghi nhận như trạng thái chưa xác minh; NPC bị thiếu không được suy ra là đã chết.
- `thien_dao:draft` đọc `run.modData.thien_dao`, validate JSON/schema, tạo backup trên clone và báo `live_unchanged`; action chỉ trả report, không expose dữ liệu save.
- Transaction API hỗ trợ set/delete theo path an toàn, giới hạn 100 operation, chặn prototype pollution/cycle/giá trị không JSON-safe và áp dụng lên bản `modData` đã clone; không ghi live state hoặc save.
- `thien_dao:spike` được giữ để tương thích regression cũ; nó chỉ clone inventory và không ghi save thật.
- Chưa có bằng chứng ID ổn định qua reload, NPC ngoài phạm vi người chơi, migration save thật, time skip hoặc tương thích với mod khác.

## Chạy kiểm tra

Yêu cầu Node.js 22 trở lên:

```bash
cd mod
npm test
npm run check
```

Test dùng mock game; chưa thay thế kiểm chứng trên game/save thật.

## Đóng gói

Chỉ đóng gói `mod.yaml`, `main.js`, `src/` vào ZIP để cài qua **Cấu hình → Mods** của game. Không đóng gói `test/`, `node_modules/` hoặc `dist/`. Cần sao lưu save trước khi thử mod thật.
