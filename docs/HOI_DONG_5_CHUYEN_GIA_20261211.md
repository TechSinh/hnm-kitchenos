# HỘI ĐỒNG 5 CHUYÊN GIA — ĐÁNH GIÁ HNM KITCHENOS (11/12/2026)

## Điểm số từng chuyên gia

| Chuyên gia | Hạng mục | Điểm |
| :--- | :--- | :--- |
| 1. Dữ liệu & kho | BOM/FEFO/khóa dữ liệu | **3/10** |
| 2. Chất lượng code & test | Bảo trì, kiểm thử, CI | **4.5/10** (code 3.5, test/CI 6) |
| 3. UX & vận hành văn phòng | Thao tác người dùng | **6/10** |
| 4. Bảo mật & phân quyền | RLS/RBAC | **6.5/10** |
| 5. Cố vấn vận hành/ROI | Sẵn sàng triển khai, văn bản đề xuất | **5.5/10** |
| **Trung bình hội đồng** | | **~5.1/10** |

Điểm này thấp hơn mức 6/10 đã tự chấm trước đó, chủ yếu vì hai hạng mục nặng nhất (dữ liệu 3, code 4.5) kéo xuống.

## Phản biện chính theo từng chuyên gia

### 1) Dữ liệu/kho — 3/10
- Schema trên giấy chặt nhưng production trống: 398 mã text ≠ mô tả uuid trong CLAUDE.md; tồn = 0; BOM/FEFO 0 dòng; 25 món ACTIVE không BOM APPROVED; nhiều migration clamp tồn về 0 nuốt trừ âm.
- **Phản biện B1:** bản nháp thêm `ingredient_code` nhưng không có FK tới `ingredients(ingredient_code)`, hàm lại đối chiếu `ingredient_id::text = code` — sai cột sẽ luôn báo thiếu tồn. Đổi PK khi 0 dòng mà không guard: thêm 1 dòng giữa audit và apply là vỡ. Chạy song khóa uuid+text tạo sổ chia đôi.
- Đề xuất: nhân lúc 0 dòng, migrate một lần sang uuid (giữ mã cũ trong ingredient_code), bỏ B1, dùng bản uuid; kèm CHECK stock>=0, trigger stock=SUM(batch), nhập số dư đầu kỳ rồi mới trừ kho.

### 2) Chất lượng code — 4.5/10
- 11 file >1.000 dòng, 36 file >500; ClinicalMealsManager 4.220 dòng (55 useState) gần như không review/test cô lập được. 65% file là JS chưa kiểm kiểu.
- **Gate 5/5 xanh giả một phần:** 21 file test PGlite (RLS/FEFO/kiosk) không nằm trong 5 lớp của gate/CI; E2E không có trong gate lẫn CI, lại tồn tại 2 playwright.config mâu thuẫn.
- Ưu tiên rẻ nhất (<1 ngày): nạp pglite vào runner/gate, xóa 1 playwright config, smoke E2E nightly, bật cảnh báo any/unused.

### 3) UX văn phòng — 6/10
- Gộp tab Lịch ca / Công–OT là đúng; nhưng token P1 chưa xuống màn HR (đếm 0 chỗ dùng), vẫn slate/blue/indigo rời rạc.
- Ba nút "nhập" tên giống nhau việc khác nhau (nhập hồ sơ / nhập bậc lương / đồng bộ STK-BH); nút ">" chi tiết lương bấm vô hình; 8 chỗ window.confirm thô; phải gõ mã bộ phận BEP_B1 thay vì chọn dropdown.
- Đề xuất mở Import/Sync cho MANAGER — **điểm này tranh cãi**, xem mục mâu thuẫn bên dưới.

### 4) Bảo mật — 6.5/10
- Mạnh: RLS server chặn ADMIN cho staff (20261109042000), anon lockdown chặt, anon không mở toang như lo ngại.
- Rủi ro thật: Import ghi thẳng 4 cột lương (net_income, ot_total_amount, allowances, agree_income) theo staff_code, không atomic theo chunk, không thấy duyệt/audit; khóa cứng ADMIN gây áp lực dùng chung tài khoản superuser; `hnm_payroll` lại cho MANAGER ghi trong khi staff chỉ ADMIN — hai bề mặt lương lệch quyền. `.env.test` có service_role key (không tracked, rủi ro lộ qua máy dùng chung).
- Mở cho Trưởng phòng HR đúng cách: thêm role HR_MANAGER + trigger chặn sửa 4 cột lương (hoặc tách bảng lương) + import qua RPC có strip cột lương và ghi audit; thu hẹp quyền ghi hnm_payroll của MANAGER.

### 5) ROI/triển khai — 5.5/10
- Văn bản đề xuất thuyết phục ở khung "không thay eShop" nhưng chưa thành tiền: không baseline giờ chốt sổ/giá trị tồn, câu "lệch 2%" là giả định, tiêu chí khớp 95% chưa định nghĩa theo dòng/kg/tiền, ước lượng 30–60 phút cho 398 SKU×3 kho là phi thực tế, Bước 3 chưa có nguồn dữ liệu bán (eShop không trừ kho), backup không số tiền/không restore test.
- Đề xuất pilot hẹp: 1 kho, 10–15 SKU nhóm A, 5 món, 14 ngày, đo baseline trước, có ngân sách tăng ca cụ thể.

## Ba điểm hội đồng bất đồng (cần anh chốt, không tự chọn)

1. **Khóa dữ liệu: UUID một lần vs B1-text.** Chuyên gia dữ liệu: bỏ B1, migrate uuid khi 0 dòng là rẻ nhất. Quyết định cũ: giữ text (Đường B). Cả hai đều phải bỏ bản nháp B1 hiện tại vì sai cột đối chiếu + thiếu guard PK. **Không apply bản nào khi chưa chốt.**
2. **Mở quyền Import/Sync.** UX: mở MANAGER cho nhanh. Bảo mật + chốt trước đó: giữ ADMIN-only cho tới khi tách cột lương (trigger/RPC + HR_MANAGER), nếu không là mở luôn quyền sửa lương.
3. **Quy mô pilot.** Văn bản cũ: 398 SKU/3 kho rải trong tuần. ROI: phi thực tế, thu hẹp còn 1 kho/10–15 SKU/5 món/14 ngày kèm baseline và ngân sách tăng ca.

## Phương án tối ưu tổng hợp (theo thứ tự)

**Giai đoạn 0 — Đóng lỗ hổng "xanh giả" (<1 ngày, kỹ thuật thuần):**
- Đưa test PGlite vào gate/CI (hoặc thêm lớp check:migrations vào qa.yml), xóa 1 playwright.config thừa, thêm smoke-E2E nightly, bật warn any/unused-vars.
- Đóng băng 2 bản nháp migration trừ kho; ghi quyết định khóa (UUID vs Text-fixed có FK+CHECK một khóa) cần anh duyệt.

**Giai đoạn 1 — Pilot dữ liệu hẹp (1–2 tuần):**
- 1 kho, 10–15 SKU nhóm A (~80% giá trị), 5 món bán chạy; cân thử và duyệt BOM kèm biên bản; nhập tồn theo lô/hạn.
- Đo baseline trước pilot: phút chốt sổ/ngày, giá trị tồn, % lệch kiểm kê. Đầu vào đối chiếu = trích xuất bán hàng eShop hằng ngày.
- Backup + restore test có ký nhận trước mọi thay đổi dữ liệu. Ngân sách tăng ca ghi con số cụ thể.
- KPI báo hằng tuần: % SKU đếm đúng, % BOM đã duyệt, variance theo tiền (mục tiêu ≤5%), phút chốt sổ giảm %, lô sắp hết hạn xử lý kịp.

**Giai đoạn 2 — Khóa dữ liệu + phân quyền (sau pilot khớp):**
- Thực thi quyết định khóa đã chốt; thêm CHECK stock>=0, trigger stock=SUM(batch), unit_cost NOT NULL.
- Role HR_MANAGER + tách/bảo vệ 4 cột lương + RPC import có audit; sửa lệch quyền hnm_payroll; bỏ dùng chung tài khoản ADMIN.

**Giai đoạn 3 — UX + nợ code (song song Giai đoạn 1–2):**
- Đổi tên 3 nút nhập cho rõ việc, vá nút chi tiết lương chết, thay window.confirm bằng modal xác nhận, dropdown chọn bộ phận.
- Áp token P1 cho màn HR; tách ClinicalMealsManager (<400 dòng/phần) và type hóa lib/utils tăng dần.

## Kết luận hội đồng

Hệ thống **chưa nên kích hoạt trừ kho tự động** ở trạng thái hiện tại. Thứ tự đúng là: sửa gate cho thật → pilot dữ liệu hẹp có baseline → chốt khóa dữ liệu và tách quyền lương → mới kích hoạt. Làm ngược thứ tự (kích hoạt trước, dữ liệu sau) là cách nhanh nhất để mất niềm tin của người dùng và lãnh đạo.
