# 🚀 HNM KITCHENOS - BẢN KẾ HOẠCH HOÀN THIỆN PHẦN MỀM (ROADMAP)

**Phiên bản:** 1.0
**Ngày cập nhật:** 02/11/2026
**Trạng thái dự án:** Giao diện hoàn thiện ~80%, Backend/Database cần hoàn thiện ~40%.

---

## 1. TỔNG QUAN DỰ ÁN
- **Tên phần mềm:** HNM KitchenOS - Hệ thống Quản trị Bếp ăn & Nhà hàng Bệnh viện.
- **Mục tiêu:** Quản lý toàn diện từ khâu Nhập nguyên liệu (Hầm B1) -> Sản xuất -> Bán hàng (POS T1, T2, T4) -> Báo cáo Tài chính (P&L) & Nhân sự.
- **Công nghệ sử dụng:** 
  - Frontend: React 19, TypeScript, Vite, TailwindCSS, Lucide Icons, Recharts.
  - Backend/BaaS: Supabase (PostgreSQL, Auth, RLS).

---

## 2. HIỆN TRẠNG DỰ ÁN (AUDIT)

### ✅ Những gì đã có (Done)
- [x] Hệ thống Đăng nhập & Phân quyền (Auth + RLS Policy đã fix lỗi đệ quy).
- [x] Layout chuẩn (Sidebar động theo Role, Topbar, Routing bảo vệ).
- [x] Giao diện (UI) cho hầu hết các module: Dashboard, POS, B1 Routing, Quản lý Kho, Tài chính, Nhân sự...
- [x] Trang Cài đặt Hệ thống (Settings) cơ bản.

### ⚠️ Những gì cần làm (To-Do)
- [ ] **Dữ liệu giả lập (Mock Data):** Rất nhiều màn hình đang dùng mảng dữ liệu tĩnh (hardcoded). Cần kết nối với Supabase.
- [ ] **Thiếu bảng Database:** Một số module (như Xếp lịch trực, Chỉ huy sản xuất B1) chưa có bảng lưu trữ.
- [ ] **Xử lý lỗi (Error Handling):** Thiếu thông báo Toast khi thao tác thành công/thất bại.
- [ ] **Tối ưu UI/UX:** Chưa có trạng thái Loading (Skeleton) khi tải dữ liệu.

---

## 3. LỘ TRÌNH HOÀN THIỆN (ACTION PLAN)

### GIAI ĐOẠN 1: HOÀN THIỆN DATABASE & BACKEND (Supabase)
*Đây là ưu tiên số 1. Nếu không có DB, giao diện chỉ là tranh vẽ.*

- [ ] **Tạo bảng `system_settings`:** Lưu tên cơ sở, cấu hình hóa đơn, bật/tắt thông báo. (Kết nối với trang Settings).
- [ ] **Tạo bảng `shifts` (Lịch trực):** Gồm `shift_id`, `user_id`, `shift_date`, `shift_type` (Sáng/Chiều/Tối). (Kết nối với module ScheduleManager).
- [ ] **Tạo bảng `production_batches` (Sản xuất B1):** Gồm `batch_id`, `dish_name`, `target_qty`, `delivered_qty`, `status` (Chờ, Đang nấu, Đóng khay, Đã giao). (Kết nối với ProductionCommandCenter).
- [ ] **Rà soát lại toàn bộ RLS (Row Level Security):** Đảm bảo tất cả các bảng (trừ `users` đã fix) đều có chính sách bảo mật. (VD: Chỉ thủ kho mới được Insert vào bảng `inventory_batches`).
- [ ] **Tạo Database Functions (RPC):** Viết hàm tính toán P&L tự động (ví dụ: `fn_close_daily_pl`) thay vì tính toán bằng Javascript ở Frontend.

### GIAI ĐOẠN 2: KẾT NỐI DỮ LIỆU THẬT (Loại bỏ Mock Data)
*Thay thế các mảng `const MOCK_...` bằng lệnh gọi `supabase.from(...).select()`.*

- [ ] **Dashboard (ExecutiveDashboard.tsx):** 
  - Thay `lineData` tĩnh bằng dữ liệu doanh thu thật từ bảng `sales_transactions`.
  - Thay `pieData` tĩnh bằng cách tính toán giá vốn thật từ BOM.
- [ ] **POS (Floor2POSScreen.tsx):** Lấy danh sách món ăn thật từ bảng `dishes`. Khi thanh toán, ghi dữ liệu vào bảng `sales_transactions`.
- [ ] **B1 Routing:** Kết nối các nút "Bắt đầu nấu", "Đóng khay", "Bàn giao" để cập nhật trạng thái vào Database.
- [ ] **Quản lý Kho:** Cập nhật luồng Nhập kho (Import) để tự động cộng tồn kho vào bảng `ingredients`.

### GIAI ĐOẠN 3: NÂNG CAO TRẢI NGHIỆM NGƯỜI DÙNG (UX)
- [ ] **Tích hợp Thư viện Toast (Sonner):** Bạn đã cài `sonner` trong `package.json` nhưng chưa dùng. Hãy thay các hàm `alert()` xấu xí bằng `toast.success()` và `toast.error()`.
- [ ] **Trạng thái Loading:** Thêm hiệu ứng Skeleton hoặc Spinner khi chờ gọi API từ Supabase (thay vì màn hình trắng).
- [ ] **Chặn thao tác trái quyền:** Với tài khoản `viewer`, ẩn toàn bộ các nút Thêm/Sửa/Xóa (ví dụ: ẩn nút "Tạo Đơn PO", "Nhập kho").
- [ ] **Xử lý lỗi mạng:** Hiển thị thông báo "Mất kết nối mạng" nếu Supabase không phản hồi.

### GIAI ĐOẠN 4: KIỂM THỬ & ĐÓNG GÓI (GO-LIVE)
- [ ] **Kiểm thử phân quyền (RBAC):** Đăng nhập thử với các tài khoản (Admin, Chef, Cashier, Viewer) để xem màn hình có hiển thị đúng menu không.
- [ ] **Kiểm thử luồng nghiệp vụ:** Nhập kho -> Nấu ăn -> Bán hàng -> Chốt ca (Xem số liệu có nhảy đúng không).
- [ ] **Cấu hình biến môi trường:** Đảm bảo file `.env` trên máy chủ chứa `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`.
- [ ] **Build Production:** Chạy lệnh `npm run build` để tạo thư mục `dist/`.
- [ ] **Triển khai (Deploy):** Deploy thư mục `dist/` lên Vercel, Netlify hoặc VPS.

---

## 4. CẤU TRÚC DATABASE ĐỀ XUẤT (BỔ SUNG)

Dưới đây là các bảng bạn cần tạo thêm trong Supabase SQL Editor để hoàn thiện hệ thống:

```sql
-- 1. Bảng Cấu hình Hệ thống (Cho trang Settings)
CREATE TABLE public.system_settings (
  id INT PRIMARY KEY DEFAULT 1,
  facility_name TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  tax_code TEXT,
  enable_expiry_warning BOOLEAN DEFAULT true,
  auto_close_shift BOOLEAN DEFAULT false,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 2. Bảng Lịch Trực (Cho module Xếp Lịch)
CREATE TABLE public.shifts (
  shift_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(user_id) ON DELETE CASCADE,
  shift_date DATE NOT NULL,
  shift_type TEXT CHECK (shift_type IN ('MORNING', 'AFTERNOON', 'EVENING')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
  UNIQUE(user_id, shift_date, shift_type) -- Chống xếp trùng ca
);

-- 3. Bảng Đợt Sản Xuất B1
CREATE TABLE public.production_batches (
  batch_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dish_name TEXT NOT NULL,
  phase TEXT CHECK (phase IN ('PHASE_1', 'PHASE_2')),
  target_qty INT NOT NULL,
  delivered_qty INT DEFAULT 0,
  status TEXT CHECK (status IN ('PENDING', 'PREPARING', 'PACKAGED', 'DELIVERED')),
  deadline TIME,
  batch_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);