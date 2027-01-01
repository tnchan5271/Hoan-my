# TD-02 — R0: Báo cáo đối chiếu API game

## Nguồn đã kiểm tra

- `origin/main` tại commit `75442d7` có `TD_GAME_API_RESEARCH.zip`.
- Gói chứa `README.md`, `FINDINGS.md`, `runtime/evidence.json`, bundle JavaScript đã build, dữ liệu runtime và các đoạn mã trích theo AST.
- `open_url` vào `https://van-kiep-tu-tien.vuhaiquan2k1.workers.dev/` hiện chỉ trả trang **Loading… / Choose your language**. Mình chưa tự chạy Chromium hoặc kiểm tra một kiếp đang hoạt động.

## Bằng chứng có trong gói

Gói ghi nhận:

- Game version **0.3.7a**, Mod API **1**.
- Browser global `window.tuTien.game` với các hàm `readCtx`, `modAction`, `act`, `actSteps`, `actAdmin`, `actMeridian`.
- Các hàm kho/tài sản: `putInStorage`, `takeFromStorage`, `storeInSect`, `takeFromSect`, `adminDeposit`, `adminWithdraw`, `adminSetTribute`, `adminGiftVassal`.
- Điểm mở rộng loader: `mod.addAction(name, handler)` và `game.modAction(modId, name, args)`.
- Dữ liệu runtime ghi nhận **2.431 vật phẩm**, `phase: ready`, `errors: []`.

Các probe fixture trong `runtime/evidence.json`:

| Probe | Kết quả ghi nhận |
|---|---|
| `itemTransfer` | Túi/kho từ 5/0 → 3/2 → 4/1 sau deposit/withdraw |
| `memberStorage` | `atHome: true`, `away: true` |
| `seatAndTreasury` | `canonical: true`, ngân khố 50 → 52 |
| `readCtxClone` | `defaultReadOnly: true`, `liveReadOnly: false`; fixture 50, draft 99 |

Các đường dữ liệu được `FINDINGS.md` mô tả:

- Kho cá nhân tại sơn môn: `run.tongMon.storage`.
- Ngân khố: `run.admin[key].treasury`; linh thạch cá nhân: `run.nhanVat.linhThach`.
- Kho trụ sở: `admin[key].seatCave.kho` hoặc `run.noiChon[slot].dongPhu.kho` khi có động phủ thật.
- Module thế lực/gia tộc có các hàm như `sectInfo`, `factionMembers`, `setSeat`, `seatOwnerAt`, `seatStore`, `createOuterDisciple`, `killVirtualMember`.

## Giới hạn bắt buộc

- `runtime/evidence.json` ghi **hasRun: false** và **mods: []**: chưa có kiếp đang chạy và chưa thử mod thật.
- Chưa có sanitized full save, kiểm tra commit/save sau action, migration hoặc khôi phục backup.
- Chưa có bằng chứng về đơn vị thời gian game, bế quan/time-skip, baseline hiệu năng và xung đột với mod khác.
- Bundle là **JavaScript client đã build**, không phải source Java server. Source server và TypeScript trước build không nằm trong phạm vi quan sát của client.
- Đây là bằng chứng về browser global/mod dispatcher, **không phải tài liệu HTTP REST API công khai**.
- Trạng thái của gói là bằng chứng nghiên cứu do bạn cung cấp; cần runtime inspection độc lập để chốt build đang chạy.

## Bổ sung dữ liệu 0.3.7d và repo Mod

### `tu-tien-bang-0.3.7d.zip`

- Gói chứa **73 file**, chủ yếu là CSV dữ liệu, không phải bằng chứng runtime.
- `doc-truoc.txt` mô tả bảng dữ liệu bản **0.3.7d**; định dạng dùng `a|b|c`, trường lồng nhau là JSON, `_file` chỉ nguồn file.
- Tài liệu nói mod có thể sửa nội dung trong `content/bang/`; ID hiện có chỉ sửa ô văn bản, ô trống giữ nguyên, `~` xóa trường; ID mới dùng `<tiền tố>.<id mod>_<tên>`.
- Các bảng quan sát được gồm `npc.csv`, `school.csv`, `school_line.csv`, `role.csv`, `the_luc.csv`, `world.csv`, `kho_phu.csv`, `item_nguyen_lieu.csv`.
- Trường đáng chú ý: NPC có `id`, `ten`, `loai`, `tam_tinh`, `canh_gioi`, `the_luc`, `the_luc_id`, `bi_mat`, `tinh_cach`, `chronicle_lines`, `seat`, `toc`; `role.csv` có `viec_nho` với các tác vụ `fetch`, `slay`, `deliver`, `escort`; `world.csv` có `requires`, `khi_bat_dau`, `khi_het_han`, `lan_truyen`, `chu_ky_nam`.
- Đây là dữ liệu nội dung/cấu hình, **chưa chứng minh** save runtime, quyền ghi API hoặc hành vi của một ván chơi đang chạy.

### Repo `tnchan5271/Mod` — PR #1

- `mod/mod.yaml` khai báo `id: thien_dao`, `api_version: 1`, nhưng `game_version: 0.3.6`.
- Phiên bản này cũ hơn bundle nghiên cứu **0.3.7a** và bảng dữ liệu **0.3.7d**; cần chỉnh version trước khi kiểm thử tương thích.
- `mod/src/core/game.js` dùng `tuTien.state().run`, `run.nhanVat`, `character.tuiDo`; các chuỗi này có trong bundle 0.3.7a.
- Bundle có `run.npc` dạng object map. Ngược lại `npcList` và `nhanVatKhac` **không có match** trong bundle 0.3.7a; các collection này trong inspector cần được coi là chưa xác minh hoặc cũ.
- `findNpc` có fallback theo collection key là hướng đúng vì runtime NPC có thể là object map; không nên fallback sang display name nếu cần định danh ổn định.
- `spike.js` mới clone/draft inventory và đăng ký `thien_dao:spike`; tests dùng mock `gameVersion: '0.3.6'`. Chưa có ghi save thật.
- Raw bundle cho thấy `actSteps` có `Vz`, `d$e`, `scheduleSave`, `saveNow`, `store.setState`; đây là manh mối transaction/save, chưa phải xác nhận save/load/migration.
- Raw bundle cũng có `run.nam`, `run.active.waiting.kind === "be_quan"`, `run.ketThuc`; cần kiểm thử runtime cho thời gian, bế quan và kết thúc vòng đời.

## Reference mod 0.10.46 và file VKT

Đã phân tích [TD-02-R0-Reference-Mod-0.10.46.md](TD-02-R0-Reference-Mod-0.10.46.md):

- ZIP `Thien-Dao-0.10.46-Tu-Tri.zip` là mod `thien_dao_tong_toc` 0.10.46, target API 1/game 0.3.7a, có nhiều API path NPC, faction, family, modData và save.
- Namespace `thien_dao_tong_toc` khớp runtime `modData`; source hữu ích để harden đọc và giữ namespace riêng.
- Đã thêm base-mod inspector read-only cho namespace/global metadata và count; không gọi base mod boot/ready hay action ghi.
- Mod cũ có `store.setState`/`saveNow`, nhưng mình không copy cơ chế ghi vì chưa có bằng chứng transaction/save/migration.
- File VKT có header `VKTT1.` và payload Base64 thành binary/obfuscated, chưa phải JSON readable; chưa đủ làm full-save evidence.

## Runtime F12 0.3.7d

Báo cáo Console từ game đang chạy đã được ghi nhận trong [TD-02-R0-Runtime-0.3.7d.md](TD-02-R0-Runtime-0.3.7d.md):

- Xác nhận `gameVersion: 0.3.7d`, `tuTien.state` là function và `tuTien.game.modAction` là function.
- `run.npc` là object có 42 phần tử, khóa có tiền tố `npc.`; `run.modData` có hai namespace hiện có.
- `run.nhanVat` có `tuiDo` và `linhThach`, nhưng báo cáo không liệt kê `id` trực tiếp; cần probe identity candidate ở cấp `run` thay vì dùng tên hiển thị.
- Không có top-level `tongMon`/`family` trong snapshot; các khóa `faction*`, `birth` và `truyenTong` là manh mối cần inspect tiếp.
- `hasSeclusion: false` và `hasEnding: false` chỉ là trạng thái tức thời, không phải bằng chứng cơ chế không tồn tại.

Báo cáo này nâng độ tin cậy của các mục liên quan nhưng **không nâng lên A** vì chưa có full save, save/load, migration hoặc action commit/save thật. Ma trận vẫn giữ **20 B / 2 U / 0 A**.

## Kết quả cập nhật ma trận R0

- **B — 20 mục:** R0-01 đến R0-19 và R0-22. Mỗi mục đều có `evidence_ref` trỏ tới bundle nghiên cứu hoặc bảng dữ liệu 0.3.7d.
- **U — 2 mục:** R0-20 (hiệu năng), R0-21 (tương thích mod).
- **A — 0 mục:** chưa có kiểm tra save thật và commit giao dịch thật, nên chưa nâng mục nào lên A. R0 vẫn chưa vượt qua dù đã có 20 mục B.

Chi tiết từng dòng nằm trong `TD-02-R0-Evidence-Matrix.csv`.

## Bằng chứng cần có tiếp theo

1. Full save đã loại thông tin nhạy cảm khớp runtime **0.3.7d** và một kiếp đang hoạt động.
2. Runtime probe cho identity người chơi/NPC và cấu trúc faction, birth, truyenTong.
3. Log thử `mod.addAction`/`game.modAction` kèm kết quả commit/save sau action.
4. Log thời gian, bế quan/time-skip và baseline hiệu năng trên runtime 0.3.7d.
5. Kiểm tra tải lại save, migration, backup recovery và xung đột với mod khác.

Cho tới khi có các bằng chứng trên, R0 chưa được coi là đã vượt qua và không được chuyển sang xây dựng gameplay ở L1–L5.
