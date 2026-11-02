# 🚀 DỰ ÁN HNM KITCHENOS - BẢN BÀN GIAO TRẠNG THÁI (HANDOVER)
**Ngày cập nhật:** Cuối phiên làm việc hôm nay.

## 1. BỐI CẢNH CHUNG
- **Dự án:** HNM KitchenOS - Hệ thống Quản trị Bếp ăn Bệnh viện & Nhà hàng.
- **Công nghệ:** React 19 (Vite), TypeScript, TailwindCSS, Supabase (PostgreSQL, Auth, RLS).
- **Kiến trúc cốt lõi:** 
  - Sử dụng **RPC Functions (Database Transactions)** cho các nghiệp vụ kho phức tạp (Nhập/Xuất/Hủy) để đảm bảo tính toàn vẹn dữ liệu, tránh lệch kho khi mất mạng.
  - Áp dụng nguyên tắc **FEFO** (Hết hạn trước - Xuất trước) triệt để.
  - Fix lỗi RLS (Row Level Security) đệ quy vô hạn bằng hàm `SECURITY DEFINER`.
  - Bỏ qua lỗi bộ nhớ đệm (PGRST204) của PostgREST bằng cách gọi RPC trực tiếp xuống Database.

## 2. CÁC CỘT MỐC ĐÃ HOÀN THÀNH (MỤC I -> IV)
- **Hệ thống Auth:** Đã fix lỗi phân quyền (Admin/Viewer), chữ thường hóa role_code để hiển thị đúng Sidebar.
- **Dashboard (ExecutiveDashboard):** Kết nối Supabase Realtime. Có sẵn cơ chế nhận Webhook/API từ MISA (để đồng bộ hóa đơn).
- **B1 Routing (ProductionCommandCenter):** Kanban board, cập nhật trạng thái nấu ăn thời gian thực.
- **Lịch trực (ScheduleManager):** Kết nối DB, xếp ca làm việc.
- **Cài đặt (SystemSettings):** Lưu cấu hình cơ sở vào bảng `system_settings`.
- **MỤC IV - QUẢN TRỊ KHO (Vừa đại tu xong 100%):**
  - **Nhập kho:** Dùng RPC `fn_process_import` (Cộng tồn kho + Tạo Lô + Cập nhật giá).
  - **Xuất kho:** Dùng RPC `fn_process_export` (Tạo phiếu + Trừ tồn kho + Trừ lùi Lô FEFO).
  - **Kiểm kê:** Đồng bộ chênh lệch vào cả Tồn kho tổng và Lô (tự động tạo Lô điều chỉnh nếu thừa).
  - **Hao hụt (Waste):** Dùng RPC `fn_create_waste_record` (Ghi nhận + Trừ tồn kho + Trừ Lô FEFO).
  - **Cảnh báo Hạn dùng:** Đã fix lỗi lệch múi giờ (Timezone bug), hiển thị chính xác số ngày còn lại.

## 3. CÁC HÀM RPC QUAN TRỌNG ĐÃ TẠO TRÊN SUPABASE
*(Ghi chú lại để AI mới biết mà không cần viết lại)*
- `fn_insert_inventory_batch`: Thêm lô hàng.
- `fn_deduct_batches_fefo`: Trừ lùi số lượng vào các lô theo hạn sử dụng.
- `fn_process_import`: Xử lý trọn gói nhập kho.
- `fn_process_export`: Xử lý trọn gói xuất kho.
- `fn_create_waste_record`: Xử lý trọn gói hủy hàng.

## 4. NHỮNG VIỆC CẦN LÀM TIẾP THEO (ROADMAP)
- **Mục V (Thu mua & NCC):** Kết nối luồng Đơn mua hàng (PO) với Nhập kho. Khi duyệt PO thì tự động sinh phiếu Nhập kho.
- **Mục VI (Tài chính & P&L):** Đẩy chi phí Hao hụt (Waste) và Giá vốn (COGS) vào báo cáo P&L. Hoàn thiện biểu đồ tài chính.
- **Mục VII (Nhân sự & Lương):** Kết nối bảng lương thật, tính toán dựa trên dữ liệu chấm công.
- **Mục VIII (QA & Tài liệu):** Kết nối Database cho Nhật ký xử phạt.

## 5. LƯU Ý KHI LÀM VIỆC VỚI AI
- Luôn cung cấp **Full Code** khi sửa file, không cung cấp đoạn code rời rạc.
- Khi gặp lỗi liên quan đến Database (PGRST, RLS, Trigger), ưu tiên viết hàm RPC (PostgreSQL) thay vì cố gắng sửa code Frontend.{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}