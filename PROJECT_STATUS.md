# 🚀 DỰ ÁN HNM KITCHENOS - BẢN BÀN GIAO TRẠNG THÁI (HANDOVER)
**Ngày cập nhật:** Cuối phiên làm việc (Sau khi rà soát Staging, vá luồng Kiểm kê và sửa sạch lỗi TypeScript).

---

## 🚨 CẢNH BÁO MÔI TRƯỜNG & MIGRATION (ƯU TIÊN SỐ 1)

1. **Cảnh báo xác minh đích triển khai:** CLI hiện nhận diện tên project là `hnm-kitchenos-staging` nhưng nhãn môi trường (environment label) hiển thị là `production`. **Tuyệt đối không chạy bất kỳ lệnh push/apply migration nào** cho đến khi xác minh lại đúng URL và khóa API của Staging.
2. **Quy tắc Migration:** Không sửa các file migration đã áp dụng (`< 53100`). Mọi thay đổi tiếp theo phải tạo file mới (`54000`, `55000`...). Không đẩy toàn bộ migration mù.

---

## 1. BỐI CẢNH CHUNG
- **Dự án:** HNM KitchenOS - Hệ thống Quản trị Bếp ăn Bệnh viện & Nhà hàng.
- **Công nghệ:** React 18 (Vite), TypeScript, TailwindCSS, Supabase (PostgreSQL, Auth, RLS).
- **Kiến trúc cốt lõi:** 
  - Sử dụng **RPC Functions (Database Transactions)** cho các nghiệp vụ kho phức tạp (Nhập/Xuất/Hủy) để đảm bảo tính toàn vẹn dữ liệu.
  - Áp dụng nguyên tắc **FEFO** (Hết hạn trước - Xuất trước) triệt để.
  - Fix lỗi RLS đệ quy vô hạn bằng hàm `SECURITY DEFINER`.
  - Bỏ qua lỗi bộ nhớ đệm (PGRST204) của PostgREST bằng cách gọi RPC trực tiếp xuống Database.

---

## 2. TIẾN ĐỘ CÁC CHẶNG & MODULE

### [x] Chặng 1 — Mốc hoàn thành kiểm thử cục bộ (Local Test)
- Đã có fixture WIP riêng cho PGlite. Không thay thế RPC hoặc sổ kho thật.
- Mốc Local Test đạt 55/55 test Node, 54/54 migration trên PGlite và build thành công.
- **Đột phá Typecheck:** Đã sửa thành công 14 lỗi tại `ExecutiveDashboard.tsx`. Toàn bộ dự án hiện tại đã **sạch lỗi TypeScript (0 errors)**. Code sẵn sàng cho build Production, giảm thiểu rủi ro crash ngầm.

### [~] Chặng 2 — Chuẩn bị POS T2/T4 và Đối soát
- Đã bổ sung migration và giao diện liên kết trình duyệt với tầng T2/T4, RPC mới kiểm tra thông tin thiết bị.
- **Trạng thái hiện tại:** Đang chạy đối soát **thủ công (Manual)**. Hệ thống chưa có API Credentials từ MISA nên các nút "Chốt sổ" tự động đang bị khóa cứng để bảo vệ dữ liệu.
- Cần triển khai cưỡng chế thiết bị ở máy chủ, xử lý giao dịch ngoại tuyến tồn đọng.

### [~] Chặng 3 — Kiểm kê kho (Vừa vá lỗ hổng)
- Giao diện (UI) chia Tab: Tiến độ mốc ca, Đối soát POS, Thiết bị. Form nhập liệu được làm nổi bật.
- **Vá lỗi Luồng Phê duyệt (Migration 53000):**
  - Đã tạo file `20261109053000_fix_stocktake_approval_flow.sql`.
  - Bổ sung RPC `fn_approve_stocktake_session` bắt buộc có `idempotency_key`.
  - Thêm bảng `hnm_stocktake_audit_logs` để lưu vết.
  - Phân quyền chặt chẽ: `ADMIN/WAREHOUSE` được gửi duyệt, nhưng **chỉ `TQL_DU_AN` hoặc `ADMIN` mới có quyền phê duyệt (chốt kho)**.
  - **Trạng thái:** Đã áp dụng thành công lên Staging (Migration 53000 và 53100).

### [~] Module 4–5 — Chuẩn hóa dữ liệu thật
- Đã bổ sung lưu trữ mềm sự cố ATTP và sát hạch SOP.
- Chưa có RPC an toàn đầy đủ cho nhập PO và chuyển WIP.

### [~] Module 7–9 — Chuẩn hóa dữ liệu thật
- Có CRUD cơ bản cho CSAT, AIDET; báo cáo tuần, tổng hợp NCR/ATTP.
- Chưa liên thông đủ dữ liệu Module 2–8 vào 09 checklist hoặc hoàn thiện CRUD báo cáo.

---

## 3. CÁC HÀM RPC QUAN TRỌNG ĐÃ TẠO TRÊN SUPABASE
*(Ghi chú lại để AI mới biết mà không cần viết lại)*
- `fn_insert_inventory_batch`: Thêm lô hàng.
- `fn_deduct_batches_fefo`: Trừ lùi số lượng vào các lô theo hạn sử dụng.
- `fn_process_import` / `fn_process_export`: Xử lý trọn gói nhập/xuất kho.
- `fn_create_waste_record`: Xử lý trọn gói hủy hàng.
- **`fn_approve_stocktake_session` (Mới):** Phê duyệt chốt kiểm kê. Yêu cầu `idempotency_key`, phân quyền `TQL_DU_AN/ADMIN`, tự động điều chỉnh tồn kho và ghi `hnm_stocktake_audit_logs`.

---

## 4. CÁC CỘT MỐC ĐÃ HOÀN THÀNH (MỤC I -> IV)
- **Hệ thống Auth:** Đã fix lỗi phân quyền, chữ thường hóa role_code.
- **Dashboard (ExecutiveDashboard):** Đã tái cấu trúc UI/UX V2 (chia Tab, KPI Cards, biểu đồ), xử lý sạch lỗi TypeScript.
- **Quản trị Kho (Mục IV):** RPC `fn_process_import`, `fn_process_export`, xử lý FEFO và Waste.
- **Giao diện (UI/UX V2):** Đã hoàn thành tái cấu trúc 4/4 nhóm ưu tiên (Kho, Tài chính, POS, Báo cáo).

---

## 5. NHỮNG VIỆC CẦN LÀM TIẾP THEO (ROADMAP)
- **Kiểm thử Giao diện (Frontend Testing):** Chạy `npm run dev` để kiểm tra các Tab Dashboard, Đối soát chạy tay, và luồng Phê duyệt Kiểm kê trên trình duyệt.
- **Mục V (Thu mua & NCC):** Kết nối luồng Đơn mua hàng (PO) với Nhập kho.
- **Mục VI (Tài chính & P&L):** Đẩy chi phí Hao hụt và Giá vốn (COGS) vào báo cáo P&L.
- **Mục VII (Nhân sự & Lương):** Kết nối bảng lương thật.

---

## 6. LƯU Ý KHI LÀM VIỆC VỚI AI
- Luôn cung cấp **Full Code** khi sửa file, không cung cấp đoạn code rời rạc.
- Khi gặp lỗi liên quan đến Database (PGRST, RLS, Trigger), ưu tiên viết hàm RPC (PostgreSQL) thay vì cố gắng sửa code Frontend.
- Không tự ý chạy lệnh `supabase db push` hoặc sửa file migration cũ. Phải tạo file migration mới (`..._fix_xxx.sql`).

---

## 7. TIẾN ĐỘ 9 MODULE THEO PROJECT_ROADMAP.md

`[x]` Được người dùng ghi nhận trong mốc hành chính Local/Mock; **không** xác nhận hoàn thành toàn bộ đặc tả, kiểm thử hay nghiệm thu từng chức năng.

- [x] Module 1 — Tổ chức, RBAC & ma trận 32 MTCV.
- [x] Module 2 — SABL (Giao nhận 2 chiều).
- [x] Module 3 — Công thức PO, Rã đông, Sơ chế.
- [x] Module 4 — Food Cost, Kho & NCC.
- [x] Module 5 — Sự cố ATTP & Sát hạch.
- [x] Module 6 — Ca căng tin T2/T4 & Đối soát POS (Đang chạy thủ công).
- [x] Module 7 — CSAT.
- [x] Module 8 — AIDET & Visual A1.
- [x] Module 9 — Báo cáo quản trị & Đánh giá AI.

---

## 8. KIỂM THỬ MOCK & CÁC LƯU Ý KỸ THUẬT KHÁC
- **Mock Data:** Có thể bật bằng `VITE_ENABLE_MOCK_DATA=true`. Chỉ cấp phiên demo cục bộ, không gọi Supabase.
- **Chặng 3 (Kiểm kê):** Bảng `hnm_stocktake_lines` đã có cột `actual_qty`. File `53000` đã khóa chặt logic phê duyệt để tránh thất thoát dữ liệu.
- **Kiểm thử PGlite:** Fixture `supabase/tests/local-*` chỉ dùng cho test, không được triển khai.

---

## 10. TRẠNG THÁI MIGRATIONS (Cập nhật lúc 2026-11-09)
- **Staging Supabase History**: Đã áp dụng thành công đến `20261109053100`.
- **Migration đã áp dụng thành công trên Staging:**
  - `20261109053000_fix_stocktake_approval_flow.sql`
  - `20261109053100_fix_stocktake_uuid_coalesce.sql`
- **Lưu ý**: Local và Remote đã đồng bộ 100%. Các thay đổi tiếp theo phải tạo file mới với timestamp lớn hơn (ví dụ: `20261109054000_...`). Không sửa các file đã áp dụng.