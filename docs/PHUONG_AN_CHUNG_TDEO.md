# PHƯƠNG ÁN CHUNG TỐI ĐA ĐIỂM — HNM KITCHENOS

Nguyên tắc duy nhất: **mỗi bước phải làm cho bước sau rẻ hơn**. Không làm song song nhiều mặt. Tổng 4 bước, đúng thứ tự, không nhảy bước.

---

## Quyết định khóa (chốt một lần, không tranh cãi lại)

**Chọn UUID một lần, bỏ hẳn phương án text (B1).**

Lý do ngắn: hai bảng BOM/FEFO đang 0 dòng — đây là thời điểm rẻ nhất trong đời dự án để đổi khóa. Giữ text là đóng băng một chuẩn lệch với toàn hệ uuid, cộng thêm bản nháp B1 đã sai cột đối chiếu. Migrate uuid một lần: mã nghiệp vụ cũ (`NL001`…) giữ nguyên trong cột `ingredient_code` để đối chiếu, khóa chính chuyển uuid. Từ đó về sau chỉ một chuẩn khóa.

## Bước 1 — Làm cho "xanh" thành xanh thật (1 buổi, kỹ thuật thuần)

1. Đưa 21 test PGlite vào gate/CI (hiện đang chạy tay ngoài gate).
2. Xóa 1 file playwright.config thừa, thêm 1 smoke-E2E chạy nightly.
3. Bật cảnh báo `any`/unused-vars trong lint.
4. Kích hoạt lại lớp kiểm tra migration trong CI.

*Xong bước này: con số báo cáo nào cũng tin được. Đây là việc duy nhất không cần bất kỳ ai khác.*

## Bước 2 — Pilot dữ liệu hẹp có baseline (2 tuần, vừa sức kho/bếp)

Thay vì 398 SKU × 3 kho, làm đúng phạm vi này:
- **1 kho** (Hầm B1), **15 SKU nhóm A** (chiếm ~80% giá trị xuất), **5 món** bán chạy nhất qua bếp.
- Trước pilot đo baseline: phút chốt sổ mỗi ngày, giá trị tồn hiện tại, % lệch kiểm kê gần nhất.
- Nhập tồn 15 SKU theo lô/hạn; cân thử, duyệt BOM 5 món kèm biên bản; trích xuất bán hàng eShop hằng ngày làm đầu vào đối chiếu (eShop vẫn là nơi thanh toán, không thay đổi).
- Sau 14 ngày báo cáo 1 trang: variance theo tiền (mục tiêu ≤5%), phút chốt sổ giảm bao nhiêu %, số lô sắp hết hạn đã xử lý kịp.

*Xong bước này: lãnh đạo có số thật để quyết, không phải tin lời giới thiệu tính năng.*

## Bước 3 — Chốt khóa + tách quyền lương (1 đợt, làm cùng lúc với mở rộng pilot nếu đạt)

1. Migrate uuid một lần theo quyết định khóa ở trên; thêm CHECK `stock_quantity >= 0`, trigger ép `stock = SUM(batch)`, `unit_cost NOT NULL`.
2. Tách 4 cột lương (`net_income`, `ot_total_amount`, `allowances`, `agree_income`) khỏi luồng import hồ sơ: import qua RPC có strip cột lương khi không phải ADMIN/FINANCE + ghi audit; thêm role `HR_MANAGER`; thu hẹp quyền ghi `hnm_payroll` của MANAGER.
3. Backup đầy đủ + restore test ký nhận trước khi chạy migration.

*Xong bước này: Trưởng phòng HR làm được việc hành chính của mình mà không đụng được lương; dùng chung tài khoản ADMIN chấm dứt.*

## Bước 4 — Dọn UX và nợ code (làm dần, không gấp)

1. Đổi tên 3 nút "nhập" cho rõ việc; vá nút chi tiết lương chết; thay `window.confirm` bằng modal xác nhận; chọn bộ phận bằng dropdown.
2. Áp token màu P1 cho màn HR và các màn nghiệp vụ.
3. Tách `ClinicalMealsManager` (4.220 dòng) thành các phần <400 dòng theo ranh giới nghiệp vụ có sẵn; type hóa `lib/utils` trước.

## Thang điểm kỳ vọng theo từng bước

| Sau bước | Điểm kỳ vọng | Vì sao |
| :--- | :--- | :--- |
| Hiện tại (hội đồng chấm) | ~5.1/10 | Gate xanh giả, dữ liệu trống, file khổng lồ |
| Bước 1 | ~6/10 | Code/test đáng tin, hết "xanh giả" |
| Bước 2 | ~7.5/10 | Có dữ liệu thật + baseline đo được |
| Bước 3 | ~8.5/10 | Khóa chuẩn, quyền lương tách bạch, backup thật |
| Bước 4 (dần dần) | 9+/10 | UX đồng nhất, nợ code giảm |

## Ba mốc cần anh duyệt (duyệt từng mốc, không duyệt cả chương trình)

- **Mốc A (nay):** chốt khóa UUID (bỏ B1) + cho sửa gate ở Bước 1. — *Tôi làm ngay trên máy nhà, không cần ai.*
- **Mốc B (tuần này):** chọn 1 kho, 15 SKU, 5 món pilot + người phụ trách kho/bếp và ngân sách tăng ca cụ thể.
- **Mốc C (sau pilot đạt):** duyệt migration khóa + tách lương + backup trước khi chạy thật.

Ngoài ba mốc này, không có quyết định nào khác cần anh xử lý. Phần còn lại là việc của kho, bếp và kỹ thuật theo đúng vòng lặp trên.
