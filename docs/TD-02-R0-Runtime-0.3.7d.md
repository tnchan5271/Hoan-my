# TD-02 — Runtime F12 0.3.7d

> **Nguồn:** báo cáo Console do người chơi cung cấp từ game đang chạy. Báo cáo chỉ chứa khóa, kiểu dữ liệu và số lượng; không chứa full save hoặc giá trị tài sản/nhân vật.

## Snapshot đã xác nhận

- `gameVersion`: **0.3.7d**.
- `tuTien.state`: **function**.
- `tuTien.game`: **object**.
- `tuTien.game.modAction`: **function**.
- `window.tuTienMods`: **0** tại thời điểm lấy báo cáo; chưa thử đăng ký mod thật.
- `run.npc`: **object**, **42** phần tử; các khóa mẫu có tiền tố `npc.`.
- `run.nhanVat` có các khóa `tuiDo`, `linhThach`, `canhGioi`, `tuVi`, `tuoi`; báo cáo không liệt kê `id`, `nhanVatId` hoặc `npcId` trực tiếp.
- `run` có `nam`, `namBatDau`, `factionTickYear`.
- `run.modData` có các namespace `hoang_co_thanh_the` và `thien_dao_tong_toc`.
- `run` không có khóa top-level `tongMon` hoặc `family` trong snapshot; có các khóa `factionSeats`, `factionLive`, `factionRel`, `factionOverlay`, `birth`, `truyenTong`, `modHistory` và `npcNext`.
- Tại snapshot, `hasSeclusion: false` và `hasEnding: false`; đây chỉ là trạng thái thời điểm lấy báo cáo, không chứng minh cơ chế bế quan/tử vong không tồn tại.

## Ảnh hưởng tới R0

- Xác nhận runtime **0.3.7d** và sự tồn tại của `state`/`modAction`; chưa xác nhận `mod.addAction` hoặc một action đã commit/save.
- Xác nhận `run.npc` là object map; chưa xác nhận ID ổn định sau reload, chuyển khu vực hoặc migration.
- Thiếu `id` trực tiếp trên `nhanVat` không được suy ra là không có người chơi hoặc không có identity. Cần probe các candidate ở cấp `run` như `kiep`, `seed`, `npcNext` mà không dùng display name.
- Không được giả định `run.tongMon.storage` hoặc `run.family.members` là path chuẩn của bản 0.3.7d; cần inspect các faction/birth/truyenTong structures.
- Sự tồn tại của `modData` xác nhận không gian lưu mở rộng, nhưng chưa xác nhận save/load, migration hoặc backup recovery.

## Bằng chứng cần tiếp theo

1. Full save đã loại thông tin nhạy cảm khớp build **0.3.7d** và một kiếp đang hoạt động.
2. Runtime probe cho identity người chơi/NPC và cấu trúc faction, birth, truyenTong.
3. Log `mod.addAction`/`game.modAction` kèm action → commit/save.
4. Log bế quan/time-skip và performance baseline.
5. Save/load, migration, backup recovery và kiểm tra xung đột với mod khác.
