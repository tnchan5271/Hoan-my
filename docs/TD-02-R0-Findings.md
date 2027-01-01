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

## Kết quả cập nhật ma trận R0

- **B — 16 mục:** R0-01, R0-02, R0-04, R0-05, R0-06, R0-07, R0-08, R0-09, R0-10, R0-11, R0-12, R0-15, R0-16, R0-17, R0-18, R0-22. Mỗi mục đều có `evidence_ref` trỏ tới gói nghiên cứu.
- **U — 6 mục:** R0-03, R0-13, R0-14, R0-19, R0-20, R0-21.
- **A — 0 mục:** chưa có kiểm tra save thật và commit giao dịch thật, nên chưa nâng mục nào lên A.

Chi tiết từng dòng nằm trong `TD-02-R0-Evidence-Matrix.csv`.

## Bằng chứng cần có tiếp theo

1. Game version/build đang chạy và URL bundle được xác nhận.
2. Sanitized full save và runtime inspection log có một kiếp đang hoạt động.
3. Log thử `mod.addAction`/`game.modAction` kèm kết quả commit/save sau action.
4. Log thời gian, bế quan/time-skip và baseline hiệu năng.
5. Kiểm tra tải lại save, migration, backup recovery và xung đột với mod khác.

Cho tới khi có các bằng chứng trên, R0 chưa được coi là đã vượt qua và không được chuyển sang xây dựng gameplay ở L1–L5.
