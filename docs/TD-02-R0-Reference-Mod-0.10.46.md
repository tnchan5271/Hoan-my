# TD-02 — Reference mod 0.10.46 và file VKT

> **Nguồn:** `Thien-Dao-0.10.46-Tu-Tri.zip` và `van-kiep-tu-tien-kiep1-2026-12-25.vkt` do người chơi upload vào nhánh `main` của hoanmy. Phân tích chỉ ghi nhận metadata, API path và định dạng; không commit save thô hoặc giá trị credential.

## Reference mod `thien_dao_tong_toc`

- `mod.yaml`: `id: thien_dao_tong_toc`, `version: 0.10.46`, `api_version: 1`, `game_version: 0.3.7a`.
- `main.js` chứa các API path như `run.npc[...]`, `run.nhanVat.tuiDo`, `run.modData.thien_dao_tong_toc.vctct`, `run.factionRel`, `run.factionLive`, `run.factionSeats`, `run.family.members`, `run.tongMon`, `run.active.id`, `run.active.waiting` và `be_quan`.
- Source cho thấy NPC được truy cập theo object map/ID và có các field như `song`, `daChet`, `tamTinh`, `danhPhan`; ý nghĩa từng field vẫn cần runtime xác nhận.
- Namespace `thien_dao_tong_toc` khớp một key trong `run.modData` của runtime F12 0.3.7d.
- Mod cũ có các lệnh ghi qua `store.setState` và `saveNow`. **Không copy cơ chế ghi này** vì chưa có full save, transaction, migration và backup evidence.
- Reference target `0.3.7a`, trong khi runtime hiện tại là `0.3.7d`; các path phải được guard theo sự tồn tại của collection thay vì giả định luôn có.

## File VKT

- File là ASCII một dòng với header `VKTT1.`.
- Payload Base64 giải mã được thành 248.902 byte nhưng là dữ liệu binary/obfuscated, không phải JSON đọc được.
- Không tìm thấy các khóa readable như `nhanVat`, `modData`, `tongMon` hoặc `family`.
- File chưa đủ để làm full-save evidence; cần bản save đã xuất ra định dạng đọc được hoặc runtime probe.

## Ảnh hưởng tới triển khai

- Giữ `run.npc` là canonical object map và hỗ trợ cả collection key lẫn direct ID khi tra cứu.
- Không dùng display name làm identity; lookup không duy nhất phải trả `null` thay vì chọn bản ghi đầu tiên.
- Registry báo duplicate ID và bản ghi không hợp lệ; player identity thiếu ID trực tiếp được báo candidate chưa xác minh.
- Base mod adapter đọc namespace `thien_dao_tong_toc`, metadata global và count; không gọi `boot`/`ready`, helper khởi tạo hoặc action ghi của base mod.
- Draft transaction validate JSON/schema, backup/restore và áp dụng operation trên bản `modData` đã clone; chỉ chạm namespace `thien_dao`, không sửa namespace của mod khác.
- Subscription chỉ sync thời gian khi callback xảy ra; không quét NPC và bị vô hiệu sau destroy.
- Life flags chỉ là trạng thái chưa xác minh; không suy ra tử vong từ việc NPC bị thiếu.
- Phạm vi hiện tại vẫn là read-only/draft; R0 chưa được nâng lên A.
