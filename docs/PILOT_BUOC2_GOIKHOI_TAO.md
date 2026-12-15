# GÓI PILOT BƯỚC 2 — 1 kho, 15 SKU, 5 món (làm được ngay, không dừng bán)

Mục tiêu: có bộ số thật đầu tiên để đo (baseline) trước khi kích hoạt bất kỳ tự động hóa nào. Thanh toán tại quầy vẫn do eShop, đợt này chỉ nhập liệu nền ở phía bếp/kho.

## 1. Phạm vi chốt cứng

| Hạng mục | Chốt |
| :--- | :--- |
| Kho | **Hầm B1** (một kho duy nhất đợt đầu) |
| SKU nhóm A | **15 nguyên liệu** chiếm ~80% giá trị xuất của kho — kho chọn theo xuất kho 30 ngày gần nhất, ghi mã + đơn vị + đơn giá |
| Món | **5 món bán chạy nhất qua bếp** trong nhóm suất ăn/bán kèm — bếp chọn, không gồm thanh toán eShop |
| Thời gian | 14 ngày: Ngày 1–3 nhập liệu, Ngày 4–14 đối chiếu hằng ngày |
| Nhân sự | Thủ kho (chính) + 1 hỗ trợ đếm; Bếp trưởng (định mức); Kế toán (duyệt giá + đối chiếu); Kỹ thuật (đối chiếu số, báo cáo) |

## 2. Việc kho làm (mỗi buổi 30–60 phút, cuối ca)

Với mỗi SKU trong 15: đếm thực tế, ghi 1 dòng vào Bảng nhập tồn (mục 5) gồm mã, tên, đơn vị, số lượng tồn, hạn dùng gần nhất, đơn giá gần nhất. SKU không có hàng ghi 0 — ghi 0 là số liệu hợp lệ, không bỏ trống.

**Cách nhập vào hệ thống đợt này:** vì khóa nguyên liệu trên production hiện là mã text (`NL001`…) trong khi hàm nhập v2 trên giấy nhận uuid, pilot **không nhập trực tiếp bằng hàm v2**. Kho ghi Bảng nhập tồn (giấy/Excel), kỹ thuật nhập hộ vào `inventory_batches` theo khóa text hiện tại sau khi anh chốt ở Mốc C (uuid một lần). Như vậy pilot không bị chặn bởi tranh cãi khóa.

## 3. Việc bếp làm (2–3 buổi ngắn)

Với mỗi món trong 5: cân nấu thử 1 mẻ, ghi định lượng nguyên liệu/món (gram) và hao hụt % vào Bảng BOM biên bản (mục 5). Bếp trưởng ký, kế toán duyệt giá. Chưa có biên bản cân thử thì chưa tính là BOM đạt.

## 4. Baseline phải đo trước ngày đầu đối chiếu

| Chỉ số | Cách đo | Ghi số |
| :--- | :--- | :--- |
| Phút chốt sổ kho/ngày | Bấm giờ 3 ngày liên tiếp, làm tay như hiện tại | ___ phút |
| Giá trị tồn kho Hầm B1 | Đếm × đơn giá gần nhất của 15 SKU | ___ đồng |
| % lệch kiểm kê gần nhất | So sổ/phiếu với đếm thật đợt này | ___ % |
| Số lô sắp hết hạn ≤30 ngày | Đếm theo hạn đã ghi | ___ lô |

## 5. Mẫu bảng nhập liệu (in ra dùng ngay)

### Bảng A — Nhập tồn 15 SKU (Hầm B1)

| STT | Mã NL | Tên nguyên liệu | Đơn vị | Tồn đếm thật | Hạn dùng gần nhất | Đơn giá gần nhất (đ) | Người đếm | Ngày đếm |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | | | | | | | | |
| … | … | … | … | … | … | … | … | … |
| 15 | | | | | | | | |

### Bảng B — Biên bản định mức 5 món

| Món | Nguyên liệu (mã NL) | Định lượng/món (g) | Hao hụt % | Đơn giá (đ) | Thành tiền/món (đ) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | **Tổng giá vốn/món** |

Ký: Bếp trưởng ………  Kế toán duyệt ………  Ngày cân thử: ………

### Bảng C — Đối chiếu hằng ngày (Ngày 4–14)

| Ngày | Món/suất đã làm (eShop/phiếu bếp) | Lượng NL phải dùng theo BOM (kg) | Xuất kho thực tế (kg) | Lệch % theo tiền | Nguyên nhân lệch |
| :--- | :--- | :--- | :--- | :--- | :--- |

## 6. Tiêu chí sang Bước 3

- ≥14/15 SKU có đủ dòng tồn (kể cả tồn 0 có ghi nhận).
- 5/5 món có biên bản cân thử + chữ ký bếp/kế toán.
- Variance theo tiền ≤5% trong 3 ngày liên tiếp cuối pilot.
- Backup dữ liệu pilot đã tạo và restore thử mở được (ký nhận).

Chưa đạt cả 4 tiêu chí thì giữ nguyên vận hành hiện tại, không kích hoạt trừ kho tự động.

## 7. Báo cáo cuối pilot (1 trang)

Tỉ lệ khớp, phút chốt sổ trước/sau, giá trị tồn nhóm A, điểm lệch lớn nhất và nguyên nhân, đề xuất mở rộng hay dừng. Kèm theo: ảnh/chụp Bảng A–C đã điền để đối chiếu.

---

*Gói pilot này chỉ soạn sẵn biểu mẫu và trình tự. Chưa có số tồn/BOM thật nào được nhập tại thời điểm lập gói.*

---

## Hiệu chỉnh ngày 13/12/2026 (sau khi đối chiếu production, chỉ đọc)

1. **Nơi nhập tồn:** mục 2 ghi nhập vào `inventory_batches`. Từ T-0017 sổ chính là bộ `hnm_*`, nên pilot nhập vào **`hnm_inventory_batches`** (cùng `hnm_ingredients`, 398 mã dạng text như `NL001`). Bộ `inventory_batches` chỉ là dự phòng.
2. **Tên kho (ĐÃ CHỐT 13/12/2026, người dùng chọn):** pilot dùng mã kho hiện có **`KHO_CHINH`** ("Kho mát / Đông"), không tạo mã "Hầm B1". Mọi chỗ ghi "Hầm B1" ở phần trên đọc là `KHO_CHINH`; cột `Kho` trong `docs/biểu-mẫu/01_KHO_NHAP_TON_15SKU.xlsx` có sẵn `KHO_CHINH` (T-0082 thay các bảng CSV cũ bằng bộ biểu mẫu `.xlsx`).
3. **Hiện trạng dữ liệu (đo 13/12):** BOM 0 dòng, 1 lô tồn, 0 phiếu xuất, 0 phiếu kiểm kê, 25 món `dishes` đang bán chưa có BOM. Nghĩa là baseline ở mục 4 phải do kho/bếp đo tay, hệ thống chưa có số để lấy.
4. **Việc chỉ kho/bếp làm được:** chọn 15 SKU (theo xuất kho 30 ngày, hệ thống không có số này) và 5 món bán chạy; cân thử và ký biên bản định mức.
5. **Điều kiện trước khi nhập:** sao lưu có mã hóa + lịch sao lưu (xem `RUNBOOK_BACKUP_RESTORE.md`, bản sao lưu 13/12 chưa mã hóa).
