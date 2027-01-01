# TD-02 — R0: Khai Thiên

> **Trạng thái:** kế hoạch khảo sát kỹ thuật, chưa phải báo cáo đã hoàn thành.
>
> Mọi khả năng tích hợp với Vạn Kiếp Tu Tiên hiện được đánh dấu **U — chưa kiểm chứng** cho tới khi có bằng chứng từ source, runtime hoặc save đã được làm sạch.

## 1. Mục tiêu và ranh giới

R0 trả lời câu hỏi: **game cho phép làm gì, bằng cơ chế nào và với mức rủi ro nào?**

R0 không tạo gameplay mới. Không viết tuyển đệ tử, gia phả, AI phản loạn, quân đoàn hoặc giao diện quản trị trước khi nền tảng được kiểm chứng.

Nguyên tắc bắt buộc:

- **Native-first:** game gốc là nguồn dữ liệu chuẩn; không tạo bản sao NPC, vật phẩm hoặc ngân khố song song nếu có thể tái sử dụng dữ liệu gốc.
- **Save-safe:** không ghi dữ liệu khi định dạng save chưa tương thích; không tự phục hồi vật phẩm bằng cách cộng lại lịch sử giao dịch.
- **Modular:** tắt một module không phá thành viên, tài sản hoặc hành vi gốc.
- **Performance-first:** không quét toàn bộ NPC mỗi khung hình và không mô phỏng mọi cá nhân với cùng mức chi tiết.

## 2. Sáu lớp và điều kiện nghiệm thu

| Lớp | Trách nhiệm | Giai đoạn nối tiếp | Điều kiện chuyển giai đoạn |
|---|---|---|---|
| L0 — Tích hợp game gốc | Xác định phiên bản, mod framework, entity, tài sản, thời gian và save/load | R0 | Có bằng chứng cho identity, vòng đời, thời gian và lưu trữ |
| L1 — Nền tảng kỹ thuật dùng chung | Mod lifecycle, cấu hình, module, entity registry, save migration, logging và hiệu năng | R2.0 — Đạo Cơ | Nền tảng vận hành an toàn và có kiểm thử tích hợp |
| L2 — Nền tảng xã hội | Hồ sơ xã hội, quan hệ, ân nghĩa, nhu cầu, mục tiêu, khế ước, nhận thức và ký ức | R2.1–R2.5 | Cá nhân có động lực và vòng lặp xã hội đầu tiên hoạt động |
| L3 — Nền tảng tổ chức | Thành viên, chức vụ, thẩm quyền, ủy quyền, thể chế, tài sản chung, tông môn và gia tộc | R3.0–R3.5 | Tổ chức vận hành mà không phụ thuộc vào quản lý thủ công từng NPC |
| L4 — Mô phỏng chuyên ngành | Kinh tế, sản xuất, lãnh địa, hậu cần, quân sự, ngoại giao, phe phái và truyền thừa | R4.0 trở lên | Các hệ thống có nguồn tài nguyên và quyền hạn rõ ràng |
| L5 — Trải nghiệm người chơi | Giao diện cá nhân, quan hệ, quản trị, gia phả, khế ước, báo cáo và sử ký | Xuyên suốt | Giao diện hoàn chỉnh chỉ dựa trên dữ liệu thật; UI kiểm thử không được coi là bằng chứng API |

Dependency một chiều:

```text
L5 Experience → L4 Simulation → L3 Organization → L2 Social → L1 Core → L0 Native
```

## 3. Ma trận khảo sát R0

| ID | Nội dung cần kiểm tra | Bằng chứng cần thu thập | Trạng thái hiện tại |
|---|---|---|---|
| R0-01 | Phiên bản game | Game version/build và commit hoặc bản phát hành mục tiêu | U |
| R0-02 | Môi trường mod | Framework, loader, entry point và cách đăng ký action | U |
| R0-03 | Vòng đời game | Khởi động, tải save, thoát game và dọn dẹp mod | U |
| R0-04 | Danh tính NPC | Định danh ổn định sau khi tải save và di chuyển khu vực | U |
| R0-05 | Người chơi | Cách nhận diện nhân vật do người chơi điều khiển | U |
| R0-06 | Tông môn | Dữ liệu tổ chức, thành viên và chức vụ hiện có | U |
| R0-07 | Gia tộc | Dữ liệu thân tộc, huyết thống và quan hệ hiện có | U |
| R0-08 | Sư đồ | Cách game ghi nhận truyền thừa và quan hệ sư đồ | U |
| R0-09 | Quan hệ | Hảo cảm, thù địch và quan hệ đặc biệt | U |
| R0-10 | Tính cách | Đặc tính NPC có thể tái sử dụng | U |
| R0-11 | Vật phẩm | Danh tính, số lượng và quyền sở hữu | U |
| R0-12 | Tài sản | Linh thạch, kho và giao dịch | U |
| R0-13 | Thời gian | Đơn vị thời gian và cơ chế cập nhật | U |
| R0-14 | Bế quan | Cách xử lý bước nhảy thời gian và trạng thái vắng mặt | U |
| R0-15 | Sinh tử | Xác nhận tử vong, biến mất và phi thăng | U |
| R0-16 | Sản xuất | Xác nhận nguyên liệu và thành phẩm | U |
| R0-17 | Nhiệm vụ | Khả năng tích hợp ủy thác và xác nhận hoàn thành | U |
| R0-18 | Giao diện | Khả năng bổ sung bảng điều khiển và action | U |
| R0-19 | Save/load | Cách lưu dữ liệu mở rộng theo từng save | U |
| R0-20 | Hiệu năng | Đường cơ sở của game trước khi cài mod | U |
| R0-21 | Tương thích | Điểm xung đột với mod khác | U |
| R0-22 | Cập nhật game | Cách nhận biết phiên bản không tương thích | U |

## 4. Phân loại khả thi

| Mức | Ý nghĩa | Quyết định |
|---|---|---|
| A | Game đã có cơ chế phù hợp và sử dụng được | Tích hợp trực tiếp sau kiểm thử |
| B | Có dữ liệu và khả năng mở rộng phù hợp | Xây phần mở rộng có kiểm soát |
| C | Chỉ đọc được dữ liệu | Giao diện, tư vấn hoặc lớp xã hội bổ sung |
| D | Chưa có phương án tích hợp an toàn | Hoãn |
| U | Chưa kiểm chứng | Không được mặc định là khả thi |

## 5. Điều kiện vượt qua R0

Ít nhất phải trả lời được các câu hỏi sau bằng bằng chứng:

- Mod có thể khởi động và dừng an toàn không?
- Có thể nhận diện đúng cùng một NPC sau khi tải save không?
- Có thể nhận diện đúng thế giới hoặc bản save không?
- Có thể theo dõi thời gian mà không xử lý lặp không?
- Có thể lưu dữ liệu mở rộng mà không làm hỏng save gốc không?
- Có thể nhận biết tổ chức và thành viên hay không?
- Những thao tác nào có thể thực hiện thật?
- Những thao tác nào chỉ có thể quan sát?

Nếu chưa có câu trả lời đáng tin cậy cho **nhận diện, vòng đời và lưu trữ**, không chuyển sang xây dựng tính năng có dữ liệu lâu dài.

## 6. Sản phẩm bàn giao của R0

1. Báo cáo game version/build và môi trường mod.
2. Ma trận entity: NPC, người chơi, tông môn, gia tộc, vật phẩm và tài sản.
3. Ma trận quyền: đọc, ghi, xác nhận và thao tác bị cấm.
4. Mô tả thời gian, bế quan, sinh tử và thời điểm cập nhật.
5. Đề xuất data/save specification và phương án migration.
6. Danh sách rủi ro, giới hạn và các hạng mục còn **U**.

Không đưa credential, save chứa thông tin nhạy cảm hoặc dữ liệu người dùng thật vào repository.

## 7. Roadmap nối tiếp

| Phiên bản | Tên | Trọng tâm |
|---|---|---|
| R0 | Khai Thiên | Khảo sát kỹ thuật |
| R2.0 | Đạo Cơ | Core, tích hợp và save |
| R2.1 | Chúng Sinh | Cá nhân, nhu cầu và mục tiêu |
| R2.2 | Nhân Duyên | Quan hệ và ân nghĩa |
| R2.3 | Tín Ước | Cam kết và khế ước |
| R2.4 | Tri Kiến | Thông tin, nhận thức và ký ức |
| R2.5 | Nhân Gian | Quyết định NPC và thời gian |
| R3.0 | Khai Tông | Tổ chức và thành viên |
| R3.1 | Lập Chế | Môn quy và quyền hạn |
| R3.2 | Sư Đạo | Sư đồ và sơn phong |
| R3.3 | Huyết Mạch | Gia tộc và gia phả |
| R3.4 | Gia Nghiệp | Tộc sản và bồi dưỡng |
| R3.5 | Tông Tộc | Quan hệ tông môn–gia tộc |
| R4.0 | Sinh Kế | Tài sản và kinh tế mở rộng |
| R4.1 | Bách Nghệ | Sản xuất và lao động |
| R4.2 | Thương Đạo | Giao thương và cung ứng |
| R4.5 | Sơn Hà | Lãnh địa và phân đà |
| R5.0 | Quyền Bính | Quyền lực thực tế |
| R5.1 | Chư Phái | Phe phái và lợi ích |
| R5.2 | Thừa Vị | Nhiếp chính và kế nhiệm |
| R5.5 | Phân Hợp | Ly khai, phân gia và cải cách |
| R6.0 | Phong Vân | Ngoại giao và liên minh |
| R6.1 | Chinh Phạt | Quân sự và hậu cần |
| R6.5 | Thịnh Suy | Mô phỏng thế giới dài hạn |
| R7.0 | Vạn Cổ | Di sản, lịch sử và hoàn thiện |

## 8. Tiêu chuẩn không được phá vỡ

- Mất tham chiếu NPC không được tự động đồng nghĩa với tử vong.
- Một giao dịch không được hoàn thành hai lần sau khi tải save.
- Không tạo tài nguyên nếu thiếu nguồn chi hợp lệ.
- Không ghi nhận hành động đã hoàn thành khi chưa có xác nhận.
- Không để thông tin bí mật trở thành sự thật chỉ vì được truyền đi.
- Không ép NPC phản bội hoặc gia nhập tổ chức chỉ vì cơ chế vừa được bật.
- Không chuyển sang tầng trên khi tiêu chí nghiệm thu của tầng dưới chưa đạt.

## 9. Bước tiếp theo

Khi có **game version/build**, **full save đã loại thông tin nhạy cảm** và **runtime inspection log**, cập nhật ma trận R0 từ **U** sang **A/B/C/D** kèm bằng chứng. Cho tới lúc đó, R0 vẫn ở trạng thái khảo sát và chưa được phép suy ra khả năng tương thích native từ source công khai hoặc giao diện tải.
