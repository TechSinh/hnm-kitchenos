# HNM KITCHENOS - AI CONTEXT & INSTRUCTIONS

## 1. BỐI CẢNH DỰ ÁN
- **Tên:** HNM KitchenOS - Hệ thống Quản trị Bếp ăn Bệnh viện & Nhà hàng.
- **Công nghệ:** React 19 (Vite), TypeScript, TailwindCSS, Supabase (PostgreSQL, Auth, RLS).
- **Kiến trúc cốt lõi:**
  - Sử dụng **RPC Functions (Database Transactions)** cho các nghiệp vụ kho phức tạp (Nhập/Xuất/Hủy) để đảm bảo tính toàn vẹn dữ liệu.
  - Áp dụng nguyên tắc **FEFO** (Hết hạn trước - Xuất trước) triệt để.
  - Fix lỗi RLS (Row Level Security) đệ quy vô hạn bằng hàm `SECURITY DEFINER`.
  - Bỏ qua lỗi bộ nhớ đệm (PGRST204) của PostgREST bằng cách gọi RPC trực tiếp xuống Database.

## 2. TRẠNG THÁI HIỆN TẠI (ĐÃ HOÀN THÀNH)
- **Hệ thống Auth:** Phân quyền Admin/Viewer, chữ thường hóa role_code.
- **Dashboard (ExecutiveDashboard):** Kết nối Supabase Realtime, có Webhook/API từ MISA.
- **B1 Routing (ProductionCommandCenter):** Kanban board, cập nhật trạng thái nấu ăn thời gian thực.
- **Lịch trực (ScheduleManager):** Kết nối DB, xếp ca làm việc.
- **Cài đặt (SystemSettings):** Lưu cấu hình vào bảng `system_settings`.
- **MỤC IV - QUẢN TRỊ KHO (HOÀN THÀNH 100%):**
  - Nhập kho: RPC `fn_process_import`
  - Xuất kho: RPC `fn_process_export`
  - Kiểm kê: Đồng bộ chênh lệch vào Tồn kho tổng và Lô.
  - Hao hụt: RPC `fn_create_waste_record`
  - Cảnh báo Hạn dùng: Đã fix lỗi múi giờ.

## 3. CÁC HÀM RPC QUAN TRỌNG ĐÃ CÓ
- `fn_insert_inventory_batch`: Thêm lô hàng.
- `fn_deduct_batches_fefo`: Trừ lùi số lượng vào các lô theo hạn sử dụng.
- `fn_process_import`: Xử lý trọn gói nhập kho.
- `fn_process_export`: Xử lý trọn gói xuất kho.
- `fn_create_waste_record`: Xử lý trọn gói hủy hàng.

## 4. ROADMAP - CÁC MỤC CẦN LÀM TIẾP THEO
- **Mục V (Thu mua & NCC):** Kết nối luồng Đơn mua hàng (PO) với Nhập kho.
- **Mục VI (Tài chính & P&L):** Đẩy chi phí Waste và COGS vào báo cáo P&L.
- **Mục VII (Nhân sự & Lương):** Kết nối bảng lương thật dựa trên chấm công.
- **Mục VIII (QA & Tài liệu):** Kết nối Database cho Nhật ký xử phạt.

## 5. LƯU Ý KHI LÀM VIỆC VỚI AI
- Luôn cung cấp **Full Code** khi sửa file, không cung cấp đoạn code rời rạc.
- Khi gặp lỗi Database (PGRST, RLS, Trigger), ưu tiên viết hàm RPC (PostgreSQL) thay vì sửa Frontend.